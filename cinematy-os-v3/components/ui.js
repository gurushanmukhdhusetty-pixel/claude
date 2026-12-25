'use client';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore, useKept, by, ago, dayMon, daysTo, host, hour, iso, today, D, mon, sortTasks, plural, updateText, left } from './lib';
import { flow, Flow } from './motion';
import { uid } from './guess';
import { LEAVES, LETTERS, STEMS } from './logo';
import { Md, Rich } from './Rich';
import { Select } from './Select';
import { asText, merge, plain } from '@/lib/md';

const I = {
  more: 'M5 7h14M5 12h14M5 17h9', out: 'M14 5H6v14h8M10 12h10M17 8.500l3.500 3.500-3.500 3.500',
  today: 'M12 3v2M12 19v2M5 5l1.5 1.5M17.5 17.5L19 19M3 12h2M19 12h2M5 19l1.5-1.5M17.5 6.5L19 5M12 8a4 4 0 100 8 4 4 0 000-8',
  events: 'M4 7a2 2 0 012-2h12a2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2zM4 10h16M8 3v4M16 3v4',
  content: 'M4 7a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2zM10.5 9.2v5.6l4.6-2.8z',
  spaces: 'M4 5.5A1.5 1.5 0 015.500 4h3A1.5 1.500 0 0110 5.500v3A1.500 1.500 0 018.500 10h-3A1.500 1.500 0 014 8.500zM14 5.500A1.500 1.500 0 0115.500 4h3A1.500 1.500 0 0120 5.500v3a1.500 1.500 0 01-1.500 1.500h-3A1.500 1.500 0 0114 8.500zM4 15.500A1.500 1.500 0 015.500 14h3a1.500 1.500 0 011.500 1.500v3A1.500 1.500 0 018.500 20h-3A1.500 1.500 0 014 18.500zM14 15.500a1.500 1.500 0 011.500-1.500h3a1.500 1.500 0 011.500 1.500v3a1.500 1.500 0 01-1.500 1.500h-3a1.500 1.500 0 01-1.500-1.500z',
  people: 'M9 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM2.500 20c0-3.300 2.900-5.500 6.500-5.500s6.500 2.200 6.500 5.500M16 4.300a3.500 3.500 0 010 6.400M18 14.900c2.100.8 3.500 2.600 3.500 5.100',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12.500l4.500 4.500L19 7.500',
  bell: 'M6.500 16.500V11a5.500 5.500 0 0111 0v5.500l1.500 1.700H5zM10 20.700a2.200 2.200 0 004 0', meet: 'M3.500 8A1.500 1.500 0 015 6.500h8.500A1.500 1.500 0 0115 8v8a1.500 1.500 0 01-1.500 1.500H5A1.500 1.500 0 013.500 16zM15 10.800l5.500-3v8.400l-5.500-3', send: 'M20.500 3.500L10.500 13.500M20.500 3.500L14 20.500l-3.500-7-7-3.500z',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3', back: 'M19 12H5M11 6l-6 6 6 6', next: 'M9 6l6 6-6 6', prev: 'M15 6l-6 6 6 6', go: 'M5 12h14M13 6l6 6-6 6',
  link: 'M10 14a4 4 0 006 .4l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-6-.4l-3 3a4 4 0 005.700 5.700l1-1', note: 'M6 4h8l4 4v12H6zM14 4v4h4M9 13h6M9 16.500h4',
  chat: 'M4 6a2 2 0 012-2h12a2 2 0 012 2v8a2 2 0 01-2 2h-7l-5 4v-4a2 2 0 01-2-2z', copy: 'M9 9h10v11H9zM5 15V4h10', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', edit: 'M4 20l1-4L16 5l3 3L8 19z',
  heart: 'M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0112 7.300 4.300 4.300 0 0119.500 10c0 5.400-7.500 10-7.500 10z', clock: 'M12 20a8 8 0 100-16 8 8 0 000 16zM12 8v4.500l3 1.500', pin: 'M12 21s-6.500-5.700-6.500-11a6.500 6.500 0 0113 0c0 5.300-6.500 11-6.500 11zM12 12.200a2.200 2.200 0 100-4.400 2.200 2.200 0 000 4.400', eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 14.800a2.800 2.800 0 100-5.600 2.800 2.800 0 000 5.600',
  up1: 'M12 19V5M7 10l5-5 5 5', down1: 'M12 5v14M7 14l5 5 5-5', doc: 'M6 4h8l4 4v12H6zM14 4v4h4M9 12h6M9 15h6M9 9h2', sheet: 'M4 6a1.500 1.500 0 011.500-1.500h13A1.500 1.500 0 0120 6v12a1.500 1.500 0 01-1.500 1.500h-13A1.500 1.500 0 014 18zM4 9.500h16M4 14.500h16M10 9.500v10', down: 'M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 19.500h14', print: 'M7 9V4h10v5M7 17H4.500V9h15v8H17M7 14h10v6H7z',
  ul: 'M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500v.01M4.500 12v.01M4.500 17.500v.01', ol: 'M10 6.500h10M10 12h10M10 17.500h10M4 5l1.500-.8v4.300M4 14.800c.2-1.200 2.400-1.300 2.400 0 0 .9-2.400 1.700-2.400 2.900h2.500', ck: 'M11 7h9M11 17h9M3.500 6.800L5.300 8.500l3-3.500M3.500 16.800l1.800 1.700 3-3.500', quote: 'M5 5v14M9.500 7h10M9.500 12h10M9.500 17h6', undo: 'M8 5L4 9l4 4M4 9h10a5.500 5.500 0 010 11h-3', redo: 'M16 5l4 4-4 4M20 9H10a5.500 5.500 0 000 11h3',
  share: 'M12 15V3.500M8 7.200l4-3.700 4 3.700M8 10.500H6V20h12v-9.500h-2',
  // spaces
  chair: 'M6 4.5h12v4.2H6zM7 8.700v4.300M17 8.700v4.300M4.500 13h15M6.500 13l11 7.500M17.500 13l-11 7.500',
  reel: 'M12 20.500a8.500 8.500 0 100-17 8.500 8.500 0 000 17zM12 12.400v-.01M12 8.700a1.600 1.600 0 100-3.200 1.600 1.600 0 000 3.200zM16.660 12.090a1.600 1.600 0 100-3.200 1.600 1.600 0 000 3.200zM14.880 17.560a1.600 1.600 0 100-3.200 1.600 1.600 0 000 3.200zM9.120 17.560a1.600 1.600 0 100-3.200 1.600 1.600 0 000 3.200zM7.340 12.090a1.600 1.600 0 100-3.200 1.600 1.600 0 000 3.200z',
  reels: 'M9 3h6a2.500 2.500 0 012.500 2.500v13A2.500 2.500 0 0115 21H9a2.500 2.500 0 01-2.500-2.500v-13A2.500 2.500 0 019 3zM10.500 9.200v5.600l4.400-2.800z',
  ticket: 'M3.500 8.500A1.500 1.500 0 015 7h14a1.500 1.500 0 011.500 1.500V10a2 2 0 000 4v1.500A1.500 1.500 0 0119 17H5a1.500 1.500 0 01-1.500-1.500V14a2 2 0 000-4zM14.500 7.200v1.300M14.500 11.300v1.400M14.500 15.500v1.300',
  laptop: 'M6 5h12a1.500 1.500 0 011.500 1.500V16h-15V6.500A1.500 1.500 0 016 5zM2.500 19h19M10 8.500L8 10.500l2 2M14 8.500l2 2-2 2',
  pass: 'M8.500 2.500L12 7l3.500-4.500M8 7h8a2 2 0 012 2v10a2 2 0 01-2 2H8a2 2 0 01-2-2V9a2 2 0 012-2zM12 14a1.900 1.900 0 100-3.800 1.900 1.900 0 000 3.800zM8.800 18.200c.3-1.500 1.600-2.300 3.200-2.300s2.900.8 3.200 2.300',
  horn: 'M3.500 10v4.200H7l9 4.300V5.700L7 10zM7.500 14.400l1.200 5.100h2.600l-.9-3.600M19 9.300a4 4 0 010 5.600',
  archive: 'M4.500 4.500h15a1 1 0 011 1v2.800a1 1 0 01-1 1h-15a1 1 0 01-1-1V5.500a1 1 0 011-1zM5.200 9.300v9.200a1.500 1.500 0 001.500 1.500h10.600a1.500 1.500 0 001.500-1.500V9.300M9.700 13h4.600',
  cap: 'M12 5L2.500 9.700 12 14.400l9.500-4.700zM6.500 11.800v4.400c0 1.500 2.500 2.800 5.500 2.800s5.500-1.300 5.500-2.800v-4.400M21.500 9.700v5.100',
  college: 'M3.500 9.500L12 4l8.500 5.500zM5.500 9.500V17M10 9.500V17M14 9.500V17M18.500 9.500V17M3.500 20h17M4.500 17h15',
  book: 'M12 7c-1.800-1.500-4.500-2-8.500-2v12.500c4 0 6.700.5 8.500 2 1.800-1.500 4.500-2 8.500-2V5c-4 0-6.700.5-8.500 2zM12 7v12.500',
  flag: 'M6 21V4M6 5c4-2 7 2 12 0v9c-5 2-8-2-12 0',
  // events, by size
  major: 'M9 20.500C5.400 18.900 3.300 15.900 3.300 11.800M15 20.500c3.600-1.600 5.700-4.600 5.700-8.700M3.300 11.800C2 10.300 2.100 8.200 3.600 6.700c1.200 1.600 1.100 3.700-.3 5.100zM4.500 16.500c-1.900-.4-3-1.800-3-3.900 2 .3 3.200 1.800 3 3.900zM20.700 11.800c1.300-1.500 1.200-3.600-.3-5.100-1.200 1.600-1.100 3.700.3 5.100zM19.500 16.500c1.900-.4 3-1.800 3-3.900-2 .3-3.200 1.800-3 3.900zM12 6l1.700 3.500 3.800.5-2.800 2.700.7 3.800L12 14.700l-3.400 1.800.7-3.800L6.500 10l3.800-.5z',
  minor: 'M4 10.500h16V18a2 2 0 01-2 2H6a2 2 0 01-2-2zM4 10.500L3.300 7.700a1.200 1.200 0 01.9-1.500l13-3.100a1.200 1.200 0 011.500.9l.7 2.900zM8 5.300l2.600 3.600M12.700 4.200l2.600 3.500',
  micro: 'M6.500 11h11l-1.300 8.700a1 1 0 01-1 .8H8.800a1 1 0 01-1-.8zM10.300 11l.5 9.500M13.700 11l-.5 9.500M6.500 11a2.400 2.400 0 01.8-4.600 2.700 2.700 0 014.700-1.900 2.700 2.700 0 014.700 1.900 2.400 2.400 0 01.8 4.600',
};
export const Icon = ({ n, s = 20 }) => <svg className="icon" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[n]} /></svg>;
export const Logo = ({ w = 132, grow }) => <svg className={`logo ${grow ? 'grow' : ''}`} width={w} height={Math.round(w / 1.82)} viewBox="0 0 924.7 507.8" fill="currentColor" role="img" aria-label="Cinematy Hyderabad">
  {STEMS.map((d, i) => <path key={i} className="stem" d={d} />)}{LEAVES.map(([a, x, y, d], i) => <path key={i} className="leaf" d={d} style={grow && { '--a': a, transformOrigin: `${x}px ${y}px` }} />)}{LETTERS.map((d, i) => <path key={i} className="ltr" d={d} style={grow && { '--a': i < 8 ? i : i + 4 }} />)}</svg>;
