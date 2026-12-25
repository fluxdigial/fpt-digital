import type { Env, Role, Session } from '../types';
import { json, isJson } from '../lib/http';
import { base64url, passwordHash } from '../lib/crypto';
import { can, PERMISSIONS, parseStoredPermissions, sanitizeAssignablePermissions } from '../config/permissions';
import { BUILTIN_ACCOUNTS } from '../auth/accounts';

const VALID_ROLES = new Set<Role>(['manager', 'writer', 'staff']);
const USERNAME_RE = /^[a-z0-9._-]{3,32}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[\d+ .-]{8,20}$/;

const BUILTIN_DEFAULTS: Array<{ username: string; role: Role; fullName: string }> = [
  { username: 'admin', role: 'manager', fullName: 'Nguyễn Văn Quyền' },
  { username: 'writer', role: 'writer', fullName: 'Lê Thu Hà' },
  { username: 'staff', role: 'staff', fullName: 'Trần Minh Anh' },
];

function denyIfUnauthorized(session: Session): Response | null {
  return can(session.role, 'users.manage') ? null : json({ error: 'Bạn không có quyền quản lý tài khoản' }, 403);
}

function validateContact(email: string, phone: string): string | null {
  if (email && (email.length > 120 || !EMAIL_RE.test(email))) return 'Email không hợp lệ';
  if (phone && !PHONE_RE.test(phone)) return 'Số điện thoại không hợp lệ';
  return null;
}

export async function listUsers(env: Env, session: Session): Promise<Response> {
  const denied = denyIfUnauthorized(session);
  if (denied) return denied;

  const profiles = await env.DB.prepare('SELECT username, full_name AS fullName, email, phone FROM user_profiles')
    .all<{ username: string; fullName: string; email: string; phone: string }>()
    .then(r => new Map(r.results.map(p => [p.username, p])))
    .catch(() => new Map<string, { username: string; fullName: string; email: string; phone: string }>());

  const builtinList = BUILTIN_DEFAULTS.map(b => {
    const p = profiles.get(b.username);
    return {
      username: b.username,
      role: b.role,
      fullName: p?.fullName ?? b.fullName,
      email: p?.email ?? '',
      phone: p?.phone ?? '',
      active: true,
      builtin: true,
      permissions: PERMISSIONS[b.role],
      createdAt: '',
    };
  });

  let migrationMissing = false;
  let customRows: Array<{ username: string; role: Role; fullName: string; email: string; phone: string; active: number; permissions?: string | null; createdAt: string }> = [];
  try {
    const r = await env.DB.prepare(
      'SELECT username, role, full_name AS fullName, email, phone, active, permissions, created_at AS createdAt FROM users ORDER BY created_at DESC'
    ).all<typeof customRows[number]>();
    customRows = r.results;
  } catch {
    // Fallback if 0005_user_permissions hasn't run yet
    const r = await env.DB.prepare(
      'SELECT username, role, full_name AS fullName, email, phone, active, created_at AS createdAt FROM users ORDER BY created_at DESC'
    ).all<typeof customRows[number]>()
      .catch(() => { migrationMissing = true; return { results: [] }; });
    customRows = r.results;
  }

  const customList = customRows.map(u => {
    const p = profiles.get(u.username);
    const effective = u.role === 'manager'
      ? PERMISSIONS.manager
      : (parseStoredPermissions(u.permissions) ?? PERMISSIONS[u.role]);
    return {
      username: u.username,
      role: u.role,
      fullName: p?.fullName ?? u.fullName,
      email: p?.email ?? u.email ?? '',
      phone: p?.phone ?? u.phone ?? '',
      active: Boolean(u.active),
      builtin: false,
      permissions: effective,
      createdAt: u.createdAt || '',
    };
  });

  return json({ users: [...builtinList, ...customList], migrationMissing });
}

