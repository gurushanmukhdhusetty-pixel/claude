/* THE BIG BREAKDOWN — EP03 "Starbucks India's 186-cup problem". Collage + pixel edit. VO is the master clock. */
const { W, H, C, F, SAFE, clamp, lerp, seg, E, env, rng, hash, noise1, fmt, text, measure, mono } = BB;
const cv = document.getElementById('c'); let ctx = cv.getContext('2d');
let SUBS = []; let MASK = null;

function init(data) {
  G3.setEarth(data.earth);
  const bin = atob(data.mask); MASK = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) MASK[i] = bin.charCodeAt(i); G3.setMask(MASK, 2048, 1024);
  const ws = [];
  data.words.forEach(w => { if (/^[.,%]/.test(w.w) && ws.length && !/^\.$/.test(w.w)) { const p = ws[ws.length - 1]; p.w += w.w; p.e = w.e; } else ws.push({ ...w }); });
  ws.forEach(w => { if (w.w === 'state.') w.w = 'stake.'; if (w.w === '3.' ) w.w = '3.'; });
  const kw = ['starbucks', '700', '186', '186.', '700.', 'tata', 'tata.', 'paused', 'paused.', '1,000', '505', 'rents', '400', 'niccol', 'chandrasekaran', 'mumbai', '1,367', 'crore', '2.7', '75,000', 'quarter', '200', '23', '23.', 'blue', 'tokai', 'third', 'wave', 'coffee', 'coffee.', 'china', 'china.', '60%', 'boyu', 'capital', '8,000', 'licensed', 'dead', 'stake', 'stake.', 'follow', '3,000', '50-50', 'nationwide', 'small'];
  SUBS = BB.buildSubs(ws, { keywords: new Set(kw) });
}

// ---------------------------------------------------------------- pixel assets
const PAL = { W: C.white, R: C.red, B: '#1b1c20', G: '#8A8D93', D: '#3a3b40', K: '#0b0b0c', C: '#E9E2C8', c: '#b7ad8c', S: 'rgba(255,255,255,0.35)', H: '#d9d6cf' };
const CUP = ['.SS.S..', '..S.S..', 'WWWWWWW', '.WWWWW.', '.RRRRR.', '.RRRRR.', '.WWWWW.', '..WWW..'];
const PAUSE = ['RRR.RRR', 'RRR.RRR', 'RRR.RRR', 'RRR.RRR', 'RRR.RRR', 'RRR.RRR', 'RRR.RRR'];
const PLANE = ['......W......', '.....WWW.....', '....WWWWW....', 'W.WWWWWWWWW.W', 'WWWWWWWWWWWWW', 'W....WWW....W', '.....WWW.....', '....WWWWW....', '...WW.W.WW...'];
const COIN = ['..CCCC..', '.CccccC.', 'CcCCCCcC', 'CcCRRCcC', 'CcCRRCcC', 'CcCCCCcC', '.CccccC.', '..CCCC..'];
const SHOP = ['RRRRRRRRRRRR', 'RWRWRWRWRWRW', 'WWWWWWWWWWWW', 'W.KK.WW.KKKW', 'W.KK.WW.KKKW', 'W....WW....W', 'WWWWWWWWWWWW'];
const TOMB = ['..WWWWW..', '.WWWWWWW.', 'WWWWWWWWW', 'WW.WWW.WW', 'WWW...WWW', 'WW.WWW.WW', 'WWWWWWWWW', 'WWWWWWWWW', 'WWWWWWWWW', 'GGGGGGGGG'];
function hudS(t, s) { BB.hud(ctx, t, { episode: '03', section: s }); }
function typeOn(s, t0, t, cps = 34) { return s.slice(0, Math.floor(clamp((t - t0) * cps, 0, s.length))); }
// tiny cup used in the 700-cup grid
function miniCup(g, x, y, s, lit) { g.fillStyle = lit ? C.white : 'rgba(255,255,255,0.10)'; g.fillRect(x, y, s, s * .25); g.fillRect(x + s * .12, y + s * .25, s * .76, s * .75); if (lit) { g.fillStyle = C.red; g.fillRect(x + s * .12, y + s * .48, s * .76, s * .22); } }
function cupGrid(g, x0, y0, cols, total, lit, s, gap, t, reveal = 1, ghostRed = 0) {
  for (let i = 0; i < total; i++) { const c = i % cols, r = Math.floor(i / cols); if (hash(i * 1.7) > reveal) continue; const on = i < lit; const x = x0 + c * (s + gap), y = y0 + r * (s + gap);
    if (!on && ghostRed > 0) { g.strokeStyle = `rgba(229,37,42,${.55 * ghostRed})`; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, s - 1, s - 1); } else miniCup(g, x, y, s, on); }
}
// South Asia landmass as a pixel dot map (no borders drawn)
const CITIES = [[19.08, 72.88, 'MUMBAI'], [28.61, 77.21, 'DELHI'], [12.97, 77.59, 'BENGALURU'], [13.08, 80.27, 'CHENNAI'], [22.57, 88.36, 'KOLKATA'], [17.39, 78.49, 'HYDERABAD'], [18.52, 73.86, 'PUNE'], [23.02, 72.57, 'AHMEDABAD'], [26.91, 75.79, 'JAIPUR'], [30.73, 76.78, 'CHANDIGARH'], [9.93, 76.27, 'KOCHI'], [26.85, 80.95, 'LUCKNOW']];
function regionMap(g, cx, cy, scale, t, o = {}) {
  const { reveal = 1, cities = 0, plane = -1 } = o; const lon0 = 66, lon1 = 98, lat0 = 5, lat1 = 37; const step = .55, px = step * scale;
  const toXY = (la, lo) => [cx + (lo - (lon0 + lon1) / 2) * scale, cy - (la - (lat0 + lat1) / 2) * scale];
  for (let la = lat0; la < lat1; la += step) for (let lo = lon0; lo < lon1; lo += step) {
    const mi = Math.floor((lo + 180) / 360 * 2048), mj = Math.floor((90 - la) / 180 * 1024); if (!MASK[mj * 2048 + mi]) continue;
    if (reveal < 1 && hash(la * 13.1 + lo * 7.7) > reveal) continue; const [x, y] = toXY(la, lo); g.fillStyle = 'rgba(243,243,240,0.55)'; g.fillRect(x, y, px - 2, px - 2);
  }
  CITIES.forEach(([la, lo, n], k) => { const p = clamp(cities * CITIES.length - k); if (p <= 0) return; const [x, y] = toXY(la, lo); g.fillStyle = C.red; g.fillRect(x - 6, y - 6, 12, 12); g.strokeStyle = `rgba(229,37,42,${.8 * (1 - ((t * 1.3 + k * .17) % 1))})`; g.lineWidth = 2; const rr = 8 + 18 * ((t * 1.3 + k * .17) % 1); g.strokeRect(x - rr, y - rr, rr * 2, rr * 2); });
  return toXY;
}
// floor plan outline sized by area (sq ft), drawn as pixel blocks
function floorPlan(g, cx, by, area, ppf, col, p, label) {
  const side = Math.sqrt(area) * ppf; const blk = 12; const n = Math.round(side / blk); const sh = Math.floor(n * 4 * clamp(p));
  let k = 0; const x0 = cx - n * blk / 2, y0 = by - n * blk;
  const put = (i, j) => { if (k++ >= sh) return; g.fillStyle = col; g.fillRect(x0 + i * blk + 1, y0 + j * blk + 1, blk - 2, blk - 2); };
  for (let i = 0; i < n; i++) put(i, 0); for (let j = 1; j < n; j++) put(n - 1, j); for (let i = n - 2; i >= 0; i--) put(i, n - 1); for (let j = n - 2; j > 0; j--) put(0, j);
  if (label && p >= 1) BB.mono(g, label, cx, by + 30, { align: 'center', size: 16, color: C.white, weight: 700 });
  return { x0, y0, s: n * blk };
}

