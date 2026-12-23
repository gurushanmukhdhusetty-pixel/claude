// Runs once, inside a transaction, the first time v3 meets its database:
// makes the team structure, copies logins, people and projects from v2 (read only), and adds the December plan.
import { randomUUID as id } from 'node:crypto';
// plan.json holds real names and plans, so it is never committed. Copy plan.example.json to make one.
import plan from './plan.json' with { type: 'json' };

export const DEPTS = [['content', 'Content & Social Media'], ['events', 'Events & Sponsorships'], ['tech', 'Technology & Platform'], ['people', 'People Operations'], ['outreach', 'Outreach'], ['docs', 'Documentation']];
// Spellings vary: "th" and "t" count as the same.
const norm = (s) => String(s || '').toLowerCase().replace(/th/g, 't').replace(/[^a-z ]/g, '').trim();

export async function start(q) {
  const sp = {};
  for (const [i, [slug, name]] of [['founders', 'Founders'], ['core', 'Core team']].entries()) { sp[slug] = id(); await q('INSERT INTO v3_spaces (id, kind, slug, name, sort) VALUES ($1, $2, $2, $3, $4)', [sp[slug], slug, name, i]); }
  for (const [i, [slug, name]] of DEPTS.entries()) { sp[slug] = id(); await q('INSERT INTO v3_spaces (id, kind, slug, name, sort) VALUES ($1, $2, $3, $4, $5)', [sp[slug], 'dept', slug, name, i + 10]); }
  sp.mu = id();
  await q("INSERT INTO v3_spaces (id, kind, slug, name, sort) VALUES ($1, 'campus', 'mu', 'Cinematy @ MU', 20)", [sp.mu]);

  const has = async (t) => (await q('SELECT to_regclass($1) t', [t]))[0].t;
  const users = (await has('os_users')) ? await q('SELECT * FROM os_users ORDER BY created_at') : [];
  const olds = (await has('os_people')) && (await has('os_teams')) ? await q("SELECT p.*, t.name team FROM os_people p LEFT JOIN os_teams t ON t.id = p.team_id WHERE p.status = 'active' ORDER BY p.name") : [];
  const list = olds.map((p) => ({ old: p.id, name: p.name, title: p.role, team: p.team || '', phone: p.phone, email: p.email }));
  const same = (a, b) => { const x = norm(a), y = norm(b); return x === y || x.split(' ')[0] === y || y.split(' ')[0] === x; };
  const only = (f) => { const m = list.filter(f); return m.length === 1 ? m[0] : null; };
  for (const u of users) {
    const p = list.find((x) => !x.user && norm(x.name) === norm(u.name)) || only((x) => !x.user && same(x.name, u.name));
    if (p) p.user = u; else list.push({ name: u.name, title: '', team: '', user: u });
  }
  for (const [name, title, slug] of plan.core) {
    const m = list.filter((x) => !x.core && norm(x.name).split(' ').includes(norm(name)));
    const p = m.find((x) => x.user) || m[0] || (list.push({ name }), list.at(-1));
    Object.assign(p, { core: name, title, space: slug && sp[slug], pos: 'head', founder: !slug });
  }
  const guess = (t) => (/mahindra|\bmu\b/i.test(t) ? sp.mu : /content|media/i.test(t) ? sp.content : /event/i.test(t) ? sp.events : /tech/i.test(t) ? sp.tech : /people|hr\b/i.test(t) ? sp.people : /outreach/i.test(t) ? sp.outreach : /document/i.test(t) ? sp.docs : null);
  const byOld = {}, byCore = {};
  const founderIn = list.some((p) => p.founder && p.user);
  for (const p of list) {
    p.id = id(); if (p.old) byOld[p.old] = p.id; if (p.core) byCore[p.core] = p.id;
    await q(`INSERT INTO v3_people (id, name, title, space_id, pos, phone, email, is_founder, username, pass_hash, must_change) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [p.id, p.name, p.title || '', p.core ? p.space : guess(p.team || ''), p.pos || 'member', p.phone || '', p.email || '', !!(p.founder || (!founderIn && p.user?.is_founder)), p.user?.username || null, p.user?.pass_hash || null, p.user ? p.user.must_change : true]);
  }
  const who = async (n) => {
    if (!n) return null;
    if (byCore[n]) return byCore[n];
    const m = list.find((x) => norm(x.name).split(' ').includes(norm(n)));
    if (m) return (byCore[n] = m.id);
    byCore[n] = id();
    await q("INSERT INTO v3_people (id, name, space_id) VALUES ($1, $2, $3)", [byCore[n], n, sp.events]);
    return byCore[n];
  };
  const task = async (col, ref, t) => q(`INSERT INTO v3_tasks (id, ${col}, step, text, about, who, helpers, wait, done_at, subs) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [id(), ref, t.step || '', t.text, t.about || '', await who(t.who), await Promise.all((t.help || []).map(who)), t.wait || '', t.done ? new Date() : null, JSON.stringify((t.subs || []).map((text) => ({ id: id(), text, done: false })))]);
  for (const e of plan.events) {
    const eid = id();
    await q('INSERT INTO v3_events (id, name, date, about, lead_id, steps, size) VALUES ($1,$2,$3,$4,$5,$6,$7)', [eid, e.name, e.date, e.about || '', await who(e.lead), e.steps, e.size || 'minor']);
    for (const t of e.tasks) await task('event_id', eid, t);
    for (const n of e.notes || []) await q('INSERT INTO v3_pins (id, event_id, title, body) VALUES ($1,$2,$3,$4)', [id(), eid, n.title, n.body]);
  }
  for (const [slug, tasks] of Object.entries(plan.departments)) for (const t of tasks) await task('space_id', sp[slug], t);
  if (await has('os_projects')) {
    for (const p of await q('SELECT *, date::text d FROM os_projects')) {
      const st = { done: 'done', cancelled: 'declined' }[p.status] || 'on';
      await q('INSERT INTO v3_events (id, name, date, place, about, lead_id, status) VALUES ($1,$2,$3,$4,$5,$6,$7)', [id(), p.name, p.d, p.location, p.notes, byOld[p.lead_id] || null, st]);
    }
  }
  await q("INSERT INTO v3_settings (key, value) VALUES ('stages', $1), ('started', 'true')", [JSON.stringify(['Script', 'Shoot', 'Edit', 'Review', 'Scheduled'])]);
}
