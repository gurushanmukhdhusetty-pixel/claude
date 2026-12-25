'use client';
// A message to the whole team, now or at a set time. Only founders have it, and the server checks that again.
import { useEffect, useState } from 'react';
import { useStore, useKept, hour, dayOf, by, ago, plural } from './lib';
import { Btn, Dialog, Face, Field } from './ui';
import { at, local } from './Remind';
import { uid } from './guess';

const day = (d) => { const x = by(dayOf(d)); return `${['Today', 'Tomorrow'].includes(x) ? x.toLowerCase() : 'on ' + x}, ${hour(d)}`; }, NONE = { title: '', text: '', at: null };
export function Everyone({ onClose }) {
  const { S, act } = useStore(), [o, setO] = useKept('everyone', NONE), [d, setD] = useState(null), [busy, setBusy] = useState(false), u = (x) => setO({ ...o, ...x }), now = Date.now();
  const ask = async (b, m) => { const r = await act(b, m); if (r?.notices) setD(r); return r; };
  useEffect(() => { ask({ op: 'notices' }); }, []);
  const picks = [['Now', null], ['This evening', at(0, 18)], ['Tomorrow morning', at(1, 9)]].filter(([, x]) => !x || x - now > 5 * 6e4), t = o.at && +new Date(o.at), own = t && !picks.some(([, x]) => x && +x === t);
  const send = async (e) => {
    e.preventDefault(); if (busy) return; setBusy(true);
    const r = await ask({ op: 'notice', id: uid(), title: o.title, text: o.text, at: t ? new Date(t).toISOString() : null }, { ok: t ? `Everyone will get it ${day(t)}` : 'Sent to everyone' });
    setBusy(false); if (r) setO(NONE);
  };
  const wait = d?.notices.filter((n) => !n.sent_at) || [], sent = d?.notices.filter((n) => n.sent_at) || [];
  const line = (n) => <><Face id={n.by} s={30} /><span><b>{n.title}</b>{n.text && <small>{n.text}</small>}<small>{n.sent_at ? `${ago(n.sent_at)} · seen by ${n.seen} of ${n.people}` : +new Date(n.at) > now ? `Goes out ${day(n.at)}` : 'Going out now'}</small></span></>;
  return <Dialog title="Message everyone" onClose={onClose}>
    <form className="box form" onSubmit={send}>
      <Field label="Title"><input required maxLength={80} value={o.title} onChange={(e) => u({ title: e.target.value })} placeholder="Example: Team call at 7 pm" /></Field>
      <Field label="Message" note="optional"><textarea rows={3} maxLength={500} value={o.text} onChange={(e) => u({ text: e.target.value })} placeholder="Anything they need to know" /></Field>
      <Field group label="When"><div className="chips">{picks.map(([k, x]) => <button key={k} type="button" className={`chip ${(x ? +x === t : !t) ? 'on' : ''}`} aria-pressed={x ? +x === t : !t} onClick={() => u({ at: x && +x })}>{k}</button>)}
        <input type="datetime-local" className={`chip ${own ? 'on' : ''}`} aria-label="Pick a day and a time" min={local(now)} value={own ? local(t) : ''} onChange={(e) => u({ at: e.target.value ? +new Date(e.target.value) : null })} /></div></Field>
      {d && <p className="how">{plural(d.team, 'person', 'people')} will see it under their bell. {d.phones} of them have phone notifications on.</p>}
      <div className="end"><button className="btn dark" disabled={busy || !d || !o.title.trim()}>{busy ? 'Sending' : t ? `Schedule for ${day(t).replace(/^on /, '')}` : `Send to ${d ? plural(d.team, 'person', 'people') : 'everyone'}`}</button></div>
    </form>
    {wait.length > 0 && <section className="box form"><h3>Scheduled</h3><ul className="sent">{wait.map((n) => <li key={n.id}>{line(n)}{+new Date(n.at) > now && <Btn kind="quiet" onClick={() => ask({ op: 'noticeOff', id: n.id }, { ok: 'Cancelled. Nobody will get it.' })}>Cancel</Btn>}</li>)}</ul></section>}
    {sent.length > 0 && <section className="box form"><h3>Sent</h3><ul className="sent">{sent.map((n) => <li key={n.id}>{line(n)}</li>)}</ul></section>}
  </Dialog>;
}
// What opens when someone taps the notification.
export function NoticeDialog({ id, onClose }) {
  const { S } = useStore(), a = S.alerts.find((x) => x.link === `/?notice=${id}`), p = a && S.person[a.by];
  return <Dialog title={a?.title || 'Message'} onClose={onClose}>{a ? <div className="box form"><p className="notice">{a.text || a.title}</p><div className="who-big">{p && <Face id={a.by} s={40} />}<div><b>{p?.name || 'A founder'}</b><small>{ago(a.at)}</small></div></div></div> : <div className="empty"><p>This message isn’t here any more.</p></div>}</Dialog>;
}
