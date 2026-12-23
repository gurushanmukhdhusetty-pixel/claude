import { json, me, sameSite } from '@/lib/auth';
import { run, Oops } from '@/lib/ops';
import { state } from '@/lib/state';
import { flush } from '@/lib/later';
import { after } from 'next/server';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  if (!sameSite(req)) return json({ error: 'Not allowed.' }, 403);
  const u = await me();
  if (!u) return json({ error: 'Please sign in.' }, 401);
  try {
    const b = await req.json().catch(() => ({})), r = await run(u, b);
    if (u.out || u.due || u.then) after(() => flush(u));
    // Only these can change who is asking, so only these look them up again.
    return json({ ...r, state: await state(['read', 'mute'].includes(b.op) || b.kind === 'person' || /^role/.test(b.op) ? await me() : u) });
  } catch (e) {
    if (e instanceof Oops) return json({ error: e.message }, 400);
    console.error(e); return json({ error: 'That didn’t save. Try again.' }, 500);
  }
}
