'use client';
// Notifications: switching them on for this device, and the list of what has happened.
import { useCallback, useEffect, useState } from 'react';
import { useStore, ago } from './lib';
import { flow } from './motion';
import { Btn, Dialog, Face, Icon, Switch } from './ui';
import { MUTES } from '@/lib/rules';
import { AndroidSteps, AppleSteps, UnblockSteps, apple, device, inChrome, installed, useInstall } from './device';

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const mySub = async () => (can() ? (await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription()) || null : null);

// st: on, off, blocked (switched off in the browser), install (an iPhone needs the icon first), none.
export function useDevice() {
  const { S, act, say } = useStore(), [st, setSt] = useState(null), mine = S.push.mine;
  const look = useCallback(async () => { const s = !can() ? (apple() && !installed() ? 'install' : 'none') : Notification.permission === 'denied' ? 'blocked' : null; if (s) return setSt(s); const sub = await mySub().catch(() => null); setSt(sub && mine.includes(sub.endpoint.slice(-24)) ? 'on' : 'off'); }, [mine]);
  useEffect(() => { look(); }, [look]);
  const on = async (quiet) => {
    try {
      // Asked straight from the tap. iPhones ignore the question otherwise.
      if ((await Notification.requestPermission()) !== 'granted') { look(); return quiet === true && Notification.permission === 'denied' ? null : say(Notification.permission === 'denied' ? 'Notifications are blocked for this site in your browser’s settings.' : 'Not switched on.'); }
      await navigator.serviceWorker.register('/sw.js', { scope: '/' }); const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: S.push.key }));
      if (await act({ op: 'push', sub: sub.toJSON(), fresh: true }, { ok: 'Notifications are on' })) { put('cos-push', 'on'); setSt('on'); return true; }
    } catch (e) { console.error(e); say('This browser wouldn’t switch them on. Try Chrome, or Safari on an iPhone.'); }
  };
  const off = async () => { const sub = await mySub().catch(() => null); put('cos-push', 'off'); setSt('off'); if (sub) { await act({ op: 'pushOff', endpoint: sub.endpoint }, { ok: 'Notifications are off on this device' }); sub.unsubscribe().catch(() => {}); } };
  return { st, on, off };
}
// Browsers sometimes change a device's address, and the next person to sign in here needs their own. Both are put right quietly.
export function useKeep(S, act) {
  useEffect(() => { if (!S || get('cos-push') !== 'on' || !can() || Notification.permission !== 'granted') return; mySub().then((sub) => { if (sub && !S.push.mine.includes(sub.endpoint.slice(-24))) act({ op: 'push', sub: sub.toJSON() }); }).catch(() => {}); }, [S?.me.id]);
}
// Asked as soon as the app opens, on every device that hasn't switched them on, in words that fit that device. "Not now" waits three days.
// Someone who switched them off themselves, in their settings, isn't asked again. On Android the app itself is offered next.
const WAIT = 3 * 864e5, rested = (k) => !(Date.now() - (+get(k) || 0) < WAIT);
export function AskToNotify() {
  const { say } = useStore(), { st, on } = useDevice(), install = useInstall(), [ready, setReady] = useState(null), [busy, setBusy] = useState(false), [next, setNext] = useState(false), [gone, setGone] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady({ ...device(), ask: get('cos-push') !== 'off' && rested('cos-asked'), app: !installed() && rested('cos-inst') }), 1200); return () => clearTimeout(t); }, []);
  if (!ready || gone || !st) return null;
  const { os, br, ask, app, name } = ready, android = os === 'android';
  const later = (k) => () => { put(k, String(Date.now())); k === 'cos-asked' ? setReady({ ...ready, ask: false, app: false }) : setGone(true); }, wait = later('cos-asked'), skip = later('cos-inst');
  const why = <p>You’re missing tasks, meetings and messages from the founders. It takes 30 seconds.</p>, box = (title, body, foot, close = wait) => <Dialog title={title} onClose={close} foot={foot}><div className="box form ask">{body}</div></Dialog>;
  if (ask && android && br === 'inapp') return box('Open this in Chrome', <><p>Notifications and the app need a real browser. You’re inside another app right now.</p></>, <><Btn kind="quiet" onClick={wait}>Not now</Btn><a className="btn red big" href={inChrome()}><span>Open in Chrome</span></a></>);
  if (ask && st === 'install') return box(br === 'inapp' ? 'Open this in Safari' : `Put Cinematy OS on your ${name}`, <>{why}<AppleSteps /></>, <Btn kind="dark big" onClick={wait}>Got it</Btn>);
  if (ask && st === 'blocked') return box('Notifications are blocked', <>{why}<UnblockSteps /></>, <Btn kind="dark big" onClick={wait}>Got it</Btn>);
  if (ask && st === 'off') { const go = async () => { setBusy(true); const ok = await on(true); setBusy(false); if (ok === true) setNext(true); }; return box('Turn on notifications', <p>Tasks, meetings and messages from the founders, right on this {name}. Tap <b>Turn on</b>, then <b>Allow</b>.</p>, <><Btn kind="quiet" onClick={wait}>Not now</Btn><Btn kind="red big" icon="bell" disabled={busy} onClick={go}>Turn on</Btn></>); }
  if (android && br !== 'inapp' && app && st === 'on' && (install || next)) {
    const put1 = async () => { if (await install()) { put('cos-inst', String(Date.now())); say('Installing. Look for the Cinematy OS icon.'); setGone(true); } else skip(); };
    return box('Install the app', <><p>Cinematy OS on your Home screen, one tap away. It’s small and there’s no app store.</p>{!install && <AndroidSteps />}</>, install ? <><Btn kind="quiet" onClick={skip}>Not now</Btn><Btn kind="red big" icon="down" onClick={put1}>Install</Btn></> : <Btn kind="dark big" onClick={skip}>Got it</Btn>, skip);
  }
  return null;
}
export function NotifySettings() {
  const { S, act } = useStore(), { st, on, off } = useDevice(), install = useInstall();
  return <section className="box form"><h3>Notifications</h3>
    {st === 'install' ? <div className="ask"><AppleSteps /></div> : st === 'none' ? <p className="how">This browser can’t show notifications. Try Chrome or Safari.</p> : st === 'blocked' ? <div className="ask"><p>They’re blocked for this site.</p><UnblockSteps /></div> : <Switch on={st === 'on'} onChange={(x) => (x ? on() : off())}>On this device</Switch>}
    {install && <Btn kind="line" icon="down" onClick={install}>Install the app</Btn>}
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