// 0) HOOK 0 – 8.1 : 700 cups, only ~186 sold
function sHook(t) {
  CL.paperBg(ctx, t, { halftone: .4 });
  const cols = 28, s = 21, gap = 8, x0 = (W - cols * (s + gap) + gap) / 2, y0 = 520;
  const rv = E.out3(seg(t, 1.9, 3.3)); const sold = t < 6.4 ? 700 : Math.round(lerp(700, 186, E.outExpo(seg(t, 6.4, 7.4))));
  cupGrid(ctx, x0, y0, cols, 700, sold, s, gap, t, rv, seg(t, 6.6, 7.2));
  // headline numbers
  if (t < 6.5) { CL.pixelText(ctx, '700', SAFE.left - 6, 450, { size: 200, px: 10, reveal: E.out3(seg(t, 2.25, 2.8)) }); text(ctx, 'CUPS A DAY · DESIGNED', 470, 380, { size: 30, weight: 900, alpha: seg(t, 2.8, 3.1) }); BB.mono(ctx, 'EVERY STORE IN INDIA', 472, 420, { size: 18, color: C.white, alpha: seg(t, 3.0, 3.3) }); }
  else { const p = seg(t, 6.55, 6.9); ctx.save(); const sc = lerp(1.5, 1, E.outExpo(p)); ctx.translate(SAFE.left, 450); ctx.scale(sc, sc); text(ctx, '~186', 0, 0, { size: 190, weight: 900, color: C.red, track: -8, alpha: E.out3(p) }); ctx.restore(); text(ctx, 'ACTUALLY SOLD', 570, 380, { size: 30, weight: 900, alpha: seg(t, 6.9, 7.2) }); BB.mono(ctx, 'ROUGH ESTIMATE', 572, 420, { size: 18, color: C.red, alpha: seg(t, 7.0, 7.3) }); }
  if (t < 1.9) { text(ctx, 'EVERY', SAFE.left, 700, { size: 120, weight: 900, alpha: seg(t, 0, .25) }); text(ctx, 'STARBUCKS', SAFE.left, 830, { size: 120, weight: 900, color: C.red, alpha: seg(t, .3, .55) }); text(ctx, 'IN INDIA', SAFE.left, 960, { size: 120, weight: 900, alpha: seg(t, .7, 1.0) }); }
  hudS(t, 'COLD OPEN');
}

