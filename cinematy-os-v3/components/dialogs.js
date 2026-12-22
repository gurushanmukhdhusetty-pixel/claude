'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore, CAMPUS_POS, POS, SIZES, dayMon, iso, today, by, openOf } from './lib';
import { uid } from './guess';
import { A, Auto, Btn, Comments, Dialog, Face, Field, Icon, PeoplePick, PersonSelect, SubList, Switch, Tabs, TaskSubs, Tile, taskOn } from './ui';

const KINDS = ['Reel', 'Post', 'Carousel', 'Story', 'Podcast', 'Other'];
const plus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
function Dates({ value, onChange }) {
  const fri = (5 - new Date().getDay() + 7) % 7 || 7;
  return <div className="chips">{[['Today', plus(0)], ['Tomorrow', plus(1)], ['Friday', plus(fri)], ['In a week', plus(7)]].map(([t, d]) => <button key={t} type="button" className={`chip ${value === d ? 'on' : ''}`} onClick={() => onChange(value === d ? null : d)}>{t}</button>)}<input type="date" className="chip" value={value || ''} onChange={(e) => onChange(e.target.value || null)} aria-label="Pick a date" /></div>;
}

export function Add({ onClose, at }) {
  const { S, act, go, open } = useStore(), canE = S.can.core || S.can.propose, unplaced = !S.me.space_id && !S.me.is_founder;
  const [k, setK] = useState(at.kind || 'task'), draft = useRef('');
  const spaces = S.spaceList, events = S.events.filter((e) => ['on', 'asked'].includes(e.status));
  const mine = S.me.is_founder || S.can.core ? S.spaceList.find((s) => s.kind === 'core')?.id : S.me.space_id;
  const [o, setO] = useState({ text: '', about: '', subs: [], who: at.who || null, helpers: [], due: null, for: at.event_id ? 'e' + at.event_id : at.space_id ? 's' + at.space_id : 's' + mine, step: at.step, name: '', date: at.date || null, place: '', lead_id: S.can.core ? null : S.me.id, steps: 'Plan, Promote', shared: [], size: 'minor', title: '', idea: '', kind: 'Reel', event_id: at.event_id || null, space_id: at.space_id || null, ...at.keep });
  const u = (x) => setO((p) => ({ ...p, ...x })), ev = o.for[0] === 'e' ? S.event[o.for.slice(1)] : null, sp = o.for[0] === 's' ? S.spaces[o.for.slice(1)] : null;
  const campus = S.spaceList.filter((s) => s.kind === 'campus'), evCampus = S.can.core ? campus.find((c) => c.id === o.space_id) : S.spaces[S.me.space_id];
  const save = (e) => {
    e.preventDefault(); const id = uid();
    const data = k === 'task' ? { text: o.text, about: o.about, subs: [...o.subs.map((x) => x.text), draft.current], who: o.who, helpers: o.helpers, due: o.due, ...(ev ? { event_id: ev.id, step: ev.steps.includes(o.step) ? o.step : ev.steps[0] } : { space_id: sp?.id }) } : k === 'event' ? { name: o.name, date: o.date, place: o.place, lead_id: o.lead_id, steps: o.steps, shared: o.shared, size: o.size, space_id: evCampus?.id || null } : { title: o.title, idea: o.idea, kind: o.kind, date: at.kind === 'post' ? at.date : null, event_id: o.event_id, who: null, space_id: S.can.team ? o.space_id : S.me.space_id };
    const kept = { ...o, subs: k === 'task' ? data.subs.filter((x) => x?.trim()).map((text) => ({ id: uid(), text, done: false })) : [] };
    act({ op: 'add', kind: k, id, data }, { ok: k === 'task' ? 'Task added' : k === 'post' ? 'Idea added' : !S.can.core ? 'Sent to the Head of Events for a yes' : 'Event added' })
      .then((r) => { if (!r) open({ add: { ...at, kind: k, keep: kept } }); }); // it didn't save: everything typed is back
    draft.current = ''; if (k === 'event') go(`/events/${id}`); else if (k === 'post') go(`/content/${id}`); else onClose();
  };
  if (unplaced) return <Dialog title="Almost there" onClose={onClose}><p>Someone needs to put you on a team first. Ask a founder or People Operations.</p></Dialog>;
  const kinds = [['task', 'Task'], ...(canE ? [['event', 'Event']] : []), ['post', 'Content idea']];
  const line = (text) => ({ id: String(Math.random()), text, done: false }), label = k === 'task' ? 'Add task' : k === 'post' ? 'Add idea' : S.can.core ? 'Add event' : 'Send for a yes';
  return <Dialog wide={k === 'task'} title={at.kind ? { task: 'Add a task', event: S.can.core ? 'Add an event' : 'Propose an event', post: 'Add an idea' }[k] : 'What are you adding?'} onClose={onClose} foot={<><Btn kind="quiet" onClick={onClose}>Cancel</Btn><button form="add" className="btn red big">{label}</button></>}>
    {!at.kind && <Tabs label="What to add" value={k} onChange={setK} items={kinds} />}
    <form id="add" onSubmit={save} className={k === 'task' ? 'td' : 'box form'}>
    {k === 'task' && <><div className="td-main box form"><Field label="Headline"><input className="xl" autoFocus={!!at.kind} required maxLength={300} value={o.text} onChange={(e) => u({ text: e.target.value })} placeholder="What needs doing, in one line" /></Field>
      <Field label="Context"><textarea rows={3} maxLength={4000} value={o.about} onChange={(e) => u({ about: e.target.value })} placeholder="Why it matters, and anything to know first" /></Field>
      <Field group label="Sub-tasks"><SubList items={o.subs} draft={draft} onAdd={(a) => setO((p) => ({ ...p, subs: [...p.subs, ...a.map(line)].slice(0, 30) }))} onText={(x, text) => u({ subs: o.subs.map((y) => (y.id === x.id ? { ...y, text } : y)) })} onRemove={(x) => u({ subs: o.subs.filter((y) => y.id !== x.id) })} /></Field></div>
      <div className="td-side box form"><Field label="For"><select value={o.for} onChange={(e) => u({ for: e.target.value, who: null, helpers: [] })}><optgroup label="Events">{events.map((e) => <option key={e.id} value={'e' + e.id}>{e.name}</option>)}</optgroup><optgroup label="Spaces">{spaces.map((s) => <option key={s.id} value={'s' + s.id}>{s.name}</option>)}</optgroup></select></Field>
      {ev && ev.steps.length > 1 && <Field group label="Part of"><div className="chips">{ev.steps.map((s) => <button key={s} type="button" className={`chip ${(o.step || ev.steps[0]) === s ? 'on' : ''}`} onClick={() => u({ step: s })}>{s}</button>)}</div></Field>}
      <Field label="Who’s on it"><PersonSelect value={o.who} on={ev ? { event: ev } : { space: sp }} onChange={(who) => u({ who })} /></Field>
      <Field group label="By when"><Dates value={o.due} onChange={(due) => u({ due })} /></Field>
      <Field group label="Helping"><PeoplePick value={o.helpers} skip={o.who} on={ev ? { event: ev } : { space: sp }} onChange={(helpers) => u({ helpers })} /></Field></div></>}
    {k === 'event' && <><Field label="Name"><input className="xl" autoFocus required maxLength={120} value={o.name} onChange={(e) => u({ name: e.target.value })} placeholder="What’s it called?" /></Field>
      <SizePick value={o.size} onChange={(size) => u({ size })} />
      <div className="grid2"><Field label="Date" hint="Leave it empty if it isn’t fixed."><input type="date" value={o.date || ''} onChange={(e) => u({ date: e.target.value || null })} /></Field><Field label="Place"><input value={o.place} onChange={(e) => u({ place: e.target.value })} placeholder="Where" /></Field></div>
      {o.date && [...S.events.filter((e) => e.date === o.date && e.status === 'on').map((e) => e.name), ...S.taken.filter((t) => t.date === o.date && t.kind === 'event').map(() => 'another event')].slice(0, 1).map((n) => <p key={n} className="err">{dayMon(o.date)} already has {n}.</p>)}
      {S.can.core && campus.length > 0 && <Field group label="Whose event?"><div className="chips"><button type="button" className={`chip ${!evCampus ? 'on' : ''}`} onClick={() => u({ space_id: null })}>Cinematy</button>{campus.map((c) => <button key={c.id} type="button" className={`chip ${evCampus?.id === c.id ? 'on' : ''}`} onClick={() => u({ space_id: c.id })}>{c.name}</button>)}</div></Field>}
      <Field label="Who’s leading?"><PersonSelect value={o.lead_id} onChange={(lead_id) => u({ lead_id })} aria-label="Lead" /></Field><Field label="Steps, in order" hint="Put a comma between them. You can change these later."><input value={o.steps} onChange={(e) => u({ steps: e.target.value })} /></Field></>}
    {k === 'post' && <><Field label="The idea"><input className="xl" autoFocus={!!at.kind} required maxLength={140} value={o.title} onChange={(e) => u({ title: e.target.value })} placeholder="Say it in one line" /></Field><Field label="More about it"><textarea rows={3} value={o.idea} onChange={(e) => u({ idea: e.target.value })} placeholder="The hook, the feeling, a reference link" /></Field>
      <Field group label="Type"><div className="chips">{KINDS.map((x) => <button key={x} type="button" className={`chip ${o.kind === x ? 'on' : ''}`} onClick={() => u({ kind: x })}>{x}</button>)}</div></Field><Field label="For an event?"><select value={o.event_id || ''} onChange={(e) => u({ event_id: e.target.value || null })}><option value="">No</option>{events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></Field></>}
    </form></Dialog>;
}

// These pop-ups save as you type, so the way out is Close and never looks like finishing the task.
const Closer = ({ onClose }) => <><small className="saves">Changes save by themselves</small><Btn kind="dark" onClick={onClose}>Close</Btn></>;
export function TaskDialog({ id, onClose }) {
  const { S, act } = useStore(), t = S.task[id]; if (!t) return null;
  const set = (data) => act({ op: 'set', kind: 'task', id, data }), e = S.event[t.event_id], on = taskOn(S, t);
  const home = e ? `/events/${e.id}` : S.spaces[t.space_id]?.open ? S.spaceTo(S.spaces[t.space_id]) : null, H = home ? A : 'span', done = t.subs.filter((x) => x.done).length;
  return <Dialog wide label={t.text} onClose={onClose} title={<H {...(home ? { to: home } : {})} className="crumb"><Tile icon={t.event_id ? 'events' : S.spaces[t.space_id]?.icon || 'today'} size={e?.size} /><span><b>{S.from(t)}</b><small>{[e && e.steps.length > 1 && t.step ? t.step : t.event_id ? 'Event' : 'Space', e?.date && dayMon(e.date)].filter(Boolean).join(' · ')}</small></span></H>}
    foot={<><Btn kind="quiet" icon="trash" onClick={() => { act({ op: 'remove', kind: 'task', id }, { ok: 'Task deleted', undo: { op: 'remove', kind: 'task', id, undo: true } }); onClose(); }}>Delete</Btn><Closer onClose={onClose} /></>}>
    <div className="td"><section className="td-main box form"><div className="tickoff"><button type="button" aria-pressed={!!t.done_at} onClick={() => act({ op: 'done', id, done: !t.done_at })}><span className={`tick ${t.done_at ? 'on' : ''}`}><Icon n="check" s={14} /></span>{t.done_at ? 'Done' : 'Mark as done'}</button></div><Auto kind="task" id={id} field="text" rows={1} className="title" label="Headline" />
      <Field label="Context"><Auto kind="task" id={id} field="about" rows={2} label="Context" placeholder="Why it matters, and anything to know first" /></Field>
      <Field group label="Sub-tasks" note={t.subs.length > 0 && `${done} of ${t.subs.length} done`}><TaskSubs t={t} /></Field></section>
      <section className="td-side box form"><Field label="Who’s on it"><PersonSelect value={t.who} on={on} onChange={(who) => set({ who })} /></Field><Field label="By when"><Auto kind="task" id={id} field="due" line type="date" label="By when" /></Field>
        {e && e.steps.length > 1 && <Field group label="Part of"><div className="chips">{e.steps.map((s) => <button key={s} type="button" className={`chip ${t.step === s ? 'on' : ''}`} onClick={() => set({ step: s })}>{s}</button>)}</div></Field>}
        <Field group label="Helping"><PeoplePick value={t.helpers} skip={t.who} on={on} onChange={(helpers) => set({ helpers })} /></Field>
        <Field label="Stuck? Say what you’re waiting for"><Auto kind="task" id={id} field="wait" line placeholder="Nothing, all good" /></Field></section>
      <section className="td-talk box"><h3 className="dlg-s">Comments</h3><Comments kind="task" id={id} on={on} /></section></div></Dialog>;
}
export function NoteDialog({ id, onClose }) {
  const { S, act } = useStore(), p = S.pins.find((x) => x.id === id); if (!p) return null;
  return <Dialog wide title="Note" onClose={onClose} foot={<><Btn kind="quiet" icon="trash" onClick={() => { act({ op: 'remove', kind: 'pin', id }, { ok: 'Note deleted', undo: { op: 'remove', kind: 'pin', id, undo: true } }); onClose(); }}>Delete</Btn><Closer onClose={onClose} /></>}><div className="box form"><Auto kind="pin" id={id} field="title" line className="title" label="Title" placeholder="Title" /><Auto kind="pin" id={id} field="url" line type="url" placeholder="Add a link (optional)" />{p.url && <a className="out" href={p.url} target="_blank" rel="noreferrer">Open link</a>}<Auto kind="pin" id={id} field="body" rows={8} placeholder="Write here. It saves by itself." /></div><p className="quiet">By {S.person[p.created_by]?.first || 'the team'}. Everyone who can open this space or event can edit it.</p></Dialog>;
}
const SizePick = ({ value, onChange }) => <Field group label="How big is it?"><div className="size3">{SIZES.map(([k, name, line]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}><Tile size={k} /><span><b>{name}</b><small>{line}</small></span></button>)}</div></Field>;
export function EventForm({ id, onClose, keep }) {
  const { S, act, go, open } = useStore(), first = useRef(S.event[id]), e = S.event[id] || first.current;
  const [o, setO] = useState({ name: e.name, date: e.date, place: e.place, lead_id: e.lead_id, about: e.about, steps: e.steps.join(', '), shared: e.shared, size: e.size, ...keep }), u = (x) => setO({ ...o, ...x }), was = useRef({ about: e.about });
  const save = (x) => { x.preventDefault(); const data = Object.fromEntries(Object.entries(o).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(k === 'steps' ? e.steps.join(', ') : e[k]))); onClose(); if (Object.keys(data).length) act({ op: 'set', kind: 'event', id, data, was: was.current }, { ok: 'Saved' }).then((r) => { if (!r) open({ event: id, keep: o }); }); };
  const share = S.spaceList.filter((s) => ['dept', 'campus'].includes(s.kind) && s.id !== e.space_id);
  return <Dialog title="Edit event" onClose={onClose} foot={<>{S.can.events || (e.created_by === S.me.id && e.status !== 'on') ? <Btn kind="quiet" icon="trash" onClick={() => { act({ op: 'remove', kind: 'event', id }, { ok: 'Event deleted', undo: { op: 'remove', kind: 'event', id, undo: true } }); go('/events'); }}>Delete event</Btn> : <span />}<button form="edit" className="btn red big">Save</button></>}><form id="edit" className="box form" onSubmit={save}><Field label="Name"><input className="xl" required maxLength={120} value={o.name} onChange={(x) => u({ name: x.target.value })} /></Field><SizePick value={o.size} onChange={(size) => u({ size })} /><div className="grid2"><Field label="Date"><input type="date" value={o.date || ''} onChange={(x) => u({ date: x.target.value || null })} /></Field><Field label="Place"><input value={o.place} onChange={(x) => u({ place: x.target.value })} /></Field></div>
    {e.space_id && !S.can.core && e.status === 'on' && <p className="quiet">Changing the name, date or place sends it back to the Head of Events for a yes.</p>}
    <Field label="Who’s leading?"><PersonSelect value={o.lead_id} onChange={(lead_id) => u({ lead_id })} /></Field><Field label="Steps, in order" hint="Put a comma between them. Tasks stay with their step when you rename it."><input value={o.steps} onChange={(x) => u({ steps: x.target.value })} /></Field><Field label="About"><textarea rows={3} value={o.about} onChange={(x) => u({ about: x.target.value })} /></Field>
    {S.can.core && <div className="field"><span>Who else can open this?</span><div className="chips">{share.map((s) => { const on = o.shared.includes(s.id); return <button key={s.id} type="button" aria-pressed={on} className={`chip ${on ? 'on' : ''}`} onClick={() => u({ shared: on ? o.shared.filter((x) => x !== s.id) : [...o.shared, s.id] })}>{s.name}</button>; })}</div><small>The core team always can. Others only see that the date is taken.</small></div>}
    </form></Dialog>;
}