// The opening: the laurel grows, then the black parts like cinema bars. The line of light only shows if the wait is long.
export const Splash = ({ out }) => <div className={`splash ${out ? 'out' : ''}`} role="status" aria-label="Opening Cinematy OS"><i /><i /><div><Logo w={230} grow /><span className="beam" /></div></div>;

export const Mark = () => <span className="mark" aria-hidden="true">C<i /></span>;

export function A({ to, children, onClick, ...p }) {
  const { go } = useStore();
  return <a href={to} {...p} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onClick?.(e); go(to); }}>{children}</a>;
}
export const Btn = ({ kind = '', icon, children, ...p }) => <button type="button" className={`btn ${kind}`} {...p}>{icon && <Icon n={icon} s={17} />}{children && <span>{children}</span>}</button>;
// The page's main action: a button in the heading on big screens, a floating one within thumb reach on phones.
export function AddBtn({ label, onClick, head = true }) {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(true), []);
  return <>{head && <span className="big-only"><Btn kind="red" icon="plus" onClick={onClick}>{label}</Btn></span>}{on && createPortal(<button type="button" className="fab" onClick={onClick}><Icon n="plus" s={21} />{label}</button>, document.body)}</>;
}
export const IconBtn = ({ n, label, s = 19, ...p }) => <button type="button" className="ib" aria-label={label} title={label} {...p}><Icon n={n} s={s} /></button>;

export function Face({ id, s = 26 }) {
  const { S } = useStore(), p = S.person[id];
  if (!p) return <span className="face none" style={{ width: s, height: s }} aria-hidden="true">?</span>;
  return <span className={`face ${p.is_founder ? 'f' : p.pos !== 'member' ? 'h' : ''} ${p.away ? 'away' : ''}`} style={{ width: s, height: s, fontSize: s * 0.38 }} title={p.name + (p.away ? ' (away)' : '')} aria-hidden="true">{p.code}</span>;
}
export const Faces = ({ ids, s = 26, max = 5 }) => <span className="faces">{ids.slice(0, max).map((i) => <Face key={i} id={i} s={s} />)}{ids.length > max && <span className="face extra" style={{ width: s, height: s, fontSize: s * 0.36 }}>+{ids.length - max}</span>}</span>;
export function Who({ id }) {
  const { S } = useStore(), p = S.person[id];
  return p ? <span className="who"><Face id={id} s={20} />{p.id === S.me.id ? 'You' : p.first}{p.away && <em>away</em>}</span> : <span className="nobody">Nobody yet</span>;
}