// 1) TITLE 8.1 – 11.4
function sTitle(t) {
  CL.paperBg(ctx, t, { halftone: .7 });
  const [bx, by, br] = CL.boil(t, 3, 2); const cardIn = E.outBack(seg(t, 8.15, 8.6));
  CL.card(ctx, 70 + bx, 380 + by + (1 - cardIn) * 900, 940, 560, { rot: .03 + br, seed: 121, tone: 'kraft' }, (g, w, h) => BB.logo(g, w / 2, h / 2 - 40, .78, t, { p: seg(t, 8.45, 9.8) }));
  CL.tape(ctx, 140, 400 + (1 - cardIn) * 900, 160, -.5); CL.tape(ctx, 940, 400 + (1 - cardIn) * 900, 160, .45);
  CL.stamp(ctx, 'EPISODE 03', W / 2 + 120, 1010, seg(t, 10.3, 10.6), { size: 56, rot: -.08, sub: 'THE BIG BREAKDOWN' });
  const tp = seg(t, 10.55, 10.9); if (tp > 0) { text(ctx, 'STARBUCKS INDIA', SAFE.left, 1180, { size: 64, weight: 900, alpha: tp, track: -1 }); CL.highlight(ctx, SAFE.left + 2, 1206, 650, 78, seg(t, 10.7, 11.2), { seed: 8 }); text(ctx, 'THE 186-CUP STORE', SAFE.left + 6, 1268, { size: 64, weight: 900, alpha: tp, track: -1 }); }
}

// 2) THE VENTURE 11.4 – 25.4
function sVenture(t) {
  CL.paperBg(ctx, t, { graph: .4 });
  const [bx, by, br] = CL.boil(t, 5, 2);
  // 50/50 card
  const jv = E.outBack(seg(t, 11.6, 12.0)); const up = E.io3(seg(t, 15.0, 15.5));
  CL.card(ctx, 70 + bx, 330 + by + (1 - jv) * 1100 - up * 40, 940, 330, { rot: -.02 + br, seed: 131 }, (g, w, h) => {
    BB.mono(g, 'JOINT VENTURE · SINCE 2012', 40, 60, { color: '#5b5a57', size: 20, weight: 700 }); g.fillStyle = '#0b0b0c'; g.fillRect(40, 76, w - 80, 3);
    const sp = E.out3(seg(t, 12.84, 13.5)); const bw = (w - 80) / 2;
    g.fillStyle = '#0b0b0c'; g.fillRect(40, 110, bw * sp, 120); g.fillStyle = C.red; g.fillRect(40 + bw + 8, 110, (bw - 8) * E.out3(seg(t, 13.7, 14.4)), 120);
    text(g, 'STARBUCKS', 64, 175, { size: 46, weight: 900, color: C.white, alpha: sp }); text(g, '50%', 64, 214, { size: 30, weight: 800, color: C.white, alpha: sp });
    text(g, 'TATA', 40 + bw + 32, 175, { size: 46, weight: 900, alpha: seg(t, 14.2, 14.5) }); text(g, '50%', 40 + bw + 32, 214, { size: 30, weight: 800, alpha: seg(t, 14.2, 14.5) });
    BB.mono(g, 'TATA STARBUCKS PVT LTD', 40, h - 40, { color: '#7a7873', size: 15 });
  });
  CL.stamp(ctx, 'SINCE 2012', 820, 690, seg(t, 15.9, 16.2), { size: 44, rot: .1 });
  // map + counters
  const mp = seg(t, 16.5, 17.6); if (mp > 0) {
    regionMap(ctx, 380, 1040, 15, t, { reveal: E.out3(mp), cities: seg(t, 18.8, 20.0) });
    const n = Math.round(lerp(0, 505, E.outExpo(seg(t, 17.2, 18.2))));
    text(ctx, String(n), 900, 860, { size: 120, weight: 900, align: 'right', track: -4, alpha: mp }); BB.mono(ctx, 'STORES', 900, 900, { align: 'right', size: 20, color: C.white, alpha: mp });
    const c = Math.round(lerp(0, 81, E.outExpo(seg(t, 18.85, 19.6)))); if (t > 18.8) { text(ctx, String(c), 900, 1050, { size: 120, weight: 900, align: 'right', color: C.red, track: -4 }); BB.mono(ctx, 'CITIES', 900, 1090, { align: 'right', size: 20, color: C.white }); }
  }
  // plan: 1,000 stores by 2028 -> paused
  const pl = seg(t, 20.45, 20.8); if (pl > 0) {
    ctx.save(); ctx.fillStyle = `rgba(10,10,12,${.95 * E.io3(pl)})`; ctx.fillRect(0, 0, W, H); ctx.restore();
    text(ctx, 'THE PLAN', SAFE.left, 520, { size: 60, weight: 800, color: C.dim, alpha: pl });
    text(ctx, '1,000 STORES', SAFE.left - 4, 650, { size: 128, weight: 900, track: -5, alpha: seg(t, 21.1, 21.4) }); text(ctx, 'BY 2028', SAFE.left, 760, { size: 90, weight: 900, color: C.red, alpha: seg(t, 22.25, 22.5) });
    const bx0 = SAFE.left, by0 = 860, bw = 920; ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(bx0, by0, bw, 40); ctx.fillStyle = C.white; ctx.fillRect(bx0, by0, bw * .505 * E.out3(seg(t, 21.3, 22.3)), 40);
    BB.mono(ctx, '505 OPEN', bx0, by0 + 72, { size: 18, color: C.white }); BB.mono(ctx, '1,000', bx0 + bw, by0 + 72, { size: 18, align: 'right' });
    const ps = seg(t, 24.55, 24.9); if (ps > 0) { CL.sprite(ctx, PAUSE, W / 2 - 220, 1130, 18, PAL, { reveal: ps }); CL.stamp(ctx, 'PAUSED', W / 2 + 110, 1130, ps, { size: 90, rot: -.08 }); }
  }
  hudS(t, 'THE VENTURE');
}

