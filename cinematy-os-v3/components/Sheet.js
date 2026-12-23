'use client';
// A sheet: a grid on laptops and tablets, a card for every row on phones.
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useStore, plural } from './lib';
import { uid } from './guess';
import { Btn, Dialog, Empty, Face, Field, Icon, IconBtn } from './ui';
import { Select } from './Select';
import { MAX, SIGNS, TYPES, apply, clean, csv, inverse, numeric, show, total, value } from '@/lib/sheet';
import { Line, file, useFresh, useSaver } from './Files';

const sid = () => uid().slice(0, 8), W = { text: 200, number: 110, money: 130, date: 138, person: 150, pick: 146, tick: 92, calc: 134 };
const coarse = () => matchMedia('(pointer: coarse)').matches, isUid = (v) => /^[0-9a-f]{8}-[0-9a-f-]{27}$/.test(v);
const useNames = () => { const { S } = useStore(); return useMemo(() => (v) => S.person[v]?.first || (isUid(v) ? 'Someone' : ''), [S.people]); };
const useMedia = (q) => { const [on, set] = useState(() => matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), h = () => set(m.matches); m.addEventListener('change', h); return () => m.removeEventListener('change', h); }, [q]); return on; };
const usePop = () => { const [v, set] = useState(null), [out, setOut] = useState(false), t = useRef(); return { v, out, open: (x) => { clearTimeout(t.current); setOut(false); set(x); }, close: () => { setOut(true); t.current = setTimeout(() => { set(null); setOut(false); }, 180); } }; };

function Val({ c, v, name }) {
  if (c.type === 'tick') return <span className={`stick ${v === true ? 'on' : ''}`}><Icon n="check" s={11} /></span>;
  if (v === '' || v === undefined) return null;
  if (c.type === 'pick') return <em>{v}</em>;
  if (c.type === 'person') return <span className="who">{isUid(v) && <Face id={v} s={20} />}{name(v) || v}</span>;
  return show(c, v, name);
}
const Row = memo(function Row({ r, n, cols, sel, edit, name, on }) {
  const d = { cols };
  return <div role="row" className="gr" aria-rowindex={n + 2}><button type="button" className="gn" tabIndex={-1} aria-label={`Open row ${n + 1}`} title="Open this row" onClick={() => on.current.open(r.id)}><span>{n + 1}</span><Icon n="edit" s={14} /></button>
    {cols.map((c) => { const v = value(d, r, c), here = sel === c.id; return <div key={c.id} role="gridcell" id={`c-${r.id}-${c.id}`} aria-selected={here} className={`gc ${numeric(c.type) ? 'num' : ''} t-${c.type} ${here ? 'here' : ''}`} onMouseDown={(e) => { if (!(here && edit !== null)) { e.preventDefault(); on.current.pick(r.id, c.id, here); } }} onDoubleClick={() => on.current.edit(r.id, c.id)}>{here && edit !== null ? <Edit c={c} v={v} first={edit} done={on.current.done} /> : <span className="gv"><Val c={c} v={v} name={name} /></span>}</div>; })}</div>;
});
// The box you type in. Enter goes down, Tab goes right, Escape changes nothing.
function Edit({ c, v, first, done }) {
  const { S } = useStore(), el = useRef(), over = useRef(false), out = (x, move) => { if (!over.current) { over.current = true; done(x, move); } };
  const free = !['pick', 'person', 'date'].includes(c.type), start = first !== true ? first : c.type === 'date' && !/^\d{4}-/.test(v) ? '' : String(v ?? '');
  useEffect(() => { const e = el.current; if (!e) return; e.focus({ preventScroll: true }); if (free) e.setSelectionRange(e.value.length, e.value.length); else try { e.showPicker?.(); } catch {} return () => { if (!over.current && free) out(e.value); }; }, []);
  const keys = (e) => { if (e.nativeEvent.isComposing) return; e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); out(null); } else if (e.key === 'Tab') { e.preventDefault(); out(e.target.value, e.shiftKey ? 'left' : 'right'); } else if (e.key === 'Enter' && !e.shiftKey && !e.altKey) { e.preventDefault(); out(e.target.value, 'down'); } };
  const p = { ref: el, defaultValue: start, 'aria-label': c.name, onKeyDown: keys, onBlur: (e) => out(e.target.value) };
  const q = { defaultValue: start, 'aria-label': c.name, now: true, onShut: () => out(null) };
  if (c.type === 'pick') return <Select {...q} onChange={(e) => out(e.target.value)}><option value="" />{[...new Set([...(c.opts || []), v].filter(Boolean))].map((x) => <option key={x}>{x}</option>)}</Select>;
  if (c.type === 'person') return <Select {...q} onChange={(e) => out(e.target.value)}><option value="" />{v && !S.person[v] && <option value={v}>{isUid(v) ? 'Someone' : v}</option>}{S.people.map((x) => <option key={x.id} value={x.id} data-face={x.id}>{x.first}</option>)}</Select>;
  if (c.type === 'date') return <input type="date" {...p} />;
  return <textarea rows={1} {...p} inputMode={numeric(c.type) ? 'decimal' : undefined} />;
}