export const Head = ({ title, sub, children, back, icon }) => <header className="head">{back && <A to={back[0]} className="backlink"><Icon n="back" s={16} />{back[1]}</A>}<div className="head-row"><div className={icon ? 'signed' : ''}>{icon && <Tile icon={icon} />}<div><h1>{title}</h1>{sub && <p className="sub">{sub}</p>}</div></div>{children && <div className="acts">{children}</div>}</div></header>;
// of: [done, all] draws the same thin line of progress as the cards on Today.
export const Sec = ({ title, count, children, act, of, className = '' }) => <section className={`sec ${className}`}><div className="sec-h"><h2>{title}{count > 0 && <span className="n">{count}</span>}</h2>{act}</div>{of?.[1] > 0 && <Prog of={of} />}{children}</section>;
export const Prog = ({ of: [done, all] }) => <div className="prog" aria-hidden="true"><i style={{ width: `${(done / all) * 100}%` }} /></div>;
// The square at the start of a card. An event's shows how big it is: solid, soft or just an outline.
export const Tile = ({ icon, size }) => <span className={`tile ${size || ''}`} aria-hidden="true"><Icon n={size || icon} s={26} /></span>;
export const When = ({ date }) => date && <time className="when"><b>{D(date).getDate()}</b>{mon(date)}</time>;
export const Empty = ({ children, act }) => <div className="empty"><p>{children}</p>{act}</div>;
// Tabs. The mark slides from the old choice to the new one.
export function Tabs({ items, value, onChange, label, className = 'tabs' }) {
  const r = useRef(), at = useRef();
  useLayoutEffect(() => {
    const box = r.current, i = box.lastElementChild, put = (still) => { const b = box.querySelector('[aria-selected=true]'); if (!b) return; if (still) i.style.transition = 'none'; Object.assign(i.style, { width: b.offsetWidth + 'px', height: b.offsetHeight + 'px', transform: `translate(${b.offsetLeft}px, ${b.offsetTop}px)`, opacity: 1 }); if (still) { i.offsetWidth; i.style.transition = ''; } return b; };
    const b = put(at.current === undefined || at.current === value); if (b && at.current !== value) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: at.current === undefined ? 'instant' : 'smooth' }); at.current = value;
    const w = new ResizeObserver(() => { if (box.clientWidth !== wide) { wide = box.clientWidth; put(true); } }); let wide = box.clientWidth; w.observe(box); return () => w.disconnect();
  }, [value, items.map((x) => x[1] + (x[2] || '')).join()]);
  const [, font] = useState(0); useEffect(() => { document.fonts.status !== 'loaded' && document.fonts.ready.then(() => font(1)); }, []);
  return <div className={className} role="tablist" aria-label={label} ref={r}>{items.map(([k, t, n]) => <button key={k} type="button" role="tab" aria-selected={k === value} onClick={() => k !== value && flow(() => onChange(k))}><em className="lb">{t}{n > 0 && <span className="n">{n}</span>}</em></button>)}<i className="mk" aria-hidden="true" /></div>;
}
export const Switch = ({ on, onChange, children }) => <button type="button" className="switch" role="switch" aria-checked={on} onClick={() => onChange(!on)}><i />{children}</button>;

// On a phone, pull the top of a pop-up down to close it.
export function usePull(r, onClose) {
  const pull = useRef(null), grab = (e) => { if (e.pointerType !== 'mouse' && innerWidth < 700) pull.current = { y: e.clientY, t: e.timeStamp, d: 0 }; };
  const drag = (e) => { const p = pull.current; if (!p) return; const d = e.clientY - p.y; if (!p.on) { if (d < 8) return; p.on = true; p.y += 8; e.currentTarget.setPointerCapture(e.pointerId); } p.v = (d - p.d) / Math.max(1, e.timeStamp - p.t); p.d = d; p.t = e.timeStamp; r.current.style.translate = `0 ${Math.max(0, e.clientY - p.y)}px`; };
  const drop = (e) => { const p = pull.current, d = r.current; pull.current = null; if (!p?.on) return; if (e.type === 'pointerup' && (p.d > 120 || (p.v > 0.6 && e.timeStamp - p.t < 80))) return onClose(); const y = d.style.translate; d.style.translate = ''; d.animate({ translate: [y, '0 0'] }, { duration: 260, easing: 'cubic-bezier(.2, .8, .2, 1)' }); };
  return { onPointerDown: grab, onPointerMove: drag, onPointerUp: drop, onPointerCancel: drop };
}
export function Dialog({ onClose, title, label, children, wide, foot, out }) {
  const r = useRef(), { bye: all, swap } = useStore(), [into] = useState(swap), bye = out ?? all;
  useEffect(() => { const d = r.current; if (!d.open) d.showModal(); const h = document.documentElement; h.style.setProperty('--sb', innerWidth - h.clientWidth + 'px'); h.classList.add('held'); return () => { document.documentElement.classList.remove('held'); }; }, []);
  const pull = usePull(r, onClose);
  return <dialog ref={r} className={`${wide ? 'wide' : ''} ${bye ? 'bye' : ''} ${into ? 'swap' : ''}`} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === r.current) onClose(); }} aria-label={label || title}>
    <Flow of={() => r.current}><div className="dlg"><div className="dlg-h" {...pull}>{typeof title === 'string' ? <h2>{title}</h2> : title}<IconBtn n="x" label="Close" onClick={onClose} /></div><div className="dlg-b">{children}</div>{foot && <div className="dlg-f">{foot}</div>}</div></Flow>
  </dialog>;
}
// group: for a row of buttons, where a real label would press the first one.
export const Field = ({ label, hint, note, group, children }) => { const T = group ? 'div' : 'label'; return <T className="field" {...(group ? { role: 'group', 'aria-label': label } : {})}><span>{label}{note && <em>{note}</em>}</span>{children}{hint && <small>{hint}</small>}</T>; };

// Boxes grow with their text. Older browsers need a hand.
const fit = (e) => { if (!e || CSS.supports('field-sizing', 'content')) return; e.style.height = 'auto'; e.style.height = e.scrollHeight + 2 + 'px'; };

