// Notifications on phones and laptops. Each device gives us its own address, and messages to it are locked with that device's key.
import { createECDH } from 'node:crypto';
import { generateRequestDetails } from 'web-push';
import { q } from './db';

// Only the real notification services of Google, Mozilla, Apple and Microsoft are ever called.
const HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
export const okEndpoint = (e) => { try { const u = new URL(e); return e.length < 1000 && ((u.protocol === 'https:' && !u.port && HOSTS.test(u.hostname)) || (!!process.env.LOCAL_HTTP && u.hostname === 'localhost')); } catch { return false; } };
let vapid;
export async function keys() {
  if (vapid) return vapid;
  const e = createECDH('prime256v1'); e.generateKeys(); const k = e.getPrivateKey();
  await q("INSERT INTO v3_settings (key, value) VALUES ('vapid', $1) ON CONFLICT (key) DO NOTHING", [JSON.stringify({ public: e.getPublicKey('base64url'), private: Buffer.concat([Buffer.alloc(32 - k.length), k]).toString('base64url') })]);
  return (vapid = (await q("SELECT value FROM v3_settings WHERE key = 'vapid'"))[0].value);
}
async function one(d, m) {
  // A test copy never reaches a real phone, even when real people's devices are in it.
  if (!!process.env.LOCAL_HTTP && new URL(d.endpoint).hostname !== 'localhost') return;
  try {
    const k = await keys(), r = generateRequestDetails({ endpoint: d.endpoint, keys: d.keys }, JSON.stringify(m), { TTL: m.ttl || 86400, urgency: 'high', vapidDetails: { subject: 'https://cinematy-os.vercel.app', publicKey: k.public, privateKey: k.private } });
    const a = await fetch(r.endpoint, { method: r.method, headers: r.headers, body: r.body, redirect: 'error', signal: AbortSignal.timeout(8000) });
    if ([404, 410].includes(a.status)) await q('DELETE FROM v3_push WHERE endpoint = $1', [d.endpoint]); // the app was removed, or notifications were switched off there
    else if (!a.ok) console.error('push', a.status, new URL(d.endpoint).hostname);
  } catch (e) { console.error('push', e.message); }
}
// to: { person id: { title, body, url, tag, n } }
export async function push(to) {
  const ids = Object.keys(to); if (!ids.length) return;
  const list = await q('SELECT d.* FROM v3_push d JOIN v3_people p ON p.id = d.person_id WHERE d.person_id = ANY($1::uuid[]) AND NOT p.gone AND p.pass_hash IS NOT NULL', [ids]);
  await Promise.all(list.map((d) => one(d, to[d.person_id])));
}
// The first one, sent the moment someone switches notifications on, so they know it works.
export const hello = (sub, name) => one(sub, { title: `You’re set, ${name}`, body: 'Tasks, tags and meetings will reach you here.', url: '/', tag: 'hello' });
