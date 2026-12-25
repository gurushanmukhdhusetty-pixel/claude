// Everything one person may see.
import { q } from './db';
import { fresh, isOld, personal } from './cache';
import * as R from './rules';
import { keys } from './push';
import { ready } from './google';
import { mayChat } from './chat';

// What someone can open. The one place that decides it, for what is sent at once and for what is fetched later.
function sight(u, d) {
  const events = d.events.filter((e) => R.seesEvent(u, e)), evs = new Set(events.map((e) => e.id)), sps = new Set(d.spaces.filter((s) => R.inSpace(u, s)).map((s) => s.id)), all = new Set(d.events.map((e) => e.id));
  const near = (x) => (x.event_id ? evs.has(x.event_id) : sps.has(x.space_id)), mine = new Set(d.meetings.filter((m) => R.inMeeting(u, m)).map((m) => m.id));
  // A task you were given always reaches you, even when its event isn't shared with your team. So do the tasks of a meeting you're in.
  return { events, evs, sps, near, sees: (t) => near(t) || ((R.onTask(u, t) || mine.has(t.meeting_id)) && (!t.event_id || all.has(t.event_id))) };
}
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
// Long finished tasks, and comments further back, for whoever may open them.
export async function older(u, { task, event, space, meeting, on, find }) {
  const c = await fresh(), { evs, sps, sees } = sight(u, c.list), id = [task, event, space, meeting, on].find((x) => typeof x === 'string' && UUID.test(x)), words = typeof find === 'string' ? find.toLowerCase().trim().split(/\s+/).filter(Boolean).slice(0, 6) : [];
  const field = task ? 'id' : event ? 'event_id' : space ? 'space_id' : meeting ? 'meeting_id' : null; if (!id && !words.length) return { tasks: [], comments: [] };
  if (on && id) {
    const t = c.map.tasks.get(id), open = evs.has(id) || sps.has(id) || (t ? sees(t) : c.map.posts.has(id) ? R.seesPost(u, c.map.posts.get(id)) : c.map.meetings.has(id) && R.seesMeeting(u, c.map.meetings.get(id), c.map.events.get(c.map.meetings.get(id).event_id), c.map.spaces.get(c.map.meetings.get(id).space_id)));
    return { tasks: [], comments: open ? await rows('SELECT * FROM v3_comments WHERE on_id = $1 AND NOT gone ORDER BY at DESC LIMIT 1000', [id]) : [] };
  }
  const tasks = (await rows(`SELECT * FROM v3_tasks x WHERE NOT gone AND done_at < now() - interval '59 days' AND ${field ? `${field} = $1` : `lower(text || ' ' || about || ' ' || subs::text) LIKE ALL ($1)`} ORDER BY done_at DESC LIMIT ${field ? 1000 : 60}`, [field ? id : words.map((w) => `%${w.replace(/[\\%_]/g, '\\$&')}%`)])).filter(sees);
  return { tasks, comments: tasks.length ? await rows('SELECT * FROM v3_comments WHERE on_id = ANY($1) AND NOT gone ORDER BY at DESC LIMIT 1000', [tasks.map((t) => t.id)]) : [] };
}
const rows = async (sql, p) => (await q(`SELECT coalesce(json_agg(z), '[]') a FROM (${sql}) z`, p))[0].a;

