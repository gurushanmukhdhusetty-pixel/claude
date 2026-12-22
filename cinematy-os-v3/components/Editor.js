'use client';
// The writing tools: bold, lists, checklists and links, on top of Tiptap. What it hands back is the plain marked text from lib/md.js.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { Extension } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { Slice } from '@tiptap/pm/model';
import StarterKit from '@tiptap/starter-kit';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import { textOf, toDoc, toMd } from '@/lib/md';
import { Icon } from './ui';
import { useStore } from './lib';
import { atName } from './Rich';

const coarse = () => matchMedia('(pointer: coarse)').matches;
const mac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || ''), K = (k) => ` (${mac ? '⌘' : 'Ctrl '}${k})`;
const href = (v) => { const s = v.trim().replace(/\s/g, '%20'); return !s ? '' : /^(https?:|mailto:|tel:)/i.test(s) ? s : /^[^/@]+@[^/@]+\.[a-z]+$/i.test(s) ? 'mailto:' + s : 'https://' + s.replace(/^[a-z]+:\/*/i, ''); };

// Pasted plain text keeps its lists, and copied text pastes nicely anywhere.
const Clip = Extension.create({ name: 'clip', addProseMirrorPlugins() {
  const { schema } = this.editor;
  return [new Plugin({ props: {
    clipboardTextParser: (t) => Slice.maxOpen(schema.nodeFromJSON(toDoc(t)).content),
    clipboardTextSerializer: (s) => textOf({ type: 'doc', content: s.content.toJSON() || [] }),
  } })];
} });
const Names = Extension.create({ name: 'names', addOptions: () => ({ re: () => null }), addProseMirrorPlugins() {
  const { re } = this.options;
  const find = (doc) => { const a = []; if (re()) doc.descendants((n, pos) => { if (n.isText && n.text.includes('@')) for (const m of n.text.matchAll(re())) a.push(Decoration.inline(pos + m.index, pos + m.index + m[0].length, { class: 'at' })); }); return DecorationSet.create(doc, a); };
  return [new Plugin({ state: { init: (_, s) => find(s.doc), apply: (tr, old) => (tr.docChanged ? find(tr.doc) : old) }, props: { decorations(s) { return this.getState(s); } } })];
} });

// Puts in someone else's changes without moving your cursor.
function bring(ed, text) {
  const { state, view } = ed, next = state.schema.nodeFromJSON(toDoc(text)), cuts = []; differ(state.doc, next, 0, cuts);
  if (!cuts.length) return; const tr = state.tr;
  for (const [from, to, slice] of cuts.reverse()) tr.replace(from, to, slice); // from the end, so earlier places stay right
  if (!tr.doc.eq(next)) return void view.dispatch(state.tr.replace(0, state.doc.content.size, next.slice(0)).setMeta('addToHistory', false).setMeta('preventUpdate', true));
  view.dispatch(tr.setMeta('addToHistory', false).setMeta('preventUpdate', true));
}
// Every place where two pages differ, as small as it can be, so the line you are on is left alone.
function differ(a, b, at, cuts) {
  if (a.inlineContent || b.inlineContent) {
    const s = a.content.findDiffStart(b.content); if (s === null) return; let { a: x, b: y } = a.content.findDiffEnd(b.content); const over = s - Math.min(x, y); if (over > 0) { x += over; y += over; }
    return void cuts.push([at + s, at + x, b.slice(s, y)]);
  }
  const n = a.childCount, m = b.childCount; let i = 0, x = n, y = m, p = at, q = 0;
  while (i < x && i < y && a.child(i).eq(b.child(i))) { p += a.child(i).nodeSize; q += b.child(i).nodeSize; i++; }
  while (x > i && y > i && a.child(x - 1).eq(b.child(y - 1))) { x--; y--; }
  const N = x - i, M = y - i; if (!N && !M) return;
  // the longest run of parts both pages share
  const big = N * M > 40000, L = big ? null : Array.from({ length: N + 1 }, () => new Uint16Array(M + 1)); if (L) for (let r = N - 1; r >= 0; r--) for (let c = M - 1; c >= 0; c--) L[r][c] = a.child(i + r).eq(b.child(i + c)) ? L[r + 1][c + 1] + 1 : Math.max(L[r + 1][c], L[r][c + 1]);
  let r = 0, c = 0; while (r < N || c < M) {
    let r2 = r, c2 = c; if (big) { r2 = N; c2 = M; } else while ((r2 < N || c2 < M) && !(r2 < N && c2 < M && L[r2][c2] === L[r2 + 1][c2 + 1] + 1 && a.child(i + r2).eq(b.child(i + c2)))) { if (c2 >= M || (r2 < N && L[r2 + 1][c2] >= L[r2][c2 + 1])) r2++; else c2++; }
    // parts that changed: line them up from the top, and add or remove what is left over
    while (r < r2 && c < c2 && a.child(i + r).sameMarkup(b.child(i + c))) { differ(a.child(i + r), b.child(i + c), p + 1, cuts); p += a.child(i + r++).nodeSize; q += b.child(i + c++).nodeSize; }
    const p0 = p, q0 = q; while (r < r2) p += a.child(i + r++).nodeSize; while (c < c2) q += b.child(i + c++).nodeSize; if (p > p0 || q > q0) cuts.push([p0, p, new Slice(b.content.cut(q0, q), 0, 0)]);
    if (r < N && c < M) { p += a.child(i + r++).nodeSize; q += b.child(i + c++).nodeSize; }
  }
}

export default function Editor({ value, onChange, onBlur, placeholder = '', label, doc, autoFocus, people, onTag }) {
  const { S } = useStore(), last = useRef(value), cb = useRef({}), re = useRef(null), box = useRef(), [on, setOn] = useState(false), [at, setAt] = useState(null), [i, setI] = useState(0);
  re.current = people ? atName(S) : null;
  const hits = useMemo(() => (at ? people.filter((p) => p.first.toLowerCase().startsWith(at.q)).slice(0, 6) : []), [at, people]);
  const look = (ed) => {
    if (!people) return; const { from, empty, $from } = ed.state.selection, t = empty ? $from.parent.textBetween(Math.max(0, $from.parentOffset - 30), $from.parentOffset, '\n', '\n') : '', m = t.match(/(?:^|[\s(])@(\p{L}*)$/u);
    if (!m) return setAt(null); const start = from - m[1].length - 1, c = ed.view.coordsAtPos(start), b = box.current.getBoundingClientRect();
    setI(0); setAt({ q: m[1].toLowerCase(), from: start, to: from, x: Math.min(c.left - b.left, b.width - 210), y: c.bottom + 250 > innerHeight && c.top > 260 ? null : c.bottom - b.top + 6, up: b.bottom - c.top + 6 });
  };
  const ed = useEditor({
    immediatelyRender: true, content: toDoc(value), autofocus: autoFocus ? 'end' : false,
    extensions: [StarterKit.configure({ heading: { levels: [1, 2] }, code: false, codeBlock: false, underline: false, trailingNode: false, link: { openOnClick: false, autolink: true, defaultProtocol: 'https', HTMLAttributes: { rel: 'noreferrer', target: '_blank' } } }),
      TaskList.configure({ HTMLAttributes: { class: 'checks' } }), TaskItem.configure({ nested: true }), Placeholder.configure({ placeholder }), Clip, Names.configure({ re: () => re.current })],
    editorProps: {
      attributes: { class: 'md', role: 'textbox', 'aria-multiline': 'true', 'aria-label': label || placeholder },
      handleKeyDown: (_, e) => cb.current.key(e),
      handleClick: (_, __, e) => { const a = e.target.closest?.('a[href]'); if (a && (e.ctrlKey || e.metaKey)) { open(a.href, '_blank', 'noreferrer'); return true; } return false; },
    },
    onUpdate: ({ editor }) => { last.current = toMd(editor.getJSON()); cb.current.onChange(last.current); cb.current.look(editor); },
    onSelectionUpdate: ({ editor }) => cb.current.look(editor),
  }, []);
  const pick = (p) => { ed.chain().focus().insertContentAt({ from: at.from, to: at.to }, `@${p.first.split(' ')[0]} `).run(); setAt(null); onTag?.(p.id); };
  cb.current = { onChange, look, key: (e) => {
    if (!at || !hits.length) return false;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') setI((i + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length); else if (e.key === 'Enter' || e.key === 'Tab') pick(hits[i]); else if (e.key === 'Escape') setAt(null); else return false;
    e.preventDefault(); return true;
  } };
  useEffect(() => { if (ed && value !== last.current) { last.current = value; bring(ed, value); } }, [value, ed]);
  const keyboard = useKeyboard(on);
  if (!ed) return null;
  const phone = keyboard, bar = { ed, doc, onAt: people && (() => ed.chain().focus().insertContent(/(^|\s)$/.test(ed.state.selection.$from.parent.textBetween(0, ed.state.selection.$from.parentOffset)) ? '@' : ' @').run()) };
  return <div ref={box} className={`rich-in ${phone ? 'kb' : ''}`} onFocus={() => setOn(true)} onBlur={(e) => { if (e.currentTarget.contains(e.relatedTarget)) return; setOn(false); setAt(null); onBlur?.(); }}>
    {doc && <Bar {...bar} />}<EditorContent editor={ed} />{!doc && <Bar {...bar} />}
    {at && hits.length > 0 && !phone && <ul className="at-menu" role="listbox" style={{ left: at.x, ...(at.y === null ? { bottom: at.up } : { top: at.y }) }}>{hits.map((p, n) => <li key={p.id}><button type="button" role="option" aria-selected={n === i} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(p)}><span className="face">{p.code}</span>{p.first}</button></li>)}</ul>}
    {phone && <Keys>{at && hits.length > 0 ? <div className="rb names">{hits.map((p) => <button key={p.id} type="button" className="chip" onPointerDown={(e) => e.preventDefault()} onClick={() => pick(p)}>{p.first}</button>)}</div> : <Bar {...bar} />}</Keys>}
  </div>;
}

// Is the on-screen keyboard up? Then the page you can see is much shorter than the page there is.
function useKeyboard(on) {
  const [up, setUp] = useState(false);
  useEffect(() => { const v = window.visualViewport; if (!on || !v || !coarse()) return setUp(false); const h = () => setUp(document.documentElement.clientHeight - v.height * v.scale > 120); h(); v.addEventListener('resize', h); return () => v.removeEventListener('resize', h); }, [on]);
  return up;
}
// On phones and tablets the tools sit right above the keyboard, over any pop-up.
function Keys({ children }) {
  const r = useRef();
  useLayoutEffect(() => {
    const e = r.current, v = window.visualViewport, put = () => { e.style.top = (v ? v.offsetTop + v.height : innerHeight) - e.offsetHeight + 'px'; e.style.left = (v?.offsetLeft || 0) + 'px'; e.style.width = (v?.width || innerWidth) + 'px'; };
    try { e.showPopover(); } catch {} put();
    v?.addEventListener('resize', put); v?.addEventListener('scroll', put); return () => { v?.removeEventListener('resize', put); v?.removeEventListener('scroll', put); };
  }, []);
  return <div ref={r} popover="manual" className="keys">{children}</div>;
}

function Bar({ ed, doc, onAt }) {
  const [link, setLink] = useState(null), s = useEditorState({ editor: ed, selector: ({ editor: e }) => ({ bold: e.isActive('bold'), italic: e.isActive('italic'), strike: e.isActive('strike'), h1: e.isActive('heading', { level: 1 }), h2: e.isActive('heading', { level: 2 }), ul: e.isActive('bulletList'), ol: e.isActive('orderedList'), ck: e.isActive('taskList'), q: e.isActive('blockquote'), link: e.isActive('link') ? e.getAttributes('link').href : '', undo: e.can().undo(), redo: e.can().redo() }) });
  const run = (f) => f(ed.chain().focus()).run(), B = ({ k, label, on, off, f, n, children }) => <button type="button" data-k={k} aria-label={label} title={label} aria-pressed={on} disabled={off} onPointerDown={(e) => e.preventDefault()} onClick={f || (() => run(k))}>{n ? <Icon n={n} s={18} /> : children}</button>;
  if (link !== null) {
    const save = () => { const u = href(link); setLink(null); if (!u) return s.link ? run((c) => c.extendMarkRange('link').unsetLink()) : ed.commands.focus(); const { empty } = ed.state.selection; if (empty && !s.link) run((c) => c.insertContent([{ type: 'text', text: link.trim(), marks: [{ type: 'link', attrs: { href: u } }] }, { type: 'text', text: ' ' }])); else run((c) => c.extendMarkRange('link').setLink({ href: u }).setTextSelection(ed.state.selection.to)); };
    return <div className="rb linking"><input autoFocus value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste a link" aria-label="Link" inputMode="url" autoCapitalize="none" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setLink(null); ed.commands.focus(); } }} />
      {s.link && <a href={s.link} target="_blank" rel="noreferrer">Open</a>}{s.link && <button type="button" className="w" onPointerDown={(e) => e.preventDefault()} onClick={() => { setLink(null); run((c) => c.extendMarkRange('link').unsetLink()); }}>Remove</button>}<button type="button" className="w go" onPointerDown={(e) => e.preventDefault()} onClick={save}>Done</button></div>;
  }
  return <div className="rb" role="toolbar" aria-label="Formatting">
    <B label={'Bold' + K('B')} on={s.bold} f={() => run((c) => c.toggleBold())}><b>B</b></B><B label={'Italic' + K('I')} on={s.italic} f={() => run((c) => c.toggleItalic())}><i>I</i></B>
    {doc && <B label="Big heading" on={s.h1} f={() => run((c) => c.toggleHeading({ level: 1 }))}><span className="hh">H</span></B>}<B label={doc ? 'Small heading' : 'Heading'} on={doc ? s.h2 : s.h1 || s.h2} f={() => run((c) => (!doc && s.h1 ? c.setParagraph() : c.toggleHeading({ level: 2 })))}><span className={doc ? 'hh sm' : 'hh'}>H</span></B><i className="sp1" />
    <B label="Bullets" n="ul" on={s.ul} f={() => run((c) => c.toggleBulletList())} /><B label="Numbers" n="ol" on={s.ol} f={() => run((c) => c.toggleOrderedList())} /><B label="Checklist" n="ck" on={s.ck} f={() => run((c) => c.toggleTaskList())} />{doc && <B label="Quote" n="quote" on={s.q} f={() => run((c) => c.toggleBlockquote())} />}<i className="sp1" />
    <B label="Link" n="link" on={!!s.link} f={() => setLink(s.link || '')} />{onAt && <B label="Tag someone" f={onAt}><span className="aa">@</span></B>}
    {doc && <><i className="sp1" /><B label={'Undo' + K('Z')} n="undo" off={!s.undo} f={() => run((c) => c.undo())} /><B label="Redo" n="redo" off={!s.redo} f={() => run((c) => c.redo())} /></>}</div>;
}