// 3) THE TEMPLATE 25.4 – 40.7
function sTemplate(t) {
  CL.paperBg(ctx, t, { halftone: .35 });
  const [bx, by, br] = CL.boil(t, 9, 2); const go = E.io3(seg(t, 35.1, 35.5));
  ctx.save(); ctx.translate(0, -go * 1400);
  // Tata: fresh money stops
  const tp = E.outBack(seg(t, 25.6, 26.0));
  CL.card(ctx, 70 + bx, 320 + by + (1 - tp) * 1000, 440, 380, { rot: -.04 + br, seed: 141, tone: 'kraft' }, (g, w, h) => {
    text(g, 'TATA', 30, 80, { size: 64, weight: 900 }); BB.mono(g, 'FRESH CAPITAL', 32, 116, { size: 18, color: C.dim });
    const stop = seg(t, 26.7, 27.1); for (let k = 0; k < 4; k++) { const f = ((t * 1.4 + k / 4) % 1); if (stop > 0 && f > .35) continue; CL.sprite(g, COIN, 220, 160 + f * 180, 8, PAL); }
    if (stop > 0) { CL.cross(g, 220, 250, 70, stop, { lw: 10 }); BB.mono(g, 'NO NEW MONEY', 32, h - 30, { size: 20, weight: 700, color: C.red, alpha: stop }); }
  });
  // the global template card with three crossed-out items
  const gp = E.outBack(seg(t, 27.5, 27.9));
  CL.card(ctx, 540 - bx, 330 - by + (1 - gp) * 1000, 470, 760, { rot: .035 - br, seed: 143 }, (g, w, h) => {
    BB.mono(g, 'THE GLOBAL TEMPLATE', 30, 60, { color: '#5b5a57', size: 20, weight: 700 }); g.fillStyle = '#0b0b0c'; g.fillRect(30, 76, w - 60, 3);
    const items = [['3,000 SQ FT', 'FLAGSHIP STORES', 30.8], ['HIGH RENTS', 'PRIME HIGH STREETS', 32.58], ['₹400 A CUP', 'PREMIUM PRICING', 33.58]];
    items.forEach(([a, b, at], i) => { const p = seg(t, at - .05, at + .3); if (p <= 0) return; const y = 190 + i * 180; text(g, a, 30, y, { size: 54, weight: 900, color: '#0b0b0c', alpha: p }); BB.mono(g, b, 32, y + 34, { size: 16, color: '#6a6864', alpha: p }); CL.underline(g, 26, y + 56, 400, seg(t, at + .35, at + .7), { lw: 5 }); });
    const no = seg(t, 29.3, 29.7); if (no > 0) CL.stamp(g, "DOESN'T WORK HERE", w / 2, h - 90, no, { size: 34, rot: -.06, sub: 'TATA, AS REPORTED' });
  });
  CL.tape(ctx, 775, 340 + (1 - gp) * 1000, 160, .05);
  ctx.restore();
  // CEO flies in
  if (go > 0) {
    const fp = seg(t, 35.3, 38.2); const toXY = regionMap(ctx, 540, 900, 22, t, { reveal: E.out3(seg(t, 35.3, 36.2)), cities: 0 });
    const [mx, my] = toXY(19.08, 72.88); const sx = -60, sy = 380; const e = E.io3(fp);
    const px = lerp(sx, mx, e), py = lerp(sy, my, e) - Math.sin(Math.PI * e) * 160;
    ctx.save(); ctx.setLineDash([10, 10]); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); for (let k = 0; k <= 40; k++) { const u = e * k / 40; const x = lerp(sx, mx, u), y = lerp(sy, my, u) - Math.sin(Math.PI * u) * 160; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore();
    if (fp < 1) { const ang = Math.atan2(my - sy - Math.cos(Math.PI * e) * 160 * Math.PI, mx - sx) + Math.PI / 2; ctx.save(); ctx.translate(px, py); ctx.rotate(ang); CL.sprite(ctx, PLANE, 0, 0, 7, PAL); ctx.restore(); }
    if (fp >= 1) { ctx.fillStyle = C.red; ctx.fillRect(mx - 9, my - 9, 18, 18); }
    CL.label(ctx, 'MUMBAI', mx + 26, my - 18, { rot: -.03, fill: C.red, color: C.white, size: 22, alpha: seg(t, 37.9, 38.2) });
    const n1 = E.outBack(seg(t, 36.1, 36.5)), n2 = E.outBack(seg(t, 39.35, 39.75));
    if (n1 > 0) CL.card(ctx, 70, 330 + (1 - n1) * 900, 440, 200, { rot: -.03, seed: 151 }, (g, w, h) => { text(g, 'BRIAN NICCOL', 26, 80, { size: 42, weight: 900, color: '#0b0b0c' }); BB.mono(g, 'CEO, STARBUCKS', 28, 116, { size: 17, color: '#6a6864' }); BB.mono(g, 'FLEW IN FROM THE US', 28, 160, { size: 15, color: C.red, weight: 700 }); });
    if (n2 > 0) CL.card(ctx, 560, 1160 + (1 - n2) * 600, 450, 200, { rot: .03, seed: 153, tone: 'kraft' }, (g, w, h) => { text(g, 'N. CHANDRASEKARAN', 26, 80, { size: 34, weight: 900 }); BB.mono(g, 'CHAIRMAN, TATA SONS', 28, 116, { size: 17, color: C.dim }); BB.mono(g, 'ACROSS THE TABLE', 28, 160, { size: 15, color: C.red, weight: 700 }); });
  }
  hudS(t, 'THE TEMPLATE');
}

