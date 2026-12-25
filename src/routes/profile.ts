import type { Env, Session } from '../types';
import { json, isJson } from '../lib/http';
import { getUserEffectivePermissions } from '../config/permissions';

const DEFAULT_NAMES: Record<string, string> = { admin: 'Nguyễn Văn Quyền', writer: 'Lê Thu Hà', staff: 'Trần Minh Anh' };

export async function getMe(env: Env, { username, role }: Session) {
  const p = await env.DB.prepare('SELECT full_name AS fullName, email, phone FROM user_profiles WHERE username=?')
    .bind(username).first<{ fullName: string; email: string; phone: string }>()
    .catch(e => { console.error('Chưa chạy migration 0003?', e); return null; });
  const u = !p
    ? await env.DB.prepare('SELECT full_name AS fullName, email, phone FROM users WHERE username=?')
      .bind(username).first<{ fullName: string; email: string; phone: string }>()
      .catch(() => null)
    : null;
  const permissions = await getUserEffectivePermissions(env, username, role);
  return json({
    username,
    role,
    permissions,
    fullName: p?.fullName ?? u?.fullName ?? DEFAULT_NAMES[username] ?? username,
    email: p?.email ?? u?.email ?? '',
    phone: p?.phone ?? u?.phone ?? ''
  });
}

export async function updateProfile(req: Request, env: Env, { username }: Session) {
  if (!isJson(req)) return json({ error: 'Sai định dạng' }, 415);
  const body = await req.json<Record<string, unknown>>().catch(() => null);
  const [fullName, email, phone] = ['fullName', 'email', 'phone'].map(k => String(body?.[k] ?? '').trim());
  if (!fullName || fullName.length > 80) return json({ error: 'Họ tên từ 1 đến 80 ký tự' }, 400);
  if (email && (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return json({ error: 'Email không hợp lệ' }, 400);
  if (phone && !/^[\d+ .-]{8,20}$/.test(phone)) return json({ error: 'Số điện thoại không hợp lệ' }, 400);
  const saved = await env.DB.prepare('INSERT OR REPLACE INTO user_profiles (username, full_name, email, phone) VALUES (?,?,?,?)')
    .bind(username, fullName, email, phone).run()
    .then(() => json({ ok: true }))
    .catch(() => json({ error: 'Chưa lưu được. Hãy chạy migration 0003 (npm run db:local hoặc db:remote)' }, 503));
  return saved;
}