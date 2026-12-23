'use client';
import { useState } from 'react';
import { useStore, useKept, CAMPUS_POS, POS, openOf, sortTasks, tasksOf } from './lib';
import { flow } from './motion';
import { A, AddBtn, Btn, Chat, CopyUpdate, Empty, Face, Faces, Files, Head, Icon, Notes, Sec, Tabs, Tasks, Tile } from './ui';
import { EventsView } from './Events';
import { ContentView } from './Content';
import { Group, togo } from './Today';
import { Meets } from './Meetings';
import * as R from '@/lib/rules';

export const members = (S, s) => (s.kind === 'founders' ? S.people.filter((p) => p.is_founder) : s.kind === 'core' ? S.people.filter(R.isCore) : S.people.filter((p) => !p.is_founder && R.home(p, s.id)).map((p) => (p.space_id === s.id ? p : { ...p, title: '', pos: R.second(p).find((a) => a.space_id === s.id).pos })).sort((a, b) => (a.pos === 'member') - (b.pos === 'member') || CAMPUS_POS.indexOf(a.pos) - CAMPUS_POS.indexOf(b.pos)));
const said = (S, s) => { const a = tasksOf(S, s).filter((t) => !t.done_at), l = a.filter((t) => S.late(t)).length; return a.length ? `${a.length} to do${l ? `, ${l} late` : ''}` : 'Nothing to do'; };
export const load = (S, id) => { const n = openOf(S, id).length; return n ? ` · ${n} to do` : ''; };
const names = (a) => { const n = a.map((p) => p.first); return n.length < 2 ? n[0] || '' : n.slice(0, -1).join(', ') + ' and ' + n.at(-1); };

// Each level sees its own spaces and the ones below. A space you can't open is never listed.
export function Spaces() {
  const { S, act } = useStore(), [add, setAdd] = useState(null), of = (k) => S.spaceList.filter((s) => s.kind === k), f = of('founders')[0], c = of('core')[0], own = S.spaceList;
  if (own.length === 1) return <SpacePage slug={own[0].id} />;
  if (!own.length) return <><Head title="Spaces" /><Empty>You’re not on a team yet. Ask {names(S.people.filter((p) => p.is_founder)).replace(' and ', ' or ')} to add you to one.</Empty></>;
  const Big = ({ s, cls = '', title, line }) => <A to={S.spaceTo(s)} className={`sp ${cls}`}><div className="sp-top"><h2>{title}</h2><Icon n={s.icon} s={44} /></div><p>{line}</p><div className="sp-b"><Faces ids={members(S, s).map((p) => p.id)} s={32} max={8} /><span>{said(S, s)}</span></div></A>;
  const Many = ({ kind, title, line, foot }) => <section className="sp list"><div className="sp-top"><h2>{title}</h2></div><p>{line}</p><ul>{of(kind).map((s) => { const m = members(S, s), lead = m.filter((p) => p.pos === 'head' || p.pos === 'campus_head'); return <li key={s.id}><A to={S.spaceTo(s)}><Tile icon={s.icon} /><span><b>{s.name}</b><small>{lead.length ? names(lead) : 'No head yet'} · {said(S, s)}</small></span><Faces ids={m.map((p) => p.id)} s={26} max={3} /><Icon n="next" s={17} /></A></li>; })}</ul>{foot}</section>;
  return <><Head title={<>{f ? 'Four' : 'Three'} <i>spaces</i></>} sub="Everyone has a place to work. Open yours."><A to="/people" className="btn line"><Icon n="people" s={17} /><span>See everyone</span></A></Head>
    <div className={`sps ${f ? '' : 'three'}`}>{f && <Big s={f} cls="black" title="Founders" line="Private to the founders." />}<Big s={c} cls={f ? '' : 'black'} title={<>Core <i>team</i></>} line="The founders and every head." />
      <Many kind="dept" title={<>Own <i>teams</i></>} line="Each head and the people they work with." /><Many kind="campus" title={<>Campus <i>teams</i></>} line="One team for every college we’re in." foot={S.can.manageAll && (add === null ? <Btn kind="quiet" icon="plus" onClick={() => flow(() => setAdd('Cinematy @ '))}>Add a campus</Btn> : <form className="inline" onSubmit={async (e) => { e.preventDefault(); if (await act({ op: 'add', kind: 'space', data: { name: add } }, { ok: 'Campus added' })) setAdd(null); }}><input autoFocus value={add} onChange={(e) => setAdd(e.target.value)} aria-label="Campus name" /><Btn kind="quiet" onClick={() => flow(() => setAdd(null))}>Cancel</Btn><button className="btn dark">Add</button></form>)} /></div></>;
}