// 4) THE MATH 40.7 – 62.8
function sMath(t) {
  CL.paperBg(ctx, t, { graph: 1 });
  text(ctx, 'THE MATH', SAFE.left, 380, { size: 110, weight: 900, track: -4, alpha: seg(t, 40.8, 41.0) }); CL.underline(ctx, SAFE.left, 410, 520, seg(t, 41.0, 41.4), { lw: 8 });
  const shift = E.io3(seg(t, 56.9, 57.4));
  const [bx, by, br] = CL.boil(t, 23, 2); const np = E.outBack(seg(t, 41.9, 42.3));
  CL.card(ctx, 70 + bx, 470 + by + (1 - np) * 1200 - shift * 30, 940, 560, { rot: -.015 + br, seed: 161, scale: lerp(1, .9, shift) }, (g, w, h) => {
    BB.mono(g, 'BACK-OF-ENVELOPE · PER STORE', 40, 56, { color: C.red, size: 20, weight: 700 });
    const L = [['₹1,367 cr', 'REVENUE (FY, AS REPORTED)', 42.0], ['÷ 502 stores', '', 45.3], ['= ₹2.7 cr / store / yr', '', 47.6], ['= ~₹75,000 / day', '÷ 365', 50.75], ['÷ ₹400 / cup', '', 53.3], ['≈ 186 cups / day', '', 55.1]];
    L.forEach(([s, sub, at], i) => { const y = 130 + i * 70; const last = i === 5; if (last && t > at + .3) CL.highlight(g, 34, y - 50, 520, 66, seg(t, at + .3, at + .7), { seed: 14 }); text(g, typeOn(s, at, t, 28), 40, y, { size: 48, weight: 900, color: last && t > at + .5 ? C.white : '#0b0b0c', track: -1 }); if (sub) BB.mono(g, sub, w - 40, y - 8, { align: 'right', size: 15, color: '#7a7873', alpha: seg(t, at, at + .3) }); });
    BB.mono(g, 'ASSUMES ALL REVENUE COMES FROM ₹400 CUPS · ILLUSTRATIVE', 40, h - 24, { size: 13, color: '#7a7873' });
  });
  // capacity gauge: 186 of 700
  const gp = seg(t, 57.0, 57.5); if (gp > 0) {
    const cols = 35, s = 16, gap = 6, x0 = (W - cols * (s + gap) + gap) / 2, y0 = 1010;
    ctx.save(); ctx.globalAlpha = E.out3(gp); cupGrid(ctx, x0, y0, cols, 700, 186, s, gap, t, E.out3(seg(t, 57.0, 58.6)), 1); ctx.restore();
    BB.mono(ctx, 'MACHINES BUILT FOR 700 / DAY', x0, y0 - 18, { size: 18, color: C.white, alpha: gp });
  }
  const qp = seg(t, 59.7, 60.1); if (qp > 0) {
    ctx.save(); ctx.fillStyle = `rgba(10,10,12,${.93 * qp})`; ctx.fillRect(0, 0, W, H); ctx.restore();
    ctx.save(); ctx.translate(W / 2, 760); const sc = lerp(1.5, 1, E.outExpo(qp)); ctx.scale(sc, sc); text(ctx, '~1/4', 0, 40, { size: 260, weight: 900, align: 'center', color: C.red, track: -10, alpha: qp }); ctx.restore();
    text(ctx, 'OF THE CAPACITY', W / 2, 860, { size: 52, weight: 900, align: 'center', alpha: seg(t, 60.4, 60.7) }); CL.highlight(ctx, W / 2 - 310, 900, 620, 70, seg(t, 61.6, 62.0), { seed: 21, color: C.white }); text(ctx, 'IT PAYS RENT ON', W / 2, 955, { size: 52, weight: 900, align: 'center', color: '#0b0b0c', alpha: seg(t, 61.7, 61.9) });
  }
  hudS(t, 'THE MATH');
}