const words = 'reel frame scene take light sound script actor stage camera screen story cut crew'.split(' ');
const newPass = () => { const r = crypto.getRandomValues(new Uint32Array(4)); return `${words[r[0] % 14]}-${words[r[1] % 14]}-${1000 + (r[2] % 9000)}${String.fromCharCode(97 + (r[3] % 26))}`; };
export function PersonDialog({ id, preset = {}, onClose, keep }) {
  const { S, act, say, open } = useStore(), p = S.person[id], fresh = id === 'new', can = fresh || S.can.manage(p || {}), self = p?.id === S.me.id;
  const [o, setO] = useState(fresh ? { name: '', title: '', space_id: null, pos: 'member', phone: '', email: '', ...preset, ...keep } : { ...p, ...keep }), [login, setLogin] = useState(null), u = (x) => setO({ ...o, ...x });
  if (!fresh && !p) return null;
  const spaces = S.spaceList.filter((s) => ['dept', 'campus'].includes(s.kind) && (S.can.manageAll || s.id === S.me.space_id)), sp = S.spaces[o.space_id];
  const pos = sp?.kind === 'campus' ? [...CAMPUS_POS, 'member'] : sp?.kind === 'dept' ? (S.can.manageAll ? ['head', 'member'] : ['member']) : [];
  const save = (e) => { e.preventDefault(); const nid = uid(), data = Object.fromEntries(['name', 'title', 'space_id', 'pos', 'phone', 'email', 'away'].filter((k) => k in o && (fresh || o[k] !== p[k])).map((k) => [k, o[k]])); if (!fresh && !Object.keys(data).length) return onClose(); act(fresh ? { op: 'add', kind: 'person', id: nid, data } : { op: 'set', kind: 'person', id, data }, { ok: fresh ? `${o.name} is on the team` : 'Saved' }).then((r) => { if (!r) open({ person: id, preset, keep: o }); }); fresh ? open({ person: nid }) : onClose(); };
  const startLogin = () => setLogin({ username: p.username || p.name.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '').slice(0, 32), password: newPass() });
  const giveLogin = async () => { if (await act({ op: 'login', id, ...login }, { ok: 'Login ready' })) setLogin({ ...login, ready: true }); };
  return <Dialog title={fresh ? 'Add a person' : p.name} onClose={onClose}>
    {!fresh && <div className="who-big"><Face id={id} s={64} /><div><b>{S.title(p)}</b><small>{[p.phone, p.email].filter(Boolean).join(' · ') || (p.away ? 'Away right now' : S.spaces[p.space_id]?.name || '')}</small>{p.phone && <span><a href={`tel:${p.phone}`}>Call</a><a href={`https://wa.me/${p.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}`} target="_blank" rel="noreferrer">WhatsApp</a></span>}</div></div>}
    {!fresh && <TasksOf id={id} />}
    {can && <form className="box form" onSubmit={save}><Field label="Name"><input className={fresh ? 'xl' : ''} autoFocus={fresh} required maxLength={80} value={o.name} onChange={(e) => u({ name: e.target.value })} /></Field>
      {!p?.is_founder && <div className="grid2"><Field label="Team"><select value={o.space_id || ''} disabled={self} onChange={(e) => u({ space_id: e.target.value || null, pos: 'member' })}>{S.can.manageAll && <option value="">Not on a team yet</option>}{spaces.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>{pos.length > 0 && <Field label="Position"><select value={o.pos} disabled={self} onChange={(e) => u({ pos: e.target.value })}>{pos.map((x) => <option key={x} value={x}>{POS[x]}</option>)}</select></Field>}</div>}
      <Field label="What they do" hint="Optional. Example: Editor, Volunteer lead."><input value={o.title} maxLength={80} onChange={(e) => u({ title: e.target.value })} /></Field><div className="grid2"><Field label="Phone"><input type="tel" value={o.phone || ''} onChange={(e) => u({ phone: e.target.value })} /></Field><Field label="Email"><input type="email" value={o.email || ''} onChange={(e) => u({ email: e.target.value })} /></Field></div>
      {!fresh && <Switch on={!!o.away} onChange={(away) => u({ away })}>Away (exams, travel). Their tasks won’t show as late.</Switch>}
      <div className="end">{!fresh && !self && <Btn kind="quiet" icon="trash" onClick={() => { act({ op: 'remove', kind: 'person', id }, { ok: `${p.name} removed`, undo: { op: 'remove', kind: 'person', id, undo: true } }); onClose(); }}>Remove</Btn>}<button className="btn red big">{fresh ? 'Add person' : 'Save'}</button></div></form>}
    {!fresh && can && !self && <section className="box form"><h3>Login</h3>{login ? <>{login.ready ? <><p>Send this to {p.first}. They’ll set their own password when they first sign in. You won’t see it again.</p><code>{login.username}<br />{login.password}</code><Btn kind="dark" icon="copy" onClick={async () => { try { await navigator.clipboard.writeText(`Your Cinematy OS login\n${location.origin}\nUsername: ${login.username}\nPassword: ${login.password}\nYou’ll set your own password the first time.`); say('Copied. Send it to them privately.'); } catch { say('Your browser blocked copying.'); } }}>Copy login message</Btn></> : <><div className="grid2"><Field label="Username"><input value={login.username} autoCapitalize="none" onChange={(e) => setLogin({ ...login, username: e.target.value.toLowerCase() })} /></Field><Field label="First password"><input value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} /></Field></div><div className="end"><Btn kind="quiet" onClick={() => setLogin(null)}>Cancel</Btn><Btn kind="dark" onClick={giveLogin}>{p.has_login ? 'Reset password' : 'Create login'}</Btn></div></>}</> : <div className="end"><p>{p.has_login ? <>Signs in as <b>{p.username}</b></> : 'No login yet.'}</p>{p.has_login && <Btn kind="quiet" onClick={() => act({ op: 'nologin', id }, { ok: `${p.first} can’t sign in any more` })}>Remove login</Btn>}<Btn kind="line" onClick={startLogin}>{p.has_login ? 'Reset password' : 'Create login'}</Btn></div>}</section>}
    </Dialog>;
}
function TasksOf({ id }) {
  const { S, open } = useStore(), a = openOf(S, id);
  return <section className="box form"><h3>{a.length ? `${a.length} to do` : 'To do'}</h3>{a.length ? <ul className="rows flat">{a.map((t) => <li key={t.id}><button type="button" onClick={() => open({ task: t.id })}><span><b>{t.text}</b><small>{S.from(t)}{t.who !== id && ' · helping'}{t.due && ` · ${by(t.due)}`}</small></span><Icon n="next" s={16} /></button></li>)}</ul> : <p className="quiet">Nothing to do right now.</p>}</section>;
}