// A box that saves itself: a moment after you stop typing, and when you leave it.
const LIST = { person: 'people' };
function useAuto({ kind, id, field, line, instant }) {
  const { S, act, say } = useStore();
  const value = (S[LIST[kind] || kind + 's'] instanceof Array ? S[LIST[kind] || kind + 's'] : Object.values(S[LIST[kind] || kind + 's'])).find((x) => x.id === id)?.[field] ?? '';
  const [v, setV] = useState(value), [st, setSt] = useState('');
  const base = useRef(value), cur = useRef(value), t = useRef(), busy = useRef(false), saveRef = useRef();
  const dirty = () => cur.current.trim() !== base.current.trim();
  const put = (x) => { cur.current = x; setV(x); };
  useEffect(() => { if (!dirty() && value !== base.current) { base.current = value; put(value); } }, [value]);
  const save = saveRef.current = async () => {
    clearTimeout(t.current);
    if (busy.current || !dirty()) return;
    busy.current = true; const sent = cur.current; setSt('Saving…');
    const r = await act({ op: 'set', kind, id, data: { [field]: sent }, was: { [field]: base.current } }, { now: null });
    busy.current = false;
    if (!r) { setSt('Not saved'); if (line) { put(base.current); setSt(''); } return; }
    const now = r.state[LIST[kind] || kind + 's'].find((x) => x.id === id)?.[field] ?? sent;
    if (now !== sent.trim() && !line) { put(merge(sent, cur.current, now).text); say('Someone else changed this too. Both versions are kept.'); } else if (now !== sent.trim() && cur.current === sent) put(now);
    base.current = now; setSt('Saved'); if (dirty()) t.current = setTimeout(() => saveRef.current(), 1500);
  };
  useEffect(() => { const h = () => { if (document.visibilityState === 'hidden') saveRef.current(); }; document.addEventListener('visibilitychange', h); return () => { document.removeEventListener('visibilitychange', h); saveRef.current(); }; }, []);
  return { v, st, save, edit: (x) => { put(x); setSt(''); clearTimeout(t.current); if (!instant) t.current = setTimeout(() => saveRef.current(), 2500); else save(); } };
}
export function Auto({ kind, id, field, line, rows = 3, type = 'text', placeholder, className = '', label, readOnly }) {
  const { v, st, save, edit } = useAuto({ kind, id, field, line, instant: type === 'date' }), el = useRef();
  useEffect(() => { if (!line) fit(el.current); }, [v, line]);
  const p = { ref: el, value: v, placeholder, 'aria-label': label || placeholder, readOnly, onBlur: save, onChange: (e) => edit(e.target.value) };
  return <span className={`auto ${className}`}>{line ? <input type={type} {...p} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /> : <textarea rows={rows} {...p} />}<i className="saved" aria-live="polite">{st}</i></span>;
}
// The same, with formatting.
export function RichAuto({ kind, id, field, className = '', ...p }) {
  const { v, st, save, edit } = useAuto({ kind, id, field });
  return <div className={`auto ${className}`}><Rich value={v} onChange={edit} onBlur={save} {...p} /><i className="saved" aria-live="polite">{st}</i></div>;
}

// any: everyone can be picked. The ones who can't open the place are listed last, under what they'll see.
const ONLY = 'Will see only this task', team = (S, p) => (p.is_founder ? 'Founder' : S.spaces[S.placeOf(p)]?.name);
const rest = (S, on, any) => (any && !on.task && (on.space || on.event) ? S.people.filter((p) => !S.canOpen(p, on)) : []);
export const Only = ({ ids, on }) => { const { S } = useStore(), a = rest(S, on, true).filter((p) => ids.includes(p.id)).map((p) => p.first), n = (on.event || on.space)?.name; return a.length > 0 && <p className="quiet only"><Icon n="eye" s={15} />{a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0]} can’t open {n}, so they’ll see only this task.</p>; };
export function PersonSelect({ value, onChange, on = {}, any, none = 'Nobody yet', ...p }) {
  const { S } = useStore(), out = rest(S, on, any);
  const ok = S.people.filter((x) => S.canOpen(x, on) || (x.id === value && !out.includes(x)));
  const groups = [['Founders', ok.filter((x) => x.is_founder)], ...S.spaceList.filter((s) => ['dept', 'campus'].includes(s.kind)).map((s) => [s.name, ok.filter((x) => !x.is_founder && S.placeOf(x) === s.id)]), ['Others', ok.filter((x) => !x.is_founder && !S.placeOf(x))]].filter(([, a]) => a.length);
  return <Select value={value || ''} onChange={(e) => onChange(e.target.value || null)} {...p}><option value="">{none}</option>{groups.map(([g, a]) => <optgroup key={g} label={g}>{a.map((x) => <option key={x.id} value={x.id} data-face={x.id}>{x.id === S.me.id ? `${x.first} (you)` : x.first}{x.away ? ' (away)' : ''}</option>)}</optgroup>)}{out.length > 0 && <optgroup label={ONLY}>{out.map((x) => <option key={x.id} value={x.id} data-face={x.id} data-sub={team(S, x)}>{x.first}{x.away ? ' (away)' : ''}</option>)}</optgroup>}</Select>;
}
export function PeoplePick({ value, onChange, on = {}, any, skip, label = 'Add a helper' }) {
  const { S } = useStore(), out = rest(S, on, any).filter((p) => p.id !== skip && !value.includes(p.id)), list = S.people.filter((p) => p.id !== skip && (value.includes(p.id) || S.canOpen(p, on)));
  return <div className="chips">{value.map((i) => <button key={i} type="button" className="chip on" onClick={() => onChange(value.filter((x) => x !== i))} aria-label={`Remove ${S.person[i]?.first}`}>{S.person[i]?.first}<Icon n="x" s={13} /></button>)}
    <Select bare className="chip pick-p" value="" aria-label={label} onChange={(e) => onChange([...value, e.target.value])}><option value="">Add someone</option>{list.filter((p) => !value.includes(p.id)).map((p) => <option key={p.id} value={p.id} data-face={p.id} data-sub={team(S, p)}>{p.first}</option>)}{out.length > 0 && <optgroup label={ONLY}>{out.map((p) => <option key={p.id} value={p.id} data-face={p.id} data-sub={team(S, p)}>{p.first}</option>)}</optgroup>}</Select></div>;
}

