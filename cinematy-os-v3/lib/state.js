// Everything one person may see, in a single database call.
import { q } from './db';
import * as R from './rules';

export async function state(u) {
  const t = (n, order) => `(SELECT coalesce(json_agg(x ORDER BY ${order}), '[]') FROM v3_${n} x WHERE NOT x.gone) ${n}`;
  const [d] = await q(`SELECT ${t('spaces', 'x.sort, x.name')}, ${t('events', 'x.date NULLS LAST, x.created_at')}, ${t('posts', 'x.date NULLS LAST, x.created_at')}, ${t('tasks', 'x.created_at')}, ${t('pins', 'x.created_at')},
    (SELECT coalesce(json_agg(x ORDER BY x.updated_at DESC), '[]') FROM (SELECT id, event_id, space_id, kind, title, tagged, updated_at, updated_by, created_by, created_at FROM v3_files WHERE NOT gone) x) files,
    (SELECT coalesce(json_agg(x ORDER BY x.at), '[]') FROM (SELECT * FROM v3_comments WHERE NOT gone ORDER BY at DESC LIMIT 800) x) comments,
    (SELECT coalesce(json_agg(x ORDER BY x.is_founder DESC, x.is_founder AND x.title <> 'Founder', x.name), '[]') FROM (SELECT id, name, title, space_id, pos, phone, email, away, is_founder, also, username, pass_hash IS NOT NULL has_login FROM v3_people WHERE NOT gone) x) people,
    (SELECT value FROM v3_settings WHERE key = 'stages') stages`);
  const core = R.isCore(u);
  const events = d.events.filter((e) => R.seesEvent(u, e)), posts = d.posts.filter((p) => R.seesPost(u, p));
  const evs = new Set(events.map((e) => e.id)), sps = new Set(d.spaces.filter((s) => R.inSpace(u, s)).map((s) => s.id)), all = new Set(d.events.map((e) => e.id));
  const near = (x) => (x.event_id ? evs.has(x.event_id) : sps.has(x.space_id));
  // A task you were given always reaches you, even when its event isn't shared with your team.
  const tasks = d.tasks.filter((t) => near(t) || (R.onTask(u, t) && (!t.event_id || all.has(t.event_id))));
  const files = d.files.filter(near).map(({ tagged, ...f }) => ({ ...f, tagged: tagged[u.id] || null }));
  const on = new Set([...evs, ...sps, ...posts.map((p) => p.id), ...tasks.map((t) => t.id), ...files.map((f) => f.id)]);
  const comments = d.comments.filter((c) => on.has(c.on_id)), space = Object.fromEntries(d.spaces.map((x) => [x.id, x]));
  // A space you can't open is never sent, not even its name. The one exception is the campus behind a post or event you already see.
  const named = new Set([...events, ...posts].map((x) => x.space_id));
  const met = new Set([...events.flatMap((e) => [e.lead_id, e.created_by]), ...posts.flatMap((p) => [p.who, p.editor, p.created_by]), ...tasks.flatMap((t) => [t.who, ...t.helpers]), ...comments.flatMap((c) => [c.who, ...c.tags]), ...files.flatMap((f) => [f.created_by, f.updated_by, f.tagged?.by])]);
  const people = d.people.map((p) => ({ ...p, space_kind: space[p.space_id]?.kind, space_slug: space[p.space_id]?.slug, also: p.also.filter((a) => space[a.space_id]).map((a) => ({ ...a, space_kind: space[a.space_id].kind, space_slug: space[a.space_id].slug })) })).filter((p) => met.has(p.id) || R.seesPerson(u, p)).map((p) => {
    const x = { id: p.id, name: p.name, title: p.title, space_id: core || sps.has(p.space_id) ? p.space_id : null, space_kind: p.space_kind, space_slug: p.space_slug, pos: p.pos, away: p.away, is_founder: p.is_founder,
      // A second role that is still waiting for a yes is only shown to the people who can do something about it.
      also: p.also.filter((a) => (a.ok ? core || p.id === u.id || sps.has(a.space_id) || ['content', 'events'].includes(a.space_slug) : core || a.by === u.id || R.leads(u, a.space_id))).map((a) => (core || p.id === u.id || sps.has(a.space_id) ? a : { ...a, space_id: null })) };
    if (core || p.id === u.id || R.shares(u, p)) Object.assign(x, { phone: p.phone, email: p.email });
    if (R.manages(u, p) || p.id === u.id) Object.assign(x, { username: p.username, has_login: p.has_login });
    return x;
  });
  return {
    me: u.id, must_change: u.must_change, read_at: u.read_at, stages: d.stages,
    spaces: d.spaces.filter((s) => sps.has(s.id) || named.has(s.id)).map((s) => (sps.has(s.id) ? { ...s, open: true } : { id: s.id, kind: s.kind, slug: s.slug, name: s.name, sort: s.sort })),
    people, events: core ? events : events.map((e) => ({ ...e, shared: e.shared.filter((x) => sps.has(x)) })), posts, tasks, pins: d.pins.filter(near), files, comments,
    // Everyone else sees that a date is taken, but not what for.
    taken: core ? [] : d.events.filter((e) => e.date && !e.space_id && !evs.has(e.id) && e.status === 'on').map((e) => ({ id: e.id, date: e.date, kind: 'event' }))
      .concat(R.isTeam(u) ? [] : d.posts.filter((p) => p.date && !p.space_id && p.stage === 'Scheduled').map((p) => ({ id: p.id, date: p.date, kind: 'post' }))),
  };
}
