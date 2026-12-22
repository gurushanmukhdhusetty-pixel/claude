'use client';
// Formatted text. Md shows it. Rich is the box you write it in: the words show at once, the writing tools arrive a moment later.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from './lib';
import { toDoc } from '@/lib/md';

const TAG = { bold: 'strong', italic: 'em', strike: 's' };
export const atName = (S) => { const a = S.people.map((p) => p.first.split(' ')[0]); return a.length ? new RegExp(`@(?:${[...new Set(a)].map((x) => x.replace(/[^\p{L}\p{N}]/gu, '\\$&')).join('|')})(?![\\p{L}])`, 'gu') : null; };
function Txt({ n, at }) {
  let x = n.text; if (at && x.includes('@')) x = x.split(new RegExp(`(${at.source})`, 'u')).map((p, i) => (i % 2 ? <b key={i} className="at">{p}</b> : p));
  for (const m of [...(n.marks || [])].reverse()) { const T = TAG[m.type]; x = T ? <T>{x}</T> : <a href={m.attrs.href} target="_blank" rel="noreferrer">{x}</a>; }
  return x;
}
const Kids = ({ n, at }) => n.content?.map((x, i) => <Block key={i} n={x} at={at} />) ?? null;
function Block({ n, at }) {
  const k = <Kids n={n} at={at} />;
  switch (n.type) {
    case 'text': return <Txt n={n} at={at} />;
    case 'hardBreak': return <br />;
    case 'heading': return n.attrs.level === 1 ? <h3>{k}</h3> : <h4>{k}</h4>;
    case 'bulletList': return <ul>{k}</ul>;
    case 'orderedList': return <ol start={n.attrs?.start}>{k}</ol>;
    case 'taskList': return <ul className="checks">{k}</ul>;
    case 'taskItem': return <li data-checked={!!n.attrs.checked}><i className="ck" role="img" aria-label={n.attrs.checked ? 'Done' : 'Not done'} /><div>{k}</div></li>;
    case 'listItem': return <li>{k}</li>;
    case 'blockquote': return <blockquote>{k}</blockquote>;
    case 'horizontalRule': return <hr />;
    default: return <p>{n.content ? k : <br />}</p>;
  }
}
export function Md({ text, className = '' }) {
  const { S } = useStore(), doc = useMemo(() => toDoc(text), [text]), at = useMemo(() => atName(S), [S.people]);
  return <div className={`md ${className}`}><Kids n={doc} at={at} /></div>;
}

let Tools = null;
export const warm = () => import('./Editor').then((m) => (Tools = m.default));
// If the tools can't load (a bad connection), it is still a box you can type in.
const Basic = ({ value, onChange, onBlur, label, placeholder }) => <textarea className="rich-t" rows={4} value={value} aria-label={label} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />;
export function Rich({ rows = 2, doc, ...p }) {
  const [T, setT] = useState(() => Tools), want = useRef(false);
  useEffect(() => { let on = true; if (!T) warm().then((x) => on && setT(() => x), () => on && setT(() => Basic)); return () => { on = false; }; }, []);
  return <div className={`rich ${doc ? 'doc' : ''}`} style={{ '--rows': rows }}>{T ? <T {...p} doc={doc} autoFocus={want.current || p.autoFocus} /> : <div className="rich-in" onPointerDown={() => { want.current = true; }}>{p.value ? <Md text={p.value} /> : <div className="md"><p className="ph">{p.placeholder}</p></div>}</div>}</div>;
}
