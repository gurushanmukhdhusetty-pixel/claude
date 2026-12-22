// Every change goes through here. Each action checks who is asking before it touches anything.
import { randomUUID } from 'node:crypto';
import { q, PERSON } from './db';
import { hash, okPass, okUser } from './auth';
import * as R from './rules';
import { starter } from './sheet';

export class Oops extends Error {}
export const no = (m) => { throw new Oops(m); };
export const DENY = 'You don’t have access to do that.';
export const isId = (v) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
const S = (n) => (v) => String(v ?? '').trim().slice(0, n);
const U = (v) => (isId(v) ? v : null);
const Us = (v) => [...new Set((Array.isArray(v) ? v : []).filter(isId))].slice(0, 30);
const D = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) ? v : null);
const Url = (v) => { let s = S(1000)(v); if (!s) return ''; if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s; let x; try { x = new URL(s); } catch { no('That link doesn’t look right.'); } if (!/^https?:$/.test(x.protocol)) no('Links must start with https://'); return s; };
const Steps = (v) => { const a = [...new Set((Array.isArray(v) ? v : String(v || '').split(',')).map(S(24)).filter(Boolean))].slice(0, 6); return a.length ? a : ['Plan']; };
// A task's sub-tasks: a short list of lines, each with its own tick.
// The screen may send its own ids, so a line can be ticked before the server has answered.
const Lines = (v) => { const seen = new Set(); return (Array.isArray(v) ? v : []).map((x) => ({ id: isId(x?.id) && !seen.has(x.id) && seen.add(x.id) ? x.id : randomUUID(), text: S(200)(typeof x === 'object' ? x?.text : x), done: false })).filter((x) => x.text).slice(0, 30); };
export const KINDS = ['Reel', 'Post', 'Carousel', 'Story', 'Podcast', 'Other'];
const POS = R.POSTS;

const T = {
  event: ['v3_events', { name: S(120), date: D, place: S(160), about: S(20000), lead_id: U, steps: Steps, shared: Us, size: (v) => (R.SIZES.includes(v) ? v : 'minor') }, 'name'],
  task: ['v3_tasks', { step: S(24), text: S(300), about: S(20000), who: U, helpers: Us, due: D, wait: S(160) }, 'text'],
  post: ['v3_posts', { title: S(140), kind: (v) => (KINDS.includes(v) ? v : 'Reel'), event_id: U, who: U, date: D, idea: S(20000), script: S(60000), shoot_date: D, shoot_place: S(160), crew: S(600), editor: U, drive: Url, caption: S(4000), live_url: Url }, 'title'],
  pin: ['v3_pins', { title: S(140), body: S(20000), url: Url }, null],
  file: ['v3_files', { title: S(140) }, null],
  person: ['v3_people', { name: S(80), title: S(80), space_id: U, pos: S(20), phone: S(30), email: S(120), away: (v) => v === true }, 'name'],
  space: ['v3_spaces', { name: S(80), about: S(2000) }, 'name'],
  comment: ['v3_comments', {}, null],
};
const LONG = new Set(['about', 'idea', 'script', 'caption', 'body']);
export const row = async (table, id) => (isId(id) ? (await q(`SELECT * FROM ${table} WHERE id = $1`, [id]))[0] : null) || no('That item is no longer here. Refresh to see the latest.');
const pick = (kind, data) => { const o = {}; for (const [k, f] of Object.entries(T[kind][1])) if (data && k in data) o[k] = f(data[k]); return o; };

// Can u change things inside this parent (an event, or a department or campus)?
export async function parentOk(u, x) {
  if (x.event_id) { const e = await row('v3_events', x.event_id); return !e.gone && R.seesEvent(u, e); }
  return !!x.space_id && R.inSpace(u, await row('v3_spaces', x.space_id));
}
async function mayEdit(u, kind, x) {
  if (kind === 'event') return R.isCore(u) || x.lead_id === u.id || R.proposesFor(u, x.space_id);
  if (kind === 'post') return R.seesPost(u, x);
  if (kind === 'task') return R.onTask(u, x) || parentOk(u, x);
  if (kind === 'pin' || kind === 'file') return parentOk(u, x);
  if (kind === 'space') return R.inSpace(u, x) && (R.isCore(u) || R.isCampusHead(u));
  if (kind === 'person') return R.manages(u, x);
  if (kind === 'comment') return x.who === u.id || u.is_founder;
  return false;
}

