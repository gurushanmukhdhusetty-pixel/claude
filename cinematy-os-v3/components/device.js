'use client';
// Which phone or computer this is, and which browser, so everyone sees only the steps that fit theirs. Nothing about it is saved or sent.
import { useEffect, useState } from 'react';
import { Icon } from './ui';

export const apple = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export function device() {
  const u = navigator.userAgent, ios = apple(), os = ios ? 'ios' : /Android/.test(u) ? 'android' : /Mac/.test(u) ? 'mac' : 'pc';
  const br = /Instagram|FBA[NV]|LinkedInApp|Snapchat|; wv\)/.test(u) || (ios && !installed() && !/Safari\//.test(u)) ? 'inapp' : /Edg(A|iOS)?\//.test(u) ? 'edge' : /SamsungBrowser/.test(u) ? 'samsung' : /Firefox|FxiOS/.test(u) ? 'firefox' : /OPR\/|OPT\//.test(u) ? 'opera' : /Chrome|CriOS/.test(u) ? 'chrome' : /Safari\//.test(u) ? 'safari' : 'other';
  const v = /OS (\d+)_(\d+)/.exec(u);
  return { os, br, name: os === 'ios' ? (/iPhone/.test(u) ? 'iPhone' : 'iPad') : os === 'android' ? 'phone' : 'computer', pad: ios && !/iPhone/.test(u), old: !!v && ios && (+v[1] < 16 || (+v[1] === 16 && +v[2] < 4)) };
}
// Android hands over its own install button. It is caught in layout.js, before this loads.
export function useInstall() {
  const [e, set] = useState(null);
  useEffect(() => { const f = () => set(window.__inst || null); f(); addEventListener('cos-inst', f); return () => removeEventListener('cos-inst', f); }, []);
  return e && (async () => { window.__inst = null; e.prompt(); const r = await e.userChoice.catch(() => null); set(null); return r?.outcome === 'accepted'; });
}
export const inChrome = () => `intent://${location.host}/#Intent;scheme=https;package=com.android.chrome;end`;
const Share = () => <b className="nb">Share <Icon n="share" s={18} /></b>;
const List = ({ children }) => <ol>{children}</ol>;

// An iPhone or iPad only allows notifications for an app on the Home Screen.
export function AppleSteps() {
  const { br, old, name, pad } = device();
  if (old) return <List><li>Your {name} needs a newer iOS first. Open <b>Settings</b>, <b>General</b>, <b>Software Update</b></li><li>Then open this page again</li></List>;
  if (br === 'inapp') return <List><li>Tap <b>•••</b> or the compass at the edge of the screen</li><li>Choose <b>Open in Safari</b> or <b>Open in browser</b></li><li>Follow the steps you see there</li></List>;
  return <List>{br === 'safari' ? <li>Tap <Share /> at the {pad ? 'top' : 'bottom'} of Safari. Can’t see it? Tap <b>•••</b> first</li> : br === 'chrome' ? <li>Tap <Share /> beside the web address</li> : <li>Open the browser’s menu and tap <Share /></li>}
    <li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b></li><li>Open Cinematy OS from the new icon and sign in</li><li>Tap <b>Turn on</b> when it asks</li></List>;
}
// Used only when Android didn't offer its own button.
export function AndroidSteps() {
  const { br } = device();
  return <List>{br === 'samsung' ? <><li>Tap <b>≡</b> at the bottom right</li><li>Tap <b>Add page to</b>, then <b>Home screen</b></li></> : br === 'edge' ? <><li>Tap the menu at the bottom</li><li>Tap <b>Add to phone</b>, then <b>Install</b></li></> : <><li>Tap <b>⋮</b> beside the web address</li><li>Tap <b>Add to Home screen</b> or <b>Install app</b></li></>}<li>Open Cinematy OS from the new icon</li></List>;
}
export function UnblockSteps() {
  const { os, br } = device(), app = installed();
  if (os === 'ios') return <List><li>Open <b>Settings</b> on your {device().name}</li><li>Tap <b>Notifications</b>, then <b>Cinematy OS</b></li><li>Switch on <b>Allow Notifications</b>, then come back here</li></List>;
  if (os === 'android') return app ? <List><li>Hold the Cinematy OS icon on your Home screen and tap <b>App info</b></li><li>Tap <b>Notifications</b> and switch them on</li><li>Come back here</li></List> : <List><li>Tap the icon to the left of the web address</li><li>Tap <b>Permissions</b>, then <b>Notifications</b></li><li>Choose <b>Allow</b>, then open this page again</li></List>;
  if (br === 'safari') return <List><li>In the menu bar, open <b>Safari</b>, then <b>Settings</b></li><li>Click <b>Websites</b>, then <b>Notifications</b></li><li>Set {location.hostname} to <b>Allow</b>, then open this page again</li></List>;
  if (br === 'firefox') return <List><li>Click the icon to the left of the web address</li><li>Remove <b>Blocked</b> next to <b>Send notifications</b></li><li>Open this page again</li></List>;
  return <List><li>Click the icon to the left of the web address</li><li>Switch <b>Notifications</b> on, or set it to <b>Allow</b></li><li>Open this page again</li></List>;
}
