'use client';
// Meetings: when, who, the call, the notes and the minutes.
import { useEffect, useRef, useState } from 'react';
import { useStore, useKept, by, dayMon, dayOf, daysTo, ends, hour, iso, lasts, long, over, plural, sortTasks, today, ago } from './lib';
import { flow } from './motion';
import { A, AddBtn, Auto, Btn, Calendar, Comments, Dialog, Empty, Face, Faces, Field, Head, Icon, Md, PeoplePick, Rich, RichAuto, Sec, Switch, Tabs, Tasks, Tile } from './ui';
import { Select } from './Select';
import { members } from './Spaces';
import { uid } from './guess';
import { EVERY, mayJoin } from '@/lib/rules';
import { asText } from '@/lib/md';

// Moves on by itself, so "Join" lights up when it's time.
const useNow = () => { const [n, set] = useState(Date.now); useEffect(() => { const t = setInterval(() => set(Date.now()), 30000); return () => clearInterval(t); }, []); return n; };
const soon = (m, now) => now > new Date(m.at) - 15 * 6e4 && now < ends(m);
const mineIn = (S, m) => m.people.includes(S.me.id);
export const myMeets = (S) => S.meetings.filter((m) => !over(m) && mineIn(S, m) && m.answers[S.me.id] !== 'no' && (new Date(m.at) - Date.now() < 48 * 36e5 || !m.answers[S.me.id])).slice(0, 5);
const span = (m) => `${hour(m.at)} to ${hour(ends(m))}`, from = (S, m) => S.event[m.event_id]?.name || S.spaces[m.space_id]?.name;
const again = (m) => EVERY.find(([k]) => k && k === m.every)?.[1], isMeet = (m) => /^https:\/\/meet\.google\.com\//.test(m.link);

