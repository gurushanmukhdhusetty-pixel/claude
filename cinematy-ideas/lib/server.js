// Database, sessions and helpers. No names, emails or IPs are ever stored with ideas.
import { neon } from '@neondatabase/serverless';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

let _sql;
let _ready;
const sql = () => {
  if (!_sql) _sql = neon(process.env.DATABASE_URL);
  return _sql;
};
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS ir_ideas (
     id uuid PRIMARY KEY, type text NOT NULL, title text NOT NULL, body text NOT NULL DEFAULT '',
     tags text[] NOT NULL DEFAULT '{}', day date NOT NULL, sort real NOT NULL,
     claim text NOT NULL, status text NOT NULL DEFAULT 'new', revealed_name text)`,
  `CREATE TABLE IF NOT EXISTS ir_likes (idea_id uuid NOT NULL, voter text NOT NULL, PRIMARY KEY (idea_id, voter))`,
];
export async function q(text, params = []) {
  if (!_ready) {
    _ready = (async () => {
      for (const s of SCHEMA) await sql().query(s);
    })().catch((e) => {
      _ready = undefined;
      throw e;
    });
  }
  await _ready;
  return sql().query(text, params);
}

export const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
export const hash = (s) => createHash('sha256').update(String(s)).digest('hex');
export const isId = (v) => typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v);
export const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export async function body(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

// sessions: role is "member" (team code) or "admin" (admin password)
export const COOKIE = 'ir_session';
const secret = () => process.env.SESSION_SECRET || '';
const sign = (v) => createHmac('sha256', secret()).update(v).digest('hex');
export function makeSession(role) {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;
  const b = role + '.' + exp;
  return b + '.' + sign(b);
}
export async function role() {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v || !secret()) return null;
  const [r, exp, sig] = v.split('.');
  if (!r || !exp || !sig) return null;
  const want = Buffer.from(sign(r + '.' + exp));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return r === 'admin' || r === 'member' ? r : null;
}
export function same(a, b) {
  const x = Buffer.from(hash(a));
  const y = Buffer.from(hash(b));
  return x.length === y.length && timingSafeEqual(x, y);
}
