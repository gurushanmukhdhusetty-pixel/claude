// Connecting Google Meet, once, by a founder. The first visit goes to Google, and Google sends them back here.
import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { me } from '@/lib/auth';
import { connect, ready, signInUrl } from '@/lib/google';
export const dynamic = 'force-dynamic';
const to = (url) => new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': 'no-store' } });
export async function GET(req) {
  const u = await me(), jar = await cookies(), p = new URL(req.url).searchParams, host = req.headers.get('host'), back = `${host.startsWith('localhost') ? 'http' : 'https'}://${host}/api/google`;
  if (!u?.is_founder || u.must_change || !ready) return to('/meetings');
  const state = p.get('state'), was = jar.get('cos3g')?.value;
  if (!state) { const s = randomBytes(24).toString('base64url'); jar.set('cos3g', s, { httpOnly: true, secure: !process.env.LOCAL_HTTP, sameSite: 'lax', path: '/api/google', maxAge: 900 }); return to(signInUrl(back, s)); }
  jar.delete({ name: 'cos3g', path: '/api/google' });
  const ok = !!was && was === state && !!p.get('code') && (await connect(u, p.get('code'), back).catch((e) => { console.error(e); return false; }));
  return to(`/meetings?google=${ok ? 'on' : 'no'}`);
}
