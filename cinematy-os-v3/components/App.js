'use client';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Store, kept, shape, useStore } from './lib';
import { Flow, smooth } from './motion';
import { A, Btn, Face, Field, Icon, Logo, Mark, Splash } from './ui';
import { Add, More, EventForm, MeDialog, NoteDialog, PersonDialog, Search, StageDialog, TaskDialog } from './dialogs';
import { guess, prep } from './guess';
import Today, { news } from './Today';
import { EventPage, Events } from './Events';
import { ContentSpace, PostPage } from './Content';
import { SpacePage, Spaces } from './Spaces';
import People from './People';
import { FilePage, NewFile, Versions } from './Files';
import { warm } from './Rich';
import { Meetings, MeetingPage, MeetingForm } from './Meetings';
import { Alerts, AskToNotify, mySub, useKeep } from './notify';
import { Everyone, NoticeDialog } from './Everyone';
import { merge } from '@/lib/sync';

const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: JSON.stringify(body).length < 60000 });

// Answers come squeezed when this phone can open them.
const zip = typeof DecompressionStream === 'function';
const unpack = (r) => (r.headers.get('content-type') === 'application/gzip' ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))) : r).json();

// An app left open for days would stay on an old version. When a newer one is live it reloads, once, and never while someone is in the middle of something.
function renew(build) {
  if (!build || build === process.env.BUILD || document.visibilityState !== 'visible' || document.querySelector('dialog[open]') || location.pathname.startsWith('/files/') || document.activeElement?.matches('input, textarea, select, [contenteditable=true]')) return;
  try { if (sessionStorage.getItem('cos-build') === build) return; sessionStorage.setItem('cos-build', build); } catch { return; }
  location.reload();
}

// Short messages sit on top of everything. A pop-up blocks what's behind it, so while one is open the message moves inside it.
function Toast({ children }) {
  const [box, setBox] = useState(null), on = !!children;
  useEffect(() => { const e = Object.assign(document.createElement('div'), { className: 'toast-w' }); e.setAttribute('aria-live', 'polite'); document.body.append(e); setBox(e); return () => e.remove(); }, []);
  useLayoutEffect(() => {
    if (!box || !on) return;
    const put = () => { const up = [...document.querySelectorAll('dialog[open]:not(.bye)')].at(-1), to = up || document.body; if (box.parentNode === to) return; to.append(box); up ? box.setAttribute('popover', 'manual') : box.removeAttribute('popover'); try { if (up) box.showPopover(); } catch {} };
    put(); const w = new MutationObserver(put); w.observe(document.body, { childList: true, subtree: true }); return () => { w.disconnect(); };
  }, [box, on]);
  return box && createPortal(children, box);
}

