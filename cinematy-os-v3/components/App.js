'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Store, shape, useStore } from './lib';
import { A, Btn, Face, Field, Icon, Logo, Mark } from './ui';
import { Add, More, EventForm, MeDialog, NoteDialog, PersonDialog, Search, StageDialog, TaskDialog } from './dialogs';
import Today, { news } from './Today';
import { EventPage, Events } from './Events';
import { ContentSpace, PostPage } from './Content';
import { SpacePage, Spaces } from './Spaces';
import People from './People';

const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: JSON.stringify(body).length < 60000 });

export default function App() {
  const [raw, setRaw] = useState(null), [auth, setAuth] = useState('wait'), [path, setPath] = useState('/'), [toast, setToast] = useState(null), [dlg, setDlg] = useState(null);
  const chain = useRef(Promise.resolve()), at = useRef(0), tt = useRef();
  const say = useCallback((text, undo) => { clearTimeout(tt.current); setToast({ text, undo }); tt.current = setTimeout(() => setToast(null), undo ? 8000 : 4000); }, []);
  const take = (d) => { at.current = Date.now(); setRaw(d); };
  const load = useCallback(() => (chain.current = chain.current.then(async () => {
    try { const r = await fetch('/api/state'); if (r.status === 401) return setAuth('out'); if (!r.ok) throw 0; take(await r.json()); setAuth('in'); } catch { setAuth((a) => (a === 'in' ? a : 'down')); }
  })), []);
  // One change at a time, in order. Every reply brings the latest of everything, so nothing has to keep asking.
  const act = useCallback((body, { ok, undo, now } = {}) => {
    if (now) setRaw((s) => { const c = structuredClone(s); now(c); return c; });
    return (chain.current = chain.current.then(async () => {
      try {
        const r = await post('/api/do', body), d = await r.json().catch(() => ({}));
        if (r.status === 401) { setAuth('out'); return null; }
        if (!r.ok) { say(d.error || 'That didn’t save. Try again.'); if (now) load(); return null; }
        take(d.state); if (ok) say(ok, undo); return d;
      } catch { say('No connection. That didn’t save.'); if (now) load(); return null; }
    }));
  }, [say, load]);
  const go = useCallback((to) => { setDlg(null); if (to !== location.pathname) { history.pushState(null, '', to); setPath(to); scrollTo(0, 0); } }, []);
  useEffect(() => {
    setPath(location.pathname); load();
    const back = () => { setDlg(null); setPath(location.pathname); }, see = () => { if (document.visibilityState === 'visible' && at.current && Date.now() - at.current > 60000) load(); };
    addEventListener('popstate', back); addEventListener('focus', see); document.addEventListener('visibilitychange', see);
    return () => { removeEventListener('popstate', back); removeEventListener('focus', see); document.removeEventListener('visibilitychange', see); };
  }, [load]);
  const S = useMemo(() => raw && shape(raw), [raw]);
  if (auth === 'wait') return <main className="gate"><Logo w={190} /></main>;
  if (auth === 'down') return <main className="gate"><Logo w={190} /><p>Can’t reach Cinematy OS right now.</p><Btn kind="light" onClick={() => { setAuth('wait'); load(); }}>Try again</Btn></main>;
  if (auth === 'out') return <Login onIn={load} />;
  if (S.must_change) return <FirstPassword name={S.me.first} onDone={load} />;
  const store = { S, act, go, say, load, path, open: setDlg, signOut: async () => { await post('/api/auth', { action: 'out' }); setRaw(null); setDlg(null); history.replaceState(null, '', '/'); setPath('/'); setAuth('out'); } };
  return <Store.Provider value={store}><Shell path={path}><Screen path={path} /></Shell>
    {dlg && <Dialogs d={dlg} close={() => setDlg(null)} />}
    <div className="toast-w" aria-live="polite">{toast && <div className="toast"><span>{toast.text}</span>{toast.undo && <button type="button" onClick={() => { act(toast.undo, { ok: 'Brought back' }); }}>Undo</button>}</div>}</div></Store.Provider>;
}

