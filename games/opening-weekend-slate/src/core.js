/* ===== THE RULES: how a film is made, sold, seen and remembered. No screen code in here. ===== */
const heroes = () => HEROES.filter(h => !h.ret), directors = () => DIRECTORS.filter(d => !d.ret), minBy = (a, f) => a.reduce((x, y) => f(y) < f(x) ? y : x), avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const SEASONS = [0, ['Sankranti', 1.45], ['Quiet month', .88], ['Exam month', .78], ['Summer holidays', 1.2], ['Summer holidays', 1.2], ['Schools reopen', .95], ['Monsoon', .9], ['Monsoon', .92], ['Normal month', 1], ['Dasara', 1.4], ['Normal month', 1], ['Christmas', 1.15]];
const season = w => SEASONS[woy(w)];
const rs = x => x >= 100 ? Math.round(x).toLocaleString('en-IN') : r1(x);
const newStar = h => ({ m: 1, fans: h.fans, busy: 0, bond: 0, known: 0 });
function newGame(o = {}) {
  const d = CONFIG.difficulty[o.diff || 'normal'], years = CONFIG.lengths[o.len || 'full'], W = makeWorld(); useWorld(W);
  const S = { v: 4, slate: [], nid: 1, calls: [], nextCall: 2, seen: {}, desk: null, notes: [], F: null, world: W, name: o.name || 'My Banner', diff: o.diff || 'normal', years, end: years * 12, week: 1, cash: d.cash, debt: 0, rescued: 0, prestige: 0, trust: 80, films: [], used: [], seq: {}, stage: 'board', story: [], dist: {}, raja: 0, price: Math.round(Math.max(CONFIG.raja[o.len || 'full'], d.cash * 1.2) * CONFIG.slate.price), stars: {}, dirs: {}, pairs: {}, trend: {}, net: TERR.map(() => 0), avail: {}, passed: [], gossip: null, rivals: RIVALS.map((r, i) => ({ id: r.id, value: [160, 90, 40][i], next: 0 })), rel: [], evs: [], boost: {}, feeMul: {}, infl: 1, streets: [], ottMul: 1, ottRel: {}, top: 0, paid: 0, said: [], rt: shuffle(RTITLE.concat()), year: 1, fresh: [], rep: 56 };
  HEROES.forEach(h => S.stars[h.id] = newStar(h)); DIRECTORS.forEach(x => S.dirs[x.id] = { known: 0 }); for (const g in GENRES) S.trend[g] = r2(rnd(.84, 1.18));
  const G = { S: ['mass', 'faction', 'myth', 'mass'], G: ['family', 'romcom', 'family'], I: ['thriller', 'horror', 'real', 'romcom'] };
  for (let y = 0; y <= years; y++) {
    const add = (id, w, s) => { w += y * 12; if (!S.rel.some(r => r.w === w)) S.rel.push({ id, w, s: r1(s), ...rivalFilm(S, id, G[id]) }); };
    [pick([1, 1, 2]), pick([4, 5]), pick([10, 10, 9, 12])].forEach(w => add('S', w, rnd(12, 24))); [pick([1, 2, 3]), pick([5, 6]), pick([8, 9]), pick([11, 12])].forEach(w => add('G', w, rnd(4, 9))); [3, 7, 9, 11].forEach(w => add('I', w - Math.floor(rnd(2)), rnd(1, 4)));
  }
  S.rel.sort((a, b) => a.w - b.w); openCasting(S); return S;
}
const RTOWN = ['Warangal', 'Rajahmundry', 'Kurnool', 'Nellore', 'Karimnagar', 'Ongole', 'Eluru', 'Kadapa', 'Khammam', 'Anantapur', 'Srikakulam', 'Bhimavaram', 'Nizamabad', 'Tenali', 'Machilipatnam', 'Adilabad', 'Hindupur', 'Kakinada', 'Suryapet', 'Chirala'], RKIND = { S: ['Tiger', 'Express', 'Warriors', 'Cyclone', 'Challenge'], G: ['Wedding', 'Cousins', 'Sisters', 'Tiffins', 'Summer'], I: ['Files', 'Lodge', 'Bypass', 'Shadows', 'Midnight', 'Tapes', 'Letters', 'Platform'] };
function rivalFilm(S, id, gs) { // a new title each time, and now and then a banner makes a sequel to its own film
  S.made = S.made || []; const mine = S.made.filter(f => f.id === id), old = S.made.slice(0, -20).filter(f => f.id === id && f.n < 3), has = t => S.made.some(f => f.t === t), next = f => { f.n++; return { g: f.g, t: `${f.t} ${f.n}` }; }; if (old.length && rnd() < .16) return next(pick(old));
  S.rn = (S.rn || 0) + 1; let t = S.rt[S.rn - 1]; for (let i = 0; i < 80 && (!t || has(t)); i++) t = `${pick(RTOWN)} ${pick(RKIND[id])}`; if (has(t)) return next(mine.sort((p, q) => p.n - q.n)[0]);
  const f = { g: pick(gs), t }; S.made.push({ id, ...f, n: 1 }); return f;
}
/* ---- people: fees, pull, who is free, what you know about them ---- */
const heroFee = (S, h) => r1(Math.max(.2, h.fee * clamp(S.stars[h.id].m, .7, 2) * S.infl * (S.feeMul[h.id] || 1) * (1 - .05 * S.stars[h.id].bond)));
const heroPull = (S, h) => Math.max(.5, h.pull * clamp(S.stars[h.id].m, .7, 1.45) + (S.boost[h.id] || 0)), dirFee = (S, d) => r2(d.fee * S.infl);
const fameFor = (S, i) => Math.round(CONFIG.levels[i][0] * (S.years < 10 ? .55 : 1));
const level = S => { for (let i = S.top || 0; i < CONFIG.levels.length; i++) if (S.prestige >= fameFor(S, i)) S.top = i; return S.top || 0; };
const reading = s => clamp(Math.round((s.hv - 33) / 10.5), 1, 5), waitFor = (S, h) => Math.max(0, S.stars[h.id].busy - S.week);
const hero = F => HEROES.find(h => h.id === F.hero), dirr = F => DIRECTORS.find(d => d.id === F.dir), pairKey = (a, b) => [a, b].sort().join('|');
const freeDirs = S => directors().filter(d => (S.dirs[d.id].busy || 0) <= S.week), minHero = S => Math.min(...heroes().map(h => heroFee(S, h) * .5)) + .15;
const crewFee = (s, k, i) => r2(Math.max(.05, CREW[k].who[i][2] * SCALES[s.sc].crew)), castFor = F => heroes().filter(h => !F.lost.includes(h.id) && (h.fee <= SCALES[F.s.sc].cap || h.id === F.hero0 || F.d.hero && h.id === F.hero)), dirsFor = F => directors().filter(d => d.fee <= SCALES[F.s.sc].dcap || F.sp === 'sequel' && d.id === F.sigD); // the size of the film decides who would come
const crewMin = (S, s) => r2(Object.keys(CREW).reduce((a, k) => a + Math.min(...S.avail[k].map(i => crewFee(s, k, i))), 0)), dirMin = S => Math.min(...(freeDirs(S).length ? freeDirs(S) : directors()).map(d => d.fee));
function openCasting(S) { // before every film: some stars are booked, and only three people per department are free
  heroes().forEach(h => { const z = S.stars[h.id]; if (z.busy <= S.week && S.films.length && !S.slate.some(f => f.hero === h.id) && h.fee > 1 && rnd() < .3) z.busy = S.week + Math.floor(rnd(1, 4)); });
  for (const k in CREW) S.avail[k] = [rnd() < .75 ? 0 : 1, rnd() < .5 ? 2 : pick([1, 2]), rnd() < .6 ? 3 : 4].filter((x, i, a) => a.indexOf(x) === i); for (const k in CREW) if (S.avail[k].length < 3) S.avail[k] = [0, S.avail[k][0], S.avail[k][1]].filter((x, i, a) => a.indexOf(x) === i);
  if (S.cash < 9) for (const k in CREW) S.avail[k][0] = 0;
  for (const k in CREW) S.avail[k] = S.avail[k].filter((x, i, a) => a.indexOf(x) === i); for (const k in CREW) if (S.avail[k].length < 3) S.avail[k] = [0, 1, S.avail[k][S.avail[k].length - 1]].filter((x, i, a) => a.indexOf(x) === i);
}
/* ---- scripts ---- */
function dealScripts(S, o = {}) { // o.g: genres wanted, o.sc: sizes wanted. Returns three scripts
  S.infl = r2(1 + CONFIG.rich.max * clamp((S.cash - CONFIG.rich.from) / CONFIG.rich.span, 0, 1)); // everyone quotes higher once you are rich
  const onDesk = i => S.slate.some(f => f.s && f.s.i === i || (f.offer || []).some(x => x.i === i)); let pool = SCRIPTS.map((s, i) => i).filter(i => !S.used.includes(i) && !onDesk(i)); if (pool.length < 6) { S.used.forEach(i => S.seq[i] = (S.seq[i] || 1) + 1); S.used = []; pool = SCRIPTS.map((s, i) => i).filter(i => !onDesk(i)); }
  const make = (i, sc) => { const x = { i, t: SCRIPTS[i][0] + (S.seq[i] ? ' ' + S.seq[i] : ''), g: SCRIPTS[i][1], p: SCRIPTS[i][2], sc }; x.q = Math.round(clamp(30 + 65 * (rnd() + rnd() * 1.1) / 2.1 + 2, CONFIG.quality.scriptMin, CONFIG.quality.scriptMax)); x.hv = clamp(x.q + rnd(-11, 11), 38, 85); x.fee = r1(.2 + need(x).req * .035 + Math.max(0, x.hv - 55) * .02); return x; };
  openCasting(S); if (o.sc) { const out = [], A = shuffle(pool); for (const strict of [2, 1, 0]) A.forEach(i => { if (out.length > 2 || out.some(x => x.i === i)) return; const c = SCRIPTS[i][3].filter(x => o.sc.includes(x)); if (c.length && (strict < 1 || !o.g || o.g.includes(SCRIPTS[i][1])) && (strict < 2 || !out.some(x => x.g === SCRIPTS[i][1]))) out.push(make(i, pick(c))); }); return out; }
  const out = [], ok = i => !out.some(o => o.i === i || o.g === SCRIPTS[i][1]), easy = sc => SCALES[sc].price[0] * 1.3 <= S.cash, sizes = shuffle(Object.keys(SCALES)), first = sizes.filter(easy)[0] || 'art';
  [first, ...sizes.filter(x => x !== first)].forEach(sc => { if (out.length < 3 && (easy(sc) || S.cash > SCALES[sc].price[0] * .8)) { const c = shuffle(pool).find(i => ok(i) && SCRIPTS[i][3].includes(sc)); if (c !== undefined) out.push(make(c, sc)); } });
  shuffle(pool).forEach(i => { if (out.length < 3 && ok(i)) out.push(make(i, SCRIPTS[i][3][SCRIPTS[i][3].length - 1])); }); S.offer = shuffle(out);
  if (S.films.length && rnd() < CONFIG.mystery) { const o = S.offer.find(o => ['art', 'small', 'mid'].includes(o.sc)); if (o) { o.mys = 1; o.q = Math.round(rnd() < .5 ? rnd(34, 50) : rnd(84, 95)); o.fee = r1(Math.max(.2, o.fee * .5)); o.hv = 58; } }
  if (!S.offer.some(s => canMake(S, s, 'share'))) { const c = shuffle(pool).find(i => SCRIPTS[i][3].includes('art') && !S.offer.slice(1).some(o => o.i === i)); S.offer[0] = make(c === undefined ? SCRIPTS.findIndex((x, i) => x[3].includes('art') && !S.offer.slice(1).some(o => o.i === i)) : c, 'art'); }
  return S.offer;
}
const polishFee = s => r1(CONFIG.deals.polishCost + need(s).req * CONFIG.deals.polishShare), dealCost = (s, d) => d === 'share' ? r2(s.fee * .3) : d === 'polish' ? r2(s.fee + polishFee(s)) : s.fee;
const estimate = s => avg(SCALES[s.sc].price), priceOf = (S, sc) => SCALES[sc].price.map(x => Math.round(x * S.infl));
/* who pays is decided once, when the whole price is known. now: paid today. amt: what somebody else puts in today */
const lend = S => 8 + Math.max(0, S.cash) * .9 + S.prestige * .3, preSold = F => F.sp === 'fest';
function payPlan(S, F, k, T = r2(committed(S, F) + sliderCost(F))) {
  const half = x => r2(x * CONFIG.payNow), amt = preSold(F) ? 0 : k === 'loan' ? r1(Math.min(T * CONFIG.loan.share, lend(S))) : k === 'co' ? r1(Math.min(T * CONFIG.coShare, 12 + S.cash * .5 + S.prestige)) : k === 'adv' ? r1(Math.min(T * .26 * S.trust / 80, 6 + S.cash * .5 + S.prestige * .5)) : 0, now = k === 'co' ? r2(amt + half(T - amt)) : half(T), after = r2(S.cash + amt - now);
  return { T, amt, now, later: r2(T - now), after, back: k === 'loan' ? r1(amt * (1 + CONFIG.loan.flat)) : 0, share: k === 'co' ? amt / T : 0, ok: after >= -.02 };
}
const loanDue = F => r2(F.fund.amt * (1 + CONFIG.loan.flat));
const canMake = (S, s, d) => dealCost(s, d) + (S.F && S.F.d.hero ? heroCost(S, S.F) + (S.F.extra || 0) : minHero(S)) + (S.F && S.F.dirFix ? dirFee(S, dirr(S.F)) : dirMin(S) * S.infl) + crewMin(S, s) + minBudget({ s }) <= purse(S, S.F) + .001;
const blankFilm = S => ({ id: S.nid++, no: S.nid, born: S.week, d: {}, s: null, sp: '', deal: 'flat', q: 0, o: 0, f: 0, wk: 0, wait: 0, hin: 0, aud: 0, leak: 0, sg: [0, 0, 0, 0], as: [0, 0, 0, 0], writerCut: 0, heroCut: 0, bid: 1, lost: [], crew: {}, got: 0, terr: null, ott: null, fund: { k: 'own', amt: 0 }, scriptCost: 0, avail: null, tro: [], log: [] });
function startFilm(S, k, deal) { // a new film on the slate, or a script for a film that already has a star or a date
  const s = S.offer[k], D = CONFIG.deals, F = S.F || blankFilm(S); if (!S.slate.includes(F)) S.slate.push(F); S.used.push(s.i); F.s = s; F.deal = deal; F.d.script = 1; F.avail = JSON.parse(JSON.stringify(S.avail)); passScripts(S, s);
  for (const c in CREW) F.crew[c] = S.avail[c][1]; if (deal === 'flat') F.scriptCost = s.fee; if (deal === 'share') { F.scriptCost = r2(s.fee * .3); F.writerCut = D.writerShare; }
  if (deal === 'polish') { F.scriptCost = r2(s.fee + polishFee(s)); F.polish = Math.round(rnd() < .75 ? rnd(4, 8) : rnd(-4, 0)); F.q += F.polish; } if (F.offer) F.offer = null; else S.desk = null; S.F = F; go(S);
}
function passScripts(S, s) { // what you turn down can come back as somebody else's hit
  S.offer.forEach(o => { if (o.i !== s.i && !o.mys && rnd() < .55) { const by = pick(['S', 'G', 'I']); S.used.push(o.i); S.passed.push({ t: o.t, g: o.g, q: o.q, req: need(o).req, by, w: S.week + Math.floor(rnd(4, 9)) }); } });
}
/* ---- money before the shoot ---- */
const heroCost = (S, F) => r2(heroFee(S, hero(F)) * ({ full: 1, share: CONFIG.deals.heroHalf, control: CONFIG.deals.heroControl })[F.hdeal] * (F.bid || 1));
const crewCost = F => r2(Object.keys(CREW).reduce((a, k) => a + crewFee(F.s, k, F.crew[k]), 0)), sliderCost = F => F.b ? F.b.prod + F.b.music + F.b.vfx + F.b.promo : 0;
const committed = (S, F) => r2((F.scriptCost || 0) + (F.extra || 0) + (F.hero ? heroCost(S, F) : 0) + (F.dir ? dirFee(S, dirr(F)) + crewCost(F) : 0)), minBudget = F => { const G = need(F.s); return r1(G.req * .05 + .4); };
const purse = (S, F) => 2 * (S.cash + (F && preSold(F) ? 0 : lend(S))); // the dearest film anybody would let you start: half today, half before it opens
const needAfter = (S, F) => (F.hero ? 0 : minHero(S)) + (F.dir ? 0 : dirMin(S) * S.infl + crewMin(S, F.s)) + minBudget(F), affords = (S, F) => committed(S, F) + needAfter(S, F) <= purse(S, F) + .001;
function limits(S, F) { const G = need(F.s), p = heroPull(S, hero(F)); return { prod: [Math.max(.1, Math.floor(G.req * .5) / 10), r1(G.req * 1.4)], music: [.1, r1(G.music * 2)], vfx: [0, r1(G.vfx * 2)], promo: [.2, r1(1.5 + p * .7)] }; }
const promoNeed = (S, F) => .25 + heroPull(S, hero(F)) * .4;
function preset(S, F, k) { // spreads what you can afford the way the genre needs it
  const G = need(F.s), L = limits(S, F), want = { prod: G.req, music: G.music, vfx: G.vfx, promo: promoNeed(S, F) }, m = { lean: .5, balanced: .92, grand: 1.25 }[k], floor = { ...L }, min = L.prod[0] + L.music[0] + L.promo[0], free = Math.max(min, Math.min(purse(S, F), S.cash * (k === 'grand' ? 1.7 : k === 'balanced' ? 1.2 : 1)) - committed(S, F)); F.b = {};
  let sum = 0; for (const x in want) { F.b[x] = clamp(want[x] * m, L[x][0], L[x][1]); sum += F.b[x]; } if (sum > free) { const z = clamp((free - min) / (sum - min), 0, 1); for (const x in want) F.b[x] = L[x][0] + (F.b[x] - L[x][0]) * z; }
  const near = sum <= free - .3 ? Math.round : Math.floor; for (const x in F.b) F.b[x] = Math.max(L[x][0], near(F.b[x] * 10 + 1e-6) / 10);
}
const prodScore = F => Math.min(100, 100 * F.b.prod / need(F.s).req);
const who = F => Object.keys(CREW).map(k => CREW[k].who[F.crew[k]]), teamAudio = F => who(F).reduce((a, x) => a + x[5], 0), hab = F => HABITS[hero(F).hab];
/* ---- how long it takes: the size of the film decides, and a few people move it by a month ---- */
const shootWhy = F => [F.hero && hab(F).w ? [hab(F).w, hero(F).n.split(' ')[0], hab(F).n] : 0, F.dir && dirr(F).w ? [dirr(F).w, dirr(F).n.split(' ')[0], dirr(F).w > 0 ? 'Shoots big, and slowly' : 'Shoots fast'] : 0, F.wk ? [F.wk, 'Delays so far', ''] : 0].filter(Boolean);
const shootM = F => Math.max(1, SCALES[F.s.sc].sh + shootWhy(F).reduce((a, x) => a + x[0], 0)), editM = F => SCALES[F.s.sc].ed;
const daysGap = (F, h = hero(F)) => Math.max(0, 1 - h.days / need(F.s).days);
function signHero(S) { // sometimes Simha wants the same star
  const F = S.F, h = hero(F); F.heroCut = F.hdeal === 'share' ? CONFIG.deals.heroShare : 0; F.wait = waitFor(S, h); if (!F.stolen && !F.sp && S.films.length && h.fee > 2.5 && rnd() < .22) { F.stolen = 1; S.stage = 'steal'; } else signed(S);
}
const pleadOdds = (S, F) => clamp(.22 + (reading(F.s) - 2) * .13 + S.stars[F.hero].bond * .14, .1, .85);
function steal(S, k) { const F = S.F, gone = () => { F.lost.push(F.hero); F.gone = F.hero; S.stars[F.hero].busy = S.week + 6; F.hero = null; F.heroCut = 0; F.wait = 0; F.d.hero = 0; F.sig = null; S.stage = 'hero'; }; if (k === 'match') { F.bid = 1.3; signed(S); } else if (k === 'read') { if (rnd() < pleadOdds(S, F)) { F.stayed = 1; signed(S); } else gone(); } else { S.rivals[0].value = r1(S.rivals[0].value - 4); gone(); } }
const askCost = h => r1(Math.max(.1, h.fee * .02)), askAround = (S, h) => { S.F.extra = r2((S.F.extra || 0) + askCost(h)); S.stars[h.id].known = 1; };
function lockBudget(S, k = 'own') { // the bill is written here. Half of it leaves your purse today
  const F = S.F, P = payPlan(S, F, k); F.cost = F.budget = P.T; if (!preSold(F)) F.fund = { k, amt: P.amt, share: P.share }; S.cash = r2(S.cash + P.amt - P.now); F.due = P.later; F.aud += teamAudio(F); F.o += hab(F).o || 0; if (['art', 'small'].includes(F.s.sc)) F.o += hab(F).small || 0; F.d.budget = 1; S.stage = 'file';
}
const PACE = { rush: { n: 'Day and night', t: 'A month faster. A tired crew.', w: -1, q: -5, risk: .3 }, normal: { n: 'Normal pace', t: 'As planned.', w: 0, q: 0, risk: 0 }, slow: { n: 'No hurry', t: 'A month more, for better takes.', w: 1, q: 4, c: 5, risk: -.15 } };
const PLACE = { set: { n: 'Studio set', t: 'Safe and dry. Looks like a set.', q: -1, risk: -.15 }, city: { n: 'Real streets', t: 'Feels alive. Crowds, rain and dogs included.', q: 2, risk: .25 }, abroad: { n: 'Songs abroad', t: 'Snow, sarees and a bigger opening.', c: 6, o: 8, risk: .05 } };
const pct = (F, x) => Math.max(.1, r1((F.budget || estimate(F.s)) * x / 100));
function bill(S, F, c) { F.cost = r2(F.cost + c); if (F.res) S.cash = r2(S.cash - c); else F.due = r2(F.due + c); } // everything goes on the film's bill. Once it is running, you pay cash
const pay = (S, F, x) => bill(S, F, pct(F, x));
function setPlan(S, a, b) { const F = S.F, A = PACE[a], B = PLACE[b], sh = Math.max(1, shootM(F) + A.w); F.pace = a; F.place = b; F.q += A.q + (B.q || 0); F.o += B.o || 0; if (A.c) pay(S, F, A.c); if (B.c) pay(S, F, B.c); roll(S, F, 1 + (rnd() < .3 + A.risk + B.risk ? 1 : 0), sh, editM(F)); S.stage = 'file'; }
/* ---- situations ---- */
const ACTION = ['mass', 'faction', 'myth', 'thriller'], fansOf = (S, F) => S.stars[F.hero].fans, WHEN = { // extra conditions, so a situation never contradicts the film
  rain: (S, F) => F.place === 'city', village: (S, F) => F.place === 'city', song: (S, F) => F.place !== 'abroad' && need(F.s).music >= .9, injury: (S, F) => ACTION.includes(F.s.g), rewrite: (S, F) => hero(F).ego > 30, fight: (S, F) => hero(F).ego > 30, night: (S, F) => F.pace !== 'rush',
  benefit: (S, F) => fansOf(S, F) >= 60, fanwar: (S, F) => fansOf(S, F) >= 60, venue: (S, F) => fansOf(S, F) >= 60, hike: (S, F) => ['mid', 'big', 'pan'].includes(F.s.sc), promo: (S, F) => hero(F).fee >= 4 && hero(F).hab !== 'talk', viral: (S, F) => need(F.s).music >= .9 && F.crew.music > 0, poach: (S, F) => F.crew.camera > 0,
  bomb: (S, F) => F.qf >= 58, hindi: (S, F) => F.lang !== 'pan' && F.qf >= 60, piracy: (S, F) => !F.pir, flood: (S, F) => woy(F.week) >= 6 && woy(F.week) <= 10, tour: (S, F) => F.qf >= 58, shows: (S, F) => F.qf >= 66, pull: (S, F) => F.qf >= 60 && !F.cx.low, less: (S, F) => F.cx.low
};
function nextEvent(S, ph) {
  const F = S.F; F.seen = F.seen || []; if (ph === 'run') { const o = F.terr.map((t, i) => [t, i]).filter(([t]) => !t.off && t.pick !== 'own').sort((a, b) => b[0].exp - a[0].exp)[0]; if (o) F.cx = { t: o[1], d: o[0].pre ? 0 : o[0].pick === 'mg' ? o[0].b : o[0].a, low: truth(S, F).reg[o[1]] < terrNow(o[0]) ? 1 : 0 }; }
  let l = EVENTS.filter(e => e.ph === ph && !F.seen.includes(e.id) && (!e.if || e.if(F)) && (!WHEN[e.id] || WHEN[e.id](S, F))); if (!l.length) return ph === 'run' ? goFinal(S) : go(S); const fresh = l.filter(e => !S.evs.includes(e.id)); if (fresh.length) l = fresh;
  const bag = []; l.forEach(e => { const n = e.ego ? Math.ceil(hero(F).ego / 25) : 2 * (e.hot || 1); for (let i = 0; i < n; i++) bag.push(e); }); const e = pick(bag); F.seen.push(e.id); S.evs = [e.id, ...S.evs].slice(0, 12); S.ev = e.id; S.stage = 'event';
}
const evCost = (F, e, k) => e[k][1].c ? pct(F, e[k][1].c) : 0;
function applyEff(S, F, x) { ['q', 'o', 'f', 'hin', 'aud', 'leak'].forEach(k => { if (x[k]) F[k] += x[k]; }); if (x.w) slip(S, F, x.w); const z = S.stars[F.hero]; if (x.fan) { z.fans = clamp(z.fans + x.fan, 5, 100); z.bond = clamp(z.bond + (x.fan > 0 ? .5 : -1), -3, 3); } if (x.di && F.cx) S.dist[F.cx.d] = (S.dist[F.cx.d] || 0) + x.di; if (x.tr) S.trust = clamp(S.trust + x.tr, 30, 100); }
function chooseEvent(S, k) { const F = S.F, e = EVENTS.find(x => x.id === S.ev), x = e[k][1]; if (x.c) pay(S, F, x.c); applyEff(S, F, x); if (x.p) { const w = rnd() < x.p, res = w ? x.x : x.y; applyEff(S, F, res); F.last = { win: w, x: res }; } else F.last = { x }; }
function afterEvent(S) { const F = S.F, e = EVENTS.find(x => x.id === S.ev); if (e.ph === 'run') return goFinal(S); if (e.ph === 'shoot' && !F.wrapped && S.week >= F.wrapAt) wrapUp(S, F); go(S); }
function wrapShoot(S, F) { // directors run over, entourages eat: it lands on the bill before release
  const a = F.budget * dirr(F).over, b = F.budget * (hab(F).cost || 0) / 100; F.over = r2(a + b); F.overWhy = [a > 0.005 ? 'dir' : 0, b > 0.005 ? 'hero' : 0].filter(Boolean); F.due = r2(F.due + F.over); F.cost = r2(F.cost + F.over); F.wrapped = 1; F.wrapAt = Math.min(F.wrapAt, S.week);
}
/* ---- the film itself: one overall quality, four things people notice, four audiences ---- */
const vfxRatio = F => { const n = need(F.s).vfx; return n < .3 ? 1 : F.b.vfx / n; }, cst = (F, k) => CREW[k].who[F.crew[k]][1] - 3;
function appraise(S, F, o = {}) { // o.script: which script score to believe. o.deep: include what nobody can see yet
  const G = need(F.s), Q = CONFIG.quality, h = hero(F), d = dirr(F), sc = o.script ?? F.s.q, skill = d.unk && !S.dirs[d.id].known && !o.deep ? 62 : d.skill, craft = h.unk && !S.stars[h.id].known && !o.deep ? 60 : h.craft, H = o.deep ? hab(F).as || [0, 0, 0, 0] : S.stars[h.id].known ? hab(F).as || [0, 0, 0, 0] : [0, 0, 0, 0];
  const c1 = o.deep || S.pairs[pairKey(h.id, d.id)] !== undefined ? chem(S, h.id, d.id) : 0, c2 = o.deep || S.pairs[pairKey(d.id, 'music' + F.crew.music)] !== undefined ? chem(S, d.id, 'music' + F.crew.music) : 0, mq = o.deep || !F.s.mys ? 1 : 1, gapD = daysGap(F), short = clamp(1 - vfxRatio(F), 0, 1), fitG = d.g.includes(F.s.g), heroFit = h.g.includes(F.s.g), ps = prodScore(F);
  let q = Q.shift + Q.script * sc + Q.director * skill + Q.production * ps + F.q + (fitG ? 2.5 : -2) + (d.best.includes(F.s.sc) ? 1.5 : -3) + cst(F, 'vfx') * 1.5 * Math.min(1, G.vfx / 9) - gapD * CONFIG.daysPenalty + (heroFit ? 1 : -1.5) + cst(F, 'camera') * 1.2 + cst(F, 'editor') * (sc < 60 ? 1.8 : .7) + (craft - 66) * .07 + c1 * .7 + c2 * .3 - short * Q.vfxPenalty * Math.min(1, G.vfx / 6) + avg(H) * mq;
  if (F.hdeal === 'control') q += CONFIG.deals.heroControlQuality; q = clamp(q, 12, 98); const e = F.q * .5;
  const A = [sc * .88 + skill * .12 + d.bias[0] * .8 + cst(F, 'editor') * 1.5 + H[0], 24 + ps * .32 + Math.min(1.25, vfxRatio(F)) * (G.vfx > 3 ? 22 : 10) + cst(F, 'stunts') * (ACTION.includes(F.s.g) ? 4 : 1.5) + cst(F, 'camera') * 3 + cst(F, 'vfx') * (G.vfx > 3 ? 4 : 1) + d.bias[1] + H[1], 44 + cst(F, 'music') * 8 + Math.min(1.4, F.b.music / G.music) * 17 + d.bias[2] + c2 + H[2], craft * .72 + 18 + (heroFit ? 4 : -8) - gapD * 22 + c1 * 1.4 + d.bias[3] + H[3]].map((x, i) => clamp(x + e + F.as[i], 5, 99));
  return { q, asp: A, sat: seats(S, F, q, A) };
}
const seats = (S, F, q, A) => SEG.map((_, k) => clamp(.52 * q + .48 * LIKE[k].reduce((a, w, i) => a + w * A[i], 0) + TASTE[F.s.g][k] * .75 + F.sg[k], 5, 99));
const real = (S, F) => appraise(S, F, { deep: 1 }), quality = (S, F) => real(S, F).q;
function team(S, F) { const a = appraise(S, F, { script: F.s.hv }); return F.test ? { q: F.test.q, asp: a.asp, sat: F.test.sat } : a; } // what your own people believe
function trade(S, F) { // what buyers believe: the star, the trailer, the genre and how good your last films were. Never the script
  const a = appraise(S, F, { script: 56 }), d = dirr(F), q = clamp(S.rep + ((d.unk && !S.dirs[d.id].known ? 60 : d.skill) - 72) * .14 + (F.d.post ? clamp((real(S, F).q - 62) * CONFIG.slate.smell, -8, 9) : 0), 42, 84), A = [q, a.asp[1], a.asp[2], q + 2]; return { q, asp: A, sat: seats(S, { ...F, sg: [0, 0, 0, 0] }, q, A) };
}
const guess = (S, F) => team(S, F).q;
function testScreen(S) { const F = S.F, a = real(S, F); pay(S, F, 1.5); F.test = { q: clamp(a.q + rnd(-3, 3), 5, 99), sat: a.sat.map(x => clamp(x + rnd(-6, 6), 5, 99)) }; }
const POST = { lock: { n: 'Lock the film', t: 'What we have is what they see.' }, trim: { n: 'Cut 20 minutes', t: 'Tighter story, fewer songs. Class and youth like it, families miss the songs.' }, item: { n: 'Add a big song', t: 'The front benches wake up. The critics put their pens away.', c: 4 }, reshoot: { n: 'Reshoot the climax', t: 'One month more. Great for a weak film, risky for a good one.', c: 7 } };
function doPost(S, k) {
  const F = S.F, q = quality(S, F), was = F.test ? real(S, F) : 0; F.postd = k; if (k === 'trim') { F.as[0] += 5; F.as[2] -= 7; F.sg[1] -= 3; F.sg[2] += 3; F.sg[3] += 5; F.q += 1; F.aud -= 30; } F.d.post = 1; if (k === 'item') { pay(S, F, 4); F.as[2] += 8; F.sg[0] += 6; F.sg[3] -= 7; F.o += 5; F.aud += 20; } if (k === 'reshoot') { pay(S, F, 7); F.postLen += 1; F.q += Math.round(q < 62 ? rnd(5, 9) : rnd(-4, 4)); }
  if (was) { const now = real(S, F); F.test = { q: clamp(F.test.q + now.q - was.q, 5, 99), sat: F.test.sat.map((x, i) => clamp(x + now.sat[i] - was.sat[i], 5, 99)) }; } F.editAt = S.week; F.readyAt = Math.min(S.end, S.week + F.postLen); nextEvent(S, 'pre');
}
/* ---- languages and dates ---- */
const langCost = (F, k) => LANGS[k].cost ? r1(F.budget * LANGS[k].cost + LANGS[k].fix) : 0;
function setLang(S, k) { const F = S.F, c = langCost(F, k); F.lang = k; bill(S, F, c); F.d.lang = 1; if (F.rel) go(S); else openTerr(S); }
const startWait = (S, F) => Math.max(0, F.hero && F.d.hero ? waitFor(S, hero(F)) : 0, F.dir ? (S.dirs[F.dir].busy || 0) - S.week : 0, F.scriptAt ? F.scriptAt - S.week : 0);
const eta = (S, F) => F.d.post ? F.readyAt : F.wrapped ? S.week + F.postLen : F.d.plan ? F.wrapAt + F.postLen : S.week + startWait(S, F) + (F.sp === 'crore' ? 2 : F.sp === 'rescue' ? 3 : F.s ? shootM(F) + editM(F) : 5); // the month it can be ready, as far as anybody knows
const rivalsAt = (S, w) => S.rel.filter(r => r.w === w), ownAt = (S, F, w) => S.slate.filter(f => f !== F && f.week === w).map(f => ({ sc: f.s ? f.s.sc : 'mid', g: f.s ? f.s.g : 'mass', t: f.s ? f.s.t : 'Your film' })).concat(S.films.filter(f => f.w === w && f.w <= S.week).map(f => ({ sc: f.sc, g: f.g, t: f.t })));
const isFree = (S, w) => w <= S.end && !S.slate.some(f => f !== S.F && f.week === w);
function firstFree(S, w) { while (w <= S.end && !isFree(S, w)) w++; return w <= S.end ? w : null; }
const announce = (S, w) => clamp(w - S.week - 1, 0, 6); // the longer people wait for a date, the bigger the first day
function lockDate(S, w) {
  const F = S.F; if (F.d.date) { if (F.d.budget) pay(S, F, CONFIG.postponeCostPct * 100); F.o -= (F.ann || 0) + 2; F.ann = 0; if (F.fest) { F.o -= F.fest; F.fest = 0; S.trust = clamp(S.trust - 8, 30, 100); S.dist[0] = (S.dist[0] || 0) - 1; } if (F.bday) { F.o -= 8; F.bday = 0; S.stars[F.hero].bond = clamp(S.stars[F.hero].bond - 1, -3, 3); } S.trust = clamp(S.trust - 2, 30, 100); F.moved = 1; } else { F.ann = announce(S, w); F.o += F.ann; }
  F.week = w; F.d.date = 1; F.clash = []; RIVALS.forEach(r => { if (rnd() < CONFIG.rivalMoveChance) { const c = S.rel.filter(x => x.id === r.id && x.w > S.week && !x.done && x.w !== w && Math.abs(x.w - w) <= 5).sort((a, b) => Math.abs(a.w - w) - Math.abs(b.w - w))[0]; if (c) { c.w = w; F.clash.push(r.id); } } }); if (F.clash.length) S.stage = 'clash'; else go(S);
}
function resolveClash(S, hold) { const F = S.F; if (!hold) { const n = firstFree(S, F.week + 1); if (n) { if (F.d.budget) pay(S, F, CONFIG.postponeCostPct * 100); F.week = n; F.d.date = 1; F.moved = 1; } } go(S); }
const alike = (a, b) => a === b ? 1.5 : [['mass', 'faction', 'myth'], ['family', 'romcom', 'horror'], ['thriller', 'real']].some(x => x.includes(a) && x.includes(b)) ? 1.15 : .7; // rivals who want the same audience hurt more
/* ---- the box office ---- */
const SCREENS = { limited: { n: 'Limited, 250 screens', t: 'Small opening. Good films grow from here.', cost: .02, o: .84, f: q => q >= 68 ? 1.22 : 1.04 }, regular: { n: 'Regular, 700 screens', t: 'The sensible number.', cost: .04, o: 1, f: () => 1 }, wide: { n: 'Everywhere, 1,500 screens', t: 'Huge first day. If talk is bad, it empties by Monday.', cost: .08, o: 1.16, f: q => q < 58 ? .82 : .97 } };
const DELIVERY = { safe: { n: 'ReelBeam Digital', t: 'Locked files, on time, to every projector.', cost: .025, late: .02, leak: 0 }, cheap: { n: 'PenDrive Express', t: 'A third of the price. 1 in 4 chance the keys arrive late: opening drops 15%.', cost: .008, late: .25, leak: 10 }, sponsor: { n: 'AdScreen Network', t: 'Free, but 20 minutes of ads before your film: final run drops 6%.', cost: 0, late: .05, leak: 0, f: -6 } };
const tired = (S, F) => Math.pow(CONFIG.slate.tired, S.films.filter(f => f.w < F.week && F.week - f.w <= 2).length); // the same banner month after month
function factors(S, F, q) {
  const C = CONFIG.crowd, h = hero(F), d = dirr(F), G = need(F.s), p = heroPull(S, h), fit = h.g.includes(F.s.g) ? C.genreMatch : C.genreMiss, fan = C.fansLow + C.fansSpan * S.stars[h.id].fans / 100, base = C.rate * (C.pullScale * Math.pow(p, C.pullPower) * fan * fit + d.pull * .7 * (d.g.includes(F.s.g) ? 1.1 : .9) + G.base + C.base), ps = clamp(F.b.promo / promoNeed(S, F), 0, 1.35), ms = clamp(F.b.music / G.music, 0, 1.4), dated = !!F.week, w = F.week || Math.min(S.end, eta(S, F));
  const comp = (wk, k) => { const s = rivalsAt(S, wk).reduce((a, r) => a + r.s * alike(r.g, F.s.g), 0) * .55 + ownAt(S, F, wk).reduce((a, r) => a + CONFIG.slate.own[r.sc] * alike(r.g, F.s.g), 0) * .55; return s ? 1 - k * s / (s + base) : 1; };
  return { base, fit, comp, sco: SCALES[F.s.sc].open * (S.raja ? 1.05 : 1), hype: C.hypeBase + C.hypePromo * ps + C.hypeMusic * ms, crew: 1 + cst(F, 'music') * .035 + cst(F, 'camera') * .015 + (ACTION.includes(F.s.g) ? cst(F, 'stunts') * .025 : 0), dem: dated ? season(w)[1] : .97, clash: !dated ? 1 : comp(w, CONFIG.clash.same), trend: F.tr || S.trend[F.s.g], tired: dated ? tired(S, F) : 1, so: SCREENS[F.screens || 'regular'].o, sf: SCREENS[F.screens || 'regular'].f(q), del: F.late ? .85 : 1, ev: 1 + F.o / 100, evf: 1 + F.f / 100, ps };
}
function shares(S, F) { // where the opening crowd is: star reach, genre and, for dubbed films, the other languages
  const g = GENRES[F.s.g], h = hero(F), av = (h.reach[0] + h.reach[1] + h.reach[2]) / 3, G7 = [g.terr[0], g.terr[1], g.terr[2], g.terr[3], 0, 0, g.terr[4]], w = TERR.map((t, i) => t.w * G7[i] * Math.pow(clamp(h.reach[i] / av, .2, 3), .75)), s = w.reduce((a, b) => a + b, 0), out = w.map(x => x / s), L = CONFIG.lang, k = SCALES[F.s.sc].out * g.north;
  if (F.lang === 'south' || F.lang === 'pan') { out[3] *= 1 + L.karnataka; out[4] = L.south * (h.reach[4] / 18 * .8 + .2) * k; } if (F.lang === 'pan') out[5] = L.north * (h.reach[5] / 20 * .85 + .15) * k; return out;
}
const mixSat = (sat, i) => TERR[i].mix.reduce((a, m, k) => a + m * sat[k], 0);
function calc(S, F, view, o = {}) { // plays the film week by week in all seven territories. view: whose opinion of the film to use
  const R0 = CONFIG.run, x = factors(S, F, view.q), sh = shares(S, F), G = need(F.s), H = x.base * x.sco * x.hype * x.crew * x.dem * x.clash * x.trend * x.tired * x.so * x.del * x.ev * CONFIG.difficulty[S.diff].crowd * CONFIG.slate.crowd * (o.noise || 1), wks = Array(8).fill(0), reg = [], op = [], we = [], sw = w => season(w)[1], W0 = F.week || Math.min(S.end, eta(S, F)), cw = [1, 2, 3, 4, 5, 6, 7].map(i => i < 4 ? Math.pow(1 / Math.max(1, sw(W0)), .35) : Math.sqrt(sw(W0 + 1) / sw(W0)) * (x.comp(W0 + 1, .12) + .02));
  TERR.forEach((T, i) => { if (!sh[i]) { reg.push(0); op.push(0); we.push(0); return; } const st = mixSat(view.sat, i), a = H * sh[i] * (o.luck ? o.luck[i] : 1), b = a * (R0.weekendBase + st / R0.weekendSat), keep = clamp(R0.hold + R0.slope * (st - 40), .08, .72); let v = b * (R0.first + R0.firstSat * (st - 40) / 100), sum = v; wks[0] += v; for (let n = 1; n < 8; n++) { v *= clamp(keep * cw[n - 1], .05, .8); const extra = n < 5 ? Math.max(0, st - R0.gemFrom) * R0.gem * (.6 + G.base * .4) * x.dem * x.clash * sh[i] * (.7 + .3 * x.ps) * [.3, .3, .25, .15][n - 1] : 0, y = (v + extra) * x.sf * x.evf * (F.early && n > 2 ? .5 : 1) * (F.sea && i === 6 ? .4 : 1) * (F.wv || 1); wks[n] += y; sum += y; } reg.push(sum); op.push(a); we.push(b); });
  const raw = reg.reduce((a, b) => a + b, 0), c = CONFIG.ceiling, fin = raw > c.from ? c.from + Math.pow(raw - c.from, c.power) : raw, z = fin / raw, open = op.reduce((a, b) => a + b, 0) * Math.pow(z, .7), wk = we.reduce((a, b) => a + b, 0) * Math.pow(z, .7);
  return { open, weekend: Math.min(wk, fin * .92), final: fin, reg: reg.map(v => v * z), wks: fixWeeks(wks.map(v => v * z), Math.min(wk, fin * .92), fin), x, st: TERR.map((_, i) => mixSat(view.sat, i)) };
}
function fixWeeks(wks, first, fin) { // the first week always holds the opening weekend, and all weeks add up to the run
  const w = Math.max(wks[0], Math.min(first * 1.06, fin * .98)), k = (fin - w) / Math.max(.01, fin - wks[0]); return wks.map((v, i) => i ? v * k : w);
}
const truth = (S, F) => calc(S, F, { q: F.qf, sat: F.satf }, { luck: F.luck, noise: F.noise });
/* ---- selling ---- */
const mult = d => CONFIG.difficulty[d].offers, goodwill = S => mult(S.diff) * (.72 + S.trust / 270) * (1 + level(S) * .02), ownRate = (S, i) => Math.min(CONFIG.sale.ownMax, CONFIG.sale.own + CONFIG.sale.ownStep * S.net[i]);
function openSales(S) {
  const F = S.F, when = CONFIG.slate.when[salePh(F)], pre = F.presold || (F.fund.k === 'adv' ? { 0: r2(F.fund.amt * .68), 1: r2(F.fund.amt * .32) } : {}); if (!F.d.terr) F.tr = S.trend[F.s.g]; const o = goodwill(S) * when, t = calc(S, F, trade(S, F)).reg, e = calc(S, F, team(S, F)).reg;
  F.terr = TERR.map((x, i) => {
    if (!t[i]) return { off: 1, exp: 0, cash: 0, mg: 0, a: 0, b: 0, pick: 'cash' }; if (pre[i] !== undefined) return { pre: 1, exp: r1(e[i]), cash: pre[i], mg: 0, a: 0, b: 0, pick: 'cash' };
    const [a, b] = shuffle(DISTS.map((d, k) => k).filter(k => DISTS[k].home.includes(i))), like = k => DISTS[k].pay * (1 + .04 * clamp(S.dist[k] || 0, -4, 5)) * (DISTS[k].k === 'gambler' ? clamp(.8 + heroPull(S, hero(F)) / 40, .8, 1.4) : 1), base = t[i] * rnd(.78, 1.1) * o; return { exp: r1(Math.max(.1, e[i])), cash: r1(Math.max(.1, base * like(a))), mg: r1(Math.max(.1, base * like(b) * rnd(.98, 1.14))), a, b, pick: 'cash', hire: r1(Math.max(.1, e[i] * CONFIG.sale.hire)) };
  }); F.tph = salePh(F); S.stage = 'terr';
}
const salePh = F => F.d.post ? 2 : F.d.plan ? 1 : 0; // before the shoot, during it, or after the trailer
function openTerr(S) { if (!S.F.terr || S.F.tph !== salePh(S.F)) openSales(S); S.stage = 'terr'; }
const terrNow = t => t.off ? 0 : t.pick === 'cash' ? r2(t.cash * (t.pre || t.night ? 1 : DISTS[t.a].up)) : t.pick === 'mg' ? r2(t.mg * CONFIG.sale.mgNow) : 0, hireAll = F => r2((F.terr || []).reduce((a, t) => a + (t.pick === 'own' && !t.off ? t.hire : 0), 0));
function income(S, F, x) { S.cash = r2(S.cash + x); F.got = r2(F.got + x); }
const bare = F => F.sp === 'crore' ? .1 : 1; // nobody pays for a name that is not there
const ottFair = (final, sat, b = 1) => CONFIG.ott.base * b + CONFIG.ott.share * final * (sat ? .55 + .45 * clamp((sat[3] + sat[2]) / 124, .4, 1.5) : 1);
function sellTerr(S) { const F = S.F; F.terr.forEach(t => { if (t.pre) F.got = r2(F.got + t.cash); else income(S, F, terrNow(t)); }); F.d.terr = 1; F.soldPh = F.tph; go(S); }
function openOtt(S) {
  const F = S.F; S.stage = 'ott'; if (F.offers && F.oph === salePh(F)) return; const T = trade(S, F), M = team(S, F), fair = ottFair(calc(S, F, T).final, T.sat, bare(F)) * mult(S.diff) * (1 + level(S) * .02) * S.ottMul * CONFIG.slate.whenOtt[salePh(F)];
  F.ottExp = r1(ottFair(calc(S, F, M).final, M.sat, bare(F))); F.ottRef = fair / S.ottMul; F.offers = bidders(S, F, salePh(F) ? pick([2, 3, 3, 4]) : 2, fair); F.oph = salePh(F); F.omul = S.ottMul !== 1;
}
function bidders(S, F, n, fair, plain) { // who turns up, how they want to pay, and why the price is what it is
  const g = F.s.g, G = GENRES[g].n.toLowerCase(), safe = shuffle(['flat', 'early', 'slow', 'world']), kinds = [safe[0], ...shuffle([...safe.slice(1), 'bonus', 'views'])], all = shuffle(otts()).sort((a, b) => b.like.includes(g) * rnd() - a.like.includes(g) * rnd());
  return all.slice(0, Math.min(n, all.length)).map((p, i) => {
    const like = p.like.includes(g), dis = p.dis === g, rel = clamp(S.ottRel[p.id] || 0, -3, 3), m = (dis ? rnd(.4, .6) : like ? rnd(1, 1.2) : rnd(.76, 1)) * (1 + rel * .05), v = fair * .94 * m * p.pay, T = TERMS[plain ? 'flat' : kinds[i]], x = q => q ? r1(Math.max(.1, v * q)) : 0;
    return { id: p.id, n: p.n, k: plain ? 'flat' : kinds[i], hot: p.hot, now: x(T.now), later: x(T.later), bonus: x(T.bonus), est: x(T.est), odds: clamp(.3 + (m - .75) * .9 + (S.rep - 56) / 160, .15, .8), why: dis ? [`Their last ${G} film sank, so they are nervous.`, `Their viewers skip ${G} films.`, `They have too many ${G} films already.`, `${GENRES[g].n} is not their taste.`][i] : rel > 0 ? 'Your films have done well for them.' : rel < 0 ? 'Your last deal lost them money.' : like ? [`They are short of ${G} films this year.`, `Their ${G} films get watched twice.`, `Their boss grew up on ${G} films.`, `They promised their viewers more ${G}.`][i] : pick(['They have a quiet month to fill.', 'They liked the poster. Only the poster.', 'Somebody on their team is a fan of your star.', 'They are bidding because the others are.']) };
  });
}
const ottMax = o => r2(o.now + (o.later || 0) + (o.bonus || 0) + (o.est || 0)), ottSure = o => r2(o.now + (o.later || 0)), pushOdds = (F, i) => clamp(F.offers[i].odds + (F.offers.some((o, j) => j !== i && !o.gone && ottMax(o) > ottMax(F.offers[i])) ? .1 : 0), .1, .85);
function haggle(S, i) { const F = S.F, o = F.offers[i]; if (rnd() < pushOdds(F, i)) { const z = rnd(1.1, 1.3); ['now', 'later', 'bonus', 'est'].forEach(k => { if (o[k]) o[k] = r1(Math.max(o[k] + .1, o[k] * z)); }); o.odds *= .55; o.res = 'up'; } else { o.firm = 1; if (o.hot) o.gone = 1; o.res = o.hot ? 'gone' : 'no'; } }
function sellOtt(S, i) { const F = S.F; F.d.ott = 1; if (F.omul) S.ottUsed = 1; if (i !== null) { const o = F.offers[i]; F.ott = { ...o }; income(S, F, o.now); if (o.k === 'early') F.early = 1; if (o.k === 'world') F.sea = 1; } else F.ott = { hold: 1, late: Math.max(.1, r1(Math.max(...F.offers.map(ottSure)) * CONFIG.block.sell)) }; go(S); }
const RIGHTS = { sat: ['Satellite TV', 'Families decide this price'], audio: ['Audio', 'Music stars and viral songs raise it'], hindi: ['Hindi dub', 'Action the front benches love travels north'], remake: ['Remake', 'Only a strong story gets remade'] };
function rightVal(F, k, final, v) { const c = CONFIG.rights, G = GENRES[F.s.g]; return ({ sat: (.3 * bare(F) + final * c.sat) * clamp(v.sat[1] / 62, .3, 1.7), audio: ((.2 + (cst(F, 'music') + 2) * .12) * bare(F) + final * c.audio) * clamp(v.asp[2] / 62, .4, 1.6) * Math.max(.2, 1 + F.aud / 100), hindi: (.1 * bare(F) + final * c.hindi * G.north) * clamp(v.sat[0] / 62, .3, 1.6) * (1 + F.hin / 100), remake: final * c.remake * clamp((v.asp[0] - 45) / 20, .1, 2.4) })[k]; }
function openRights(S) { const F = S.F; S.stage = 'rights'; if (F.rs && F.rph === salePh(F)) return; const T = trade(S, F), est = calc(S, F, T).final; F.rph = salePh(F); F.rs = Object.keys(RIGHTS).filter(k => k !== 'hindi' || F.lang !== 'pan').map(k => ({ k, v: r1(Math.max(.1, rightVal(F, k, est, T) * rnd(.7, 1.05) * mult(S.diff) * CONFIG.slate.when[salePh(F)])), sell: 1 })); }
function sellRights(S) { const F = S.F; F.rs.forEach(r => { if (r.sell) income(S, F, r.v); }); F.d.rights = 1; go(S); }
/* ---- the night before release: every bill must be paid before the film can open ---- */
const pushCost = F => r1(Math.max(.1, F.cost * CONFIG.push.cost)), releaseCost = (F, s, d) => r2(F.budget * (SCREENS[s].cost + DELIVERY[d].cost) + .1 + (F.push ? pushCost(F) : 0)), billsFor = (F, s, d) => r2(F.due + hireAll(F) + releaseCost(F, s, d));
const latePlace = S => { const F = S.F, st = S.stage; if (!F || !F.d.budget) return ''; if (st === 'event' && S.evd) return ''; if (st === 'event' && EVENTS.find(x => x.id === S.ev).ph === 'run') return 'run'; if (['opening', 'twist', 'ottlate', 'verdict', 'block'].includes(st)) return ''; return !F.wrapped ? 'shoot' : !F.d.post ? 'post' : F.rel || S.week >= F.readyAt ? 'screens' : 'date'; }, // the further along the film is, the cheaper he gets
  lateSum = (F, k) => r2((F.fins || []).reduce((a, z) => a + z[k], 0));