export default function App() {
  const [show, setShow] = useState('on'), [ready, setReady] = useState(false), done = useCallback(() => setReady(true), []);
  // The opening plays in full once per tab. After that, a reload opens the moment the page is ready.
  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement, first = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setShow(null);
    let b; const a = setTimeout(() => { setShow('out'); b = setTimeout(() => { setShow(null); root.dataset.seen = ''; try { sessionStorage.setItem('cos-seen', '1'); } catch {} }, 800); }, 'seen' in root.dataset ? 0 : Math.max(0, first + 1250 - performance.now()));
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [ready]);
  return <><Main onReady={done} opened={!show} />{show && <Splash out={show === 'out'} />}</>;
}
function Main({ onReady, opened }) {
  const [raw, setRaw] = useState(null), [auth, setAuth] = useState('wait'), [path, setPath] = useState('/'), [toast, setToast] = useState(null), [dlg, putDlg] = useState(null), [bye, setBye] = useState(false), bt = useRef(), up = useRef(false), swap = useRef(false);
  // A pop-up slides away before it goes. Opening another one in the meantime wins.
  const setDlg = useCallback((d) => { if (!d && !up.current) return; swap.current = !!d && up.current; up.current = !!d; clearTimeout(bt.current); setBye(!d); if (d) putDlg(d); else bt.current = setTimeout(() => { putDlg(null); setBye(false); }, 180); }, []);
  const chain = useRef(Promise.resolve()), at = useRef(0), tt = useRef(), pend = useRef([]), [just, setJust] = useState(() => new Set()), jt = useRef();
  const linger = useCallback((id) => { setJust((s) => new Set(s).add(id)); clearTimeout(jt.current); jt.current = setTimeout(() => setJust(new Set()), 750); }, []);
  const say = useCallback((text, undo) => { clearTimeout(tt.current); setToast({ text, undo, id: Math.random() }); tt.current = setTimeout(() => { setToast((t) => t && { ...t, bye: true }); tt.current = setTimeout(() => setToast(null), 200); }, undo ? 8000 : 4000); }, []);
  // base: exactly what the server last said. The server is told what is in it, and sends only what is different.
  // past: long finished tasks and older comments, fetched because someone looked for them. talk: the chat, once it has been opened.
  const base = useRef(null), said = useRef(null), past = useRef(null), clear = () => { base.current = null; past.current = { tasks: new Map(), comments: new Map(), asked: new Map(), talk: new Map(), more: false }; }; if (!past.current) clear();
  // What the server says, plus any later changes it hasn't heard about yet.
  const show = () => {
    let s = base.current?.s; if (!s) return;
    const more = (k) => { const have = new Set(s[k].map((x) => x.id)); return [...past.current[k].values()].filter((x) => !have.has(x.id)); }, t = more('tasks'), c = [...more('comments'), ...past.current.talk.values()];
    if (t.length) { const old = { ...s.old }; for (const x of t) { const h = x.event_id || x.space_id; if (old[h]) old[h]--; } s = { ...s, old, tasks: [...t, ...s.tasks] }; }
    if (c.length) s = { ...s, comments: [...c, ...s.comments].sort((a, b) => (a.at < b.at ? -1 : 1)) };
    said.current = s;
    if (pend.current.some((p) => p.on)) { s = structuredClone(s); for (const p of pend.current) if (p.on) p.now(s); }
    setRaw(s);
  };
  const take = (d) => { const r = merge(base.current, d); if (!r) { base.current = null; return false; } at.current = Date.now(); base.current = r; show(); return true; };
  const older = useCallback((ask) => {
    const key = JSON.stringify(ask), was = past.current; if (was.asked.has(key)) return was.asked.get(key);
    const p = (async () => { try { const r = await post('/api/state', { older: ask, zip }); if (!r.ok) throw 0; const d = await unpack(r); if (past.current !== was) return null; for (const k of ['tasks', 'comments']) for (const x of d[k]) was[k].set(x.id, x); if (d.tasks.length || d.comments.length) show(); return d; } catch { was.asked.delete(key); return null; } })();
    was.asked.set(key, p); return p;
  }, []);
  // Fetches the chat: what is new, or what came before. If a message was deleted meanwhile the numbers differ, and the page is fetched again.
  const heard = async (r) => {
    const p = past.current, put = (d) => { for (const x of d.rows) p.talk.set(x.id, { ...x, on_kind: 'space', tags: [] }); }, d = await r.json(); put(d);
    const n = [...p.talk.values()].filter((x) => !p.first || x.at >= p.first).length; if (!p.first) p.more = d.more;
    if (p.first && d.n !== n) { const all = await post('/api/chat', {}); if (all.ok && past.current === p) { const x = await all.json(); p.talk.clear(); put(x); p.more = x.more; } }
    p.first = [...p.talk.values()].reduce((a, x) => (!a || x.at < a ? x.at : a), ''); show();
  };
  const ends = () => { const a = [...past.current.talk.values()].map((x) => x.at).sort(); return a.length ? { from: a[0], since: a.at(-1) } : {}; };
  const hear = useCallback((back) => (chain.current = chain.current.then(async () => {
    try { const p = past.current, e = ends(), r = await post('/api/chat', back ? { before: e.from } : e); if (!r.ok || past.current !== p) return; if (back) { const d = await r.json(); for (const x of d.rows) p.talk.set(x.id, { ...x, on_kind: 'space', tags: [] }); p.more = d.more; p.first = ends().from; show(); } else await heard(r); } catch { /* the next look tries again */ }
  })), []);
  // Asks what is new. If the answer doesn't fit what is here, it asks once more, for everything.
  const ask = async () => { const get = async () => { const r = await post('/api/state', { have: base.current?.have, zip }); if (r.status === 401) return null; if (!r.ok) throw 0; return unpack(r); }, d = await get(); if (!d || merge(base.current, d)) return d; base.current = null; return get(); };
  const load = useCallback(() => (chain.current = chain.current.then(async () => {
    try { const d = await ask(); if (!d) { clear(); return setAuth('out'); } const on = () => { take(d); setAuth('in'); }; document.querySelector('.gate.login') ? smooth('page', on) : on(); if (!pend.current.length) renew(base.current?.s.build); } catch { setAuth((a) => (a === 'in' ? a : 'down')); }
  })), []);
  // Every change shows at once and is saved behind it, one at a time and in order. Every reply brings the latest of everything.
  const act = useCallback((b, { ok, undo, now } = {}) => {
    const body = prep(b), p = { now: now === undefined ? guess(body) : now, on: false };
    const put = () => { p.on = true; setRaw((s) => { if (!s) return s; const c = structuredClone(s); p.now(c); return c; }); }, end = () => { pend.current = pend.current.filter((x) => x !== p); };
    if (p.now) { pend.current.push(p); put(); }
    return (chain.current = chain.current.then(async () => {
      try {
        const was = past.current, chat = body.op === 'comment' && body.on_kind === 'space', r = await (chat ? post('/api/chat', { say: body, ...ends() }) : post('/api/do', { ...body, have: base.current?.have || {}, zip, ...(was.tasks.has(body.id) ? { back: body.id } : {}) })), d = chat && r.ok ? {} : await unpack(r).catch(() => ({}));
        if (r.status === 401) { end(); clear(); setAuth('out'); return null; }
        if (!r.ok) { end(); say(d.error || 'That didn’t save. Try again.'); if (p.now) load(); return null; }
        if (chat) { end(); if (past.current === was) await heard(r); return { state: said.current }; }
        end(); if (body.kind === 'comment' && was.talk.size) { was.talk.delete(body.id); if (body.undo) hear(); }
        was.comments.delete(body.id); if (d.back) { was.tasks.delete(body.id); for (const x of d.back.tasks) was.tasks.set(x.id, x); } if (!take(d.state)) { const all = await ask().catch(() => null); if (all) take(all); } if (ok) say(ok, undo); return { ...d, state: said.current };
      } catch { end(); say('No connection. That didn’t save.'); if (p.now) load(); return null; }
    }));
  }, [say, load]);
  const after = useCallback(() => chain.current, []), touch = useCallback((id, at) => { const b = base.current; if (!at || !b) return; b.s = { ...b.s, files: b.s.files.map((f) => (f.id === id ? { ...f, updated_at: at, updated_by: b.s.me } : f)) }; show(); }, []);
  const spots = useRef({ n: 0, y: {} }).current;
  const go = useCallback((to) => { setDlg(null); const from = location.pathname; if (to === from) return; spots.y[spots.n] = scrollY; spots.n = Math.max(spots.n, history.state?.n || 0) + 1; history.pushState({ n: spots.n }, '', to); const n = (x) => x.split('/').filter(Boolean).length; smooth(n(to) > n(from) && n(from) ? 'deeper' : n(to) < n(from) && n(to) ? 'back' : 'page', () => setPath(to), 0); }, [setDlg, spots]);
  // Opens whatever a notification points to: a page, or a pop-up like /?task=…
  const visit = useRef(), first = useRef(null);
  visit.current = (link) => {
    const u = new URL(link, location.origin), t = u.searchParams.get('task'), p = u.searchParams.get('person'), m = u.searchParams.get('notice'), [, sp, chat = ''] = /^\/spaces\/([^/]+)(\/chat)?$/.exec(u.pathname) || [];
    if (t) return S?.task[t] ? setDlg({ task: t }) : older({ task: t }).then((d) => (d?.tasks.length ? setDlg({ task: t }) : say('That task isn’t here any more.')));
    if (m) return setDlg({ notice: m });
    if (p) return S?.person[p] && setDlg({ person: p });
    go(sp && S?.spaces[sp] ? S.spaceTo(S.spaces[sp]) + chat : u.pathname);
  };
  useEffect(() => {
    if (/^\?(task|person|notice)=/.test(location.search)) { first.current = '/' + location.search; history.replaceState(history.state, '', location.pathname); }
    setPath(location.pathname); load();
    history.scrollRestoration = 'manual'; if (!history.state?.n) history.replaceState({ ...history.state, n: 0 }, '', location.href); spots.n = history.state.n;
    // Back and forward move too, and land where you were. An iPhone's own swipe already moves the page.
    const back = (e) => { setDlg(null); const n = e.state?.n || 0, was = spots.n; spots.n = n; smooth(e.hasUAVisualTransition ? '' : n < was ? 'back' : 'deeper', () => setPath(location.pathname), spots.y[n] || 0); }, note = () => { if (!document.querySelector('html.held')) spots.y[history.state?.n || 0] = scrollY; }, hear = (e) => (e.data?.go ? visit.current(e.data.go) : e.data?.fresh && load()), sw = navigator.serviceWorker, see = () => { if (document.visibilityState === 'visible' && at.current && Date.now() - at.current > 60000) load(); };
    sw?.addEventListener('message', hear); addEventListener('popstate', back); addEventListener('scroll', note, { passive: true }); addEventListener('focus', see); document.addEventListener('visibilitychange', see);
    return () => { sw?.removeEventListener('message', hear); removeEventListener('popstate', back); removeEventListener('scroll', note); removeEventListener('focus', see); document.removeEventListener('visibilitychange', see); };
  }, [load, setDlg, spots]);
  // Someone looking at the chat isn't told there's something new in it. missed is what they came to read.
  const inChat = path.endsWith('/chat'), S = useMemo(() => { const s = raw && shape(raw, just); return s && { ...s, missed: s.chat, earlier: !!past.current.more, ...(inChat ? { chat: null, alerts: s.alerts.filter((a) => a.kind !== 'chat') } : {}) }; }, [raw, just, inChat]);
  useKeep(S, act);
  useEffect(() => { if (S && auth === 'in' && !S.must_change && first.current) { const l = first.current; first.current = null; visit.current(l); } }, [S, auth]);
  // Opening the thing itself also clears its notifications.
  const unread = S ? S.alerts.filter((a) => !a.read_at) : null, [, slug, chat = ''] = /^\/spaces\/([^/]+)(\/chat)?$/.exec(path) || [], here = dlg?.task ? `/?task=${dlg.task}` : dlg?.notice ? `/?notice=${dlg.notice}` : dlg?.person ? `/?person=${dlg.person}` : slug ? `/spaces/${S?.spaceList.find((s) => s.slug === slug || s.id === slug)?.id}${chat}` : path;
  useEffect(() => { if (unread?.some((a) => a.link === here) && document.visibilityState === 'visible') act({ op: 'read', link: here }); }, [here, unread?.length]);
  useEffect(() => { if (unread && navigator.setAppBadge) (unread.length ? navigator.setAppBadge(unread.length) : navigator.clearAppBadge()).catch(() => {}); }, [unread?.length]);
  useEffect(() => { if (auth !== 'wait') onReady(); if (auth !== 'in') return; const t = setTimeout(() => warm().catch(() => {}), 1500); return () => clearTimeout(t); }, [auth, onReady]);
  if (auth === 'wait') return opened ? <main className="gate"><Logo w={230} /><span className="beam" /></main> : null;
  if (auth === 'down') return <main className="gate"><Logo w={230} /><p>Can’t reach Cinematy OS right now.</p><Btn kind="light" onClick={() => { setAuth('wait'); load(); }}>Try again</Btn></main>;
  if (auth === 'out') return <Login onIn={load} />;
  if (S.must_change) return <FirstPassword name={S.me.first} onDone={load} />;
  const store = { S, linger, bye, swap: swap.current, visit: (l) => visit.current(l), act, go, say, load, hear, older, after, touch, path, open: setDlg, signOut: async () => { const e = await mySub().catch(() => null); await post('/api/auth', { action: 'out', endpoint: e?.endpoint }); navigator.clearAppBadge?.().catch(() => {}); setDlg(null); setTimeout(() => { kept.clear(); clear(); setRaw(null); history.replaceState({ ...history.state, n: 0 }, '', '/'); setPath('/'); setAuth('out'); }, 180); } };
  return <Store.Provider value={store}><Shell path={path}><Screen path={path} /></Shell>
    {!dlg && path === '/' && <AskToNotify />}{dlg && <Dialogs d={dlg} close={() => setDlg(null)} />}
    <Toast>{toast && <div key={toast.id} className={`toast ${toast.bye ? 'bye' : ''}`}><span>{toast.text}</span>{toast.undo && <button type="button" onClick={() => { act(toast.undo, { ok: 'Brought back' }); }}>Undo</button>}</div>}</Toast></Store.Provider>;
}

