'use client';
import { useEffect, useState } from 'react';
import { useStore, SIZES, dayMon, daysTo, left, long, today, wday, plural, sizeName } from './lib';
import { flow } from './motion';
import { A, AddBtn, Btn, Calendar, Comments, CopyUpdate, Empty, Faces, Files, Head, Icon, Md, Notes, Path, Prog, Sec, Switch, Tabs, Tasks, Tile, When, eventPath } from './ui';
import { Ask } from './Today';
import { Meets } from './Meetings';

const remember = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

// How far along an event is: tasks done out of all of them.
const sofar = (S, e) => { const a = S.tasks.filter((t) => t.event_id === e.id); const o = S.old[e.id] || 0; return [a.filter((t) => t.done_at).length + o, a.length + o]; };
function Row({ e }) {
  const { S } = useStore(), now = eventPath(S, e).find((x) => x.at === 'now'), of = sofar(S, e), crew = [...new Set([e.lead_id, ...S.tasks.filter((t) => t.event_id === e.id).flatMap((t) => [t.who, ...t.helpers])].filter((x) => S.person[x]))];
  const say = e.status === 'done' ? 'Done' : e.status === 'asked' ? 'Waiting for approval' : e.status === 'declined' ? 'Not going ahead' : !of[1] ? 'No tasks yet' : of[0] === of[1] ? 'All set' : e.steps.length > 1 && now ? `Now: ${now.name}` : `${of[1] - of[0]} to do`;
  return <li><A to={`/events/${e.id}`} className="grp ev"><div className="grp-h"><Tile size={e.size} /><span><h3>{e.name}</h3><small>{[e.date ? (e.status === 'done' ? wday(e.date) : cap(left(e.date))) : 'Date not fixed', e.place, S.spaces[e.space_id]?.name].filter(Boolean).join(' · ')}</small></span><When date={e.date} /><Icon n="next" s={17} /></div>
    {of[1] > 0 && <Prog of={of} />}<p className="ev-f"><span>{say}{of[0] > 0 && of[0] < of[1] && <small>{of[0]} of {of[1]} done</small>}</span><Faces ids={crew} max={5} /></p></A></li>;
}
const cap = (x) => x[0].toUpperCase() + x.slice(1);
export function EventList({ list, past }) {
  const t = today(), up = list.filter((e) => e.date && e.date >= t && ['on', 'asked'].includes(e.status)), no = list.filter((e) => !e.date && ['on', 'asked'].includes(e.status)), old = list.filter((e) => !up.includes(e) && !no.includes(e)).sort((a, b) => (b.date || '').localeCompare(a.date || '')), a = past ? old : [...up, ...no];
  return a.length ? <ul className="evs">{a.map((e) => <Row key={e.id} e={e} />)}</ul> : <Empty>Past events will be kept here.</Empty>;
}
export function EventsView({ list, space_id, canAdd }) {
  const { S, open, act, go } = useStore(), [v, setV] = useState(() => remember('cos-ev', 'cal')), [posts, setPosts] = useState(false);
  const items = [...list.filter((e) => e.date && e.status !== 'declined').map((e) => ({ id: e.id, date: e.date, label: e.name, to: `/events/${e.id}`, icon: e.size, tone: e.status === 'asked' ? 'maybe' : e.space_id ? 'campus' : 'event' })), ...S.taken.filter((x) => x.kind === 'event').map((x) => ({ ...x, label: 'Date taken', tone: 'taken' })), ...(posts ? S.posts.filter((p) => p.date).map((p) => ({ id: p.id, date: p.date, label: p.title, to: `/content/${p.id}`, tone: 'post' })) : [])];
  const add = canAdd ? (date) => open({ add: { kind: 'event', date, space_id } }) : null, any = list.some((e) => ['on', 'asked'].includes(e.status));
  return <><div className="bar"><Tabs label="View" value={v} onChange={(x) => { setV(x); keep('cos-ev', x); }} items={[['cal', 'Calendar'], ['list', 'List'], ['past', 'Past']]} />{v === 'cal' && <Switch on={posts} onChange={setPosts}>Show posts too</Switch>}</div>
    {v === 'cal' ? <><Calendar items={items} onAdd={add} empty="No events this month yet." /><ul className="sizes">{SIZES.map(([k, name, line]) => <li key={k}><Icon n={k} s={22} /><span><b>{name}</b>{line}</span></li>)}</ul></> : v === 'list' && !any ? <Empty act={add && <Btn kind="dark" icon="plus" onClick={() => add()}>{S.can.core ? 'Add an event' : 'Propose an event'}</Btn>}>No events yet.</Empty> : <EventList list={list} past={v === 'past'} />}</>;
}
export function Events() {
  const { S, open, act, go } = useStore(), asked = S.can.events ? S.events.filter((e) => e.status === 'asked') : [], can = S.can.core || S.can.propose;
  const up = S.events.filter((e) => e.status === 'on' && e.date && e.date >= today()).length;
  return <><Head title={<>What’s coming <i>up</i></>} sub={up ? `${plural(up, 'event')} with a date.` : 'No dates fixed yet.'}>{can && <AddBtn label={S.can.core ? 'Add event' : 'Propose event'} onClick={() => open({ add: { kind: 'event' } })} />}</Head>
    {asked.length > 0 && <Sec title="Needs your yes" count={asked.length} className="needs"><ul className="asks">{asked.map((e) => <Ask key={e.id} title={e.name} meta={`${sizeName(e)} from ${S.spaces[e.space_id]?.name || 'a team'}${e.date ? ' · ' + dayMon(e.date) : ''}`} onOpen={() => go(`/events/${e.id}`)} onYes={() => act({ op: 'decide', id: e.id, yes: true }, { ok: `${e.name} is on the calendar` })} />)}</ul></Sec>}
    <EventsView list={S.events} canAdd={can} /></>;
}

