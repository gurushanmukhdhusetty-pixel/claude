// List, post and delete ideas. Posting returns a private claim code that only the author's browser keeps.
import { randomUUID, randomBytes } from 'node:crypto';
import { q, json, body, role, hash, isId, str } from '@/lib/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TYPES = ['idea', 'script'];
const TAGS = ['Reel', 'Short film', 'Podcast', 'Event', 'Campaign', 'Other'];

export async function GET(req) {
  if (!(await role())) return json({ error: 'Enter the team code first.' }, 401);
  const voter = str(new URL(req.url).searchParams.get('voter'), 64);
  const rows = await q(
    `SELECT i.id, i.type, i.title, i.body, i.tags, to_char(i.day,'YYYY-MM-DD') AS day, i.sort, i.status, i.revealed_name,
            (SELECT count(*)::int FROM ir_likes l WHERE l.idea_id = i.id) AS likes,
            EXISTS (SELECT 1 FROM ir_likes l WHERE l.idea_id = i.id AND l.voter = $1) AS liked
     FROM ir_ideas i ORDER BY i.day DESC, i.sort DESC`,
    [voter || '-']
  );
  return json({ rows });
}

export async function POST(req) {
  if (!(await role())) return json({ error: 'Enter the team code first.' }, 401);
  const b = await body(req);
  const title = str(b.title, 120);
  if (!title) return json({ error: 'Add a title so people can find it.' }, 400);
  const type = TYPES.includes(b.type) ? b.type : 'idea';
  const tags = Array.isArray(b.tags) ? [...new Set(b.tags.filter((t) => TAGS.includes(t)))] : [];
  const id = randomUUID();
  const token = randomBytes(24).toString('base64url');
  const day = new Date().toISOString().slice(0, 10);
  await q(
    'INSERT INTO ir_ideas (id, type, title, body, tags, day, sort, claim) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
    [id, type, title, str(b.body, 8000), tags, day, Math.random(), hash(token)]
  );
  return json({ id, token });
}

// authors delete with their claim code; admins can delete anything
export async function DELETE(req) {
  const r = await role();
  if (!r) return json({ error: 'Enter the team code first.' }, 401);
  const b = await body(req);
  if (!isId(b.id)) return json({ error: 'Missing idea.' }, 400);
  const rows =
    r === 'admin'
      ? await q('DELETE FROM ir_ideas WHERE id = $1 RETURNING id', [b.id])
      : await q('DELETE FROM ir_ideas WHERE id = $1 AND claim = $2 RETURNING id', [b.id, hash(String(b.token || ''))]);
  if (!rows.length) return json({ error: 'Only the author can delete this.' }, 403);
  await q('DELETE FROM ir_likes WHERE idea_id = $1', [b.id]);
  return json({ ok: true });
}