function Dialogs({ d, close }) {
  const p = { onClose: close };
  return d.add ? <Add key="add" {...p} at={d.add} /> : d.task ? <TaskDialog key={d.task} {...p} id={d.task} /> : d.note ? <NoteDialog key={d.note} {...p} id={d.note} /> : d.person ? <PersonDialog key={d.person} {...p} id={d.person} preset={d.preset} keep={d.keep} /> : d.event ? <EventForm {...p} id={d.event} keep={d.keep} /> : d.me ? <MeDialog {...p} /> : d.meeting ? <MeetingForm key={d.meeting} {...p} id={d.meeting} keep={d.keep} /> : d.alerts ? <Alerts {...p} /> : d.everyone ? <Everyone {...p} /> : d.notice ? <NoticeDialog key={d.notice} {...p} id={d.notice} /> : d.more ? <More {...p} /> : d.search ? <Search {...p} /> : d.stages ? <StageDialog {...p} /> : d.file ? <NewFile {...p} at={d.file} /> : d.versions ? <Versions {...p} id={d.versions} onBack={d.onBack} /> : null;
}

function Screen({ path }) {
  const { S } = useStore(), [, a = '', b, c] = path.split('/');
  const key = path;
  if (a === 'events') return b ? <EventPage key={key} id={b} /> : <Events key={key} />;
  if (a === 'content') return b ? <PostPage key={key} id={b} /> : <ContentSpace key={key} space={null} />;
  if (a === 'spaces') return b ? <SpacePage key={key} slug={b} chat={c === 'chat'} /> : <Spaces key={key} />;
  if (a === 'files' && b) return <FilePage key={key} id={b} />;
  if (a === 'meetings') return b ? <MeetingPage key={key} id={b} /> : <Meetings key={key} />;
  if (a === 'people') return <People key={key} />;
  return <Today key={key} />;
}

