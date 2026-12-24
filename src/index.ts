interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ADMIN_PASSWORD?: string;
  WRITER_PASSWORD?: string;
  STAFF_PASSWORD?: string;
  SESSION_SECRET?: string;
}
type Role = 'manager' | 'writer' | 'staff';
type Data = Record<string, unknown>;
interface Op { c: string; id: string; data: Data | null; version: number }

const COLLECTIONS = ['articles', 'campaigns', 'adsets', 'ads'];
const json = (body: unknown, status = 200, extraHeaders: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...extraHeaders } });

async function same(a: string, b: string) {
  const hash = async (s: string) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  return x.reduce((diff, v, i) => diff | (v ^ y[i]), 0) === 0;
}

async function passwordHash(password: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 120000, hash: 'SHA-256' },
    key,
    256,
  );
  return base64url(new Uint8Array(bits));
}

async function authenticate(username: string, passwordInput: string, env: Env): Promise<Role | null> {
  const accounts: Record<string, [Role, string | undefined]> = {
    admin: ['manager', env.ADMIN_PASSWORD],
    writer: ['writer', env.WRITER_PASSWORD],
    staff: ['staff', env.STAFF_PASSWORD],
  };
  const account = accounts[username];
  if (!account) return null;
  const [role, initialPassword] = account;
  const saved = await env.DB.prepare('SELECT salt, password_hash FROM auth_passwords WHERE username = ?')
    .bind(username).first<{ salt: string; password_hash: string }>();
  if (saved) {
    const candidate = await passwordHash(passwordInput, saved.salt);
    return await same(candidate, saved.password_hash) ? role : null;
  }
  return initialPassword && (await same(passwordInput, initialPassword)) ? role : null;
}

const SESSION_COOKIE = 'fpt_digital_session';
const SESSION_SECONDS = 60 * 60 * 12;

function base64url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalized + '='.repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function signSession(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return base64url(new Uint8Array(signature));
}

async function createSession(username: string, role: Role, secret: string): Promise<string> {
  const payload = `${username}.${role}.${Math.floor(Date.now() / 1000) + SESSION_SECONDS}`;
  return `${base64url(new TextEncoder().encode(payload))}.${await signSession(payload, secret)}`;
}

interface Session { username: string; role: Role }
async function getSession(req: Request, env: Env): Promise<Session | null> {
  if (!env.SESSION_SECRET) return null;
  const cookie = req.headers.get('Cookie') ?? '';
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  if (!match) return null;
  try {
    const [encoded, signature, extra] = match[1].split('.');
    if (!encoded || !signature || extra) return null;
    const payload = new TextDecoder().decode(fromBase64url(encoded));
    const expected = await signSession(payload, env.SESSION_SECRET);
    if (!(await same(signature, expected))) return null;
    const [username, role, expires, trailing] = payload.split('.');
    if (trailing || !['admin', 'writer', 'staff'].includes(username) || !['manager', 'writer', 'staff'].includes(role) || !/^\d+$/.test(expires)) return null;
    if (Number(expires) <= Math.floor(Date.now() / 1000)) return null;
    return { username, role: role as Role };
  } catch {
    return null;
  }
}

async function handleLogin(req: Request, env: Env): Promise<Response> {
  if (!env.SESSION_SECRET) return json({ error: 'Máy chủ chưa cấu hình SESSION_SECRET' }, 503);
  if (!req.headers.get('Content-Type')?.startsWith('application/json')) return json({ error: 'Sai định dạng' }, 415);
  const body = await req.json<{ username?: string; password?: string }>().catch(() => null);
  if (!body || typeof body.username !== 'string' || typeof body.password !== 'string') {
    return json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu' }, 400);
  }
  const role = await authenticate(body.username.trim(), body.password, env);
  if (!role) return json({ error: 'Tên đăng nhập hoặc mật khẩu không chính xác' }, 401);
  const token = await createSession(body.username.trim(), role, env.SESSION_SECRET);
  return json({ ok: true, role, username: body.username.trim() }, 200, {
    'Set-Cookie': `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`,
  });
}

async function handleChangePassword(req: Request, env: Env, session: Session): Promise<Response> {
  if (!env.SESSION_SECRET) return json({ error: 'Máy chủ chưa cấu hình SESSION_SECRET' }, 503);
  if (!req.headers.get('Content-Type')?.startsWith('application/json')) return json({ error: 'Sai định dạng' }, 415);
  const body = await req.json<{ currentPassword?: string; newPassword?: string; confirmPassword?: string }>().catch(() => null);
  if (!body || typeof body.currentPassword !== 'string' || typeof body.newPassword !== 'string' || typeof body.confirmPassword !== 'string') {
    return json({ error: 'Vui lòng nhập đầy đủ thông tin' }, 400);
  }
  if (body.newPassword.length < 8) return json({ error: 'Mật khẩu mới phải có ít nhất 8 ký tự' }, 400);
  if (body.newPassword.length > 256) return json({ error: 'Mật khẩu mới quá dài' }, 400);
  if (body.newPassword !== body.confirmPassword) return json({ error: 'Mật khẩu xác nhận không khớp' }, 400);
  if (body.currentPassword === body.newPassword) return json({ error: 'Mật khẩu mới phải khác mật khẩu hiện tại' }, 400);
  const validCurrent = await authenticate(session.username, body.currentPassword, env);
  if (!validCurrent) return json({ error: 'Mật khẩu hiện tại không chính xác' }, 401);
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const salt = base64url(saltBytes);
  const hash = await passwordHash(body.newPassword, salt);
  await env.DB.prepare(`INSERT INTO auth_passwords (username, salt, password_hash, updated_at)
    VALUES (?, ?, ?, datetime('now'))
    ON CONFLICT(username) DO UPDATE SET salt=excluded.salt, password_hash=excluded.password_hash, updated_at=datetime('now')`)
    .bind(session.username, salt, hash).run();
  return json({ ok: true, message: 'Đổi mật khẩu thành công' });
}

