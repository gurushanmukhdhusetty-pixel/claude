/* ===== THE SLATE: several films at once, time that really passes, and jobs in any order ===== */
const slots = S => CONFIG.slate.slots[level(S)], byId = (S, id) => S.slate.find(f => f.id === id), titleOf = F => F.s ? F.s.t : F.sp === 'fest' ? `${F.festN} film` : 'Untitled film';
const note = (S, F, t, k = '') => { S.notes.push({ w: S.week, id: F ? F.id : 0, t, k }); S.stop = 1; };
/* ---- where a film goes after each job ---- */
function go(S) { // before the budget one job leads to the next. After it, the order is yours. On release day whatever is missing has to be done
  const F = S.F, d = F.d; if (F.rel) { if (!d.lang) S.stage = 'lang'; else if (!d.terr) openTerr(S); else if (!d.ott) openOtt(S); else if (!d.rights) openRights(S); else S.stage = 'screens'; return; }
  if (!d.budget && F.s) { S.stage = !d.hero && !d.dir ? 'file' : !d.hero ? 'hero' : !d.dir ? 'dir' : !d.crew ? 'crew' : 'budget'; if (S.stage === 'budget') preset(S, F, 'balanced'); return; } S.stage = 'file';
}
function signed(S) { const F = S.F; F.d.hero = 1; F.sig = { hero: F.hero, hdeal: F.hdeal, bid: F.bid, heroCut: F.heroCut, wait: F.wait }; if (!F.first && !F.sp) { F.first = F.d.dir ? 'dir' : 'star'; if (F.first === 'star') F.o += 3; else F.q += 2; } if (F.sp === 'sequel' && F.hero !== F.hero0 && !F.swap) { F.swap = 1; F.o -= 10; } go(S); }
function setDir(S) { const F = S.F; F.d.dir = 1; F.sigD = F.dir; S.stage = 'crew'; }
function setCrew(S) { const F = S.F; F.d.crew = 1; F.sigC = { ...F.crew }; go(S); }
function tidy(S) { // you walked away in the middle of a job: only what was signed stays
  if (S.cash < 0 && S.cash > -.06) S.cash = 0; const F = S.F; if (!F) return; if (F.d.hero) { if (F.sig && !F.d.budget) Object.assign(F, F.sig); } else { F.hero = null; F.heroCut = 0; } if (F.d.dir) { if (F.sigD && !F.d.budget) F.dir = F.sigD; } else F.dir = null; if (F.d.crew && !F.d.budget && F.sigC) F.crew = { ...F.sigC }; if (!F.d.budget) F.b = null; if (F.terr && !F.d.terr) F.terr.forEach(t => { if (!t.off) t.pick = 'cash'; });
}
/* ---- the jobs of a film, in the order that kind of film is made ---- */
const JOBS = { script: 'The script', hero: 'The star', dir: 'Director and crew', budget: 'The budget', plan: 'The shoot', finish: 'Finish the shoot', cut: 'Find the film', post: 'The edit', song: 'Release a song', name: 'A name on the poster', date: 'Announce the date', terr: 'Sell the territories', ott: 'Sell the streaming', rights: 'Sell the other rights' };
const SELL = ['terr', 'ott', 'rights'], ORDER = { '': ['script', 'hero', 'dir', 'budget', 'plan', 'post', 'date', 'song', ...SELL], star: ['hero', 'script', 'dir', 'budget', 'plan', 'post', 'date', 'song', ...SELL], fest: ['date', 'script', 'hero', 'dir', 'budget', 'plan', 'post', 'song', ...SELL], sequel: ['script', 'ott', 'hero', 'dir', 'budget', 'plan', 'post', 'date', 'song', 'terr', 'rights'], rescue: ['finish', 'post', 'date', 'song', ...SELL], crore: ['plan', 'cut', 'post', 'name', 'date', ...SELL] };
const isDone = (F, k) => k === 'dir' ? F.d.dir && F.d.crew : k === 'finish' ? F.d.plan : F.d[k];
function lockOf(S, F, k) { // why a job cannot be done yet. Empty: go ahead
  const d = F.d, early = k === 'hero' || k === 'dir'; if (isDone(F, k) && !(early && !d.budget && F.s) && !(k === 'date' && !F.rel)) return 'done'; if (k === 'script') return ''; if (!F.s) return 'Needs a script first';
  if (k === 'hero') return d.budget || F.sp === 'star' ? 'done' : ''; if (k === 'dir') return d.budget || F.dirFix && d.crew ? 'done' : ''; if (k === 'budget') return !d.hero ? 'Sign a star first' : !d.dir || !d.crew ? 'Hire a director and crew first' : '';
  if (!d.budget) return 'Set the budget first'; if (k === 'cut') return F.wrapped ? '' : 'When the shoot is over'; if (k === 'post') return !F.wrapped ? 'When the shoot is over' : F.sp === 'crore' && !d.cut ? 'Find the film first' : ''; if (k === 'name') return d.post ? 'Too late, the posters are printed' : ''; if (F.sp === 'crore' && !d.cut && (k === 'date' || SELL.includes(k))) return 'Nobody buys a film with no story'; return '';
}
const PREP = ['script', 'hero', 'dir', 'budget'], isPrep = F => !F.d.budget;
function nextJob(S, F) { // the one thing this film needs from you now. Nothing: it is busy, leave it alone
  const d = F.d; if (!d.budget) return PREP.find(k => !isDone(F, k) && !lockOf(S, F, k)) || null; if (!d.plan) return F.sp === 'rescue' ? 'finish' : 'plan'; if (!F.wrapped) return null; if (!d.post) return F.sp === 'crore' && !d.cut ? 'cut' : 'post'; return ['date', ...SELL].find(k => !d[k]) || null;
}
const optional = (S, F) => { const k0 = nextJob(S, F); return F.d.budget ? ORDER[F.sp].filter(k => ['song', 'name', 'date', ...SELL].includes(k) && k !== k0 && !lockOf(S, F, k)) : []; }; // open, but nobody is waiting
function openJob(S, k) {
  const F = S.F; if (lockOf(S, F, k)) return; if (k === 'script') return openScript(S); if (k === 'terr') return F.d.lang ? openTerr(S) : void (S.stage = 'lang'); if (k === 'ott') return openOtt(S); if (k === 'rights') return openRights(S); if (k === 'budget') preset(S, F, 'balanced'); if (k === 'plan' && F.sp === 'crore') { S.stage = 'crore'; return; } S.stage = k;
}
function openFile(S, F) { S.F = F; if (F.avail) S.avail = JSON.parse(JSON.stringify(F.avail)); if (F.alert === 'shoot') { F.alert = ''; return nextEvent(S, 'shoot'); } if (F.alert === 'release') { F.alert = ''; F.rel = 1; if (F.d.post && S.week >= F.readyAt) return go(S); S.stage = 'missed'; return; } if (F.di !== undefined && F.di < F.dem.length) { S.stage = 'demand'; return; } if (F.sp === 'sequel' && !F.d.script) { S.stage = 'sequel'; return; } S.stage = 'file'; }
function openScript(S) { const F = S.F; S.offer = F.offer; S.avail = JSON.parse(JSON.stringify(F.av0)); S.stage = 'script'; }
function openDesk(S) { // three scripts for a new film. New ones arrive every two months
  tidy(S); S.F = null; if (!S.desk || S.week - S.desk.w >= 2 || !S.desk.offer.some(s => canMake(S, s, 'share'))) { dealScripts(S); S.desk = { offer: S.offer, avail: S.avail, w: S.week }; } S.offer = S.desk.offer; S.avail = JSON.parse(JSON.stringify(S.desk.avail)); S.stage = 'script';
}
const timeFor = (S, n = 3) => S.week + n <= S.end, canStart = S => S.slate.length < slots(S) && timeFor(S) && S.cash >= cheapest(S);
function home(S) { // back to the board. With nothing left to work on and no money, the financier comes
  tidy(S); S.sv = S.sd = null; S.F = null; S.stage = 'board'; const alive = S.slate.some(F => F.d.budget || devOk(S, F)); if (S.debt < CONFIG.rescue.limit && (alive || S.cash >= cheapest(S))) return; if (S.debt >= CONFIG.rescue.limit || S.rescued > 1 || S.cash + CONFIG.rescue.cash < cheapest(S)) { S.slate.slice().forEach(F => sellOff(S, F)); S.stage = 'end'; S.why = 'broke'; } else S.stage = 'rescue';
}
const devOk = (S, F) => { if (!F.s) return F.offer ? F.offer.some(s => { const was = S.F; S.F = F; const k = canMake(S, s, 'share'); S.F = was; return k; }) : true; return affords(S, F); };
/* ---- the shoot runs while you do something else ---- */
const hold = (S, F) => { S.stars[F.hero].busy = Math.max(S.stars[F.hero].busy, F.wrapAt); S.dirs[F.dir].busy = Math.max(S.dirs[F.dir].busy || 0, F.wrapAt); };
const shooting = (S, F) => S.slate.filter(f => f !== F && f.d.plan && !f.wrapped).length, thinQ = (S, F) => 2 * Math.max(0, shooting(S, F) - (level(S) > 2 ? 2 : 1)); // you cannot be on every set at once
function roll(S, F, n, sh, ed) { // sh months of shoot, then ed months of edit
  F.wait = startWait(S, F); F.start = S.week + F.wait; F.sh = sh; F.wrapAt = F.start + sh; F.postLen = ed; F.d.plan = 1; F.thin = thinQ(S, F); F.q -= F.thin; F.tro = shuffle(Array.from({ length: sh }, (_, i) => F.start + i + 1)).slice(0, n).sort((a, b) => a - b); hold(S, F);
}
function slip(S, F, w) { if (F.d.post) F.readyAt = Math.min(S.end, F.readyAt + w); else if (F.wrapped) F.postLen += w; else if (F.d.plan) { F.wrapAt += w; F.sh += w; hold(S, F); } else F.wk += w; }
const SPEED = { unit: { n: 'Send a second unit', t: 'Two crews shoot at once. One month faster, quality \u22121.', c: 6 }, par: { n: 'Edit while you shoot', t: 'The editor works from a van behind the set. One month faster, quality \u22121.', c: 3 } };
const isLate = (S, F) => F.week && eta(S, F) > F.week ? eta(S, F) - F.week : 0;
const canSpeed = (S, F, k) => F.d.plan && !F.wrapped && !(F.fast || {})[k] && F.sp !== 'crore' && (k === 'unit' ? F.wrapAt - Math.max(S.week, F.start) > 1 : F.postLen > 1);
function speed(S, k) { const F = S.F, z = SPEED[k]; if (!canSpeed(S, F, k)) return; pay(S, F, z.c); F.fast = { ...F.fast, [k]: 1 }; F.q -= 1; if (k === 'unit') { F.wrapAt--; F.sh--; F.tro = F.tro.map(w => Math.min(w, F.wrapAt)); S.stars[F.hero].busy = S.dirs[F.dir].busy = F.wrapAt; } else F.postLen--; }
const songOdds = F => clamp(.2 + (cst(F, 'music') + 3) * .08 + (F.b.music / need(F.s).music - .8) * .15, .1, .75);
function firstSong(S) { const F = S.F; pay(S, F, 2); F.d.song = 1; if (rnd() < songOdds(F)) { F.o += 9; F.aud += 20; F.sung = 1; } else { F.o += 2; F.sung = 0; } S.stage = 'song'; }
/* ---- time ---- */
const urgent = S => S.slate.find(F => F.alert), officeRent = S => CONFIG.slate.rent[level(S)];
const inM = n => n <= 0 ? 'this month' : n === 1 ? 'next month' : `in ${n} months`, monN = w => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][woy(w) - 1];
function wrapUp(S, F) { wrapShoot(S, F); note(S, F, `${titleOf(F)}: the shoot is over. ${F.sp === 'crore' ? 'Now find the film in the footage.' : 'Send it to the edit.'}`, 'g'); }
function monthOn(S) { // one month passes for every film at once
  S.week++; S.stop = 0; S.cash = r2(Math.max(0, S.cash - officeRent(S))); S.rel.forEach(r => { if (r.w < S.week && !r.done) rivalPlay(S, r); }); if (S.year < Math.min(S.years, yr(S.week))) { S.year++; newFaces(S); S.stop = 1; }
  S.slate.forEach(F => {
    const t = titleOf(F), open = F.week && S.week >= F.week; if (F.d.plan && !F.wrapped) { if (F.tro.length && S.week >= F.tro[0] && !open) { F.tro.shift(); F.alert = 'shoot'; S.stop = 1; } else if (S.week >= F.wrapAt) wrapUp(S, F); }
    if (F.d.post && !F.canned && S.week >= F.readyAt) { F.canned = 1; if (!open) note(S, F, F.week ? `${t} is ready. It opens in ${monN(F.week)}.` : `${t} is ready, and it has no release date.`, F.week ? 'g' : 'r'); }
    if (F.hold && !F.d.plan && S.week > F.hold) { const h = hero(F); F.hold = 0; S.stars[h.id].bond = clamp(S.stars[h.id].bond - 1, -3, 3); if (!F.d.budget) { F.d.hero = 0; F.sig = null; F.hero = null; F.sp = ''; note(S, F, `${h.n} got tired of waiting and left ${F.s ? t : 'your film'}.`, 'r'); } else { F.o -= 5; note(S, F, `${h.n} is still waiting for the first shot of ${t}. The whole street knows.`, 'r'); } }
    if (open) { F.alert = 'release'; S.stop = 1; } else if (!F.warned && F.week && isLate(S, F) && F.d.plan) { F.warned = 1; note(S, F, `${t} will not be ready for ${monN(F.week)}.`, 'r'); }
  });
  S.slate = S.slate.filter(F => F.s || F.hero || F.week); S.calls = S.calls.filter(c => c.until >= S.week); if (S.week >= S.nextCall) { S.nextCall = S.week + Math.round(rnd(...CONFIG.slate.call)); if (!S.calls.length) { const c = makeCall(S); if (c) { S.calls.push(c); note(S, null, 'The phone is ringing.', 'c'); } } }
}
function milestones(S) { return S.slate.flatMap(F => [F.d.plan && !F.wrapped ? [F.wrapAt, F, 'finishes its shoot'] : 0, F.d.post && !F.canned && F.readyAt !== F.week ? [F.readyAt, F, 'is ready'] : 0, F.week ? [F.week, F, 'opens'] : 0]).filter(Boolean).filter(x => x[0] > S.week).sort((a, b) => a[0] - b[0]); }
function advance(S, many) { // one month, or on to the next thing that needs you
  S.notes = []; S.F = null; const u = urgent(S); if (u) return openFile(S, u); if (S.week >= S.end) return finale(S); let n = many || 1; do monthOn(S); while (--n > 0 && !S.stop && S.week < S.end); if (!urgent(S) && S.week >= S.end) finale(S); else home(S);
}
const skip = S => { const M = milestones(S)[0]; return M ? M[0] - S.week : 0; };
function finale(S) { S.slate.slice().forEach(F => sellOff(S, F)); S.F = null; S.rel.forEach(r => { if (r.w <= S.end && !r.done) rivalPlay(S, r); }); if (canBuy(S)) return startAuction(S, 1); S.stage = 'end'; S.why = 'time'; }
function closeFilm(S) { // after the verdict: the street talks, Simha counts, and a hit asks for a second part
  const F = S.F, f = S.films[S.films.length - 1]; S.slate = S.slate.filter(x => x !== F); S.F = null; S.jump = 0; S.notes = []; S.desk = null; if (S.cash < 0 && S.cash > -.06) S.cash = 0; if (S.cash < 0) { const x = r1(-S.cash * 1.15); S.debt = r2(S.debt + x); S.cash = 0; note(S, null, `The money was in your other films. Setty paid the bills for ${titleOf(F)}. You owe him ${x} cr more, and he takes half of every profit until it is paid.`, 'r'); } if (S.ottUsed) { S.ottMul = 1; S.ottUsed = 0; } if (S.copy) { S.trend[S.copy] = r2(clamp(S.trend[S.copy] - .05, .72, 1.3)); S.copy = 0; } hearsay(S);
  if (!S.raja) { const want = r1(CONFIG.raja[S.years < 10 ? 'short' : 'full'] * .4 * CONFIG.slate.price + value(S) * CONFIG.slate.greed); if (want > S.price * 1.2 && f.p > 0) { S.jump = S.price; S.price = want; } } // Simha reads the trade papers too
  const h = HEROES.find(x => x.id === f.h); if (f.st >= 2 && f.i >= 0 && f.n < 3 && h && !h.ret && timeFor(S, 8) && rnd() < .8) S.calls = [{ k: 'sequel', f: S.films.length - 1, until: S.week + 3 }]; if (!maybeStreet(S)) home(S);
}
/* ---- giving up on a film ---- */
function offBill(S, F) { const spent = F.d.budget ? Math.max(0, F.cost - F.due) : 0, sale = r1(spent * CONFIG.slate.scrap), k = F.fund.k, back = r2((k === 'loan' ? loanDue(F) : k === 'co' ? F.fund.amt * .6 : k === 'adv' ? F.fund.amt : 0) + lateSum(F, 'lo') + (F.got - (k === 'adv' && F.d.terr ? F.fund.amt : 0))); return { sale, back: Math.max(0, back), net: r2(sale - Math.max(0, back)) }; }
function sellOff(S, F) {
  const b = offBill(S, F), c = r2(S.cash + b.net); S.cash = Math.max(0, c); if (c < 0) S.debt = r2(S.debt - c); if (F.d.budget) { S.prestige = Math.max(0, S.prestige - 3); S.trust = clamp(S.trust - 4, 30, 100); S.passed.push({ t: F.s.t, g: F.s.g, q: F.s.q + F.q, req: need(F.s).req, by: 'S', w: S.week + 4 }); } else if (F.hero && F.d.hero) S.stars[F.hero].bond = clamp(S.stars[F.hero].bond - .5, -3, 3);
  if (F.d.plan && !F.wrapped) { S.stars[F.hero].busy = S.week; S.dirs[F.dir].busy = S.week; } S.slate = S.slate.filter(x => x !== F); if (S.F === F) S.F = null; S.dropped = (S.dropped || 0) + 1;
}
/* ---- release day, and the film is not there ---- */
const missTo = S => firstFree(S, Math.max(S.week + 1, eta(S, S.F))) || (Math.max(S.week + 1, eta(S, S.F)) <= S.end ? S.end : null), rushHit = S => Math.min(12, 3 + 3 * (eta(S, S.F) - S.week)), canRush = S => S.F.wrapped && !(S.F.sp === 'crore' && !S.F.d.cut);
function missed(S, k) {
  const F = S.F; if (k === 'rush') { F.q -= rushHit(S); F.d.post = 1; F.postd = 'lock'; F.readyAt = S.week; F.canned = 1; F.rushed = 1; return go(S); } if (k === 'sell') { sellOff(S, F); return home(S); }
  const w = missTo(S); pay(S, F, 3); F.o -= (F.ann || 0) + 4 + (F.fest || 0); S.trust = clamp(S.trust - (F.fest ? 14 : 5), 30, 100); if (F.fest) S.dist[0] = (S.dist[0] || 0) - 2; if (F.bday) { S.stars[F.hero].bond = clamp(S.stars[F.hero].bond - 1.5, -3, 3); F.o -= 8; } F.fest = F.bday = F.ann = 0; F.week = w; F.warned = 0; F.rel = 0; F.moved = 1; F.missd = 1; note(S, F, `${titleOf(F)} missed its date. It opens in ${monN(w)} now.`, 'r'); home(S);
}
/* ---- the phone: films that do not begin with a script ---- */
const FESTS = { 1: 'Sankranti', 4: 'Summer', 10: 'Dasara', 12: 'Christmas' }, sizesFor = (S, list, h) => { const l = h ? list.filter(x => SCALES[x].cap >= h.fee) : list, ok = l.filter(x => SCALES[x].price[0] * S.infl <= S.cash * 1.25); return ok.length ? ok.slice(-2) : [l[0]]; };
function makeCall(S) {
  const seen = k => S.seen[k] || 0, on = k => S.calls.some(c => c.k === k) || S.slate.some(f => f.sp === k), L = {}; L.star = () => { const l = heroes().filter(h => h.fee > 1 && !h.unk && waitFor(S, h) < 1 && !S.slate.some(f => f.hero === h.id) && heroFee(S, h) * .78 < S.cash * .32); if (!l.length || !timeFor(S, 7)) return; return { k: 'star', h: pick(l).id, until: S.week + 2 }; };
  L.fest = () => { if (S.cash < 14) return; for (let w = S.week + 6; w <= Math.min(S.end, S.week + 9); w++) { const f = FESTS[woy(w)]; if (f && isFree(S, w)) return { k: 'fest', w, n: f, amt: r1(clamp(2.5 + S.cash * .08 + S.prestige * .03, 3, 14)), until: S.week + 1 }; } };
  L.rescue = () => S.cash >= 5 && timeFor(S, 4) ? wreck(S) : 0; L.crore = () => S.cash >= 1.6 && timeFor(S, 3) ? { k: 'crore', until: S.week + 2 } : 0;
  const ks = shuffle(Object.keys(L)).filter(k => !on(k)).sort((a, b) => seen(a) - seen(b)); for (const k of ks) { const c = L[k](); if (c) { S.seen[k] = seen(k) + 1; return c; } } return null;
}
const freeHero = (S, f) => shuffle(heroes().filter(h => waitFor(S, h) < 1 && !S.slate.some(x => x.hero === h.id) && f(h)))[0], freeDir = (S, f) => shuffle(freeDirs(S).filter(d => !S.slate.some(x => x.dir === d.id) && f(d)))[0] || freeDirs(S)[0] || directors()[0];
function wreck(S) { // somebody else's half-made film: cheap, tired, and nobody can tell you if it is any good
  const pool = shuffle(SCRIPTS.map((x, i) => i)).filter(i => !S.used.includes(i) && !S.slate.some(f => f.s && f.s.i === i)), sizes = ['pan', 'big', 'mid', 'small'].filter(x => SCALES[x].price[0] * .5 < S.cash), i = pool.find(i => SCRIPTS[i][3].some(x => sizes.includes(x))); if (i === undefined) return null; const sc = pick(SCRIPTS[i][3].filter(x => sizes.includes(x))), s = { i, t: SCRIPTS[i][0], g: SCRIPTS[i][1], p: SCRIPTS[i][2], sc, q: Math.round(rnd(38, 90)), hv: 58, fee: 0 }, N = need(s), h = freeHero(S, h => h.fee > .4 && h.fee <= SCALES[sc].cap) || freeHero(S, h => h.fee < 9); if (!h) return null; const d = freeDir(S, d => d.fee <= SCALES[sc].dcap);
  const crew = {}; for (const k in CREW) crew[k] = pick([0, 1, 2, 3]); const b = { prod: r1(N.req * rnd(.6, .95)), music: r1(N.music * rnd(.5, 1.1)), vfx: r1(N.vfx * rnd(.45, 1)), promo: r1(.3 + h.pull * .15) }, B = r1(b.prod + b.music + b.vfx + b.promo + h.fee + d.fee + Object.keys(CREW).reduce((a, k) => a + crewFee(s, k, crew[k]), 0)); return { k: 'rescue', s, h: h.id, d: d.id, crew, b, B, shot: Math.round(rnd(11, 17)) * 5, price: r1(Math.max(.3, B * CONFIG.slate.wreck)), by: pick(['a dentist from Nellore', 'two brothers who no longer speak', 'a chit fund that has now closed', 'a builder from Kompally']), until: S.week + 2 };
}
const rushesCost = c => r1(Math.max(.1, c.B * .012));
function seeRushes(S, i) { const c = S.calls[i]; S.cash = r2(S.cash - rushesCost(c)); c.see = clamp(c.s.q + Math.round(rnd(-7, 7)), 20, 95); }
function answer(S, i) { // you said yes
  const c = S.calls[i], F = blankFilm(S); if (S.slate.length >= slots(S)) return; S.calls.splice(i, 1); F.sp = c.k; S.slate.push(F); S.F = F;
  if (c.k === 'star') { const h = HEROES.find(x => x.id === c.h); F.hero = h.id; F.hdeal = 'full'; F.bid = .78; F.d.hero = 1; F.sig = { hero: F.hero, hdeal: 'full', bid: .78, heroCut: 0, wait: 0 }; F.hold = S.week + 3; F.dem = shuffle(Object.keys(DEMANDS).filter(k => k !== 'bday' || timeFor(S, 10))).slice(0, 3); F.di = 0; F.extra = 0; S.stage = 'demand'; return; }
  if (c.k === 'fest') { F.week = c.w; F.festN = c.n; F.d.date = 1; F.fest = 8; F.o += 8; F.fund = { k: 'adv', amt: c.amt }; S.cash = r2(S.cash + c.amt); F.offer = dealScripts(S, { sc: sizesFor(S, ['mid', 'big', 'pan']) }); F.av0 = S.avail; return openScript(S); }
  if (c.k === 'sequel') { const f = S.films[c.f], base = f.t.replace(/ \d$/, ''); F.part = f.n + 1; F.of = c.f; F.hero = F.hero0 = f.h; F.hdeal = 'full'; F.bid = 1.2; const d = DIRECTORS.find(x => x.id === f.d); F.s = null; F.sq = { i: f.i, t: `${base} ${F.part}`, g: f.g, sc: f.sc, was: f }; if (d && !d.ret) F.dir = d.id; S.stage = 'sequel'; return; }
  if (c.k === 'rescue') { S.used.push(c.s.i); Object.assign(F, { s: c.s, hero: c.h, dir: c.d, crew: c.crew, b: c.b, hdeal: 'full', bid: 1, budget: c.B, cost: c.price, due: 0, presold: { 0: 0, 1: 0 }, shot: c.shot, by: c.by, q: -Math.round(rnd(3, 8)), o: -8, promo0: c.b.promo }); F.s.hv = c.see || 58; S.cash = r2(S.cash - c.price); ['script', 'hero', 'dir', 'crew', 'budget'].forEach(k => F.d[k] = 1); S.stage = 'file'; return; }
  let h = freeHero(S, h => h.unk && h.fee <= 1); if (!h) { h = makeHero(S.world, 'debut'); S.world.heroes.push(h); S.stars[h.id] = newStar(h); WLOOK[h.id] = h.look; } const d = freeDir(S, d => d.unk || d.fee < 1); Object.assign(F, { s: { i: -1, t: 'Untitled film', g: 'real', sc: 'art', p: '', q: 50, hv: 50, fee: 0 }, hero: h.id, dir: d.id, hdeal: 'full', bid: 1, budget: 1, cost: 1, due: .5, o: -52, b: { prod: .6, music: .15, vfx: .05, promo: .2 } }); for (const k in CREW) F.crew[k] = 0; S.cash = r2(S.cash - .5); ['script', 'hero', 'dir', 'crew', 'budget'].forEach(k => F.d[k] = 1); S.stage = 'crore';
}
/* ---- a star's demands ---- */
const DEMANDS = {
  dir: { n: 'I choose the director', s: 'We went to school together. Bring them, or do not bring me.', y: 'Hire the friend', t: 'You do not get to choose. The fee drops 8%.', go: (S, F) => { const d = freeDir(S, d => d.fee < 3); F.dir = F.sigD = d.id; F.d.dir = 1; F.dirFix = 1; F.bid = F.sig.bid = r2(F.bid * .92); } },
  bday: { n: 'Release it on my birthday', s: 'My fans have already ordered the cake. It is eleven feet tall.', y: 'Promise the birthday', t: 'The date is fixed from today. Opening +8%, if you make it.', go: (S, F) => { let w = S.week + 8; while (w < S.end && !isFree(S, w)) w++; F.week = Math.min(w, S.end); F.d.date = 1; F.bday = 1; F.o += 8; } },
  entry: { n: 'An entry with 200 motorbikes', s: 'And one elephant. The elephant must look surprised.', y: 'Book the elephant', t: (S, F) => `Costs ${r1(.3 + heroFee(S, hero(F)) * .12)} cr more. Opening +7%.`, go: (S, F) => { F.extra = r2(F.extra + r1(.3 + heroFee(S, hero(F)) * .12)); F.o += 7; } },
  sing: { n: 'My brother-in-law sings', s: 'All six songs. He has been practising on the family for years.', y: 'Let him sing', t: 'The music suffers. Audio price \u221215%. The family is happy.', go: (S, F) => { F.as[2] -= 8; F.aud -= 15; F.o += 2; } },
  end: { n: 'I do not lose, cry or die', s: 'The hero wins. In every scene. Also in the interval.', y: 'Change the ending', t: 'Quality \u22124. The front benches are delighted.', go: (S, F) => { F.q -= 4; F.sg[0] += 5; F.o += 3; } },
  late: { n: 'I wake up at eleven', s: 'Sunrise scenes can be shot at sunset. Nobody will know.', y: 'Move the call time', t: 'The shoot takes a month longer.', go: (S, F) => { F.wk += 1; } },
  name: { n: 'My name above the title', s: 'Twice the size. On the ticket also. On the popcorn also.', y: 'Order bigger letters', t: 'Free. Opening +3%. The director stops smiling: quality \u22121.', go: (S, F) => { F.o += 3; F.q -= 1; } },
  cut: { n: 'I get the final cut', s: 'I will only remove the scenes I am not in.', y: 'Sign it', t: 'Quality \u22124. The fee drops 12%.', go: (S, F) => { F.q -= 4; F.bid = F.sig.bid = r2(F.bid * .88); } },
  vans: { n: 'Three vans', s: 'One for me, one for my trainer, one for my parrot. He does not share.', y: 'Pay for the vans', t: (S, F) => `Costs ${r1(.2 + heroFee(S, hero(F)) * .05)} cr more. You are friends now.`, go: (S, F) => { F.extra = r2(F.extra + r1(.2 + heroFee(S, hero(F)) * .05)); const z = S.stars[F.hero]; z.bond = clamp(z.bond + .5, -3, 3); } }
};
const walkOdds = (S, F) => clamp(.06 + hero(F).ego / 330 - S.stars[F.hero].bond * .04 + (F.no || 0) * .08, .05, .5);
function demand(S, yes) {
  const F = S.F, k = F.dem[F.di], z = S.stars[F.hero]; if (yes) { DEMANDS[k].go(S, F); z.bond = clamp(z.bond + .25, -3, 3); } else if (rnd() < walkOdds(S, F)) { const h = hero(F); S.slate = S.slate.filter(x => x !== F); z.bond = clamp(z.bond - .5, -3, 3); z.busy = S.week + 5; S.F = null; note(S, null, `${h.n} walked out over the line \u201c${DEMANDS[k].n}\u201d.`, 'r'); return home(S); } else { F.no = (F.no || 0) + 1; F.q += 1; }
  F.di++; F.ans = [...(F.ans || []), [k, yes ? 1 : 0]]; if (F.di < F.dem.length) return; const h = hero(F); F.offer = dealScripts(S, { g: h.g, sc: sizesFor(S, ['small', 'mid', 'big', 'pan'], h) }); F.av0 = S.avail; openScript(S);
}
/* ---- a second part ---- */
const SEQ = { now: { n: 'Announce it tonight', w: 0, o: 12, q: [-20, -4] }, write: { n: 'Announce it, then write it properly', w: 2, o: 8, q: [-9, 5] }, quiet: { n: 'Say nothing until it is written', w: 4, o: 2, q: [-3, 9] } }, SPLOT = ['Everyone who survived the first film is back, and so is one person who did not. This time the trouble starts at home.', 'Ten years later, the old secret has a new owner. The family must do the one thing they promised never to do again.', 'The first film was only half the story. The other half has been waiting in a police station in Ongole.'];
const seqOtt = (S, F) => r1(Math.max(.3, ottFair(F.sq.was.f, null) * .72 * mult(S.diff))), seqFee = F => r1(.3 + SCALES[F.sq.sc].req * .05);
function sequel(S, k) {
  const F = S.F, z = SEQ[k], x = F.sq, base = x.was.hv || 65; openCasting(S); F.avail = JSON.parse(JSON.stringify(S.avail)); for (const c in CREW) F.crew[c] = S.avail[c][1]; const q = Math.round(clamp(base + rnd(...z.q), 30, 93)); F.s = { i: x.i, t: x.t, g: x.g, p: SPLOT[(F.part + x.i) % 3], sc: x.sc, q, hv: Math.round(clamp(q + rnd(-9, 9), 38, 85)), fee: seqFee(F) }; F.scriptCost = seqFee(F); F.scriptAt = S.week + z.w; F.o += z.o; F.d.script = 1; F.seq = k;
  const h = hero(F); if (h && !h.ret) { F.d.hero = 1; F.sig = { hero: F.hero, hdeal: 'full', bid: 1.2, heroCut: 0, wait: 0 }; } else F.hero = null; if (F.dir) { F.d.dir = 1; F.sigD = F.dir; }
  if (k === 'now') { const o = pick(otts()), a = seqOtt(S, F); F.ott = { id: o.id, n: o.n, k: 'flat', now: a, later: 0, bonus: 0, est: 0 }; F.offers = []; F.ottRef = a; F.ottExp = a; F.d.ott = 1; income(S, F, a); } S.stage = 'file';
}
/* ---- finishing somebody else's film ---- */
const FINISH = { plan: { n: 'Shoot what is left', t: 'The same people finish the same film.', c: 12, sh: 2 }, short: { n: 'Shoot only the climax', t: 'Join the rest in the edit and hope.', c: 6, sh: 1, q: [-4, -4] }, redo: { n: 'Rewrite the second half', t: 'New scenes, new money. Usually much better.', c: 21, sh: 3, q: [2, 10] } };
function finishFilm(S, k) { const F = S.F, z = FINISH[k]; pay(S, F, z.c); if (z.q) F.q += Math.round(rnd(...z.q)); F.fin = k; roll(S, F, 1, z.sh, 1); S.stage = 'file'; }
/* ---- the one-crore film: shoot first, find the story later ---- */
const SPOT = { flat: { n: 'One flat in Kukatpally', t: 'Four rooms, thin walls, one very curious neighbour.', g: ['horror', 'thriller', 'romcom'] }, village: { n: 'A village near Tenali', t: 'Good light, free food, two hundred extras who all look at the camera.', g: ['real', 'family', 'romcom'] }, night: { n: 'The last bus, every night', t: 'A real bus with real passengers. Some of them can act.', g: ['thriller', 'real', 'horror'] } };
function setCrore(S, k) { const F = S.F; F.spot = k; roll(S, F, 1, 1, 1); S.stage = 'file'; const A = shuffle(SCRIPTS.map((x, i) => i)).filter(i => !S.used.includes(i) && !S.slate.some(f => f.s && f.s.i === i)), out = []; SPOT[k].g.forEach(g => { let i = A.find(i => SCRIPTS[i][1] === g && !out.some(o => o.i === i)); if (i === undefined) i = shuffle(SCRIPTS.map((x, i) => i)).find(i => SCRIPTS[i][1] === g && !out.some(o => o.i === i)); const q = Math.round(rnd(36, 92)); out.push({ i, t: SCRIPTS[i][0] + (S.seq[i] ? ' ' + S.seq[i] : ''), g, p: SCRIPTS[i][2], sc: 'art', q, hv: Math.round(clamp(q + rnd(-13, 13), 38, 85)), fee: 0 }); }); F.cuts = out; }
function chooseCut(S, i) { const F = S.F; F.s = F.cuts[i]; F.cuts = null; S.used.push(F.s.i); F.d.cut = 1; S.stage = 'file'; }
const presenter = S => heroes().filter(h => h.fee > 3 && S.stars[h.id].bond >= 0).sort((a, b) => S.stars[b.id].bond - S.stars[a.id].bond || b.pull - a.pull)[0];
function present(S) { const F = S.F, h = presenter(S); F.d.name = 1; if (h) { F.by2 = h.id; F.o += 25; F.heroCut = r2(F.heroCut + .15); } S.stage = 'file'; }
function rescue(S, yes) { if (yes) { S.rescued = (S.rescued || 0) + 1; S.cash = r2(S.cash + CONFIG.rescue.cash); S.debt = r2(S.debt + CONFIG.rescue.debt); S.desk = null; S.stage = 'board'; } else { S.slate.slice().forEach(F => sellOff(S, F)); S.F = null; S.stage = 'end'; S.why = 'broke'; } }
