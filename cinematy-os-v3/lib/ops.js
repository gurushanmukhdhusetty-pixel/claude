// Every change goes through here. Each action checks who is asking before it touches anything.
import { randomUUID } from 'node:crypto';
import { q, PERSON } from './db';
import { hash, okPass, okUser } from './auth';
import * as R from './rules';
import { starter } from './sheet';
import { aboutThem, later, onDay, short, tell, when } from './tell';
import { mark, plainRefs } from './chat';
import { meetingJob, noticeJob, taskJob, work } from './later';
import { hello, okEndpoint } from './push';
import * as google from './google';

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
const At = (v) => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return t > Date.parse('2020-01-01') && t < Date.parse('2100-01-01') ? new Date(t).toISOString() : null; };
// People from outside the team who join one meeting. They have no login and see nothing here. The rest is for the team to know who they are.
const Outside = (v) => JSON.stringify((Array.isArray(v) ? v : []).slice(0, 20).map((g) => { const x = { id: isId(g?.id) ? g.id : randomUUID(), name: S(80)(g?.name), who: S(160)(g?.who), why: S(300)(g?.why) }; if (!x.name) no('Write the guest’s name.'); if (!x.who) no(`Write who ${x.name} is, so the team knows.`); return x; }));
const Crowd = (v) => [...new Set((Array.isArray(v) ? v : []).filter(isId))].slice(0, 100);
const first = (u) => u.name.split(' ')[0];
const LINK = { event: '/events/', post: '/content/', task: '/?task=', space: '/spaces/', file: '/files/', meeting: '/meetings/', person: '/?person=' }, link = (kind, id) => LINK[kind] + id;
const called = (kind, x) => short(x.name || x.title || x.text || (kind === 'file' ? `an untitled ${x.kind}` : ''), 70);

const T = {
  event: ['v3_events', { name: S(120), date: D, place: S(160), about: S(20000), lead_id: U, steps: Steps, shared: Us, size: (v) => (R.SIZES.includes(v) ? v : 'minor') }, 'name'],
  task: ['v3_tasks', { step: S(24), text: S(300), about: S(20000), who: U, helpers: Us, due: D, wait: S(160) }, 'text'],
  post: ['v3_posts', { title: S(140), kind: (v) => (KINDS.includes(v) ? v : 'Reel'), event_id: U, who: U, date: D, idea: S(20000), script: S(60000), shoot_date: D, shoot_place: S(160), crew: S(600), editor: U, drive: Url, caption: S(4000), live_url: Url }, 'title'],
  pin: ['v3_pins', { title: S(140), body: S(20000), url: Url }, null],
  file: ['v3_files', { title: S(140) }, null],
  meeting: ['v3_meetings', { title: S(140), at: At, minutes: (v) => Math.min(720, Math.max(5, Math.round(Number(v)) || 30)), place: S(160), link: Url, agenda: S(20000), notes: S(60000), decisions: S(20000), came: Crowd, people: Crowd, guests: Outside, open: (v) => v === true, every: (v) => (['week', 'two', 'month'].includes(v) ? v : '') }, 'title'],
  person: ['v3_people', { name: S(80), title: S(80), space_id: U, pos: S(20), phone: S(30), email: S(120), away: (v) => v === true }, 'name'],
  space: ['v3_spaces', { name: S(80), about: S(2000) }, 'name'],
  comment: ['v3_comments', {}, null],
};
const LONG = new Set(['about', 'idea', 'script', 'caption', 'body', 'agenda', 'notes', 'decisions']);
export const row = async (table, id) => (isId(id) ? (await q(`SELECT * FROM ${table} WHERE id = $1`, [id]))[0] : null) || no('That item is no longer here. Refresh to see the latest.');
const pick = (kind, data) => { const o = {}; for (const [k, f] of Object.entries(T[kind][1])) if (data && k in data) o[k] = f(data[k]); return o; };

