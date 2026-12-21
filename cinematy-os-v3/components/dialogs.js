'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore, CAMPUS_POS, POS, dayMon, iso, today, by } from './lib';
import { Auto, Btn, Comments, Dialog, Face, Field, Icon, IconBtn, PeoplePick, PersonSelect, Switch, Tabs, taskOn } from './ui';

const KINDS = ['Reel', 'Post', 'Carousel', 'Story', 'Podcast', 'Other'];
const plus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
function Dates({ value, onChange }) {
  const fri = (5 - new Date().getDay() + 7) % 7 || 7;
  return <div className="chips">{[['Today', plus(0)], ['Tomorrow', plus(1)], ['Friday', plus(fri)], ['In a week', plus(7)]].map(([t, d]) => <button key={t} type="button" className={`chip ${value === d ? 'on' : ''}`} onClick={() => onChange(value === d ? null : d)}>{t}</button>)}<input type="date" className="chip" value={value || ''} onChange={(e) => onChange(e.target.value || null)} aria-label="Pick a date" /></div>;
}

export function Add({ onClose, at }) {
  const { S, act, go, open } = useStore(), canE = S.can.core || S.can.propose, unplaced = !S.me.space_id && !S.me.is_founder;
  const [k, setK] = useState(at.kind || 'task'), [busy, setBusy] = useState(false);
  const spaces = S.spaceList.filter((s) => s.open), events = S.events.filter((e) => ['on', 'asked'].includes(e.status));
  const mine = S.me.is_founder || S.can.core ? S.spaceList.find((s) => s.kind === 'core')?.id : S.me.space_id;
  const [o, setO] = useState({ text: '', about: '', who: at.who || null, helpers: [], due: null, for: at.event_id ? 'e' + at.event_id : at.space_id ? 's' + at.space_id : 's' + mine, step: at.step, name: '', date: at.date || null, place: '', lead_id: S.can.core ? null : S.me.id, steps: 'Plan, Promote', shared: [], title: '', idea: '', kind: 'Reel', event_id: at.event_id || null, space_id: at.space_id || null });
  const u = (x) => setO((p) => ({ ...p, ...x })), ev = o.for[0] === 'e' ? S.event[o.for.slice(1)] : null, sp = o.for[0] === 's' ? S.spaces[o.for.slice(1)] : null;
  const campus = S.spaceList.filter((s) => s.kind === 'campus'), evCampus = S.can.core ? campus.find((c) => c.id === o.space_id) : S.spaces[S.me.space_id];
  const save = async (e) => {
    e.preventDefault(); if (busy) return; setBusy(true);
    const data = k === 'task' ? { text: o.text, about: o.about, who: o.who, helpers: o.helpers, due: o.due, ...(ev ? { event_id: ev.id, step: ev.steps.includes(o.step) ? o.step : ev.steps[0] } : { space_id: sp?.id }) } : k === 'event' ? { name: o.name, date: o.date, place: o.place, lead_id: o.lead_id, steps: o.steps, shared: o.shared, space_id: evCampus?.id || null } : { title: o.title, idea: o.idea, kind: o.kind, date: at.kind === 'post' ? at.date : null, event_id: o.event_id, who: null, space_id: S.can.team ? o.space_id : S.me.space_id };
    const r = await act({ op: 'add', kind: k, data }, { ok: k === 'task' ? 'Task added' : k === 'post' ? 'Idea added' : !S.can.core ? 'Sent to the Head of Events for a yes' : 'Event added' });
    setBusy(false); if (!r) return;
    if (k === 'event') go(`/events/${r.id}`); else if (k === 'post') go(`/content/${r.id}`); else onClose();
  };
  if (unplaced) return <Dialog title="Almost there" onClose={onClose}><p>Someone needs to put you on a team first. Ask a founder or People Operations.</p></Dialog>;
  const kinds = [['task', 'Task'], ...(canE ? [['event', 'Event']] : []), ['post', 'Content idea']];
  return <Dialog title={at.kind ? { task: 'Add a task', event: S.can.core ? 'Add an event' : 'Propose an event', post: 'Add an idea' }[k] : 'What are you adding?'} onClose={onClose}><form onSubmit={save} className="form">
    {!at.kind && <Tabs label="What to add" value={k} onChange={setK} items={kinds} />}
    {k === 'task' && <><div className="sentence"><PersonSelect value={o.who} none="Someone" on={ev ? { event: ev } : { space: sp }} onChange={(who) => u({ who })} aria-label="Who" /> will <input autoFocus={!!at.kind} required maxLength={300} value={o.text} onChange={(e) => u({ text: e.target.value })} placeholder="do what?" aria-label="What needs doing" /> for <select value={o.for} aria-label="For" onChange={(e) => u({ for: e.target.value, who: null, helpers: [] })}><optgroup label="Events">{events.map((e) => <option key={e.id} value={'e' + e.id}>{e.name}</option>)}</optgroup><optgroup label="Spaces">{spaces.map((s) => <option key={s.id} value={'s' + s.id}>{s.name}</option>)}</optgroup></select></div>
      <Field label="Details"><textarea rows={2} maxLength={4000} value={o.about} onChange={(e) => u({ about: e.target.value })} placeholder="What, why, anything to watch for" /></Field>
      <Field group label="By when?"><Dates value={o.due} onChange={(due) => u({ due })} /></Field>
      {ev && ev.steps.length > 1 && <Field group label="Part of"><div className="chips">{ev.steps.map((s) => <button key={s} type="button" className={`chip ${(o.step || ev.steps[0]) === s ? 'on' : ''}`} onClick={() => u({ step: s })}>{s}</button>)}</div></Field>}
      <Field group label="Anyone helping?"><PeoplePick value={o.helpers} skip={o.who} on={ev ? { event: ev } : { space: sp }} onChange={(helpers) => u({ helpers })} /></Field></>}
    {k === 'event' && <><Field label="Name"><input className="xl" autoFocus required maxLength={120} value={o.name} onChange={(e) => u({ name: e.target.value })} placeholder="What’s it called?" /></Field>
      <div className="grid2"><Field label="Date" hint="Leave it empty if it isn’t fixed."><input type="date" value={o.date || ''} onChange={(e) => u({ date: e.target.value || null })} /></Field><Field label="Place"><input value={o.place} onChange={(e) => u({ place: e.target.value })} placeholder="Where" /></Field></div>
      {o.date && [...S.events.filter((e) => e.date === o.date && e.status === 'on').map((e) => e.name), ...S.taken.filter((t) => t.date === o.date && t.kind === 'event').map(() => 'the core team')].slice(0, 1).map((n) => <p key={n} className="err">{dayMon(o.date)} is already taken by {n}.</p>)}
      {S.can.core && campus.length > 0 && <Field group label="Whose event?"><div className="chips"><button type="button" className={`chip ${!evCampus ? 'on' : ''}`} onClick={() => u({ space_id: null })}>Cinematy</button>{campus.map((c) => <button key={c.id} type="button" className={`chip ${evCampus?.id === c.id ? 'on' : ''}`} onClick={() => u({ space_id: c.id })}>{c.name}</button>)}</div></Field>}
      <Field label="Who’s leading?"><PersonSelect value={o.lead_id} onChange={(lead_id) => u({ lead_id })} aria-label="Lead" /></Field><Field label="Steps, in order" hint="Put a comma between them. You can change these later."><input value={o.steps} onChange={(e) => u({ steps: e.target.value })} /></Field></>}
    {k === 'post' && <><Field label="The idea"><input className="xl" autoFocus={!!at.kind} required maxLength={140} value={o.title} onChange={(e) => u({ title: e.target.value })} placeholder="Say it in one line" /></Field><Field label="More about it"><textarea rows={3} value={o.idea} onChange={(e) => u({ idea: e.target.value })} placeholder="The hook, the feeling, a reference link" /></Field>
      <Field group label="Type"><div className="chips">{KINDS.map((x) => <button key={x} type="button" className={`chip ${o.kind === x ? 'on' : ''}`} onClick={() => u({ kind: x })}>{x}</button>)}</div></Field><Field label="For an event?"><select value={o.event_id || ''} onChange={(e) => u({ event_id: e.target.value || null })}><option value="">No</option>{events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></Field></>}
    <div className="end"><button className="btn red big" disabled={busy}>{k === 'task' ? 'Add task' : k === 'post' ? 'Add idea' : S.can.core ? 'Add event' : 'Send for a yes'}</button></div></form></Dialog>;
}

export function TaskDialog({ id, onClose }) {
  const { S, act } = useStore(), t = S.task[id]; if (!t) return null;
  const set = (data) => act({ op: 'set', kind: 'task', id, data }), e = S.event[t.event_id], on = taskOn(S, t);
  return <Dialog title={S.from(t)} onClose={onClose} foot={<><Btn kind="quiet" icon="trash" onClick={() => { act({ op: 'remove', kind: 'task', id }, { ok: 'Task deleted', undo: { op: 'remove', kind: 'task', id, undo: true } }); onClose(); }}>Delete</Btn><Btn kind={t.done_at ? 'line' : 'dark'} icon={t.done_at ? undefined : 'check'} onClick={() => { act({ op: 'done', id, done: !t.done_at }); if (!t.done_at) onClose(); }}>{t.done_at ? 'Not done after all' : 'Mark as done'}</Btn></>}>
    <Auto kind="task" id={id} field="text" rows={1} className="title" label="Task" /><Auto kind="task" id={id} field="about" rows={2} className="more" label="Details" placeholder="Add the details: what, why, anything to watch for" />
    <div className="form"><div className="grid2"><Field label="Who’s on it"><PersonSelect value={t.who} on={on} onChange={(who) => set({ who })} /></Field><Field label="By when"><Auto kind="task" id={id} field="due" line type="date" label="By when" /></Field></div>
      {e && e.steps.length > 1 && <Field group label="Part of"><div className="chips">{e.steps.map((s) => <button key={s} type="button" className={`chip ${t.step === s ? 'on' : ''}`} onClick={() => set({ step: s })}>{s}</button>)}</div></Field>}
      <Field group label="Helping"><PeoplePick value={t.helpers} skip={t.who} on={on} onChange={(helpers) => set({ helpers })} /></Field>
      <Field label="Stuck? Say what you’re waiting for"><Auto kind="task" id={id} field="wait" line placeholder="Nothing, all good" /></Field></div>
    <h3 className="dlg-s">Comments</h3><Comments kind="task" id={id} on={on} /></Dialog>;
}
export function NoteDialog({ id, onClose }) {
  const { S, act } = useStore(), p = S.pins.find((x) => x.id === id); if (!p) return null;
  return <Dialog wide title="Note" onClose={onClose} foot={<><Btn kind="quiet" icon="trash" onClick={() => { act({ op: 'remove', kind: 'pin', id }, { ok: 'Note deleted', undo: { op: 'remove', kind: 'pin', id, undo: true } }); onClose(); }}>Delete</Btn><Btn kind="dark" onClick={onClose}>Done</Btn></>}><Auto kind="pin" id={id} field="title" line className="title" label="Title" placeholder="Title" /><Auto kind="pin" id={id} field="url" line type="url" placeholder="Add a link (optional)" />{p.url && <a className="out" href={p.url} target="_blank" rel="noreferrer">Open link</a>}<Auto kind="pin" id={id} field="body" rows={8} placeholder="Write here. It saves by itself." /><p className="quiet">By {S.person[p.created_by]?.first || 'the team'}. Everyone who can open this space or event can edit it.</p></Dialog>;
}
export function EventForm({ id, onClose }) {
  const { S, act, go } = useStore(), first = useRef(S.event[id]), e = S.event[id] || first.current;
  const [o, setO] = useState({ name: e.name, date: e.date, place: e.place, lead_id: e.lead_id, about: e.about, steps: e.steps.join(', '), shared: e.shared }), u = (x) => setO({ ...o, ...x }), was = useRef({ about: e.about });
  const save = async (x) => { x.preventDefault(); const data = Object.fromEntries(Object.entries(o).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(k === 'steps' ? e.steps.join(', ') : e[k]))); if (!Object.keys(data).length || (await act({ op: 'set', kind: 'event', id, data, was: was.current }, { ok: 'Saved' }))) onClose(); };
  const share = S.spaceList.filter((s) => ['dept', 'campus'].includes(s.kind) && s.id !== e.space_id);
  return <Dialog title="Edit event" onClose={onClose}><form className="form" onSubmit={save}><Field label="Name"><input className="xl" required maxLength={120} value={o.name} onChange={(x) => u({ name: x.target.value })} /></Field><div className="grid2"><Field label="Date"><input type="date" value={o.date || ''} onChange={(x) => u({ date: x.target.value || null })} /></Field><Field label="Place"><input value={o.place} onChange={(x) => u({ place: x.target.value })} /></Field></div>
    {e.space_id && !S.can.core && e.status === 'on' && <p className="quiet">Changing the name, date or place sends it back to the Head of Events for a yes.</p>}
    <Field label="Who’s leading?"><PersonSelect value={o.lead_id} onChange={(lead_id) => u({ lead_id })} /></Field><Field label="Steps, in order" hint="Put a comma between them. Tasks stay with their step when you rename it."><input value={o.steps} onChange={(x) => u({ steps: x.target.value })} /></Field><Field label="About"><textarea rows={3} value={o.about} onChange={(x) => u({ about: x.target.value })} /></Field>
    {S.can.core && <div className="field"><span>Who else can open this?</span><div className="chips">{share.map((s) => { const on = o.shared.includes(s.id); return <button key={s.id} type="button" aria-pressed={on} className={`chip ${on ? 'on' : ''}`} onClick={() => u({ shared: on ? o.shared.filter((x) => x !== s.id) : [...o.shared, s.id] })}>{s.name}</button>; })}</div><small>The core team always can. Others only see that the date is taken.</small></div>}
    <div className="end">{(S.can.events || (e.created_by === S.me.id && e.status !== 'on')) && <Btn kind="quiet" icon="trash" onClick={() => { act({ op: 'remove', kind: 'event', id }, { ok: 'Event deleted', undo: { op: 'remove', kind: 'event', id, undo: true } }); go('/events'); }}>Delete event</Btn>}<button className="btn red big">Save</button></div></form></Dialog>;
}

