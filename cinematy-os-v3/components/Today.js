'use client';
import { useStore, daysTo, long, today, dayMon, mon, D, ago, plural } from './lib';
import { A, AddBtn, Btn, Empty, Face, Icon, Path, Sec, Tasks, Who, eventPath } from './ui';

// Comments that concern you: you were tagged, or they are on something you're part of.
export function news(S) {
  const mine = (c) => { const e = S.event[c.on_id], p = S.post[c.on_id], t = S.task[c.on_id]; return c.tags.includes(S.me.id) || e?.lead_id === S.me.id || (p && [p.who, p.editor, p.created_by].includes(S.me.id)) || (t && [t.who, ...t.helpers].includes(S.me.id)) || (c.on_kind === 'space' && (S.me.is_founder ? ['founders', 'core'] : S.can.core ? ['core'] : []).includes(S.spaces[c.on_id]?.kind)) || c.on_id === S.me.space_id; };
  return S.comments_list(S.read_at).filter((c) => c.who !== S.me.id && mine(c)).reverse();
}
export function NextEvent({ e }) {
  const { S, go } = useStore(), n = daysTo(e.date);
  return <section className="hero"><A to={`/events/${e.id}`} className="hero-a"><div className="count"><b>{n === 0 ? 'Now' : n}</b><span>{n === 0 ? 'It’s today' : n === 1 ? 'day to go' : 'days to go'}</span></div>
    <div className="hero-t"><h2>{e.name}</h2><p>{long(e.date)}{e.place && ` · ${e.place}`}</p></div></A><Path items={eventPath(S, e)} onPick={() => go(`/events/${e.id}`)} /></section>;
}
export function Ask({ title, by, meta, onYes, onOpen, yes = 'Approve' }) {
  return <li className="ask"><div><b>{title}</b><small>{meta}</small></div><span><Btn kind="quiet" onClick={onOpen}>Look</Btn><Btn kind="dark" onClick={onYes}>{yes}</Btn></span></li>;
}

export default function Today() {
  const { S, act, go, open } = useStore(), h = new Date().getHours(), t0 = today();
  const mine = S.tasks.filter((t) => !t.done_at && (t.who === S.me.id || t.helpers.includes(S.me.id)));
  const posts = S.posts.filter((p) => p.stage !== 'Posted' && p.stage !== 'Idea' && (p.who === S.me.id || p.editor === S.me.id));
  const next = S.events.filter((e) => e.status === 'on' && e.date && e.date >= t0).sort((a, b) => a.date.localeCompare(b.date));
  const yesP = S.can.posts ? S.posts.filter((p) => p.stage === 'Review') : [], yesE = S.can.events ? S.events.filter((e) => e.status === 'asked') : [];
  const others = S.tasks.filter((t) => !t.done_at && (S.can.core || t.space_id === S.me.space_id || S.event[t.event_id]));
  const late = others.filter((t) => S.late(t) && t.who && t.who !== S.me.id), wait = others.filter((t) => t.wait), none = others.filter((t) => !t.who);
  const fresh = news(S), nLate = mine.filter((t) => S.late(t)).length;
  const line = mine.length ? `You have ${plural(mine.length, 'thing')} to do${nLate ? `, ${nLate} late` : ''}.` : 'Nothing on your plate right now.';
  const where = (c) => (c.on_kind === 'event' ? S.event[c.on_id]?.name : c.on_kind === 'post' ? S.post[c.on_id]?.title : c.on_kind === 'task' ? S.task[c.on_id]?.text : S.spaces[c.on_id]?.name);
  const goC = (c) => (c.on_kind === 'task' ? open({ task: c.on_id }) : go(c.on_kind === 'event' ? `/events/${c.on_id}` : c.on_kind === 'post' ? `/content/${c.on_id}` : S.spaceTo(S.spaces[c.on_id])));
  return <><header className="hello"><p>{long(t0)}</p><h1>{h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}, <i>{S.me.first}.</i></h1><p className="sub">{line}</p></header><AddBtn head={false} label="Add" onClick={() => open({ add: {} })} />
    {next[0] ? <NextEvent e={next[0]} /> : null}
    <div className="two"><div>
      {(yesP.length > 0 || yesE.length > 0) && <Sec title="Needs your yes" count={yesP.length + yesE.length} className="needs"><ul className="asks">
        {yesE.map((e) => <Ask key={e.id} title={e.name} meta={`Event from ${S.spaces[e.space_id]?.name || 'a team'}${e.date ? ' · ' + dayMon(e.date) : ''}`} onOpen={() => go(`/events/${e.id}`)} onYes={() => act({ op: 'decide', id: e.id, yes: true }, { ok: `${e.name} is on the calendar` })} />)}
        {yesP.map((p) => <Ask key={p.id} title={p.title} meta={`${p.kind}${p.space_id ? ' from ' + S.spaces[p.space_id].name : ''}${p.date ? ' · ' + dayMon(p.date) : ''}`} onOpen={() => go(`/content/${p.id}`)} onYes={() => act({ op: 'review', id: p.id, yes: true }, { ok: 'Approved. It’s ready to schedule.' })} />)}</ul></Sec>}
      <Sec title="Your to-do" count={mine.length} act={<Btn kind="quiet" icon="plus" onClick={() => open({ add: { kind: 'task', who: S.me.id } })}>Add</Btn>}><Tasks list={mine} from hideWho empty={<Empty>{none.length ? 'All clear. Want more? Pick something that needs someone.' : 'All clear. Enjoy it.'}</Empty>} /></Sec>
      {posts.length > 0 && <Sec title="Your posts" count={posts.length}><ul className="rows">{posts.map((p) => <li key={p.id}><A to={`/content/${p.id}`}><span><b>{p.title}</b><small>{p.approval === 'changes' ? `Change asked: ${p.reply}` : p.kind}</small></span><em className={p.approval === 'changes' ? 'red' : ''}>{p.stage}</em></A></li>)}</ul></Sec>}
    </div><div>
      {next.length > 1 && <Sec title="After that"><ul className="rows dates">{next.slice(1, 4).map((e) => <li key={e.id}><A to={`/events/${e.id}`}><time><b>{D(e.date).getDate()}</b>{mon(e.date)}</time><span><b>{e.name}</b><small>{plural(daysTo(e.date), 'day')} to go</small></span></A></li>)}</ul></Sec>}
      {fresh.length > 0 && <Sec title="New for you" count={fresh.length} act={<Btn kind="quiet" onClick={() => act({ op: 'read' })}>Clear</Btn>}><ul className="fresh">{fresh.slice(0, 8).map((c) => <li key={c.id}><button type="button" onClick={() => goC(c)}><Face id={c.who} s={28} /><span><b>{S.person[c.who]?.first}</b> on {where(c)}<small>{c.text}</small></span><time>{ago(c.at)}</time></button></li>)}</ul></Sec>}
      {none.length > 0 && <Sec title="Needs someone" count={none.length}><Tasks list={none.slice(0, 6)} from hideWho /></Sec>}
      {late.length > 0 && <Sec title="Running late" count={late.length}><Tasks list={late.slice(0, 6)} from /></Sec>}
      {wait.length > 0 && <Sec title="Waiting on something" count={wait.length}><Tasks list={wait.slice(0, 6)} from /></Sec>}
      {!next.length && !fresh.length && !none.length && !late.length && !wait.length && <Sec title="Nothing stuck"><p className="quiet">No late tasks, nothing waiting, and everything has someone on it.</p></Sec>}
    </div></div></>;
}
