// "Anything new in the chat?" A short random word that changes when there is. It's kept as a ready-made file, so asking never wakes the database.
import { unstable_cache } from 'next/cache';
export const dynamic = 'force-static';
export const revalidate = false;
const word = unstable_cache(async () => crypto.randomUUID().slice(0, 8), ['chat'], { tags: ['chat'] });
export async function GET() { return new Response(await word(), { headers: { 'Content-Type': 'text/plain' } }); }
