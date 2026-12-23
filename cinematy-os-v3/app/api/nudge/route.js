// One reminder to everyone with open work: "please update your tasks". It is sent from outside the app, on a founder's word.
// Whoever holds the matching signing key can do this and nothing else: the words are fixed, no names or tasks come back, and it works once an hour at most.
// The key below can only check a signature, not make one, so it is safe to show. Delete this file to close the door.
import { createPublicKey, verify } from 'node:crypto';
import { json } from '@/lib/auth';
import { nudge } from '@/lib/later';
export const dynamic = 'force-dynamic';
const KEY = createPublicKey({ key: Buffer.from('MCowBQYDK2VwAyEAc2MyFeGKXjmLbCc+iXKrdic6KZcJvwHdo98BKQcOmaw=', 'base64'), format: 'der', type: 'spki' });
export async function POST(req) {
  const at = req.headers.get('x-at') || '', sig = Buffer.from(req.headers.get('x-sign') || '', 'base64');
  if (!/^\d{13}$/.test(at) || Math.abs(Date.now() - at) > 120000 || sig.length !== 64 || !verify(null, Buffer.from('cinematy-os nudge ' + at), KEY, sig)) return json({ error: 'Not allowed.' }, 403);
  const d = await nudge();
  return d ? json(d) : json({ error: 'A reminder already went out in the last hour.' }, 429);
}
