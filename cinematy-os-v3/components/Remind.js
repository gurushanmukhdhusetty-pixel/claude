'use client';
// "Remind me" on a task. Only the person who sets it gets it.
import { useState } from 'react';
import { useStore, hour, dayOf, by, iso } from './lib';
import { Btn, Field, Icon } from './ui';
import { useDevice } from './notify';

export const at = (days, h) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h, 0, 0, 0); return d; };
export const local = (d) => { const x = new Date(d); return `${iso(x)}T${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; };
export function Remind({ t }) {
  const { S, act } = useStore(), { st, on } = useDevice(), r = S.reminders.find((x) => x.task_id === t.id), now = Date.now(), [v, setV] = useState('');
  if (t.done_at) return null;
  const put = (d) => { act({ op: 'remind', id: t.id, at: d && new Date(d).toISOString() }, { ok: d ? `You’ll be reminded ${by(dayOf(d)).toLowerCase() === 'today' ? 'today' : by(dayOf(d)) === 'Tomorrow' ? 'tomorrow' : 'on ' + by(dayOf(d))}, ${hour(d)}` : 'Reminder removed' }); };
  const picks = [['In an hour', new Date(now + 36e5)], ['This evening', at(0, 18)], ['Tomorrow morning', at(1, 9)]].filter(([, d]) => d - now > 5 * 6e4);
  return <Field group label="Remind me" hint={r && st === 'off' ? <>To get it on this device, <button type="button" className="link" onClick={() => on()}>turn on notifications</button>.</> : null}><div className="chips">
    {r ? <button type="button" className="chip on" onClick={() => put(null)} aria-label="Remove the reminder">{by(dayOf(r.at))}, {hour(r.at)}<Icon n="x" s={13} /></button> : <>{picks.map(([k, d]) => <button key={k} type="button" className="chip" onClick={() => put(d)}>{k}</button>)}
      <input type="datetime-local" className="chip" aria-label="Pick a day and a time" min={local(now)} value={v} onChange={(e) => setV(e.target.value)} />{v && +new Date(v) > now && <Btn kind="dark" onClick={() => { put(v); setV(''); }}>Set</Btn>}</>}</div></Field>;
}
