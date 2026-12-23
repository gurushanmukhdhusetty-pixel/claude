// Who hears about what. Changes note it down as they happen, and it goes out once the reply has been sent.
import { randomUUID } from 'node:crypto';
import { q, PERSON } from './db';
import { push } from './push';
import { asText } from './md';
import * as R from './rules';

const TZ = 'Asia/Kolkata', f = (o) => { const x = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...o }); return (d) => x.format(new Date(d)); };
export const clock = (d) => f({ hour: 'numeric', minute: '2-digit', hour12: true })(d).replace(' ', '\u00a0');
const ymd = f({ year: 'numeric', month: '2-digit', day: '2-digit' }), wd = f({ weekday: 'short', day: 'numeric', month: 'short' });
export const isoDay = (d) => ymd(d).split('/').reverse().join('-');
export const onDay = (s) => { const n = Math.round((Date.parse(s) - Date.parse(isoDay(Date.now()))) / 864e5); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : wd(s + 'T12:00:00+05:30'); };
export const when = (d) => { const x = onDay(isoDay(d)); return `${x[0].toUpperCase()}${x.slice(1)}, ${clock(d)}`; };
export const short = (t, n = 140) => { const x = asText(t || '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n - 1).trimEnd() + '…' : x; };
export const everyone = () => q(`${PERSON} WHERE NOT p.gone AND p.pass_hash IS NOT NULL`);

// Puts a notice aside. to: ids, or a function that picks them out of everyone. Nobody is told about their own change.
export const tell = (u, to, kind, title, link, text = '', o = {}) => (u.out ??= []).push({ to, kind, title, link, text, ...o });
export const later = (u, m) => (u.due ??= []).push(m);

export async function send(u) {
  const out = u.out || []; u.out = []; if (!out.length) return;
  const all = await everyone(), rows = [], to = {};
  for (const n of out) {
    const pick = typeof n.to === 'function' ? n.to : (p) => n.to.includes(p.id);
    // One change, one notice each: the first one that fits a person is the one they get.
    for (const p of all) if (p.id !== u.id && !rows.some((r) => r.p === p && r.n.link === n.link) && pick(p)) rows.push({ p, n, id: randomUUID() });
  }
  if (!rows.length) return;
  await q(`INSERT INTO v3_alerts (id, person_id, kind, by, title, text, link) SELECT * FROM unnest($1::uuid[], $2::uuid[], $3::text[], $4::uuid[], $5::text[], $6::text[], $7::text[])`,
    [rows.map((r) => r.id), rows.map((r) => r.p.id), rows.map((r) => r.n.kind), rows.map(() => u.id || null), rows.map((r) => r.n.title), rows.map((r) => r.n.text), rows.map((r) => r.n.link)]);
  const un = Object.fromEntries((await q('SELECT person_id, count(*)::int n FROM v3_alerts WHERE read_at IS NULL AND person_id = ANY($1::uuid[]) GROUP BY 1', [rows.map((r) => r.p.id)])).map((r) => [r.person_id, r.n]));
  for (const { p, n } of rows) if (!n.quiet && !p.mute.includes(n.kind)) to[p.id] = to[p.id] ? { ...to[p.id], title: `${to[p.id].more + 1} new for you`, body: [to[p.id].first, n.title].join('\n'), url: '/', tag: 'many', more: to[p.id].more + 1 } : { title: n.title, body: n.text, url: n.link, tag: n.link, n: un[p.id], more: 1, first: n.title, ttl: n.ttl };
  await push(to);
}
// Everyone a comment is for: the people tagged in it, and the people whose thing it is about.
export const aboutThem = (kind, x, tags) => (p) => tags.includes(p.id) || (kind === 'event' ? x.lead_id === p.id : kind === 'post' ? [x.who, x.editor, x.created_by].includes(p.id) : kind === 'task' ? R.onTask(p, x) || x.created_by === p.id : kind === 'meeting' ? x.people.includes(p.id) || x.created_by === p.id : kind === 'file' ? x.created_by === p.id : x.kind === 'founders' ? p.is_founder : x.kind === 'core' ? R.isCore(p) : R.home(p, x.id));