// These live outside the shell so they stay put between pages, and their colours can move from one to the next.
const Nav = ({ to, on, n: icon, children, badge, cls = '' }) => <A to={to} className={`nav ${cls}`} aria-current={on ? 'page' : undefined}><Icon n={icon} /><span>{children}</span>{badge > 0 && <b key={badge}>{badge}</b>}</A>;
const Sub = ({ s, to, on }) => <A to={to} className="nav sub-n" aria-current={on ? 'page' : undefined}><Icon n={s.icon} s={18} /><span>{s.name}</span></A>;
const page = () => document.querySelector('.main > .page');
function Shell({ path: at, children }) {
  // A doc or sheet lights up the place it belongs to.
  const { S, open } = useStore(), f = at.startsWith('/files/') && S.files.find((x) => x.id === at.slice(7)), path = !f ? at : f.event_id ? `/events/${f.event_id}` : S.spaceTo(S.spaces[f.space_id]);
  const nw = news(S).length, n = (S.me.is_founder ? S.people.filter((p) => p.also.some((a) => !a.ok)).length : 0) + (S.can.posts ? S.posts.filter((p) => p.stage === 'Review').length : 0) + (S.can.events ? S.events.filter((e) => e.status === 'asked').length : 0);
  const on = (p) => (p === '/' ? path === '/' || path === '/today' : path === p || path.startsWith(p + '/'));
  const sp = (k) => S.spaceList.filter((s) => s.kind === k);
  useEffect(() => {
    const h = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open({ search: true }); } };
    addEventListener('keydown', h); return () => removeEventListener('keydown', h);
  }, [open]);
  return <div className="app">
    <aside className="rail"><A to="/" className="rail-logo" aria-label="Today"><Logo w={164} /><Mark /></A>
      <div className="rail-top"><button type="button" className="add" aria-label="Add" onClick={() => open({ add: {} })}><Icon n="plus" s={18} />Add</button><button type="button" className="find" onClick={() => open({ search: true })} aria-label="Search"><Icon n="search" s={18} /></button><button type="button" className="find" onClick={() => open({ alerts: true })} aria-label={`Notifications${nw ? `, ${nw} new` : ''}`}><Icon n="bell" s={18} />{nw > 0 && <b key={nw}>{nw}</b>}</button></div>
      <nav aria-label="Main"><Nav to="/" on={on('/')} n="today" badge={n}>Today</Nav><Nav to="/events" on={on('/events')} n="events">Events</Nav><Nav to="/content" on={on('/content')} n="content">Content</Nav><Nav to="/spaces" on={on('/spaces')} n="spaces" cls="only-mid">Spaces</Nav><Nav to="/meetings" on={on('/meetings')} n="meet">Meetings</Nav><Nav to="/people" on={on('/people')} n="people">People</Nav></nav>
      <nav aria-label="Spaces" className="rail-sp"><A to="/spaces" className="rail-h" aria-current={path === '/spaces' ? 'page' : undefined}>Spaces<Icon n="next" s={14} /></A>
        {sp('founders').map((s) => <A key={s.id} to={S.spaceTo(s)} className="nav top-n" aria-current={path === S.spaceTo(s) ? 'page' : undefined}><Icon n={s.icon} s={18} /><span>{s.name}</span><Icon n="lock" s={15} /></A>)}
        {sp('core').map((s) => <A key={s.id} to={S.spaceTo(s)} className="nav top-n" aria-current={on(S.spaceTo(s)) ? 'page' : undefined}><Icon n={s.icon} s={18} /><span>{s.name}</span></A>)}
        {sp('dept').length > 0 && <><p>{S.can.core ? 'Own teams' : 'Your team'}</p>{sp('dept').map((s) => <Sub key={s.id} s={s} to={S.spaceTo(s)} on={path === S.spaceTo(s)} />)}</>}
        {sp('campus').length > 0 && <><p>{S.can.core ? 'Campus teams' : 'Your campus'}</p>{sp('campus').map((s) => <Sub key={s.id} s={s} to={S.spaceTo(s)} on={path === S.spaceTo(s)} />)}</>}</nav>
      <button type="button" className="rail-me" onClick={() => open({ me: true })}><Face id={S.me.id} s={34} /><span><b>{S.me.name}</b><small>{S.title(S.me)}</small></span></button>
    </aside>
    <header className="top"><A to="/"><Mark />Cinematy OS</A><span><button type="button" onClick={() => open({ search: true })} aria-label="Search"><Icon n="search" s={21} /></button><button type="button" className="bell" onClick={() => open({ alerts: true })} aria-label={`Notifications${nw ? `, ${nw} new` : ''}`}><Icon n="bell" s={21} />{nw > 0 && <b key={nw}>{nw}</b>}</button><button type="button" onClick={() => open({ me: true })} aria-label="You"><Face id={S.me.id} s={30} /></button></span></header>
    <main className="main"><Flow of={page}><div className="page">{children}</div></Flow></main>
    <nav className="tabbar" aria-label="Main"><Nav to="/" on={on('/')} n="today" badge={n}>Today</Nav><Nav to="/events" on={on('/events')} n="events">Events</Nav><Nav to="/content" on={on('/content')} n="content">Content</Nav><Nav to="/spaces" on={on('/spaces')} n="spaces">Spaces</Nav><button type="button" className="nav" aria-current={on('/people') || on('/meetings') ? 'page' : undefined} onClick={() => open({ more: true })}><Icon n="more" /><span>More</span></button></nav>
  </div>;
}