// On a laptop the call opens in its own window beside the notes. Google doesn't let Meet be shown inside another page. Phones open the Meet app.
function Join({ m, kind = 'red', big }) {
  const { go } = useStore();
  const open = (e) => { if (!matchMedia('(min-width: 1000px) and (pointer: fine)').matches) return; e.preventDefault(); const w = Math.round(screen.availWidth * 0.52); window.open(m.link, '_blank', `popup,noopener,noreferrer,width=${w},height=${screen.availHeight},left=${screen.availWidth - w},top=0`); go(`/meetings/${m.id}`); };
  return m.link ? <a className={`btn ${kind} ${big ? 'big' : ''}`} href={m.link} target="_blank" rel="noreferrer" onClick={open}><Icon n="meet" s={17} /><span>Join</span></a> : null;
}
function Answer({ m }) {
  const { S, act } = useStore(), on = m.answers[S.me.id] === 'yes';
  return <span className="answer"><button type="button" className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => act({ op: 'answer', id: m.id, yes: on ? null : true })}>{on && <Icon n="check" s={14} />}Coming</button></span>;
}
// For the core team, on a meeting that is open to them.
function JoinIn({ m }) {
  const { S, act } = useStore();
  return !over(m) && mayJoin(S.me, m) ? <span className="answer"><button type="button" className="chip" onClick={() => act({ op: 'join', id: m.id }, { ok: 'You’re in. You’ll get a reminder before it starts.' })}><Icon n="plus" s={14} />I’ll join</button></span> : null;
}
// Not showing up? Say why. Asked before the meeting, and again if someone wasn't there.
function Why({ m, past }) {
  const { S, act } = useStore(), me = S.me.id, said = m.why[me], [t, set] = useState(null), missed = past && m.came.length > 0 && !m.came.includes(me);
  if (!mineIn(S, m) || (past && !missed)) return null;
  const ask = t !== null || (missed && !said), send = (e) => { e.preventDefault(); if (!t?.trim()) return; act({ op: 'answer', id: m.id, yes: false, why: t }, { ok: 'Thanks for saying why' }); set(null); };
  if (ask) return <form className="banner whyno" onSubmit={send}><div><b>{past ? 'You weren’t there. What happened?' : 'What’s keeping you away?'}</b><p>Only the people running this meeting can read it.</p></div><span className="why"><input autoFocus={t !== null} value={t || ''} maxLength={300} onChange={(e) => set(e.target.value)} placeholder="Say why" aria-label="Why" />{t !== null && !past && <Btn kind="quiet" onClick={() => flow(() => set(null))}>Cancel</Btn>}<button className="btn dark" disabled={!t?.trim()}>Send</button></span></form>;
  if (said) return <div className="banner"><div><b>{past ? 'You missed this one' : 'You’re not coming'}</b><p>{said}</p></div><span><Btn kind="line" onClick={() => flow(() => set(said))}>Change</Btn>{!past && <Btn kind="dark" onClick={() => act({ op: 'answer', id: m.id, yes: true }, { ok: 'See you there' })}>I’m coming after all</Btn>}</span></div>;
  return <p className="seen whyask"><button type="button" onClick={() => flow(() => set(''))}>Not showing up? Say why</button></p>;
}
// Someone from outside the team. The message has only what they need to turn up: never the agenda, the notes or why they were asked.
const india = (o) => (d) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', ...o }).format(new Date(d)), inDay = india({ weekday: 'long', day: 'numeric', month: 'long' }), inHour = (d) => india({ hour: 'numeric', minute: '2-digit', hour12: true })(d).replace(/\s/g, ' ').toLowerCase();
export const inviteText = (S, m, g) => [`Hi ${g.name.split(' ')[0]},`, `You’re invited to *${m.title}* with Cinematy.`, [`*When:* ${inDay(m.at)}, ${inHour(m.at)} to ${inHour(ends(m))} (India time)`, m.place && `*Where:* ${m.place}`, m.link && `*Join here:* ${m.link}`].filter(Boolean).join('\n'), `See you there.\n${S.me.name}, Cinematy`].join('\n\n');
function GuestForm({ g, onSave, onClose, onDraft }) {
  const [o, set] = useState(g || { id: uid(), name: '', who: '', why: '' }), ok = o.name.trim() && o.who.trim(), u = (x) => set({ ...o, ...x }), done = () => ok && onSave({ ...o, name: o.name.trim(), who: o.who.trim(), why: (o.why || '').trim() });
  // This can sit inside the meeting's own form, so Enter saves the guest and not the meeting. What's typed counts even if the meeting is saved first.
  useEffect(() => { onDraft?.(o); }, [o]); useEffect(() => () => onDraft?.(null), []); const some = !!(o.name.trim() || o.who.trim());
  return <div className="gform" onKeyDown={(e) => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); done(); } if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); onClose(); } }}><Field label="Their name"><input autoFocus required={some} maxLength={80} value={o.name} onChange={(e) => u({ name: e.target.value })} /></Field><Field label="Who are they?"><input required={some} maxLength={160} value={o.who} onChange={(e) => u({ who: e.target.value })} placeholder="Editor, sponsor, college faculty…" /></Field><Field label="Why are they joining?" note="Optional" hint="Only the team sees who they are and why."><input maxLength={300} value={o.why || ''} onChange={(e) => u({ why: e.target.value })} /></Field><div className="end"><Btn kind="quiet" onClick={onClose}>Cancel</Btn><Btn kind="dark" disabled={!ok} onClick={done}>{g ? 'Save guest' : 'Add guest'}</Btn></div></div>;
}
// m: the meeting, once there is one to invite them to.
function Guests({ list, onChange, onDraft, m, may = true }) {
  const { S, say } = useStore(), [ed, setEd] = useState(null), put = (x) => flow(() => setEd(x));
  const copy = async (g) => { try { await navigator.clipboard.writeText(inviteText(S, m, g)); say(m.link || m.place ? `Copied. Send it to ${g.name.split(' ')[0]}.` : 'Copied, but there’s no call link or place in it yet.'); } catch { say('Your browser blocked copying.'); } };
  return <div className="guests">{list.length > 0 && <ul>{list.map((g) => (ed === g.id ? <li key={g.id}><GuestForm g={g} onDraft={onDraft} onClose={() => put(null)} onSave={(x) => { onChange(list.map((y) => (y.id === g.id ? x : y))); put(null); }} /></li> : <li key={g.id}><div className="g-a"><span className="face none" aria-hidden="true">{g.name.trim()[0].toUpperCase()}</span><span><b>{g.name}</b><small>{g.who}</small>{g.why && <small>{g.why}</small>}{m?.came.includes(g.id) && <small>Came</small>}</span></div><div className="g-b">{m && !over(m) && <Btn kind="line" icon="copy" onClick={() => copy(g)}>Copy invite</Btn>}{may && <><Btn kind="quiet" onClick={() => put(g.id)}>Edit</Btn><Btn kind="quiet" onClick={() => flow(() => onChange(list.filter((y) => y.id !== g.id), g))}>Remove</Btn></>}</div></li>))}</ul>}
    {ed === 'new' ? <GuestForm onDraft={onDraft} onClose={() => put(null)} onSave={(x) => { onChange([...list, x]); put(null); }} /> : may && list.length < 20 && <button type="button" className="link add-g" onClick={() => put('new')}><Icon n="plus" s={15} />{list.length ? 'Add another guest' : 'Add a guest from outside the team'}</button>}</div>;
}
function Row({ m, day = true }) {
  const { S } = useStore(), now = useNow(), ask = mineIn(S, m) && !m.answers[S.me.id] && !over(m), [t, ap] = hour(m.at).split(' '), d = dayOf(m.at);
  return <li className="mt" data-f={m.id}><A to={`/meetings/${m.id}`}><time><b>{t}</b>{ap}</time><span><b>{m.title}</b><small>{[day && (over(m) ? dayMon(d) : by(d)), lasts(m.minutes), m.place || (isMeet(m) ? 'Google Meet' : ''), from(S, m), m.open ? 'Open to core' : '', m.guests?.length ? plural(m.guests.length, 'guest') : ''].filter(Boolean).join(' · ')}</small></span><Faces ids={m.people.filter((i) => S.person[i])} s={26} max={3} /></A>{ask ? <Answer m={m} /> : !over(m) && mayJoin(S.me, m) ? <JoinIn m={m} /> : !over(m) && daysTo(d) === 0 && <Join m={m} kind={soon(m, now) ? 'red' : 'line'} />}</li>;
}
export function MeetCard({ list }) {
  const n = list[0];
  return <section className="grp" style={{ order: -1 }}><A to="/meetings" className="grp-h"><Tile icon="meet" /><span><h2>Meetings</h2><small>Next: {by(dayOf(n.at)).toLowerCase() === 'today' ? 'today' : by(dayOf(n.at))}, {hour(n.at)}</small></span><Icon n="next" s={17} /></A><ul className="mts">{list.map((m) => <Row key={m.id} m={m} />)}</ul></section>;
}
// The meetings of one event or space.
export function Meets({ event_id, space_id }) {
  const { S, open } = useStore(), all = S.meetings.filter((m) => (event_id ? m.event_id === event_id : m.space_id === space_id)), next = all.filter((m) => !over(m)), old = all.filter(over).reverse(), [past, setPast] = useState(false);
  return <Sec title="Meetings" act={<Btn kind="quiet" icon="plus" onClick={() => open({ add: { kind: 'meeting', event_id, space_id } })}>Add</Btn>}>{next.length ? <ul className="mts">{next.slice(0, 4).map((m) => <Row key={m.id} m={m} />)}</ul> : <p className="quiet">{old.length ? 'Nothing coming up.' : 'Plan a call or a meet-up. Everyone gets a reminder.'}</p>}
    {old.length > 0 && <><button type="button" className="fold" aria-expanded={past} onClick={() => flow(() => setPast(!past))}><Icon n="next" s={15} />{plural(old.length, 'past meeting')}</button>{past && <ul className="mts">{old.map((m) => <Row key={m.id} m={m} />)}</ul>}</>}</Sec>;
}

