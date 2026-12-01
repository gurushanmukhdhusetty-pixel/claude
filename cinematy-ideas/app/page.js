'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';

const TAGS = ['Reel', 'Short film', 'Podcast', 'Event', 'Campaign', 'Other'];
const STATUS = { new: 'New', shortlisted: 'Shortlisted', selected: 'Selected', notnow: 'Not now' };
const FILTERS = [['all', 'All'], ['idea', 'Ideas'], ['script', 'Scripts'], ['shortlisted', 'Shortlisted'], ['selected', 'Selected'], ['mine', 'Mine']];

// browser-only storage for claim codes and the anonymous like id
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
function voterId() {
  let v = load('ir_voter', null);
  if (!v) { v = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, ''); save('ir_voter', v); }
  return v;
}
async function api(path, method = 'GET', payload) {
  const res = await fetch(path, { method, cache: 'no-store', headers: payload ? { 'Content-Type': 'application/json' } : undefined, body: payload ? JSON.stringify(payload) : undefined });
  let d = {};
  try { d = await res.json(); } catch {}
  if (!res.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Try again.'), { status: res.status });
  return d;
}
function ago(day) {
  const d = Math.round((new Date(new Date().toISOString().slice(0, 10)) - new Date(day)) / 864e5);
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 7 ? d + ' days ago' : new Date(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function Gate({ onIn }) {
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const d = await api('/api/auth', 'POST', { code }); onIn(d.role); } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <div className="gate">
      <form onSubmit={submit}>
        <div className="stripe" style={{ height: 14, background: 'repeating-linear-gradient(135deg,var(--fg) 0 16px,var(--bg) 16px 32px)' }} aria-hidden="true" />
        <div className="inner">
          <div className="mono muted">Cinematy · Team only</div>
          <h1 style={{ fontSize: 48 }}>The Idea <i>Room</i></h1>
          <p className="mini" style={{ margin: 0 }}>Post ideas and scripts anonymously. Enter the team code to come in.</p>
          <input className="in" id="g-code" autoComplete="off" autoCapitalize="none" placeholder="Team code" value={code} onChange={(e) => setCode(e.target.value)} required aria-label="Team code" />
          {err && <div className="err" role="alert">{err}</div>}
          <button className="btn primary" disabled={busy} style={{ justifyContent: 'center' }}>{busy ? 'Checking…' : 'Enter the room'}</button>
        </div>
      </form>
    </div>
  );
}

function Card({ i, mine, isAdmin, onChange, toast }) {
  const own = !!mine[i.id];
  const [open, setOpen] = useState(false);
  const [armed, setArmed] = useState(false);
  const [name, setName] = useState('');
  const [showCode, setShowCode] = useState(false);
  const long = (i.body || '').split('\n').length > 6 || (i.body || '').length > 360;
  const like = async () => { try { const d = await api('/api/like', 'POST', { id: i.id, voter: voterId() }); onChange({ ...i, liked: d.liked, likes: d.likes }); } catch (x) { toast(x.message); } };
  const status = async (s) => { try { await api('/api/status', 'POST', { id: i.id, status: s }); onChange({ ...i, status: s }); toast('Marked ' + STATUS[s].toLowerCase()); } catch (x) { toast(x.message); } };
  const reveal = async () => {
    if (!name.trim()) return toast('Add your name first.');
    try { await api('/api/reveal', 'POST', { id: i.id, token: mine[i.id], name }); onChange({ ...i, revealed_name: name.trim() }); toast('Revealed: everyone can now see it’s yours'); } catch (x) { toast(x.message); }
  };
  const unreveal = async () => { try { await api('/api/reveal', 'POST', { id: i.id, token: mine[i.id], undo: true }); onChange({ ...i, revealed_name: null }); toast('Back to anonymous'); } catch (x) { toast(x.message); } };
  const del = async () => {
    if (!armed) { setArmed(true); setTimeout(() => setArmed(false), 4000); return; }
    try { await api('/api/ideas', 'DELETE', { id: i.id, token: mine[i.id] || '' }); onChange(null); toast('Deleted'); } catch (x) { toast(x.message); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(mine[i.id]); toast('Claim code copied'); } catch { setShowCode(true); } };
  const s = i.status || 'new';
  return (
    <article className={'card' + (i.type === 'script' ? ' script' : '') + (own ? ' mine' : '') + (s === 'selected' ? ' selected' : '')}>
      <div className="meta">
        <span className="pill type">{i.type === 'script' ? 'Script' : 'Idea'}</span>
        {s === 'shortlisted' && <span className="pill short">Shortlisted</span>}
        {s === 'selected' && <span className="pill sel">✓ Selected</span>}
        {s === 'notnow' && <span className="pill not">Not now</span>}
        {own && <span className="pill you">Yours · only you see this</span>}
      </div>
      <h3>{i.title}</h3>
      {i.body && <div className={'body' + (open ? '' : ' clip')}>{i.body}</div>}
      {i.body && long && <button type="button" className="btn sm ghost" style={{ alignSelf: 'flex-start' }} onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Read more'}</button>}
      {i.tags?.length > 0 && <div className="tag">{i.tags.join(' · ')}</div>}

      {own && s === 'selected' && (
        <div className="reveal">
          {i.revealed_name ? (
            <><span>You’ve revealed this one as <b>{i.revealed_name}</b>.</span><button type="button" className="btn sm ghost" onClick={unreveal}>Go back to anonymous</button></>
          ) : (
            <>
              <span>Your idea was selected! Want credit for it? Only you can see this.</span>
              <input className="in" id={'rv-' + i.id} placeholder="Your name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} aria-label="Your name" />
              <button type="button" className="btn sm primary" onClick={reveal}>Reveal it’s mine</button>
            </>
          )}
        </div>
      )}

      <div className="foot">
        <div className="by">
          {i.revealed_name
            ? <><span className="av">{i.revealed_name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span><span>By {i.revealed_name}</span></>
            : <span className="anon">Anonymous · {ago(i.day)}</span>}
        </div>
        <button type="button" className="like" aria-pressed={!!i.liked} onClick={like} aria-label={(i.liked ? 'Unlike ' : 'Like ') + i.title}>{i.liked ? '♥' : '♡'} {i.likes}</button>
      </div>

      {(isAdmin || own) && (
        <div className="admin" style={{ flexWrap: 'wrap' }}>
          {isAdmin && <>
            <span>Status</span>
            <select id={'st-' + i.id} value={s} onChange={(e) => status(e.target.value)} aria-label={'Status for ' + i.title}>
              {Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </>}
          {own && <button type="button" className="linkbtn" onClick={copy}>Copy claim code</button>}
          {(own || isAdmin) && <button type="button" className="btn sm ghost" onClick={del}>{armed ? 'Tap again to delete' : 'Delete'}</button>}
          {showCode && <div className="codebox" style={{ width: '100%' }}>{mine[i.id]}</div>}
        </div>
      )}
    </article>
  );
}

export default function Page() {
  const [roleName, setRole] = useState(undefined);
  const [rows, setRows] = useState(null);
  const [mine, setMine] = useState({});
  const [type, setType] = useState('idea');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [tags, setTags] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('new');
  const [msg, setMsg] = useState('');
  const [importing, setImporting] = useState(false);
  const [imp, setImp] = useState({ id: '', code: '' });
  const toast = useCallback((t) => { setMsg(t); clearTimeout(toast.t); toast.t = setTimeout(() => setMsg(''), 2600); }, []);

  useEffect(() => { setMine(load('ir_mine', {})); api('/api/auth').then((d) => setRole(d.role)).catch(() => setRole(null)); }, []);
  const refresh = useCallback(async () => {
    try { const d = await api('/api/ideas?voter=' + voterId()); setRows(d.rows); } catch (x) { if (x.status === 401) setRole(null); else toast(x.message); }
  }, [toast]);
  useEffect(() => { if (roleName) { refresh(); const t = setInterval(refresh, 30000); return () => clearInterval(t); } }, [roleName, refresh]);

  const post = async (e) => {
    e.preventDefault(); setErr('');
    if (!title.trim()) return setErr('Add a title so people can find it.');
    setBusy(true);
    try {
      const d = await api('/api/ideas', 'POST', { type, title, body: text, tags });
      const m = { ...mine, [d.id]: d.token }; setMine(m); save('ir_mine', m);
      setTitle(''); setText(''); setTags([]); toast('Posted anonymously'); refresh();
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };

  const list = useMemo(() => {
    if (!rows) return [];
    let l = rows.filter((i) => {
      if (filter === 'idea' || filter === 'script') return i.type === filter;
      if (filter === 'shortlisted' || filter === 'selected') return i.status === filter;
      if (filter === 'mine') return !!mine[i.id];
      return true;
    });
    if (sort === 'liked') l = [...l].sort((a, b) => b.likes - a.likes || (b.day > a.day ? 1 : -1));
    return l;
  }, [rows, filter, sort, mine]);

  if (roleName === undefined) return <div className="gate"><span className="mono muted">Opening the room…</span></div>;
  if (!roleName) return <Gate onIn={setRole} />;
  const isAdmin = roleName === 'admin';

  return (
    <div className="wrap">
      <header>
        <div>
          <div className="topline">
            <span className="mono muted">Cinematy · Team only{isAdmin ? ' · Founder view' : ''}</span>
            <button className="linkbtn" onClick={async () => { await api('/api/auth', 'POST', { action: 'logout' }); setRole(null); }}>Leave</button>
          </div>
          <h1>The Idea <i>Room</i></h1>
        </div>
        <p className="promise"><b>Post anonymously.</b> Nobody can see who posted an idea or script, not even the founders. If your idea gets <b>selected</b>, only you get the option to reveal it’s yours.</p>
      </header>

      <section className="slate" aria-label="Post an idea or script">
        <div className="stripe" aria-hidden="true" />
        <form onSubmit={post} autoComplete="off">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="seg" role="group" aria-label="Type">
              <button type="button" aria-pressed={type === 'idea'} onClick={() => setType('idea')}>Idea</button>
              <button type="button" aria-pressed={type === 'script'} onClick={() => setType('script')}>Script</button>
            </div>
            <span className="anon">Posting as · Anonymous</span>
          </div>
          <input className="in" id="c-title" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Give it a title: “POV: your DOP is your roommate”" aria-label="Title" />
          <textarea className="in" id="c-body" maxLength={8000} value={text} onChange={(e) => setText(e.target.value)} style={{ minHeight: type === 'script' ? 200 : 96 }}
            placeholder={type === 'idea' ? 'Pitch the idea in a few lines: the hook, the format, why it works.' : 'Paste or write the script. Scene headings, dialogue, VO, anything.'} aria-label="Details" />
          <div className="row" role="group" aria-label="Tags">
            {TAGS.map((t) => <button key={t} type="button" className="chip" aria-pressed={tags.includes(t)} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{t}</button>)}
          </div>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="hint">No name is saved. This browser keeps a private claim code that proves it’s yours.</span>
            <button className="btn primary" disabled={busy}>{busy ? 'Posting…' : 'Post anonymously'}</button>
          </div>
          {err && <div className="err" role="alert">{err}</div>}
        </form>
      </section>

      <div className="bar">
        <div className="row" role="group" aria-label="Filter">
          {FILTERS.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
        </div>
        <div className="row">
          <label className="hint" htmlFor="sort">Sort</label>
          <select id="sort" className="in" style={{ width: 'auto', padding: '6px 10px' }} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="new">Newest</option><option value="liked">Most liked</option>
          </select>
        </div>
      </div>

      <div className="board" aria-live="polite">
        {!rows ? (
          <div className="empty"><h2>Loading the room…</h2><p>Fetching ideas and scripts.</p></div>
        ) : !list.length ? (
          <div className="empty"><h2>{rows.length ? 'Nothing here yet' : 'The room is empty'}</h2><p>{rows.length ? 'Try another filter.' : 'Be the first. Post a reel idea, a short film concept or a script above. Nobody will know it was you.'}</p></div>
        ) : list.map((i) => (
          <Card key={i.id} i={i} mine={mine} isAdmin={isAdmin} toast={toast}
            onChange={(n) => setRows((rs) => (n ? rs.map((x) => (x.id === i.id ? n : x)) : rs.filter((x) => x.id !== i.id)))} />
        ))}
      </div>

      <p className="note">
        {isAdmin ? 'You can set the status of any card. You still can’t see who posted what. ' : ''}
        Switching phone or browser? Copy your claim codes from your cards first.{' '}
        <button className="linkbtn" onClick={() => setImporting(!importing)}>Add a claim code</button>
      </p>
      {importing && (
        <form className="card" style={{ maxWidth: 520 }} onSubmit={(e) => {
          e.preventDefault();
          const id = imp.id.trim(), code = imp.code.trim();
          if (!rows?.some((r) => r.id === id) || !code) return toast('Pick an idea and paste its claim code.');
          const m = { ...mine, [id]: code }; setMine(m); save('ir_mine', m); setImporting(false); toast('Claim code added');
        }}>
          <span className="hint">Paste a claim code you copied on another device. Wrong codes simply won’t work.</span>
          <select className="in" id="imp-id" value={imp.id} onChange={(e) => setImp({ ...imp, id: e.target.value })}>
            <option value="">Which idea is it?</option>
            {(rows || []).map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
          <input className="in" id="imp-code" placeholder="Claim code" value={imp.code} onChange={(e) => setImp({ ...imp, code: e.target.value })} />
          <button className="btn sm primary" style={{ alignSelf: 'flex-start' }}>Add</button>
        </form>
      )}
      {msg && <div className="toast" role="status">{msg}</div>}
    </div>
  );
}
