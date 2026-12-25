import type { Env, Session } from '../types';
import { json } from '../lib/http';
import { base64url, passwordHash } from '../lib/crypto';
import { authenticate } from '../auth/accounts';
import { createSession, SESSION_COOKIE, SESSION_SECONDS } from '../auth/session';

export async function handleLogin(req: Request, env: Env): Promise<Response> {
  if (!env.SESSION_SECRET) return json({ error: 'Máy chủ chưa cấu hình SESSION_SECRET' }, 503);
  if (!req.headers.get('Content-Type')?.startsWith('application/json')) return json({ error: 'Sai định dạng' }, 415);
  const body = await req.json<{ username?: string; password?: string }>().catch(() => null);
  if (!body || typeof body.username !== 'string' || typeof body.password !== 'string') {
    return json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu' }, 400);
  }
  const username = body.username.trim().toLowerCase();
  const role = await authenticate(username, body.password, env);
  if (!role) return json({ error: 'Tên đăng nhập hoặc mật khẩu không chính xác' }, 401);
  const token = await createSession(username, role, env.SESSION_SECRET);
  return json({ ok: true, role, username }, 200, {
    'Set-Cookie': `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`,
  });
}

export async function handleChangePassword(req: Request, env: Env, session: Session): Promise<Response> {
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
  await env.DB.prepare(`UPDATE users SET salt=?, password_hash=?, updated_at=datetime('now') WHERE username=?`)
    .bind(salt, hash, session.username).run().catch(() => null);
  return json({ ok: true, message: 'Đổi mật khẩu thành công' });
}
