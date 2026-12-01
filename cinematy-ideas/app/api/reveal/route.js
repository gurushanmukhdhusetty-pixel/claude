// Only the author (holder of the claim code) can reveal a selected idea, or go back to anonymous.
import { q, json, body, role, isId, str, hash } from '@/lib/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  if (!(await role())) return json({ error: 'Enter the team code first.' }, 401);
  const b = await body(req);
  if (!isId(b.id)) return json({ error: 'Missing idea.' }, 400);
  const claim = hash(String(b.token || ''));
  if (b.undo) {
    const rows = await q('UPDATE ir_ideas SET revealed_name = NULL WHERE id = $1 AND claim = $2 RETURNING id', [b.id, claim]);
    return rows.length ? json({ ok: true }) : json({ error: 'That claim code doesn’t match this idea.' }, 403);
  }
  const name = str(b.name, 60);
  if (!name) return json({ error: 'Add your name.' }, 400);
  const rows = await q(
    `UPDATE ir_ideas SET revealed_name = $3 WHERE id = $1 AND claim = $2 AND status = 'selected' RETURNING id`,
    [b.id, claim, name]
  );
  if (!rows.length) return json({ error: 'You can reveal only your own idea, once it’s selected.' }, 403);
  return json({ ok: true });
}
