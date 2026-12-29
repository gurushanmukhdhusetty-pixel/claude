/* ===== OPENING WEEKEND: rules. No screen code in here. All money is in crore. ===== */
const CONFIG = {
  lengths: { short: 5, full: 10 },
  difficulty: { easy: { cash: 70, offers: 1.12, crowd: 1.08 }, normal: { cash: 50, offers: 1, crowd: 1 }, hard: { cash: 35, offers: .9, crowd: .94 } },
  quality: { shift: -5, script: .6, director: .25, production: .15, scriptMin: 30, scriptMax: 95, vfxPenalty: 9 },
  rivalMoveChance: .2, postponeCostPct: .03,
  payNow: .5, // half when you start, the rest of the bill before release
  crowd: { rate: .49, base: .8, pullPower: .78, pullScale: 1.5, genreMatch: 1.15, genreMiss: .84, fansLow: .88, fansSpan: .24, hypeBase: .68, hypePromo: .34, hypeMusic: .16, noise: .07 },
  run: { hold: .19, slope: .0072, first: 1.1, firstSat: .25, weekendBase: 1.2, weekendSat: 60, gemFrom: 62, gem: .42, luck: .16, talk: 4 }, push: { cost: .06, o: 10 }, late: { max: .65, early: { plan: .3, shoot: .3, post: .15, pre: .12, lang: .08, date: .08, clash: .04, terr: 0, ott: 0, rights: 0, screens: 0, run: 0 } }, block: { sell: .55, loan: .25, wait: .3 },
  clash: { same: .36 },
  deals: { writerShare: .05, heroShare: .12, heroHalf: .5, heroControl: .75, heroControlQuality: -4, noShareEgo: 75, polishCost: .3, polishShare: .05 },
  sale: { mgNow: .65, mgShare: .5, own: .76, ownStep: .03, ownMax: .9, hire: .12 },
  ott: { base: .8, share: .31, hitBonus: 1.5, haggleWin: .55, earlyWindow: .86 },
  rights: { sat: .15, audio: .05, hindi: .1, remake: .05 },
  verdicts: [[.45, 'Disaster', 0, -8], [.8, 'Flop', 0, -4], [1.1, 'Average', 1, 1], [1.5, 'Hit', 2, 5], [2.2, 'Super Hit', 2, 9], [3.4, 'Blockbuster', 3, 14], [1e9, 'Industry Hit', 3, 20]],
  levels: [[0, 'Rented Shed'], [15, 'Street Office'], [50, 'Film Studio'], [110, 'Studio Complex'], [190, 'Film Nagar Tower']],
  rich: { from: 110, span: 700, max: 1.6 }, ceiling: { from: 200, power: .84 }, chase: .035, mystery: .28,
  loan: { flat: .3, share: .5 }, coShare: .4,
  raja: { short: 60, full: 120 }, firstAuction: 2, lang: { south: .17, north: .27, karnataka: .3 }, daysPenalty: 13, award: { from: 72, fame: 7, cash: 2 },
  rescue: { cash: 18, debt: 24, cut: .5, limit: 90 },
  slate: { slots: [2, 3, 3, 4, 5], crowd: .955, smell: .22, when: [.86, .94, 1.02], whenOtt: [.88, .95, 1], own: { art: .6, small: 2, mid: 5, big: 11, pan: 16 }, rent: [.2, .5, 1, 1.6, 2.6], call: [2, 3.4], scrap: .4, wreck: .24, tired: .94, rival: 2.6, price: 1.5, greed: .48 }
};
const SCALES = { // how big the film is: what it needs, how many shoot days, how far it can travel, months to shoot (sh) and edit (ed). The size also sets the price: the dearest star (cap) and director (dcap) who fit it, and what a crew costs
  art: { n: 'Art film', t: 'Tiny crew, real places. Low opening, but good ones win awards.', req: 1.4, vfx: .1, music: .3, base: .2, open: .37, days: 30, out: .5, sh: 1, ed: 1, cap: 2.6, dcap: 3, crew: .25, price: [4, 9] },
  small: { n: 'Small film', t: 'Few sets, one good idea. Word of mouth decides it.', req: 4, vfx: .5, music: 1, base: .55, open: .6, days: 40, out: .6, sh: 2, ed: 1, cap: 6.5, dcap: 5.6, crew: .5, price: [12, 24] },
  mid: { n: 'Mid-budget', t: 'Proper songs, proper sets, known faces.', req: 10, vfx: 1.4, music: 2.2, base: .8, open: .86, days: 55, out: .8, sh: 3, ed: 1, cap: 15, dcap: 9, crew: 1, price: [25, 45] },
  big: { n: 'Star commercial', t: 'Big hero, big fights, festival release.', req: 22, vfx: 5, music: 4, base: 1.1, open: 1.1, days: 75, out: 1, sh: 4, ed: 2, cap: 30, dcap: 15, crew: 1.7, price: [50, 95] },
  pan: { n: 'Pan-India spectacle', t: 'Huge sets and heavy VFX. Made to travel in five languages.', req: 44, vfx: 24, music: 6, base: 2, open: 1.72, days: 105, out: 1.4, sh: 6, ed: 3, cap: 999, dcap: 999, crew: 2.8, price: [110, 190] }
};
const GENRES = { // rm, vm, mm: how much more or less shoot money, VFX and music this genre needs. north: how well it travels. terr: Nizam, Ceeded, Andhra, Karnataka, Overseas
  mass: { n: 'Mass masala', rm: 1, vm: .9, mm: 1.1, base: .8, north: 1.5, terr: [1, 1.2, 1.1, .9, .7] },
  faction: { n: 'Faction', rm: 1, vm: .7, mm: .8, base: .7, north: 1.1, terr: [.85, 1.6, 1.05, 1, .6] },
  family: { n: 'Family', rm: .85, vm: .3, mm: 1, base: .7, north: .5, terr: [.95, .85, 1.2, .8, 1.05] },
  romcom: { n: 'Rom-com', rm: .8, vm: .3, mm: 1.4, base: .5, north: .55, terr: [1.2, .65, .85, .95, 1.4] },
  horror: { n: 'Horror comedy', rm: .9, vm: 1.6, mm: .7, base: .7, north: 1, terr: [1.1, 1, 1.05, .9, .75] },
  myth: { n: 'Mythological', rm: 1.1, vm: 1.3, mm: 1, base: 1.3, north: 1.9, terr: [1, .95, 1.1, 1, 1] },
  real: { n: 'Small-town drama', rm: .9, vm: .3, mm: .7, base: .3, north: .4, terr: [1.15, .8, .95, .8, 1.25] },
  thriller: { n: 'Thriller', rm: 1, vm: .9, mm: .6, base: .5, north: .95, terr: [1.2, .75, .85, 1.05, 1.25] }
};
const need = s => { const c = SCALES[s.sc], g = GENRES[s.g]; return { req: c.req * g.rm, vfx: c.vfx * g.vm, music: c.music * g.mm, base: (c.base + g.base) / 2 + .2, days: c.days }; };
const SCRIPTS = [ // title, genre, synopsis, possible scales
  ['Lorry Rajyam', 'mass', 'A lorry driver inherits a toll road that five gangs already collect from. To keep it open he must beat them at their own checkpoints.', ['big', 'mid']],
  ['Godown Number 9', 'mass', 'A night porter at Vizag port opens the wrong crate and finds a missing minister. By morning, both sides think he is the kidnapper.', ['mid', 'big']],
  ['Market Yard Maharaju', 'mass', 'A chilli trader in Guntur stands up to the syndicate that fixes every price. His only army is two thousand angry farmers.', ['big', 'pan']],
  ['Rendu Kotalu', 'faction', 'Two forts in Rayalaseema share one well and forty years of revenge. Then the heirs of both houses fall in love in Bengaluru.', ['big', 'mid']],
  ['Erra Matti Oath', 'faction', 'A feared leader has lived quietly as a school bus driver for ten years. When a student is taken, he has to become the man he buried.', ['mid', 'big']],
  ['The Peace Committee', 'faction', 'Three feuding families are ordered by a court to run one village school together. The first staff meeting needs forty policemen.', ['small', 'mid']],
  ["Ammamma's Wi-Fi", 'family', 'A grandmother learns to read the router history and discovers what everyone in the house is hiding. She decides to fix it all before Ugadi.', ['small', 'mid']],
  ['Seven Brothers, One Bathroom', 'family', 'Seven brothers must keep their crumbling house standing until the youngest is married. The bride’s family arrives nine days early.', ['mid', 'small']],
  ['Sunday Pappu Charu', 'family', 'A son flies home from Dallas to sell his mother’s house. She agrees, on the condition that he eats lunch with her every Sunday first.', ['art', 'small']],
  ['Metro Pillar 143', 'romcom', 'Two strangers leave notes for each other on the same metro pillar. Neither knows they are fighting each other in court.', ['small', 'mid']],
  ['Swipe Right, Subbalakshmi', 'romcom', 'A shy engineer finds out her grandmother has been running her dating profile, very successfully. Now she has a date, and no idea what was promised.', ['small', 'mid']],
  ['Notice Period Love', 'romcom', 'He has sixty days left at work and must train his replacement. She has sixty days to find out why everyone is leaving.', ['small']],
  ['Deyyam on Rent', 'horror', 'A broke couple rent a haunted bungalow because it is cheap. The ghost has a valid lease and takes them to court.', ['small', 'mid']],
  ['Bungalow 2BHK', 'horror', 'Four friends pretend their flat is haunted to lower the rent. Then something moves in that did not get the message.', ['small', 'art']],
  ['Night Shift Deyyalu', 'horror', 'A call centre in Hyderabad begins receiving calls from 1974. The callers are asking to be rescued from the same building.', ['mid', 'small']],
  ['The Eighth Chariot', 'myth', 'On the eve of the great war, a charioteer steals the one chariot that can end it. Gods and kings chase him across three worlds.', ['pan']],
  ['Vajra Dweepam', 'myth', 'An island of diamonds sinks a little each time its king tells a lie. His honest daughter must take the throne from him.', ['pan', 'big']],
  ['Song of the Sky Serpent', 'myth', 'A temple singer wakes a serpent the size of a storm. It will sleep again only if she finishes a song nobody remembers.', ['pan', 'big']],
  ['Last Bus to Narsapur', 'real', 'Eleven strangers are stuck overnight on a bus in the rain. By sunrise each has told the truth to someone who will never see them again.', ['art', 'small']],
  ['Kirana Kottu', 'real', 'A corner shop owner starts home delivery on a bicycle to fight a billion-rupee app. The whole street becomes his staff.', ['small', 'art']],
  ['The Fish Accountant', 'real', 'A harbour clerk notices that one boat always returns with the exact same catch. Counting it properly could cost him his village.', ['art', 'small']],
  ['CCTV 47', 'thriller', 'A mall guard finds that camera 47 shows tomorrow. Tonight it shows an empty mall, and his own cap on the floor.', ['small', 'mid']],
  ['Missed Call at Midnight', 'thriller', 'A journalist gets missed calls from people on the day they vanish. The latest number is her own.', ['mid', 'small']],
  ['Locker Number Zero', 'thriller', 'A bank finds a vault that is not in its plans. Six people have a key, and four countries want it closed.', ['big', 'pan']],
  ['Danger Dorababu', 'mass', 'A gentle bank clerk shares his name with the most wanted man in Kurnool. For one week he decides not to correct anyone.', ['mid', 'big']],
  ['Steel Plant Sarath', 'mass', 'A union leader has eleven days to stop his factory being sold for scrap. The buyer is the man who saved his life.', ['big', 'mid']],
  ['Auto Nagar Avenger', 'mass', 'A mechanic builds one impossible truck out of stolen parts. Every gang in Vijayawada wants a piece back.', ['mid', 'big']],
  ['Elephant Corridor', 'mass', 'A forest guard stands between a highway and four hundred elephants. The elephants have started choosing sides.', ['pan', 'big']],
  ['Tiger of Tungabhadra', 'faction', 'A dam gate decides which of two villages will drink this summer. The girl who guards the key belongs to neither.', ['big', 'mid']],
  ['Ballot Box Number 9', 'faction', 'One vote separates two families that have fought since 1961. The voter is ninety, and enjoying the attention.', ['small', 'mid']],
  ['The Chilli War', 'faction', 'Three brothers divide one red field with a compound wall. By harvest the wall has soldiers.', ['mid', 'big']],
  ['Pressure Cooker Pelli', 'family', 'Two families discover, on the wedding morning, that they lost a court case to each other. The caterer refuses to leave.', ['small', 'mid']],
  ['Avakaya Agreement', 'family', 'Four sisters must make their mother’s pickle recipe work before a supermarket buys the name. Each remembers a different ingredient.', ['small', 'mid']],
  ['Uncle Unlimited', 'family', 'A retired bus conductor moves in with a different relative every month. Each house is better after he leaves, and nobody admits it.', ['mid', 'small']],
  ['Nakshatra Colony', 'family', 'A housing colony loses its water for thirty days. Forty families who have never spoken now share one tap.', ['mid', 'small']],
  ['Love in Lingampally', 'romcom', 'He misses the last train every night on purpose. She is the announcer who has noticed.', ['small', 'mid']],
  ['The Rental Groom', 'romcom', 'He rents himself out as a fake fiance at family functions. This month he has the same bride twice.', ['small', 'mid']],
  ['Coffee at Koti', 'romcom', 'Two rival tea stalls share one wall and one grandmother. Their owners fall in love and into a price war.', ['small', 'art']],
  ['Ghost of Godavari Bridge', 'horror', 'A toll collector lets one car pass free every night. The car has not touched the road since 1986.', ['mid', 'small']],
  ['Marriage Hall No. 13', 'horror', 'A cheap wedding hall comes with its own guest list. None of the guests are in the photographs.', ['small', 'mid']],
  ['Bommala Factory', 'horror', 'A toy maker inherits a workshop where one doll is always facing the door. He sells it. It is back by dinner.', ['small', 'art']],
  ['Lanka Before Dawn', 'myth', 'A bridge builder counts stones for an army of legends and finds one stone too many. Somebody has been building back.', ['pan']],
  ['Yama Takes a Holiday', 'myth', 'The god of death spends a week in Amalapuram and falls in love with a woman on his list. The list does not wait.', ['big', 'mid']],
  ['Platform Number 12', 'real', 'A railway porter has carried one unclaimed trunk for nineteen years. Its owner has just bought a ticket home.', ['art', 'small']],
  ['The Loom Next Door', 'real', 'The last weaver on a Pochampally street takes an order for a sari that needs forty days. The wedding is in thirty.', ['art', 'small']],
  ['Paddy Field Detective', 'thriller', 'A crop insurance agent finds the same scarecrow in five burned fields. It is wearing his missing brother’s shirt.', ['small', 'mid']],
  ['Midnight at Madhapur', 'thriller', 'An office tower locks itself with nineteen people inside. An email says one of them was fired six years ago, and came back.', ['mid', 'small']],
  ['Collector of Kakinada', 'thriller', 'A young collector signs a routine transfer and learns she has approved a murder. The file is dated tomorrow.', ['big', 'mid']]
];
const LANGS = {
  te: { n: 'Telugu only', t: 'No extra cost. You can still sell the Hindi dub later.', cost: 0, fix: 0 },
  south: { n: 'South release', t: 'Telugu, Tamil, Kannada and Malayalam. Opens Tamil & Kerala.', cost: .03, fix: .4 },
  pan: { n: 'Pan-India, five languages', t: 'Adds Hindi and opens North India. You give up the separate Hindi dub sale.', cost: .09, fix: 1.5 }
};
const LATE = { // borrowed against the film, from the first day of the shoot to release. amt: share of what the film cost. rate: extra paid back. hit: extra if it is a hit. flop: what a flop takes besides money
  note: { n: 'A quick note', amt: .25, rate: .15 },
  hit: { n: 'Pay me from the hit', amt: .4, rate: .06, hit: .45 },
  banner: { n: 'Bet the banner', amt: .65, rate: .08, flop: { fame: 10, trust: 10 } }
};
const FUNDS = {
  own: { n: 'Your own money', who: 'acc', t: 'All the profit and all the risk are yours.' },
  loan: { n: 'Borrow from Setty Film Finance', who: 'fin', t: '' },
  co: { n: 'Co-produce with Navarasa Pictures', who: 'co', t: '' },
  adv: { n: 'Distributor advance', who: 'd0', t: '' }
};
const TERMS = { // how a streaming platform pays. now, more: shares of their price. est: paid by hours watched
  flat: { n: 'Straight buyout', t: 'Everything today. Streams two months after release.', now: 1 },
  early: { n: 'Quick premiere', t: 'It streams a month after release, so your theatre run is cut short.', now: 1.18 },
  bonus: { n: 'Big only if it hits', t: 'Part today. The big cheque comes only if the film is a hit.', now: .48, bonus: 1.5 },
  views: { n: 'Paid by the hour', t: 'A little today, then money for every hour people watch. Class and youth films earn the most.', now: .4, est: .88 },
  slow: { n: 'Half now, half later', t: 'The second half arrives only after release.', now: .52, later: .56 },
  world: { n: 'Global premiere', t: 'It streams abroad at once, so overseas theatres empty out.', now: 1.22 }
};
const RIVALS = [{ id: 'S', n: 'Simhadwaram Cinemas', t: 'Stars at every festival' }, { id: 'G', n: 'Gruhapravesam Films', t: 'A steady family film' }, { id: 'I', n: 'Irani Chai Talkies', t: 'Cheap surprises' }];
/* effects: q quality, o opening %, f final run %, w months, c cost as % of budget, added to the bill, in income as % of budget, tr buyers' trust, fan hero fans, hin Hindi value %, aud audio value %, leak piracy risk */
const sold = F => F.terr && F.terr.some(t => !t.off && t.pick !== 'own'), H = F => hero(F).n.split(' ')[0], DN = F => DISTS[F.cx.d].n, TN = F => TERR[F.cx.t].n;
const EVENTS = [ // text can be a function of the film. a, b, c are the choices; di changes how the distributor feels about you
  { id: 'night', ph: 'shoot', hot: 2, n: F => `${H(F)} has another shoot tonight`, if: F => hero(F).fee >= 4, who: 'mgr', s: F => `Your director refuses to release ${H(F)}. Fine. Every hour past the contract is now five times the rate.`, a: ['Release the star on time', { q: -3, fan: 2 }], b: ['Pay the 5x overtime', { c: 7, q: 3 }], c: ['Argue with the manager', { p: .5, x: { q: 2 }, y: { w: 1, q: -2 } }] },
  { id: 'fight', ph: 'shoot', n: 'Director and star stop talking', who: 'dir', s: F => `${H(F)} rewrote my scene in the caravan. Choose, producer. My film or their film?`, a: ['Back the director', { q: 4, fan: -5 }], b: ['Back the star', { q: -3, o: 7 }], c: ['Make them eat lunch together', { p: .45, x: { q: 3, o: 3 }, y: { w: 1 } }] },
  { id: 'poach', ph: 'shoot', n: 'A rival wants your camera head', who: 'cam', s: 'Simhadwaram offered me double, from Monday. I like you. I also like double.', a: ['Match the offer', { c: 4 }], b: ['Let the assistant finish', { q: -4 }], c: ['Point at the contract', { p: .5, x: { q: 1 }, y: { w: 1, q: -2 } }] },
  { id: 'village', ph: 'shoot', n: 'The village stops your shoot', who: 'off', s: 'They want the temple road repaired before you film one more song on it.', a: ['Repair the road', { c: 4, fan: 2, tr: 2 }], b: ['Shift to a studio set', { q: -3 }], c: ['Shoot quietly at dawn', { p: .5, x: { q: 3 }, y: { w: 1 } }] },
  { id: 'early', ph: 'shoot', hot: 3, n: 'The financier wants his money early', if: F => F.fund.k === 'loan', who: 'fin', s: 'My daughter is getting married. Show me money, or show me a film.', a: ['Pay a part now', { c: 6, tr: 3 }], b: ['Show him the rushes', { p: .6, x: { tr: 4 }, y: { tr: -8, o: -3 } }], c: ['Give him a cameo', { q: -3 }] },
  { id: 'nephew', ph: 'shoot', hot: 3, n: 'The co-producer has a nephew', if: F => F.fund.k === 'co', who: 'co', s: 'He has taken one acting class. The teacher cried. He should play the villain.', a: ['Cast the nephew', { q: -5, o: 3, tr: 4 }], b: ['Refuse', { tr: -8 }], c: ['Give him one good scene', { c: 2, q: -2 }] },
  { id: 'promo', ph: 'pre', n: F => `${H(F)} will not promote the film`, who: 'mgr', s: 'The contract says two interviews. We gave two interviews. One was very short.', a: ['Pay for ten more', { c: 4, o: 8 }], b: ['Sell the songs instead', { o: -4, aud: 15 }], c: ['Ask the fan clubs to push', { p: .5, x: { o: 9, fan: 2 }, y: { o: -7, fan: -4 } }] },
  { id: 'title', ph: 'pre', n: 'A rival registers your title', who: 'off', s: 'Simhadwaram booked it last week. They say it is a coincidence. They were laughing.', a: ['Buy the title back', { c: 3 }], b: ['Add one word to yours', { o: -5 }], c: ['Fight it in the council', { p: .5, x: { o: 6 }, y: { o: -9 } }] },
  { id: 'pull', ph: 'run', hot: 3, n: F => `${DN(F)} is pulling screens`, if: sold, who: 'dist', s: F => `A new film gives me a better share, so from Monday you lose half your screens in ${TN(F)}. Even the full ones. Business.`, a: ['Convince him over biryani', { p: .5, x: { f: 5, di: 1 }, y: { f: -11 } }], b: ['Pay him to keep them', { c: 4, f: 2 }], c: ['Let it be', { f: -7, di: 1 }] },
  { id: 'less', ph: 'run', hot: 2, n: F => `${DN(F)} wants money back`, if: sold, who: 'dist', s: F => `Collections in ${TN(F)} are not what you promised me. Return a part of it, and I will remember.`, a: ['Return a part', { c: 4, di: 2, tr: 4 }], b: ['A deal is a deal', { di: -2, tr: -4 }], c: ['Offer posters and a star visit', { p: .55, x: { f: 5, di: 1 }, y: { f: -2, di: -1 } }] },
  { id: 'shows', ph: 'run', n: 'Theatres want a fifth show', who: 'off', s: 'Seats are full until midnight. The projector man would like to see his children.', a: ['Add the fifth show', { f: 9, tr: -3 }], b: ['Stay at four shows', { f: 2, fan: 2 }], c: ['Pay for extra staff', { c: 2, f: 8 }] },
  { id: 'vfx', ph: 'shoot', n: 'VFX delay', if: F => F.b.vfx >= 1.2, who: 'vfx', s: F => F.s.g === 'myth' ? 'The seven-headed serpent has five heads. We need time.' : F.s.g === 'horror' ? 'The ghost still looks like a wet towel. We need time.' : ACTION.includes(F.s.g) ? 'The big explosion still looks like a birthday candle. We need time.' : 'The storm still looks like a leaking tap. We need time.', a: ['Give them a month', { w: 1, q: 5 }], b: ['Ship what we have', { q: -5 }] },
  { id: 'rewrite', ph: 'shoot', n: 'Hero demands rewrite', ego: 1, who: 'hero', s: 'My character should not lose any fight. Or any argument.', a: ['Rewrite for the hero', { q: -5, o: 8 }], b: ['Refuse politely', { p: .5, x: { q: 2 }, y: { w: 1, fan: -4 } }] },
  { id: 'injury', ph: 'shoot', n: 'Hero injured in a stunt', who: 'hero', s: 'It only hurts when I dance. Which is every day.', a: ['Wait for recovery', { w: 1, fan: 3 }], b: ['Shoot with a double', { q: -4, o: -3 }] },
  { id: 'rain', ph: 'shoot', n: 'Rain washes away the set', who: 'cam', s: 'Good news: the river scene looks very real now.', a: ['Rebuild it', { c: 6 }], b: ['Rewrite for the rain', { p: .45, x: { q: 4 }, y: { q: -5 } }] },
  { id: 'song', ph: 'shoot', n: 'A song in Iceland?', who: 'mus', s: 'This tune needs snow. Expensive, foreign snow.', a: ['Pack the coats', { c: 7, o: 10, aud: 15 }], b: ['Shoot it in Araku', { o: -2, q: 1 }] },
  { id: 'strike', ph: 'shoot', n: 'Crew wage strike', who: 'stu', s: 'Nobody lifts a light until we talk.', a: ['Pay the raise', { c: 5, q: 1 }], b: ['Hold out', { w: 1, q: -1 }] },
  { id: 'extra', ph: 'shoot', n: 'Director wants 12 more days', who: 'dir', s: 'I have seen the climax in a dream. It is longer.', a: ['Approve the days', { c: 8, q: 5 }], b: ['Stick to the plan', { q: -1 }] },
  { id: 'hike', ph: 'pre', n: 'Ticket hike refused', who: 'off', s: 'Your request for higher ticket prices is denied.', a: ['Accept normal prices', { o: -8, f: 4 }], b: ['Appeal to the court', { c: 1, p: .4, x: { o: 10 }, y: { o: -10 } }] },
  { id: 'benefit', ph: 'pre', n: 'Benefit shows approved', who: 'off', s: 'You may screen at 4 in the morning. Please sleep sometime.', a: ['Play them all', { o: 14, leak: 15 }], b: ['Only a few cities', { o: 6 }] },
  { id: 'leak', ph: 'pre', n: 'Climax leaked online', who: 'edi', s: 'Forty seconds of it. The good forty seconds.', a: ['Pay for takedowns', { c: 3, o: -3 }], b: ['Leak a better clip', { p: .5, x: { o: 9 }, y: { o: -12 } }] },
  { id: 'fanwar', ph: 'pre', n: 'Fan war', who: 'hero', s: 'My fans are only trending peacefully. In all capitals.', a: ['Ask everyone to calm down', { fan: 3, o: -2 }], b: ['Let it trend', { o: 10, f: -8 }] },
  { id: 'viral', ph: 'pre', n: 'First single goes viral', who: 'mus', s: 'A traffic constable is dancing to it. The whole signal is.', a: ['Push it everywhere', { c: 3, o: 14, aud: 40 }], b: ['Let it grow alone', { o: 6, aud: 25 }] },
  { id: 'censor', ph: 'pre', n: 'Censor asks for 11 cuts', who: 'off', s: 'Also, the goat must sign a consent form.', a: ['Make the cuts', { q: -3 }], b: ['Go for review', { p: .5, x: { q: 1 }, y: { q: -3, o: -4 } }] },
  { id: 'trailer', ph: 'pre', n: 'Trailer lands flat', who: 'edi', s: 'The top comment is a recipe for upma.', a: ['Cut a new trailer', { c: 3, o: 3 }], b: ['Trust the film', { o: -8 }] },
  { id: 'venue', ph: 'pre', n: 'Pre-release event is too big', who: 'stu', s: 'The ground holds ten thousand. Thirty are outside.', a: ['Move to a bigger ground', { c: 4, o: 8, fan: 3 }], b: ['Cancel for safety', { o: -4, tr: 4 }] },
  { id: 'bomb', ph: 'run', n: 'Review bombing', who: 'edi', s: 'Four thousand one-star reviews. Before the first show ended.', a: ['Post real audience videos', { c: 2, f: -3 }], b: ['Ignore it', { p: .45, x: { f: 3 }, y: { f: -14 } }] },
  { id: 'hindi', ph: 'run', n: 'The North wakes up', if: F => F.lang === 'pan', who: 'mus', s: 'Patna is whistling. We have no idea how.', a: ['Fly the team north', { c: 4, f: 16 }], b: ['Enjoy it from here', { f: 6 }] },
  { id: 'dub', ph: 'run', n: 'Your Hindi trailer explodes', if: F => F.lang !== 'pan' && F.rs && F.rs.some(r => r.k === 'hindi' && !r.sell), who: 'mus', s: 'Thirty million views, and we never made a Hindi trailer. A boy in Patna dubbed it himself. In all the voices.', a: ['Send the star to Mumbai', { c: 3, hin: 120 }], b: ['Wait for the buyers', { hin: 50 }] },
  { id: 'piracy', ph: 'run', n: 'HD print is out', who: 'off', s: 'It is on every bus. The bus drivers rate it highly.', a: ['Hire an anti-piracy team', { c: 2, f: -4 }], b: ['Launch a family offer', { f: -7, fan: 2 }] },
  { id: 'flood', ph: 'run', n: 'Floods close theatres', who: 'cam', s: 'Two hundred screens are under water.', a: ['Donate to relief', { c: 2, f: -6, tr: 8, fan: 5 }], b: ['Extend the run', { f: -4, tr: -2 }] },
  { id: 'tour', ph: 'run', n: 'Success tour, already?', who: 'hero', s: 'Book the bus. We are thanking the audience.', a: ['Start the tour', { c: 2, p: .6, x: { f: 13 }, y: { f: -5 } }], b: ['Wait for the numbers', { f: 1 }] }
];
const STREET = [
  { id: 'tax', if: S => S.cash > 130, go: S => ({ who: 'off', from: 'Income tax office', n: 'Tax officers are in your office', s: `You have ${rs(S.cash)} crore and three chairs. We found that interesting. We brought our own lunch.`, a: ['Open every file', { cash: -7, tr: 4 }], b: ['Call a very good lawyer', { p: .5, x: { cash: -2 }, y: { cash: -15 } }], c: ['Show them your flops first', { p: .4, x: { cash: -3 }, y: { cash: -11 } }] }) },
  { id: 'secret', hot: 3, if: S => !S.raja && S.films.length >= 2, go: S => ({ who: 'thatha', from: 'Thatha', n: 'Thatha finally tells you', s: 'I never told anyone. The land under the screen is not in Simha’s papers. It is in your grandmother’s name.', a: ['Take it to court', { p: .5, x: { price: -40 }, y: { price: 12, cr: -2 } }], b: ['Show Simha in private', { price: -18 }], c: ['Give it to the newspapers', { fame: 7, price: 8 }] }) },
  { id: 'overnight', hot: 3, if: S => S.films.length >= 1, init: S => pick(HEROES.filter(h => !h.ret && h.fee < 9)).id, go: (S, id) => ({ who: id, from: starOf(id).n, n: `${starOf(id).n.split(' ')[0]} is suddenly everywhere`, s: worked(S, id) ? 'One old scene from our film got two hundred million views. Everyone is calling. You called first, when nobody did.' : 'A clip from an old audition got two hundred million views. Yesterday I was in a share auto.', a: worked(S, id) ? ['Ask for the old fee', { boost: [id, 8], fee: [id, 1] }] : ['Sign them before others do', { cr: -2, boost: [id, 8], fee: [id, 1.5] }], b: ['Wish them well', { boost: [id, 8], fee: [id, 3], fame: 2 }] }) },
  { id: 'fall', hot: 2, if: S => S.films.length >= 2, init: S => pick(HEROES.filter(h => !h.ret && h.fee > 9)).id, go: (S, id) => ({ who: id, from: starOf(id).n, n: `${starOf(id).n.split(' ')[0]} slaps a selfie`, s: 'It was hot. The boy came very close. Now the whole country has watched it in slow motion.', a: ['Stand by your friend', { fame: -3, boost: [id, -starOf(id).pull * .2], fee: [id, .45] }], b: ['Say nothing', { boost: [id, -starOf(id).pull * .3], fee: [id, .7] }], c: ['Arrange a public apology', { cr: -1.5, p: .6, x: { fee: [id, .6], fame: 3 }, y: { boost: [id, -starOf(id).pull * .4], fee: [id, .5] } }] }) },
  { id: 'offer', if: S => value(S) > 90, go: S => ({ who: 'rival', from: 'Simha', n: 'Simha brings a cheque', s: `${rs(S.cash * .25)} crore, today. In return, a small line on your posters: "Simhadwaram presents". Very small. My name is not a big name.`, a: ['Take the cheque', { cash: 25, fame: -14, price: 10 }], b: ['Tear it up', { fame: 6 }], c: ['Frame it on the office wall', { fame: 9, price: 12 }] }) },
  { id: 'reel', hot: 2, if: () => 1, go: S => ({ who: 'thatha', from: 'Thatha', n: 'A tin box from 1987', s: 'It is a film we never released. The hero ran away with the camera assistant. Your grandmother is in the front row of the last scene.', a: ['Restore it and release it', { cr: -2, p: .55, x: { cr: 14, fame: 4 }, y: { fame: 1 } }], b: ['Sell it to a collector', { cr: 4 }], c: ['Screen it once, for the street', { fame: 6 }] }) },
  { id: 'letter', if: S => S.films.some(f => f.st >= 2 && ['art', 'small', 'mid'].includes(f.sc)), init: S => S.films.filter(f => f.st >= 2 && ['art', 'small', 'mid'].includes(f.sc)).pop().t, go: (S, t) => ({ who: 'off', from: 'A teacher in Narsapur', n: 'A letter with no stamp', s: `I showed ${t} to four hundred children on a bedsheet. I had no permission. I am sorry. They want to see it again.`, a: ['Send a real print and a projector', { cr: -.5, fame: 8 }], b: ['Forgive and forget', { fame: 2 }] }) },
  { id: 'crash', if: S => S.films.length >= 2 && otts().length > 4, init: () => pick(otts()).id, go: (S, id) => ({ who: 'acc', from: 'Latha, your accountant', n: `${ottOf(id).n} has run out of money`, s: 'Their office is locked and the plants are outside. All streaming prices will drop for your next film. But their old library is going cheap.', a: ['Wait for prices to recover', { ott: .65, dead: id }], b: ['Buy the library', { cash: -6, ott: .65, dead: id, p: .5, x: { cash: 18 }, y: {} }] }) },
  { id: 'hindi', if: S => S.films.some(f => f.f > 40 && f.st >= 2), init: S => { const f = S.films.filter(f => f.f > 40 && f.st >= 2).sort((a, b) => b.f - a.f)[0]; return [f.t, r1(f.f * .07)]; }, go: (S, i) => ({ who: 'd6', from: 'A studio in Mumbai', n: `Mumbai wants ${i[0]}`, s: 'We will remake it frame by frame. New hero, same story, eleven more songs. Your film is perfect, so we will change it.', a: ['Sell for a fixed price', { cr: i[1] }], b: ['Ask for a share instead', { p: .4, x: { cr: r1(i[1] * 3.2), fame: 5 }, y: { cr: r1(i[1] * .2) } }], c: ['Refuse, it is yours', { fame: 4 }] }) },
  { id: 'chain', if: S => S.cash > 60, go: S => ({ who: 'd1', from: DISTS[1].n, n: 'A theatre chain is going under', s: 'Sixty screens. The seats are good, the accounts are not. Help me now, and your films will never beg for a screen.', a: ['Rescue the chain', { cash: -12, tr: 25, fame: 4 }], b: ['Not your problem', { tr: -6 }] }) },
  { id: 'wedding', if: S => S.films.length >= 1, init: S => S.films[S.films.length - 1].d, go: (S, d) => { const n = DIRECTORS.find(x => x.id === d).n; return { who: d, from: n, n: `${n.split(' ')[0]} has news`, s: 'Simha offered me three films and a house. The house has a lift. I have never lived with a lift.', a: ['Match it with a bonus', { cash: -4, tr: 3 }], b: ['Tell them to take the lift', { fame: 3, tr: -4 }] }; } }
];
