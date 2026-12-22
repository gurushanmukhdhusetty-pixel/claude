// Formatted text is kept as plain text with a few marks (**bold**, - bullet), so everything written before still reads the same,
// search still works, and two people's changes can be joined line by line.
// toDoc: text to editor blocks. toMd: editor blocks to text. plain: just the words.
const text = (t, marks) => ({ type: 'text', text: t, ...(marks.length ? { marks } : {}) });
const URL_ = /^https?:\/\/[^\s<>]+/;
const PAIRS = [['**', 'bold'], ['~~', 'strike'], ['*', 'italic']];
const safe = (u) => /^(https?:|mailto:|tel:)/i.test(u);

function inline(s, marks = []) {
  const out = []; let buf = '';
  const flush = () => { if (buf) out.push(text(buf, marks)); buf = ''; };
  // Where a mark closes: not escaped, and right after a letter rather than a space.
  const close = (m, from) => {
    for (let i = from; i < s.length; i++) {
      if (s[i] === '\\') { i++; continue; }
      if (m === '*' && s.startsWith('**', i)) { const e = s.indexOf('**', i + 2); if (e < 0) return s[i - 1] !== ' ' && i > from ? i : -1; if (s.startsWith('***', i) && i > from) return i; i = e + 1; continue; }
      if (s.startsWith(m, i) && i > from && !/\s/.test(s[i - 1])) return m === '**' && s[i + 2] === '*' ? i + 1 : i;
    }
    return -1;
  };
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c === '\\' && /[\\*~[\]#>+\-.•)_`]/.test(s[i + 1] || '')) { buf += s[i + 1]; i += 2; continue; }
    if (c === 'h' && !marks.some((m) => m.type === 'link') && !/[\p{L}\p{N}]/u.test(s[i - 1] || '')) {
      const m = s.slice(i).match(URL_);
      if (m) { const u = m[0].replace(/(\*\*|~~|\*)+$/, '').replace(/[.,;:!?)\]}'"]+$/, ''); flush(); out.push(text(u, [...marks, { type: 'link', attrs: { href: u } }])); i += u.length; continue; }
    }
    if (c === '[') {
      const m = s.slice(i).match(/^\[((?:\\.|[^\\\]])+)\]\((\S+?)\)/);
      if (m && safe(m[2])) { flush(); out.push(...inline(m[1], [...marks, { type: 'link', attrs: { href: m[2] } }])); i += m[0].length; continue; }
    }
    const p = PAIRS.find(([m]) => s.startsWith(m, i));
    if (p && s[i + p[0].length] && !/\s/.test(s[i + p[0].length]) && !marks.some((m) => m.type === p[1])) {
      const e = close(p[0], i + p[0].length);
      if (e > 0) { flush(); out.push(...inline(s.slice(i + p[0].length, e), [...marks, { type: p[1] }])); i = e + p[0].length; continue; }
    }
    buf += c; i++;
  }
  flush(); return out;
}
const para = (lines) => { const c = lines.flatMap((l, i) => [...(i ? [{ type: 'hardBreak' }] : []), ...inline(l)]); return { type: 'paragraph', ...(c.length ? { content: c } : {}) }; };
const ITEM = /^(\s*)(?:[-*•] \[([ xX])\]|([-*•+])|(\d{1,4})[.)])(?:\s+(.*)|)$/;
const isItem = (l) => { const m = l.match(ITEM); return m && (m[5] !== undefined || !m[1]) && !/^\s*-{3,}\s*$/.test(l) ? m : null; };
const kindOf = (m) => (m[2] !== undefined ? 'taskList' : m[3] ? 'bulletList' : 'orderedList');
const HEAD = /^(#{1,6})\s+(\S.*)$/, RULE = /^-{3,}$/;

function blocks(lines) {
  const out = []; let i = 0, gap = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { gap++; i++; continue; }
    if (out.length) for (let n = Math.floor((gap - 1) / 2); n > 0; n--) out.push({ type: 'paragraph' });
    gap = 0; let m;
    if (RULE.test(l.trim())) { out.push({ type: 'horizontalRule' }); i++; continue; }
    if ((m = l.match(HEAD))) { const c = inline(m[2].trim()); out.push({ type: 'heading', attrs: { level: Math.min(2, m[1].length) }, content: c }); i++; continue; }
    if (/^>( |$)/.test(l)) { const q = []; while (i < lines.length && /^>( |$)/.test(lines[i])) q.push(lines[i++].replace(/^> ?/, '')); const c = blocks(q); out.push({ type: 'blockquote', content: c.length ? c : [{ type: 'paragraph' }] }); continue; }
    if (isItem(l)) { const a = []; while (i < lines.length && lines[i].trim() && (isItem(lines[i]) || /^\s+\S/.test(lines[i]))) a.push(lines[i++]); out.push(...lists(a)); continue; }
    const p = []; while (i < lines.length && lines[i].trim() && !isItem(lines[i]) && !HEAD.test(lines[i]) && !/^>( |$)/.test(lines[i]) && !RULE.test(lines[i].trim())) p.push(lines[i++].trim());
    out.push(para(p));
  }
  return out;
}
function lists(lines) {
  const out = []; let i = 0;
  while (i < lines.length) {
    const m = isItem(lines[i]), kind = kindOf(m), depth = m[1].length, list = { type: kind, ...(kind === 'orderedList' ? { attrs: { start: +m[4] } } : {}), content: [] };
    while (i < lines.length) {
      const n = isItem(lines[i]); if (!n || n[1].length > depth + 1 || (n[1].length < depth && out.length + list.content.length === 0) || kindOf(n) !== kind) break;
      const own = [n[5] ?? '']; i++; const kids = [];
      while (i < lines.length) { const k = isItem(lines[i]); if (k ? k[1].length <= depth + 1 : false) break; if (!k && !kids.length) own.push(lines[i].trim()); else kids.push(k ? lines[i] : lines[i]); i++; }
      list.content.push({ type: kind === 'taskList' ? 'taskItem' : 'listItem', ...(kind === 'taskList' ? { attrs: { checked: /x/i.test(n[2]) } } : {}), content: [para(own), ...(kids.length ? lists(kids) : [])] });
    }
    out.push(list);
  }
  return out;
}
export const toDoc = (md) => { const c = blocks(String(md ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, '  ').split('\n')); return { type: 'doc', content: c.length ? c : [{ type: 'paragraph' }] }; };