function forbidden(role: Role, op: Op, old: Data | null): string | null {
  if (role === 'manager') return null;
  if (op.c !== 'articles') {
    if (!op.data) return 'Chỉ Quản lý được xóa mục quảng cáo';
    const before = old?.approval ?? 'Chờ duyệt';
    if (op.data.approval !== before) return 'Chỉ Quản lý được xét duyệt';
  } else if (role === 'staff' && op.data && (op.data.deadline ?? '') !== (old?.deadline ?? '')) {
    return 'Nhân viên không được sửa deadline';
  }
  return null;
}

function valid(op: Op) {
  if (!COLLECTIONS.includes(op.c) || !/^[\w-]{1,64}$/.test(op.id)) return false;
  if (!Number.isInteger(op.version)) return false;
  if (op.data === null) return true;
  if (typeof op.data !== 'object' || op.data.id !== op.id) return false;
  return op.c !== 'adsets' || (typeof op.data.ageMin === 'number' && typeof op.data.ageMax === 'number');
}

async function read(env: Env, role: Role) {
  const [records, orders] = await env.DB.batch<Record<string, string | number>>([
    env.DB.prepare('SELECT collection, id, data, version FROM records'),
    env.DB.prepare('SELECT collection, ids FROM orders'),
  ]);
  return json({ role, records: records.results, orders: orders.results });
}

async function write(req: Request, env: Env, role: Role) {
  if (!req.headers.get('Content-Type')?.startsWith('application/json')) return json({ error: 'Sai định dạng' }, 415);
  const body = await req.json<{ ops: Op[]; orders: Record<string, string[]> }>().catch(() => null);
  if (!body || !Array.isArray(body.ops) || body.ops.length > 500 || !body.ops.every(valid)) {
    return json({ error: 'Dữ liệu không hợp lệ' }, 400);
  }
  const statements: D1PreparedStatement[] = [];
  for (const op of body.ops) {
    const row = await env.DB.prepare('SELECT data, version FROM records WHERE collection=? AND id=?')
      .bind(op.c, op.id).first<{ data: string; version: number }>();
    if ((row?.version ?? 0) !== op.version) return json({ error: 'Dữ liệu vừa được người khác sửa' }, 409);
    const reason = forbidden(role, op, row ? JSON.parse(row.data) : null);
    if (reason) return json({ error: reason }, 403);
    statements.push(op.data === null
      ? env.DB.prepare('DELETE FROM records WHERE collection=? AND id=? AND version=?').bind(op.c, op.id, op.version)
      : env.DB.prepare(`INSERT INTO records (collection,id,data,updated_by) VALUES (?1,?2,?3,?4)
          ON CONFLICT (collection,id) DO UPDATE SET data=?3, updated_by=?4, version=version+1, updated_at=datetime('now')
          WHERE version=?5`).bind(op.c, op.id, JSON.stringify(op.data), role, op.version));
  }
  for (const [c, ids] of Object.entries(body.orders ?? {})) {
    if (!COLLECTIONS.includes(c) || !Array.isArray(ids)) return json({ error: 'Dữ liệu không hợp lệ' }, 400);
    statements.push(env.DB.prepare('INSERT OR REPLACE INTO orders (collection,ids) VALUES (?,?)').bind(c, JSON.stringify(ids)));
  }
  if (statements.length) {
    const results = await env.DB.batch(statements);
    if (results.slice(0, body.ops.length).some(r => !r.meta.changes)) return json({ error: 'Xung đột dữ liệu' }, 409);
  }
  return json({ ok: true });
}

export default {
  async fetch(req, env): Promise<Response> {
    const { pathname } = new URL(req.url);

    if (pathname === '/api/login' && req.method === 'POST') return handleLogin(req, env);
    if (pathname === '/api/logout' && req.method === 'POST') {
      return json({ ok: true }, 200, {
        'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
      });
    }

    // Public login page; application files and APIs require a signed session.
    if ((pathname === '/login' || pathname === '/login.html') && req.method === 'GET') {
      return env.ASSETS.fetch(new Request(new URL('/login.html', req.url), { method: 'GET', headers: req.headers }));
    }

    const session = await getSession(req, env);
    if (!session) {
      if (pathname.startsWith('/api/')) return json({ error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' }, 401);
      return Response.redirect(new URL('/login', req.url), 302);
    }

    if (pathname === '/api/me' && req.method === 'GET') return json({ username: session.username, role: session.role });
    if (pathname === '/api/change-password' && req.method === 'POST') return handleChangePassword(req, env, session);
    if (pathname === '/api/state' && req.method === 'GET') return read(env, session.role);
    if (pathname === '/api/sync' && req.method === 'POST') return write(req, env, session.role);
    if (pathname.startsWith('/api/')) return json({ error: 'Không tìm thấy' }, 404);
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