function lateTerms(S) { // what Setty offers here: each deal once a film, up to a limit, and dearer the earlier you ask
  const F = S.F, extra = F && CONFIG.late.early[latePlace(S)]; if (extra === undefined) return []; const left = r1(F.cost * CONFIG.late.max - lateSum(F, 'amt')); if (left < .2) return [];
  return Object.keys(LATE).filter(k => !(F.fins || []).some(z => z.k === k) && (latePlace(S) !== 'run' || k === 'note')).map(k => { const amt = r1(Math.max(.2, Math.min(left, F.cost * LATE[k].amt))); return { k, amt, lo: r2(amt * (1 + LATE[k].rate + extra)), hi: r2(amt * (1 + (LATE[k].hit || LATE[k].rate) + extra)), extra }; });
}
function lateLoan(S, k) { const z = lateTerms(S).find(x => x.k === k); if (!z) return; const F = S.F; F.fins = [...(F.fins || []), z]; S.cash = r2(S.cash + z.amt); }
function openFilm(S, s, d) { const F = S.F; F.screens = s; F.delivery = d; if (S.cash + .001 >= billsFor(F, s, d)) return release(S); S.stage = 'block'; }
const shortBy = S => r2(Math.max(0, billsFor(S.F, S.F.screens, S.F.delivery) - S.cash)), panic = t => r1(Math.max(.1, Math.max(t.cash, t.mg * .8) * CONFIG.block.sell));
function kept(F) { return F.terr.map((t, i) => [t, i]).filter(([t]) => !t.off && t.pick === 'own').sort((a, b) => panic(b[0]) - panic(a[0])); }
const waitOdds = (S, F) => clamp(.45 + S.stars[F.hero].bond * .15 - hero(F).ego / 400, .1, .9), midLoan = S => r1(shortBy(S) + .05);
function unblock(S, k) { // sell something cheap, borrow at a terrible rate, or ask the star to be patient
  const F = S.F; F.tight = 1; if (k === 'sell') { const t = kept(F)[0][0], p = panic(t); t.pick = 'cash'; t.cash = p; t.a = t.a ?? 0; t.night = 1; income(S, F, p); }
  if (k === 'ott') { const p = F.ott.late; F.ott = { k: 'flat', now: p, night: 1 }; income(S, F, p); }
  if (k === 'loan') { const a = midLoan(S); F.mid = { amt: a, due: r2(a * (1 + CONFIG.block.loan)) }; S.cash = r2(S.cash + a); }
  if (k === 'star') { F.asked = 1; if (rnd() < waitOdds(S, F)) { const c = r2(Math.min(F.due, heroCost(S, F) * CONFIG.block.wait)); F.due = r2(F.due - c); F.owe = c; F.askWin = 1; } else { F.askWin = 0; F.o -= 12; } }
  if (shortBy(S) <= 0) release(S);
}
function release(S) {
  const F = S.F, d = F.delivery; F.relCost = r2(releaseCost(F, F.screens, d) + hireAll(F)); S.cash = r2(S.cash - F.due - F.relCost); F.cost = r2(F.cost + F.relCost); F.paidDue = F.due; F.due = 0; F.late = rnd() < DELIVERY[d].late ? 1 : 0; F.f += DELIVERY[d].f || 0; if (F.push) F.o += CONFIG.push.o; F.leak += DELIVERY[d].leak; if (F.leak && rnd() < F.leak / 100) { F.f -= 8; F.pir = 1; }
  const C = CONFIG.run, a = real(S, F), talk = rnd(-C.talk, C.talk); F.noise = 1 + rnd(-CONFIG.crowd.noise, CONFIG.crowd.noise); F.luck = TERR.map((_, i) => r2((1 + rnd(-C.luck, C.luck)) * (F.terr[i].off ? 1 : F.terr[i].pick === 'own' ? 1 : F.terr[i].pre ? 1 : DISTS[F.terr[i].pick === 'mg' ? F.terr[i].b : F.terr[i].a].run))); F.qf = a.q; F.aspf = a.asp.map(Math.round); F.satf = a.sat.map(x => Math.round(clamp(x + talk + rnd(-C.talk, C.talk), 4, 99)));
  const r = truth(S, F); F.res = { open: r1(r.open), weekend: r1(r.weekend) }; F.reviews = reviews(S, F); F.wave = wave(F); F.nth = rnd() < .75 ? 1 : 0; S.stage = 'opening';
}
function afterOpening(S) { if (S.F.nth) nextEvent(S, 'run'); else goFinal(S); }
function goFinal(S) { if (S.F.wave && !S.F.waved) { S.F.waved = 1; S.F.wv = S.F.wave.m; S.stage = 'twist'; } else finalRun(S); }
/* ---- the verdict ---- */
const ottHold = r => r >= 1.5 ? 1.2 : r >= 1.1 ? 1.05 : r >= .8 ? .75 : .4;
function finalRun(S) {
  const F = S.F, r = truth(S, F), C = CONFIG.sale; F.res.final = Math.max(F.res.weekend, r1(r.final)); const z = F.res.final / r.final, act = r.reg.map(x => x * z); F.res.wks = fixWeeks(r.wks.map(x => x * z), F.res.weekend, F.res.final).map(r1); F.res.st = r.st.map(Math.round); let later = 0, tr = 0;
  F.terr.forEach((t, i) => { t.act = r1(act[i]); if (t.off) { t.get = 0; return; } const paid = terrNow(t); t.get = t.pick === 'cash' ? (!t.pre && !t.night && t.act >= t.cash ? r2(t.cash * (1 - DISTS[t.a].up)) : 0) : t.pick === 'mg' ? Math.max(0, r2((act[i] - t.mg * C.mgNow) * C.mgShare)) : r2(act[i] * ownRate(S, i)); later += t.get; if (t.pick !== 'own') { const k = t.pick === 'mg' ? t.b : t.a, cost = paid + t.get; if (!t.pre) S.dist[k] = (S.dist[k] || 0) + (act[i] > cost * 1.05 ? 1 : act[i] < cost * .85 ? -1 : 0); tr += act[i] >= paid * 1.05 ? 1.2 : act[i] < paid * .8 ? -1.6 : 0; } });
  const v = { sat: F.satf, asp: F.aspf }; F.rs.forEach(x => { if (!x.sell) { x.act = r1(Math.max(0, rightVal(F, x.k, F.res.final, v) * rnd(.9, 1.15))); later += x.act; } });
  const liked = avg(F.satf), luckyWeek = F.wv > 1, top = F.wv < 1 && liked < 66 || liked < 50 && !luckyWeek ? 1.09 : liked < 58 && !luckyWeek ? 1.49 : liked < 64 && !luckyWeek ? 2.19 : 99, ratio = Math.min(top, (F.res.final * .92 + ottFair(F.res.final, F.satf, bare(F))) / F.cost); F.ratio = ratio; let vv = CONFIG.verdicts.find(x => ratio < x[0]); if (vv[1] === 'Industry Hit' && F.res.final < 70) vv = CONFIG.verdicts[5]; F.verdict = vv[1]; F.starsN = vv[2]; { const o = F.ott, worth = ottFair(F.res.final, F.satf, bare(F)); o.paid = r1((o.later || 0) + (ratio >= 1.1 ? o.bonus || 0 : 0) + (o.est ? o.est * clamp(worth / F.ottRef, .2, 2.4) : 0)); later += o.paid; if (o.id) S.ottRel[o.id] = (S.ottRel[o.id] || 0) + (worth > (o.now + o.paid) * 1.05 ? 1 : worth < (o.now + o.paid) * .7 ? -1 : 0); } S.trust = clamp(S.trust + tr, 30, 100); S.prestige = Math.max(0, S.prestige + vv[3] + (F.res.final > 100 ? 4 : 0) + (F.res.final > 250 ? 5 : 0));
  if (['art', 'small'].includes(F.s.sc) && F.satf[3] >= CONFIG.award.from && rnd() < (F.satf[3] - 58) / 34) { F.award = CONFIG.award.cash; later += F.award; S.prestige += CONFIG.award.fame; }
  F.later = r2(later); F.why = reasons(S, F, r); { const cost = '\u20b9' + Math.round(F.cost) + ' cr', all = up => F.why.length && F.why.every(w => w.up === up); if (!F.starsN && all(true)) F.why.splice(4, 1, { up: false, t: 'It cost more than the crowd could pay back', d: cost, z: 0 }); if (F.starsN >= 2 && all(false)) F.why.splice(4, 1, { up: true, t: 'It was made at the right price', d: cost, z: 0 }); } if (F.ott.hold) { const fair = ottFair(F.res.final, F.satf, bare(F)) * ottHold(ratio); F.offers = bidders(S, F, ratio >= 1.1 ? 3 : 2, fair, 1); S.stage = 'ottlate'; } else settle(S);
}
function lateOtt(S, i) { S.F.ott = { hold: 1, id: S.F.offers[i].id, now: S.F.offers[i].now, paid: 0 }; S.F.later = r2(S.F.later + S.F.offers[i].now); settle(S); }
function settle(S) {
  const F = S.F, fu = F.fund, fin = lateSum(F, 'amt'); F.finDue = lateSum(F, F.starsN >= 2 ? 'hi' : 'lo'); { const x = LATE.banner.flop; if (!F.starsN && (F.fins || []).some(z => z.k === 'banner')) { F.finLost = 1; S.prestige = Math.max(0, S.prestige - x.fame); S.trust = clamp(S.trust - x.trust, 30, 100); } } F.interest = r2(F.finDue - fin + (fu.k === 'loan' ? loanDue(F) - fu.amt : 0) + (F.mid ? F.mid.due - F.mid.amt : 0)); F.refund = F.ratio < .8 && hab(F).refund ? r2(heroCost(S, F) * hab(F).refund) : 0; F.later = r2(F.later + F.refund);
  const gross = F.got + F.later - F.cost - F.interest; F.shares = gross > 0 ? r2(gross * (F.writerCut + F.heroCut)) : 0; F.partner = fu.k === 'co' ? r2(Math.max(-fu.amt, (gross - F.shares) * fu.share)) : 0; F.profit = r2(gross - F.shares - F.partner);
  S.cash = r2(S.cash + F.later - F.shares - F.interest - F.partner - (F.owe || 0) - (F.mid ? F.mid.amt : 0) - fin - (fu.k === 'loan' || fu.k === 'co' ? fu.amt : 0)); if (S.debt > 0 && F.profit > 0) { const c = Math.min(S.debt, r2(F.profit * CONFIG.rescue.cut)); S.debt = r2(S.debt - c); S.cash = r2(S.cash - c); F.debtPaid = c; }
  const from = S.week; S.rel.forEach(r => { if (r.w >= from && r.w <= F.week && !r.done) rivalPlay(S, r); }); remember(S, F);
  S.films.push({ t: F.s.t, g: F.s.g, sc: F.s.sc, aw: F.award ? 1 : 0, d: F.dir, v: F.verdict, p: F.profit, f: F.res.final, h: F.hero, w: F.week, c: F.cost, st: F.starsN, sp: F.sp, i: F.s.i, s: F.s.p, hv: F.s.q, n: F.part || 1 }); F.done = 1; S.stage = 'verdict';
}
function remember(S, F) { // every film changes the town, and teaches you something about the people in it
  const h = hero(F), d = dirr(F), z = S.stars[h.id], r = F.ratio, L = F.learn = [], one = p => p.n.split(' ')[0], mu = 'music' + F.crew.music, hit = r >= 1.1;
  if (!z.known) { z.known = 1; L.push([h.id, `${one(h)}: ${HABITS[h.hab].n.toLowerCase()}`]); if (h.unk) L.push([h.id, h.craft >= 78 ? `${one(h)} can really act. Nobody else knows yet` : h.craft >= 58 ? `${one(h)} is a decent actor, not more` : `${one(h)} cannot act. The camera tried to help`]); }
  if (d.unk && !S.dirs[d.id].known) L.push([d.id, d.skill >= 78 ? `${one(d)} is the real thing. Call before others do` : d.skill >= 58 ? `${one(d)} is a steady hand` : `${one(d)} was learning on your money`]); S.dirs[d.id].known = 1;
  const p1 = pairKey(h.id, d.id), c1 = chem(S, h.id, d.id); if (S.pairs[p1] === undefined && c1) L.push([d.id, c1 > 0 ? `${one(h)} and ${one(d)} bring out the best in each other` : `${one(h)} and ${one(d)} do not work well together`]); S.pairs[p1] = c1; const p2 = pairKey(d.id, mu), c2 = chem(S, d.id, mu); if (S.pairs[p2] === undefined && Math.abs(c2) > 3) L.push([mu, c2 > 0 ? `${one(d)} and ${CREW.music.who[F.crew.music][0].split(' ')[0]} make songs that last` : `${one(d)} and ${CREW.music.who[F.crew.music][0].split(' ')[0]} fight over every tune`]); S.pairs[p2] = c2;
  z.m = clamp(z.m * (r >= 1.5 ? 1.08 : r >= 1.1 ? 1.03 : r < .8 ? .93 : 1), .7, 1.8); z.fans = clamp(z.fans + (hit ? 3 : r < .8 ? -4 : 0), 5, 100); z.bond = clamp(z.bond + (r >= 1.5 ? 1 : hit ? .5 : r < .8 ? -.5 : 0), -3, 3); S.rep = r1(S.rep + (avg(F.satf) * .55 + clamp(F.ratio * 30, 10, 90) * .45 - S.rep) * .45);
  if (hit && h.pull < 6 && h.fee < 6) { const k = r >= 2.2 ? 1.6 : 1.35; h.pull = r1(h.pull * k + .5); h.fee = r1(h.fee * (k + .25) + .2); h.reach = h.reach.map(x => Math.min(48, Math.round(x * k + 1))); if (h.unk) { h.unk = 0; h.k = 'made'; h.t = `You launched this face in ${F.s.t}.`; } L.push([h.id, `${one(h)} is a bigger star now. So is the fee`]); }
  if (hit) { if (d.fee < 6) { d.fee = r2(d.fee * 1.35 + .1); d.pull = r1(Math.min(6, d.pull + .5)); } const c = shuffle(Object.keys(CREW)).find(k => CREW[k].who[F.crew[k]][1] < 5); if (c && rnd() < .5) { const w = CREW[c].who[F.crew[c]]; w[1]++; w[2] = r2(w[2] * 1.4); if (w[5] >= 0 && c === 'music') w[5] += 8; w[3] = `Grew up on your set. ${F.s.t} made the name.`; L.push([c + F.crew[c], `${w[0]} is now a ${w[1]}-star ${{ camera: 'cameraperson', music: 'composer', editor: 'editor', stunts: 'stunt director', vfx: 'VFX house' }[c]}`]); } }
  F.terr.forEach((t, i) => { if (t.pick === 'own' && !t.off && S.net[i] < 4) { S.net[i]++; if (S.net[i] === 2) L.push(['acc', `Theatre owners in ${TERR[i].n} know you now. You keep more of every ticket there`]); } });
  const T = S.trend; for (const g in T) T[g] = r2(clamp(1 + (T[g] - 1) * .55 + rnd(-.1, .1), .72, 1.3)); T[F.s.g] = r2(clamp(T[F.s.g] + (r >= 2.2 ? .06 : -.13), .72, 1.3)); if (r >= 2.2) S.copy = F.s.g;
}
function rivalPlay(S, r) { r.done = 1; const R0 = S.rivals.find(x => x.id === r.id), k = rnd(); let g = r.id === 'S' ? r.s * rnd(-.55, 1.1) : r.id === 'G' ? r.s * rnd(-.1, .6) : k < .1 ? rnd(8, 20) : rnd(-1, 1.5); g *= g > 0 ? CONFIG.slate.rival : 1; if (g > 9 * CONFIG.slate.rival) S.trend[r.g] = r2(clamp(S.trend[r.g] + .05, .72, 1.3)); R0.value = r1(Math.max(5, R0.value + g + (r.id === 'S' ? Math.max(0, value(S) - R0.value) * CONFIG.chase : 0))); }
const value = S => r1(S.cash - S.debt - S.slate.reduce((a, F) => a + (F.done ? 0 : F.fund.amt + lateSum(F, 'amt') + (F.d.terr && F.fund.k === 'adv' ? F.got - F.fund.amt : F.got) - (F.d.budget ? (F.cost - F.due) * CONFIG.slate.scrap : 0)), 0) + S.prestige + (S.raja ? (S.paid || S.price) * 1.1 : 0)), canBuy = S => !S.raja && S.films.length >= CONFIG.firstAuction && S.cash >= S.price;
/* ---- the theatre is never simply for sale: Simha runs an auction, and somebody else is always in the room ---- */
function startAuction(S, last) { const top = S.films.length ? Object.entries(S.films.reduce((a, f) => (a[f.h] = (a[f.h] || 0) + 1, a), {})).sort((a, b) => b[1] - a[1])[0][0] : HEROES[0].id; S.auc = { bid: S.price, mine: 0, limit: r1(S.price * rnd(1.08, 1.55)), last: last ? 1 : 0, who: top, n: 0, say: 'Paddle nine opens at the asking price. Nobody can see who is holding it.' }; S.stage = 'auction'; }
function bidUp(S, k) {
  const a = S.auc, up = { small: .05, big: .15, jump: .35 }[k], b = r1(a.bid * (1 + up)); if (b > S.cash) return; a.n++; a.mine = b; a.limit = r1(a.limit * (k === 'jump' ? .9 : k === 'small' ? 1.03 : 1));
  if (b >= a.limit) { a.done = 'won'; a.bid = b; S.cash = r2(S.cash - b); S.raja = yr(S.week); S.paid = b; S.prestige += 15; } else { a.bid = r1(Math.min(a.limit * 1.02, b * rnd(1.03, 1.1))); a.say = pick(k === 'jump' ? ['The room gasps. Paddle nine takes a long breath, then goes up.'] : ['Paddle nine goes up before you sit down.', 'Paddle nine scratches an ear. The auctioneer counts it as a bid.', 'Paddle nine nods. Simha is smiling too much.']); }
}
function leaveAuction(S) { const a = S.auc; a.done = 'lost'; S.price = r1(S.price * 1.1); }
function endAuction(S) { const last = S.auc.last; S.auc = null; S.tried = S.films.length; S.F = null; if (last) { S.stage = 'end'; S.why = 'time'; } else { S.desk = null; home(S); } }
/* ---- between films ---- */
const starOf = id => HEROES.find(h => h.id === id), worked = (S, id) => S.films.filter(f => f.h === id).length;
function maybeStreet(S) { if (rnd() > .68) return 0; const bag = []; STREET.filter(e => !S.streets.includes(e.id) && e.if(S)).forEach(e => { for (let i = 0; i < (e.hot || 1); i++) bag.push(e); }); if (!bag.length) return 0; const e = pick(bag); S.streets.push(e.id); S.sv = e.go(S, e.init ? e.init(S) : null); S.sd = null; S.stage = 'street'; return 1; }
const stCost = (S, x) => Math.max(0, -((x.cash || 0) * S.cash / 100 + (x.cr || 0)));
function stApply(S, x) { const before = S.cash; if (x.cash) S.cash += S.cash * x.cash / 100; if (x.cr) S.cash += x.cr; S.cash = r2(Math.max(0, S.cash)); if (x.fame) S.prestige = Math.max(0, S.prestige + x.fame); if (x.tr) S.trust = clamp(S.trust + x.tr, 30, 100); if (x.price) S.price = r1(S.price * (1 + x.price / 100)); if (x.boost) S.boost[x.boost[0]] = r1((S.boost[x.boost[0]] || 0) + x.boost[1]); if (x.fee) S.feeMul[x.fee[0]] = x.fee[1]; if (x.ott) S.ottMul = x.ott; if (x.dead) ottOf(x.dead).ret = 1; return r2(S.cash - before); }
function chooseStreet(S, k) { const x = S.sv[k][1]; let d = stApply(S, x), r = x, w; if (x.p) { w = rnd() < x.p; r = w ? x.x : x.y; d += stApply(S, r); } S.sd = { k, w, r, base: x, d: r2(d) }; }
function newFaces(S) { // each new year somebody arrives, and now and then somebody leaves
  const W = S.world, out = []; heroes().forEach(h => { if (h.fade) { h.pull = r1(h.pull * .95); h.reach = h.reach.map(x => Math.round(x * .97)); } }); const old = heroes().filter(h => h.fade && worked(S, h.id) < 9); if (old.length && heroes().length > 9 && rnd() < .3) { const h = pick(old); h.ret = 1; out.push([h.id, `${h.n} has retired. The farewell speech was two hours long.`]); }
  if (W.heroes.filter(h => !h.ret).length < 16) { const h = makeHero(W, pick(['debut', 'debut', 'multi', 'comic', 'class', 'north', 'south', 'nizam'])); if (h.k !== 'debut') h.t = 'New in town. ' + h.t; W.heroes.push(h); S.stars[h.id] = newStar(h); WLOOK[h.id] = h.look; out.push([h.id, h.unk ? `${h.n} is a new face, looking for a first film.` : `${h.n} has arrived in Film Nagar.`]); }
  if (rnd() < .8) { const k = pick(['camera', 'music', 'editor', 'stunts']), i = pick([1, 2, 3, 4]), was = CREW[k].who[i], now = makeCrew(W, k, was[1]); CREW[k].who[i] = now; WLOOK[k + i] = now[6]; for (const p in S.pairs) if (p.split('|').includes(k + i)) delete S.pairs[p]; out.push([k + i, `${was[0]} has moved to Mumbai. ${now[0]} takes the ${k === 'music' ? 'music' : k === 'editor' ? 'edit' : k === 'stunts' ? 'stunt' : 'camera'} work now.`]); }
  if (directors().length < 11 && rnd() < .75) { const d = makeDirector(W, pick(['debut', 'debut', 'auteur', 'quick', 'dance', 'ghost', 'writer'])); W.directors.push(d); S.dirs[d.id] = { known: 0 }; WLOOK[d.id] = d.look; out.push([d.id, d.unk ? `${d.n} has a script bag and no first film yet.` : `${d.n} is directing in Telugu now.`]); } S.fresh = out;
}
function hearsay(S) { // the scripts you turned down come back as news
  const p = S.passed.filter(x => x.w <= S.week).sort((a, b) => b.q - a.q)[0]; S.gossip = null; if (!p) return; S.passed = S.passed.filter(x => x.w > S.week); const k = clamp((p.q - 48) / 26, -.6, 1.7) + rnd(-.25, .25), gross = r1(Math.max(.3, p.req * (1.5 + k * 1.6))), R0 = S.rivals.find(x => x.id === p.by), good = k > .45; R0.value = r1(Math.max(5, R0.value + clamp(p.req * k * .5, -8, 22))); if (good) S.trend[p.g] = r2(clamp(S.trend[p.g] + .08, .72, 1.3)); S.gossip = { t: p.t, by: RIVALS.find(x => x.id === p.by).n, gross, good: good ? 1 : k < 0 ? 0 : .5 };
}
function league(S) { return [{ n: S.name, v: value(S), me: 1 }, ...S.rivals.map(r => ({ n: RIVALS.find(x => x.id === r.id).n, v: r.value }))].sort((a, b) => b.v - a.v); }
const cheapest = S => r1((Math.min(...heroes().map(h => heroFee(S, h))) * .5 + .45 + dirMin(S) * S.infl + Object.keys(CREW).reduce((a, k) => a + CREW[k].who[0][2] * .25, 0) + .8) * CONFIG.payNow + .15);
function wave(F) { // the week nobody predicted
  const r = rnd(), q = avg(F.satf), tiny = ['art', 'small'].includes(F.s.sc), hot = F.b.promo > 2 && q < 60; if (tiny && q >= 66 && r < .3) return { k: 'sleeper', m: r2(rnd(1.6, 2.6)) }; if (hot && r < .3) return { k: 'crash', m: r2(rnd(.5, .75)) }; if (q < 50 && r < .09) return { k: 'cult', m: r2(rnd(1.7, 2.6)) }; if (r > .92) return { k: 'song', m: r2(rnd(1.3, 1.6)) }; if (r > .87) return { k: 'news', m: r2(rnd(.55, .8)) }; return null;
}
/* ---- words about the film ---- */
const PAPERS = [['Film Nagar Express', -.2], ['Masala Meter', .1], ['First Day First Show', .3], ['The Second Half', -.4], ['Balcony Class', .2]];
function reviews(S, F) { // critics watch like the class audience, and talk about what is really good and bad in this film
  const N = need(F.s), H0 = hero(F), D0 = dirr(F), h = H0.n.split(' ')[0], d = D0.n.split(' ')[0], mu = CREW.music.who[F.crew.music][0], A = F.aspf, v = vfxRatio(F), again = S.films.some(f => f.h === F.hero), L = (x, g, w) => P.push([x, g && pick(g), w && pick(w)]), P = [];
  L(A[0], ['The story holds you from the first scene', 'Not one scene feels extra', 'The last twenty minutes are worth the whole ticket'], ['The writing falls apart after the interval', 'The story forgets where it was going', 'Every twist arrives with a visiting card']);
  L(D0.skill + (D0.best.includes(F.s.sc) ? 4 : -14), [`${d} is in full control`, `${d} makes it look easy`], [`${d} loses grip of a film this size`, `${d} never decides what film this is`]);
  L(prodScore(F) * .9, ['Every rupee is on the screen', 'The film looks twice its budget'], ['The sets look borrowed', 'You can see where the money ran out']);
  L(A[2], [`${mu} gives the film its heartbeat`, `The songs by ${mu} fill the aisles`], [`The songs by ${mu} stop the film dead`, `${mu} gives us six songs and none to remember`]);
  L(A[3], H0.k === 'debut' ? [again ? `${h} gets better with every film` : `${h} is the find of the year`] : [`${h} has not been this good in years`, `${h} carries the whole film`], H0.g.includes(F.s.g) ? [`${h} is sleepwalking through this one`, `${h} seems to be thinking about lunch`] : [`${h} looks lost in this genre`]);
  if (N.vfx > 2) L(20 + Math.min(1.2, v) * 40 + (cst(F, 'vfx') + 3) * 6, ['The visual effects are world class', 'You forget the effects are effects'], ['The visual effects look unfinished', 'The effects belong in a phone game']); if (F.postd === 'item') L(40, 0, ['Nobody can explain the song before the climax']); if (daysGap(F) > .15) L(38, 0, [`You can see where ${h} was replaced by a double`]);
  const base = F.qf * .5 + F.satf[3] * .5, good = shuffle(P.filter(x => x[0] >= 68 && x[1])), bad = shuffle(P.filter(x => x[0] < 56 && x[2])), low = t => t.replace(/^(The|Every|Not|You|Nobody) /, x => x.toLowerCase()); if (F.postd === 'trim' && base > 58) good.unshift([75, 'Tight, with not a minute wasted']);
  const mid = shuffle(['It does its job without surprises', 'Fine while it lasts', 'Half of it works, and that half is good', 'A decent evening, nothing more']), G2 = shuffle(['You will hum it on the way home', 'The interval comes too soon', 'Nobody in the hall touched a phone', 'It earns every whistle']), B2 = shuffle(['You will check your phone by minute forty', 'The popcorn had more drama', 'Even the villain looks bored', 'It is long, and it feels longer']);
  const E2 = [['Save the ticket money.', 'Go home early instead.', 'The parking was the best part.', 'Ask for your evening back.'], ['Wait for streaming.', 'Watch it on a slow Sunday.', 'Only if a friend is paying.', 'Carry a pillow.'], ['Worth one ticket.', 'Go with friends, not hopes.', 'Good for a rainy evening.', 'Buy the small popcorn.'], ['Go with the whole family.', 'Book now, thank us later.', 'Watch it in a full hall.', 'We are going again tomorrow.']].map(shuffle);
  return shuffle(PAPERS).slice(0, 4).map(([n, b], i) => { const r = Math.round(clamp((base - 8) / 18 + b + rnd(-.4, .4), .5, 5) * 2) / 2, g = good[i], w = bad[i], up = r >= 3, one = up ? g ? g[1] : (r >= 4 ? G2 : mid)[i] : w ? w[2] : B2[i], two = i % 2 ? up ? r < 4 && g && w && w[2] : w && g && g[1] : 0; return { n, r, t: `${one}${two ? ', but ' + low(two) : ''}. ${E2[r >= 4 ? 3 : r >= 3 ? 2 : r >= 2 ? 1 : 0][i]}` }; });
}
function reasons(S, F, r) {
  const x = r.x, a = [], P = v => (v > 1 ? '+' : '\u2212') + Math.round(Math.abs(v - 1) * 100) + '%', add = (v, up, dn) => { if (Math.abs(v - 1) > .04 && (v > 1 ? up : dn)) a.push({ up: v > 1, t: v > 1 ? up : dn, d: P(v), z: Math.abs(Math.log(v)) }); }, h = hero(F).n.split(' ')[0], s = season(F.week)[0], sat = F.satf, hi = sat.indexOf(Math.max(...sat)), lo = sat.indexOf(Math.min(...sat)), N = ['Front benches', 'Families', 'Young people', 'Class audiences'];
  const flat = calc(S, F, { q: 60, sat: [60, 60, 60, 60] }, { luck: F.luck, noise: F.noise }).final; add(r.final / flat, avg(sat) >= 76 ? `${N[hi]} went back twice` : `${N[hi]} loved it`, avg(sat) < 45 ? 'Bad talk by the interval' : `${N[lo]} did not come back`); add(x.fit, h + ' was made for this genre', h + ' in the wrong genre'); add(x.dem, s + ' crowds', s === 'Exam month' ? 'Everyone was at exams' : s + ' slowed bookings'); add(x.trend, `${GENRES[F.s.g].n} was the flavour of the season`, `People were tired of ${GENRES[F.s.g].n.toLowerCase()} films`);
  add(x.clash, '', 'Other films split the audience'); add(x.tired, '', 'They had just seen another film of yours'); add(x.hype / .98, 'Promotions landed', 'Not enough people knew about it'); add(x.so * x.sf, 'The right number of screens', 'Wrong number of screens'); add(x.ev * x.evf, 'Your big calls paid off', 'Trouble around the release'); add(x.del, '', 'Projector keys arrived late'); add(x.crew, 'Star technicians', 'Raw technicians');
  const tot = r.final, lk = r.reg.map((v, i) => [v / tot * (F.luck[i] - 1), i]).sort((p, q) => Math.abs(q[0]) - Math.abs(p[0]))[0]; if (Math.abs(lk[0]) > .03) a.push({ up: lk[0] > 0, t: lk[0] > 0 ? `${TERR[lk[1]].n} liked it more than anyone expected` : `${TERR[lk[1]].n} never warmed to it`, d: P(1 + lk[0]), z: Math.abs(lk[0]) }); if (F.lang !== 'te') { const ex = r.reg[4] + r.reg[5], p = Math.round(ex / (tot - ex) * 100); a.push(ex > tot * .08 ? { up: true, t: 'Dubbed versions found an audience', d: '+' + p + '%', z: ex / tot } : { up: false, t: 'Dubbed versions hardly sold', d: '+' + p + '%', z: .2 }); } if (F.wave) add(F.wv, 'The week nobody predicted', 'The week nobody predicted'); [['early', 'Early streaming cut the run short'], ['sea', 'It was already streaming abroad']].forEach(([k, t]) => { if (!F[k]) return; const now = truth(S, F).final; F[k] = 0; const was = truth(S, F).final; F[k] = 1; if (was > now * 1.02) a.push({ up: false, t, d: P(now / was), z: Math.log(was / now) }); });
  return a.sort((m, n) => n.z - m.z).slice(0, 5);
}
/*SLATE*/
if (typeof module !== 'undefined') module.exports = { LATE, lateLoan, lateTerms, payPlan, castFor, dirsFor, crewFee, priceOf, bill, shootM, editM, startWait, pushCost, ottMax, ottSure, pushOdds, terrNow, heroes, directors, HEROES: () => HEROES, DIRECTORS: () => DIRECTORS, CONFIG, GENRES, SCALES, SCRIPTS, CREW, EVENTS, STREET, TERR, LANGS, newGame, useWorld, dealScripts, startFilm, canMake, signHero, steal, affords, heroFee, heroCost, dirFee, committed, sliderCost, preset, lockBudget, setPlan, chooseEvent, afterEvent, evCost, testScreen, doPost, POST, pct, setLang, langCost, isFree, season, lockDate, resolveClash, sellTerr, openTerr, openOtt, openRights, openDesk, openFile, openJob, openScript, lockOf, nextJob, optional, rivalsAt, isLate, isDone, skip, ORDER, advance, closeFilm, home, sellOff, offBill, missed, missTo, canRush, answer, demand, sequel, SEQ, finishFilm, FINISH, setCrore, SPOT, chooseCut, present, seeRushes, rushesCost, firstSong, speed, canSpeed, SPEED, setDir, setCrew, slots, canStart, eta, urgent, tidy, affords, titleOf, timeFor, go, haggle, sellOtt, sellRights, openFilm, unblock, shortBy, kept, midLoan, afterOpening, goFinal, lateOtt, startAuction, bidUp, leaveAuction, endAuction, chooseStreet, stCost, rescue, league, value, canBuy, R, team, trade, real, calc, reading, need, waitFor, purse, billsFor, hireAll, daysGap, quality };