export function Meetings() {
  const { S, open, say, act } = useStore(), [v, setV] = useKept('meetings', 'next'), next = S.meetings.filter((m) => !over(m)), old = S.meetings.filter(over).reverse(), add = (date) => open({ add: { kind: 'meeting', date } });
  useEffect(() => { const g = new URLSearchParams(location.search).get('google'); if (g) { history.replaceState(history.state, '', '/meetings'); say(g === 'on' ? 'Google Meet is connected' : 'Google Meet wasn’t connected. Try again.'); } }, []);
  const days = []; for (const m of v === 'past' ? old : next) { const d = dayOf(m.at); if (days.at(-1)?.d !== d) days.push({ d, a: [] }); days.at(-1).a.push(m); }
  const tdy = next.filter((m) => daysTo(dayOf(m.at)) === 0).length;
  return <><Head title={<>Meet<i>ings</i></>} sub={tdy ? `${plural(tdy, 'meeting')} today.` : next.length ? `Next: ${by(dayOf(next[0].at))}, ${hour(next[0].at)}.` : 'Nothing planned yet.'}><AddBtn label="Add meeting" onClick={() => add()} /></Head>
    {S.google === 'off' && <div className="banner"><div><b>Make Google Meet links from here</b><p>Connect one Google account, once. Every new meeting can then get its own link.</p></div><span><a className="btn dark" href="/api/google"><span>Connect Google Meet</span></a></span></div>}
    <div className="bar"><Tabs label="View" value={v} onChange={setV} items={[['next', 'Coming up'], ['cal', 'Calendar'], ['past', 'Past']]} /></div>
    {v === 'cal' ? <Calendar items={S.meetings.map((m) => ({ id: m.id, date: dayOf(m.at), label: `${hour(m.at).replace(':00', '')} ${m.title}`, to: `/meetings/${m.id}`, tone: over(m) ? 'was' : 'event' }))} onAdd={add} empty="No meetings this month yet." />
      : days.length ? days.map(({ d, a }) => <section key={d} className="sec day-s"><div className="sec-h"><h2>{v === 'past' || daysTo(d) > 1 ? long(d) : by(d)}</h2></div><ul className="mts">{a.map((m) => <Row key={m.id} m={m} day={false} />)}</ul></section>)
        : <Empty act={v === 'next' && <Btn kind="dark" icon="plus" onClick={() => add()}>Add a meeting</Btn>}>{v === 'past' ? 'Past meetings and their minutes will be kept here.' : 'No meetings coming up.'}</Empty>}
    {S.google === 'on' && S.me.is_founder && <p className="seen"><Icon n="meet" s={16} />Google Meet is connected.<button type="button" onClick={() => act({ op: 'googleOff' }, { ok: 'Google Meet is disconnected' })}>Disconnect</button></p>}</>;
}