const esc = (s) => s.replace(/[\\*[\]]|~~/g, (x) => (x === '~~' ? '\\~\\~' : '\\' + x));
const start = (s) => s.replace(/^(\s*)(#{1,6}(?=\s)|[-+•](?=\s|$)|>(?=\s|$)|-{3,}\s*$)/, '$1\\$2').replace(/^(\s*\d{1,4})([.)])(?=\s|$)/, '$1\\$2');
const ORDER = ['link', 'bold', 'strike', 'italic'], SIGN = { bold: '**', strike: '~~', italic: '*' };
function marked(nodes) {
  // Neighbours that share a mark are wrapped once, from the outside in. Spaces move outside the mark.
  const go = (a, left) => {
    if (!left.length) return a.map((n) => esc(n.text)).join('');
    const [k, ...rest] = left; let s = '';
    for (let i = 0; i < a.length;) {
      const m = a[i].marks?.find((x) => x.type === k), same = (n) => { const y = n.marks?.find((x) => x.type === k); return !!y === !!m && y?.attrs?.href === m?.attrs?.href; };
      let j = i; while (j < a.length && same(a[j])) j++;
      const part = a.slice(i, j), all = part.map((n) => n.text).join('');
      if (!m || !all.trim()) s += go(part, rest);
      else if (k === 'link') { const h = m.attrs.href.replace(/\)/g, '%29').replace(/\s/g, '%20'), bare = all === m.attrs.href && URL_.exec(all)?.[0] === all && !/[.,;:!?)\]}'"*~]$/.test(all) && !part.some((n) => n.marks.length > 1) && !/^\S/.test(a[j]?.text || '') && !/[\p{L}\p{N}]$/u.test(a[i - 1]?.text || ''); s += bare ? all : `[${go(part, rest)}](${h})`; }
      else { const [, a1, , z1] = all.match(/^(\s*)([\s\S]*?)(\s*)$/), cut = part.map((n) => ({ ...n })); cut[0].text = cut[0].text.replace(/^\s+/, ''); cut.at(-1).text = cut.at(-1).text.replace(/\s+$/, ''); s += a1 + SIGN[k] + go(cut.filter((n) => n.text), rest) + SIGN[k] + z1; }
      i = j;
    }
    return s;
  };
  return go(nodes, ORDER);
}
const rows = (node) => { const out = [[]]; for (const n of node.content || []) n.type === 'hardBreak' ? out.push([]) : n.type === 'text' && out.at(-1).push(n); return out.map((r) => start(marked(r)).trim()); };
function block(n) {
  if (n.type === 'paragraph') return rows(n).filter((l, i, a) => l || a.length === 1).join('\n');
  if (n.type === 'heading') return '#'.repeat(Math.min(2, n.attrs?.level || 1)) + ' ' + marked((n.content || []).filter((x) => x.type === 'text')).trim();
  if (n.type === 'horizontalRule') return '---';
  if (n.type === 'blockquote') return many(n.content).split('\n').map((l) => (l ? '> ' + l : '>')).join('\n');
  if (/List$/.test(n.type)) return (n.content || []).map((it, i) => {
    const sign = n.type === 'taskList' ? `- [${it.attrs?.checked ? 'x' : ' '}] ` : n.type === 'orderedList' ? `${(n.attrs?.start ?? 1) + i}. ` : '- ', pad = '   ', own = [], kids = [];
    for (const c of it.content || []) if (/List$/.test(c.type)) kids.push(block(c)); else own.push(...block(c).split('\n').filter((l, j) => l || (!j && !own.length)));
    return [sign + (own[0] || ''), ...own.slice(1).map((l) => pad + l), ...kids.flatMap((k) => k.split('\n').map((l) => pad + l))].join('\n');
  }).join('\n');
  return n.content ? many(n.content) : '';
}
const many = (a) => (a || []).map(block).join('\n\n');
export const toMd = (doc) => many(doc?.content).replace(/^\n+|\s+$/g, '');
export const plain = (md) => { const f = (n) => (n.type === 'text' ? n.text : n.type === 'hardBreak' ? ' ' : (n.content || []).map(f).join('') + (n.type === 'paragraph' || n.type === 'heading' ? ' ' : '')); return f(toDoc(md)).replace(/\s+/g, ' ').trim(); };

