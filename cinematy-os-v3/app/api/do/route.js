import { json, me, sameSite } from '@/lib/auth';
import { run, Oops } from '@/lib/ops';
import { state } from '@/lib/state';
export const dynamic = 'force-dynamic';
export async function POST(req) {
  if (!sameSite(req)) return json({ error: 'Not allowed.' }, 403);
  const u = await me();
  if (!u) return json({ error: 'Please sign in.' }, 401);
  try {
    const r = await run(u, await req.json().catch(() => ({})));
    return json({ ...r, state: await state(await me()) });
  } catch (e) {
    if (e instanceof Oops) return json({ error: e.message }, 400);
    console.error(e); return json({ error: 'That didn’t save. Try again.' }, 500);
  }
}
