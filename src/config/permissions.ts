import type { Role } from '../types';

export type Permission =
  | 'dashboard.view' | 'users.manage'
  | 'article.create' | 'article.edit' | 'article.delete' | 'article.deadline' | 'article.reorder'
  | 'ads.edit' | 'ads.delete' | 'ads.approve' | 'comment' | 'data.manage';

export const WEBSITE_PERMISSIONS: Permission[] = [
  'article.create', 'article.edit', 'article.delete', 'article.deadline', 'article.reorder',
];

export const ADS_PERMISSIONS: Permission[] = [
  'ads.edit', 'ads.delete', 'ads.approve', 'comment',
];

export const ASSIGNABLE_PERMISSIONS = new Set<Permission>([
  ...WEBSITE_PERMISSIONS,
  ...ADS_PERMISSIONS,
]);

export const PERMISSIONS: Record<Role, Permission[]> = {
  manager: ['dashboard.view', 'users.manage', ...WEBSITE_PERMISSIONS, ...ADS_PERMISSIONS, 'data.manage'],
  writer: ['article.create', 'article.edit', 'article.deadline', 'article.reorder', 'comment'],
  staff: ['article.edit', 'ads.edit', 'comment'],
};

export const can = (role: Role, p: Permission, effective?: Permission[]) =>
  (effective ?? PERMISSIONS[role]).includes(p);

export function parseStoredPermissions(raw: unknown): Permission[] | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return null;
    return arr.filter((x): x is Permission => typeof x === 'string' && ASSIGNABLE_PERMISSIONS.has(x as Permission));
  } catch {
    return null;
  }
}

export function sanitizeAssignablePermissions(raw: unknown): Permission[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<Permission>();
  for (const item of raw) {
    if (typeof item === 'string' && ASSIGNABLE_PERMISSIONS.has(item as Permission)) {
      unique.add(item as Permission);
    }
  }
  return [...unique];
}

export async function getUserEffectivePermissions(env: { DB: D1Database }, username: string, role: Role): Promise<Permission[]> {
  if (role === 'manager') return PERMISSIONS.manager;
  const row = await env.DB.prepare('SELECT permissions FROM users WHERE username = ?')
    .bind(username).first<{ permissions: string | null }>()
    .catch(() => null);
  const parsed = parseStoredPermissions(row?.permissions);
  return parsed ?? PERMISSIONS[role];
}
