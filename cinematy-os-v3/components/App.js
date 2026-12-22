'use client';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Store, shape, smooth, useStore } from './lib';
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

const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: JSON.stringify(body).length < 60000 });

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
  const linger = useCallback((id) => { setJust((s) => new Set(s).add(id)); clearTimeout(jt.current); jt.current = setTimeout(() => smooth('tab', () => setJust(new Set())), 750); }, []);
  const say = useCallback((text, undo) => { clearTimeout(tt.current); setToast({ text, undo, id: Math.random() }); tt.current = setTimeout(() => { setToast((t) => t && { ...t, bye: true }); tt.current = setTimeout(() => setToast(null), 200); }, undo ? 8000 : 4000); }, []);
  // What the server says, plus any later changes it hasn't heard about yet.
  const take = (d) => { at.current = Date.now(); for (const p of pend.current) if (p.on) p.now(d); setRaw(d); };
  const load = useCallback(() => (chain.current = chain.current.then(async () => {
    try { const r = await fetch('/api/state'); if (r.status === 401) return setAuth('out'); if (!r.ok) throw 0; const d = await r.json(), on = () => { take(d); setAuth('in'); }; document.querySelector('.gate.login') ? smooth('page', on) : on(); } catch { setAuth((a) => (a === 'in' ? a : 'down')); }
  })), []);
  // Every change shows at once and is saved behind it, one at a time and in order. Every reply brings the latest of everything.
  // glide: fade from the old list to the new one.
  const act = useCallback((b, { ok, undo, now, glide } = {}) => {
    const body = prep(b), p = { now: now === undefined ? guess(body) : now, on: false };
    const put = () => { p.on = true; setRaw((s) => { if (!s) return s; const c = structuredClone(s); p.now(c); return c; }); }, show = () => pend.current.includes(p) && (glide ? smooth('tab', put) : put()), end = () => { pend.current = pend.current.filter((x) => x !== p); };
    if (p.now) { pend.current.push(p); show(); }
    return (chain.current = chain.current.then(async () => {
      try {
        const r = await post('/api/do', body), d = await r.json().catch(() => ({}));
        if (r.status === 401) { end(); setAuth('out'); return null; }
        if (!r.ok) { end(); say(d.error || 'That didn’t save. Try again.'); if (p.now) load(); return null; }
        end(); take(d.state); if (ok) say(ok, undo); return d;
      } catch { end(); say('No connection. That didn’t save.'); if (p.now) load(); return null; }
    }));
  }, [say, load]);
  const after = useCallback(() => chain.current, []), touch = useCallback((id, at) => at && setRaw((s) => s && { ...s, files: s.files.map((f) => (f.id === id ? { ...f, updated_at: at, updated_by: s.me } : f)) }), []);
  const go = useCallback((to) => { setDlg(null); const from = location.pathname; if (to === from) return; history.pushState(null, '', to); const n = (x) => x.split('/').filter(Boolean).length; smooth(n(to) > n(from) && n(from) ? 'deeper' : n(to) < n(from) && n(to) ? 'back' : 'page', () => { setPath(to); scrollTo(0, 0); }); }, [setDlg]);
  useEffect(() => {
    setPath(location.pathname); load();
    const back = () => { setDlg(null); setPath(location.pathname); }, see = () => { if (document.visibilityState === 'visible' && at.current && Date.now() - at.current > 60000) load(); };
    addEventListener('popstate', back); addEventListener('focus', see); document.addEventListener('visibilitychange', see);
    return () => { removeEventListener('popstate', back); removeEventListener('focus', see); document.removeEventListener('visibilitychange', see); };
  }, [load, setDlg]);
  const S = useMemo(() => raw && shape(raw, just), [raw, just]);
  useEffect(() => { if (auth !== 'wait') onReady(); if (auth !== 'in') return; const t = setTimeout(() => warm().catch(() => {}), 1500); return () => clearTimeout(t); }, [auth, onReady]);
  if (auth === 'wait') return opened ? <main className="gate"><Logo w={230} /><span className="beam" /></main> : null;
  if (auth === 'down') return <main className="gate"><Logo w={230} /><p>Can’t reach Cinematy OS right now.</p><Btn kind="light" onClick={() => { setAuth('wait'); load(); }}>Try again</Btn></main>;
  if (auth === 'out') return <Login onIn={load} />;
  if (S.must_change) return <FirstPassword name={S.me.first} onDone={load} />;
  const store = { S, linger, bye, swap: swap.current, act, go, say, load, after, touch, path, open: setDlg, signOut: async () => { await post('/api/auth', { action: 'out' }); setRaw(null); setDlg(null); history.replaceState(null, '', '/'); setPath('/'); setAuth('out'); } };
  return <Store.Provider value={store}><Shell path={path}><Screen path={path} /></Shell>
    {dlg && <Dialogs d={dlg} close={() => setDlg(null)} />}
    <Toast>{toast && <div key={toast.id} className={`toast ${toast.bye ? 'bye' : ''}`}><span>{toast.text}</span>{toast.undo && <button type="button" onClick={() => { act(toast.undo, { ok: 'Brought back' }); }}>Undo</button>}</div>}</Toast></Store.Provider>;
}

