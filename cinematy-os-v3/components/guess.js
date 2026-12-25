// What a change will look like, worked out on this device, so the screen never waits for the server.
// The server's reply then replaces the guess. If it says no, the guess is taken back.
import * as R from '@/lib/rules';

export const uid = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
const LIST = { event: 'events', task: 'tasks', post: 'posts', pin: 'pins', person: 'people', space: 'spaces', file: 'files', comment: 'comments', meeting: 'meetings' };
const NEW = {
  event: { date: null, place: '', about: '', space_id: null, lead_id: null, steps: ['Plan'], shared: [], size: 'minor', status: 'on', reply: '' },
  task: { event_id: null, space_id: null, meeting_id: null, step: '', about: '', subs: [], who: null, helpers: [], due: null, wait: '', done_at: null },
  post: { kind: 'Reel', space_id: null, event_id: null, stage: 'Idea', who: null, date: null, idea: '', script: '', shoot_date: null, shoot_place: '', crew: '', editor: null, drive: '', caption: '', approval: '', reply: '', live_url: '', posted_at: null, backs: [] },
  meeting: { minutes: 30, place: '', link: '', agenda: '', notes: '', decisions: '', came: [], guests: [], open: false, sent_at: null, every: '', event_id: null, space_id: null, hidden: false },
  pin: { event_id: null, space_id: null, title: '', body: '', url: '' },
  file: { kind: 'doc', event_id: null, space_id: null, title: '', tagged: null },
  person: { also: [], core: null, title: '', space_id: null, pos: 'member', phone: '', email: '', away: false, is_founder: false },
  space: { kind: 'campus', slug: null, about: '', sort: 30, open: true },
};
const now = () => new Date().toISOString(), bin = new Map();
const find = (s, kind, id) => s[LIST[kind]]?.find((x) => x.id === id), mine = (s) => find(s, 'person', s.me);
const lines = (a) => a.map((x) => ({ id: x.id || uid(), text: String(x.text ?? x ?? '').trim(), done: false })).filter((x) => x.text);
// New things get their id here, so they can be opened, ticked or changed before the server has answered.
export const prep = (b) => (b.op === 'sub' && b.add ? { ...b, add: lines(b.add) } : b.op === 'add' ? { id: uid(), ...b, data: b.data?.subs ? { ...b.data, subs: lines(b.data.subs) } : b.data } : b.op === 'comment' ? { id: uid(), ...b } : b);
const tidy = (s, kind, d) => {
  const o = { ...d };
  for (const k of ['title', 'name', 'text']) if (typeof o[k] === 'string') o[k] = o[k].trim();
  if (typeof o.steps === 'string') o.steps = [...new Set(o.steps.split(',').map((x) => x.trim()).filter(Boolean))].slice(0, 6);
  if (kind === 'event' && 'steps' in o && !o.steps.length) o.steps = ['Plan'];
  if (kind === 'person' && 'space_id' in o) { const p = s.spaces.find((x) => x.id === o.space_id); Object.assign(o, { space_kind: p?.kind, space_slug: p?.slug }); }
  if (kind === 'task' && o.subs) o.subs = lines(o.subs);
  return o;
};
const G = {
  add(s, { kind, id, data }) {
    if (find(s, kind, id)) return;
    const x = { ...NEW[kind], ...tidy(s, kind, data), id, created_by: s.me, created_at: now() };
    if (kind === 'event' && x.space_id && !R.canApproveEvents(mine(s))) x.status = 'asked';
    const u = mine(s);
    if (kind === 'event' && !R.isCore(u)) { x.space_id = R.proposeCampus(u, data.space_id); if (x.space_id && !R.canApproveEvents(u)) x.status = 'asked'; }
    if (kind === 'post' && !R.isCore(u)) { x.space_id = R.isTeam(u) ? (R.home(u, data.space_id) ? data.space_id : null) : R.campusOf(u, data.space_id); if (s.spaces.find((y) => y.id === x.space_id)?.kind !== 'campus') x.space_id = null; }
    if (kind === 'file') { delete x.start; x.updated_at = now(); x.updated_by = s.me; }
    if (kind === 'meeting') { x.people = [...new Set([s.me, ...(data.people || [])])]; x.answers = { [s.me]: 'yes' }; x.why = {}; }
    s[LIST[kind]].push(x);
  },
  set(s, { kind, id, data }) {
    const x = find(s, kind, id), o = tidy(s, kind, data); if (!x) return;
    // A renamed step keeps its tasks. Tasks from a removed step move to the first one.
    if (kind === 'event' && o.steps) for (const t of s.tasks) if (t.event_id === id && x.steps.includes(t.step) && !o.steps.includes(t.step)) { const i = x.steps.indexOf(t.step); t.step = o.steps.length === x.steps.length && !x.steps.includes(o.steps[i]) ? o.steps[i] : o.steps[0]; }
    // Changing an approved post sends it back for another yes.
    if (kind === 'post' && x.approval === 'ok' && x.stage !== 'Posted' && !R.canApprovePosts(mine(s)) && ['title', 'caption', 'drive', 'script'].some((k) => k in o && o[k] !== x[k])) Object.assign(o, { approval: 'asked', stage: 'Review' });
    if (kind === 'person' && 'space_id' in o) o.also = (x.also || []).filter((a) => a.space_id !== o.space_id);
    if (kind === 'meeting' && o.at && +new Date(o.at) !== +new Date(x.at)) Object.assign(o, { why: {}, answers: (o.people || x.people).includes(s.me) ? { [s.me]: 'yes' } : {} }); // a new time needs a new answer
    Object.assign(x, o);
  },
  remove(s, { kind, id, undo }) {
    const a = s[LIST[kind]], i = a.findIndex((x) => x.id === id);
    if (undo) { if (i < 0 && bin.has(id)) a.push(structuredClone(bin.get(id))); } else if (i >= 0) bin.set(id, a.splice(i, 1)[0]);
  },
  done(s, { id, done }) { const x = find(s, 'task', id); if (x) Object.assign(x, done ? { done_at: now() } : { done_at: null }); },
  sub(s, { id, sub, add, text, done, remove }) {
    const x = find(s, 'task', id); if (!x) return;
    if (add) x.subs.push(...lines(add)); else if (remove) x.subs = x.subs.filter((y) => y.id !== sub);
    else { const y = x.subs.find((z) => z.id === sub); if (y) { if (typeof done === 'boolean') y.done = done; if (text?.trim()) y.text = text.trim(); } }
  },
  back(s, { id }) { const x = find(s, 'post', id); if (x) x.backs = x.backs.includes(s.me) ? x.backs.filter((i) => i !== s.me) : [...x.backs, s.me]; },
  stage(s, { id, stage, live_url }) {
    const x = find(s, 'post', id), all = ['Idea', ...s.stages, 'Posted']; if (!x) return;
    if ((x.stage === 'Idea' && !R.picksIdeas(mine(s), x)) || (all.indexOf(stage) > all.indexOf('Review') && x.approval !== 'ok' && !R.canApprovePosts(mine(s)))) return; // the server will say why not
    x.approval = all.indexOf(stage) > all.indexOf('Review') ? 'ok' : stage === 'Review' ? 'asked' : x.approval === 'changes' ? 'changes' : '';
    x.stage = stage; x.posted_at = stage === 'Posted' ? now() : null; if (live_url) x.live_url = live_url;
  },
  review(s, { id, yes, note }) { const x = find(s, 'post', id); if (x && (yes || note?.trim())) Object.assign(x, { approval: yes ? 'ok' : 'changes', reply: note?.trim() || '', stage: yes ? 'Scheduled' : s.stages[Math.max(0, s.stages.indexOf('Review') - 1)] }); },
  decide(s, { id, yes, note }) { const x = find(s, 'event', id); if (x) Object.assign(x, { status: yes ? 'on' : 'declined', reply: note?.trim() || '' }); },
  finish(s, { id, done }) { const x = find(s, 'event', id); if (x) x.status = done ? 'done' : 'on'; },
  comment(s, { id, on_kind, on_id, text, tags }) { if (!find(s, 'comment', id)) s.comments.push({ id, on_kind, on_id, who: s.me, text: text.trim(), tags: tags || [], at: now() }); },
  role(s, { id, space_id, pos }) { const x = find(s, 'person', id), p = s.spaces.find((y) => y.id === space_id); if (x && p) x.also = [{ space_id, pos: R.POSTS[p.kind]?.includes(pos) ? pos : 'member', ok: !!mine(s).is_founder, by: s.me, space_kind: p.kind, space_slug: p.slug }]; },
  roleAnswer(s, { id, yes }) { const x = find(s, 'person', id); if (x) x.also = yes ? x.also.map((a) => ({ ...a, ok: true })) : []; },
  roleEnd(s, { id }) { const x = find(s, 'person', id); if (x) x.also = []; },
  core(s, { id, until }) { const x = find(s, 'person', id); if (x) x.core = mine(s).is_founder ? { ok: true, until: until || null } : { ok: false, until: until || null, by: s.me }; },
  coreAnswer(s, { id, yes }) { const x = find(s, 'person', id); if (x?.core) x.core = yes ? { ok: true, until: x.core.until } : null; },
  coreEnd(s, { id }) { const x = find(s, 'person', id); if (x) x.core = null; },
  read(s, { link }) { for (const a of s.alerts) if (!a.read_at && (!link || a.link === link)) a.read_at = now(); if (!link || link.endsWith('/chat')) s.chat = null; if (!link) s.read_at = now(); },
  answer(s, { id, yes, why }) { const x = find(s, 'meeting', id), said = yes === false && why?.trim(); if (!x || (yes === false && !said)) return; const { [s.me]: _, ...a } = x.answers, { [s.me]: __, ...w } = x.why; x.answers = yes == null ? a : { ...a, [s.me]: yes ? 'yes' : 'no' }; x.why = said ? { ...w, [s.me]: said } : w; },
  join(s, { id }) { const x = find(s, 'meeting', id); if (x && !x.people.includes(s.me)) { x.people = [...x.people, s.me]; x.answers = { ...x.answers, [s.me]: 'yes' }; } },
  minutes(s, { id }) { const x = find(s, 'meeting', id); if (x) x.sent_at = now(); },
  remind(s, { id, at }) { s.reminders = s.reminders.filter((r) => r.task_id !== id); if (at) s.reminders.push({ task_id: id, at }); },
  mute(s, { kind, off }) { s.mute = s.mute.filter((k) => k !== kind); if (off) s.mute.push(kind); },
};
export const guess = (b) => (G[b.op] ? (s) => G[b.op](s, b) : null);