const words = 'reel frame scene take light sound script actor stage camera screen story cut crew'.split(' ');
const newPass = () => { const r = crypto.getRandomValues(new Uint32Array(4)); return `${words[r[0] % 14]}-${words[r[1] % 14]}-${1000 + (r[2] % 9000)}${String.fromCharCode(97 + (r[3] % 26))}`; };
export function PersonDialog({ id, preset = {}, onClose }) {
  const { S, act, say, open } = useStore(), p = S.person[id], fresh = id === 'new', can = fresh || S.can.manage(p || {}), self = p?.id === S.me.id;
  const [o, setO] = useState(fresh ? { name: '', title: '', space_id: null, pos: 'member', phone: '', email: '', ...preset } : { ...p }), [login, setLogin] = useState(null), u = (x) => setO({ ...o, ...x });
  if (!fresh && !p) return null;
  const spaces = S.spaceList.filter((s) => ['dept', 'campus'].includes(s.kind) && (S.can.manageAll || s.id === S.me.space_id)), sp = S.spaces[o.space_id];
  const pos = sp?.kind === 'campus' ? [...CAMPUS_POS, 'member'] : sp?.kind === 'dept' ? (S.can.manageAll ? ['head', 'member'] : ['member']) : [];
  const save = async (e) => { e.preventDefault(); const data = Object.fromEntries(['name', 'title', 'space_id', 'pos', 'phone', 'email', 'away'].filter((k) => k in o && (fresh || o[k] !== p[k])).map((k) => [k, o[k]])); if (!fresh && !Object.keys(data).length) return onClose(); const r = await act(fresh ? { op: 'add', kind: 'person', data } : { op: 'set', kind: 'person', id, data }, { ok: fresh ? `${o.name} is on the team` : 'Saved' }); if (r) fresh ? open({ person: r.id }) : onClose(); };
  const startLogin = () => setLogin({ username: p.username || p.name.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '').slice(0, 32), password: newPass() });
  const giveLogin = async () => { if (await act({ op: 'login', id, ...login }, { ok: 'Login ready' })) setLogin({ ...login, ready: true }); };
  return <Dialog title={fresh ? 'Add a person' : p.name} onClose={onClose}>
    {!fresh && <div className="who-big"><Face id={id} s={64} /><div><b>{S.title(p)}</b><small>{[p.phone, p.email].filter(Boolean).join(' · ') || (p.away ? 'Away right now' : S.spaces[p.space_id]?.name || '')}</small>{p.phone && <span><a href={`tel:${p.phone}`}>Call</a><a href={`https://wa.me/${p.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}`} target="_blank" rel="noreferrer">WhatsApp</a></span>}</div></div>}
    {can && <form className="form" onSubmit={save}><Field label="Name"><input className={fresh ? 'xl' : ''} autoFocus={fresh} required maxLength={80} value={o.name} onChange={(e) => u({ name: e.target.value })} /></Field>
      {!p?.is_founder && <div className="grid2"><Field label="Team"><select value={o.space_id || ''} disabled={self} onChange={(e) => u({ space_id: e.target.value || null, pos: 'member' })}>{S.can.manageAll && <option value="">Not on a team yet</option>}{spaces.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>{pos.length > 0 && <Field label="Position"><select value={o.pos} disabled={self} onChange={(e) => u({ pos: e.target.value })}>{pos.map((x) => <option key={x} value={x}>{POS[x]}</option>)}</select></Field>}</div>}
      <Field label="What they do" hint="Optional. Example: Editor, Volunteer lead."><input value={o.title} maxLength={80} onChange={(e) => u({ title: e.target.value })} /></Field><div className="grid2"><Field label="Phone"><input type="tel" value={o.phone || ''} onChange={(e) => u({ phone: e.target.value })} /></Field><Field label="Email"><input type="email" value={o.email || ''} onChange={(e) => u({ email: e.target.value })} /></Field></div>
      {!fresh && <Switch on={!!o.away} onChange={(away) => u({ away })}>Away (exams, travel). Their tasks won’t show as late.</Switch>}
      <div className="end">{!fresh && !self && <Btn kind="quiet" icon="trash" onClick={() => { act({ op: 'remove', kind: 'person', id }, { ok: `${p.name} removed`, undo: { op: 'remove', kind: 'person', id, undo: true } }); onClose(); }}>Remove</Btn>}<button className="btn red big">{fresh ? 'Add person' : 'Save'}</button></div></form>}
    {!fresh && can && !self && <section className="login-box"><h3>Login</h3>{login ? <>{login.ready ? <><p>Send this to {p.first}. They’ll set their own password when they first sign in. You won’t see it again.</p><code>{login.username}<br />{login.password}</code><Btn kind="dark" icon="copy" onClick={async () => { try { await navigator.clipboard.writeText(`Your Cinematy OS login\n${location.origin}\nUsername: ${login.username}\nPassword: ${login.password}\nYou’ll set your own password the first time.`); say('Copied. Send it to them privately.'); } catch { say('Your browser blocked copying.'); } }}>Copy login message</Btn></> : <><div className="grid2"><Field label="Username"><input value={login.username} autoCapitalize="none" onChange={(e) => setLogin({ ...login, username: e.target.value.toLowerCase() })} /></Field><Field label="First password"><input value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} /></Field></div><div className="end"><Btn kind="quiet" onClick={() => setLogin(null)}>Cancel</Btn><Btn kind="dark" onClick={giveLogin}>{p.has_login ? 'Reset password' : 'Create login'}</Btn></div></>}</> : <div className="end"><p>{p.has_login ? <>Signs in as <b>{p.username}</b></> : 'No login yet.'}</p>{p.has_login && <Btn kind="quiet" onClick={() => act({ op: 'nologin', id }, { ok: `${p.first} can’t sign in any more` })}>Remove login</Btn>}<Btn kind="line" onClick={startLogin}>{p.has_login ? 'Reset password' : 'Create login'}</Btn></div>}</section>}
    {!fresh && !can && <TasksOf id={id} />}</Dialog>;
}
function TasksOf({ id }) {
  const { S } = useStore(), a = S.tasks.filter((t) => t.who === id && !t.done_at);
  return a.length ? <ul className="rows flat">{a.map((t) => <li key={t.id}><span><b>{t.text}</b><small>{S.from(t)}{t.due && ` · ${by(t.due)}`}</small></span></li>)}</ul> : <p className="quiet">Nothing open that you can see.</p>;
}

