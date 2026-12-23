'use client';
// Movement. Every change on screen goes through here: what stays slides to its new place, what's new fades in, what's gone fades out.
import { Component } from 'react';
import { flushSync } from 'react-dom';

const EASE = 'cubic-bezier(.2, .8, .2, 1)', calm = () => !!document.querySelector('.splash') || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches;
// What counts as one piece, and where to stop looking.
const PART = 'li, section, article, header, form, .banner, .bar, .views, .tools, .empty, .cal, .works, .quiet, .seen, .fold, .field, .box, .chips > *, .card, .ev, .err, .mins-t, .end, .btn, .file-b, .key, .link, .see-all, .say';
const STOP = 'button, a, label, svg, .grid-w, .paper, .rich, .md, .tabs, .views, .path, .cal-g, .ghost, .leave';
const run = new WeakMap(); let busy = false;

function look(root) {
  const m = new Map([[root, { r: root.getBoundingClientRect(), p: null }]]);
  const walk = (el, p) => { for (const c of el.children) { let q = p; if (c.matches('.leave, .ghost, .dlg-f, .dlg-h')) continue; if (c.matches(PART)) { m.set(c, { r: c.getBoundingClientRect(), p, h: el }); q = c; } if (!c.matches(STOP)) walk(c, q); } };
  walk(root, root); return m;
}
const seen = (r) => r.width > 0 && r.bottom > -60 && r.top < innerHeight + 60, near = (n) => Math.max(-260, Math.min(260, n));
function play(root, was) {
  if (!root.isConnected) return;
  for (const el of was.keys()) { run.get(el)?.cancel(); run.delete(el); }
  const is = look(root), by = new Map(), pop = root.matches('dialog'); let first = true, wide = false;
  const go = (el, frames, duration) => { const a = el.animate(frames, { duration, easing: EASE }); run.set(el, a); };
  for (const [el, b] of was) if (el.dataset.f && !el.isConnected) by.set(el.dataset.f, b);
  const shift = new Map();
  for (const [el, a] of is) {
    if (first) { // the page itself never moves; a pop-up grows or shrinks to fit
      first = false; const b = was.get(el), d = b.r.height - a.r.height; shift.set(el, pop ? [b.r.left - a.r.left, b.r.top - a.r.top] : [0, 0]);
      wide = pop && Math.abs(b.r.width - a.r.width) > 3; if (pop && (wide || Math.abs(d) > 3)) go(el, { height: [b.r.height + 'px', a.r.height + 'px'], width: [b.r.width + 'px', a.r.width + 'px'] }, 260); continue;
    }
    const up = shift.get(a.p) || [0, 0], old = was.get(el) || by.get(el.dataset.f); shift.set(el, up);
    if (!old) { if (was.has(a.p) && seen(a.r)) go(el, { opacity: [0, 1], translate: ['0 8px', '0 0'] }, 240); continue; }
    if (wide) continue;
    by.delete(el.dataset.f); if (!old.r.width || !(seen(a.r) || seen(old.r))) continue;
    const d = [old.r.left - a.r.left, old.r.top - a.r.top], x = d[0] - up[0], y = d[1] - up[1];
    if (Math.abs(x) < 1.5 && Math.abs(y) < 1.5) continue;
    shift.set(el, d); go(el, { translate: [`${near(x)}px ${near(y)}px`, '0 0'] }, 280);
  }
  if (!wide) for (const [el, b] of was) {
    if (el.isConnected || !b.p || !is.has(b.p) || !b.h?.isConnected || !seen(b.r) || (el.dataset.f && !by.has(el.dataset.f))) continue;
    const h = b.h, at = h.getBoundingClientRect(), [x, y] = shift.get(b.p) || [0, 0], c = el.cloneNode(true), fixed = getComputedStyle(h).position !== 'static';
    c.classList.add('leave'); c.inert = true; c.ariaHidden = 'true'; delete c.dataset.f;
    Object.assign(c.style, { position: 'absolute', margin: 0, boxSizing: 'border-box', left: b.r.left - at.left - x - h.clientLeft + h.scrollLeft + 'px', top: b.r.top - at.top - y - h.clientTop + h.scrollTop + 'px', width: b.r.width + 'px', height: b.r.height + 'px' });
    if (!fixed) h.style.position = 'relative';
    h.prepend(c); const end = () => { c.remove(); if (!fixed && !h.querySelector(':scope > .leave')) h.style.position = ''; };
    c.animate({ opacity: [1, 0], scale: [1, .985] }, { duration: 95, easing: 'ease-out', fill: 'forwards' }).finished.then(end, end);
  }
}
const roots = () => [document.querySelector('.main > .page'), [...document.querySelectorAll('dialog[open]:not(.bye)')].at(-1)].filter(Boolean);

// For something that opens, closes or swaps in place.
export function flow(change) {
  if (busy || calm()) return change();
  const was = roots().map((r) => [r, look(r)]); busy = true;
  try { flushSync(change); } finally { busy = false; }
  for (const [r, m] of was) play(r, m);
}
// Wraps a page or a pop-up. Whatever changes inside it, from here or from the server, moves by itself.
export class Flow extends Component {
  getSnapshotBeforeUpdate() { if (busy || calm()) return null; const r = this.props.of(); return r && !r.matches('.bye') ? [r, look(r)] : null; }
  componentDidUpdate(_, __, s) { if (s) play(...s); }
  render() { return this.props.children; }
}

// Going to another page: 'deeper', 'back' or 'page'. The new one is there at once and can be tapped straight away. A picture of the old one fades out on top of it.
const FROM = { page: 'translateY(16px)', deeper: 'translateX(34px)', back: 'translateX(-34px)' };
export function smooth(move, change, y0) {
  const put = () => { busy = true; try { flushSync(change); } finally { busy = false; } if (y0 != null) scrollTo(0, y0); };
  const old = document.querySelector('.main > .page') || document.querySelector('.gate.login');
  if (!old || calm() || !move) return put();
  const box = document.createElement('div'), copy = old.cloneNode(true), y = old.parentElement.getBoundingClientRect().top, all = (n, q) => [...n.querySelectorAll(q)];
  const vals = all(old, 'select, textarea, input').map((e) => e.value), slid = all(old, '.works, .views, .tabs, .path').map((e) => e.scrollLeft);
  document.querySelectorAll('.ghost').forEach((e) => e.remove());
  box.className = 'ghost'; box.inert = true; box.ariaHidden = 'true'; box.append(copy);
  put();
  const main = document.querySelector('.main'), page = main?.querySelector(':scope > .page'); if (!page) return;
  if (old.matches('.page')) { box.style.top = -main.getBoundingClientRect().top + 'px'; copy.style.marginTop = y + 'px'; main.append(box); } else { box.classList.add('all'); document.body.append(box); }
  all(copy, 'select, textarea, input').forEach((e, i) => { e.value = vals[i]; }); all(copy, '.works, .views, .tabs, .path').forEach((e, i) => { e.scrollLeft = slid[i]; });
  const gone = () => box.remove(), all4 = box.classList.contains('all');
  box.animate({ opacity: [1, 0] }, { duration: all4 ? 420 : 170, easing: 'ease-out', fill: 'forwards' }).finished.then(gone, gone);
  page.getAnimations().forEach((a) => a.cancel());
  page.animate({ opacity: [0, 1], transform: [FROM[move], 'none'] }, { duration: 320, easing: EASE });
}