function Crew({ s, list }) {
  const { S, open } = useStore(), can = ['dept', 'campus'].includes(s.kind) && S.can.addTo(s.id), One = ({ p, role }) => <li><button type="button" onClick={() => open({ person: p.id })}><Face id={p.id} s={36} /><span><b>{p.name}</b><small>{role}{load(S, p.id)}{p.away ? ' · away' : ''}</small></span></button></li>;
  const Slot = ({ pos }) => <li><button type="button" className="slot" disabled={!can} onClick={() => open({ person: 'new', preset: { space_id: s.id, pos } })}><span className="face none" style={{ width: 36, height: 36 }}>{can ? <Icon n="plus" s={16} /> : ''}</span><span><b>{POS[pos]}</b><small>Nobody yet</small></span></button></li>;
  return <Sec title="People" count={list.length} act={can && <Btn kind="quiet" icon="plus" onClick={() => open({ person: 'new', preset: { space_id: s.id, pos: 'member' } })}>Add</Btn>}><ul className="crew">
    {s.kind === 'campus' ? <>{CAMPUS_POS.map((k) => { const a = list.filter((p) => p.pos === k); return a.length ? a.map((p) => <One key={p.id} p={p} role={POS[k]} />) : <Slot key={k} pos={k} />; })}{list.filter((p) => p.pos === 'member').map((p) => <One key={p.id} p={p} role={p.title || 'Member'} />)}</> : <>{list.map((p) => <One key={p.id} p={p} role={s.kind === 'dept' ? (p.pos === 'head' ? 'Head' : p.title || 'Member') : S.coreTill(p) ? `${S.title(p)} · ${S.coreTill(p).replace('Core', 'core')}` : S.title(p)} />)}{s.kind === 'dept' && !list.some((p) => p.pos === 'head') && <Slot pos="head" />}</>}</ul></Sec>;
}
export function SpacePage({ slug, chat }) {
  const { S, open, go } = useStore(), s = S.spaceList.find((x) => (x.slug || x.id) === slug || x.id === slug), [tab, setV] = useKept('space ' + slug, 'home'), v = s?.kind === 'core' ? (chat ? 'chat' : 'home') : tab;
  if (!s) return <><Head title="Not here" back={['/spaces', 'Spaces']} /><Empty>This space isn’t shared with you.</Empty></>;
  const list = members(S, s), all = tasksOf(S, s), ts = all.filter((t) => t.space_id === s.id), old = S.old[s.id] || 0, w = s.name.split(' '), campus = s.kind === 'campus';
  // The same tasks as on the event's own page, so a tick here is a tick there.
  const by = {}; for (const t of all) if (t.space_id !== s.id) (by[t.event_id || t.space_id] ??= []).push(t);
  const groups = Object.entries(by).map(([id, a]) => { const e = S.event[id], x = S.spaces[id]; return { key: id, tasks: a, show: sortTasks(S, a.filter(S.live)), total: a.length, done: a.filter((t) => t.done_at).length, date: e?.date, ...(e ? { e, name: e.name, to: `/events/${id}`, sub: e.date ? togo(e.date) : 'Date not fixed' } : x?.open ? { name: x.name, icon: x.icon, to: S.spaceTo(x), sub: 'Helping' } : a[0].event_id ? { name: 'Cinematy event', icon: 'events' } : { name: 'Other work', icon: 'today' }) }; })
    .filter((g) => g.show.length).sort((a, b) => !a.e - !b.e || (a.date || '9999').localeCompare(b.date || '9999'));
  const cards = groups.map((g) => <Group key={g.key} g={g} max={99} />);
  const extra = list.filter((p) => R.guest(p) && !R.isHead(p));
  const see = { founders: `Only ${names(list)} can open this space.`, core: extra.length ? `The founders, the heads and ${names(extra)} can open this space.` : 'Only the founders and heads can open this space.', dept: `${S.can.core ? 'This' : 'Your'} team and the core team can open this space.`, campus: `${S.can.core ? 'This' : 'Your'} campus and the core team can open this space.` }[s.kind];
  const title = s.kind === 'founders' ? 'Founders' : <>{w.slice(0, -1).join(' ')} <i>{w.at(-1)}</i></>;
  return <><Head title={title} icon={s.icon} back={S.spaceList.length > 1 ? ['/spaces', 'Spaces'] : null} sub={<><Icon n={s.kind === 'founders' ? 'lock' : 'eye'} s={16} />{see}</>}>{v === 'home' && <><CopyUpdate name={s.name} tasks={ts} more={groups} /><AddBtn key="t" label="Add task" onClick={() => open({ add: { kind: 'task', space_id: s.id } })} /></>}{v === 'events' && (S.can.core || S.can.proposeFor(s.id)) && <AddBtn key="e" label={S.can.core ? 'Add event' : 'Propose event'} onClick={() => open({ add: { kind: 'event', space_id: s.id } })} />}{v === 'content' && <AddBtn key="p" label="Add idea" onClick={() => open({ add: { kind: 'post', space_id: s.id } })} />}</Head>
    {campus && <div className="bar"><Tabs label="Campus" value={v} onChange={setV} items={[['home', 'Overview'], ['events', 'Events', S.events.filter((e) => e.space_id === s.id && ['on', 'asked'].includes(e.status)).length], ['content', 'Content', S.posts.filter((p) => p.space_id === s.id && p.stage !== 'Posted').length]]} /></div>}
    {s.kind === 'core' && <div className="bar"><Tabs label="Core team" value={v} onChange={(k) => go(S.spaceTo(s) + (k === 'chat' ? '/chat' : ''))} items={[['home', 'Overview'], ['chat', 'Chat', S.chat?.n]]} /></div>}
    {v === 'chat' ? <Chat s={s} /> : v === 'events' ? <EventsView list={S.events.filter((e) => e.space_id === s.id)} space_id={s.id} canAdd={S.can.core || S.can.proposeFor(s.id)} /> : v === 'content' ? <ContentView space={s.id} /> :
      <div className="two wide-l"><div>{(ts.length + old > 0 || !cards.length) && <Sec title="To do" count={ts.filter((t) => !t.done_at).length} of={[ts.filter((t) => t.done_at).length + old, ts.length + old]}><Tasks list={ts} old={old} ask={{ space: s.id }} empty={<Empty act={<Btn kind="line" icon="plus" onClick={() => open({ add: { kind: 'task', space_id: s.id } })}>Add a task</Btn>}>{ts.length + old ? 'Everything here is done.' : 'Nothing to do here yet.'}</Empty>} /></Sec>}
        {cards}</div>
        <div><Meets space_id={s.id} /><Crew s={s} list={list} /><Files space_id={s.id} /><Notes space_id={s.id} /></div></div>}</>;
}