// 5) THE PACE 62.8 – 70.9
function sPace(t) {
  CL.paperBg(ctx, t, { graph: .6 });
  text(ctx, 'TO HIT 1,000 BY 2028', SAFE.left, 400, { size: 58, weight: 900, alpha: seg(t, 62.9, 63.2) });
  const gp = env(t, 63.1, 66.4, .25, .3); if (gp > 0) { const n = Math.round(lerp(505, 1000, E.outExpo(seg(t, 63.4, 64.4)))); text(ctx, '505 → ' + fmt(n), SAFE.left, 620, { size: 110, weight: 900, track: -4, alpha: gp }); const m = seg(t, 64.3, 64.6); text(ctx, '495 MORE STORES', SAFE.left, 740, { size: 74, weight: 900, color: C.red, alpha: gp * m }); CL.highlight(ctx, SAFE.left, 772, 560, 56, seg(t, 64.7, 65.1) * gp, { seed: 4, color: C.white }); text(ctx, 'IN ~2.5 YEARS', SAFE.left + 8, 816, { size: 44, weight: 900, color: '#0b0b0c', alpha: gp * seg(t, 64.8, 65.0) }); }
  const base = 1230, blk = 22, cols = 10;
  const draw = (x, n, at, col, dur, ghost) => { const p = seg(t, at, at + dur); const shown = Math.floor(n * Math.floor(p * 24) / 24); for (let i = 0; i < shown; i++) { const c = i % cols, r = Math.floor(i / cols); const xx = x + c * blk, yy = base - (r + 1) * blk; if (ghost) { ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.strokeRect(xx + 1.5, yy + 1.5, blk - 3, blk - 3); } else { ctx.fillStyle = col; ctx.fillRect(xx + 1, yy + 1, blk - 2, blk - 2); } } return base - Math.ceil(shown / cols) * blk; };
  const y1 = draw(170, 200, 66.3, C.white, 1.4, true); if (t > 66.5) { text(ctx, '~200', 280, y1 - 24, { size: 70, weight: 900, align: 'center' }); BB.mono(ctx, 'NEEDED / YEAR', 280, base + 40, { align: 'center', size: 18, color: C.white }); }
  const y2 = draw(690, 23, 69.6, C.red, .4, false); if (t > 69.7) { text(ctx, '23', 800, y2 - 24, { size: 110, weight: 900, align: 'center', color: C.red }); BB.mono(ctx, 'ADDED LAST YEAR', 800, base + 40, { align: 'center', size: 18, color: C.white }); }
  ctx.fillStyle = C.white; ctx.fillRect(80, base, 920, 3);
  if (t > 70.0) CL.stamp(ctx, '~1/9 OF THE PACE', W / 2 + 120, 560, seg(t, 70.0, 70.3), { size: 50, rot: -.06 });
  hudS(t, 'THE PACE');
}

// 6) THE RIVALS 70.9 – 83.4
function sRivals(t) {
  CL.paperBg(ctx, t, { halftone: .35 });
  const [bx, by, br] = CL.boil(t, 31, 2); const rp = E.outBack(seg(t, 71.0, 71.4)); const out = E.io3(seg(t, 78.6, 79.0));
  ctx.save(); ctx.globalAlpha = 1 - out * .85;
  CL.card(ctx, 70 + bx, 320 + by + (1 - rp) * 1200, 940, 640, { rot: .015 + br, seed: 171, tone: 'kraft' }, (g, w, h) => {
    BB.mono(g, 'REVENUE · RELATIVE TO STARBUCKS INDIA', 40, 56, { size: 18, color: C.dim, weight: 700 });
    const rows = [['STARBUCKS', 1, 71.0, C.white], ['BLUE TOKAI', .25, 71.86, C.red], ['THIRD WAVE', .25, 72.66, C.red]];
    rows.forEach(([n, v, at, col], i) => { const p = seg(t, at, at + .5); if (p <= 0) return; const y = 140 + i * 150; text(g, n, 40, y, { size: 48, weight: 900, alpha: p }); const bw = (w - 80) * v * E.outExpo(seg(t, i ? 73.5 : at, (i ? 73.5 : at) + .8)); for (let k = 0; k < bw / 14; k++) { g.fillStyle = col; g.fillRect(40 + k * 14, y + 20, 12, 40); } if (i) BB.mono(g, '~1/4 EACH', 40 + bw + 16, y + 48, { size: 18, color: C.white, weight: 700, alpha: seg(t, 74.4, 74.7) }); });
    const fp = seg(t, 76.1, 76.5); if (fp > 0) { BB.mono(g, 'FAR FEWER STORES · SMALLER FORMATS', 40, h - 60, { size: 20, color: C.white, weight: 700, alpha: fp }); }
    BB.mono(g, 'AS REPORTED · APPROXIMATE', 40, h - 28, { size: 14, color: C.dim });
  });
  // store footprints
  const sp = seg(t, 77.4, 78.2); if (sp > 0) { floorPlan(ctx, 300, 1260, 3000, 4.2, C.white, sp, '3,000 SQ FT'); floorPlan(ctx, 640, 1260, 900, 4.2, C.red, seg(t, 77.6, 78.3), 'SMALLER'); floorPlan(ctx, 860, 1260, 900, 4.2, C.red, seg(t, 77.8, 78.4), 'SMALLER'); }
  ctx.restore();
  if (out > 0) {
    const c = seg(t, 78.8, 79.4); for (let k = 0; k < 5; k++) CL.sprite(ctx, CUP, 200 + k * 170, 560 + (k % 2) * 30, 16, PAL, { reveal: clamp(c * 2 - k * .15) });
    text(ctx, 'INDIANS STILL', SAFE.left, 820, { size: 90, weight: 900, alpha: seg(t, 79.0, 79.3) }); text(ctx, 'WANT THE COFFEE', SAFE.left, 920, { size: 90, weight: 900, color: C.red, alpha: seg(t, 79.8, 80.1) });
    const fp = seg(t, 81.9, 82.4); if (fp > 0) { const f = floorPlan(ctx, W / 2, 1280, 3000, 3.4, C.white, fp, ''); CL.cross(ctx, W / 2, f.y0 + f.s / 2, 110, seg(t, 82.5, 83.0), { lw: 14 }); text(ctx, '3,000 SQ FT', W / 2, f.y0 + f.s / 2 + 12, { size: 34, weight: 900, align: 'center', alpha: fp }); }
  }
  hudS(t, 'THE RIVALS');
}