function Login({ onIn }) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [see, setSee] = useState(false);
  const go = async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setErr('');
    try { const r = await post('/api/auth', { action: 'in', username: f.get('username'), password: f.get('password') }), d = await r.json(); if (r.ok) return onIn(); setErr(d.error); } catch { setErr('No connection. Try again.'); } setBusy(false); };
  return <main className="gate login"><div className="gate-l solo"><Logo w={210} /></div>
    <form onSubmit={go}><h2>Sign in</h2><Field label="Username"><input name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck="false" required autoFocus /></Field>
      <Field label="Password"><span className="pw"><input name="password" type={see ? 'text' : 'password'} autoComplete="current-password" required /><button type="button" onClick={() => setSee(!see)}>{see ? 'Hide' : 'Show'}</button></span></Field>
      {err && <p className="err" role="alert">{err}</p>}<button className="btn red big" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button><p className="fine">No login yet, or forgot it? Ask a founder or your head.</p></form></main>;
}
function FirstPassword({ name, onDone }) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); if (f.get('next') !== f.get('again')) return setErr('The two new passwords don’t match.'); setBusy(true); setErr('');
    try { const r = await post('/api/auth', { action: 'password', current: f.get('current'), next: f.get('next') }), d = await r.json(); if (r.ok) return onDone(); setErr(d.error); } catch { setErr('No connection. Try again.'); } setBusy(false); };
  return <main className="gate login"><div className="gate-l"><Logo w={210} /><h1>Welcome, <i>{name}.</i></h1></div>
    <form onSubmit={go}><h2>Set your own password</h2><Field label="The password you were given"><input name="current" type="password" autoComplete="current-password" required autoFocus /></Field><Field label="New password" hint="At least 8 characters."><input name="next" type="password" autoComplete="new-password" minLength={8} required /></Field><Field label="New password again"><input name="again" type="password" autoComplete="new-password" minLength={8} required /></Field>
      {err && <p className="err" role="alert">{err}</p>}<button className="btn red big" disabled={busy}>Save and continue</button></form></main>;
}