export function MeDialog({ onClose }) {
  const { S, act, say, signOut, load } = useStore(), id = S.me.id, [pw, setPw] = useState(false), [err, setErr] = useState('');
  const [theme, setT] = useState(() => { try { return localStorage.getItem('cos-theme') || 'auto'; } catch { return 'auto'; } });
  const pick = (t) => { setT(t); try { t === 'auto' ? localStorage.removeItem('cos-theme') : localStorage.setItem('cos-theme', t); } catch {} window.__theme?.(); if (t !== 'auto') document.documentElement.dataset.theme = t; };
  const change = async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const r = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'password', current: f.get('current'), next: f.get('next') }) }).catch(() => null), d = await r?.json(); if (!r?.ok) return setErr(d?.error || 'No connection. Try again.'); setPw(false); setErr(''); say('Password changed. Other devices are signed out.'); };
  return <Dialog title="You" onClose={onClose} foot={<Btn kind="line" onClick={signOut}>Sign out</Btn>}><div className="who-big"><Face id={id} s={64} /><div><b>{S.me.name}</b><small>{S.title(S.me)}</small></div></div>
    <div className="box form"><Field label="Name"><Auto kind="person" id={id} field="name" line label="Name" /></Field><div className="grid2"><Field label="Phone"><Auto kind="person" id={id} field="phone" line type="tel" label="Phone" /></Field><Field label="Email"><Auto kind="person" id={id} field="email" line type="email" label="Email" /></Field></div>
      <Switch on={S.me.away} onChange={(away) => act({ op: 'set', kind: 'person', id, data: { away } }, { ok: away ? 'You’re marked as away' : 'Welcome back' })}>I’m away (exams, travel). My tasks won’t show as late.</Switch>
      <div className="field"><span>Look</span><Tabs label="Look" value={theme} onChange={pick} items={[['auto', 'Same as my device'], ['light', 'Light'], ['dark', 'Dark']]} /></div></div>
    {pw ? <form className="box form" onSubmit={change}><Field label="Current password"><input name="current" type="password" autoComplete="current-password" required autoFocus /></Field><Field label="New password" hint="At least 8 characters."><input name="next" type="password" autoComplete="new-password" minLength={8} required /></Field>{err && <p className="err" role="alert">{err}</p>}<div className="end"><Btn kind="quiet" onClick={() => setPw(false)}>Cancel</Btn><button className="btn dark">Change password</button></div></form> : <Btn kind="quiet" icon="lock" onClick={() => setPw(true)}>Change password</Btn>}</Dialog>;
}
// Everything the sidebar has that the phone's bottom bar doesn't.
export function More({ onClose }) {
  const { S, go, open, signOut } = useStore(), sp = (k) => S.spaceList.filter((s) => k.includes(s.kind));
  const Row = ({ n, children, note, ...p }) => <li><button type="button" {...p}><Tile icon={n} /><span>{children}</span>{note && <small>{note}</small>}<Icon n="next" s={16} /></button></li>;
  const Group = ({ title, list }) => list.length > 0 && <><h3>{title}</h3><ul className="box">{list.map((s) => <Row key={s.id} n={s.icon} onClick={() => go(S.spaceTo(s))}>{s.name}</Row>)}</ul></>;
  return <Dialog title="More" onClose={onClose}><div className="more"><button type="button" className="box more-me" onClick={() => open({ me: true })}><Face id={S.me.id} s={48} /><span><b>{S.me.name}</b><small>{S.title(S.me)}</small></span><Icon n="next" s={16} /></button>
    <ul className="box"><Row n="people" onClick={() => go('/people')} note={S.people.length}>People</Row><Row n="search" onClick={() => open({ search: true })}>Search</Row></ul>
    <Group title="Spaces" list={sp(['founders', 'core'])} /><Group title={S.can.core ? 'Own teams' : 'Your team'} list={sp(['dept'])} /><Group title={S.can.core ? 'Campus teams' : 'Your campus'} list={sp(['campus'])} /><ul className="box last"><Row n="out" onClick={signOut}>Sign out</Row></ul></div></Dialog>;
}
export function Search({ onClose }) {
  const { S, go, open } = useStore(), [v, setV] = useState(''), [i, setI] = useState(0);
  const hits = useMemo(() => {
    const w = v.toLowerCase().trim().split(/\s+/).filter(Boolean); if (!w.length) return [];
    const ok = (...t) => { const x = t.filter(Boolean).join(' ').toLowerCase(); return w.every((y) => x.includes(y)); };
    return [...S.events.filter((e) => ok(e.name, e.place, e.about)).map((e) => ['Event', e.name, e.date ? dayMon(e.date) : 'No date', () => go(`/events/${e.id}`)]), ...S.spaceList.filter((s) => ok(s.name)).map((s) => ['Space', s.name, '', () => go(S.spaceTo(s))]), ...S.people.filter((p) => ok(p.name, S.title(p))).map((p) => ['Person', p.name, S.title(p), () => open({ person: p.id })]), ...S.posts.filter((p) => ok(p.title, p.idea, p.caption, p.script)).map((p) => ['Content', p.title, p.stage, () => go(`/content/${p.id}`)]), ...S.tasks.filter((t) => ok(t.text, t.about, t.wait, ...t.subs.map((x) => x.text))).map((t) => [t.done_at ? 'Done' : 'Task', t.text, S.from(t), () => open({ task: t.id })]), ...S.pins.filter((p) => ok(p.title, p.body, p.url)).map((p) => ['Note', p.title || p.url, S.from(p), () => open({ note: p.id })])].slice(0, 30);
  }, [v, S]);
  return <Dialog title="Search" onClose={onClose}><div className="box srch"><Icon n="search" s={20} /><input autoFocus value={v} onChange={(e) => { setV(e.target.value); setI(0); }} placeholder="Events, people, tasks, posts, notes" aria-label="Search" onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(i + 1, hits.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(i - 1, 0)); } else if (e.key === 'Enter') { e.preventDefault(); hits[i]?.[3](); } }} /></div>
    {hits.length ? <ul className="box rows hits">{hits.map((h, n) => <li key={n}><button type="button" className={n === i ? 'on' : ''} onMouseEnter={() => setI(n)} onClick={h[3]}><small>{h[0]}</small><span><b>{h[1]}</b>{h[2] && <small>{h[2]}</small>}</span></button></li>)}</ul> : <p className="quiet">{v.trim() ? 'Nothing found. Try fewer words.' : 'Type a few letters.'}</p>}</Dialog>;
}
export function StageDialog({ onClose }) {
  const { S, act } = useStore(), [v, setV] = useState(''), [before, setB] = useState('Review');
  return <Dialog title="Content stages" onClose={onClose}><ol className="box stages"><li><b>Idea</b><small>Always first</small></li>{S.stages.map((s) => <li key={s}><b>{s}</b>{['Review', 'Scheduled'].includes(s) ? <small>Needed for approval</small> : <Btn kind="quiet" onClick={() => act({ op: 'stageRemove', name: s }, { ok: `${s} removed. Its posts moved back one stage.` })}>Remove</Btn>}</li>)}<li><b>Posted</b><small>Always last</small></li></ol>
    <form className="box form" onSubmit={async (e) => { e.preventDefault(); if (await act({ op: 'stageAdd', name: v, before }, { ok: 'Stage added' })) setV(''); }}><div className="grid2"><Field label="New stage"><input required maxLength={20} value={v} onChange={(e) => setV(e.target.value)} placeholder="Example: Sound" /></Field><Field label="Goes before"><select value={before} onChange={(e) => setB(e.target.value)}>{S.stages.map((s) => <option key={s}>{s}</option>)}</select></Field></div><div className="end"><button className="btn dark">Add stage</button></div></form></Dialog>;
}
