import { cookies } from 'next/headers';
import { json, body, makeSession, role, same, COOKIE } from '@/lib/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const tries = new Map();

export async function GET() {
  return json({ role: await role() });
}

export async function POST(req) {
  const b = await body(req);
  const store = await cookies();
  if (b.action === 'logout') {
    store.delete(COOKIE);
    return json({ ok: true });
  }
  const t = tries.get('all');
  if (t && t.n >= 20 && Date.now() - t.at < 10 * 60_000) return json({ error: 'Too many tries. Wait a few minutes.' }, 429);
  const code = String(b.code || '').trim();
  let r = null;
  if (process.env.ADMIN_PASSWORD && same(code, process.env.ADMIN_PASSWORD)) r = 'admin';
  else if (process.env.TEAM_CODE && same(code.toLowerCase(), process.env.TEAM_CODE.toLowerCase())) r = 'member';
  if (!r) {
    tries.set('all', { n: (t && Date.now() - t.at < 10 * 60_000 ? t.n : 0) + 1, at: Date.now() });
    return json({ error: 'That code isn’t right. Ask a founder for the team code.' }, 401);
  }
  store.set(COOKIE, makeSession(r), { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return json({ role: r });
}
