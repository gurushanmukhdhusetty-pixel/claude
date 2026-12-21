import { json, me } from '@/lib/auth';
import { state } from '@/lib/state';
export const dynamic = 'force-dynamic';
export async function GET() {
  const u = await me();
  return u ? json(await state(u)) : json({ error: 'Please sign in.' }, 401);
}
