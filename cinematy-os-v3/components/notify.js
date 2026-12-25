'use client';
// Notifications: switching them on for this device, and the list of what has happened.
import { useCallback, useEffect, useState } from 'react';
import { useStore, ago } from './lib';
import { flow } from './motion';
import { Btn, Dialog, Face, Icon, Switch } from './ui';
import { MUTES } from '@/lib/rules';

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const apple = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const mySub = async () => (can() ? (await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription()) || null : null);

// st: on, off, blocked (switched off in the browser), install (an iPhone needs the icon first), none.
export function useDevice() {
  const { S, act, say } = useStore(), [st, setSt] = useState(null), mine = S.push.mine;
  const look = useCallback(async () => { const s = !can() ? (apple() && !installed() ? 'install' : 'none') : Notification.permission === 'denied' ? 'blocked' : null; if (s) return setSt(s); const sub = await mySub().catch(() => null); setSt(sub && mine.includes(sub.endpoint.slice(-24)) ? 'on' : 'off'); }, [mine]);
  useEffect(() => { look(); }, [look]);
  const on = async () => {
    try {
      // Asked straight from the tap. iPhones ignore the question otherwise.
      if ((await Notification.requestPermission()) !== 'granted') { look(); return say(Notification.permission === 'denied' ? 'Notifications are blocked for this site in your browser’s settings.' : 'Not switched on.'); }
      await navigator.serviceWorker.register('/sw.js', { scope: '/' }); const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: S.push.key }));
      if (await act({ op: 'push', sub: sub.toJSON(), fresh: true }, { ok: 'Notifications are on' })) { put('cos-push', 'on'); setSt('on'); }
    } catch (e) { console.error(e); say('This browser wouldn’t switch them on. Try Chrome, or Safari on an iPhone.'); }
  };
  const off = async () => { const sub = await mySub().catch(() => null); put('cos-push', 'off'); setSt('off'); if (sub) { await act({ op: 'pushOff', endpoint: sub.endpoint }, { ok: 'Notifications are off on this device' }); sub.unsubscribe().catch(() => {}); } };
  return { st, on, off };
}
// Browsers sometimes change a device's address, and the next person to sign in here needs their own. Both are put right quietly.
export function useKeep(S, act) {
  useEffect(() => { if (!S || get('cos-push') !== 'on' || !can() || Notification.permission !== 'granted') return; mySub().then((sub) => { if (sub && !S.push.mine.includes(sub.endpoint.slice(-24))) act({ op: 'push', sub: sub.toJSON() }); }).catch(() => {}); }, [S?.me.id]);
}
const HOW = <>On an iPhone, open this in Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>. Open Cinematy OS from the new icon and switch them on there.</>;

// Asked once on Today. "Not now" is remembered on this device.
export function AskToNotify() {
  const { st, on } = useDevice(), [no, setNo] = useState(() => !!get('cos-ask'));
  if (no || !['off', 'install'].includes(st)) return null;
  const later = () => { put('cos-ask', '1'); flow(() => setNo(true)); };
  return <div className="banner notify"><div><b>Know when something needs you</b><p>{st === 'install' ? HOW : 'Tasks, tags and meetings, right on this device.'}</p></div><span><Btn kind="quiet" onClick={later}>{st === 'install' ? 'Got it' : 'Not now'}</Btn>{st === 'off' && <Btn kind="dark" icon="bell" onClick={() => on()}>Turn on</Btn>}</span></div>;
}
export function NotifySettings() {
  const { S, act } = useStore(), { st, on, off } = useDevice();
  return <section className="box form"><h3>Notifications</h3>
    {st === 'install' ? <p className="how">{HOW}</p> : st === 'none' ? <p className="how">This browser can’t show notifications. Try Chrome or Safari.</p> : st === 'blocked' ? <p className="how">They’re blocked for this site. Open your browser’s settings for this page, allow notifications, then come back here.</p> : <Switch on={st === 'on'} onChange={(x) => (x ? on() : off())}>On this device</Switch>}
    <div className="field"><span>Tell me about</span><div className="switches">{MUTES.map(([k, name]) => <Switch key={k} on={!S.mute.includes(k)} onChange={(x) => act({ op: 'mute', kind: k, off: !x })}>{name}</Switch>)}</div><small>Messages from the founders always come. Everything is still listed under the bell.</small></div></section>;
}

export function Row({ a, onOpen }) {
  const { S } = useStore();
  return <li className={a.read_at ? '' : 'new'}><button type="button" onClick={() => onOpen(a.link)}>{S.person[a.by] ? <Face id={a.by} s={30} /> : <span className="face bell"><Icon n={a.kind === 'meet' ? 'meet' : 'bell'} s={16} /></span>}<span><b>{a.title}</b>{a.text && <small>{a.text}</small>}</span><time>{ago(a.at)}</time></button></li>;
}
export function Alerts({ onClose }) {
  const { S, act, visit, open } = useStore(), n = S.alerts.filter((a) => !a.read_at).length;
  return <Dialog title="Notifications" onClose={onClose} foot={<><Btn kind="quiet" onClick={() => open({ me: true })}>Settings</Btn>{S.me.is_founder && <Btn kind="line" icon="horn" onClick={() => open({ everyone: true })}>Message everyone</Btn>}{n > 0 && <Btn kind="line" icon="check" onClick={() => act({ op: 'read' })}>Mark all as read</Btn>}</>}>
    {S.alerts.length ? <ul className="box fresh all">{S.alerts.map((a) => <Row key={a.id} a={a} onOpen={visit} />)}</ul> : <div className="empty"><p>Nothing yet. Tasks, tags and meetings will show up here.</p></div>}</Dialog>;
}