export function MeDialog({ onClose }) {
  const { S, act, say, signOut, load } = useStore(), id = S.me.id, [pw, setPw] = useState(false), [err, setErr] = useState('');
  const [theme, setT] = useState(() => { try { return localStorage.getItem('cos-theme') || 'auto'; } catch { return 'auto'; } });
  const pick = (t) => { setT(t); try { t === 'auto' ? localStorage.removeItem('cos-theme') : localStorage.setItem('cos-theme', t); } catch {} window.__theme?.(); if (t !== 'auto') document.documentElement.dataset.theme = t; };
  const change = async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const r = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'password', current: f.get('current'), next: f.get('next') }) }).catch(() => null), d = await r?.json(); if (!r?.ok) return setErr(d?.error || 'No connection. Try again.'); setPw(false); setErr(''); say('Password changed. Other devices are signed out.'); };
  return <Dialog title="You" onClose={onClose} foot={<Btn kind="line" onClick={signOut}>Sign out</Btn>}><div className="who-big"><Face id={id} s={64} /><div><b>{S.me.name}</b><small>{S.title(S.me)}</small></div></div>
    <div className="form"><Field label="Name"><Auto kind="person" id={id} field="name" line label="Name" /></Field><div className="grid2"><Field label="Phone"><Auto kind="person" id={id} field="phone" line type="tel" label="Phone" /></Field><Field label="Email"><Auto kind="person" id={id} field="email" line type="email" label="Email" /></Field></div>
      <Switch on={S.me.away} onChange={(away) => act({ op: 'set', kind: 'person', id, data: { away } }, { ok: away ? 'You’re marked as away' : 'Welcome back' })}>I’m away (exams, travel). My tasks won’t show as late.</Switch>
      <div className="field"><span>Look</span><Tabs label="Look" value={theme} onChange={pick} items={[['auto', 'Same as my device'], ['light', 'Light'], ['dark', 'Dark']]} /></div></div>
    {pw ? <form className="form login-box" onSubmit={change}><Field label="Current password"><input name="current" type="password" autoComplete="current-password" required autoFocus /></Field><Field label="New password" hint="At least 8 characters."><input name="next" type="password" autoComplete="new-password" minLength={8} required /></Field>{err && <p className="err" role="alert">{err}</p>}<div className="end"><Btn kind="quiet" onClick={() => setPw(false)}>Cancel</Btn><button className="btn dark">Change password</button></div></form> : <Btn kind="quiet" icon="lock" onClick={() => setPw(true)}>Change password</Btn>}</Dialog>;
}
// Everything the sidebar has that the phone's bottom bar doesn't.
export function More({ onClose }) {
  const { S, go, open, signOut } = useStore(), sp = (k) => S.spaceList.filter((s) => s.open && k.includes(s.kind));
  const Row = ({ n, children, note, ...p }) => <li><button type="button" {...p}>{n && <Icon n={n} s={20} />}<span>{children}</span>{note && <small>{note}</small>}<Icon n="next" s={16} /></button></li>;
  const Group = ({ title, list }) => list.length > 0 && <><h3>{title}</h3><ul>{list.map((s) => <Row key={s.id} n={s.kind === 'founders' ? 'lock' : undefined} onClick={() => go(S.spaceTo(s))}>{s.name}</Row>)}</ul></>;
  return <Dialog title="More" onClose={onClose}><div className="more"><button type="button" className="more-me" onClick={() => open({ me: true })}><Face id={S.me.id} s={48} /><span><b>{S.me.name}</b><small>{S.title(S.me)}</small></span><Icon n="next" s={16} /></button>
    <ul><Row n="people" onClick={() => go('/people')} note={S.people.length}>People</Row><Row n="search" onClick={() => open({ search: true })}>Search</Row></ul>
    <Group title="Spaces" list={sp(['founders', 'core'])} /><Group title="Own teams" list={sp(['dept'])} /><Group title="Campus teams" list={sp(['campus'])} /><ul className="last"><Row n="out" onClick={signOut}>Sign out</Row></ul></div></Dialog>;
}
export function Search({ onClose }) {
  const { S, go, open } = useStore(), [v, setV] = useState(''), [i, setI] = useState(0);
  const hits = useMemo(() => {
    const w = v.toLowerCase().trim().split(/\s+/).filter(Boolean); if (!w.length) return [];
    const ok = (...t) => { const x = t.filter(Boolean).join(' ').toLowerCase(); return w.every((y) => x.includes(y)); };
    return [...S.events.filter((e) => ok(e.name, e.place, e.about)).map((e) => ['Event', e.name, e.date ? dayMon(e.date) : 'No date', () => go(`/events/${e.id}`)]), ...S.spaceList.filter((s) => s.open && ok(s.name)).map((s) => ['Space', s.name, '', () => go(S.spaceTo(s))]), ...S.people.filter((p) => ok(p.name, S.title(p))).map((p) => ['Person', p.name, S.title(p), () => open({ person: p.id })]), ...S.posts.filter((p) => ok(p.title, p.idea, p.caption, p.script)).map((p) => ['Content', p.title, p.stage, () => go(`/content/${p.id}`)]), ...S.tasks.filter((t) => ok(t.text, t.about, t.wait)).map((t) => [t.done_at ? 'Done' : 'Task', t.text, S.from(t), () => open({ task: t.id })]), ...S.pins.filter((p) => ok(p.title, p.body, p.url)).map((p) => ['Note', p.title || p.url, S.from(p), () => open({ note: p.id })])].slice(0, 30);
  }, [v, S]);
  return <Dialog title="Search" onClose={onClose}><div className="srch"><Icon n="search" s={20} /><input autoFocus value={v} onChange={(e) => { setV(e.target.value); setI(0); }} placeholder="Events, people, tasks, posts, notes" aria-label="Search" onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(i + 1, hits.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(i - 1, 0)); } else if (e.key === 'Enter') { e.preventDefault(); hits[i]?.[3](); } }} /></div>
    {hits.length ? <ul className="rows hits">{hits.map((h, n) => <li key={n}><button type="button" className={n === i ? 'on' : ''} onMouseEnter={() => setI(n)} onClick={h[3]}><small>{h[0]}</small><span><b>{h[1]}</b></span><em>{h[2]}</em></button></li>)}</ul> : <p className="quiet">{v.trim() ? 'Nothing found. Try fewer words.' : 'Type a few letters.'}</p>}</Dialog>;
}
export function StageDialog({ onClose }) {
  const { S, act } = useStore(), [v, setV] = useState(''), [before, setB] = useState('Review');
  return <Dialog title="Content stages" onClose={onClose}><ol className="stages"><li><b>Idea</b><small>Always first</small></li>{S.stages.map((s) => <li key={s}><b>{s}</b>{['Review', 'Scheduled'].includes(s) ? <small>Needed for approval</small> : <Btn kind="quiet" onClick={() => act({ op: 'stageRemove', name: s }, { ok: `${s} removed. Its posts moved back one stage.` })}>Remove</Btn>}</li>)}<li><b>Posted</b><small>Always last</small></li></ol>
    <form className="form login-box" onSubmit={async (e) => { e.preventDefault(); if (await act({ op: 'stageAdd', name: v, before }, { ok: 'Stage added' })) setV(''); }}><div className="grid2"><Field label="New stage"><input required maxLength={20} value={v} onChange={(e) => setV(e.target.value)} placeholder="Example: Sound" /></Field><Field label="Goes before"><select value={before} onChange={(e) => setB(e.target.value)}>{S.stages.map((s) => <option key={s}>{s}</option>)}</select></Field></div><div className="end"><button className="btn dark">Add stage</button></div></form></Dialog>;
}
