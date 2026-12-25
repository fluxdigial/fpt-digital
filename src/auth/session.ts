import type { Env, Role, Session } from '../types';
import { same, base64url, fromBase64url, signSession } from '../lib/crypto';

export const SESSION_COOKIE = 'fpt_digital_session';
export const SESSION_SECONDS = 60 * 60 * 12;

export async function createSession(username: string, role: Role, secret: string): Promise<string> {
  const payload = `${username}.${role}.${Math.floor(Date.now() / 1000) + SESSION_SECONDS}`;
  return `${base64url(new TextEncoder().encode(payload))}.${await signSession(payload, secret)}`;
}

export async function getSession(req: Request, env: Env): Promise<Session | null> {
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
    if (trailing || !/^[a-z0-9._-]{3,32}$/.test(username) || !['manager', 'writer', 'staff'].includes(role) || !/^\d+$/.test(expires)) return null;
    if (Number(expires) <= Math.floor(Date.now() / 1000)) return null;
    return { username, role: role as Role };
  } catch {
    return null;
  }
}