export async function createUser(req: Request, env: Env, session: Session): Promise<Response> {
  const denied = denyIfUnauthorized(session);
  if (denied) return denied;
  if (!isJson(req)) return json({ error: 'Sai định dạng' }, 415);

  const body = await req.json<Record<string, unknown>>().catch(() => null);
  const username = String(body?.username ?? '').trim().toLowerCase();
  const fullName = String(body?.fullName ?? '').trim();
  const role = String(body?.role ?? 'staff') as Role;
  const email = String(body?.email ?? '').trim();
  const phone = String(body?.phone ?? '').trim();
  const password = String(body?.password ?? '');
  const confirmPassword = String(body?.confirmPassword ?? password);

  if (!USERNAME_RE.test(username)) {
    return json({ error: 'Tên đăng nhập gồm 3–32 ký tự: chữ thường, số, dấu chấm (.), gạch dưới (_) hoặc gạch ngang (-)' }, 400);
  }
  if (BUILTIN_ACCOUNTS.has(username)) return json({ error: 'Tên đăng nhập đã tồn tại (tài khoản hệ thống)' }, 409);
  if (!fullName || fullName.length > 80) return json({ error: 'Họ tên từ 1 đến 80 ký tự' }, 400);
  if (!VALID_ROLES.has(role)) return json({ error: 'Vai trò không hợp lệ' }, 400);
  const contactErr = validateContact(email, phone);
  if (contactErr) return json({ error: contactErr }, 400);
  if (password.length < 8 || password.length > 256) return json({ error: 'Mật khẩu phải từ 8 đến 256 ký tự' }, 400);
  if (password !== confirmPassword) return json({ error: 'Mật khẩu xác nhận không khớp' }, 400);

  let permissionsJson: string | null = null;
  if (role !== 'manager') {
    const cleanPerms = Array.isArray(body?.permissions)
      ? sanitizeAssignablePermissions(body.permissions)
      : sanitizeAssignablePermissions(PERMISSIONS[role]);
    if (!cleanPerms.length) {
      return json({ error: 'Vui lòng chọn ít nhất 1 quyền (Website hoặc Ads) cho tài khoản này' }, 400);
    }
    permissionsJson = JSON.stringify(cleanPerms);
  }

  const existing = await env.DB.prepare('SELECT username FROM users WHERE username = ?').bind(username).first()
    .catch(() => 'MIGRATION_MISSING');
  if (existing === 'MIGRATION_MISSING') {
    return json({ error: 'Chưa cập nhật bảng dữ liệu tài khoản. Hãy chạy migration 0004/0005 (npm run db:local hoặc db:remote)' }, 503);
  }
  if (existing) return json({ error: 'Tên đăng nhập đã tồn tại' }, 409);

  const salt = base64url(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await passwordHash(password, salt);

  try {
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO users (username, role, full_name, email, phone, salt, password_hash, active, permissions, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      ).bind(username, role, fullName, email, phone, salt, hash, permissionsJson, session.username),
      env.DB.prepare(
        'INSERT OR REPLACE INTO user_profiles (username, full_name, email, phone) VALUES (?, ?, ?, ?)'
      ).bind(username, fullName, email, phone),
    ]);
  } catch {
    return json({ error: 'Không tạo được tài khoản. Hãy kiểm tra migration 0005 (npm run db:local hoặc db:remote)' }, 503);
  }

  return json({ ok: true, username }, 201);
}