function Dialogs({ d, close }) {
  const p = { onClose: close };
  return d.add ? <Add key="add" {...p} at={d.add} /> : d.task ? <TaskDialog key={d.task} {...p} id={d.task} /> : d.note ? <NoteDialog key={d.note} {...p} id={d.note} /> : d.person ? <PersonDialog key={d.person} {...p} id={d.person} preset={d.preset} /> : d.event ? <EventForm {...p} id={d.event} /> : d.me ? <MeDialog {...p} /> : d.more ? <More {...p} /> : d.search ? <Search {...p} /> : d.stages ? <StageDialog {...p} /> : null;
}

function Screen({ path }) {
  const { S } = useStore(), [, a = '', b] = path.split('/');
  const key = path;
  if (a === 'events') return b ? <EventPage key={key} id={b} /> : <Events key={key} />;
  if (a === 'content') return b ? <PostPage key={key} id={b} /> : <ContentSpace key={key} space={null} />;
  if (a === 'spaces') return b ? <SpacePage key={key} slug={b} /> : <Spaces key={key} />;
  if (a === 'people') return <People key={key} />;
  return <Today key={key} />;
}

function Shell({ path, children }) {
  const { S, open, go } = useStore(), n = news(S).length + (S.can.posts ? S.posts.filter((p) => p.stage === 'Review').length : 0) + (S.can.events ? S.events.filter((e) => e.status === 'asked').length : 0);
  const on = (p) => (p === '/' ? path === '/' || path === '/today' : path === p || path.startsWith(p + '/'));
  const Nav = ({ to, n: icon, children: c, badge, cls = '' }) => <A to={to} className={`nav ${cls}`} aria-current={on(to) ? 'page' : undefined}><Icon n={icon} /><span>{c}</span>{badge > 0 && <b>{badge}</b>}</A>;
  const mine = S.spaceList.filter((s) => s.open), sp = (k) => mine.filter((s) => s.kind === k);
  useEffect(() => {
    const h = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open({ search: true }); } };
    addEventListener('keydown', h); return () => removeEventListener('keydown', h);
  }, [open]);
  const Sub = ({ s }) => <A to={S.spaceTo(s)} className="nav sub-n" aria-current={path === S.spaceTo(s) ? 'page' : undefined}><span>{s.name}</span></A>;
  return <div className="app">
    <aside className="rail"><A to="/" className="rail-logo" aria-label="Today"><Logo w={164} /><Mark /></A>
      <div className="rail-top"><button type="button" className="add" aria-label="Add" onClick={() => open({ add: {} })}><Icon n="plus" s={18} />Add</button><button type="button" className="find" onClick={() => open({ search: true })} aria-label="Search"><Icon n="search" s={18} /></button></div>
      <nav aria-label="Main"><Nav to="/" n="today" badge={n}>Today</Nav><Nav to="/events" n="events">Events</Nav><Nav to="/content" n="content">Content</Nav><Nav to="/spaces" n="spaces" cls="only-mid">Spaces</Nav><Nav to="/people" n="people">People</Nav></nav>
      <nav aria-label="Spaces" className="rail-sp"><A to="/spaces" className="rail-h" aria-current={path === '/spaces' ? 'page' : undefined}>Spaces<Icon n="next" s={14} /></A>
        {sp('founders').map((s) => <A key={s.id} to={S.spaceTo(s)} className="nav top-n" aria-current={path === S.spaceTo(s) ? 'page' : undefined}><span>{s.name}</span><Icon n="lock" s={15} /></A>)}
        {sp('core').map((s) => <A key={s.id} to={S.spaceTo(s)} className="nav top-n" aria-current={path === S.spaceTo(s) ? 'page' : undefined}><span>{s.name}</span></A>)}
        {sp('dept').length > 0 && <><p>Own teams</p>{sp('dept').map((s) => <Sub key={s.id} s={s} />)}</>}
        {sp('campus').length > 0 && <><p>Campus teams</p>{sp('campus').map((s) => <Sub key={s.id} s={s} />)}</>}</nav>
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
  return <main className="gate login"><div className="gate-l"><Logo w={210} /><h1>Find your <i>crew.</i></h1></div>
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