async function checkPlace(u, p, selfId) {
  const sp = p.space_id ? await row('v3_spaces', p.space_id) : null;
  if (sp && !POS[sp.kind]) no('Pick a team or a campus for them.');
  if (!R.canManageAll(u) && !R.leads(u, p.space_id)) no('You can add people to your own team only.');
  p.pos = sp && POS[sp.kind].includes(p.pos) ? p.pos : 'member';
  if (!R.canManageAll(u) && p.pos === 'head') no('Only the founders or People Operations can make someone a head.');
  await room(p.space_id, p.pos, selfId);
}
// Two people at most in each head's position, counting second roles.
async function room(space_id, pos, selfId) {
  if (pos === 'member') return;
  const [{ n }] = await q('SELECT count(*)::int n FROM v3_people WHERE ((space_id = $1 AND pos = $2) OR also @> $4::jsonb) AND NOT gone AND id <> $3', [space_id, pos, selfId || randomUUID(), JSON.stringify([{ space_id, pos, ok: true }])]);
  if (n >= 2) no('That position already has two people.');
}
async function refs(u, kind, o, x = {}) {
  const ids = [o.who, o.lead_id, o.editor, ...(o.helpers || [])].filter(Boolean);
  if (ids.length) {
    const people = await q(`${PERSON} WHERE p.id = ANY($1::uuid[]) AND NOT p.gone`, [ids]);
    if (people.length < new Set(ids).size) no('That person is no longer on the team.');
    const home = kind === 'task' && (o.space_id || x.space_id);
    if (home) { const sp = await row('v3_spaces', home), out = people.find((p) => !R.inSpace(p, sp)); if (out) no(`${out.name} can’t open this space, so they wouldn’t see the task.`); }
  }
  if (kind === 'post' && o.event_id && !(await parentOk(u, { event_id: o.event_id }))) no(DENY);
  if (kind === 'event' && 'shared' in o) {
    if (!R.isCore(u)) delete o.shared;
    else o.shared = (await q("SELECT id FROM v3_spaces WHERE kind IN ('campus', 'dept') AND id = ANY($1::uuid[])", [o.shared])).map((r) => r.id);
  }
}
const insert = (table, o) => { const k = Object.keys(o); return q(`INSERT INTO ${table} (${k.join(', ')}) VALUES (${k.map((_, i) => '$' + (i + 1)).join(', ')})`, Object.values(o)); };
const update = (table, id, o) => { const k = Object.keys(o); return k.length ? q(`UPDATE ${table} SET ${k.map((c, i) => `${c} = $${i + 2}`).join(', ')} WHERE id = $1`, [id, ...Object.values(o)]) : null; };
const one = async (id) => { const p = isId(id) && (await q(`${PERSON} WHERE p.id = $1 AND NOT p.gone`, [id]))[0]; return p || no('That person is no longer on the team.'); };
const stages = async () => (await q("SELECT value FROM v3_settings WHERE key = 'stages'"))[0].value;

