'use client';
import { useState } from 'react';
import { useStore, daysTo, long, today, dayMon, mon, D, ago, plural, sortTasks } from './lib';
import { A, AddBtn, Btn, Empty, Face, Icon, Path, Sec, Task, eventPath } from './ui';

// Comments that concern you: you were tagged, or they are on something you're part of.
export function news(S) {
  const mine = (c) => { const e = S.event[c.on_id], p = S.post[c.on_id], t = S.task[c.on_id]; return c.tags.includes(S.me.id) || e?.lead_id === S.me.id || (p && [p.who, p.editor, p.created_by].includes(S.me.id)) || (t && [t.who, ...t.helpers].includes(S.me.id)) || (c.on_kind === 'space' && (S.me.is_founder ? ['founders', 'core'] : S.can.core ? ['core'] : []).includes(S.spaces[c.on_id]?.kind)) || c.on_id === S.me.space_id; };
  return S.comments_list(S.read_at).filter((c) => c.who !== S.me.id && mine(c)).reverse();
}
export function Ask({ title, meta, onYes, onOpen, yes = 'Approve' }) {
  return <li className="ask"><div><b>{title}</b><small>{meta}</small></div><span><Btn kind="quiet" onClick={onOpen}>Look</Btn><Btn kind="dark" onClick={onYes}>{yes}</Btn></span></li>;
}
const togo = (d) => { const n = daysTo(d); return n < 0 ? `Was ${dayMon(d)}` : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `${n} days to go`; };
const Rows = ({ g, max }) => <ul className="tasks">{g.show.slice(0, max).map((t) => <Task key={t.id} t={t} short hideWho={g.mine} give />)}</ul>;
const More = ({ g, max }) => g.to && g.show.length > max && <A to={g.to} className="more">See all {g.show.length}</A>;

// The next event: the countdown and steps, with its own tasks attached.
function Lead({ g, max }) {
  const { S, go } = useStore(), e = g.e, n = daysTo(e.date);
  return <section className={`lead ${g.show.length ? 'split' : ''}`}><div className="lead-h hero"><A to={g.to} className="hero-a"><div className="count"><b>{n === 0 ? 'Now' : n}</b><span>{n === 0 ? 'It’s today' : n === 1 ? 'day to go' : 'days to go'}</span></div>
    <div className="hero-t"><h2>{e.name}</h2><p>{long(e.date)}{e.place && ` · ${e.place}`}</p></div></A><Path items={eventPath(S, e)} onPick={() => go(g.to)} /></div>
    {g.show.length > 0 && <div className="lead-b"><Rows g={g} max={max} /><More g={g} max={max} /></div>}</section>;
}
// One event or space, with the tasks that belong to it.
function Group({ g, max, order }) {
  const { S } = useStore(), H = g.to ? A : 'div', sub = [g.sub, g.mine && g.show.length ? `${g.show.length} for you` : g.total > 0 && (g.done ? `${g.done} of ${g.total} done` : `${g.total} to do`)].filter(Boolean).join(' · ');
  return <section className="grp" style={{ order }}><H {...(g.to ? { to: g.to } : {})} className="grp-h">{g.e?.date ? <time className="tile"><b>{D(g.e.date).getDate()}</b>{mon(g.e.date)}</time> : <span className="tile" aria-hidden="true">{g.icon ? <Icon n={g.icon} s={20} /> : <i>{g.name[0]}</i>}</span>}
    <span><h2>{g.name}</h2><small>{sub}</small></span>{g.to && <Icon n="next" s={17} />}</H>
    {g.total > 0 && <div className="prog" aria-hidden="true"><i style={{ width: `${(g.done / g.total) * 100}%` }} /></div>}
    {g.posts ? <ul className="rows">{g.posts.map((p) => <li key={p.id}><A to={`/content/${p.id}`}><span><b>{p.title}</b><small>{p.approval === 'changes' ? `Change asked: ${p.reply}` : [p.kind, p.date && dayMon(p.date)].filter(Boolean).join(' · ')}</small></span><em className={p.approval === 'changes' ? 'red' : ''}>{p.stage}</em></A></li>)}</ul> : <Rows g={g} max={max} />}<More g={g} max={max} /></section>;
}

