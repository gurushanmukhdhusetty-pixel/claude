// Founders (admin password) set status. Status never reveals who posted.
import { q, json, body, role, isId } from '@/lib/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const STATUSES = ['new', 'shortlisted', 'selected', 'notnow'];

export async function POST(req) {
  if ((await role()) !== 'admin') return json({ error: 'Only founders can change status.' }, 403);
  const b = await body(req);
  if (!isId(b.id) || !STATUSES.includes(b.status)) return json({ error: 'Bad request.' }, 400);
  const rows = await q('UPDATE ir_ideas SET status = $2 WHERE id = $1 RETURNING id', [b.id, b.status]);
  if (!rows.length) return json({ error: 'That idea no longer exists.' }, 404);
  return json({ ok: true });
}