// 7) CHINA 83.4 – 92.9
function sChina(t) {
  CL.paperBg(ctx, t, { graph: .4 });
  CL.stamp(ctx, 'ALREADY HAPPENED', W / 2, 360, seg(t, 83.6, 83.9), { size: 62, rot: -.05, sub: 'IN CHINA' });
  const [bx, by, br] = CL.boil(t, 41, 2); const cp = E.outBack(seg(t, 85.0, 85.4));
  CL.card(ctx, 70 + bx, 480 + by + (1 - cp) * 1200, 940, 800, { rot: -.02 + br, seed: 181, tone: 'kraft' }, (g, w, h) => {
    BB.mono(g, 'STARBUCKS CHINA · APRIL (AS REPORTED)', 40, 56, { size: 18, color: C.dim, weight: 700 });
    const cx = 250, cy = 290, R = 170, px = 14; const fill = seg(t, 86.9, 87.8);
    for (let y = -R; y < R; y += px) for (let x = -R; x < R; x += px) { const d = Math.hypot(x + px / 2, y + px / 2); if (d > R) continue; let a = Math.atan2(x + px / 2, -(y + px / 2)); if (a < 0) a += Math.PI * 2; g.fillStyle = a / (Math.PI * 2) < .6 * fill ? C.red : 'rgba(255,255,255,0.75)'; g.fillRect(cx + x + 1, cy + y + 1, px - 2, px - 2); }
    text(g, '60%', 480, 260, { size: 120, weight: 900, color: C.red, alpha: seg(t, 87.0, 87.3) }); text(g, 'TO BOYU CAPITAL', 484, 316, { size: 34, weight: 900, alpha: seg(t, 89.0, 89.4) }); BB.mono(g, '40% KEPT BY STARBUCKS', 486, 352, { size: 16, color: C.white, alpha: seg(t, 89.4, 89.7) });
    const sp = seg(t, 90.3, 90.7); if (sp > 0) { const n = Math.round(lerp(0, 8000, E.outExpo(seg(t, 90.4, 91.2)))); text(g, fmt(n) + ' STORES', 40, 560, { size: 70, weight: 900, alpha: sp }); for (let k = 0; k < 8; k++) { CL.sprite(g, SHOP, 70 + k * 105, 650, 7, PAL, { reveal: clamp(sp * 2 - k * .1) }); if (t > 91.8 + k * .05) CL.label(g, 'LICENSED', 30 + k * 105, 700, { rot: -.1, size: 11, fill: C.red, color: C.white }); } }
  });
  hudS(t, 'IT HAPPENED BEFORE');
}

// 8) MY CALL 92.9 – 104.3
function sCall(t) {
  CL.paperBg(ctx, t, { graph: .5 });
  CL.stamp(ctx, 'MY CALL', W / 2, 330, seg(t, 93.14, 93.4), { size: 80, rot: -.05 });
  const dl = seg(t, 94.06, 94.4); if (dl > 0) { CL.label(ctx, 'DEADLINE: END OF 2027', W / 2 - 230, 420, { fill: C.white, color: '#0b0b0c', size: 26, rot: .02, alpha: dl }); }
  const A = E.outBack(seg(t, 96.5, 96.9)), B = E.outBack(seg(t, 99.6, 100.0)); const dead = seg(t, 101.6, 102.0);
  ctx.save(); ctx.globalAlpha = 1 - E.io3(dead) * .96;
  if (A > 0) CL.card(ctx, 70, 520 + (1 - A) * 1100, 940, 220, { rot: -.02, seed: 191, tone: 'kraft' }, (g, w, h) => { text(g, 'A', 40, 130, { size: 110, weight: 900, color: C.red }); text(g, 'SMALL-FORMAT STORES', 160, 100, { size: 50, weight: 900 }); text(g, 'GO NATIONWIDE', 160, 160, { size: 50, weight: 900, alpha: seg(t, 98.4, 98.8) }); });
  if (t > 99.0) text(ctx, 'OR', W / 2, 820, { size: 60, weight: 900, align: 'center', color: C.dim, alpha: seg(t, 99.0, 99.3) });
  if (B > 0) CL.card(ctx, 70, 860 + (1 - B) * 1100, 940, 220, { rot: .02, seed: 193, tone: 'kraft' }, (g, w, h) => { text(g, 'B', 40, 130, { size: 110, weight: 900, color: C.red }); text(g, 'STARBUCKS SELLS', 160, 100, { size: 50, weight: 900 }); text(g, 'PART OF ITS STAKE', 160, 160, { size: 50, weight: 900, alpha: seg(t, 100.3, 100.7) }); });
  ctx.restore();
  if (dead > 0) {
    const f = floorPlan(ctx, W / 2, 1150, 3000, 6.0, C.white, seg(t, 101.7, 102.4), '');
    text(ctx, '3,000 SQ FT', W / 2, f.y0 + f.s / 2 - 10, { size: 52, weight: 900, align: 'center', alpha: dead }); text(ctx, 'STORE', W / 2, f.y0 + f.s / 2 + 50, { size: 52, weight: 900, align: 'center', alpha: dead });
    CL.stamp(ctx, 'DEAD IN INDIA', W / 2, f.y0 + f.s + 90, seg(t, 103.4, 103.7), { size: 74, rot: -.1 });
  }
  hudS(t, 'THE CALL');
}

