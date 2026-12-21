// Username and password logins. Hash format matches v2, so v2 passwords keep working.
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { q } from './db';

const COOKIE = 'cos3', DAYS = 14, N = { N: 16384, r: 8, p: 1 };
export const json = (d, status = 200) => Response.json(d, { status, headers: { 'Cache-Control': 'no-store' } });
export const hash = (pw) => { const s = randomBytes(16); return ['s1', s.toString('hex'), scryptSync(pw, s, 32, N).toString('hex')].join('$'); };
const NOBODY = hash(randomBytes(12).toString('hex'));
export function matches(pw, stored) {
  const [v, s, k] = String(stored || NOBODY).split('$');
  if (v !== 's1') return false;
  const a = scryptSync(String(pw), Buffer.from(s, 'hex'), 32, N), b = Buffer.from(k, 'hex');
  return a.length === b.length && timingSafeEqual(a, b) && !!stored;
}
// The password hash is part of the signature, so changing a password signs out every other device.
const sign = (body, h) => {
  if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET is not set');
  return createHmac('sha256', process.env.SESSION_SECRET + '|v3|' + h).update(body).digest('hex');
};
export async function signIn(p) {
  const body = p.id + '.' + (Math.floor(Date.now() / 1000) + DAYS * 86400);
  (await cookies()).set(COOKIE, body + '.' + sign(body, p.pass_hash), { httpOnly: true, secure: process.env.NODE_ENV === 'production' && !process.env.LOCAL_HTTP, sameSite: 'lax', path: '/', maxAge: DAYS * 86400 });
}
export const signOut = async () => (await cookies()).delete(COOKIE);
export async function me() {
  const [id, exp, sig] = ((await cookies()).get(COOKIE)?.value || '').split('.');
  if (!sig || !/^[0-9a-f-]{36}$/.test(id) || !(Number(exp) > Date.now() / 1000)) return null;
  const [p] = await q('SELECT p.*, s.kind space_kind, s.slug space_slug FROM v3_people p LEFT JOIN v3_spaces s ON s.id = p.space_id WHERE p.id = $1 AND NOT p.gone AND p.pass_hash IS NOT NULL', [id]);
  if (!p) return null;
  const a = Buffer.from(sign(id + '.' + exp, p.pass_hash)), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b) ? p : null;
}
// Only our own pages may post here.
export function sameSite(req) {
  const o = req.headers.get('origin');
  try { return !o || new URL(o).host === req.headers.get('host'); } catch { return false; }
}
export const okPass = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 200;
export const okUser = (u) => typeof u === 'string' && /^[a-z0-9._-]{3,32}$/.test(u);