const OPS = {
  async add(u, { kind, id: want, data = {} }) {
    if (!T[kind] || kind === 'comment') no('Unknown item.');
    const [table, , need] = T[kind], o = pick(kind, data), id = isId(want) ? want : randomUUID();
    if (need && !o[need]) no('Give it a name first.');
    if (kind === 'event') {
      o.space_id = R.isCore(u) ? U(data.space_id) : R.proposeCampus(u, data.space_id);
      if (!R.isCore(u) && !R.canPropose(u)) no('Only heads can add an event.');
      if (o.space_id && (await row('v3_spaces', o.space_id)).kind !== 'campus') o.space_id = null;
      o.status = o.space_id && !R.canApproveEvents(u) ? 'asked' : 'on';
    } else if (kind === 'post') {
      // Someone on a team and a campus says which one the post is for. Everyone else has only one answer.
      o.space_id = R.isCore(u) || (R.isTeam(u) && R.home(u, data.space_id)) ? U(data.space_id) : R.isTeam(u) ? null : R.campusOf(u, data.space_id);
      if (!R.isTeam(u) && !o.space_id) no(DENY);
      if (o.space_id && (await row('v3_spaces', o.space_id)).kind !== 'campus') { if (R.isCore(u)) no(DENY); o.space_id = null; }
    } else if (kind === 'task' || kind === 'pin' || kind === 'file') {
      o.event_id = U(data.event_id); o.space_id = o.event_id ? null : U(data.space_id);
      if (!(await parentOk(u, o))) no(DENY);
      if (kind === 'task') o.subs = JSON.stringify(Lines(data.subs));
      if (kind === 'file') { o.kind = data.kind === 'sheet' ? 'sheet' : 'doc'; o.updated_by = u.id; if (o.kind === 'sheet') o.data = JSON.stringify(starter(data.start, () => randomUUID().slice(0, 8))); }
      if (kind === 'pin' && !o.title && !o.body && !o.url) no('Write something first.');
    } else if (kind === 'person') {
      if (!R.canManageAll(u) && !R.isCampusHead(u) && !R.isDeptHead(u)) no(DENY);
      o.space_id ??= null; await checkPlace(u, o);
    } else if (kind === 'space') {
      if (!R.canManageAll(u)) no('Only the founders or People Operations can add a campus.');
      o.kind = 'campus'; o.sort = 30;
    }
    await refs(u, kind, o);
    await insert(table, { id, ...o, ...('created_by' in o || ['person', 'space'].includes(kind) ? {} : { created_by: u.id }) });
    return { id };
  },

  async set(u, { kind, id, data, was }) {
    if (!T[kind] || kind === 'comment') no('Unknown item.');
    const [table, , need] = T[kind], x = await row(table, id), o = pick(kind, data);
    if (x.gone) no('That was deleted. Undo the delete first.');
    if (kind === 'person' && x.id === u.id && !R.manages(u, x)) { for (const k of Object.keys(o)) if (!['name', 'phone', 'email', 'away'].includes(k)) delete o[k]; }
    else if (!(await mayEdit(u, kind, x))) no(DENY);
    if (need && need in o && !o[need]) no('It needs a name.');
    // Two people typing in the same box: keep both versions rather than lose one.
    for (const k of Object.keys(o)) if (LONG.has(k) && was && typeof was[k] === 'string' && was[k].trim() !== x[k].trim() && x[k].trim() !== o[k]) o[k] = `${x[k]}\n\n--- ${u.name} wrote this at the same time ---\n${o[k]}`;
    await refs(u, kind, o, x);
    if (kind === 'person' && x.is_founder) { delete o.space_id; delete o.pos; }
    if (kind === 'person' && ('space_id' in o || 'pos' in o)) {
      const p = { space_id: 'space_id' in o ? o.space_id : x.space_id, pos: o.pos ?? x.pos };
      if (x.id === u.id && !u.is_founder && (p.space_id !== x.space_id || p.pos !== x.pos)) no('Someone else has to change your position.');
      await checkPlace(u, p, x.id); Object.assign(o, p);
      // Moving into the team they already helped makes it their one role.
      if (x.also.some((a) => a.space_id === p.space_id)) o.also = JSON.stringify(x.also.filter((a) => a.space_id !== p.space_id));
    }
    if (kind === 'event') {
      if (o.steps) {
        // A renamed step keeps its tasks. Tasks from a removed step move to the first one.
        const lost = x.steps.filter((s) => !o.steps.includes(s));
        for (const s of lost) { const i = x.steps.indexOf(s), to = o.steps.length === x.steps.length && !x.steps.includes(o.steps[i]) ? o.steps[i] : o.steps[0]; await q('UPDATE v3_tasks SET step = $3 WHERE event_id = $1 AND step = $2', [id, s, to]); }
      }
      if (x.space_id && !R.isCore(u) && (('date' in o && o.date !== x.date) || ('place' in o && o.place !== x.place) || ('name' in o && o.name !== x.name))) o.status = 'asked';
    }
    if (kind === 'post' && x.approval === 'ok' && !R.canApprovePosts(u) && ['title', 'caption', 'drive', 'script'].some((k) => k in o && o[k] !== x[k]) && x.stage !== 'Posted') Object.assign(o, { approval: 'asked', stage: 'Review' });
    await update(table, id, o);
  },

  async remove(u, { kind, id, undo }) {
    if (!T[kind]) no('Unknown item.');
    const [table] = T[kind], x = await row(table, id);
    if (kind === 'space' && (!R.canManageAll(u) || x.kind !== 'campus')) no(DENY);
    if (kind === 'event' && !(u.is_founder || R.canApproveEvents(u) || (x.created_by === u.id && x.status !== 'on'))) no('Only the founders or the Head of Events can delete an event.');
    if (!(await mayEdit(u, kind, x))) no(DENY);
    if (kind === 'person' && x.id === u.id) no('You can’t remove yourself.');
    if (kind === 'space' && !undo && (await q('SELECT 1 FROM v3_people WHERE (space_id = $1 OR also @> $2::jsonb) AND NOT gone LIMIT 1', [id, JSON.stringify([{ space_id: id }])])).length) no('Move its people first.');
    await update(table, id, { gone: undo !== true });
  },

  async done(u, { id, done }) {
    const x = await row('v3_tasks', id);
    if (!(await mayEdit(u, 'task', x))) no(DENY);
    await update('v3_tasks', id, done ? { done_at: new Date() } : { done_at: null });
  },

  // Each change is a single statement on the latest list, so two people ticking at once never undo each other.
  async sub(u, { id, sub, add, text, done, remove }) {
    const x = await row('v3_tasks', id);
    if (x.gone) no('That task was deleted. Undo the delete first.');
    if (!(await mayEdit(u, 'task', x))) no(DENY);
    if (add) {
      const n = Lines(add); if (!n.length) no('Write the sub-task first.');
      if (!(await q("UPDATE v3_tasks SET subs = subs || $2::jsonb WHERE id = $1 AND jsonb_array_length(subs) + $3 <= 30 AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(subs) s WHERE s->>'id' = ANY($4::text[])) RETURNING id", [id, JSON.stringify(n), n.length, n.map((y) => y.id)])).length) no('A task can have up to 30 sub-tasks. Split this one into two.');
      return;
    }
    const o = { ...(typeof done === 'boolean' ? { done } : {}), ...(text === undefined ? {} : { text: S(200)(text) }) };
    if (!isId(sub) || (!remove && !Object.keys(o).length)) no('Unknown item.');
    if (!remove && o.text === '') no('Write the sub-task first.');
    await q(`UPDATE v3_tasks SET subs = coalesce((SELECT jsonb_agg(${remove ? 's' : "CASE WHEN s->>'id' = $2 THEN s || $3::jsonb ELSE s END"} ORDER BY i) FROM jsonb_array_elements(subs) WITH ORDINALITY a(s, i)${remove ? " WHERE s->>'id' <> $2" : ''}), '[]') WHERE id = $1`, remove ? [id, sub] : [id, sub, JSON.stringify(o)]);
  },

  async back(u, { id }) {
    const x = await row('v3_posts', id);
    if (!R.seesPost(u, x)) no(DENY);
    await q('UPDATE v3_posts SET backs = CASE WHEN $2 = ANY(backs) THEN array_remove(backs, $2) ELSE array_append(backs, $2) END WHERE id = $1', [id, u.id]);
  },

  async stage(u, { id, stage, live_url }) {
    const x = await row('v3_posts', id), all = ['Idea', ...(await stages()), 'Posted'];
    if (!R.seesPost(u, x)) no(DENY);
    if (!all.includes(stage)) no('That stage no longer exists.');
    if (x.stage === 'Idea' && stage !== 'Idea' && !R.picksIdeas(u, x)) no('The Head of Content picks which ideas get made.');
    const o = { stage };
    if (all.indexOf(stage) > all.indexOf('Review')) {
      if (x.approval !== 'ok') { if (!R.canApprovePosts(u)) no('The Head of Content has to approve it first.'); o.approval = 'ok'; }
    } else o.approval = stage === 'Review' ? 'asked' : x.approval === 'changes' ? 'changes' : '';
    if (stage === 'Posted') { o.posted_at = new Date(); if (live_url) o.live_url = Url(live_url); } else o.posted_at = null;
    await update('v3_posts', id, o);
  },

  async review(u, { id, yes, note }) {
    if (!R.canApprovePosts(u)) no(DENY);
    const x = await row('v3_posts', id), s = await stages();
    if (x.stage !== 'Review') no('This post isn’t waiting for review any more.');
    if (!yes && !S(600)(note)) no('Say what should change, so they know what to do.');
    await update('v3_posts', id, yes ? { approval: 'ok', reply: S(600)(note), stage: 'Scheduled' } : { approval: 'changes', reply: S(600)(note), stage: s[Math.max(0, s.indexOf('Review') - 1)] });
  },

  async decide(u, { id, yes, note }) {
    if (!R.canApproveEvents(u)) no(DENY);
    if ((await row('v3_events', id)).status !== 'asked') no('Someone has already answered this one.');
    await update('v3_events', id, { status: yes ? 'on' : 'declined', reply: S(600)(note) });
  },
  async finish(u, { id, done }) {
    const x = await row('v3_events', id);
    if (!(await mayEdit(u, 'event', x)) || !['on', 'done'].includes(x.status)) no(DENY);
    await update('v3_events', id, { status: done ? 'done' : 'on' });
  },

  async comment(u, { id, on_kind, on_id, text, tags }) {
    const x = ['event', 'post', 'task', 'space', 'file'].includes(on_kind) ? await row(`v3_${on_kind}s`, on_id) : no('Unknown item.');
    const ok = on_kind === 'event' ? R.seesEvent(u, x) : on_kind === 'post' ? R.seesPost(u, x) : on_kind === 'space' ? R.inSpace(u, x) : await mayEdit(u, on_kind, x);
    if (!ok) no(DENY);
    const t = S(2000)(text); if (!t) no('Write something first.');
    await insert('v3_comments', { id: isId(id) ? id : randomUUID(), on_kind, on_id, who: u.id, text: t, tags: Us(tags) });
  },
  async read(u) { await update('v3_people', u.id, { read_at: new Date() }); },

  async stageAdd(u, { name, before }) {
    if (!R.canApprovePosts(u)) no('Only the Head of Content or the founders can change the stages.');
    const s = await stages(), n = S(20)(name);
    if (!n) no('Name the stage first.');
    if (['idea', 'posted', ...s.map((x) => x.toLowerCase())].includes(n.toLowerCase())) no('That stage already exists.');
    if (s.length >= 10) no('Ten stages is the most you can have.');
    s.splice(s.includes(before) ? s.indexOf(before) : s.indexOf('Review'), 0, n);
    await q("UPDATE v3_settings SET value = $1 WHERE key = 'stages'", [JSON.stringify(s)]);
  },
  async stageRemove(u, { name }) {
    if (!R.canApprovePosts(u)) no('Only the Head of Content or the founders can change the stages.');
    const s = await stages(), i = s.indexOf(name);
    if (['Review', 'Scheduled'].includes(name)) no('Review and Scheduled have to stay, because approval depends on them.');
    if (i < 0) return;
    await q('UPDATE v3_posts SET stage = $2 WHERE stage = $1', [name, s[i - 1] || s[i + 1]]);
    await q("UPDATE v3_settings SET value = $1 WHERE key = 'stages'", [JSON.stringify(s.filter((x) => x !== name))]);
  },

  // A second role. A founder adds it straight away; anyone else's request waits for a founder.
  async role(u, { id, space_id, pos }) {
    const p = await one(id), sp = await row('v3_spaces', space_id);
    if (!R.asksRole(u, sp.id) || !R.seesPerson(u, p)) no(DENY);
    if (p.is_founder) no('Founders can already open everything.');
    if (!POS[sp.kind] || sp.gone) no('Pick a team or a campus for them.');
    if (p.space_id === sp.id) no(`${p.name} is already on this team.`);
    if (!p.space_id) no('Give them a first team before a second one.');
    if (p.also.length && !(p.also[0].by === u.id && !p.also[0].ok) && !u.is_founder) no('They already have a second role, or are waiting for one.');
    const x = { space_id: sp.id, pos: POS[sp.kind].includes(pos) ? pos : 'member', ok: u.is_founder, by: u.id };
    await room(sp.id, x.pos, p.id);
    await update('v3_people', id, { also: JSON.stringify([x]) });
  },
  async roleAnswer(u, { id, yes }) {
    if (!u.is_founder) no('Only a founder can say yes to a second role.');
    const p = await one(id), x = p.also.find((a) => !a.ok);
    if (!x) no('Someone has already answered this one.');
    if (yes) await room(x.space_id, x.pos, p.id);
    await update('v3_people', id, { also: JSON.stringify(yes ? [{ space_id: x.space_id, pos: x.pos, ok: true, by: x.by }] : []) });
  },
  async roleEnd(u, { id }) {
    const p = await one(id);
    if (!(R.canManageAll(u) || p.also.some((a) => !a.ok && a.by === u.id))) no(DENY);
    await update('v3_people', id, { also: '[]' });
  },

  async login(u, { id, username, password }) {
    const p = await row('v3_people', id), n = S(32)(username).toLowerCase();
    if (!R.manages(u, p)) no(DENY);
    if (p.id === u.id) no('Change your own password from your profile.');
    if (!okUser(n)) no('Usernames are 3 to 32 small letters, numbers, dots or dashes.');
    if (!okPass(password)) no('Use at least 8 characters for the password.');
    if ((await q('SELECT 1 FROM v3_people WHERE username = $1 AND id <> $2', [n, id])).length) no('That username is taken.');
    await update('v3_people', id, { username: n, pass_hash: hash(password), must_change: true, fails: 0 });
  },
  async nologin(u, { id }) {
    const p = await row('v3_people', id);
    if (!R.manages(u, p) || p.id === u.id) no(DENY);
    await update('v3_people', id, { username: null, pass_hash: null });
  },
};
export async function run(u, b) {
  const f = Object.hasOwn(OPS, b.op) ? OPS[b.op] : no('Unknown action.');
  if (u.must_change) no('Set your own password first.');
  return (await f(u, b)) || {};
}
