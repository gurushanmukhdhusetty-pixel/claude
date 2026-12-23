'use client';
// Every list you choose from. It looks the same on every phone and laptop: a sheet from the bottom on a phone, a small card under the box on a laptop.
// Written like a normal <select> with <option>s. A real one stays underneath, so forms and values work as they always did.
import { Children, isValidElement, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Face, Icon, IconBtn, usePull } from './ui';

const text = (c) => Children.toArray(c).filter((x) => typeof x !== 'object').join('');
// data-face: a person. data-icon: an event or a space. data-sub: a second, quieter line.
const read = (kids, group = '') => Children.toArray(kids).flatMap((o) => (!isValidElement(o) ? [] : o.type === 'optgroup' ? read(o.props.children, o.props.label) : o.type === 'option' ? [{ v: String(o.props.value ?? text(o.props.children)), t: text(o.props.children), group, off: o.props.disabled, face: o.props['data-face'], icon: o.props['data-icon'], sub: o.props['data-sub'] }] : read(o.props.children, group)));

// bare: the empty choice is only a prompt, so it isn't listed. now: open straight away. onShut: closed without choosing.
export function Select({ children, className = '', bare, now, title, onShut, ...p }) {
  const sel = useRef(), btn = useRef(), [m, setM] = useState(null), [out, setOut] = useState(false), t = useRef(), rows = m ? read(children).filter((o) => !o.off && !(bare && !o.v)) : [];
  const open = () => { clearTimeout(t.current); const b = btn.current, f = b.closest('label, .field'); setOut(false); setM({ value: sel.current.value, at: b.getBoundingClientRect(), title: title || f?.querySelector(':scope > span')?.firstChild?.textContent || p['aria-label'] || 'Choose one' }); };
  const shut = (v) => { setOut(true); t.current = setTimeout(() => { setM(null); setOut(false); }, 170); const s = sel.current; if (v === undefined || v === s.value) return onShut?.(); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, v); s.dispatchEvent(new Event('change', { bubbles: true })); };
  useEffect(() => { if (now) open(); return () => clearTimeout(t.current); }, []);
  return <div className={`pick ${/\bchip\b/.test(className) ? 'small' : ''}`}><button ref={btn} type="button" className="pick-b" disabled={p.disabled} aria-haspopup="listbox" aria-expanded={!!m && !out} aria-label={p['aria-label']} onClick={open} />
    <select {...p} aria-label={undefined} ref={sel} className={className} tabIndex={-1} aria-hidden="true">{children}</select>
    {m && createPortal(<Menu {...m} rows={rows} out={out} onPick={shut} />, document.body)}</div>;
}

function Menu({ title, rows, value, at, out, onPick }) {
  const r = useRef(), phone = innerWidth < 700, pull = usePull(r, () => onPick()), word = useRef(['', 0]);
  useLayoutEffect(() => {
    const d = r.current, h = document.documentElement, mine = !h.classList.contains('held'); d.showModal();
    if (mine) { h.style.setProperty('--sb', innerWidth - h.clientWidth + 'px'); h.classList.add('held'); }
    if (!phone) {
      const w = Math.min(380, Math.max(at.width, 268)), under = innerHeight - at.bottom - 14, over = at.top - 14; d.style.width = w + 'px'; d.style.left = Math.max(10, Math.min(at.left, innerWidth - w - 10)) + 'px';
      const up = under < Math.min(d.scrollHeight, 300) && over > under; d.style.maxHeight = Math.min(400, up ? over : under) + 'px'; d.style[up ? 'bottom' : 'top'] = (up ? innerHeight - at.top : at.bottom) + 6 + 'px'; d.classList.toggle('up', up);
    }
    const on = d.querySelector('[aria-selected=true]') || d.querySelector('[role=option]'); on?.scrollIntoView({ block: 'center' }); on?.focus({ preventScroll: true });
    return () => { d.close(); if (mine) h.classList.remove('held'); };
  }, []);
  const keys = (e) => {
    e.stopPropagation(); const a = [...r.current.querySelectorAll('[role=option]')], i = a.indexOf(document.activeElement), go = (n) => { e.preventDefault(); a[Math.max(0, Math.min(a.length - 1, n))]?.focus(); };
    if (e.key === 'ArrowDown') go(i + 1); else if (e.key === 'ArrowUp') go(i - 1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(a.length - 1); else if (e.key === 'Tab') { e.preventDefault(); onPick(); }
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey) { word.current = [e.timeStamp - word.current[1] < 700 ? word.current[0] + e.key.toLowerCase() : e.key.toLowerCase(), e.timeStamp]; const n = a.findIndex((x) => x.dataset.t.toLowerCase().startsWith(word.current[0])); if (n >= 0) go(n); }
  };
  const quiet = (e) => e.stopPropagation(), faces = rows.some((o) => o.face), groups = []; for (const o of rows) { if (groups.at(-1)?.[0] !== o.group) groups.push([o.group, []]); groups.at(-1)[1].push(o); }
  return <dialog ref={r} className={`menu ${out ? 'bye' : ''}`} aria-label={title} onCancel={(e) => { e.preventDefault(); quiet(e); onPick(); }} onKeyDown={keys} onClick={quiet} onPointerDown={quiet} onMouseDown={(e) => { quiet(e); if (e.target === r.current) onPick(); }}>
    {phone && <div className="dlg-h" {...pull}><h2>{title}</h2><IconBtn n="x" label="Close" onClick={() => onPick()} /></div>}
    <div className="menu-b" role="listbox" aria-label={title}>{groups.map(([g, a], i) => <div key={i} role="group" aria-label={g || undefined}>{g && <p>{g}</p>}<div>{a.map((o) => <button key={o.v} type="button" role="option" aria-selected={o.v === value} data-v={o.v} data-t={o.t} onClick={() => onPick(o.v)}>
      {faces ? <Face id={o.face} s={phone ? 34 : 26} /> : o.icon && <Icon n={o.icon} s={20} />}<span><b>{o.t || 'Empty'}</b>{o.sub && <small>{o.sub}</small>}</span>{o.v === value && <Icon n="check" s={18} />}</button>)}</div></div>)}</div></dialog>;
}
