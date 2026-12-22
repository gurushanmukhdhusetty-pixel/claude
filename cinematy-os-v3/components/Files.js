'use client';
// Docs and sheets: one page each. A file is fetched when it is opened, and only what changed is sent back.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore, ago, dayMon, iso } from './lib';
import { uid } from './guess';
import { A, Auto, Btn, Comments, Dialog, Empty, Field, Head, Icon, Md, Rich, Sec, Tile } from './ui';
import { STARTS } from '@/lib/sheet';
import { merge } from '@/lib/md';
import Sheet, { SheetLook } from './Sheet';

export async function file(body, get) {
  let r; const s = body && JSON.stringify(body);
  try { r = await fetch('/api/file' + (get ? '?' + new URLSearchParams(get) : ''), body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: s, keepalive: s.length < 60000 } : undefined); } catch { throw new Error('No connection. It will save when you’re back online.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'That didn’t save. Trying again.'), { final: r.status < 500 });
  return d;
}
// Saves soon after a change, then at most once every ten seconds, and straight away when you leave.
export function useSaver(send, dirty) {
  const { say } = useStore(), [st, setSt] = useState(''), z = useRef({ last: 0 }).current; z.send = send; z.dirty = dirty;
  const run = useCallback(async () => {
    clearTimeout(z.t); z.t = null; if (z.busy) { z.again = true; return z.busy; } if (!z.dirty()) return;
    setSt('Saving…'); z.last = Date.now(); let stop = false;
    z.busy = (async () => { try { await z.send(); z.told = false; setSt('Saved'); } catch (e) { setSt('Not saved yet'); if (!z.told) say(e.message); z.told = true; stop = e.final; z.last = Date.now(); } })();
    await z.busy; z.busy = null; const now = z.again; z.again = false; if (z.dirty() && !stop) now && !z.told ? run() : plan();
  }, []);
  const plan = useCallback(() => { if (!z.t && !z.busy) z.t = setTimeout(run, Math.max(2000, z.last + 10000 - Date.now())); }, []);
  useEffect(() => {
    const hide = () => { if (document.visibilityState === 'hidden') run(); }, stay = (e) => { if (z.dirty()) { run(); e.preventDefault(); } };
    document.addEventListener('visibilitychange', hide); addEventListener('beforeunload', stay);
    return () => { document.removeEventListener('visibilitychange', hide); removeEventListener('beforeunload', stay); run(); };
  }, []);
  return { st, run, idle: () => !z.busy, plan: () => { setSt((x) => (x === 'Not saved yet' ? x : '')); plan(); } };
}
// Coming back to the page fetches the latest. Nothing is fetched while you're just reading or typing.
export function useFresh(id, saver, take) {
  const at = useRef(Date.now());
  useEffect(() => { const h = async () => { if (document.visibilityState !== 'visible' || Date.now() - at.current < 15000 || !saver.idle()) return; at.current = Date.now(); try { const f = await file(null, { id }); if (saver.idle()) take(f); } catch {} }; addEventListener('focus', h); document.addEventListener('visibilitychange', h); return () => { removeEventListener('focus', h); document.removeEventListener('visibilitychange', h); }; }, []);
}

export function NewFile({ at, onClose }) {
  const { S, act, go, open } = useStore(), [o, setO] = useState({ kind: 'doc', title: '', start: 'blank', ...at.keep }), u = (x) => setO({ ...o, ...x });
  const save = (e) => { e.preventDefault(); const id = uid(); act({ op: 'add', kind: 'file', id, data: { event_id: at.event_id, space_id: at.space_id, ...o } }).then((r) => { if (!r) open({ file: { ...at, keep: o } }); }); go(`/files/${id}`); };
  return <Dialog title="Add a doc or sheet" onClose={onClose} foot={<><Btn kind="quiet" onClick={onClose}>Cancel</Btn><button form="newf" className="btn red big">{o.kind === 'doc' ? 'Add doc' : 'Add sheet'}</button></>}><form id="newf" className="box form" onSubmit={save}>
    <Field group label="What is it?"><div className="size3 two2">{[['doc', 'Doc', 'Plans, notes, scripts'], ['sheet', 'Sheet', 'Budgets, lists, guests']].map(([k, t, l]) => <button key={k} type="button" aria-pressed={o.kind === k} onClick={() => u({ kind: k })}><Tile icon={k} /><span><b>{t}</b><small>{l}</small></span></button>)}</div></Field>
    <Field label="Name"><input className="xl" autoFocus required maxLength={140} value={o.title} onChange={(e) => u({ title: e.target.value })} placeholder={o.kind === 'doc' ? 'What’s it about?' : 'What’s in it?'} /></Field>
    {o.kind === 'sheet' && <Field group label="Start with" hint={o.start === 'blank' ? 'An empty sheet. Add the columns you need.' : `Columns: ${STARTS.find(([k]) => k === o.start)[2].map((c) => c.name).join(', ')}.`}><div className="chips">{STARTS.map(([k, t]) => <button key={k} type="button" className={`chip ${o.start === k ? 'on' : ''}`} onClick={() => u({ start: k })}>{t}</button>)}</div></Field>}
    <p className="quiet">{at.event_id ? 'Everyone who can open this event can open it.' : 'Everyone in this space can open it.'}</p></form></Dialog>;
}

export function FilePage({ id }) {
  const { S, act, go, after } = useStore(), f = S.files.find((x) => x.id === id), [got, setGot] = useState(null), [err, setErr] = useState('');
  const fetchIt = () => { setErr(''); after().then(() => file(null, { id })).then(setGot, (e) => setErr(e.message.startsWith('No conn') ? 'No connection. Try again.' : e.message)); };
  useEffect(() => { if (f) fetchIt(); }, [!!f]);
  useEffect(() => { document.title = f ? f.title || 'Untitled' : 'Cinematy OS'; return () => { document.title = 'Cinematy OS'; }; }, [f?.title]);
  if (!f) return <><Head title="Not here" back={['/', 'Today']} /><Empty>This was deleted, or it isn’t shared with you.</Empty></>;
  const e = S.event[f.event_id], sp = S.spaces[f.space_id], on = e ? { event: e } : { space: sp }, home = e ? `/events/${e.id}` : S.spaceTo(sp), who = S.people.filter((p) => p.id !== S.me.id && S.canOpen(p, on)), P = f.kind === 'sheet' ? Sheet : Doc;
  return <article className={`file ${f.kind}`}><A to={home} className="backlink"><Icon n="back" s={16} />{e?.name || sp.name}</A>
    <Auto kind="file" id={id} field="title" rows={1} label="Name" placeholder="Untitled" className="title" />
    {got ? <P f={f} got={got} who={who} on={on} /> : err ? <Empty act={<Btn kind="line" onClick={fetchIt}>Try again</Btn>}>{err}</Empty> : <div className="opening"><span className="beam" /></div>}
    <div className="file-f"><Sec title="Comments"><Comments kind="file" id={id} on={on} /></Sec><p className="seen"><Icon n="eye" s={16} />{e ? 'Everyone who can open this event can open and change this.' : 'Everyone who can open this space can open and change this.'}</p>
      <Btn kind="quiet" icon="trash" onClick={() => { act({ op: 'remove', kind: 'file', id }, { ok: `${f.kind === 'doc' ? 'Doc' : 'Sheet'} deleted`, undo: { op: 'remove', kind: 'file', id, undo: true } }); go(home); }}>Delete {f.kind}</Btn></div></article>;
}
export const Line = ({ f, st, children }) => { const { S } = useStore(), p = S.person[f.updated_by]; return <div className="file-b"><p aria-live="polite">{st || `Changed ${ago(f.updated_at)}${p ? ` by ${p.id === S.me.id ? 'you' : p.first}` : ''}`}</p><span>{children}</span></div>; };

// What to send: where the change starts, how much goes, and what comes instead.
const cut = (a, b) => { let p = 0, e = 0; const n = Math.min(a.length, b.length); while (p < n && a[p] === b[p]) p++; while (e < n - p && a[a.length - 1 - e] === b[b.length - 1 - e]) e++; return { from: p, cut: a.length - p - e, text: b.slice(p, b.length - e) }; };
function Doc({ f, got, who, on }) {
  const { S, say, open, touch } = useStore(), [v, setV] = useState(got.body), z = useRef({ base: got.body, cur: got.body, rev: got.rev }).current;
  const put = (x) => { z.cur = x; setV(x); };
  const take = (r) => { if (r.rev === z.rev) return; const m = merge(z.base, z.cur, r.body); z.base = r.body; z.rev = r.rev; put(m.text); if (m.clash) say('Someone else changed the same lines. Both versions are kept.'); };
  const saver = useSaver(async () => {
    for (let n = 0; n < 8 && z.cur !== z.base; n++) { const sent = z.cur, r = await file({ op: 'text', id: f.id, rev: z.rev, ...cut(z.base, sent) }); if (r.stale) { take(r); continue; } z.base = sent; z.rev = r.rev; if (r.updated_at) touch(f.id, r.updated_at); return; }
  }, () => z.cur !== z.base);
  useFresh(f.id, saver, take);
  const tag = (id) => file({ op: 'tag', id: f.id, who: id }).catch((e) => say(e.message));
  return <><Line f={f} st={saver.st}><Btn kind="line" icon="clock" onClick={async () => { await saver.run(); open({ versions: f.id, onBack: (r) => { z.base = z.cur = r.body; z.rev = r.rev; setV(r.body); touch(f.id, r.updated_at); } }); }}>Older versions</Btn><Btn kind="line" icon="print" onClick={() => print()}>Save as PDF</Btn></Line>
    <div className="paper"><Rich doc value={v} label="Doc" placeholder="Start writing. Type @ to tag someone." people={who} onTag={tag} onChange={(x) => { put(x); saver.plan(); }} /></div>
    <div className="print-only"><Md text={v} /></div></>;
}

// Every older version is kept as it was. Bringing one back keeps the one it replaces too.
export function Versions({ id, onBack, onClose }) {
  const { S, say } = useStore(), f = S.files.find((x) => x.id === id), [list, setList] = useState(null), [at, setAt] = useState(null), [v, setV] = useState(null), [err, setErr] = useState('');
  useEffect(() => { file(null, { id, history: 1 }).then((r) => { setList(r.versions); if (r.versions[0]) look(r.versions[0].id); }, (e) => setErr(e.message)); }, []);
  const look = (x) => { setAt(x); setV(null); file(null, { id, version: x }).then(setV, (e) => setErr(e.message)); };
  if (!f) return null;
  const when = (t) => { const d = new Date(t); return `${dayMon(iso(d))}, ${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`; };
  return <Dialog wide title="Older versions" onClose={onClose} foot={list && !list.length ? <><span /><Btn kind="dark" onClick={onClose}>Close</Btn></> : <><Btn kind="quiet" onClick={onClose}>Close</Btn>{v && <Btn kind="dark" onClick={async () => { try { onBack(await file({ op: 'restore', id, version: at })); onClose(); say('Brought back. The version it replaced is kept too.'); } catch (e) { setErr(e.message); } }}>Bring this one back</Btn>}</>}>
    {err && <p className="err">{err}</p>}{!list ? !err && <div className="opening"><span className="beam" /></div> : !list.length ? <Empty>No older versions yet. They’re kept as people make changes.</Empty> : <div className="vers"><ul className="box rows">{list.map((x) => <li key={x.id}><button type="button" aria-current={x.id === at ? 'true' : undefined} onClick={() => look(x.id)}><span><b>{when(x.at)}</b><small>{S.person[x.by]?.first || 'Someone who left'}</small></span></button></li>)}</ul><div className="box vers-v">{!v ? <div className="opening"><span className="beam" /></div> : f.kind === 'sheet' ? <SheetLook data={v.data} /> : <Md text={v.body} />}</div></div>}</Dialog>;
}
