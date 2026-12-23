'use client';
// Dates, names and the shared store.
import { createContext, useContext, useState } from 'react';
import * as R from '@/lib/rules';

export const Store = createContext(null);
export const useStore = () => useContext(Store);
// A choice that is still there when you come back to the page: a tab, a month.
export const kept = new Map();
export function useKept(key, init) { const [v, set] = useState(() => (kept.has(key) ? kept.get(key) : typeof init === 'function' ? init() : init)); return [v, (x) => { kept.set(key, x); set(x); }]; }

const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
export const D = (s) => new Date(s + 'T00:00:00');
export const daysTo = (s) => Math.round((D(s) - D(today())) / 864e5);
const f = (o) => (s) => D(s).toLocaleDateString('en-GB', o);
export const dayMon = f({ day: 'numeric', month: 'short' });
export const long = f({ weekday: 'long', day: 'numeric', month: 'long' });
export const mon = f({ month: 'short' });
export const wday = f({ weekday: 'short' });
export const by = (s) => { const n = daysTo(s); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 0 ? (n === -1 ? '1 day late' : `${-n} days late`) : n < 7 ? D(s).toLocaleDateString('en-GB', { weekday: 'long' }) : dayMon(s); };
export const left = (s) => { const n = daysTo(s); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 0 ? `in ${n} days` : n === -1 ? 'yesterday' : `${-n} days ago`; };
export const ago = (t) => { const m = Math.round((Date.now() - new Date(t)) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : dayMon(iso(new Date(t))); };
// Meetings carry a moment in time, shown in the hours of the device you're on.
export const hour = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s/g, ' ').toLowerCase();
export const dayOf = (t) => iso(new Date(t)), ends = (m) => +new Date(m.at) + m.minutes * 6e4, over = (m) => ends(m) < Date.now();
export const lasts = (n) => (n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ''}`);
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

export const POS = { head: 'Head', member: 'Member', campus_head: 'Campus Head', events_head: 'Events Head', content_head: 'Content Head' };
export const CAMPUS_POS = ['campus_head', 'events_head', 'content_head'];

// Every space has its own sign, taken from a film set. A new campus gets one of the last three and keeps it.
const SIGN = { founders: 'chair', core: 'reel', content: 'reels', events: 'ticket', tech: 'laptop', people: 'pass', outreach: 'horn', docs: 'archive', mu: 'cap' };
const iconOf = (s) => SIGN[s.slug] || (s.kind === 'campus' ? ['college', 'book', 'flag'][[...s.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 3] : 'spaces');
export const SIZES = [['major', 'Major', 'Film fest, or 150+ people'], ['minor', 'Minor', 'Workshops and meet-ups'], ['micro', 'Micro', 'Small activities']];
export const sizeName = (e) => `${SIZES.find(([k]) => k === e.size)?.[1] || 'Minor'} event`;
// Turns the plain server state into something the screens can ask questions of.
// just: tasks ticked a moment ago. Their rows stay where they are until the ticking stops, so the list never moves under a finger.
export function shape(s, just = new Set()) {
  const all = s.spaces.map((x) => ({ ...x, icon: iconOf(x) })), spaces = Object.fromEntries(all.map((x) => [x.id, x]));
  const people = s.people.map((p) => ({ ...p }));
  const person = Object.fromEntries(people.map((p) => [p.id, p]));
  const firsts = {};
  for (const p of people) { const k = p.name.split(' ')[0]; firsts[k] = (firsts[k] || 0) + 1; }
  for (const p of people) { const k = p.name.split(' ')[0]; p.first = firsts[k] > 1 ? p.name : k; }
  // Two letters each, and no two people share the same pair.
  const taken = new Set();
  for (const p of people) {
    const w = p.name.toUpperCase().trim().split(/\s+/), a = w[0][0], opts = [w.length > 1 ? a + w.at(-1)[0] : null, ...[...w[0].slice(1), ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c) => a + c)].filter(Boolean);
    p.code = opts.find((o) => !taken.has(o)) || opts[0]; taken.add(p.code);
  }
  const me = person[s.me];
  // Work left behind by someone who was removed belongs to nobody, so it shows up under Needs someone.
  const here = (id) => (person[id] ? id : null), kept = (x, k) => (k.every((f) => !x[f] || person[x[f]]) ? x : { ...x, ...Object.fromEntries(k.map((f) => [f, here(x[f])])) });
  const events = s.events.map((e) => kept(e, ['lead_id'])), posts = s.posts.map((p) => kept(p, ['who', 'editor'])), tasks = s.tasks.map((t) => kept(t.helpers.every((h) => person[h]) ? t : { ...t, helpers: t.helpers.filter((h) => person[h]) }, ['who']));
  const comments = {};
  for (const c of s.comments) (comments[c.on_id] ??= []).push(c);
  // Unread chat is one line under the bell, however much was said.
  const chat = s.chat || null, room = chat && s.spaces.find((x) => x.kind === 'core');
  const alerts = room ? [{ id: 'chat', kind: 'chat', by: chat.who, at: chat.last, read_at: null, link: `/spaces/${room.id}/chat`, title: `${chat.n} new message${chat.n > 1 ? 's' : ''} in the core team chat`, text: `${person[chat.who]?.first || 'Someone'}: ${chat.text.replace(/(https?:\/\/[^\s/]+)?\/files\/[0-9a-f-]+/g, '[doc]').replace(/https?:\/\/\S+/g, '[link]')}` }, ...s.alerts].sort((a, b) => (a.at < b.at ? 1 : -1)) : s.alerts;
  const event = Object.fromEntries(events.map((e) => [e.id, e]));
  const post = Object.fromEntries(posts.map((p) => [p.id, p]));
  const task = Object.fromEntries(tasks.map((t) => [t.id, t]));
  const meetings = [...s.meetings].sort((a, b) => new Date(a.at) - new Date(b.at)), meeting = Object.fromEntries(meetings.map((m) => [m.id, m]));
  const title = (p) => (p.pos !== 'member' && p.space_kind === 'campus' ? [POS[p.pos], spaces[p.space_id]?.name].filter(Boolean).join(', ') : p.title || (p.is_founder ? 'Founder' : p.pos === 'head' ? `Head of ${spaces[p.space_id]?.name || 'a team'}` : spaces[p.space_id]?.name || (p.space_kind ? 'Cinematy' : 'Not on a team yet')));
  // Someone's second role, once a founder has said yes.
  const seat = (a) => [POS[a.pos], spaces[a.space_id]?.name || 'another team'].join(', '), placeOf = (p) => R.roles(p).map((r) => r.space_id).find((id) => spaces[id]?.open);
  const live = (t) => !t.done_at || just.has(t.id);
  const late = (t) => live(t) && t.due && daysTo(t.due) < 0 && !person[t.who]?.away;
  const from = (t) => event[t.event_id]?.name || (spaces[t.space_id]?.open && spaces[t.space_id].name) || meeting[t.meeting_id]?.title || (t.event_id ? 'Cinematy event' : 'Given to you');
  // How long someone's core access lasts, in words.
  const coreTill = (p) => (R.guest(p) ? `Core access${p.core.until ? ` until ${dayMon(p.core.until)}` : ''}` : '');
  const spaceTo = (x) => `/spaces/${x.slug || x.id}`;
  // on.meet: the meeting a task came from. Everyone invited can see it.
  const canOpen = (p, on) => {
    if (R.inMeeting(p, on.meet)) return true;
    if (on.space) return R.inSpace(p, on.space);
    if (on.event) return R.seesEvent(p, on.event);
    if (on.post) return R.seesPost(p, on.post);
    if (on.meeting) return R.seesMeeting(p, on.meeting, event[on.meeting.event_id], spaces[on.meeting.space_id]);
    if (on.task) return R.onTask(p, on.task) || (on.task.event_id ? !!event[on.task.event_id] && R.seesEvent(p, event[on.task.event_id]) : !!spaces[on.task.space_id] && R.inSpace(p, spaces[on.task.space_id]));
    return !on.meet;
  };
  const comments_list = (since) => s.comments.filter((c) => new Date(c.at) > new Date(since));
  return { ...s, alerts, chat, meetings, meeting, runs: (m) => R.runsMeeting(me, m, event[m.event_id]), events, posts, tasks, comments_list, allStages: ['Idea', ...s.stages, 'Posted'], spaceList: all.filter((x) => x.open), spaces, people, person, me, comments, event, post, task, title, seat, coreTill, placeOf, late, live, from, spaceTo, canOpen, my: (id) => R.home(me, id),
    can: { core: R.isCore(me), head: R.isHead(me), team: R.isTeam(me), posts: R.canApprovePosts(me), events: R.canApproveEvents(me), manageAll: R.canManageAll(me), propose: R.canPropose(me), add: R.canManageAll(me) || R.isCampusHead(me) || R.isDeptHead(me), addTo: (id) => R.canManageAll(me) || R.leads(me, id), asks: (id) => R.asksRole(me, id), proposeFor: (id) => R.proposesFor(me, id), campus: (want) => R.campusOf(me, want), proposeCampus: (want) => R.proposeCampus(me, want), pick: (p) => R.picksIdeas(me, p), manage: (p) => R.manages(me, p) } };
}
const rank = (S) => (t) => (!S.live(t) ? 9e9 : S.late(t) ? -1e6 + daysTo(t.due) : t.due ? daysTo(t.due) : 1e6);
export const sortTasks = (S, a) => { const r = rank(S); return [...a].sort((x, y) => r(x) - r(y)); };

// Events belong somewhere: Cinematy's own to the core team, a campus event to its campus.
export const eventsOf = (S, s) => S.events.filter((e) => ['on', 'asked'].includes(e.status) && (s.kind === 'core' ? !e.space_id : e.space_id === s.id)).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
export const onIt = (t, id) => t.who === id || t.helpers.includes(id);
export const openOf = (S, id) => sortTasks(S, S.tasks.filter((t) => !t.done_at && onIt(t, id)));
// A space shows its own tasks, the tasks of its events, and everything its people are on anywhere else.
export const tasksOf = (S, s) => {
  const ids = new Set(eventsOf(S, s).map((e) => e.id)), crew = s.kind === 'core' ? [] : S.people.filter((p) => (s.kind === 'founders' ? p.is_founder : !p.is_founder && p.space_id === s.id));
  return S.tasks.filter((t) => t.space_id === s.id || ids.has(t.event_id) || crew.some((p) => onIt(t, p.id)));
};

// A message ready to paste in WhatsApp.
// more: other groups to list below, each with its own name, date and tasks.
export function updateText(S, name, date, tasks, more = []) {
  const open = sortTasks(S, tasks.filter((t) => !t.done_at)), done = tasks.filter((t) => t.done_at);
  const line = (t) => `• ${t.text}: ${t.who ? '@' + S.person[t.who]?.first : 'nobody yet, who’s in?'}${t.wait ? ` (waiting for ${t.wait})` : t.due ? ` (${S.late(t) ? by(t.due) : 'by ' + dayMon(t.due)})` : ''}${t.subs.filter((s) => !s.done).map((s) => `\n    ◦ ${s.text}`).join('')}`;
  return [`*${name}*${date ? ` · ${dayMon(date)}, ${left(date)}` : ''}`, open.length ? '\n*To do*\n' + open.map(line).join('\n') : '', done.length ? '\n*Done*\n' + done.map((t) => `✓ ${t.text}`).join('\n') : '',
    ...more.map((e) => [e, sortTasks(S, e.tasks.filter((t) => !t.done_at))]).filter(([, a]) => a.length).map(([e, a]) => `\n*${e.name}*${e.date ? ` · ${dayMon(e.date)}` : ''}\n${a.map(line).join('\n')}`)].filter(Boolean).join('\n');
}
