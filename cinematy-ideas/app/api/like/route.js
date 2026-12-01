// One like per browser per idea (voter is a random id kept in the browser, not tied to a person).
import { q, json, body, role, isId, str } from '@/lib/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  if (!(await role())) return json({ error: 'Enter the team code first.' }, 401);
  const b = await body(req);
  const voter = str(b.voter, 64);
  if (!isId(b.id) || voter.length < 16) return json({ error: 'Bad request.' }, 400);
  const del = await q('DELETE FROM ir_likes WHERE idea_id = $1 AND voter = $2 RETURNING idea_id', [b.id, voter]);
  if (!del.length) await q('INSERT INTO ir_likes (idea_id, voter) SELECT $1, $2 WHERE EXISTS (SELECT 1 FROM ir_ideas WHERE id = $1) ON CONFLICT DO NOTHING', [b.id, voter]);
  const [{ n }] = await q('SELECT count(*)::int AS n FROM ir_likes WHERE idea_id = $1', [b.id]);
  return json({ liked: !del.length, likes: n });
}
