// The server's half of sync.js.
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { LISTS, V, spot } from './sync';

const sum = (s) => createHash('sha1').update(s).digest(), short = (n) => n.toString(36), seen = new WeakMap();
const tagOf = (x) => { let t = seen.get(x); if (t === undefined) seen.set(x, (t = sum(JSON.stringify(x)).readUIntBE(0, 6))); return t; };
const MOD = 2 ** 48, fit = (len) => { let n = 1; while (n < 256 && n * 4 < len) n *= 2; return n; };

export function pack(state, have) {
  const ok = have?.v === V && have.k && have.l && typeof have.k === 'object' && typeof have.l === 'object', out = { v: V, delta: !!ok, k: {}, kt: {}, l: {} };
  for (const key in state) {
    const x = state[key];
    if (!LISTS.includes(key)) { const t = sum(JSON.stringify(x) ?? '').toString('base64url', 0, 8); if (!ok || have.k[key] !== t) { out.k[key] = x ?? null; out.kt[key] = t; } continue; }
    const best = fit(x.length), had = ok && typeof have.l[key] === 'string' ? have.l[key].split('.') : null, n = had && had.length <= 256 && !(had.length & (had.length - 1)) && had.length >= best / 4 && had.length <= best * 4 ? had.length : best;
    const old = had?.length === n ? had : null, tag = Array(n).fill(0), b = {}, t = {};
    for (const y of x) { const i = spot(y.id, n); tag[i] = (tag[i] + tagOf(y)) % MOD; }
    const now = tag.map((y) => (y ? short(y) : ''));
    for (let i = 0; i < n; i++) if (!old || old[i] !== now[i]) { b[i] = []; t[i] = now[i]; }
    if (old && !Object.keys(b).length) continue;
    for (const y of x) b[spot(y.id, n)]?.push(y);
    out.l[key] = { n, b, t, c: x.length };
  }
  return out;
}

// Squeezed before it leaves, so a big answer stays far below what one reply may carry. Only for an app that says it can open it.
export function send(d, zip) {
  const s = JSON.stringify(d), small = zip === true && s.length > 1500;
  return new Response(small ? gzipSync(s, { level: 5 }) : s, { headers: { 'Content-Type': small ? 'application/gzip' : 'application/json', 'Cache-Control': 'no-store' } });
}
