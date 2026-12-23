import { json, me, sameSite } from '@/lib/auth';
import { pack, send } from '@/lib/pack';
import { older, state } from '@/lib/state';
export const dynamic = 'force-dynamic';
// Everything, as one plain answer. An app opened before the last update still asks this way.
export async function GET() {
  const u = await me();
  return u ? send(await state(u)) : json({ error: 'Please sign in.' }, 401);
}
// Only what is different from what this phone already has, or something from further back.
export async function POST(req) {
  if (!sameSite(req)) return json({ error: 'Not allowed.' }, 403);
  const u = await me(), b = await req.json().catch(() => ({}));
  if (!u) return json({ error: 'Please sign in.' }, 401);
  return send(b?.older && typeof b.older === 'object' ? await older(u, b.older) : pack(await state(u), b?.have), b?.zip);
}