function Dialogs({ d, close }) {
  const p = { onClose: close };
  return d.add ? <Add key="add" {...p} at={d.add} /> : d.task ? <TaskDialog key={d.task} {...p} id={d.task} /> : d.note ? <NoteDialog key={d.note} {...p} id={d.note} /> : d.person ? <PersonDialog key={d.person} {...p} id={d.person} preset={d.preset} keep={d.keep} /> : d.event ? <EventForm {...p} id={d.event} keep={d.keep} /> : d.me ? <MeDialog {...p} /> : d.more ? <More {...p} /> : d.search ? <Search {...p} /> : d.stages ? <StageDialog {...p} /> : d.file ? <NewFile {...p} at={d.file} /> : d.versions ? <Versions {...p} id={d.versions} onBack={d.onBack} /> : null;
}

function Screen({ path }) {
  const { S } = useStore(), [, a = '', b] = path.split('/');
  const key = path;
  if (a === 'events') return b ? <EventPage key={key} id={b} /> : <Events key={key} />;
  if (a === 'content') return b ? <PostPage key={key} id={b} /> : <ContentSpace key={key} space={null} />;
  if (a === 'spaces') return b ? <SpacePage key={key} slug={b} /> : <Spaces key={key} />;
  if (a === 'files' && b) return <FilePage key={key} id={b} />;
  if (a === 'people') return <People key={key} />;
  return <Today key={key} />;
}

function Shell({ path: at, children }) {
  // A doc or sheet lights up the place it belongs to.
  const { S, open } = useStore(), f = at.startsWith('/files/') && S.files.find((x) => x.id === at.slice(7)), path = !f ? at : f.event_id ? `/events/${f.event_id}` : S.spaceTo(S.spaces[f.space_id]);
  const n = news(S).length + (S.me.is_founder ? S.people.filter((p) => p.also.some((a) => !a.ok)).length : 0) + (S.can.posts ? S.posts.filter((p) => p.stage === 'Review').length : 0) + (S.can.events ? S.events.filter((e) => e.status === 'asked').length : 0);
  const on = (p) => (p === '/' ? path === '/' || path === '/today' : path === p || path.startsWith(p + '/'));
  const Nav = ({ to, n: icon, children: c, badge, cls = '' }) => <A to={to} className={`nav ${cls}`} aria-current={on(to) ? 'page' : undefined}><Icon n={icon} /><span>{c}</span>{badge > 0 && <b>{badge}</b>}</A>;
  const sp = (k) => S.spaceList.filter((s) => s.kind === k);
  useEffect(() => {
    const h = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open({ search: true }); } };
    addEventListener('keydown', h); return () => removeEventListener('keydown', h);
  }, [open]);
  const Sub = ({ s }) => <A to={S.spaceTo(s)} className="nav sub-n" aria-current={path === S.spaceTo(s) ? 'page' : undefined}><Icon n={s.icon} s={18} /><span>{s.name}</span></A>;
  return <div className="app">
    <aside className="rail"><A to="/" className="rail-logo" aria-label="Today"><Logo w={164} /><Mark /></A>
      <div className="rail-top"><button type="button" className="add" aria-label="Add" onClick={() => open({ add: {} })}><Icon n="plus" s={18} />Add</button><button type="button" className="find" onClick={() => open({ search: true })} aria-label="Search"><Icon n="search" s={18} /></button></div>
      <nav aria-label="Main"><Nav to="/" n="today" badge={n}>Today</Nav><Nav to="/events" n="events">Events</Nav><Nav to="/content" n="content">Content</Nav><Nav to="/spaces" n="spaces" cls="only-mid">Spaces</Nav><Nav to="/people" n="people">People</Nav></nav>
      <nav aria-label="Spaces" className="rail-sp"><A to="/spaces" className="rail-h" aria-current={path === '/spaces' ? 'page' : undefined}>Spaces<Icon n="next" s={14} /></A>
        {sp('founders').map((s) => <A key={s.id} to={S.spaceTo(s)} className="nav top-n" aria-current={path === S.spaceTo(s) ? 'page' : undefined}><Icon n={s.icon} s={18} /><span>{s.name}</span><Icon n="lock" s={15} /></A>)}
        {sp('core').map((s) => <A key={s.id} to={S.spaceTo(s)} className="nav top-n" aria-current={path === S.spaceTo(s) ? 'page' : undefined}><Icon n={s.icon} s={18} /><span>{s.name}</span></A>)}
        {sp('dept').length > 0 && <><p>{S.can.core ? 'Own teams' : 'Your team'}</p>{sp('dept').map((s) => <Sub key={s.id} s={s} />)}</>}
        {sp('campus').length > 0 && <><p>{S.can.core ? 'Campus teams' : 'Your campus'}</p>{sp('campus').map((s) => <Sub key={s.id} s={s} />)}</>}</nav>
      <button type="button" className="rail-me" onClick={() => open({ me: true })}><Face id={S.me.id} s={34} /><span><b>{S.me.name}</b><small>{S.title(S.me)}</small></span></button>
    </aside>
    <header className="top"><A to="/"><Mark />Cinematy OS</A><span><button type="button" onClick={() => open({ search: true })} aria-label="Search"><Icon n="search" s={21} /></button><button type="button" onClick={() => open({ me: true })} aria-label="You"><Face id={S.me.id} s={30} /></button></span></header>
    <main className="main"><div className="page">{children}</div></main>
    <nav className="tabbar" aria-label="Main"><Nav to="/" n="today" badge={n}>Today</Nav><Nav to="/events" n="events">Events</Nav><Nav to="/content" n="content">Content</Nav><Nav to="/spaces" n="spaces">Spaces</Nav><button type="button" className="nav" aria-current={on('/people') ? 'page' : undefined} onClick={() => open({ more: true })}><Icon n="more" /><span>More</span></button></nav>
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