export default function Today() {
  const { S, act, go, open } = useStore(), h = new Date().getHours(), t0 = today();
  const todo = S.tasks.filter((t) => !t.done_at && (S.can.core || t.space_id === S.me.space_id || S.event[t.event_id] || t.who === S.me.id || t.helpers.includes(S.me.id)));
  const list = { me: todo.filter((t) => t.who === S.me.id || t.helpers.includes(S.me.id)), all: todo, none: todo.filter((t) => !t.who), stuck: todo.filter((t) => S.late(t) || t.wait) };
  const posts = S.posts.filter((p) => p.stage !== 'Posted' && p.stage !== 'Idea' && (p.who === S.me.id || p.editor === S.me.id));
  const [view, setView] = useState(list.me.length || posts.length || !todo.length ? 'me' : 'all'), at = view === 'me' || view === 'all' || list[view].length ? view : 'all', max = at === 'all' ? 4 : 99;
  const views = [['me', 'Yours'], ['all', 'Everyone'], ['none', 'Needs someone'], ['stuck', 'Stuck']].filter(([k]) => k === 'me' || list[k].length);
  const next = S.events.filter((e) => e.status === 'on' && e.date && e.date >= t0).sort((a, b) => a.date.localeCompare(b.date))[0];
  const yesP = S.can.posts ? S.posts.filter((p) => p.stage === 'Review') : [], yesE = S.can.events ? S.events.filter((e) => e.status === 'asked') : [];

  // Every task sits under the event or space it belongs to. Dated events come first, then the rest.
  const group = (field, id, x) => { const all = S.tasks.filter((t) => t[field] === id); return { ...x, key: id, mine: at === 'me', show: sortTasks(S, list[at].filter((t) => t[field] === id)), total: all.length, done: all.filter((t) => t.done_at).length }; };
  const evs = [...S.events].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999')).map((e) => group('event_id', e.id, { e, name: e.name, to: `/events/${e.id}`, icon: 'events', sub: e.date ? togo(e.date) : 'Date not fixed' }));
  const hidden = [...new Set(todo.filter((t) => t.event_id && !S.event[t.event_id]).map((t) => t.event_id))].map((id) => ({ ...group('event_id', id, { name: 'Core team event', icon: 'events' }), total: 0 }));
  const boss = (s) => S.people.find((p) => p.space_id === s.id && ['head', 'campus_head'].includes(p.pos));
  const sps = S.spaceList.map((s) => group('space_id', s.id, { name: s.name, to: s.open ? S.spaceTo(s) : null, icon: s.kind === 'founders' ? 'lock' : null, sub: s.kind === 'core' ? 'Founders and heads' : s.kind === 'founders' ? 'Private to the founders' : boss(s) ? `${boss(s).first}’s team` : '' }));
  const lead = evs.find((g) => g.e === next), rest = [...evs, ...hidden, ...sps].filter((g) => g !== lead && g.show.length);
  if (at === 'me' && posts.length) rest.unshift({ key: 'posts', name: 'Your posts', to: '/content', icon: 'content', sub: plural(posts.length, 'post') + ' in the works', show: [], posts, total: 0 });

  const fresh = news(S), nLate = list.me.filter((t) => S.late(t)).length;
  const line = list.me.length ? `You have ${plural(list.me.length, 'thing')} to do${nLate ? `, ${nLate} late` : ''}.` : 'Nothing on your plate right now.';
  const where = (c) => (c.on_kind === 'event' ? S.event[c.on_id]?.name : c.on_kind === 'post' ? S.post[c.on_id]?.title : c.on_kind === 'task' ? S.task[c.on_id]?.text : S.spaces[c.on_id]?.name);
  const goC = (c) => (c.on_kind === 'task' ? open({ task: c.on_id }) : go(c.on_kind === 'event' ? `/events/${c.on_id}` : c.on_kind === 'post' ? `/content/${c.on_id}` : S.spaceTo(S.spaces[c.on_id])));

  // Two even columns on wide screens. Phones read the cards in order.
  const cards = rest.map((g, i) => [<Group key={g.key} g={g} max={max} order={i} />, 2 + (g.posts || g.show.slice(0, max)).reduce((n, t) => n + (t.about ? 1.7 : 1), 0)]);
  if (fresh.length) cards.push([<section key="new" className="grp news" style={{ order: 99 }}><div className="grp-h"><span className="tile" aria-hidden="true"><Icon n="chat" s={20} /></span><span><h2>New for you</h2><small>{plural(fresh.length, 'comment')}</small></span><Btn kind="quiet" onClick={() => act({ op: 'read' })}>Clear</Btn></div><ul className="fresh">{fresh.slice(0, 6).map((c) => <li key={c.id}><button type="button" onClick={() => goC(c)}><Face id={c.who} s={28} /><span><b>{S.person[c.who]?.first}</b> on {where(c)}<small>{c.text}</small></span><time>{ago(c.at)}</time></button></li>)}</ul></section>, 2 + Math.min(fresh.length, 6)]);
  const cols = [[], []], tall = [0, 0]; for (const [c, n] of cards) { const i = tall[1] < tall[0] ? 1 : 0; cols[i].push(c); tall[i] += n; }

  return <div className="home"><header className="hello"><p>{long(t0)}</p><h1>{h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, <i>{S.me.first}.</i></h1><p className="sub">{line}</p></header><AddBtn head={false} label="Add" onClick={() => open({ add: {} })} />
    {(yesP.length > 0 || yesE.length > 0) && <Sec title="Needs your yes" count={yesP.length + yesE.length} className="needs"><ul className="asks">
      {yesE.map((e) => <Ask key={e.id} title={e.name} meta={`Event from ${S.spaces[e.space_id]?.name || 'a team'}${e.date ? ' · ' + dayMon(e.date) : ''}`} onOpen={() => go(`/events/${e.id}`)} onYes={() => act({ op: 'decide', id: e.id, yes: true }, { ok: `${e.name} is on the calendar` })} />)}
      {yesP.map((p) => <Ask key={p.id} title={p.title} meta={`${p.kind}${p.space_id ? ' from ' + S.spaces[p.space_id].name : ''}${p.date ? ' · ' + dayMon(p.date) : ''}`} onOpen={() => go(`/content/${p.id}`)} onYes={() => act({ op: 'review', id: p.id, yes: true }, { ok: 'Approved. It’s ready to schedule.' })} />)}</ul></Sec>}
    {todo.length > 0 && <div className="views" role="tablist" aria-label="Whose tasks">{views.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={k === at} onClick={() => setView(k)}>{t}{list[k].length > 0 && <span>{list[k].length}</span>}</button>)}</div>}
    {lead && <Lead g={lead} max={max} />}
    {at === 'me' && !list.me.length && !posts.length && <Empty act={list.none.length > 0 && <Btn kind="line" onClick={() => setView('none')}>See what needs someone</Btn>}>All clear. Enjoy it.</Empty>}
    <div className="board"><div>{cols[0]}</div><div>{cols[1]}</div></div></div>;
}