// Two people changed the same text. Take both changes; where they touch the same lines, keep both versions.
export function merge(base, mine, theirs) {
  if (mine === theirs || theirs === base) return { text: mine, clash: false };
  if (mine === base) return { text: theirs, clash: false };
  const B = base.split('\n'), diff = (X) => {
    let p = 0; while (p < B.length && p < X.length && B[p] === X[p]) p++;
    let q = 0; while (q < B.length - p && q < X.length - p && B[B.length - 1 - q] === X[X.length - 1 - q]) q++;
    const b = B.slice(p, B.length - q), x = X.slice(p, X.length - q), n = b.length, m = x.length;
    if (n * m > 2.5e7) return [[p, p + n, x]];
    const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = b[i] === x[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && b[i] === x[j]) { i++; j++; continue; }
      const i0 = i, j0 = j; while ((i < n || j < m) && !(i < n && j < m && b[i] === x[j])) j < m && (i >= n || L[i][j + 1] >= L[i + 1][j]) ? j++ : i++;
      out.push([p + i0, p + i, x.slice(j0, j)]);
    }
    return out;
  };
  const a = diff(mine.split('\n')), c = diff(theirs.split('\n')), out = []; let at = 0, clash = false;
  while (a.length || c.length) {
    const f = !c.length || (a.length && a[0][0] <= c[0][0]) ? a : c, o = f === a ? c : a, one = f.shift(), both = [one];
    let end = one[1]; const other = [];
    for (;;) { if (o.length && (o[0][0] < end || o[0][0] === one[0])) { const y = o.shift(); other.push(y); end = Math.max(end, y[1]); } else if (f.length && other.length && f[0][0] < end) { const y = f.shift(); both.push(y); end = Math.max(end, y[1]); } else break; }
    out.push(...B.slice(at, one[0]));
    const side = (list) => { const r = []; let k = one[0]; for (const [s, e, x] of list) { r.push(...B.slice(k, s), ...x); k = e; } r.push(...B.slice(k, end)); return r; };
    if (!other.length) out.push(...one[2]);
    else { const t = side(f === a ? other : both), m = side(f === a ? both : other); if (t.join('\n') === m.join('\n')) out.push(...t); else { clash = true; out.push(...t, ...(t.some((l) => l.trim()) && m.some((l) => l.trim()) && !t.every((l) => isItem(l)) ? [''] : []), ...m); } }
    at = end;
  }
  out.push(...B.slice(at)); return { text: out.join('\n'), clash };
}

// The same words with simple marks, for short previews and for pasting into WhatsApp.
const flat = (n) => (n.content || []).map((x) => (x.type === 'hardBreak' ? '\n' : x.text || '')).join('');
export const textOf = (doc, gap = '\n') => {
  const f = (n, pad = '') => (n.type === 'horizontalRule' ? '———' : n.type === 'text' ? n.text : /List$/.test(n.type) ? n.content.map((it, i) => { const [a, ...b] = it.content || []; return [pad + (n.type === 'taskList' ? (it.attrs?.checked ? '☑ ' : '☐ ') : n.type === 'orderedList' ? `${(n.attrs?.start ?? 1) + i}. ` : '• ') + flat(a || {}).replace(/\n/g, '\n' + pad + '   '), ...b.map((x) => f(x, pad + '   '))].join('\n'); }).join('\n')
    : n.type === 'paragraph' || n.type === 'heading' ? pad + flat(n) : (n.content || []).map((x) => f(x, pad)).join(gap));
  return f(doc);
};
export const asText = (md) => (/[*~\\[\]#>-]/.test(md) ? textOf(toDoc(md)).replace(/\n{2,}/g, '\n') : md);
