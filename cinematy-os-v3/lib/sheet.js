// Sheets: a list of columns and a list of rows. Each change is a small step, so two people in the same sheet don't undo each other.
// The screen and the server run the same steps.
export const TYPES = [['text', 'Text'], ['number', 'Number'], ['money', '₹ Amount'], ['date', 'Date'], ['person', 'Person'], ['pick', 'Dropdown'], ['tick', 'Tick box'], ['calc', 'Calculation']];
export const MAX = { rows: 1000, cols: 30 };
export const SIGNS = [['x', '×'], ['+', '+'], ['-', '−'], ['/', '÷']];
export const numeric = (t) => ['number', 'money', 'calc'].includes(t);
const str = (v, n) => String(v ?? '').replace(/\r\n?/g, '\n').slice(0, n);
export const num = (v) => { if (typeof v === 'number') return Number.isFinite(v) ? v : null; const s = String(v ?? '').replace(/[₹,\s]|rs\.?/gi, ''), m = s.match(/^(-?\d*\.?\d+)(l|lakh|lakhs|k|cr)?$/i); return m && s ? +m[1] * ({ l: 1e5, lakh: 1e5, lakhs: 1e5, k: 1e3, cr: 1e7 }[m[2]?.toLowerCase()] || 1) : null; };
const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
export function day(v) {
  const s = String(v ?? '').trim(); let m, y, a, b;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) [y, a, b] = [+m[1], +m[2], +m[3]];
  else if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/))) [b, a, y] = [+m[1], +m[2], +m[3]];
  else if ((m = s.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})$/i))) [b, a, y] = [+m[1], MON.indexOf(m[2].toLowerCase()) + 1, +m[3]];
  else return null;
  if (y < 100) y += 2000; const d = new Date(Date.UTC(y, a - 1, b));
  return a && d.getUTCMonth() === a - 1 && d.getUTCDate() === b ? d.toISOString().slice(0, 10) : null;
}
// What a cell keeps. Something that doesn't fit the column, like "TBC" under an amount, stays as it was written.
export function clean(type, v) {
  if (v === null || v === undefined || v === '') return '';
  if (type === 'tick') return v === true || /^(true|yes|y|1|✓|done)$/i.test(String(v));
  if (type === 'calc') return '';
  const s = str(v, 2000);
  if (type === 'number' || type === 'money') { const n = num(v); return n === null ? s.trim() : n; }
  if (type === 'date') return day(s) || s.trim();
  if (type === 'pick') return s.trim().slice(0, 60);
  return s;
}
const isId = (v) => typeof v === 'string' && /^[\w-]{1,40}$/.test(v) && !['__proto__', 'constructor', 'prototype'].includes(v);
const opts = (a) => [...new Set((Array.isArray(a) ? a : []).map((x) => str(x, 60).trim()).filter(Boolean))].slice(0, 30);
const typeOk = (t) => TYPES.some(([k]) => k === t);
function column(x, cols) {
  const o = { id: x.id, name: str(x.name, 60).trim() || 'Untitled', type: typeOk(x.type) ? x.type : 'text' };
  if (o.type === 'pick') o.opts = opts(x.opts);
  if (o.type === 'calc') Object.assign(o, { a: isId(x.a) ? x.a : '', op: SIGNS.some(([k]) => k === x.op) ? x.op : 'x', b: isId(x.b) ? x.b : '', as: x.as === 'number' ? 'number' : 'money' });
  if (['sum', 'avg', 'none'].includes(x.total)) o.total = x.total;
  return o;
}
// Runs the steps on a copy. Steps about something that is already gone are skipped.
export function apply(data, steps) {
  const d = { cols: [...(data?.cols || [])], rows: [...(data?.rows || [])] }, at = (a, id) => a.findIndex((x) => x.id === id);
  const put = (a, x, s) => { const i = s.after ? at(a, s.after) + 1 : Number.isInteger(s.at) ? s.at : a.length; a.splice(Math.max(0, Math.min(a.length, i || (s.after ? a.length : i))), 0, x); };
  for (const s of steps) {
    if (s.t === 'cell') { const i = at(d.rows, s.r), c = d.cols.find((x) => x.id === s.c); if (i < 0 || !c) continue; const v = clean(c.type, s.v), n = { ...d.rows[i].c }; if (v === '' || v === false) delete n[s.c]; else n[s.c] = v; d.rows[i] = { ...d.rows[i], c: n }; }
    else if (s.t === 'row') { if (!isId(s.id) || at(d.rows, s.id) >= 0 || d.rows.length >= MAX.rows) continue; const c = {}; for (const k of d.cols) { const v = clean(k.type, s.c?.[k.id]); if (v !== '' && v !== false) c[k.id] = v; } put(d.rows, { id: s.id, c }, s); }
    else if (s.t === 'rowx') d.rows = d.rows.filter((r) => r.id !== s.r);
    else if (s.t === 'col') {
      if (!isId(s.col?.id) || at(d.cols, s.col.id) >= 0 || d.cols.length >= MAX.cols) continue;
      const k = column(s.col, d.cols); put(d.cols, k, s);
      if (s.cells) d.rows = d.rows.map((r) => { const v = clean(k.type, s.cells[r.id]); return v === '' || v === false ? r : { ...r, c: { ...r.c, [k.id]: v } }; });
    } else if (s.t === 'colset') {
      const i = at(d.cols, s.c); if (i < 0) continue; const old = d.cols[i], k = column({ ...old, ...s.set, id: old.id }, d.cols);
      if (k.type !== old.type) {
        if (k.type === 'pick' && !k.opts.length) k.opts = opts(d.rows.map((r) => r.c[k.id]).filter((v) => v !== undefined && v !== true));
        if (k.type !== 'calc') d.rows = d.rows.map((r) => { if (!(k.id in r.c)) return r; const v = clean(k.type, r.c[k.id] === true && k.type !== 'tick' ? 'Yes' : r.c[k.id]), c = { ...r.c }; if (v === '' || v === false) delete c[k.id]; else c[k.id] = v; return { ...r, c }; });
      }
      d.cols[i] = k;
    } else if (s.t === 'colx') { if (d.cols.length < 2) continue; d.cols = d.cols.filter((c) => c.id !== s.c); d.rows = d.rows.map((r) => { if (!(s.c in r.c)) return r; const c = { ...r.c }; delete c[s.c]; return { ...r, c }; }); }
    else if (s.t === 'colmove' || s.t === 'rowmove') { const a = s.t === 'colmove' ? d.cols : d.rows, i = at(a, s.t === 'colmove' ? s.c : s.r), j = i + (s.by < 0 ? -1 : 1); if (i >= 0 && a[j]) [a[i], a[j]] = [a[j], a[i]]; }
  }
  return d;
}
// The steps that take these steps back.
export function inverse(data, steps) {
  const out = []; let d = data;
  for (const s of steps) {
    const r = d.rows.findIndex((x) => x.id === (s.r || s.id)), c = d.cols.findIndex((x) => x.id === (s.c || s.col?.id));
    if (s.t === 'cell' && r >= 0) out.unshift({ t: 'cell', r: s.r, c: s.c, v: d.rows[r].c[s.c] ?? '' });
    else if (s.t === 'row' && r < 0) out.unshift({ t: 'rowx', r: s.id });
    else if (s.t === 'rowx' && r >= 0) out.unshift({ t: 'row', id: s.r, at: r, c: d.rows[r].c });
    else if (s.t === 'col' && c < 0) out.unshift({ t: 'colx', c: s.col.id });
    else if (s.t === 'colx' && c >= 0) out.unshift({ t: 'col', col: d.cols[c], at: c, cells: Object.fromEntries(d.rows.filter((x) => s.c in x.c).map((x) => [x.id, x.c[s.c]])) });
    else if (s.t === 'colset' && c >= 0) out.unshift({ t: 'colset', c: s.c, set: { opts: [], ...d.cols[c] } }, ...(s.set.type && s.set.type !== d.cols[c].type ? d.rows.filter((x) => s.c in x.c).map((x) => ({ t: 'cell', r: x.id, c: s.c, v: x.c[s.c] })) : []));
    else if (s.t === 'colmove' || s.t === 'rowmove') { const i = s.t === 'colmove' ? c : r; if (i >= 0 && (s.t === 'colmove' ? d.cols : d.rows)[i + (s.by < 0 ? -1 : 1)]) out.unshift({ ...s, by: -s.by }); }
    d = apply(d, [s]);
  }
  return out;
}
export function value(d, r, c, deep = 0) {
  if (c.type !== 'calc') return r.c[c.id] ?? '';
  const get = (id) => { const k = d.cols.find((x) => x.id === id); return k && numeric(k.type) && deep < 5 ? num(value(d, r, k, deep + 1)) : null; }, a = get(c.a), b = get(c.b);
  if (a === null && b === null) return '';
  if (c.op === '+') return (a ?? 0) + (b ?? 0); if (c.op === '-') return (a ?? 0) - (b ?? 0);
  if (a === null || b === null || (c.op === '/' && !b)) return '';
  return c.op === '/' ? a / b : a * b;
}
export const total = (d, rows, c) => { const a = rows.map((r) => value(d, r, c)); if (c.type === 'tick') return a.filter((v) => v === true).length; if (!numeric(c.type) || c.total === 'none') return null; const n = a.filter((v) => typeof v === 'number'), s = n.reduce((x, y) => x + y, 0); return !n.length ? null : c.total === 'avg' ? s / n.length : s; };
const f = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
export const isMoney = (c) => c.type === 'money' || (c.type === 'calc' && c.as !== 'number');
export const show = (c, v, name = () => '') => (v === '' || v === null || v === undefined ? '' : typeof v === 'number' && numeric(c.type) ? (v < 0 ? '−' : '') + (isMoney(c) ? '₹' : '') + f.format(Math.abs(v)) : c.type === 'tick' ? (v === true ? 'Yes' : '') : c.type === 'person' ? name(v) || v : c.type === 'date' && /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(v + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : String(v));
// For Excel and Google Sheets. Text that looks like a formula is kept as text.
export function csv(d, rows, name) {
  const q = (s) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s), text = (s) => q(/^[=+\-@\t]/.test(s) ? "'" + s : s);
  const cell = (r, c) => { const v = value(d, r, c); return typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : c.type === 'date' ? text(String(v)) : text(show(c, v, name)); };
  return '\ufeff' + [d.cols.map((c) => text(c.name)), ...rows.map((r) => d.cols.map((c) => cell(r, c)))].map((r) => r.join(',')).join('\r\n');
}
// What a new sheet starts with. Only column names, never made-up rows.
const S = (...cols) => cols.map(([name, type = 'text', x]) => ({ name, type, ...x }));
export const STARTS = [
  ['blank', 'Blank', S(['Name'], ['Notes'])],
  ['budget', 'Budget', S(['Item'], ['Quantity', 'number', { total: 'none' }], ['Price', 'money', { total: 'none' }], ['Total', 'calc', { a: 1, op: 'x', b: 2 }], ['Paid', 'tick'], ['Notes'])],
  ['sponsors', 'Sponsor list', S(['Company'], ['Contact'], ['Phone'], ['Asked for', 'money'], ['Status', 'pick', { opts: ['To contact', 'Contacted', 'Interested', 'Yes', 'No'] }], ['Who’s on it', 'person'], ['Next step', 'date'])],
  ['guests', 'Guest list', S(['Name'], ['Phone'], ['College or company'], ['Coming', 'pick', { opts: ['Invited', 'Yes', 'No', 'Maybe'] }], ['Arrived', 'tick'])],
];
export function starter(kind, id) {
  const [, , cols] = STARTS.find(([k]) => k === kind) || STARTS[0], ids = cols.map(id);
  return apply(null, [...cols.map((c, i) => ({ t: 'col', col: { ...c, id: ids[i], ...(c.type === 'calc' ? { a: ids[c.a], b: ids[c.b] } : {}) } })), ...[0, 1, 2].map(() => ({ t: 'row', id: id() }))]);
}