export function Due({ t }) {
  const { S } = useStore();
  if (!t.due || !S.live(t)) return null;
  return <span className={`due ${S.late(t) ? 'late' : daysTo(t.due) <= 1 ? 'soon' : ''}`}>{S.late(t) || daysTo(t.due) >= 0 ? by(t.due) : `Was due ${dayMon(t.due)}`}</span>;
}
export function Tick({ t }) {
  const { act, linger } = useStore(), done = !!t.done_at;
  return <button type="button" className={`tick ${done ? 'on' : ''}`} role="checkbox" aria-checked={done} aria-label={`${t.text}, done`} onClick={() => { if (!done) linger(t.id); act({ op: 'done', id: t.id, done: !done }); }}><Icon n="check" s={14} /></button>;
}
// Where a task lives, and the meeting it came from: that decides who can open it anyway.
export const taskOn = (S, t) => ({ meet: S.meeting[t.meeting_id], ...(S.event[t.event_id] ? { event: S.event[t.event_id] } : S.spaces[t.space_id]?.open ? { space: S.spaces[t.space_id] } : { task: t }) });
export function Give({ t }) {
  const { S, act } = useStore();
  return <span className="give"><span aria-hidden="true">Give to someone<Icon n="next" s={13} /></span><PersonSelect bare title="Give to someone" value={null} none="Give to" any on={taskOn(S, t)} aria-label={`Give to someone: ${t.text}`}
    onChange={(who) => who && act({ op: 'set', kind: 'task', id: t.id, data: { who } }, { ok: who === S.me.id ? 'It’s on your list' : `Given to ${S.person[who]?.first}`, undo: { op: 'set', kind: 'task', id: t.id, data: { who: null } } })} /></span>;
}
const tickSub = (act, t, s) => act({ op: 'sub', id: t.id, sub: s.id, done: !s.done });
const SubTick = ({ s, onClick }) => <button type="button" className={`stick ${s.done ? 'on' : ''}`} role="checkbox" aria-checked={s.done} aria-label={`${s.text}, done`} onClick={onClick}><Icon n="check" s={11} /></button>;
// Sub-tasks under a task, ticked right where you see them. A long list shows what is left, and opens for the rest.
function Subs({ t, short }) {
  const { act, open } = useStore(), a = t.subs, show = short && a.length > 4 ? a.filter((s) => !s.done).slice(0, 3) : a;
  return a.length > 0 && <ul className="subs">{show.map((s) => <li key={s.id}><SubTick s={s} onClick={() => tickSub(act, t, s)} /><span className={s.done ? 'off' : ''} onClick={() => tickSub(act, t, s)}>{s.text}</span></li>)}{show.length < a.length && <li><button type="button" className="subs-m" onClick={() => open({ task: t.id })}>{a.filter((s) => s.done).length} of {a.length} done. See all</button></li>}</ul>;
}
function SubText({ s, onSave }) {
  const [v, setV] = useState(s.text), el = useRef(), save = useRef();
  save.current = () => { const x = v.trim(); if (!x) setV(s.text); else if (x !== s.text) onSave(x); };
  useEffect(() => setV(s.text), [s.text]); useEffect(() => fit(el.current), [v]); useEffect(() => () => save.current(), []);
  return <textarea ref={el} rows={1} maxLength={200} value={v} aria-label="Sub-task" className={s.done ? 'off' : ''} onChange={(e) => setV(e.target.value.replace(/\n/g, ' '))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} onBlur={() => save.current()} />;
}
// The list you can edit. Enter adds the next one, and a pasted list becomes one sub-task per line.
export function SubList({ items, onAdd, onTick, onText, onRemove, draft }) {
  const [v, setV] = useState(''), cur = useRef(''), later = useRef(), add = useRef();
  const put = (x) => { cur.current = x; if (draft) draft.current = x; setV(x); };
  add.current = (text) => { clearTimeout(later.current); const a = text.split('\n').map((x) => x.replace(/^\s*(?:[-*•◦–]|\d+[.)])\s+/, '').trim()).filter(Boolean); put(''); if (a.length) onAdd(a); };
  useEffect(() => () => { if (cur.current.trim()) add.current(cur.current); }, []);
  return <ul className="subs edit">{items.map((s) => <li key={s.id}>{onTick ? <SubTick s={s} onClick={() => onTick(s)} /> : <span className="stick" />}<SubText s={s} onSave={(x) => onText(s, x)} /><button type="button" className="sub-x" aria-label={`Remove ${s.text}`} onClick={() => onRemove(s)}><Icon n="x" s={14} /></button></li>)}
    <li className="new"><span className="stick"><Icon n="plus" s={11} /></span><input value={v} maxLength={200} placeholder={items.length ? 'Add another' : 'Add a sub-task'} aria-label="Add a sub-task" enterKeyHint="next" onChange={(e) => put(e.target.value)} onFocus={() => clearTimeout(later.current)} onBlur={() => { later.current = setTimeout(() => add.current(cur.current), 250); }}
      onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); add.current(cur.current); } }} onPaste={(e) => { const x = e.clipboardData.getData('text'); if (x.trim().includes('\n')) { e.preventDefault(); add.current(cur.current + x); } }} /></li></ul>;
}
export function TaskSubs({ t }) {
  const { act } = useStore();
  return <SubList items={t.subs} onAdd={(add) => act({ op: 'sub', id: t.id, add })} onTick={(s) => tickSub(act, t, s)} onText={(s, text) => act({ op: 'sub', id: t.id, sub: s.id, text })} onRemove={(s) => act({ op: 'sub', id: t.id, sub: s.id, remove: true }, { ok: 'Sub-task removed', undo: { op: 'sub', id: t.id, add: [s.text] } })} />;
}
// Every task reads the same way: one headline, the context, its sub-tasks, then who has it.
export function Task({ t, from, hideWho, give, short }) {
  const { S, open } = useStore(), n = S.comments[t.id]?.length, free = give && !t.who && S.live(t), see = () => open({ task: t.id });
  const main = <><button type="button" className="task-b" onClick={see}><span className="task-t">{t.text}</span></button>{t.about && (from || short ? <span className="task-d short" onClick={see}>{asText(t.about)}</span> : <div className="task-d" onClick={(e) => e.target.closest('a') || getSelection().toString() || see()}><Md text={t.about} /></div>)}<Subs t={t} short={from || short} />
    <span className="meta" onClick={see}>{!free && (!hideWho || t.who !== S.me.id) && <Who id={t.who} />}{t.helpers.length > 0 && <span>with {t.helpers.map((h) => (h === S.me.id ? 'you' : S.person[h]?.first)).filter(Boolean).join(', ')}</span>}{from && <span>{S.from(t)}</span>}{t.wait && !t.done_at && <span className="wait">Waiting for {t.wait}</span>}{n > 0 && <span className="cn"><Icon n="chat" s={14} />{n}</span>}</span></>;
  return <li data-f={t.id} className={`task ${t.done_at ? 'done' : ''}`}><Tick t={t} /><div className="task-c">{main}{free && <Give t={t} />}</div><Due t={t} /></li>;
}
// old: how many were finished long ago. They are fetched when someone opens the done list. ask says which ones.
export function Tasks({ list, from, hideWho, empty, old = 0, ask }) {
  const { S, older } = useStore(), [all, setAll] = useState(false);
  useEffect(() => { if (all && old) older(ask); }, [all, old]);
  const a = sortTasks(S, list), open = a.filter(S.live), done = a.filter((t) => !S.live(t));
  return <>{open.length ? <ul className="tasks">{open.map((t) => <Task key={t.id} t={t} from={from} hideWho={hideWho} />)}</ul> : empty}
    {done.length + old > 0 && <><button type="button" className="fold" aria-expanded={all} onClick={() => flow(() => setAll(!all))}><Icon n="next" s={15} />{done.length + old} done</button>{all && <ul className="tasks">{done.map((t) => <Task key={t.id} t={t} from={from} hideWho={hideWho} />)}</ul>}</>}</>;
}