export function EventPage({ id }) {
  const { S, open, act, go, older } = useStore(), e = S.event[id], [note, setNote] = useState(null), [pick, setPick] = useState(null);
  useEffect(() => { if (S.old[id]) older({ event: id }); }, [id, S.old[id]]);
  if (!e) return <><Head title="Not here" back={['/events', 'Events']} /><Empty>This event was deleted, or it isn’t shared with you.</Empty></>;
  const ts = S.tasks.filter((t) => t.event_id === id), path = eventPath(S, e), posts = S.posts.filter((p) => p.event_id === id), edit = S.can.core || e.lead_id === S.me.id || S.can.proposeFor(e.space_id);
  const shared = [e.space_id, ...e.shared].map((x) => S.spaces[x]?.name).filter(Boolean), steps = pick ? e.steps.filter((s) => s === pick) : e.steps, n = e.date ? daysTo(e.date) : null;
  const other = ts.filter((t) => !e.steps.includes(t.step)), of = sofar(S, e);
  return <><A to="/events" className="backlink"><Icon n="back" s={16} />Events</A>
    <section className="hero big"><div className="hero-a"><div className="hero-t"><p className="sized"><Icon n={e.size} s={22} />{sizeName(e)}</p><p>{e.date ? long(e.date) : 'Date not fixed'}{e.place && ` · ${e.place}`}</p><h1>{e.name}</h1><p className="led">{e.lead_id ? <>Led by <b>{S.person[e.lead_id]?.name}</b></> : 'Nobody is leading this yet'}{e.space_id && ` · ${S.spaces[e.space_id]?.name}`}</p></div>
      {n !== null && e.status !== 'done' && <div className="count"><b>{n === 0 ? 'Now' : Math.abs(n)}</b><span>{n === 0 ? 'It’s today' : n > 0 ? `day${n > 1 ? 's' : ''} to go` : `day${n < -1 ? 's' : ''} ago`}</span></div>}</div>
      {e.steps.length > 1 ? <Path items={path} onPick={(x) => flow(() => setPick(pick === x.name ? null : x.name))} /> : of[1] > 0 && <div className="hero-p"><Prog of={of} /><span>{of[0]} of {of[1]} done</span></div>}</section>
    {e.status === 'asked' && <div className="banner"><div><b>{S.can.events ? 'This needs your yes' : 'Waiting for approval'}</b><p>{S.can.events ? `${S.person[e.created_by]?.first || 'Someone'} from ${S.spaces[e.space_id]?.name} proposed this.` : 'It goes on the calendar once the Head of Events says yes.'}</p></div>{S.can.events && (note === null ? <span><Btn kind="line" onClick={() => flow(() => setNote(''))}>Say no</Btn><Btn kind="dark" onClick={() => act({ op: 'decide', id, yes: true }, { ok: `${e.name} is on the calendar` })}>Approve</Btn></span> : <span className="why"><input autoFocus value={note} onChange={(x) => setNote(x.target.value)} placeholder="Why not? (they’ll see this)" aria-label="Reason" /><Btn kind="quiet" onClick={() => flow(() => setNote(null))}>Cancel</Btn><Btn kind="dark" onClick={() => act({ op: 'decide', id, yes: false, note })}>Send</Btn></span>)}</div>}
    {e.status === 'declined' && <div className="banner"><div><b>Not going ahead</b><p>{e.reply || 'No reason was given.'}</p></div></div>}
    <div className="tools">{e.status !== 'declined' && <AddBtn label="Add task" onClick={() => open({ add: { kind: 'task', event_id: id, step: pick || path.find((x) => x.at === 'now')?.name } })} />}<CopyUpdate name={e.name} date={e.date} tasks={ts} />{edit && <Btn kind="line" icon="edit" onClick={() => open({ event: id })}>Edit</Btn>}{edit && ['on', 'done'].includes(e.status) && (n === null || n <= 0 || e.status === 'done') && <Btn kind="line" icon="check" onClick={() => act({ op: 'finish', id, done: e.status !== 'done' }, { ok: e.status === 'done' ? 'Open again' : 'Marked as done' })}>{e.status === 'done' ? 'Open again' : 'Event is done'}</Btn>}</div>
    <div className="two wide-l"><div>{pick && <Btn kind="quiet" icon="x" onClick={() => flow(() => setPick(null))}>Showing only {pick}</Btn>}
      {steps.map((s) => { const a = ts.filter((t) => t.step === s); return <Sec key={s} title={s} count={a.filter((t) => !t.done_at).length} of={[a.filter((t) => t.done_at).length, a.length]} act={<Btn kind="quiet" icon="plus" onClick={() => open({ add: { kind: 'task', event_id: id, step: s } })}>Add</Btn>}><Tasks list={a} empty={<p className="quiet">{a.length ? 'All done here.' : 'No tasks here yet.'}</p>} /></Sec>; })}
      {!pick && other.length > 0 && <Sec title="Other tasks"><Tasks list={other} /></Sec>}
    </div><div>
      {e.about && <Sec title="About"><Md text={e.about} /></Sec>}
      <Sec title="Content for this event" act={<Btn kind="quiet" icon="plus" onClick={() => open({ add: { kind: 'post', event_id: id, space_id: e.space_id } })}>Add</Btn>}>{posts.length ? <ul className="rows">{posts.map((p) => <li key={p.id}><A to={`/content/${p.id}`}><span><b>{p.title}</b><small>{p.kind}{p.date && ` · ${dayMon(p.date)}`}</small></span><em>{p.stage}</em></A></li>)}</ul> : <p className="quiet">Posters, teasers and reels for this event show up here.</p>}</Sec>
      <Meets event_id={id} /><Files event_id={id} /><Notes event_id={id} />
      <Sec title="Comments"><Comments kind="event" id={id} on={{ event: e }} /></Sec>
      <p className="seen"><Icon n="eye" s={16} />{!S.can.core ? 'The teams it’s shared with and the core team can see this.' : e.space_id ? `${S.spaces[e.space_id]?.name} and the core team can see this.` : e.shared.length ? `The core team and ${shared.join(', ')} can see this.` : 'Only the core team can see this.'}{S.can.core && <button type="button" onClick={() => open({ event: id })}>Change</button>}</p>
    </div></div></>;
}
