// Timed jobs arrive here from Vercel Queues, which keeps this address private.
import { handleCallback } from '@vercel/queue';
import { work } from '@/lib/later';
export const dynamic = 'force-dynamic';
export const POST = handleCallback(async (job) => { await work(job); }, { retry: (e, m) => (m.deliveryCount > 5 ? { acknowledge: true } : { afterSeconds: 20 * m.deliveryCount }) });