// What a link leads to, in words. A file kept somewhere else is only ever a link here, so it takes no room.
const KNOWN = [[/^docs\.google\.com\/document/, 'Google Doc'], [/^docs\.google\.com\/spreadsheets/, 'Google Sheet'], [/^docs\.google\.com\/presentation/, 'Google Slides'], [/^(docs\.google\.com\/forms|forms\.gle)/, 'Google Form'], [/^drive\.google\.com\/drive\/.*folders/, 'Google Drive folder'], [/^drive\.google\.com/, 'Google Drive file'], [/^dropbox\.com/, 'Dropbox file'], [/^we\.tl|^wetransfer\.com/, 'WeTransfer files'], [/^canva\.(com|link)/, 'Canva design'], [/^figma\.com/, 'Figma file'], [/^(youtube\.com|youtu\.be)/, 'YouTube video']];
export const linkName = (u) => { try { const x = new URL(u), at = x.hostname.replace(/^www\./, '') + x.pathname, end = decodeURIComponent(x.pathname.split('/').pop()); return KNOWN.find(([r]) => r.test(at))?.[1] || (/\.(pdf|docx?|xlsx?|pptx?|zip|jpe?g|png|mp4|mov|mp3|wav)$/i.test(end) ? end : null); } catch { return null; } };
const fileIn = (x) => { const m = /^(https?:\/\/[^\s/]+)?\/files\/([0-9a-f-]{36})$/.exec(x); return m && (!m[1] || m[1] === location.origin) ? m[2] : null; };
// A doc made a moment ago may not be here yet, so the app looks once before saying it can't be opened.
const looked = new Set();
function Ref({ id }) {
  const { S, load } = useStore(), f = S.files.find((x) => x.id === id);
  useEffect(() => { if (!f && !looked.has(id)) { looked.add(id); load(); } }, [!f, id]);
  return f ? <A to={`/files/${id}`} className="ref"><Icon n={f.kind === 'sheet' ? 'sheet' : 'doc'} s={16} /><span>{f.title || `Untitled ${f.kind}`}</span></A> : <span className="ref off"><Icon n="lock" s={15} /><span>A doc you can’t open</span></span>;
}
const rich = (S, t) => t.split(/((?:https?:\/\/[^\s/]+)?\/files\/[0-9a-f-]{36}|@[\p{L}.]+|https?:\/\/\S+)/u).map((x, i) => { const id = fileIn(x), name = !id && /^https?:/.test(x) && linkName(x); return id ? <Ref key={i} id={id} /> : name ? <a key={i} href={x} target="_blank" rel="noreferrer" className="ref"><Icon n="link" s={16} /><span>{name}</span></a> : /^https?:/.test(x) ? <a key={i} href={x} target="_blank" rel="noreferrer">{host(x)}</a> : x[0] === '@' && S.people.some((p) => '@' + p.first.split(' ')[0] === x) ? <b key={i}>{x}</b> : x; });
// The line you type in. Typing @ offers the people who can see it. files: docs and sheets that may be attached, if any.
function Say({ kind, id, on, files, onSend, hint = 'Say something. Type @ to tag someone.', label = 'Write a comment' }) {
  const { S, act, load } = useStore(), [v, setV] = useState(''), [got, setGot] = useState([]), [add, setAdd] = useState(null), ta = useRef(), who = S.people.filter((p) => p.id !== S.me.id && S.canOpen(p, on));
  const m = v.match(/@([\p{L}]*)$/u), hits = m ? who.filter((p) => p.first.toLowerCase().startsWith(m[1].toLowerCase())).slice(0, files ? 30 : 6) : [], ready = !!v.trim() || got.length > 0;
  const send = () => {
    if (!ready) return; onSend?.(); const text = [v.trim(), ...got.map((x) => x.to)].filter(Boolean).join('\n'), was = [v, got];
    const tags = who.filter((p) => new RegExp('@' + p.first.split(' ')[0] + '(?![\\p{L}])', 'iu').test(v)).map((p) => p.id);
    setV(''); setGot([]); setAdd(null); act({ op: 'comment', on_kind: kind, on_id: id, text, tags }).then((r) => { if (!r) { setV((x) => (x ? `${was[0]}\n${x}` : was[0])); setGot((x) => [...was[1], ...x]); } });
  };
  const put = (x) => { setGot((a) => (a.some((y) => y.to === x.to) ? a : [...a, x].slice(0, 5))); setAdd(null); ta.current.focus(); };
  const url = add && /^(https?:\/\/)?[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/i.test(add.trim()) ? add.trim().replace(/^(?!https?:\/\/)/i, 'https://') : null, list = files && add !== null && !url ? files.filter((f) => (f.title || 'untitled').toLowerCase().includes(add.trim().toLowerCase())).slice(0, 6) : [];
  return <>{hits.length > 0 && <div className="chips tagline">{hits.map((p) => <button key={p.id} type="button" className="chip" onClick={() => { setV(v.replace(/@[\p{L}]*$/u, '@' + p.first.split(' ')[0] + ' ')); ta.current.focus(); }}>{p.first}</button>)}</div>}
    {add !== null && <div className="att"><input autoFocus value={add} onChange={(e) => setAdd(e.target.value)} placeholder="Find a doc or sheet, or paste a link" aria-label="Find a doc or sheet, or paste a link" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setAdd(null); ta.current.focus(); } if (e.key === 'Enter') { e.preventDefault(); if (url) put({ to: url, name: linkName(url) || host(url), icon: 'link' }); else if (list[0]) put({ to: `/files/${list[0].id}`, name: list[0].title || `Untitled ${list[0].kind}`, icon: list[0].kind }); } }} />
      {url ? <button type="button" className="far" onClick={() => put({ to: url, name: linkName(url) || host(url), icon: 'link' })}><Icon n="link" s={17} /><span><b>Add this link</b><small>Make sure “anyone with the link” can open it.</small></span></button> : list.length ? list.map((f) => <button key={f.id} type="button" onClick={() => put({ to: `/files/${f.id}`, name: f.title || `Untitled ${f.kind}`, icon: f.kind })}><Icon n={f.kind === 'sheet' ? 'sheet' : 'doc'} s={17} /><span><b>{f.title || `Untitled ${f.kind}`}</b><small>{(f.event_id ? S.event[f.event_id]?.name : S.spaces[f.space_id]?.name) || ''}</small></span></button>) : <p className="quiet">{add.trim() ? 'No doc or sheet with that name.' : 'No docs or sheets yet. Paste a link to a file instead.'}</p>}</div>}
    {got.length > 0 && <div className="chips got">{got.map((x) => <span key={x.to} className="ref"><Icon n={x.icon} s={16} /><span>{x.name}</span><button type="button" aria-label={`Take off ${x.name}`} onClick={() => setGot(got.filter((y) => y !== x))}><Icon n="x" s={14} /></button></span>)}</div>}
    <div className="say">{files && <><button type="button" className="with" aria-label="Attach a doc, sheet or link" aria-expanded={add !== null} onClick={() => { if (add === null) load(); setAdd(add === null ? '' : null); }}><Icon n={add === null ? 'plus' : 'x'} s={19} /></button><button type="button" className="with" aria-label="Tag someone" onClick={() => { if (!/@$/.test(v)) setV(v + (v && !/\s$/.test(v) ? ' @' : '@')); ta.current.focus(); }}><b>@</b></button></>}<textarea ref={ta} rows={1} value={v} onChange={(e) => setV(e.target.value)} placeholder={hint} aria-label={label} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); hits.length === 1 && m[1] && m[1].toLowerCase() !== hits[0].first.toLowerCase() ? setV(v.replace(/@[\p{L}]*$/u, '@' + hits[0].first.split(' ')[0] + ' ')) : send(); } }} /><button type="button" className="send" disabled={!ready} onClick={send} aria-label="Send"><Icon n="go" s={18} /></button></div></>;
}
const unsay = (act, id, ok) => act({ op: 'remove', kind: 'comment', id }, { ok, undo: { op: 'remove', kind: 'comment', id, undo: true } });

export function Comments({ kind, id, on, empty = 'Nobody has said anything yet.' }) {
  const { S, act, older } = useStore(), list = S.comments[id] || [];
  // Only the newest comments come by themselves. The rest of this conversation is fetched here.
  useEffect(() => { if (S.cut) older({ on: id }); }, [S.cut, id]);
  return <div className="talk">{list.length ? <ul>{list.map((c) => <li key={c.id}><Face id={c.who} s={28} /><div><p className="by"><b>{S.person[c.who]?.first || 'Someone who left'}</b><time>{ago(c.at)}</time>{(c.who === S.me.id || S.me.is_founder) && <button type="button" onClick={() => unsay(act, c.id, 'Comment deleted')}>Delete</button>}</p><p>{rich(S, c.text)}</p></div></li>)}</ul> : <p className="quiet">{empty}</p>}
    <Say kind={kind} id={id} on={on} /></div>;
}