// The same boxes for a new meeting and for changing one.
export const blank = (at) => { const d = new Date(Date.now() + 36e5); let day = at.date || dayOf(d), h = d.getHours(); if (!at.date && (h > 21 || h < 8)) { if (h > 21) { d.setDate(d.getDate() + 1); day = iso(d); } h = 10; } else if (at.date && at.date !== today()) h = 17; return { with: at.event_id ? 'e' + at.event_id : at.space_id ? 's' + at.space_id : '', day, time: `${String(h).padStart(2, '0')}:00`, minutes: 30, people: [], guests: [], open: false, link: '', agenda: '', every: '', meet: true }; };
export const meetData = (o) => ({ title: o.title, at: o.day && o.time ? new Date(`${o.day}T${o.time}`).toISOString() : null, minutes: o.minutes, place: o.place, link: o.link, agenda: o.agenda, every: o.every, open: !!o.open, people: o.people, guests: o.draft?.name.trim() && o.draft.who.trim() ? (o.guests.some((g) => g.id === o.draft.id) ? o.guests.map((g) => (g.id === o.draft.id ? o.draft : g)) : [...o.guests, o.draft]) : o.guests });
export function MeetFields({ o, u, fresh, auto, m }) {
  const { S } = useStore(), ev = o.with?.[0] === 'e' && S.event[o.with.slice(1)], sp = o.with?.[0] === 's' && S.spaces[o.with.slice(1)], past = o.day && o.time && new Date(`${o.day}T${o.time}`) < Date.now();
  const crew = (sp ? members(S, sp).map((p) => p.id) : ev ? [ev.lead_id, ...S.tasks.filter((t) => t.event_id === ev.id).flatMap((t) => [t.who, ...t.helpers])] : []).filter((i, n, a) => S.person[i] && i !== S.me.id && a.indexOf(i) === n), more = crew.filter((i) => !o.people.includes(i));
  const events = S.events.filter((e) => ['on', 'asked'].includes(e.status)), long4 = [15, 30, 45, 60, 90, 120];
  return <><div className="td-main box form"><Field label="What’s it about?"><input className="xl" autoFocus={auto} required maxLength={140} value={o.title} onChange={(e) => u({ title: e.target.value })} placeholder="Name the meeting" /></Field>
    <div className="grid3"><Field label="Day"><input type="date" required value={o.day} onChange={(e) => u({ day: e.target.value })} /></Field><Field label="Starts"><input type="time" required value={o.time} onChange={(e) => u({ time: e.target.value })} /></Field><Field label="How long"><Select value={o.minutes} onChange={(e) => u({ minutes: +e.target.value })}>{[...new Set([...long4, o.minutes])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{lasts(n)}</option>)}</Select></Field></div>
    {fresh && past && <p className="err">That time has already passed.</p>}
    <Field group label={fresh ? 'Who must come' : 'Who’s in it'} hint={fresh ? 'You’re in it already.' : null}><PeoplePick value={o.people} skip={fresh ? S.me.id : null} label="Invite someone" onChange={(people) => u({ people })} />{more.length > 1 && <button type="button" className="link all-in" onClick={() => u({ people: [...o.people, ...more] })}>Invite everyone {sp ? 'in' : 'on'} {(sp || ev).name}</button>}</Field>
    <Field group label="Anyone else" hint={o.open ? 'Heads and people with core access can see this meeting and join it. They don’t have to.' : null}><Switch on={!!o.open} onChange={(open) => u({ open })}>Open to the core team</Switch></Field>
    <Field group label="Guests" note="Optional" hint={fresh && o.guests.length > 0 ? 'You’ll get a message to send them once the meeting is added.' : null}><Guests list={o.guests} m={fresh ? null : { ...m, ...meetData(o), at: meetData(o).at || m.at }} onChange={(guests) => u({ guests })} onDraft={(draft) => u({ draft })} /></Field>
    <Field group label="Agenda"><Rich label="Agenda" rows={3} value={o.agenda} onChange={(agenda) => u({ agenda })} placeholder="What you want to get through" /></Field></div>
    <div className="td-side box form">{fresh && <Field label="For"><Select value={o.with} onChange={(e) => u({ with: e.target.value })}><option value="">Just the people invited</option><optgroup label="Events">{events.map((e) => <option key={e.id} value={'e' + e.id} data-icon={e.size}>{e.name}</option>)}</optgroup><optgroup label="Spaces">{S.spaceList.map((s) => <option key={s.id} value={'s' + s.id} data-icon={s.icon}>{s.name}</option>)}</optgroup></Select></Field>}
      {fresh && S.google === 'on' && !o.link ? <Switch on={o.meet} onChange={(meet) => u({ meet })}>Make a Google Meet link</Switch> : <Field label="Call link" hint={!o.link && <><a className="link" href="https://meet.new" target="_blank" rel="noreferrer">Open a new Google Meet</a>, then paste its link here.</>}><input value={o.link} inputMode="url" onChange={(e) => u({ link: e.target.value })} placeholder="Google Meet link" /></Field>}
      <Field label="Place"><input value={o.place} maxLength={160} onChange={(e) => u({ place: e.target.value })} placeholder="If you’re meeting in person" /></Field>
      <Field label="Repeats"><Select value={o.every} onChange={(e) => u({ every: e.target.value })}>{EVERY.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</Select></Field></div></>;
}
export function MeetingForm({ id, onClose, keep }) {
  const { S, act, go, open } = useStore(), first = useRef(S.meeting[id]), m = S.meeting[id] || first.current, d = m && new Date(m.at), was = useRef({ agenda: m?.agenda });
  const [o, setO] = useState(() => ({ title: m.title, day: dayOf(m.at), time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, minutes: m.minutes, people: m.people, guests: m.guests || [], open: !!m.open, place: m.place, link: m.link, agenda: m.agenda, every: m.every, ...keep })), u = (x) => setO((p) => ({ ...p, ...x }));
  const save = (e) => { e.preventDefault(); const n = meetData(o), data = Object.fromEntries(Object.entries(n).filter(([k, v]) => (k === 'at' ? +new Date(v) !== +d : JSON.stringify(v) !== JSON.stringify(m[k])))); onClose(); if (Object.keys(data).length) act({ op: 'set', kind: 'meeting', id, data, was: was.current }, { ok: data.at ? (o.guests.length ? 'Saved. The team has been told. Send your guests the new time.' : 'Saved. Everyone has been told the new time.') : 'Saved' }).then((r) => { if (!r) open({ meeting: id, keep: o }); }); };
  return <Dialog wide title="Edit meeting" onClose={onClose} foot={<><Btn kind="quiet" icon="trash" onClick={() => { act({ op: 'remove', kind: 'meeting', id }, { ok: over(m) ? 'Meeting deleted' : m.guests?.length ? 'Meeting cancelled. The team has been told. Let your guests know.' : 'Meeting cancelled. Everyone has been told.', undo: { op: 'remove', kind: 'meeting', id, undo: true } }); go('/meetings'); }}>{over(m) ? 'Delete' : 'Cancel meeting'}</Btn><button form="meet" className="btn red big">Save</button></>}><form id="meet" className="td" onSubmit={save}><MeetFields o={o} u={u} m={m} /></form></Dialog>;
}

const stamp = (t) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
const calendar = (m) => 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: m.title, dates: `${stamp(m.at)}/${stamp(ends(m))}`, details: [m.link, asText(m.agenda)].filter(Boolean).join('\n\n').slice(0, 1200), location: m.place || m.link, ...(m.every ? { recur: `RRULE:FREQ=${m.every === 'month' ? 'MONTHLY' : 'WEEKLY'}${m.every === 'two' ? ';INTERVAL=2' : ''}` } : {}) });
// The minutes as a message, ready to paste in WhatsApp.
export function minutesText(S, m, tasks) {
  const name = (i) => S.person[i]?.first || (m.guests || []).filter((g) => g.id === i).map((g) => `${g.name} (guest)`)[0];
  return [`*Minutes: ${m.title}*\n${long(dayOf(m.at))}, ${hour(m.at)}`, m.came.length ? `*Who came*\n${m.came.map(name).filter(Boolean).join(', ')}` : '', m.decisions ? `*What we decided*\n${asText(m.decisions)}` : '', tasks.length ? `*Who does what*\n${sortTasks(S, tasks).map((t) => `${t.done_at ? '✓' : '•'} ${t.text}: ${t.who ? '@' + name(t.who) : 'nobody yet, who’s in?'}${t.due && !t.done_at ? ` (by ${dayMon(t.due)})` : ''}`).join('\n')}` : ''].filter(Boolean).join('\n\n');
}
function Minutes({ m }) {
  const { S, act, open, say, older } = useStore(), tasks = S.tasks.filter((t) => t.meeting_id === m.id), long60 = Date.now() - new Date(m.at) > 60 * 864e5, began = Date.now() > new Date(m.at) - 15 * 6e4, some = m.decisions || m.notes || tasks.length, others = m.people.filter((i) => i !== S.me.id).length, id = m.id;
  useEffect(() => { if (long60) older({ meeting: id }); }, [id, long60]);
  const copy = async () => { try { await navigator.clipboard.writeText(minutesText(S, m, tasks)); say('Copied. Paste it in WhatsApp.'); } catch { say('Your browser blocked copying.'); } };
  return <Sec title="Minutes" className="mins" act={some ? <Btn kind="quiet" icon="copy" onClick={copy}>Copy</Btn> : null}>
    <h3>Who came</h3><div className="chips">{[...new Set([...m.people, ...(m.guests || []).map((g) => g.id), ...m.came])].filter((i) => S.person[i] || m.guests?.some((g) => g.id === i)).map((i) => { const on = m.came.includes(i); return <button key={i} type="button" className={`chip ${on ? 'on' : ''}`} aria-pressed={on} disabled={!began && !on} onClick={() => act({ op: 'set', kind: 'meeting', id, data: { came: on ? m.came.filter((x) => x !== i) : [...m.came, i] } })}>{on && <Icon n="check" s={14} />}{S.person[i]?.first || m.guests.find((g) => g.id === i).name}</button>; })}</div>{!began && <p className="quiet">Tick people off once it starts.</p>}
    <h3>What we decided</h3><RichAuto kind="meeting" id={id} field="decisions" rows={3} label="What we decided" placeholder="One line for each decision" />
    <div className="mins-t"><h3>Who does what</h3><Btn kind="quiet" icon="plus" onClick={() => open({ add: { kind: 'task', meeting_id: id, event_id: m.event_id, space_id: m.space_id } })}>Add task</Btn></div>{tasks.length ? <Tasks list={tasks} from={!m.event_id && !m.space_id && !m.hidden} /> : <p className="quiet">Tasks from this meeting also show up on everyone’s own list.</p>}
    {(m.people.includes(S.me.id) || S.runs(m)) && others > 0 && <div className="end mins-f"><p>{m.sent_at ? `Sent ${ago(m.sent_at)}` : ''}</p><Btn kind={m.sent_at ? 'line' : 'dark'} icon="send" disabled={!some} onClick={() => act({ op: 'minutes', id }, { ok: 'Everyone has been told' })}>{m.sent_at ? 'Send again' : 'Send to everyone'}</Btn></div>}</Sec>;
}
export function MeetingPage({ id }) {
  const { S, open, act } = useStore(), m = S.meeting[id], now = useNow();
  if (!m) return <><Head title="Not here" back={['/meetings', 'Meetings']} /><Empty>This meeting was cancelled, or you’re not in it.</Empty></>;
  const edit = S.runs(m), d = dayOf(m.at), n = daysTo(d), past = over(m), live = !past && now > new Date(m.at), e = S.event[m.event_id], sp = S.spaces[m.space_id], home = e ? `/events/${e.id}` : sp?.open ? S.spaceTo(sp) : null, H = home ? A : 'p', mins = Math.ceil((new Date(m.at) - now) / 6e4);
  const state = (i) => { const w = m.why[i], a = m.answers[i]; return m.came.includes(i) ? 'Came' : w ? `${past ? 'Missed it' : 'Not coming'}: ${w}` : a === 'no' ? (past ? 'Missed it' : 'Not coming') : !past ? (a ? 'Coming' : 'Hasn’t answered yet') : !m.came.length ? (a ? 'Said they’d come' : 'No answer') : edit ? 'Missed it. No reason yet.' : 'Missed it'; }, order = { yes: 0, undefined: 1, no: 2 };
  return <><A to="/meetings" className="backlink"><Icon n="back" s={16} />Meetings</A>
    <section className="hero big"><div className="hero-a"><div className="hero-t"><H {...(home ? { to: home } : {})} className="sized"><Icon n={e?.size || sp?.icon || (m.hidden ? 'meet' : m.open ? 'reel' : 'lock')} s={20} />{e?.name || sp?.name || (m.hidden ? 'You’re invited' : m.open ? 'Open to the core team' : 'Just the people invited')}</H><p>{long(d)} · {span(m)}</p><h1>{m.title}</h1><p className="led">{S.person[m.created_by] && <>Called by <b>{S.person[m.created_by].name}</b></>}{again(m) && ` · ${again(m)}`}{m.place && ` · ${m.place}`}{m.open && (e || sp || m.hidden) && ' · Open to the core team'}</p></div>
      {!past && <div className="count"><b>{live ? 'Now' : n > 0 ? n : mins < 100 ? mins : Math.round(mins / 60)}</b><span>{live ? 'It’s on' : n > 0 ? `day${n > 1 ? 's' : ''} to go` : mins < 100 ? `min to go` : 'hours to go'}</span></div>}</div></section>
    <div className="tools">{!past && <Join m={m} />}{!past && mineIn(S, m) && m.answers[S.me.id] !== 'no' && <Answer m={m} />}<JoinIn m={m} />{!past && <a className="btn line" href={calendar(m)} target="_blank" rel="noreferrer"><Icon n="events" s={17} /><span>Add to Google Calendar</span></a>}{edit && <Btn kind="line" icon="edit" onClick={() => open({ meeting: id })}>Edit</Btn>}</div>
    <Why key={past} m={m} past={past} />
    {!past && !m.link && !m.place && edit && <div className="banner linkup"><div><b>No call link yet</b><p>{S.google === 'on' ? 'Make one here, or paste your own.' : 'Open a new Google Meet, copy its link and paste it here.'}</p></div><span>{S.google === 'on' ? <Btn kind="dark" icon="meet" onClick={() => act({ op: 'meet', id }, { ok: 'The Meet link is ready' })}>Make a Meet link</Btn> : <a className="btn dark" href="https://meet.new" target="_blank" rel="noreferrer"><Icon n="meet" s={17} /><span>Open Google Meet</span></a>}<Auto kind="meeting" id={id} field="link" line label="Call link" placeholder="Paste the link" /></span></div>}
    <div className="two wide-l"><div>
      {(edit || m.agenda) && <Sec title="Agenda">{edit ? <RichAuto kind="meeting" id={id} field="agenda" rows={2} label="Agenda" placeholder="What you want to get through" /> : <Md text={m.agenda} />}</Sec>}
      <Sec title="Notes"><RichAuto kind="meeting" id={id} field="notes" rows={5} label="Notes" placeholder="Write as you talk. Everyone in the meeting sees the same notes." /></Sec>
      <Minutes m={m} /></div>
      <div><Sec title="People" count={m.people.length}><ul className="crew">{[...m.people].filter((i) => S.person[i]).sort((a, b) => order[m.answers[a]] - order[m.answers[b]]).map((i) => <li key={i}><button type="button" onClick={() => open({ person: i })}><Face id={i} s={36} /><span><b>{S.person[i].name}</b><small>{state(i)}</small></span></button></li>)}</ul></Sec>
        {(edit || m.guests?.length > 0) && <Sec title="Guests" count={m.guests?.length || 0}><Guests list={m.guests || []} m={m} may={edit} onChange={(guests, off) => act({ op: 'set', kind: 'meeting', id, data: { guests } }, off ? { ok: `${off.name} is off the list`, undo: { op: 'set', kind: 'meeting', id, data: { guests: m.guests } } } : { ok: 'Saved' })} /></Sec>}
        <Sec title="Comments"><Comments kind="meeting" id={id} on={{ meeting: m }} /></Sec>
        <p className="seen one"><Icon n="eye" s={16} /><span>{e ? `The people invited and everyone who can open ${e.name} can see this.` : sp ? `The people invited and everyone who can open ${sp.name} can see this.` : m.hidden ? 'The people invited and the team it belongs to can see this.' : m.open ? 'The people invited and the core team can see this.' : 'Only the people invited and the founders can see this.'}</span></p></div></div></>;
}
