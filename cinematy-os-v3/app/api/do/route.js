import { json, me, sameSite } from '@/lib/auth';
import { run, Oops } from '@/lib/ops';
import { pack, send } from '@/lib/pack';
import { older, state } from '@/lib/state';
import { flush } from '@/lib/later';
import { after } from 'next/server';
import { revalidateTag } from 'next/cache';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  if (!sameSite(req)) return json({ error: 'Not allowed.' }, 403);
  const u = await me();
  if (!u) return json({ error: 'Please sign in.' }, 401);
  try {
    const { have, back, zip, ...b } = (await req.json().catch(() => null)) || {}, r = await run(u, b);
    if (u.out || u.due || u.then) after(() => flush(u));
    if ((b.op === 'comment' && b.on_kind === 'space') || (b.op === 'remove' && b.kind === 'comment')) revalidateTag('chat');
    // Only these can change who is asking, so only these look them up again.
    const s = await state(['read', 'mute'].includes(b.op) || b.kind === 'person' || /^(role|core)/.test(b.op) ? await me() : u);
    return send({ ...r, state: have ? pack(s, have) : s, ...(back ? { back: await older(u, { task: back }) } : {}) }, zip);
  } catch (e) {
    if (e instanceof Oops) return json({ error: e.message }, 400);
    console.error(e); return json({ error: 'That didn’t save. Try again.' }, 500);
  }
}