// The core team's chat. While it's open and in use it checks for new messages, and rests two minutes after the last sign of life.
// The check reads a tiny ready-made file. Only when that has changed is anything fetched.
const LOOK = 5000, REST = 120000, SETTLE = 15000;
export function Chat({ s }) {
  const { S, act, hear } = useStore(), list = S.comments[s.id] || [], box = useRef(), log = useRef(), low = useRef(true), awake = useRef(0), [from] = useState(() => S.missed?.at), [pick, setPick] = useState(null), [ready, setReady] = useState(list.length > 0);
  const stir = () => { awake.current = Date.now(); }, end = list.at(-1), theirs = list.findLast((c) => c.who !== S.me.id)?.id;
  // Reading is noted once things have been quiet for a moment, not for every message.
  const due = useRef(!!from), seen = useRef(null), note = useRef(), noted = useRef(false); note.current = () => { if (due.current) { due.current = false; act({ op: 'read', link: `/spaces/${s.id}/chat` }); } };
  useEffect(() => {
    if (theirs && seen.current !== theirs && (seen.current || Date.now() - new Date(list.find((c) => c.id === theirs).at) < 6e5)) due.current = true; if (theirs) seen.current = theirs;
    if (!due.current) return; const t = setTimeout(() => document.visibilityState === 'visible' && note.current(), from && !noted.current ? 0 : SETTLE); noted.current = true; return () => clearTimeout(t);
  }, [theirs]);
  useEffect(() => {
    stir(); let word = null, off = false; const seeing = () => document.visibilityState === 'visible';
    const look = async () => { if (!seeing() || Date.now() - awake.current > REST) return; try { const r = await fetch('/api/pulse', { cache: 'no-store' }); if (!r.ok) return; const w = await r.text(); if (!off && word !== null && w !== word) hear(); word = w; } catch { /* offline */ } };
    const see = () => { if (seeing()) { stir(); look(); } else note.current(); };
    look(); hear().then(() => !off && setReady(true)); const t = setInterval(look, LOOK); document.addEventListener('visibilitychange', see);
    return () => { off = true; clearInterval(t); document.removeEventListener('visibilitychange', see); note.current(); };
  }, [hear]);
  // Fills the screen below the title, whatever its size.
  useLayoutEffect(() => { const fit = () => box.current?.style.setProperty('--top', `${Math.round(box.current.getBoundingClientRect().top + scrollY)}px`); fit(); document.fonts?.ready.then(fit); addEventListener('resize', fit); return () => removeEventListener('resize', fit); }, []);
  // Stays on the newest message, unless you've scrolled up to read.
  useLayoutEffect(() => { stir(); const l = log.current; if (l && low.current) l.scrollTop = l.scrollHeight; }, [end?.id, list.length, ready]);
  // Opening a menu makes the list shorter. The newest message stays in view.
  useEffect(() => { const l = log.current, w = new ResizeObserver(() => { if (low.current) l.scrollTop = l.scrollHeight; }); w.observe(l); return () => w.disconnect(); }, []);
  const tall = useRef(null); useLayoutEffect(() => { const l = log.current; if (tall.current !== null) { l.scrollTop += l.scrollHeight - tall.current; tall.current = null; } }, [list[0]?.id]);
  const first = from && list.find((c) => c.who !== S.me.id && new Date(c.at) >= new Date(from))?.id, day = (c) => iso(new Date(c.at)), near = (a, b) => a && b && a.who === b.who && day(a) === day(b) && new Date(b.at) - new Date(a.at) < 3e5 && b.id !== first;
  const named = (d) => { const n = daysTo(d); return n === 0 ? 'Today' : n === -1 ? 'Yesterday' : dayMon(d); };
  return <section className="chat" ref={box} aria-label="Chat" onPointerDown={stir} onKeyDown={stir}>
    <ul ref={log} role="log" aria-label="Messages" tabIndex={0} onScroll={(e) => { const l = e.currentTarget; low.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; stir(); }}>{S.earlier && list.length > 0 && <li className="ch-d"><button type="button" onClick={() => { tall.current = log.current.scrollHeight; hear(true); }}>Show earlier messages</button></li>}{ready && !list.length && <li className="ch-0"><b>Nothing here yet.</b>Say hello. The whole core team sees it.</li>}
      {list.map((c, i) => { const p = list[i - 1], n = list[i + 1], me = c.who === S.me.id, top = !near(p, c), tail = !near(c, n); return [(!p || day(p) !== day(c)) && <li key={'d' + c.id} className="ch-d"><span>{named(day(c))}</span></li>, c.id === first && <li key="new" className="ch-d new"><span>New</span></li>,
        <li key={c.id} className={`msg ${me ? 'me' : ''} ${top ? 'top' : ''} ${tail ? 'tail' : ''} ${pick === c.id ? 'on' : ''}`} onClick={(e) => !e.target.closest('a, button') && setPick(pick === c.id ? null : c.id)}>{!me && (tail ? <Face id={c.who} s={28} /> : <i className="ch-f" />)}<div>{top && !me && <b className="ch-n">{S.person[c.who]?.first || 'Someone who left'}</b>}<p>{rich(S, c.text)}</p><small><time>{hour(c.at)}</time>{(me || S.me.is_founder) && <button type="button" onClick={() => unsay(act, c.id, 'Message deleted')}>Delete</button>}</small></div></li>]; })}</ul>
    <Say kind="space" id={s.id} on={{ space: s }} files={S.files.filter((f) => S.spaces[f.space_id]?.kind !== 'founders').sort((a, b) => b.updated_at.localeCompare(a.updated_at))} onSend={() => { low.current = true; }} hint="Message the core team" label="Write a message" /></section>;
}

export function Notes({ event_id, space_id }) {
  const { S, open, act } = useStore();
  const list = S.pins.filter((p) => (event_id ? p.event_id === event_id : p.space_id === space_id));
  const add = () => { const id = uid(); act({ op: 'add', kind: 'pin', id, data: { event_id, space_id, title: 'New note' } }); open({ note: id }); };
  return <Sec title="Notes and links" act={<Btn kind="quiet" icon="plus" onClick={add}>Add</Btn>}>{list.length ? <ul className="notes">{list.map((p) => <li key={p.id}><button type="button" onClick={() => open({ note: p.id })}><Icon n={p.url && !p.body ? 'link' : 'note'} s={18} /><span><b>{p.title || (p.url ? host(p.url) : 'Untitled')}</b>{p.body && <small>{plain(p.body)}</small>}</span></button>{p.url && <a href={p.url} target="_blank" rel="noreferrer">Open</a>}</li>)}</ul> : <p className="quiet">Keep plans, Drive links and phone numbers here.</p>}</Sec>;
}

export function CopyUpdate({ name, date, tasks, more }) {
  const { S, say } = useStore();
  return <Btn kind="line" icon="copy" onClick={async () => { try { await navigator.clipboard.writeText(updateText(S, name, date, tasks, more)); say('Copied. Paste it in WhatsApp.'); } catch { say('Your browser blocked copying.'); } }}>Copy update</Btn>;
}

