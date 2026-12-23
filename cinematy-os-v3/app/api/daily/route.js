// Vercel calls this once a day, with a key that only it knows.
import { timingSafeEqual } from 'node:crypto';
import { daily } from '@/lib/later';
import { json } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function GET(req) {
  const a = Buffer.from('Bearer ' + (process.env.CRON_SECRET || '')), b = Buffer.from(req.headers.get('authorization') || '');
  if (a.length < 20 || a.length !== b.length || !timingSafeEqual(a, b)) return json({ error: 'Not allowed.' }, 403);
  return json(await daily());
}