export async function state(u) {
  const [c, own, key] = await Promise.all([fresh(), personal(u.id), keys()]), d = { ...c.list, ...own, stages: c.stages, google: c.google };
  const core = R.isCore(u), head = R.isHead(u);
  const { events, evs, sps, near, sees } = sight(u, d), posts = d.posts.filter((p) => R.seesPost(u, p));
  const files = d.files.filter(near).map(({ tagged, gone, ...f }) => ({ ...f, tagged: tagged[u.id] || null }));
  const event = Object.fromEntries(d.events.map((e) => [e.id, e])), space = Object.fromEntries(d.spaces.map((x) => [x.id, x]));
  const old = { ...c.old }, tasks = d.tasks.filter((t) => { if (!isOld(t, event[t.event_id])) return sees(t); const h = t.event_id || t.space_id; old[h] = (old[h] || 0) + 1; return false; });
  const meetings = d.meetings.filter((m) => R.seesMeeting(u, m, event[m.event_id], space[m.space_id])).map((m) => ({ ...m, why: R.runsMeeting(u, m, event[m.event_id]) ? m.why : m.why[u.id] ? { [u.id]: m.why[u.id] } : {}, event_id: evs.has(m.event_id) ? m.event_id : null, space_id: sps.has(m.space_id) ? m.space_id : null, hidden: (!!m.event_id && !evs.has(m.event_id)) || (!!m.space_id && !sps.has(m.space_id)) }));
  const on = new Set([...meetings.map((m) => m.id), ...evs, ...sps, ...posts.map((p) => p.id), ...tasks.map((t) => t.id), ...files.map((f) => f.id)]);
  const comments = d.comments.filter((c) => on.has(c.on_id));
  // A space you can't open is never sent, not even its name. The one exception is the campus behind a post or event you already see.
  const named = new Set([...events, ...posts].map((x) => x.space_id));
  const met = new Set([...events.flatMap((e) => [e.lead_id, e.created_by]), ...posts.flatMap((p) => [p.who, p.editor, p.created_by]), ...tasks.flatMap((t) => [t.who, ...t.helpers]), ...comments.flatMap((c) => [c.who, ...c.tags]), ...files.flatMap((f) => [f.created_by, f.updated_by, f.tagged?.by]), ...meetings.flatMap((m) => [m.created_by, ...m.people]), ...d.alerts.map((a) => a.by)]);
  const people = d.people.map((p) => ({ ...p, space_kind: space[p.space_id]?.kind, space_slug: space[p.space_id]?.slug, also: p.also.filter((a) => space[a.space_id]).map((a) => ({ ...a, space_kind: space[a.space_id].kind, space_slug: space[a.space_id].slug })) })).filter((p) => met.has(p.id) || R.seesPerson(u, p)).map((p) => {
    const x = { id: p.id, name: p.name, title: p.title, space_id: core || sps.has(p.space_id) ? p.space_id : null, space_kind: p.space_kind, space_slug: p.space_slug, pos: p.pos, away: p.away, is_founder: p.is_founder,
      // A second role that is still waiting for a yes is only shown to the people who can do something about it.
      also: p.also.filter((a) => (a.ok ? core || p.id === u.id || sps.has(a.space_id) || ['content', 'events'].includes(a.space_slug) : head || a.by === u.id || R.leads(u, a.space_id))).map((a) => (core || p.id === u.id || sps.has(a.space_id) ? a : { ...a, space_id: null })),
      core: R.guest(p) ? { ok: true, until: p.core.until } : p.core && !p.core.ok && head ? p.core : null };
    if (core || p.id === u.id || R.shares(u, p)) Object.assign(x, { phone: p.phone, email: p.email });
    if (R.manages(u, p) || p.id === u.id) Object.assign(x, { username: p.username, has_login: p.has_login });
    return x;
  });
  // A notice about something you can no longer open is not shown.
  const known = new Set([...on, ...people.map((p) => p.id)]), alerts = d.alerts.filter((a) => { const id = /[0-9a-f-]{36}(?=(\/chat)?$)/.exec(a.link); return !id || a.kind === 'notice' || known.has(id[0]); });
  return {
    meetings, alerts, chat: mayChat(u) ? d.chat : null, reminders: d.reminders, mute: u.mute, push: { key: key.public, mine: d.devices }, google: d.google && ready ? 'on' : ready && u.is_founder ? 'off' : null,
    build: process.env.BUILD, me: u.id, must_change: u.must_change, read_at: u.read_at, stages: d.stages,
    spaces: d.spaces.filter((s) => sps.has(s.id) || named.has(s.id)).map((s) => (sps.has(s.id) ? { ...s, open: true } : { id: s.id, kind: s.kind, slug: s.slug, name: s.name, sort: s.sort })),
    people, events: core ? events : events.map((e) => ({ ...e, shared: e.shared.filter((x) => sps.has(x)) })), posts, tasks, pins: d.pins.filter(near), files, comments,
    // How many long finished tasks each event and space has, and whether there are more comments than these.
    old: Object.fromEntries(Object.entries(old).filter(([h]) => evs.has(h) || sps.has(h))), cut: c.full.comments,
    // Everyone else sees that a date is taken, but not what for.
    taken: core ? [] : d.events.filter((e) => e.date && !e.space_id && !evs.has(e.id) && e.status === 'on').map((e) => ({ id: e.id, date: e.date, kind: 'event' }))
      .concat(R.isTeam(u) ? [] : d.posts.filter((p) => p.date && !p.space_id && p.stage === 'Scheduled').map((p) => ({ id: p.id, date: p.date, kind: 'post' }))),
  };
}
