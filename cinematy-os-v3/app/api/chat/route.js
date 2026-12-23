// The core team's chat. It travels on its own, so only someone who has it open downloads it, and only what they don't have yet.
import { revalidateTag } from 'next/cache';
import { after } from 'next/server';
import { json, me, sameSite } from '@/lib/auth';
import { flush } from '@/lib/later';
import { run, Oops } from '@/lib/ops';
import { mayChat, messages } from '@/lib/chat';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  if (!sameSite(req)) return json({ error: 'Not allowed.' }, 403);
  const u = await me(), b = (await req.json().catch(() => null)) || {};
  if (!u) return json({ error: 'Please sign in.' }, 401);
  if (u.must_change || !mayChat(u)) return json({ error: 'You don’t have access to that.' }, 400);
  try {
    if (b.say) { await run(u, { ...b.say, op: 'comment', on_kind: 'space' }); revalidateTag('chat'); after(() => flush(u)); }
    return json(await messages(b));
  } catch (e) {
    if (e instanceof Oops) return json({ error: e.message }, 400);
    console.error(e); return json({ error: 'That didn’t send. Try again.' }, 500);
  }
}
