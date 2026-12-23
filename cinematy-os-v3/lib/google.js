// Makes Google Meet links from one founder's Google account. Off until GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set.
// The key Google gives us is kept locked in the database and never sent to a screen. It can only make and change meetings made here.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { q } from './db';
import { no } from './ops';

const { GOOGLE_CLIENT_ID: ID, GOOGLE_CLIENT_SECRET: SECRET } = process.env, TEST = process.env.LOCAL_HTTP && process.env.GOOGLE_TEST;
export const ready = !!(ID && SECRET);
const AUTH = TEST ? TEST + '/auth' : 'https://accounts.google.com/o/oauth2/v2/auth', TOKEN = TEST ? TEST + '/token' : 'https://oauth2.googleapis.com/token', MEET = TEST ? TEST + '/spaces' : 'https://meet.googleapis.com/v2/spaces';
const lock = () => createHash('sha256').update(process.env.SESSION_SECRET + '|google').digest();
const seal = (t) => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', lock(), iv), b = Buffer.concat([c.update(t, 'utf8'), c.final()]); return [iv, c.getAuthTag(), b].map((x) => x.toString('base64url')).join('.'); };
const open = (s) => { const [iv, tag, b] = s.split('.').map((x) => Buffer.from(x, 'base64url')), d = createDecipheriv('aes-256-gcm', lock(), iv); d.setAuthTag(tag); return d.update(b, undefined, 'utf8') + d.final('utf8'); };
const ask = (url, o) => fetch(url, { ...o, method: 'POST', signal: AbortSignal.timeout(9000) });
const token = (x) => ask(TOKEN, { body: new URLSearchParams({ client_id: ID, client_secret: SECRET, ...x }) });

export const signInUrl = (back, state) => `${AUTH}?${new URLSearchParams({ client_id: ID, redirect_uri: back, response_type: 'code', scope: 'https://www.googleapis.com/auth/meetings.space.created', access_type: 'offline', prompt: 'consent', state })}`;
export async function connect(u, code, back) {
  const r = await token({ code, redirect_uri: back, grant_type: 'authorization_code' }), d = await r.json().catch(() => ({}));
  if (!r.ok || !d.refresh_token) { console.error('google', r.status, d.error); return false; }
  await q("INSERT INTO v3_settings (key, value) VALUES ('google', $1) ON CONFLICT (key) DO UPDATE SET value = excluded.value", [JSON.stringify({ key: seal(d.refresh_token), by: u.id, at: new Date() })]);
  return true;
}
export async function meetLink() {
  const [s] = await q("SELECT value FROM v3_settings WHERE key = 'google'"), sorry = 'Google didn’t answer. Try again, or paste a link.';
  if (!ready || !s) no('Google Meet isn’t connected. Paste a link instead.');
  let r, d;
  try { r = await token({ refresh_token: open(s.value.key), grant_type: 'refresh_token' }); d = await r.json(); } catch (e) { console.error('google', e.message); no(sorry); }
  if (!r.ok) {
    console.error('google', r.status, d.error);
    if (d.error === 'invalid_grant') { await q("DELETE FROM v3_settings WHERE key = 'google' AND value = $1", [JSON.stringify(s.value)]); no('Google Meet needs connecting again. A founder can do it from Meetings.'); }
    no(sorry);
  }
  // Anyone with the link can walk straight in, so nobody waits outside for the host.
  try { r = await ask(MEET, { headers: { Authorization: `Bearer ${d.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ config: { accessType: 'OPEN' } }) }); d = await r.json(); } catch (e) { console.error('google', e.message); no(sorry); }
  if (!r.ok || !/^https:\/\/meet\.google\.com\/[a-z-]+$/.test(d.meetingUri)) { console.error('google meet', r.status, d.error?.status); no(sorry); }
  return d.meetingUri;
}
export const disconnect = () => q("DELETE FROM v3_settings WHERE key = 'google'");
