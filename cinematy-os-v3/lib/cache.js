// What everyone's work is made of, kept in this server's memory. The database is asked only for the rows that changed since last time.
// Postgres marks every row with the transaction that last wrote it (xmin), so nothing needs to be added to the tables.
import { q } from './db';
import * as Y from './sync';
import { MISSED } from './chat';

const FIELDS = {
  spaces: '*', events: '*', posts: '*', tasks: '*', pins: '*', comments: '*', meetings: '*',
  files: 'id, event_id, space_id, kind, title, tagged, updated_at, updated_by, created_by, created_at, gone',
  people: 'id, name, title, space_id, pos, phone, email, away, is_founder, also, core, username, pass_hash IS NOT NULL has_login, gone',
};
// Only the newest of these are kept. Older comments are fetched when someone opens what they are on.
export const NEWEST = { comments: 800, meetings: 400 };
// A task finished over 60 days ago, whose event is over too, is fetched only when someone looks for it.
const DAYS = 60, REST = 6 * 36e5, ago = (n) => Date.now() - n * 864e5;
const quiet = (e) => !!e && (e.status === 'done' || (!!e.date && +new Date(e.date) < ago(DAYS)));
export const isOld = (t, e) => !!t.done_at && +new Date(t.done_at) < ago(DAYS) && (!t.event_id || quiet(e));
export const OLD = `x.done_at < now() - interval '${DAYS} days' AND (x.event_id IS NULL OR EXISTS (SELECT 1 FROM v3_events e WHERE e.id = x.event_id AND (e.status = 'done' OR e.date < current_date - ${DAYS})))`;

const SNAP = 'pg_snapshot_xmin(pg_current_snapshot())::xid::text snap', SETTINGS = "(SELECT value FROM v3_settings WHERE key = 'stages') stages, (SELECT count(*) FROM v3_settings WHERE key = 'google')::int google";
const all = (t) => `(SELECT coalesce(json_agg(x), '[]') FROM (SELECT ${FIELDS[t]} FROM v3_${t} x WHERE NOT gone ${t === 'comments' ? "AND on_kind <> 'space'" : ''} ${t === 'tasks' ? `AND (${OLD}) IS NOT TRUE` : NEWEST[t] ? `ORDER BY at DESC LIMIT ${NEWEST[t] + 200}` : ''}) x) ${t}`;
const some = (t) => `(SELECT json_agg(x) FROM (SELECT ${FIELDS[t]} FROM v3_${t} x WHERE age(x.xmin) <= age($1::text::xid) ${t === 'comments' ? "AND on_kind <> 'space'" : ''}) x) ${t}`;
const FULL = `SELECT ${SNAP}, ${SETTINGS}, ${Object.keys(FIELDS).map(all)}, (SELECT coalesce(json_object_agg(h, n), '{}') FROM (SELECT coalesce(event_id, space_id) h, count(*) n FROM v3_tasks x WHERE NOT gone AND ${OLD} GROUP BY 1) y) old`;
const NEWS = `SELECT ${SNAP}, age($1::text::xid) < 0 behind, ${SETTINGS}, ${Object.keys(FIELDS).map(some)}`;

let c = null, busy = null, next = null;
async function pull() {
  if (c && Date.now() - c.born < REST) {
    const [d] = await q(NEWS, [c.snap]);
    if (!d.behind && patch(d)) return c;
  }
  const [d] = await q(FULL), n = { born: Date.now(), snap: d.snap, stages: d.stages, google: d.google, old: d.old, map: {}, list: {}, full: {} };
  for (const t in FIELDS) { n.map[t] = new Map(d[t].map((x) => [x.id, x])); n.full[t] = !!NEWEST[t] && d[t].length > NEWEST[t]; order(n, t); }
  return (c = n);
}
const order = (n, t) => { const a = [...n.map[t].values()].sort(Y.ORDER[t]); n.list[t] = NEWEST[t] ? a.slice(-NEWEST[t]) : a; };
// Puts the changed rows in place. Says no when it can't be sure of the result, and then everything is read again.
function patch(d) {
  const was = c.map;
  for (const x of d.tasks || []) if (!was.tasks.has(x.id) && +new Date(x.created_at) < ago(DAYS - 1)) return false; // an old one was changed or brought back
  for (const e of d.events || []) if (was.events.has(e.id) && quiet(was.events.get(e.id)) !== quiet(e)) return false; // an event was closed or opened again
  for (const t in NEWEST) if (c.full[t] && was[t].size - (d[t] || []).filter((x) => x.gone).length < NEWEST[t]) return false;
  for (const t in FIELDS) {
    if (!d[t]) continue;
    for (const x of d[t]) x.gone ? was[t].delete(x.id) : was[t].set(x.id, x);
    if (NEWEST[t] && was[t].size > NEWEST[t]) c.full[t] = true;
    order(c, t);
  }
  Object.assign(c, { snap: d.snap, stages: d.stages, google: d.google });
  return true;
}
// People asking at the same moment share one look at the database. It always starts after you asked, so you see your own change.
export function fresh() {
  if (next) return next;
  const go = () => { next = null; return (busy = pull()); };
  return (next = busy ? busy.then(go, go) : Promise.resolve().then(go));
}

// Someone's own notifications, kept the same way.
const own = new Map();
export async function personal(id) {
  let o = own.get(id); if (o && Date.now() - o.born > REST) o = null;
  const [d] = await q(`SELECT ${SNAP}, ${o ? 'age($2::text::xid) < 0' : 'false'} behind,
    (SELECT coalesce(json_agg(x ORDER BY x.at DESC), '[]') FROM (SELECT id, kind, by, title, text, link, at, read_at FROM v3_alerts x WHERE person_id = $1 AND kind <> 'chat' ${o ? 'AND age(x.xmin) <= age($2::text::xid)' : ''} ORDER BY at DESC LIMIT 60) x) alerts,
    (SELECT coalesce(json_agg(json_build_object('task_id', task_id, 'at', at) ORDER BY at, task_id), '[]') FROM v3_reminders WHERE person_id = $1 AND sent_at IS NULL) reminders,
    (SELECT coalesce(json_agg(right(endpoint, 24) ORDER BY endpoint), '[]') FROM v3_push WHERE person_id = $1) devices, ${MISSED} chat`, o ? [id, o.snap] : [id]);
  if (d.behind) { own.delete(id); return personal(id); }
  const map = new Map((o?.alerts || []).map((a) => [a.id, a])); for (const a of d.alerts) map.set(a.id, a);
  const alerts = [...map.values()].sort(Y.ORDER.alerts).slice(0, 60);
  // Two requests can finish out of order, so a slower, older answer never replaces a newer one.
  if (own.get(id) === o || !own.has(id)) own.set(id, { born: o?.born || Date.now(), snap: d.snap, alerts });
  return { alerts, reminders: d.reminders, devices: d.devices, chat: d.chat };
}