// 9) END 104.3 – end
function sEnd(t) {
  CL.paperBg(ctx, t, { halftone: .6 });
  const [bx, by, br] = CL.boil(t, 37, 2); const cp = E.outBack(seg(t, 104.3, 104.6));
  CL.card(ctx, 70 + bx, 420 + by + (1 - cp) * 1200, 940, 500, { rot: -.02 + br, seed: 199, tone: 'kraft' }, (g, w, h) => BB.logo(g, w / 2, h / 2 - 40, .78, t, { p: seg(t, 104.35, 105.1) }));
  CL.tape(ctx, 150, 440 + (1 - cp) * 1200, 160, -.45); CL.tape(ctx, 930, 440 + (1 - cp) * 1200, 160, .45);
  const f = seg(t, 104.6, 104.9); if (f > 0) { ctx.save(); ctx.translate(W / 2, 1040); const s = lerp(.85, 1, E.outBack(f)); ctx.scale(s, s); ctx.fillStyle = C.red; ctx.globalAlpha = E.out3(f); ctx.fillRect(-300, -52, 600, 104); text(ctx, 'FOLLOW FOR EP 04', 0, 18, { size: 50, weight: 900, align: 'center', track: -1 }); ctx.restore(); }
  text(ctx, '@shanmukhafterhours', W / 2, 1160, { size: 36, weight: 600, align: 'center', alpha: seg(t, 105.0, 105.4) });
}

// ---------------------------------------------------------------- timeline
const SCN = [[0, 8.1, sHook], [8.1, 11.4, sTitle], [11.4, 25.4, sVenture], [25.4, 40.7, sTemplate], [40.7, 62.8, sMath], [62.8, 70.9, sPace], [70.9, 83.4, sRivals], [83.4, 92.9, sChina], [92.9, 104.3, sCall], [104.3, 999, sEnd]];
const TR = { 8.1: ['mosaic', .5], 11.4: ['tear', .55], 25.4: ['tear', .55], 40.7: ['mosaic', .5], 62.8: ['tear', .55], 70.9: ['mosaic', .5], 83.4: ['tear', .55], 92.9: ['split', .5], 104.3: ['mosaic', .4] };
const SUBS_OFF = [[8.1, 11.4]];
function tearPts(p, seed) { const y = lerp(H + 80, -80, E.io5(p)); const pts = []; for (let x = -20; x <= W + 20; x += 18) pts.push([x, y + (hash(x * .13 + seed) - .5) * 26 + Math.sin(x * .01 + seed) * 18]); return pts; }
function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  let idx = SCN.findIndex(s => t >= s[0] && t < s[1]); if (idx < 0) idx = SCN.length - 1; const fn = SCN[idx][2];
  let tr = null; for (const k in TR) { const at = +k, [ty, d] = TR[k]; if (t >= at - d / 2 && t < at + d / 2) tr = { at, ty, d }; }
  const shake = (t > 6.55 && t < 6.85 ? 7 * (1 - seg(t, 6.55, 6.85)) : 0) + (t > 24.55 && t < 24.85 ? 6 * (1 - seg(t, 24.55, 24.85)) : 0) + (t > 103.4 && t < 103.7 ? 7 * (1 - seg(t, 103.4, 103.7)) : 0);
  ctx.save(); if (shake) ctx.translate(noise1(t * 45) * shake, noise1(t * 39 + 9) * shake);
  if (!tr) fn(t);
  else {
    const i2 = SCN.findIndex(s => s[0] === tr.at), outFn = SCN[i2 - 1][2], inFn = SCN[i2][2]; const p = seg(t, tr.at - tr.d / 2, tr.at + tr.d / 2);
    if (tr.ty === 'mosaic') { const blk = 1 + 30 * Math.pow(1 - Math.abs(p * 2 - 1), 1.4); const q = Math.max(1, Math.round(blk / 3) * 3); const main = ctx; CL.pixelate(main, q, g => { ctx = g; (p < .5 ? outFn : inFn)(t); ctx = main; }); }
    else if (tr.ty === 'tear') {
      outFn(t); const pts = tearPts(p, tr.at); const path = () => { ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); ctx.lineTo(W + 20, H + 100); ctx.lineTo(-20, H + 100); ctx.closePath(); };
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = -10; ctx.fillStyle = '#000'; path(); ctx.fill(); ctx.restore();
      ctx.save(); path(); ctx.clip(); inFn(t); ctx.restore();
      ctx.save(); ctx.strokeStyle = 'rgba(236,232,223,0.95)'; ctx.lineWidth = 7; ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y + 3)); ctx.stroke(); ctx.strokeStyle = C.red; ctx.lineWidth = 3; ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y + 9)); ctx.stroke(); ctx.restore();
    }
    else if (tr.ty === 'split') { inFn(t); const e = E.io5(p); const cy = H * .5, off = e * W * 1.05; if (p < 1) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, cy); ctx.clip(); ctx.translate(off, 0); outFn(t); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(0, cy, W, H - cy); ctx.clip(); ctx.translate(-off, 0); outFn(t); ctx.restore(); ctx.fillStyle = C.red; ctx.fillRect(0, cy - 4, W, 8 * (1 - e)); } }
  }
  ctx.restore();
  if (!SUBS_OFF.some(([s, e]) => t >= s && t < e)) BB.subs(ctx, t, SUBS, {});
  CL.finish(ctx, t, { dust: .8, leak: env(t, 0, 2, .1, 1.5) + env(t, 92.9, 94.5, .1, 1) });
  BB.post(ctx, t, { grain: .1 });
}
