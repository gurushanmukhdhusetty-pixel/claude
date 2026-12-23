import { json, me, sameSite } from '@/lib/auth';
import { Oops } from '@/lib/ops';
import { change, read } from '@/lib/files';
import { flush } from '@/lib/later';
import { after } from 'next/server';
export const dynamic = 'force-dynamic';
const answer = async (f, sorry) => {
  const u = await me();
  if (!u) return json({ error: 'Please sign in.' }, 401);
  try { const r = await f(u); if (u.out) after(() => flush(u)); return json(r); } catch (e) {
    if (e instanceof Oops) return json({ error: e.message }, 400);
    console.error(e); return json({ error: sorry }, 500);
  }
};
export const GET = (req) => answer((u) => read(u, Object.fromEntries(new URL(req.url).searchParams)), 'That didn’t open. Try again.');
export async function POST(req) {
  if (!sameSite(req)) return json({ error: 'Not allowed.' }, 403);
  const b = await req.json().catch(() => ({}));
  return answer((u) => change(u, b), 'That didn’t save. Try again.');
}