export default function Sheet({ f, got, on: where }) {
  const { S, say, open, touch } = useStore(), name = useNames(), phone = useMedia('(max-width: 699px)');
  const z = useRef({ data: got.data, rev: got.rev, queue: [], undo: [], redo: [] }).current, [d, setD] = useState(got.data), [tick, setTick] = useState(0);
  const [sort, setSort] = useState(''), [filters, setFilters] = useState([]), [find, setFind] = useState(''), [sel, setSel] = useState(null), [edit, setEdit] = useState(null), grid = useRef(), row = usePop(), col = usePop();
  const put = (x) => { z.data = x; setD(x); };
  const take = (r) => { if (r.rev === z.rev) return; z.rev = r.rev; put(apply(r.data, z.queue)); setTick((n) => n + 1); };
  const saver = useSaver(async () => {
    while (z.queue.length) { const sent = z.queue.slice(0, 2000); z.queue = z.queue.slice(2000); let r; try { r = await file({ op: 'sheet', id: f.id, rev: z.rev, steps: sent }); } catch (e) { z.queue = [...sent, ...z.queue]; throw e; } z.rev = r.rev; if (r.data) { put(apply(r.data, z.queue)); setTick((n) => n + 1); } touch(f.id, r.updated_at); }
  }, () => z.queue.length > 0);
  useFresh(f.id, saver, take);
  const run = (steps, from) => { if (!steps.length) return; const back = inverse(z.data, steps); if (!from) { z.undo.push(back); z.undo = z.undo.slice(-100); z.redo = []; } else z[from].push(back); put(apply(z.data, steps)); z.queue.push(...steps); saver.plan(); };
  const undo = () => { const s = z.undo.pop(); if (s) run(s, 'redo'); }, redo = () => { const s = z.redo.pop(); if (s) run(s, 'undo'); };
  // Columns that didn't change stay the same object, so only rows that changed are drawn again.
  const was = useRef(d.cols), cols = was.current = was.current.length === d.cols.length && was.current.every((c, i) => c === d.cols[i]) ? was.current : d.cols;

  // The order is worked out when you sort, not while you type, so a row never jumps away from you.
  const order = useMemo(() => {
    const words = find.toLowerCase().trim(), by = {}; for (const x of filters) (by[x.c] ??= []).push(x.v);
    let a = d.rows.filter((r) => Object.entries(by).every(([c, vs]) => { const k = d.cols.find((x) => x.id === c); return !k || vs.includes(k.type === 'tick' ? String(r.c[c] === true) : String(r.c[c] ?? '')); }) && (!words || d.cols.some((c) => show(c, value(d, r, c), name).toLowerCase().includes(words))));
    const [c, dir] = sort.split('|'), k = d.cols.find((x) => x.id === c);
    if (k) { const key = (r) => { const v = value(d, r, k); return k.type === 'person' ? name(v) || v : k.type === 'tick' ? (v === true ? 0 : 1) : v; }; a = a.map((r) => [key(r), r]).sort(([x], [y]) => (x === '' || y === '' ? (x === '') - (y === '') : (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en', { numeric: true })) * (dir === 'd' ? -1 : 1))).map(([, r]) => r); }
    return a.map((r) => r.id);
  }, [sort, filters, find, d.rows.length, cols, tick, name]);
  const byId = useMemo(() => new Map(d.rows.map((r) => [r.id, r])), [d.rows]), rows = order.map((i) => byId.get(i)).filter(Boolean), some = rows.length < d.rows.length;

  const full = () => d.rows.length >= MAX.rows && (say(`A sheet holds ${MAX.rows} rows. Start a second one for the rest.`), true);
  const addRow = () => { if (full()) return; const id = sid(); setFilters([]); setFind(''); run([{ t: 'row', id }]); if (phone) row.open(id); else { const c = cols[0].id; setSel({ r: id, c }); setEdit(coarse() ? true : null); setTimeout(() => grid.current?.focus({ preventScroll: true })); } };
  const set = (r, c, v) => { const k = cols.find((x) => x.id === c), x = byId.get(r)?.c[c] ?? '', y = clean(k.type, v); if (y !== x && !(y === false && x === '')) run([{ t: 'cell', r, c, v: y }]); };
  const step = (move, wrap) => { const i = rows.findIndex((r) => r.id === sel.r), j = cols.findIndex((c) => c.id === sel.c); let x = i + (move === 'down' ? 1 : move === 'up' ? -1 : 0), y = j + (move === 'right' ? 1 : move === 'left' ? -1 : 0); if (wrap && y >= cols.length && rows[x + 1]) { x++; y = 0; } if (wrap && y < 0 && x > 0) { x--; y = cols.length - 1; } if (rows[x] && cols[y]) setSel({ r: rows[x].id, c: cols[y].id }); };
  const begin = (r, c, first = true) => { const k = cols.find((x) => x.id === c); setSel({ r, c }); if (k.type === 'tick') set(r, c, byId.get(r).c[c] !== true); else if (k.type !== 'calc') setEdit(first); };
  const on = useRef(); on.current = {
    open: (id) => { setEdit(null); row.open(id); },
    pick: (r, c, here) => { const k = cols.find((x) => x.id === c); grid.current.focus({ preventScroll: true }); setEdit(null); if (k.type === 'tick' || here || coarse()) begin(r, c); else setSel({ r, c }); },
    edit: (r, c) => { if (cols.find((x) => x.id === c).type !== 'tick') begin(r, c); },
    done: (v, move) => { if (grid.current?.contains(document.activeElement)) grid.current.focus({ preventScroll: true }); if (v !== null) set(sel.r, sel.c, v); setEdit(null); if (move) { step(move, true); } setTimeout(() => { if (document.activeElement === document.body) grid.current?.focus({ preventScroll: true }); }); },
  };
  useEffect(() => { if (sel) document.getElementById(`c-${sel.r}-${sel.c}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [sel]);
  const keys = (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey) { const k = e.key.toLowerCase(); if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (k === 'y') { e.preventDefault(); redo(); } return; }
    if (!sel || edit !== null || e.target !== grid.current) return; const k = cols.find((c) => c.id === sel.c), go = { ArrowDown: 'down', ArrowUp: 'up', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
    if (go) { e.preventDefault(); step(go); } else if (e.key === 'Tab') { const last = rows.at(-1)?.id === sel.r && cols.at(-1).id === sel.c, first = rows[0]?.id === sel.r && cols[0].id === sel.c; if (e.shiftKey ? !first : !last) { e.preventDefault(); step(e.shiftKey ? 'left' : 'right', true); } } else if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); begin(sel.r, sel.c); } else if (e.key === 'Escape') setSel(null); else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); if (k.type !== 'calc') set(sel.r, sel.c, ''); } else if (e.key === ' ' && k.type === 'tick') { e.preventDefault(); begin(sel.r, sel.c); } else if (e.key.length === 1 && !e.altKey && k.type !== 'tick') { e.preventDefault(); begin(sel.r, sel.c, ['pick', 'person', 'date'].includes(k.type) ? true : e.key); }
  };
  const copy = (e) => { if (!sel || edit !== null || document.activeElement !== grid.current) return; const c = cols.find((x) => x.id === sel.c), v = value(d, byId.get(sel.r), c); e.preventDefault(); e.clipboardData.setData('text/plain', typeof v === 'number' ? String(v) : show(c, v, name)); };
  // Cells copied from Excel or Google Sheets fill the grid from the chosen cell, and add rows if they need to.
  const paste = (e) => {
    if (!sel || edit !== null || document.activeElement !== grid.current) return; e.preventDefault(); const t = table(e.clipboardData.getData('text/plain')), i = rows.findIndex((r) => r.id === sel.r), j = cols.findIndex((c) => c.id === sel.c), steps = []; let room = MAX.rows - d.rows.length, lost = 0;
    const fit = (c, v) => (c.type === 'person' ? S.people.find((p) => [p.first, p.name].some((x) => x.toLowerCase() === v.trim().toLowerCase()))?.id || v : v);
    t.forEach((line, n) => { const r = rows[i + n], cells = line.slice(0, cols.length - j).map((v, m) => [cols[j + m], v]).filter(([c]) => c.type !== 'calc'); if (r) for (const [c, v] of cells) steps.push({ t: 'cell', r: r.id, c: c.id, v: fit(c, v) }); else if (room-- > 0) steps.push({ t: 'row', id: sid(), c: Object.fromEntries(cells.map(([c, v]) => [c.id, fit(c, v)])) }); else lost++; });
    run(steps); if (lost) say(`${plural(lost, 'row')} didn’t fit. A sheet holds ${MAX.rows}.`); else if (Math.max(...t.map((l) => l.length)) > cols.length - j) say('Some columns didn’t fit. Add columns first, then paste again.');
  };
  // Browsers hand copy and paste to the page, not to the grid, so the page listens.
  const clip = useRef(); clip.current = { copy, paste };
  useEffect(() => { const c = (e) => clip.current.copy(e), v = (e) => clip.current.paste(e); document.addEventListener('copy', c); document.addEventListener('paste', v); return () => { document.removeEventListener('copy', c); document.removeEventListener('paste', v); }; }, []);
  const save = () => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv(d, rows, (v) => S.person[v]?.name || name(v))], { type: 'text/csv;charset=utf-8' })), download: `${(f.title || 'Sheet').replace(/[\\/:*?"<>|]/g, '')}.csv` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const choices = cols.filter((c) => ['pick', 'person', 'tick'].includes(c.type)).map((c) => [c, c.type === 'tick' ? [['true', 'Ticked'], ['false', 'Not ticked']] : [...new Set([...(c.opts || []), ...d.rows.map((r) => r.c[c.id])].filter(Boolean))].map((v) => [v, c.type === 'person' ? name(v) || v : v])]).filter(([, a]) => a.length);
  const label = (x) => { const [c, a] = choices.find(([k]) => k.id === x.c) || []; return c && `${c.name}: ${a.find(([v]) => v === x.v)?.[1] ?? x.v}`; }, ways = (c) => (numeric(c.type) ? ['low to high', 'high to low'] : c.type === 'date' ? ['oldest first', 'newest first'] : c.type === 'tick' ? ['ticked first', 'ticked last'] : ['A to Z', 'Z to A']);
  const sums = cols.map((c) => [c, total(d, rows, c)]), said = (c, v) => (c.type === 'tick' ? `${v} of ${rows.length}` : show(c, v)), tpl = `46px ${cols.map((c, i) => { const w = i ? W[c.type] : Math.max(W[c.type], 210); return `minmax(${w}px, ${c.type === 'tick' ? w + 'px' : w + 'fr'})`; }).join(' ')} 48px`, wide = 94 + cols.reduce((n, c, i) => n + (i ? W[c.type] : Math.max(W[c.type], 210)), 0);
  return <><Line f={f} st={saver.st}><Btn kind="line" icon="clock" onClick={async () => { await saver.run(); open({ versions: f.id, onBack: (r) => { z.queue = []; z.undo = []; z.redo = []; z.rev = r.rev; put(r.data); setTick((n) => n + 1); touch(f.id, r.updated_at); } }); }}>Older versions</Btn><Btn kind="line" icon="down" onClick={save}>{phone ? 'Download' : 'Download for Excel'}</Btn></Line>
    <div className="sheet-b"><span className="ur"><IconBtn n="undo" label="Undo" disabled={!z.undo.length} onClick={undo} /><IconBtn n="redo" label="Redo" disabled={!z.redo.length} onClick={redo} /></span>
      <label className="find-in"><Icon n="search" s={16} /><input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find" aria-label="Find in this sheet" /></label>
      <Select bare={!sort} className={`chip ${sort ? 'on' : ''}`} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort"><option value="">{sort ? 'Don’t sort' : 'Sort'}</option>{cols.map((c) => <optgroup key={c.id} label={c.name}>{ways(c).map((w, i) => <option key={w} value={`${c.id}|${i ? 'd' : 'a'}`}>{c.name}, {w}</option>)}</optgroup>)}</Select>
      {choices.length > 0 && <Select bare className="chip" value="" aria-label="Filter" onChange={(e) => { const [c, ...v] = e.target.value.split('|'), x = { c, v: v.join('|') }; setFilters((a) => (a.some((y) => y.c === x.c && y.v === x.v) ? a : [...a, x])); }}><option value="">Filter</option>{choices.map(([c, a]) => <optgroup key={c.id} label={c.name}>{a.map(([v, t]) => <option key={v} value={`${c.id}|${v}`}>{t}</option>)}</optgroup>)}</Select>}
      {filters.map((x) => label(x) && <button key={x.c + x.v} type="button" className="chip on" aria-label={`Remove filter ${label(x)}`} onClick={() => setFilters(filters.filter((y) => y !== x))}>{label(x)}<Icon n="x" s={13} /></button>)}
      {phone && <button type="button" className="chip" onClick={() => col.open({ list: true })}>Columns</button>}{some && <small>{rows.length} of {d.rows.length} rows</small>}</div>
    {phone ? <Cards {...{ rows, cols, d, name, sums, said, set, open: row.open }} /> : <div className="grid-w"><div ref={grid} className="grid" role="grid" aria-label={f.title || 'Sheet'} aria-rowcount={rows.length + 1} aria-activedescendant={sel ? `c-${sel.r}-${sel.c}` : undefined} tabIndex={0} style={{ '--tpl': tpl, '--wide': wide + 'px' }} onKeyDown={keys} onFocus={(e) => { if (e.target === grid.current && !sel && rows[0] && grid.current.matches(':focus-visible')) setSel({ r: rows[0].id, c: cols[0].id }); }}>
      <div role="row" className="gr gh" aria-rowindex={1}><span />{cols.map((c) => <button key={c.id} type="button" role="columnheader" tabIndex={-1} className={numeric(c.type) ? 'num' : `t-${c.type}`} title="Change this column" onClick={() => { setEdit(null); col.open({ id: c.id }); }}><span>{c.name}</span>{sort.startsWith(c.id + '|') && <Icon n={sort.endsWith('d') ? 'down1' : 'up1'} s={13} />}</button>)}<button type="button" tabIndex={-1} className="gplus" aria-label="Add a column" title="Add a column" onClick={() => col.open({ fresh: true })}><Icon n="plus" s={17} /></button></div>
      {rows.map((r, n) => <Row key={r.id} r={r} n={n} cols={cols} name={name} on={on} sel={sel?.r === r.id ? sel.c : null} edit={sel?.r === r.id ? edit : null} />)}
      {!rows.length && <p className="quiet none">{some ? 'Nothing matches.' : 'No rows yet.'}</p>}
      {rows.length > 0 && sums.some(([, v]) => v !== null) && <div className="gr gt" role="row"><span />{sums.map(([c, v]) => <span key={c.id} className={numeric(c.type) ? 'num' : `t-${c.type}`}>{v !== null && <>{numeric(c.type) && <small>{c.total === 'avg' ? 'Average' : 'Total'}</small>}{said(c, v)}</>}</span>)}<span /></div>}
    </div></div>}
    {phone ? <button type="button" className="fab" onClick={addRow}><Icon n="plus" s={21} />Add row</button> : <div className="grid-f"><Btn kind="quiet" icon="plus" onClick={addRow}>Add row</Btn><Btn kind="quiet" icon="plus" onClick={() => col.open({ fresh: true })}>Add column</Btn></div>}
    {row.v && byId.get(row.v) && <RowBox key={row.v} {...{ r: byId.get(row.v), d, cols, name, set, where, out: row.out, say }} n={rows.findIndex((r) => r.id === row.v)} rows={rows} go={row.open} onClose={row.close} onDelete={() => { run([{ t: 'rowx', r: row.v }]); setSel(null); row.close(); say('Row deleted. Undo is above the sheet.'); }} />}
    {col.v && <ColBox key={col.v.id || (col.v.list ? 'list' : 'new')} at={col.v} {...{ d, cols, name, run, S, say }} out={col.out} open={col.open} onClose={col.close} />}</>;
}
// Cells copied out of a spreadsheet: tabs between columns, quotes around anything with a line break.
function table(t) {
  const out = [[]]; let cell = '', q = false; t = t.replace(/\r\n?/g, '\n').replace(/\n$/, '');
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"' && !cell && /"(\t|\n|$)/.test(t.slice(i + 1))) q = true; else if (c === '\t') { out.at(-1).push(cell); cell = ''; } else if (c === '\n') { out.at(-1).push(cell); cell = ''; out.push([]); } else cell += c; }
  out.at(-1).push(cell); return out;
}

function Cards({ rows, cols, d, name, sums, said, set, open }) {
  const tick = cols.find((c) => c.type === 'tick'), shown = sums.filter(([, v]) => v !== null);
  if (!rows.length) return <Empty>{d.rows.length ? 'Nothing matches.' : 'No rows yet.'}</Empty>;
  return <>{shown.length > 0 && <dl className="box sums">{shown.map(([c, v]) => <div key={c.id}><dt>{c.name}{c.total === 'avg' && ', average'}</dt><dd>{said(c, v)}</dd></div>)}</dl>}
    <ul className="cards">{rows.map((r) => { const [h, ...rest] = cols, t = show(h, value(d, r, h), name), more = rest.filter((c) => c !== tick).map((c) => [c, value(d, r, c)]).filter(([, v]) => v !== '' && v !== undefined).slice(0, 5); return <li key={r.id} className="box"><button type="button" onClick={() => open(r.id)}><b className={t ? '' : 'nobody'}>{t || 'Empty row'}</b>{more.length > 0 && <span>{more.map(([c, v]) => <span key={c.id}><small>{c.name}</small>{show(c, v, name) || (v === true ? 'Yes' : '')}</span>)}</span>}</button>{tick && h !== tick && <button type="button" role="checkbox" aria-checked={r.c[tick.id] === true} aria-label={`${tick.name}: ${t}`} onClick={() => set(r.id, tick.id, r.c[tick.id] !== true)}><span className={`stick ${r.c[tick.id] === true ? 'on' : ''}`}><Icon n="check" s={13} /></span><small>{tick.name}</small></button>}</li>; })}</ul></>;
}
// One row, written out in full.
function RowBox({ r, d, cols, name, set, n, rows, go, out, onClose, onDelete }) {
  const { S } = useStore(), t = show(cols[0], value(d, r, cols[0]), name);
  const One = (c) => { const v = value(d, r, c), p = { 'aria-label': c.name };
    if (c.type === 'calc') return <p className="calc">{show(c, v) || '—'}</p>;
    if (c.type === 'tick') return <button type="button" className="switch" role="switch" aria-checked={v === true} onClick={() => set(r.id, c.id, v !== true)}><i />{v === true ? 'Yes' : 'No'}</button>;
    if (c.type === 'pick') return <Select {...p} value={v} onChange={(e) => set(r.id, c.id, e.target.value)}><option value="" />{[...new Set([...(c.opts || []), v].filter(Boolean))].map((x) => <option key={x}>{x}</option>)}</Select>;
    if (c.type === 'person') return <Select {...p} value={v} onChange={(e) => set(r.id, c.id, e.target.value)}><option value="" />{v && !S.person[v] && <option value={v}>{isUid(v) ? 'Someone' : v}</option>}{S.people.map((x) => <option key={x.id} value={x.id} data-face={x.id}>{x.first}</option>)}</Select>;
    return <Box c={c} v={v} save={(x) => set(r.id, c.id, x)} />; };
  return <Dialog out={out} title={t || `Row ${n + 1}`} onClose={onClose} foot={<><Btn kind="quiet" icon="trash" onClick={onDelete}>Delete</Btn><span className="pn"><IconBtn n="prev" label="Row before" disabled={!rows[n - 1]} onClick={() => go(rows[n - 1].id)} /><IconBtn n="next" label="Row after" disabled={!rows[n + 1]} onClick={() => go(rows[n + 1].id)} /></span><Btn kind="dark" onClick={onClose}>Close</Btn></>}><div className="box form">{cols.map((c) => <Field key={c.id} group={['tick', 'calc'].includes(c.type)} label={c.name}>{One(c)}</Field>)}</div></Dialog>;
}
function Box({ c, v, save }) {
  const [x, setX] = useState(v), cur = useRef(v), base = useRef(v), z = useRef(); z.current = () => { if (cur.current !== base.current) { base.current = cur.current; save(cur.current); } };
  const put = (y) => { cur.current = y; setX(y); };
  useEffect(() => { if (v !== base.current && cur.current === base.current) { base.current = v; put(v); } }, [v]); useEffect(() => () => z.current(), []);
  const link = typeof x === 'string' && x.trim().match(/^https?:\/\/\S+$/)?.[0], tel = /phone|mobile|whatsapp/i.test(c.name) && String(x).replace(/\D/g, '').length >= 10 && String(x).replace(/[^\d+]/g, ''), p = { value: x, 'aria-label': c.name, onChange: (e) => put(e.target.value), onBlur: () => z.current() };
  if (c.type === 'date' && (!x || /^\d{4}-\d\d-\d\d$/.test(x))) return <input type="date" {...p} />;
  return <>{c.type === 'text' ? <textarea rows={1} {...p} inputMode={/phone|mobile/i.test(c.name) ? 'tel' : undefined} /> : <input inputMode={numeric(c.type) ? 'decimal' : undefined} {...p} />}{link && <a className="out" href={link} target="_blank" rel="noreferrer">Open link</a>}{tel && <a className="out" href={`tel:${tel}`}>Call</a>}</>;
}

// Add a column, or change one.
function ColBox({ at, d, cols, name, run, S, out, open, onClose, say }) {
  const c = cols.find((x) => x.id === at.id), nums = cols.filter((x) => numeric(x.type) && x.id !== at.id);
  const [o, setO] = useState({ name: '', type: 'text', opts: [], op: 'x', a: nums[0]?.id || '', b: nums[1]?.id || nums[0]?.id || '', as: 'money', total: 'sum', ...c }), [list, setList] = useState((c?.opts || []).join('\n')), u = (x) => setO({ ...o, ...x });
  if (at.list) return <Dialog out={out} title="Columns" onClose={onClose} foot={<><span /><Btn kind="dark" icon="plus" onClick={() => open({ fresh: true })}>Add a column</Btn></>}><ul className="box rows">{cols.map((x) => <li key={x.id}><button type="button" onClick={() => open({ id: x.id })}><span><b>{x.name}</b><small>{TYPES.find(([k]) => k === x.type)[1]}</small></span><Icon n="next" s={16} /></button></li>)}</ul></Dialog>;
  if (at.id && !c) return null;
  const i = cols.indexOf(c), save = (e) => {
    e.preventDefault(); const x = { name: o.name.trim(), type: o.type, total: o.total, ...(o.type === 'pick' ? { opts: list.split(/\n|,/) } : {}), ...(o.type === 'calc' ? { a: o.a, op: o.op, b: o.b, as: o.as } : {}) };
    if (!c) { if (cols.length >= MAX.cols) return say(`A sheet holds ${MAX.cols} columns.`); run([{ t: 'col', col: { id: sid(), ...x } }]); return onClose(); }
    // People are kept by who they are, so turning them into words (or back) needs their names.
    const cells = c.type !== x.type && (c.type === 'person' || x.type === 'person') ? d.rows.filter((r) => r.c[c.id]).map((r) => ({ t: 'cell', r: r.id, c: c.id, v: c.type === 'person' ? name(r.c[c.id]) || r.c[c.id] : S.people.find((p) => [p.first, p.name].some((y) => y.toLowerCase() === String(r.c[c.id]).toLowerCase()))?.id || r.c[c.id] })) : [];
    const set = { t: 'colset', c: c.id, set: x }; run(c.type === 'person' ? [...cells, set] : [set, ...cells]); onClose();
  };
  const Pick = ({ k, l }) => <Field label={l}><Select value={o[k]} required onChange={(e) => u({ [k]: e.target.value })}><option value="" disabled>Pick a column</option>{nums.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>;
  return <Dialog out={out} title={c ? 'Change column' : 'Add a column'} onClose={onClose} foot={<>{c && cols.length > 1 ? <Btn kind="quiet" icon="trash" onClick={() => { run([{ t: 'colx', c: c.id }]); onClose(); say('Column deleted. Undo is above the sheet.'); }}>Delete</Btn> : <span />}<button form="colf" className="btn red big">{c ? 'Save' : 'Add column'}</button></>}><form id="colf" className="box form" onSubmit={save}>
    <Field label="Name"><input autoFocus={!c} required maxLength={60} value={o.name} onChange={(e) => u({ name: e.target.value })} placeholder="Example: Price" /></Field>
    <Field group label="What goes in it?"><div className="chips">{TYPES.map(([k, t]) => <button key={k} type="button" aria-pressed={o.type === k} className={`chip ${o.type === k ? 'on' : ''}`} onClick={() => u({ type: k })}>{t}</button>)}</div></Field>
    {o.type === 'pick' && <Field label="Choices" hint="One on each line."><textarea rows={4} value={list} onChange={(e) => setList(e.target.value)} placeholder={'To do\nDone'} /></Field>}
    {o.type === 'calc' && (nums.length ? <><div className="calc3">{Pick({ k: 'a', l: 'Take' })}<Field label="And"><Select value={o.op} onChange={(e) => u({ op: e.target.value })}>{SIGNS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</Select></Field>{Pick({ k: 'b', l: 'With' })}</div><Field group label="Show it as"><div className="chips">{[['money', '₹ Amount'], ['number', 'Number']].map(([k, t]) => <button key={k} type="button" className={`chip ${o.as === k ? 'on' : ''}`} onClick={() => u({ as: k })}>{t}</button>)}</div></Field></> : <p className="quiet">Add a number or ₹ column first. Then this one can multiply or add them.</p>)}
    {numeric(o.type) && <Field group label="At the bottom, show"><div className="chips">{[['sum', 'Total'], ['avg', 'Average'], ['none', 'Nothing']].map(([k, t]) => <button key={k} type="button" className={`chip ${(o.total || 'sum') === k ? 'on' : ''}`} onClick={() => u({ total: k })}>{t}</button>)}</div></Field>}
    {c && cols.length > 1 && <Field group label="Move it"><div className="chips"><button type="button" className="chip" disabled={!i} onClick={() => run([{ t: 'colmove', c: c.id, by: -1 }])}><Icon n="prev" s={14} />Left</button><button type="button" className="chip" disabled={i === cols.length - 1} onClick={() => run([{ t: 'colmove', c: c.id, by: 1 }])}>Right<Icon n="next" s={14} /></button></div></Field>}</form></Dialog>;
}
// A sheet you can only look at, for older versions.
export function SheetLook({ data }) {
  const name = useNames(), cols = data?.cols || [];
  return <div className="look"><table><thead><tr>{cols.map((c) => <th key={c.id} className={numeric(c.type) ? 'num' : ''}>{c.name}</th>)}</tr></thead><tbody>{(data?.rows || []).map((r) => <tr key={r.id}>{cols.map((c) => <td key={c.id} className={numeric(c.type) ? 'num' : ''}>{show(c, value(data, r, c), name)}</td>)}</tr>)}</tbody></table></div>;
}
