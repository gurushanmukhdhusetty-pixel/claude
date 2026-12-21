'use client';
// Dates, names and the shared store.
import { createContext, useContext } from 'react';
import * as R from '@/lib/rules';

export const Store = createContext(null);
export const useStore = () => useContext(Store);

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
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

export const POS = { head: 'Head', member: 'Member', campus_head: 'Campus Head', events_head: 'Events Head', content_head: 'Content Head' };
export const CAMPUS_POS = ['campus_head', 'events_head', 'content_head'];

// Turns the plain server state into something the screens can ask questions of.
export function shape(s) {
  const spaces = Object.fromEntries(s.spaces.map((x) => [x.id, x]));
  const people = s.people.map((p) => ({ ...p, space_kind: spaces[p.space_id]?.kind, space_slug: spaces[p.space_id]?.slug }));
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
  const comments = {};
  for (const c of s.comments) (comments[c.on_id] ??= []).push(c);
  const event = Object.fromEntries(s.events.map((e) => [e.id, e]));
  const post = Object.fromEntries(s.posts.map((p) => [p.id, p]));
  const task = Object.fromEntries(s.tasks.map((t) => [t.id, t]));
  const title = (p) => (p.pos !== 'member' && p.space_kind === 'campus' ? `${POS[p.pos]}, ${spaces[p.space_id].name}` : p.title || (p.is_founder ? 'Founder' : p.pos === 'head' ? `Head of ${spaces[p.space_id]?.name || 'a team'}` : spaces[p.space_id] ? spaces[p.space_id].name : 'Not on a team yet'));
  const late = (t) => !t.done_at && t.due && daysTo(t.due) < 0 && !person[t.who]?.away;
  const from = (t) => (t.event_id ? event[t.event_id]?.name || 'Core team event' : spaces[t.space_id]?.name || '');
  const spaceTo = (x) => `/spaces/${x.slug || x.id}`;
  const canOpen = (p, on) => {
    if (on.space) return R.inSpace(p, on.space);
    if (on.event) return R.seesEvent(p, on.event);
    if (on.post) return R.seesPost(p, on.post);
    if (on.task) return R.onTask(p, on.task) || (on.task.event_id ? !!event[on.task.event_id] && R.seesEvent(p, event[on.task.event_id]) : R.inSpace(p, spaces[on.task.space_id]));
    return true;
  };
  const comments_list = (since) => s.comments.filter((c) => new Date(c.at) > new Date(since));
  return { ...s, comments_list, allStages: ['Idea', ...s.stages, 'Posted'], spaceList: s.spaces, spaces, people, person, me, comments, event, post, task, title, late, from, spaceTo, canOpen,
    can: { core: R.isCore(me), team: R.isTeam(me), posts: R.canApprovePosts(me), events: R.canApproveEvents(me), manageAll: R.canManageAll(me), propose: R.canPropose(me), add: R.canManageAll(me) || R.isCampusHead(me) || R.isDeptHead(me), pick: (p) => R.picksIdeas(me, p), manage: (p) => R.manages(me, p) } };
}
const rank = (S) => (t) => (t.done_at ? 9e9 : S.late(t) ? -1e6 + daysTo(t.due) : t.due ? daysTo(t.due) : 1e6);
export const sortTasks = (S, a) => { const r = rank(S); return [...a].sort((x, y) => r(x) - r(y)); };

// A message ready to paste in WhatsApp.
export function updateText(S, name, date, tasks) {
  const open = sortTasks(S, tasks.filter((t) => !t.done_at)), done = tasks.filter((t) => t.done_at);
  const line = (t) => `• ${t.text}: ${t.who ? '@' + S.person[t.who]?.first : 'nobody yet, who’s in?'}${t.wait ? ` (waiting for ${t.wait})` : t.due ? ` (${S.late(t) ? by(t.due) : 'by ' + dayMon(t.due)})` : ''}`;
  return [`*${name}*${date ? ` · ${dayMon(date)}, ${left(date)}` : ''}`, open.length ? '\n*To do*\n' + open.map(line).join('\n') : '', done.length ? '\n*Done*\n' + done.map((t) => `✓ ${t.text}`).join('\n') : ''].filter(Boolean).join('\n');
}
