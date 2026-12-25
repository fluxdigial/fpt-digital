import type { Env, Role } from '../types';
import { same, passwordHash } from '../lib/crypto';

export const BUILTIN_ACCOUNTS = new Set(['admin', 'writer', 'staff']);

export async function authenticate(rawUsername: string, passwordInput: string, env: Env): Promise<Role | null> {
  const username = rawUsername.trim().toLowerCase();
  const accounts: Record<string, [Role, string | undefined]> = {
    admin: ['manager', env.ADMIN_PASSWORD],
    writer: ['writer', env.WRITER_PASSWORD],
    staff: ['staff', env.STAFF_PASSWORD],
  };

  const builtin = accounts[username];
  if (builtin) {
    const [role, initialPassword] = builtin;
    const saved = await env.DB.prepare('SELECT salt, password_hash FROM auth_passwords WHERE username = ?')
      .bind(username).first<{ salt: string; password_hash: string }>();
    if (saved) {
      const candidate = await passwordHash(passwordInput, saved.salt);
      return await same(candidate, saved.password_hash) ? role : null;
    }
    return initialPassword && (await same(passwordInput, initialPassword)) ? role : null;
  }

  // Custom accounts created via Admin User Management (requires migration 0004_users.sql)
  const custom = await env.DB.prepare('SELECT role, salt, password_hash, active FROM users WHERE username = ?')
    .bind(username).first<{ role: Role; salt: string; password_hash: string; active: number }>()
    .catch(() => null);
  if (!custom || !custom.active) return null;

  const override = await env.DB.prepare('SELECT salt, password_hash FROM auth_passwords WHERE username = ?')
    .bind(username).first<{ salt: string; password_hash: string }>()
    .catch(() => null);
  const salt = override?.salt ?? custom.salt;
  const expectedHash = override?.password_hash ?? custom.password_hash;
  const candidate = await passwordHash(passwordInput, salt);
  return await same(candidate, expectedHash) ? custom.role : null;
}