// Can u change things inside this parent (an event, or a department or campus)?
export async function parentOk(u, x) {
  if (x.event_id) { const e = await row('v3_events', x.event_id); return !e.gone && R.seesEvent(u, e); }
  return !!x.space_id && R.inSpace(u, await row('v3_spaces', x.space_id));
}
const metIn = async (x) => (x.meeting_id ? row('v3_meetings', x.meeting_id) : null);
const parents = async (x) => [x.event_id ? await row('v3_events', x.event_id) : null, x.space_id ? await row('v3_spaces', x.space_id) : null];
// Tells, for one thing, who can open it. Nobody hears about something they can't see.
async function seer(kind, x) {
  if (kind === 'event') return (p) => R.seesEvent(p, x);
  if (kind === 'post') return (p) => R.seesPost(p, x);
  if (kind === 'space') return (p) => R.inSpace(p, x);
  const [[e, s], m] = await Promise.all([parents(x), kind === 'task' ? metIn(x) : null]), at = (p) => (e ? R.seesEvent(p, e) : !!s && R.inSpace(p, s));
  return kind === 'meeting' ? (p) => R.seesMeeting(p, x, e, s) : kind === 'task' ? (p) => R.onTask(p, x) || R.inMeeting(p, m) || at(p) : at;
}
const taskNews = (u, x, was = {}) => {
  if (x.done_at) return;
  const t = short(x.text), l = link('task', x.id);
  if (x.who && x.who !== was.who) tell(u, [x.who], 'tasks', `${first(u)} gave you a task`, l, t);
  const h = (x.helpers || []).filter((i) => !(was.helpers || []).includes(i) && i !== was.who); if (h.length) tell(u, h, 'tasks', `${first(u)} asked you to help`, l, t);
};
const coming = (m) => Date.parse(m.at) > Date.now();
// The rest of the core team finds it under the bell. Their phones stay quiet, since they don't have to come.
const opened = (u, m) => m.open && tell(u, (p) => R.mayJoin(p, m), 'meet', `Open to the core team: ${short(m.title, 60)}`, link('meeting', m.id), `${when(m.at)} · join if you can`, { quiet: true });
const nudge = (u, m) => { const j = meetingJob(m); if (j.at > Date.now()) later(u, j); };
// Only people you can already see can be invited, or given a task.
async function guests(u, ids, had = []) {
  const extra = ids.filter((i) => i !== u.id && !had.includes(i)); if (!extra.length) return;
  const { state } = await import('./state'), ok = new Set((await state(u)).people.map((p) => p.id));
  if (extra.some((i) => !ok.has(i))) no('That person is no longer on the team.');
}
async function mayEdit(u, kind, x) {
  if (kind === 'meeting') return R.runsMeeting(u, x, (await parents(x))[0]);
  if (kind === 'event') return R.isCore(u) || x.lead_id === u.id || R.proposesFor(u, x.space_id);
  if (kind === 'post') return R.seesPost(u, x);
  if (kind === 'task') return R.onTask(u, x) || (await parentOk(u, x)) || R.inMeeting(u, await metIn(x));
  if (kind === 'pin' || kind === 'file') return parentOk(u, x);
  if (kind === 'space') return R.inSpace(u, x) && (R.isHead(u) || R.isCampusHead(u));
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
    // Anyone can be given a task. If they can't open the place it lives in, they see the task and nothing else there.
    if (kind === 'task' && !R.isCore(u)) await guests(u, ids, [x.who, ...(x.helpers || [])]);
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
      const m = kind === 'task' && isId(data.meeting_id) ? await row('v3_meetings', data.meeting_id) : null;
      if (m) { if (m.gone || !(await seer('meeting', m))(u)) no(DENY); o.meeting_id = m.id; }
      // Someone invited to a meeting of a place they can't open: their task goes where the meeting belongs.
      if (m && !o.event_id && !o.space_id && (m.event_id || m.space_id)) { if (m.event_id && (await row('v3_events', m.event_id)).gone) no('That event was deleted.'); o.event_id = m.event_id; o.space_id = m.event_id ? null : m.space_id; }
      else if (!(await parentOk(u, o))) no(DENY);
      if (kind === 'task') o.subs = JSON.stringify(Lines(data.subs));
      if (kind === 'file') { o.kind = data.kind === 'sheet' ? 'sheet' : 'doc'; o.updated_by = u.id; if (o.kind === 'sheet') o.data = JSON.stringify(starter(data.start, () => randomUUID().slice(0, 8))); }
      if (kind === 'pin' && !o.title && !o.body && !o.url) no('Write something first.');
    } else if (kind === 'meeting') {
      if (!u.space_id && !u.is_founder) no('Someone needs to put you on a team first.');
      if (!o.at) no('Pick a day and a time.');
      o.event_id = U(data.event_id); o.space_id = o.event_id ? null : U(data.space_id);
      if ((o.event_id || o.space_id) && !(await parentOk(u, o))) no(DENY);
      o.people = [...new Set([u.id, ...(o.people || [])])]; await guests(u, o.people);
      o.answers = JSON.stringify({ [u.id]: 'yes' });
    } else if (kind === 'person') {
      if (!R.canManageAll(u) && !R.isCampusHead(u) && !R.isDeptHead(u)) no(DENY);
      o.space_id ??= null; await checkPlace(u, o);
    } else if (kind === 'space') {
      if (!R.canManageAll(u)) no('Only the founders or People Operations can add a campus.');
      o.kind = 'campus'; o.sort = 30;
    }
    await refs(u, kind, o);
    await insert(table, { id, ...o, ...('created_by' in o || ['person', 'space'].includes(kind) ? {} : { created_by: u.id }) });
    if (kind === 'task') taskNews(u, { ...o, id });
    if (kind === 'event') { if (o.status === 'asked') tell(u, R.canApproveEvents, 'yes', `${first(u)} proposed an event`, link('event', id), short(o.name)); else if (o.lead_id) tell(u, [o.lead_id], 'tasks', 'You’re leading an event', link('event', id), short(o.name)); }
    if (kind === 'meeting' && coming(o)) { tell(u, o.people, 'meet', `${first(u)} invited you to a meeting`, link('meeting', id), `${short(o.title, 70)} · ${when(o.at)}`); opened(u, { ...o, id }); nudge(u, { ...o, id }); }
    return { id };
  },

  async set(u, { kind, id, data, was }) {
    if (!T[kind] || kind === 'comment') no('Unknown item.');
    const [table, , need] = T[kind], x = await row(table, id), o = pick(kind, data);
    if (x.gone) no('That was deleted. Undo the delete first.');
    if (kind === 'person' && x.id === u.id && !R.manages(u, x)) { for (const k of Object.keys(o)) if (!['name', 'phone', 'email', 'away'].includes(k)) delete o[k]; }
    else if (!(await mayEdit(u, kind, x))) {
      // Everyone who can open a meeting can write in its notes and minutes.
      if (kind !== 'meeting' || Object.keys(o).some((k) => !['notes', 'decisions', 'came'].includes(k)) || !(await seer(kind, x))(u)) no(DENY);
    }
    if (need && need in o && !o[need]) no('It needs a name.');
    // Two people typing in the same box: keep both versions rather than lose one.
    for (const k of Object.keys(o)) if (LONG.has(k) && was && typeof was[k] === 'string' && was[k].trim() !== x[k].trim() && x[k].trim() !== o[k]) o[k] = `${x[k]}\n\n--- ${u.name} wrote this at the same time ---\n${o[k]}`;
    await refs(u, kind, o, x);
    if (kind === 'meeting') {
      if ('at' in o && !o.at) no('Pick a day and a time.');
      if (o.people) { if (!o.people.length) no('Keep at least one person in the meeting.'); await guests(u, o.people, x.people); }
      const moved = o.at && Date.parse(o.at) !== +x.at, m = { ...x, ...o }, l = link('meeting', id), line = `${short(m.title, 70)} · ${when(m.at)}`;
      // A new time needs a new answer.
      if (moved) { o.answers = JSON.stringify(m.people.includes(u.id) ? { [u.id]: 'yes' } : {}); o.why = '{}'; }
      if (coming(m)) {
        const fresh = m.people.filter((i) => !x.people.includes(i)); if (fresh.length) tell(u, fresh, 'meet', `${first(u)} invited you to a meeting`, l, line);
        if (o.open && !x.open) opened(u, m);
        if (moved) tell(u, m.people, 'meet', `${first(u)} moved a meeting`, l, line); else if ('place' in o && o.place !== x.place && o.place) tell(u, m.people, 'meet', `New place for ${short(m.title, 60)}`, l, `${short(o.place, 80)} · ${when(m.at)}`);
        if (moved) nudge(u, m);
      }
    }
    if (kind === 'person' && x.is_founder) { delete o.space_id; delete o.pos; }
    if (kind === 'person' && ('space_id' in o || 'pos' in o)) {
      const p = { space_id: 'space_id' in o ? o.space_id : x.space_id, pos: o.pos ?? x.pos };
      if (x.id === u.id && !u.is_founder && (p.space_id !== x.space_id || p.pos !== x.pos)) no('Someone else has to change your position.');
      await checkPlace(u, p, x.id); Object.assign(o, p);
      // A head doesn't need core access, and someone on no team can't have it.
      if (x.core && (!p.space_id || R.isHead({ ...p, space_kind: (await row('v3_spaces', p.space_id)).kind }))) o.core = null;
      // Moving into the team they already helped makes it their one role.
      if (x.also.some((a) => a.space_id === p.space_id)) o.also = JSON.stringify(x.also.filter((a) => a.space_id !== p.space_id));
    }
    if (kind === 'event') {
      if (o.steps) {
        // A renamed step keeps its tasks. Tasks from a removed step move to the first one.
        const lost = x.steps.filter((s) => !o.steps.includes(s));
        for (const s of lost) { const i = x.steps.indexOf(s), to = o.steps.length === x.steps.length && !x.steps.includes(o.steps[i]) ? o.steps[i] : o.steps[0]; await q('UPDATE v3_tasks SET step = $3 WHERE event_id = $1 AND step = $2', [id, s, to]); }
      }
      if (x.space_id && !R.isHead(u) && (('date' in o && o.date !== x.date) || ('place' in o && o.place !== x.place) || ('name' in o && o.name !== x.name))) o.status = 'asked';
    }
    if (kind === 'post' && x.approval === 'ok' && !R.canApprovePosts(u) && ['title', 'caption', 'drive', 'script'].some((k) => k in o && o[k] !== x[k]) && x.stage !== 'Posted') Object.assign(o, { approval: 'asked', stage: 'Review' });
    await update(table, id, o);
    if (kind === 'task') taskNews(u, { ...x, ...o }, x);
    if (kind === 'post' && o.stage === 'Review') tell(u, R.canApprovePosts, 'yes', 'A post needs your yes again', link('post', id), short(o.title ?? x.title));
    if (kind === 'event' && o.status === 'asked' && x.status !== 'asked') tell(u, R.canApproveEvents, 'yes', 'An event changed and needs your yes', link('event', id), short(o.name ?? x.name));
    if (kind === 'event' && o.lead_id && o.lead_id !== x.lead_id) tell(u, [o.lead_id], 'tasks', 'You’re leading an event', link('event', id), short(o.name ?? x.name));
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
    if (kind === 'person' && !undo) await q('DELETE FROM v3_push WHERE person_id = $1', [id]);
    if (kind === 'meeting' && coming(x) && x.gone === (undo === true)) { tell(u, x.people, 'meet', `${short(x.title, 60)} is ${undo ? 'back on' : 'cancelled'}`, undo ? link('meeting', id) : '/meetings', when(x.at)); if (undo) nudge(u, x); }
  },

  async done(u, { id, done }) {
    const x = await row('v3_tasks', id);
    if (!(await mayEdit(u, 'task', x))) no(DENY);
    await update('v3_tasks', id, done ? { done_at: new Date() } : { done_at: null });
    // Whoever gave it finds it in their list. It doesn't buzz.
    if (done && !x.done_at && x.created_by) { const sees = await seer('task', x); tell(u, (p) => p.id === x.created_by && sees(p), 'tasks', `${first(u)} finished a task`, link('task', id), short(x.text), { quiet: true }); }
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
    if (stage === 'Review' && x.stage !== 'Review') tell(u, R.canApprovePosts, 'yes', 'A post needs your yes', link('post', id), short(x.title));
  },

  async review(u, { id, yes, note }) {
    if (!R.canApprovePosts(u)) no(DENY);
    const x = await row('v3_posts', id), s = await stages();
    if (x.stage !== 'Review') no('This post isn’t waiting for review any more.');
    if (!yes && !S(600)(note)) no('Say what should change, so they know what to do.');
    await update('v3_posts', id, yes ? { approval: 'ok', reply: S(600)(note), stage: 'Scheduled' } : { approval: 'changes', reply: S(600)(note), stage: s[Math.max(0, s.indexOf('Review') - 1)] });
    tell(u, [x.who, x.editor, x.created_by], 'yes', yes ? 'Your post is approved' : 'A change was asked for', link('post', id), [short(x.title, 70), short(note, 120)].filter(Boolean).join(' · '));
  },

  async decide(u, { id, yes, note }) {
    if (!R.canApproveEvents(u)) no(DENY);
    const x = await row('v3_events', id);
    if (x.status !== 'asked') no('Someone has already answered this one.');
    await update('v3_events', id, { status: yes ? 'on' : 'declined', reply: S(600)(note) });
    tell(u, [x.created_by, x.lead_id], 'yes', yes ? 'Your event is approved' : 'Your event isn’t going ahead', link('event', id), [short(x.name, 70), short(note, 120)].filter(Boolean).join(' · '));
  },
  async finish(u, { id, done }) {
    const x = await row('v3_events', id);
    if (!(await mayEdit(u, 'event', x)) || !['on', 'done'].includes(x.status)) no(DENY);
    await update('v3_events', id, { status: done ? 'done' : 'on' });
  },

  async comment(u, { id, on_kind, on_id, text, tags }) {
    const x = ['event', 'post', 'task', 'space', 'file', 'meeting'].includes(on_kind) ? await row(`v3_${on_kind}s`, on_id) : no('Unknown item.');
    const ok = on_kind === 'event' ? R.seesEvent(u, x) : on_kind === 'post' ? R.seesPost(u, x) : on_kind === 'space' ? R.inSpace(u, x) : on_kind === 'meeting' ? (await seer(on_kind, x))(u) : await mayEdit(u, on_kind, x);
    if (!ok) no(DENY);
    if (on_kind === 'space' && x.kind !== 'core') no('Chat is only in the core team space.');
    const t = S(2000)(text); if (!t) no('Write something first.');
    const cid = isId(id) ? id : randomUUID(); await insert('v3_comments', { id: cid, on_kind, on_id, who: u.id, text: t, tags: Us(tags) });
    const a = Us(tags);
    // Everyday chat waits in the app. It only buzzes a phone when you're tagged.
    if (on_kind === 'space') {
      const l = link('space', on_id) + '/chat'; (u.then ??= []).push(() => mark(u, cid, l));
      if (a.length) tell(u, (p) => a.includes(p.id) && R.inSpace(p, x), 'talk', `${first(u)} tagged you in the core team chat`, l, short(plainRefs(t)));
      return;
    }
    const sees = await seer(on_kind, x), l = link(on_kind, on_id), near = aboutThem(on_kind, x, a);
    tell(u, (p) => a.includes(p.id) && sees(p), 'talk', `${first(u)} tagged you in ${called(on_kind, x)}`, l, short(t));
    tell(u, (p) => near(p) && sees(p), 'talk', `${first(u)} on ${called(on_kind, x)}`, l, short(t));
  },
  async read(u, { link: l }) {
    await q('UPDATE v3_alerts SET read_at = now() WHERE person_id = $1 AND read_at IS NULL AND ($2::text IS NULL OR link = $2)', [u.id, l == null ? null : String(l)]);
    if (l == null) await update('v3_people', u.id, { read_at: new Date() });
  },

  // Meetings
  // Not showing up always comes with a reason, before the meeting or after missing it.
  async answer(u, { id, yes, why }) {
    const x = await row('v3_meetings', id), a = yes === true ? 'yes' : yes === false ? 'no' : null, said = a === 'no' ? S(300)(why) : '';
    if (x.gone) no('This meeting was cancelled.');
    if (!x.people.includes(u.id)) no(DENY);
    if (a === 'no' && !said) no('Say why you’re not showing up.');
    await q('UPDATE v3_meetings SET answers = answers - $2::text || $3::jsonb, why = why - $2::text || $4::jsonb WHERE id = $1', [id, u.id, JSON.stringify(a ? { [u.id]: a } : {}), JSON.stringify(said ? { [u.id]: said } : {})]);
    if (said && said !== x.why[u.id]) tell(u, [x.created_by], 'meet', `${first(u)} ${coming(x) ? 'isn’t coming to' : 'missed'} ${short(x.title, 60)}`, link('meeting', id), short(said));
  },
  // Someone from the core team adds themselves to a meeting that is open to it.
  async join(u, { id }) {
    const x = await row('v3_meetings', id);
    if (x.gone) no('This meeting was cancelled.');
    if (x.people.includes(u.id)) return;
    if (!R.mayJoin(u, x)) no(DENY);
    if (!coming(x)) no('This meeting is over.');
    const done = await q("UPDATE v3_meetings SET people = array_append(people, $2::uuid), answers = answers || $3::jsonb WHERE id = $1 AND open AND NOT gone AND NOT $2::uuid = ANY(people) RETURNING id", [id, u.id, JSON.stringify({ [u.id]: 'yes' })]);
    if (done.length) tell(u, [x.created_by], 'meet', `${first(u)} is joining ${short(x.title, 60)}`, link('meeting', id), when(x.at));
  },
  async meet(u, { id }) {
    const x = await row('v3_meetings', id);
    if (x.gone || !(await mayEdit(u, 'meeting', x))) no(DENY);
    if (!x.link) await q("UPDATE v3_meetings SET link = $2 WHERE id = $1 AND link = ''", [id, await google.meetLink()]);
  },
  // Tells everyone who was invited that the minutes are written.
  async minutes(u, { id }) {
    const x = await row('v3_meetings', id), l = link('meeting', id);
    if (x.gone || !(x.people.includes(u.id) || (await mayEdit(u, 'meeting', x)))) no(DENY);
    if (!x.decisions && !x.notes && !(await q('SELECT 1 FROM v3_tasks WHERE meeting_id = $1 AND NOT gone LIMIT 1', [id])).length) no('Write something in the minutes first.');
    await update('v3_meetings', id, { sent_at: new Date() });
    const line = short(x.decisions || x.notes) || 'See what was decided and who does what.', missed = x.came.length ? x.people.filter((i) => !x.came.includes(i) && !x.why[i]) : [];
    tell(u, x.people.filter((i) => !missed.includes(i)), 'meet', `Minutes: ${short(x.title, 70)}`, l, line);
    tell(u, missed, 'meet', `You missed ${short(x.title, 60)}. What happened?`, l, 'Say why, then read the minutes.');
  },
  async googleOff(u) { if (!u.is_founder) no(DENY); await google.disconnect(); },

  // Reminders: one for each task, only for the person who set it.
  async remind(u, { id, at }) {
    const x = await row('v3_tasks', id), t = At(at);
    if (x.gone || !(await seer('task', x))(u)) no(DENY);
    if (at == null) { await q('DELETE FROM v3_reminders WHERE person_id = $1 AND task_id = $2', [u.id, id]); return; }
    if (!t || Date.parse(t) < Date.now() - 6e4) no('Pick a time that hasn’t passed yet.');
    const r = { id: randomUUID(), at: t };
    await q('INSERT INTO v3_reminders (id, person_id, task_id, at) VALUES ($1, $2, $3, $4) ON CONFLICT (person_id, task_id) DO UPDATE SET id = excluded.id, at = excluded.at, sent_at = NULL', [r.id, u.id, id, t]);
    later(u, taskJob(r));
  },

  // Notifications: which kinds, and which devices.
  // Messages to the whole team, from a founder only: now, or at a set time.
  async notices(u) {
    if (!u.is_founder) no(DENY);
    const [c] = await q("SELECT count(*)::int team, count(*) FILTER (WHERE EXISTS (SELECT 1 FROM v3_push d WHERE d.person_id = p.id))::int phones FROM v3_people p WHERE NOT gone AND pass_hash IS NOT NULL AND id <> $1", [u.id]);
    const notices = await q("SELECT n.id, n.title, n.text, n.at, n.by, n.sent_at, count(a.id)::int people, count(a.read_at)::int seen FROM v3_notices n LEFT JOIN v3_alerts a ON a.kind = 'notice' AND a.link = '/?notice=' || n.id WHERE NOT n.gone AND (n.sent_at IS NULL OR n.sent_at > now() - interval '60 days') GROUP BY n.id ORDER BY n.sent_at IS NULL DESC, CASE WHEN n.sent_at IS NULL THEN n.at END, n.sent_at DESC LIMIT 30");
    return { notices, ...c };
  },
  async notice(u, { id, title, text, at }) {
    if (!u.is_founder) no(DENY);
    const n = { id: isId(id) ? id : randomUUID(), title: S(80)(title), text: S(500)(text), at: at == null ? new Date().toISOString() : At(at) };
    if (!n.title) no('Write a title first.');
    if (!n.at || (at != null && Date.parse(n.at) < Date.now() - 6e4)) no('Pick a time that hasn’t passed yet.');
    if (Date.parse(n.at) > Date.now() + 90 * 864e5) no('Pick a day in the next 3 months.');
    const made = await q('INSERT INTO v3_notices (id, title, text, at, by) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING RETURNING id', [n.id, n.title, n.text, n.at, u.id]);
    if (made.length) at == null ? (u.then ??= []).push(() => work(noticeJob(n))) : later(u, noticeJob(n));
    return OPS.notices(u);
  },
  async noticeOff(u, { id }) {
    if (!u.is_founder) no(DENY);
    if (!isId(id) || !(await q('UPDATE v3_notices SET gone = true WHERE id = $1 AND sent_at IS NULL RETURNING id', [id])).length) no('That one has already gone out.');
    return OPS.notices(u);
  },
  async mute(u, { kind, off }) {
    if (!R.MUTES.some(([k]) => k === kind)) no('Unknown item.');
    await q(`UPDATE v3_people SET mute = ${off ? 'array_append(array_remove(mute, $2), $2)' : 'array_remove(mute, $2)'} WHERE id = $1`, [u.id, kind]);
  },
  async push(u, { sub, fresh }) {
    const k = sub?.keys || {};
    if (!okEndpoint(sub?.endpoint) || !/^[\w-]{80,100}$/.test(k.p256dh) || !/^[\w-]{16,40}$/.test(k.auth)) no('This browser can’t get notifications.');
    await q('INSERT INTO v3_push (endpoint, person_id, keys) VALUES ($1, $2, $3) ON CONFLICT (endpoint) DO UPDATE SET person_id = excluded.person_id, keys = excluded.keys', [sub.endpoint, u.id, JSON.stringify({ p256dh: k.p256dh, auth: k.auth })]);
    await q('DELETE FROM v3_push WHERE person_id = $1 AND endpoint NOT IN (SELECT endpoint FROM v3_push WHERE person_id = $1 ORDER BY created_at DESC LIMIT 8)', [u.id]);
    if (fresh) (u.then ??= []).push(() => hello(sub, first(u)));
  },
  async pushOff(u, { endpoint }) { await q('DELETE FROM v3_push WHERE person_id = $1 AND endpoint = $2', [u.id, String(endpoint || '')]); },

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
    await update('v3_people', id, { also: JSON.stringify([x]), ...(x.ok && sp.kind === 'dept' && x.pos === 'head' ? { core: null } : {}) });
    if (!x.ok) tell(u, (y) => y.is_founder, 'yes', `A second role for ${first(p)}`, link('person', id), `${sp.name} · asked by ${first(u)}`); else tell(u, [id], 'yes', 'You have a second role', link('person', id), sp.name);
  },
  async roleAnswer(u, { id, yes }) {
    if (!u.is_founder) no('Only a founder can say yes to a second role.');
    const p = await one(id), x = p.also.find((a) => !a.ok);
    if (!x) no('Someone has already answered this one.');
    if (yes) await room(x.space_id, x.pos, p.id);
    await update('v3_people', id, { also: JSON.stringify(yes ? [{ space_id: x.space_id, pos: x.pos, ok: true, by: x.by }] : []) });
    const sp = await row('v3_spaces', x.space_id);
    if (yes && sp.kind === 'dept' && x.pos === 'head') await update('v3_people', id, { core: null });
    if (yes) tell(u, [id], 'yes', 'You have a second role', link('person', id), sp.name);
    tell(u, [x.by], 'yes', `${first(p)}’s second role ${yes ? 'is approved' : 'wasn’t approved'}`, link('person', id), sp.name);
  },
  async roleEnd(u, { id }) {
    const p = await one(id);
    if (!(R.canManageAll(u) || p.also.some((a) => !a.ok && a.by === u.id))) no(DENY);
    await update('v3_people', id, { also: '[]' });
  },

  // Core access for a member, with a last day or until a founder ends it. Heads ask, and only a founder gives it.
  async core(u, { id, until }) {
    const p = await one(id), last = until == null ? null : D(until);
    if (!R.isHead(u)) no(DENY);
    if (p.is_founder || R.isHead(p)) no(`${p.name} can already open the core team space.`);
    if (!p.space_id) no('Give them a team first.');
    if (until != null && (!last || last < R.day())) no('Pick a day that hasn’t passed yet.');
    if (!u.is_founder && (R.guest(p) || (p.core && !p.core.ok && p.core.by !== u.id))) no(R.guest(p) ? 'They already have core access. A founder can change it.' : 'Someone has already asked for this.');
    const had = R.guest(p), asked = p.core && !p.core.ok ? p.core.by : null;
    await update('v3_people', id, { core: JSON.stringify({ ok: u.is_founder, until: last, by: u.id }) });
    const how = last ? `Until ${onDay(last)}` : 'Until a founder ends it';
    if (!u.is_founder) return void tell(u, (y) => y.is_founder, 'yes', `Core access for ${first(p)}`, link('person', id), `${how} · asked by ${first(u)}`);
    tell(u, [id], 'yes', had ? 'Your core access changed' : 'You have core access', '/spaces/core', how);
    if (asked) tell(u, [asked], 'yes', `${first(p)}’s core access is approved`, link('person', id), how);
  },
  async coreAnswer(u, { id, yes }) {
    if (!u.is_founder) no('Only a founder can say yes to core access.');
    const p = await one(id), x = p.core;
    if (!x || x.ok) no('Someone has already answered this one.');
    if (yes && x.until && x.until < R.day()) no('That end date has passed. Pick a new one.');
    await update('v3_people', id, { core: yes ? JSON.stringify({ ...x, ok: true }) : null });
    const how = x.until ? `Until ${onDay(x.until)}` : 'Until a founder ends it';
    if (yes) tell(u, [id], 'yes', 'You have core access', '/spaces/core', how);
    tell(u, [x.by], 'yes', `${first(p)}’s core access ${yes ? 'is approved' : 'wasn’t approved'}`, link('person', id), yes ? how : '');
  },
  async coreEnd(u, { id }) {
    const p = await one(id), x = p.core;
    if (!x) return;
    if (!(u.is_founder || (!x.ok && x.by === u.id))) no('Only a founder can end core access.');
    await update('v3_people', id, { core: null });
    if (R.guest(p)) tell(u, [id], 'yes', 'Your core access has ended', '/', 'Your own team and tasks are still here.', { quiet: true });
  },

  async login(u, { id, username, password }) {
    const p = await row('v3_people', id), n = S(32)(username).toLowerCase();
    if (!R.manages(u, p)) no(DENY);
    if (p.id === u.id) no('Change your own password from your profile.');
    if (!okUser(n)) no('Usernames are 3 to 32 small letters, numbers, dots or dashes.');
    if (!okPass(password)) no('Use at least 8 characters for the password.');
    if ((await q('SELECT 1 FROM v3_people WHERE username = $1 AND id <> $2', [n, id])).length) no('That username is taken.');
    await update('v3_people', id, { username: n, pass_hash: hash(password), must_change: true, fails: 0 });
    await q('DELETE FROM v3_push WHERE person_id = $1', [id]);
  },
  async nologin(u, { id }) {
    const p = await row('v3_people', id);
    if (!R.manages(u, p) || p.id === u.id) no(DENY);
    await update('v3_people', id, { username: null, pass_hash: null });
    await q('DELETE FROM v3_push WHERE person_id = $1', [id]);
  },
};
export async function run(u, b) {
  const f = Object.hasOwn(OPS, b.op) ? OPS[b.op] : no('Unknown action.');
  if (u.must_change) no('Set your own password first.');
  return (await f(u, b)) || {};
}