export async function updateUser(req: Request, env: Env, session: Session): Promise<Response> {
  const denied = denyIfUnauthorized(session);
  if (denied) return denied;
  if (!isJson(req)) return json({ error: 'Sai định dạng' }, 415);

  const body = await req.json<Record<string, unknown>>().catch(() => null);
  const username = String(body?.username ?? '').trim().toLowerCase();
  const fullName = String(body?.fullName ?? '').trim();
  const email = String(body?.email ?? '').trim();
  const phone = String(body?.phone ?? '').trim();
  const role = String(body?.role ?? 'staff') as Role;
  const active = body?.active === undefined ? true : Boolean(body.active);
  const newPassword = String(body?.newPassword ?? '');

  if (!USERNAME_RE.test(username)) return json({ error: 'Tên đăng nhập không hợp lệ' }, 400);
  if (!fullName || fullName.length > 80) return json({ error: 'Họ tên từ 1 đến 80 ký tự' }, 400);
  const contactErr = validateContact(email, phone);
  if (contactErr) return json({ error: contactErr }, 400);
  if (newPassword && (newPassword.length < 8 || newPassword.length > 256)) {
    return json({ error: 'Mật khẩu mới phải từ 8 đến 256 ký tự' }, 400);
  }

  const statements: D1PreparedStatement[] = [
    env.DB.prepare('INSERT OR REPLACE INTO user_profiles (username, full_name, email, phone) VALUES (?, ?, ?, ?)')
      .bind(username, fullName, email, phone),
  ];

  if (BUILTIN_ACCOUNTS.has(username)) {
    if (newPassword) {
      const salt = base64url(crypto.getRandomValues(new Uint8Array(16)));
      const hash = await passwordHash(newPassword, salt);
      statements.push(
        env.DB.prepare(`INSERT INTO auth_passwords (username, salt, password_hash, updated_at)
          VALUES (?, ?, ?, datetime('now'))
          ON CONFLICT(username) DO UPDATE SET salt=excluded.salt, password_hash=excluded.password_hash, updated_at=datetime('now')`)
          .bind(username, salt, hash)
      );
    }
    await env.DB.batch(statements);
    return json({ ok: true });
  }

  if (!VALID_ROLES.has(role)) return json({ error: 'Vai trò không hợp lệ' }, 400);
  if (username === session.username && !active) {
    return json({ error: 'Không thể tự khóa tài khoản đang đăng nhập' }, 400);
  }

  let permissionsJson: string | null | undefined = undefined;
  if (role === 'manager') {
    permissionsJson = null;
  } else if (Array.isArray(body?.permissions)) {
    const cleanPerms = sanitizeAssignablePermissions(body.permissions);
    if (!cleanPerms.length) {
      return json({ error: 'Vui lòng chọn ít nhất 1 quyền (Website hoặc Ads) cho tài khoản này' }, 400);
    }
    permissionsJson = JSON.stringify(cleanPerms);
  }

  const exists = await env.DB.prepare('SELECT username FROM users WHERE username = ?').bind(username).first()
    .catch(() => 'MIGRATION_MISSING');
  if (exists === 'MIGRATION_MISSING') {
    return json({ error: 'Chưa cập nhật bảng dữ liệu tài khoản. Hãy chạy migration 0004/0005' }, 503);
  }
  if (!exists) return json({ error: 'Không tìm thấy tài khoản' }, 404);

  if (permissionsJson !== undefined) {
    statements.push(
      env.DB.prepare(`UPDATE users SET full_name=?, role=?, email=?, phone=?, active=?, permissions=?, updated_at=datetime('now') WHERE username=?`)
        .bind(fullName, role, email, phone, active ? 1 : 0, permissionsJson, username)
    );
  } else {
    statements.push(
      env.DB.prepare(`UPDATE users SET full_name=?, role=?, email=?, phone=?, active=?, updated_at=datetime('now') WHERE username=?`)
        .bind(fullName, role, email, phone, active ? 1 : 0, username)
    );
  }

  if (newPassword) {
    const salt = base64url(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await passwordHash(newPassword, salt);
    statements.push(
      env.DB.prepare(`UPDATE users SET salt=?, password_hash=?, updated_at=datetime('now') WHERE username=?`)
        .bind(salt, hash, username),
      env.DB.prepare(`INSERT INTO auth_passwords (username, salt, password_hash, updated_at)
        VALUES (?, ?, ?, datetime('now'))
        ON CONFLICT(username) DO UPDATE SET salt=excluded.salt, password_hash=excluded.password_hash, updated_at=datetime('now')`)
        .bind(username, salt, hash)
    );
  }
  await env.DB.batch(statements);
  return json({ ok: true });
}

export async function deleteUser(req: Request, env: Env, session: Session): Promise<Response> {
  const denied = denyIfUnauthorized(session);
  if (denied) return denied;
  if (!isJson(req)) return json({ error: 'Sai định dạng' }, 415);

  const body = await req.json<Record<string, unknown>>().catch(() => null);
  const username = String(body?.username ?? '').trim().toLowerCase();
  if (!username) return json({ error: 'Thiếu tên đăng nhập' }, 400);
  if (BUILTIN_ACCOUNTS.has(username)) return json({ error: 'Không thể xóa tài khoản hệ thống mặc định' }, 400);
  if (username === session.username) return json({ error: 'Không thể tự xóa tài khoản đang đăng nhập' }, 400);

  await env.DB.batch([
    env.DB.prepare('DELETE FROM users WHERE username = ?').bind(username),
    env.DB.prepare('DELETE FROM auth_passwords WHERE username = ?').bind(username),
    env.DB.prepare('DELETE FROM user_profiles WHERE username = ?').bind(username),
  ]).catch(() => null);

  return json({ ok: true });
}
