import { q } from '@/lib/db';
import { json, me, sameSite, signIn, signOut, matches, hash, okPass } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  if (!sameSite(req)) return json({ error: 'Not allowed.' }, 403);
  const b = await req.json().catch(() => ({}));
  if (b.action === 'out') { if (b.endpoint) { const u = await me(); if (u) await q('DELETE FROM v3_push WHERE person_id = $1 AND endpoint = $2', [u.id, String(b.endpoint)]); } await signOut(); return json({ ok: true }); }
  if (b.action === 'in') {
    const [p] = await q('SELECT *, fails >= 6 AND fail_at > now() - interval \'5 minutes\' locked FROM v3_people WHERE username = $1 AND NOT gone', [String(b.username || '').trim().toLowerCase()]);
    if (p?.locked) return json({ error: 'Too many tries. Wait 5 minutes and try again.' }, 429);
    if (!matches(b.password || '', p?.pass_hash)) {
      if (p) await q("UPDATE v3_people SET fails = CASE WHEN fail_at > now() - interval '5 minutes' THEN fails + 1 ELSE 1 END, fail_at = now() WHERE id = $1", [p.id]);
      return json({ error: 'That username and password don’t match.' }, 401);
    }
    await q('UPDATE v3_people SET fails = 0 WHERE id = $1', [p.id]);
    await signIn(p); return json({ ok: true });
  }
  if (b.action === 'password') {
    const u = await me();
    if (!u) return json({ error: 'Please sign in.' }, 401);
    if (!matches(b.current || '', u.pass_hash)) return json({ error: 'Your current password is wrong.' }, 400);
    if (!okPass(b.next)) return json({ error: 'Use at least 8 characters.' }, 400);
    if (b.next === b.current) return json({ error: 'Pick a different password from the current one.' }, 400);
    const h = hash(b.next);
    await q('UPDATE v3_people SET pass_hash = $2, must_change = false WHERE id = $1', [u.id, h]);
    await q('DELETE FROM v3_push WHERE person_id = $1 AND endpoint <> $2', [u.id, String(b.endpoint || '')]);
    await signIn({ id: u.id, pass_hash: h }); return json({ ok: true });
  }
  return json({ error: 'Unknown action.' }, 400);
}
