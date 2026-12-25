import type { Env, Role, Op, Session } from '../types';
import { json } from '../lib/http';
import { can, getUserEffectivePermissions } from '../config/permissions';
import { forbidden } from '../services/authorize';

const COLLECTIONS = ['articles', 'campaigns', 'adsets', 'ads'];

function valid(op: Op) {
  if (!COLLECTIONS.includes(op.c) || !/^[\w-]{1,64}$/.test(op.id)) return false;
  if (!Number.isInteger(op.version)) return false;
  if (op.data === null) return true;
  if (typeof op.data !== 'object' || op.data.id !== op.id) return false;
  return op.c !== 'adsets' || (typeof op.data.ageMin === 'number' && typeof op.data.ageMax === 'number');
}

export async function read(env: Env, role: Role) {
  const [records, orders] = await env.DB.batch<Record<string, string | number>>([
    env.DB.prepare('SELECT collection, id, data, version FROM records'),
    env.DB.prepare('SELECT collection, ids FROM orders'),
  ]);
  return json({ role, records: records.results, orders: orders.results });
}

export async function write(req: Request, env: Env, session: Session) {
  const role = session.role;
  const effective = await getUserEffectivePermissions(env, session.username, role);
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
    const reason = forbidden(role, op, row ? JSON.parse(row.data) : null, effective);
    if (reason) return json({ error: reason }, 403);
    statements.push(op.data === null
      ? env.DB.prepare('DELETE FROM records WHERE collection=? AND id=? AND version=?').bind(op.c, op.id, op.version)
      : env.DB.prepare(`INSERT INTO records (collection,id,data,updated_by) VALUES (?1,?2,?3,?4)
          ON CONFLICT (collection,id) DO UPDATE SET data=?3, updated_by=?4, version=version+1, updated_at=datetime('now')
          WHERE version=?5`).bind(op.c, op.id, JSON.stringify(op.data), session.username, op.version));
  }
  for (const [c, ids] of Object.entries(body.orders ?? {})) {
    if (!COLLECTIONS.includes(c) || !Array.isArray(ids)) return json({ error: 'Dữ liệu không hợp lệ' }, 400);
    if (!can(role, c === 'articles' ? 'article.reorder' : 'ads.edit', effective)) return json({ error: 'Bạn không có quyền sắp xếp' }, 403);
    statements.push(env.DB.prepare('INSERT OR REPLACE INTO orders (collection,ids) VALUES (?,?)').bind(c, JSON.stringify(ids)));
  }
  if (statements.length) {
    const results = await env.DB.batch(statements);
    if (results.slice(0, body.ops.length).some(r => !r.meta.changes)) return json({ error: 'Xung đột dữ liệu' }, 409);
  }
  return json({ ok: true });
}
