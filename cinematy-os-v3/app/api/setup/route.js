// Makes the first founder login on an empty database. Needs SETUP_KEY, and stops working once any login exists.
import { timingSafeEqual } from 'node:crypto';
import { q } from '@/lib/db';
import { json, hash, okPass, okUser } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  const b = await req.json().catch(() => ({})), a = Buffer.from(process.env.SETUP_KEY || ''), k = Buffer.from(String(b.key || ''));
  if (!a.length || a.length !== k.length || !timingSafeEqual(a, k)) return json({ error: 'Not allowed.' }, 403);
  if (!okUser(b.username) || !okPass(b.password)) return json({ error: 'Check the username and password.' }, 400);
  const r = await q('UPDATE v3_people SET username = $1, pass_hash = $2 WHERE id = (SELECT id FROM v3_people WHERE is_founder ORDER BY created_at, title DESC LIMIT 1) AND NOT EXISTS (SELECT 1 FROM v3_people WHERE pass_hash IS NOT NULL) RETURNING name', [b.username, hash(b.password)]);
  return r.length ? json({ ok: true, name: r[0].name }) : json({ error: 'Setup is already done.' }, 409);
}