// The steps of an event or a post, drawn as a path. Red is where things are now.
export function Path({ items, onPick }) {
  const r = useRef();
  useEffect(() => { const o = r.current, n = o.querySelector('.now'); if (n) o.scrollLeft = n.offsetLeft - o.clientWidth / 2 + n.clientWidth / 2; }, [items.findIndex((x) => x.at === 'now')]);
  return <ol className="path" ref={r}>{items.map((x) => <li key={x.name} className={x.at}><button type="button" disabled={!onPick} onClick={() => onPick?.(x)} aria-current={x.at === 'now' ? 'step' : undefined}><i>{x.at === 'done' ? <Icon n="check" s={14} /> : x.n ?? ''}</i><span>{x.name}</span></button></li>)}</ol>;
}
export function eventPath(S, e) {
  const ts = S.tasks.filter((t) => t.event_id === e.id); let now = false;
  return e.steps.map((name) => { const a = ts.filter((t) => t.step === name), n = a.filter((t) => !t.done_at).length; const done = a.length > 0 && !n; const at = done ? 'done' : now ? 'later' : ((now = true), 'now'); return { name, n: n || '', at, total: a.length }; });
}

export function Calendar({ items, onAdd, empty }) {
  const { go, path } = useStore(), [m, setM] = useKept('month ' + path, () => today().slice(0, 7)), [pickd, pick0] = useState(null), dir = useRef(''), g = useRef(), setPick = (d) => flow(() => pick0(d));
  const first = D(m + '-01'), start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
  const map = useMemo(() => { const o = {}; for (const i of items) (o[i.date] ??= []).push(i); return o; }, [items]);
  const show = (to) => { dir.current = to > m ? 'fwd' : 'rev'; flow(() => { setM(to); pick0(null); }); }, move = (n) => { const d = new Date(first); d.setMonth(d.getMonth() + n); show(iso(d).slice(0, 7)); };
  // On a touch screen, swipe to the next or the last month.
  const sw = useRef(null), down = (e) => { sw.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0 } : null; }, slide = (e) => { const s = sw.current; if (!s) return; const x = e.touches[0].clientX - s.x, y = e.touches[0].clientY - s.y; if (!s.on && Math.abs(y) > 10 && Math.abs(y) > Math.abs(x)) { sw.current = null; return; } if (!s.on && Math.abs(x) < 10) return; s.on = true; s.d = x; g.current.style.translate = `${x * 0.45}px 0`; };
  const up = () => { const s = sw.current, el = g.current; sw.current = null; if (!s?.on) return; const t = el.style.translate; el.style.translate = ''; if (Math.abs(s.d) > 55) move(s.d < 0 ? 1 : -1); else el.animate({ translate: [t, '0 0'] }, { duration: 240, easing: 'cubic-bezier(.2, .8, .2, 1)' }); };
  const weeks = Math.ceil((((first.getDay() + 6) % 7) + new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return iso(d); });
  const inMonth = items.filter((i) => i.date.startsWith(m) && (!pickd || i.date === pickd)).sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = items.filter((i) => i.date >= today() && i.tone !== 'taken' && i.tone !== 'faint').sort((a, b) => a.date.localeCompare(b.date))[0], jump = m === today().slice(0, 7) && upcoming && !upcoming.date.startsWith(m) ? upcoming : null;
  const next = (kind) => <Btn kind={kind} onClick={() => show(jump.date.slice(0, 7))}>Next: {dayMon(jump.date)}</Btn>;
  return <div className="cal"><div className="cal-h"><h3 key={m} className={dir.current}>{first.toLocaleDateString('en-GB', { month: 'long' })} <i>{first.getFullYear()}</i></h3><span>{jump && <span className="big-only">{next('quiet')}</span>}{m !== today().slice(0, 7) && <Btn kind="quiet" onClick={() => show(today().slice(0, 7))}>Today</Btn>}<IconBtn n="prev" label="Previous month" onClick={() => move(-1)} /><IconBtn n="next" label="Next month" onClick={() => move(1)} /></span></div>
    <div className="cal-w" aria-hidden="true">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}</div>
    <div className={`cal-g ${dir.current}`} key={m} ref={g} onTouchStart={down} onTouchMove={slide} onTouchEnd={up} onTouchCancel={up}>{days.map((d) => { const a = map[d] || [], off = !d.startsWith(m); return <div key={d} className={`day ${off ? 'off' : ''} ${d === today() ? 'is' : ''} ${pickd === d ? 'pick' : ''} ${a.some((x) => x.tone === 'taken') ? 'taken' : ''}`}>
      <button type="button" className="day-n" aria-label={`${dayMon(d)}, ${a.length ? plural(a.length, 'thing') : 'nothing on'}`} onClick={() => (matchMedia('(max-width: 699px)').matches ? setPick(pickd === d ? null : d) : onAdd?.(d))}><b>{+d.slice(8)}</b>{onAdd && <Icon n="plus" s={14} />}</button>
      {a.slice(0, 3).map((x) => (x.to ? <A key={x.id} to={x.to} className={`pill ${x.tone}`} title={x.label}>{x.icon && <Icon n={x.icon} s={14} />}{x.label}</A> : <span key={x.id} className={`pill ${x.tone}`}>{x.label}</span>))}{a.length > 3 && <small>{a.length - 3} more</small>}
      <span className="dots" aria-hidden="true">{a.slice(0, 4).map((x) => <i key={x.id} className={x.tone} />)}</span></div>; })}</div>
    <div className="agenda"><h4>{pickd ? dayMon(pickd) : 'This month'}</h4>{inMonth.length ? <ul>{inMonth.map((x) => <li key={x.id}><button type="button" disabled={!x.to} onClick={() => go(x.to)}><time>{dayMon(x.date)}</time><span className={x.tone}>{x.icon && <Icon n={x.icon} s={17} />}{x.label}</span></button></li>)}</ul> : <p className="quiet">{pickd ? 'Nothing on this day.' : empty || 'Nothing this month yet.'}</p>}{!pickd && jump && next('line')}{pickd && onAdd && <Btn kind="line" icon="plus" onClick={() => onAdd(pickd)}>Add something here</Btn>}</div></div>;
}
// Docs and sheets that belong to an event or a space.
export function Files({ event_id, space_id }) {
  const { S, open } = useStore(), list = S.files.filter((f) => (event_id ? f.event_id === event_id : f.space_id === space_id)).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return <Sec title="Docs and sheets" act={<Btn kind="quiet" icon="plus" onClick={() => open({ file: { event_id, space_id } })}>Add</Btn>}>{list.length ? <ul className="notes">{list.map((f) => <li key={f.id}><A to={`/files/${f.id}`}><Icon n={f.kind} s={18} /><span><b>{f.title || 'Untitled'}</b><small>Changed {ago(f.updated_at)}{S.person[f.updated_by] && ` by ${f.updated_by === S.me.id ? 'you' : S.person[f.updated_by].first}`}</small></span></A></li>)}</ul> : <p className="quiet">Write a plan together, or keep a budget or a list.</p>}</Sec>;
}
export { by, left, Md, Rich };
