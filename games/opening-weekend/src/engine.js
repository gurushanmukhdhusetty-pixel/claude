/* ===== OPENING WEEKEND: rules. No screen code in here. All money is in crore. ===== */
const CONFIG = {
  startCash: 50, weeksPerYear: 52, lengths: { short: 5, full: 10 },
  difficulty: { easy: { cash: 70, offers: 1.12, crowd: 1.08 }, normal: { cash: 50, offers: 1, crowd: 1 }, hard: { cash: 35, offers: .9, crowd: .94 } },
  quality: { script: .6, director: .25, production: .15, scriptMin: 30, scriptMax: 95, vfxPenalty: 9 },
  weeks: { min: 14, max: 30, budgetForMax: 110 },
  rivalMoveChance: .2, postponeCostPct: .03,
  crowd: { rate: .56, base: .8, pullPower: .78, pullScale: 1.5, genreMatch: 1.15, genreMiss: .84, fansLow: .88, fansSpan: .24, hypeBase: .68, hypePromo: .34, hypeMusic: .16, noise: .07 },
  run: { multBase: 2.1, multSpan: 3.8, multPower: 1.7, weekendBase: 1.55, wordOfMouthFrom: 66, wordOfMouthRate: .42 },
  clash: { same: .5, near: .14 }, cricket: { from: 13, to: 21, factor: .9 },
  deals: { writerShare: .05, heroShare: .12, heroHalf: .5, heroControl: .75, heroControlQuality: -4, noShareEgo: 75, polishWeeks: 3, polishCost: .4 },
  sale: { mgNow: .65, mgShare: .5, ownFee: .08 },
  ott: { base: .8, share: .31, hitBonus: 1.5, floor: .15, haggleWin: .55, earlyWindow: .86 },
  rights: { sat: .15, audio: .05, hindi: .1, remake: .05 },
  verdicts: [[.45, 'Disaster', 0, -8], [.8, 'Flop', 0, -4], [1.1, 'Average', 1, 1], [1.5, 'Hit', 2, 5], [2.2, 'Super Hit', 2, 9], [3.4, 'Blockbuster', 3, 14], [1e9, 'Industry Hit', 3, 20]],
  levels: [[0, 'Rented Shed'], [15, 'Street Office'], [50, 'Film Studio'], [110, 'Studio Complex'], [190, 'Film Nagar Tower']],
  loan: { flat: .1, week: .012 }, coShare: .4,
  raja: { short: 60, full: 120 }, lang: { south: .13, north: .2, karnataka: .4 }, daysPenalty: 13, award: { from: 72, fame: 7, cash: 2 },
  rescue: { cash: 15, debt: 20, cut: .5 }
};
const SCALES = { // how big the film is: what it needs, how many shoot days, how far it can travel
  art: { n: 'Art film', t: 'Tiny crew, real places. Low opening, but good ones win awards.', req: 1.4, vfx: .1, music: .3, base: .2, open: .6, days: 30, out: .5 },
  small: { n: 'Small film', t: 'Few sets, one good idea. Word of mouth decides it.', req: 4, vfx: .5, music: 1, base: .55, open: .88, days: 40, out: .6 },
  mid: { n: 'Mid-budget', t: 'Proper songs, proper sets, known faces.', req: 10, vfx: 1.4, music: 2.2, base: .8, open: 1, days: 55, out: .8 },
  big: { n: 'Star commercial', t: 'Big hero, big fights, festival release.', req: 22, vfx: 5, music: 4, base: 1.1, open: 1.1, days: 75, out: 1 },
  pan: { n: 'Pan-India spectacle', t: 'Huge sets and heavy VFX. Made to travel in five languages.', req: 44, vfx: 24, music: 6, base: 2, open: 1.1, days: 105, out: 1.4 }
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
  ['Locker Number Zero', 'thriller', 'A bank finds a vault that is not in its plans. Six people have a key, and four countries want it closed.', ['big', 'pan']]
];
const TERR = [{ n: 'Nizam', w: .32 }, { n: 'Ceeded', w: .15 }, { n: 'Andhra', w: .28 }, { n: 'Karnataka', w: .1 }, { n: 'Tamil & Kerala', w: 0 }, { n: 'North India', w: 0 }, { n: 'Overseas', w: .15 }];
const HEROES = [ // reach: share of theatres this star fills in each territory. days: shoot days they give one film
  { id: 'vajra', n: 'Vajra Manthena', fee: 60, pull: 32, fans: 95, ego: 92, g: ['mass', 'myth'], days: 70, reach: [44, 40, 46, 28, 24, 38, 36], t: 'Known in every language. Costs the most and gives the fewest days.' },
  { id: 'jaideep', n: 'Jaideep Ravulapati', fee: 34, pull: 23, fans: 82, ego: 60, g: ['faction', 'thriller'], days: 80, reach: [30, 46, 32, 24, 14, 16, 22], t: 'Rules Rayalaseema. Hindi audiences are starting to notice.' },
  { id: 'kasi', n: 'Kasi Boddapalli', fee: 22, pull: 17, fans: 74, ego: 80, g: ['faction', 'family'], days: 48, reach: [20, 42, 44, 10, 4, 3, 8], t: 'Thirty years on top in Andhra and Ceeded. Works short days only.' },
  { id: 'rudra', n: 'Rudra Kondaveeti', fee: 14, pull: 13, fans: 84, ego: 70, g: ['mass', 'faction'], days: 85, reach: [45, 30, 20, 10, 3, 8, 9], t: 'The Nizam star. Weak outside Telugu states.' },
  { id: 'nayana', n: 'Nayana Gudimetla', fee: 7, pull: 8, fans: 66, ego: 35, g: ['family', 'thriller'], days: 75, reach: [18, 11, 26, 12, 22, 5, 24], t: 'Pulls families in Andhra, and is a known face in Tamil and Malayalam.' },
  { id: 'neel', n: 'Neel Yerramsetti', fee: 4, pull: 5.5, fans: 55, ego: 30, g: ['romcom', 'horror'], days: 70, reach: [22, 6, 14, 10, 5, 3, 34], t: 'A multiplex and overseas favourite. Single screens ignore him.' },
  { id: 'ahalya', n: 'Ahalya Vemparala', fee: 2, pull: 3, fans: 38, ego: 20, g: ['real', 'romcom'], days: 95, reach: [12, 4, 8, 6, 15, 4, 20], t: 'Festival favourite. Small crowds, but gives all the days you need.' },
  { id: 'chinna', n: 'Chinna Pothuri', fee: .5, pull: 1, fans: 14, ego: 10, g: ['horror', 'real'], days: 120, reach: [5, 5, 6, 2, 1, 1, 2], t: 'First lead role. No opening at all, so the film must be good.' }
];
const DIRECTORS = [ // best: scales they are good at. w: extra weeks. over: how far past the budget they usually go
  { id: 'sandhya', n: 'Sandhya Kolluru', fee: 25, pull: 8, skill: 94, g: ['mass', 'myth'], best: ['pan', 'big'], w: 4, over: .08, t: 'The biggest name in large-scale action.' },
  { id: 'bhargav', n: 'Bhargav Somayajula', fee: 12, pull: 5, skill: 84, g: ['faction', 'thriller'], best: ['big', 'mid'], w: 2, over: .06, t: 'Strong visuals, slow and careful shoots.' },
  { id: 'raghu', n: 'Raghunandan Meka', fee: 6, pull: 4, skill: 72, g: ['family', 'romcom'], best: ['mid', 'small'], w: 0, over: 0, t: 'Finishes on the day promised, inside the budget.' },
  { id: 'imran', n: 'Imran Baig', fee: 2.5, pull: 2.5, skill: 79, g: ['thriller', 'real'], best: ['small', 'art'], w: 2, over: .03, t: 'Festival awards. Has never handled a big set.' },
  { id: 'lalitha', n: 'Lalitha Adusumilli', fee: 1, pull: 1.5, skill: 64, g: ['horror', 'real'], best: ['small', 'art'], w: -1, over: 0, t: 'Three short films, all made fast and cheap.' },
  { id: 'venu', n: 'Venu Teegala', fee: .3, pull: 1, skill: 44, g: ['romcom', 'horror'], best: ['small'], w: 0, over: .05, t: 'First film. Cheap, eager and untested.' }
];
const CREW = { // name, stars, fee, what they do, weeks they add, audio price they add
  camera: { n: 'Camera', why: 'Quality and opening', who: [['Tinku', 1, .1, 'First feature film. Works fast with natural light.', -1, 0], ['Basha', 3, .6, 'Twelve films. Solid day and night work, on time.', 0, 0], ['Meera Iyer', 5, 2.4, 'Shoots across India. Beautiful frames, slow lighting.', 2, 0]] },
  music: { n: 'Music', why: 'Opening and audio price', who: [['Chintu Beats', 1, .1, 'Popular on short videos. No film album yet.', 0, 0], ['Teja', 3, .8, 'Two chart songs last year. Big with Nizam colleges.', 0, 10], ['Maestro Hari', 5, 3.6, 'His album alone sells tickets. Always delivers late.', 2, 35]] },
  editor: { n: 'Editor', why: 'Rescues weak scripts', who: [['Gopi', 1, .05, 'Eight years as an assistant. Quick, cuts as told.', -1, 0], ['Lekha', 3, .4, 'Good at repairing a slow second half.', 0, 0], ['Razor Rahim', 5, 1.5, 'Saves weak films. Will throw out a song.', 1, -15]] },
  stunts: { n: 'Stunts', why: 'Opening for action films', who: [['Kittu', 1, .05, 'Street fights and simple falls only.', 0, 0], ['Bheema', 3, .5, 'Trains heroes himself. Safe and steady.', 0, 0], ['Falcon Fatima', 5, 2.2, 'Wire work seen in every industry. Needs rehearsal weeks.', 1, 0]] },
  vfx: { n: 'VFX studio', why: 'Matters most on large films', who: [['Pandu Pixels', 1, .1, 'Two people and one good computer.', 0, 0], ['Mayuri Studio', 3, 1, 'Reliable up to big star films.', 0, 0], ['Aksha Labs', 5, 4.5, 'Can build whole worlds. Adds two weeks of checks.', 2, 0]] }
};
const LANGS = {
  te: { n: 'Telugu only', t: 'No extra cost. You can still sell the Hindi dub later.', cost: 0, fix: 0 },
  south: { n: 'South release', t: 'Telugu, Tamil, Kannada and Malayalam. Opens Tamil & Kerala.', cost: .03, fix: .4 },
  pan: { n: 'Pan-India, five languages', t: 'Adds Hindi and opens North India. You give up the separate Hindi dub sale.', cost: .09, fix: 1.5 }
};
const DISTS = [ // home: territories they buy. up: share of an outright price paid today. pay: how high they bid
  { n: 'Charminar Circuit', home: [0, 3], up: 1, pay: 1, t: 'Owns 140 screens in Nizam. Pays in full, on the day.' },
  { n: 'Laxmi Exhibitors', home: [0, 2], up: .7, pay: 1.18, t: 'Bids high. Holds back 30% until the film earns it.' },
  { n: 'Rayala Releases', home: [1, 2], up: .7, pay: 1.15, t: 'Loves action films. Holds back 30% until the film earns it.' },
  { n: 'Tungabhadra Talkies', home: [1, 3], up: 1, pay: .97, t: 'Border-town screens. Small offers, always honoured.' },
  { n: 'Godavari Films', home: [2], up: 1, pay: 1, t: 'Family company in Rajahmundry. Pays the full amount.' },
  { n: 'Dakshin Pictures', home: [4, 3], up: 1, pay: 1, t: 'Handles dubbed films in Chennai, Kochi and Bengaluru.' },
  { n: 'Yamuna Entertainments', home: [5, 4], up: 1, pay: .92, t: 'Careful Mumbai company. Low bids, clean money.' },
  { n: 'Ganga Vision', home: [5], up: .7, pay: 1.2, t: 'Big talk, big bids. Holds back 30% until the film earns it.' },
  { n: 'Dollar Theatres', home: [6], up: 1, pay: 1, t: 'Telugu shows in 300 American cities and towns.' },
  { n: 'Two Oceans Cinema', home: [6], up: .7, pay: 1.15, t: 'Gulf, UK and Australia. Holds back 30% until the film earns it.' }
];
const FUNDS = {
  own: { n: 'Your own money', who: 'acc', t: 'No partners, no interest. All the profit and all the risk are yours.' },
  loan: { n: 'Borrow from Setty Film Finance', who: 'fin', t: 'Pay it back at release with 10% interest, plus 1.2% for every week you take. Waiting for a festival gets expensive.' },
  co: { n: 'Co-produce with Navarasa Pictures', who: 'co', t: 'They put in 40% and take 40% of the profit. If the film loses money, they carry 40% of that too.' },
  adv: { n: 'Distributor advance', who: 'd0', t: 'Charminar Circuit pays now for Nizam and Ceeded, before a star is signed. If you land a big one, they got it cheap.' }
};
const PLATFORMS = [{ id: 'flat', n: 'Chitram Plus', t: 'All cash now. Streams after 8 weeks.' }, { id: 'early', n: 'BingeBandi', t: 'Pays more, but streams after 4 weeks and hurts your final run.' }, { id: 'bonus', n: 'StreamKottu', t: 'Small cheque now, big bonus only if the film is a hit.' }];
const RIVALS = [{ id: 'S', n: 'Simhadwaram Cinemas', t: 'Stars at every festival' }, { id: 'G', n: 'Gruhapravesam Films', t: 'A steady family film' }, { id: 'I', n: 'Irani Chai Talkies', t: 'Cheap surprises' }];
/* effects: q quality, o opening %, f final run %, w weeks, c cost as % of budget, in income as % of budget, tr buyers' trust, fan hero fans, hin Hindi value %, aud audio value %, leak piracy risk */
const sold = F => F.terr && F.terr.some(t => !t.off && t.pick !== 'own'), H = F => hero(F).n.split(' ')[0], DN = F => DISTS[F.cx.d].n, TN = F => TERR[F.cx.t].n;
const EVENTS = [ // text can be a function of the film. a, b, c are the choices; di changes how the distributor feels about you
  { id: 'night', ph: 'shoot', hot: 2, n: F => `${H(F)} has another shoot tonight`, if: F => hero(F).fee >= 4, who: 'mgr', s: F => `Your director refuses to release ${H(F)}. Fine. Every hour past the contract is now five times the rate.`, a: ['Release the star on time', { w: 2, q: -1, fan: 2 }], b: ['Pay the 5x overtime', { c: 7, q: 3 }], c: ['Argue with the manager', { p: .5, x: { q: 2 }, y: { w: 3, q: -2 } }] },
  { id: 'fight', ph: 'shoot', n: 'Director and star stop talking', who: 'dir', s: F => `${H(F)} rewrote my scene in the caravan. Choose, producer. My film or their film?`, a: ['Back the director', { q: 4, fan: -5 }], b: ['Back the star', { q: -3, o: 7 }], c: ['Make them eat lunch together', { p: .45, x: { q: 3, o: 3 }, y: { w: 3 } }] },
  { id: 'poach', ph: 'shoot', n: 'A rival wants your camera head', who: 'cam', s: 'Simhadwaram offered me double, from Monday. I like you. I also like double.', a: ['Match the offer', { c: 4 }], b: ['Let the assistant finish', { q: -4 }], c: ['Point at the contract', { p: .5, x: { q: 1 }, y: { w: 3, q: -2 } }] },
  { id: 'village', ph: 'shoot', n: 'The village stops your shoot', who: 'off', s: 'They want the temple road repaired before you film one more song on it.', a: ['Repair the road', { c: 4, fan: 2, tr: 2 }], b: ['Shift to a studio set', { q: -3 }], c: ['Shoot quietly at dawn', { p: .5, x: { q: 3 }, y: { w: 3 } }] },
  { id: 'early', ph: 'shoot', hot: 3, n: 'The financier wants his money early', if: F => F.fund.k === 'loan', who: 'fin', s: 'My daughter is getting married. Show me money, or show me a film.', a: ['Pay a part now', { c: 6, tr: 3 }], b: ['Show him the rushes', { p: .6, x: { tr: 4 }, y: { tr: -8, o: -3 } }], c: ['Give him a cameo', { q: -3 }] },
  { id: 'nephew', ph: 'shoot', hot: 3, n: 'The co-producer has a nephew', if: F => F.fund.k === 'co', who: 'co', s: 'He has taken one acting class. The teacher cried. He should play the villain.', a: ['Cast the nephew', { q: -5, o: 3, tr: 4 }], b: ['Refuse', { tr: -8 }], c: ['Give him one good scene', { c: 2, q: -2 }] },
  { id: 'promo', ph: 'pre', n: F => `${H(F)} will not promote the film`, who: 'mgr', s: 'The contract says two interviews. We gave two interviews. One was very short.', a: ['Pay for ten more', { c: 4, o: 8 }], b: ['Sell the songs instead', { o: -4, aud: 15 }], c: ['Ask the fan clubs to push', { p: .5, x: { o: 9, fan: 2 }, y: { o: -7, fan: -4 } }] },
  { id: 'title', ph: 'pre', n: 'A rival registers your title', who: 'off', s: 'Simhadwaram booked it last week. They say it is a coincidence. They were laughing.', a: ['Buy the title back', { c: 3 }], b: ['Add one word to yours', { o: -5 }], c: ['Fight it in the council', { p: .5, x: { o: 6 }, y: { w: 2, o: -7 } }] },
  { id: 'pull', ph: 'run', hot: 3, n: F => `${DN(F)} is pulling screens`, if: sold, who: 'dist', s: F => `A new film gives me a better share, so from Monday you lose half your screens in ${TN(F)}. Even the full ones. Business.`, a: ['Convince him over biryani', { p: .5, x: { f: 5, di: 1 }, y: { f: -11 } }], b: ['Pay him to keep them', { c: 4, f: 2 }], c: ['Let it be', { f: -7, di: 1 }] },
  { id: 'less', ph: 'run', hot: 2, n: F => `${DN(F)} wants money back`, if: sold, who: 'dist', s: F => `Collections in ${TN(F)} are not what you promised me. Return a part of it, and I will remember.`, a: ['Return a part', { c: 4, di: 2, tr: 4 }], b: ['A deal is a deal', { di: -2, tr: -4 }], c: ['Offer posters and a star visit', { p: .55, x: { f: 5, di: 1 }, y: { f: -2, di: -1 } }] },
  { id: 'shows', ph: 'run', n: 'Theatres want a fifth show', who: 'off', s: 'Seats are full until midnight. The projector man would like to see his children.', a: ['Add the fifth show', { f: 9, tr: -3 }], b: ['Stay at four shows', { f: 2, fan: 2 }], c: ['Pay for extra staff', { c: 2, f: 8 }] },
  { id: 'vfx', ph: 'shoot', n: 'VFX delay', if: F => F.b.vfx >= 1.2, who: 'edi', s: 'The dragon still looks like a wet dog. We need time.', a: ['Give them time', { w: 4, q: 4 }], b: ['Ship what we have', { q: -5 }] },
  { id: 'rewrite', ph: 'shoot', n: 'Hero demands rewrite', ego: 1, who: 'hero', s: 'My character should not lose any fight. Or any argument.', a: ['Rewrite for the hero', { q: -5, o: 8 }], b: ['Refuse politely', { p: .5, x: { q: 2 }, y: { w: 3, fan: -4 } }] },
  { id: 'injury', ph: 'shoot', n: 'Hero injured in a stunt', who: 'hero', s: 'It only hurts when I dance. Which is every day.', a: ['Wait for recovery', { w: 4, fan: 3 }], b: ['Shoot with a double', { q: -4, o: -3 }] },
  { id: 'rain', ph: 'shoot', n: 'Rain washes away the set', who: 'cam', s: 'Good news: the river scene looks very real now.', a: ['Rebuild it', { c: 6 }], b: ['Rewrite for the rain', { p: .45, x: { q: 4 }, y: { q: -5 } }] },
  { id: 'song', ph: 'shoot', n: 'A song in Iceland?', who: 'mus', s: 'This tune needs snow. Expensive, foreign snow.', a: ['Pack the coats', { c: 7, o: 10, aud: 15 }], b: ['Shoot it in Araku', { o: -2, q: 1 }] },
  { id: 'strike', ph: 'shoot', n: 'Crew wage strike', who: 'stu', s: 'Nobody lifts a light until we talk.', a: ['Pay the raise', { c: 5, q: 1 }], b: ['Hold out', { w: 3, q: -2 }] },
  { id: 'extra', ph: 'shoot', n: 'Director wants 12 more days', who: 'dir', s: 'I have seen the climax in a dream. It is longer.', a: ['Approve the days', { c: 6, w: 2, q: 5 }], b: ['Stick to the plan', { q: -1 }] },
  { id: 'hike', ph: 'pre', n: 'Ticket hike refused', who: 'off', s: 'Your request for higher ticket prices is denied.', a: ['Accept normal prices', { o: -8, f: 4 }], b: ['Appeal to the court', { c: 1, p: .4, x: { o: 10 }, y: { o: -10 } }] },
  { id: 'benefit', ph: 'pre', n: 'Benefit shows approved', who: 'off', s: 'You may screen at 4 in the morning. Please sleep sometime.', a: ['Play them all', { o: 14, leak: 15 }], b: ['Only a few cities', { o: 6 }] },
  { id: 'leak', ph: 'pre', n: 'Climax leaked online', who: 'edi', s: 'Forty seconds of it. The good forty seconds.', a: ['Pay for takedowns', { c: 3, o: -3 }], b: ['Leak a better clip', { p: .5, x: { o: 9 }, y: { o: -12 } }] },
  { id: 'fanwar', ph: 'pre', n: 'Fan war', who: 'hero', s: 'My fans are only trending peacefully. In all capitals.', a: ['Ask everyone to calm down', { fan: 3, o: -2 }], b: ['Let it trend', { o: 10, f: -8 }] },
  { id: 'viral', ph: 'pre', n: 'First single goes viral', who: 'mus', s: 'A traffic constable is dancing to it. The whole signal is.', a: ['Push it everywhere', { c: 3, o: 14, aud: 40 }], b: ['Let it grow alone', { o: 6, aud: 25 }] },
  { id: 'censor', ph: 'pre', n: 'Censor asks for 11 cuts', who: 'off', s: 'Also, the goat must sign a consent form.', a: ['Make the cuts', { q: -3 }], b: ['Go for review', { w: 2, q: 1 }] },
  { id: 'trailer', ph: 'pre', n: 'Trailer lands flat', who: 'edi', s: 'The top comment is a recipe for upma.', a: ['Cut a new trailer', { c: 3, o: 3 }], b: ['Trust the film', { o: -8 }] },
  { id: 'venue', ph: 'pre', n: 'Pre-release event is too big', who: 'stu', s: 'The ground holds ten thousand. Thirty are outside.', a: ['Move to a bigger ground', { c: 4, o: 8, fan: 3 }], b: ['Cancel for safety', { o: -4, tr: 4 }] },
  { id: 'bomb', ph: 'run', n: 'Review bombing', who: 'edi', s: 'Four thousand one-star reviews. Before the first show ended.', a: ['Post real audience videos', { c: 2, f: -3 }], b: ['Ignore it', { p: .45, x: { f: 3 }, y: { f: -14 } }] },
  { id: 'hindi', ph: 'run', n: 'Hindi dub explodes', who: 'mus', s: 'Patna is whistling. We have no idea how.', a: ['Fly the team north', { c: 4, f: 16, hin: 120 }], b: ['Enjoy it from here', { f: 6, hin: 50 }] },
  { id: 'piracy', ph: 'run', n: 'HD print is out', who: 'off', s: 'It is on every bus. The bus drivers rate it highly.', a: ['Hire an anti-piracy team', { c: 2, f: -4 }], b: ['Launch a family offer', { f: -7, fan: 2 }] },
  { id: 'flood', ph: 'run', n: 'Floods close theatres', who: 'cam', s: 'Two hundred screens are under water.', a: ['Donate to relief', { c: 2, f: -6, tr: 8, fan: 5 }], b: ['Extend the run', { f: -4, tr: -2 }] },
  { id: 'tour', ph: 'run', n: 'Success tour, already?', who: 'hero', s: 'Book the bus. We are thanking the audience.', a: ['Start the tour', { c: 2, p: .6, x: { f: 13 }, y: { f: -5 } }], b: ['Wait for the numbers', { f: 1 }] }
];
const R = { f: Math.random };
const rnd = (a = 1, b) => b === undefined ? R.f() * a : a + R.f() * (b - a), pick = a => a[Math.floor(rnd(a.length))], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100, woy = w => (w - 1) % 52 + 1, yr = w => Math.floor((w - 1) / 52) + 1;
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function season(w) {
  w = woy(w); if (w === 2 || w === 3) return ['Sankranti', 1.5]; if (w >= 5 && w <= 10) return ['February lull', .9]; if (w >= 11 && w <= 14) return ['Exam season', .75];
  if (w >= 15 && w <= 23) return ['Summer', 1.25]; if (w >= 24 && w <= 35) return ['Monsoon', .9]; if (w >= 40 && w <= 42) return ['Dasara', 1.4]; if (w >= 51) return ['Christmas', 1.15]; return ['Normal week', 1];
}
const cricket = w => woy(w) >= CONFIG.cricket.from && woy(w) <= CONFIG.cricket.to;
function newGame(o = {}) {
  const d = CONFIG.difficulty[o.diff || 'normal'], years = CONFIG.lengths[o.len || 'full'];
  const S = { v: 1, name: o.name || 'My Banner', diff: o.diff || 'normal', years, end: years * 52, week: 1, cash: d.cash, debt: 0, rescued: 0, prestige: 0, trust: 80, films: [], used: [], seq: {}, stage: 'script', F: null, crew: { camera: 1, music: 1, editor: 1, stunts: 1, vfx: 1 }, story: [], dist: {}, raja: 0, price: CONFIG.raja[o.len || 'full'], stars: {}, rivals: RIVALS.map((r, i) => ({ id: r.id, value: [160, 90, 40][i], next: 0 })), rel: [], evs: [] };
  HEROES.forEach(h => S.stars[h.id] = { m: 1, fans: h.fans });
  for (let y = 0; y <= years; y++) {
    const add = (id, w, s) => { w += y * 52; if (!S.rel.some(r => r.w === w)) S.rel.push({ id, w, s: r1(s) }); };
    [2, 16, 41].forEach(w => add('S', rnd() < .5 ? w : w + 1, rnd(12, 24)));
    [6, 18, 27, 37, 46].forEach(w => add('G', w + Math.floor(rnd(3)), rnd(4, 9)));
    [5, 10, 13, 22, 25, 31, 34, 39, 44, 49].forEach(w => add('I', w + Math.floor(rnd(2)), rnd(1, 4)));
  }
  S.rel.sort((a, b) => a.w - b.w); dealScripts(S); return S;
}
const heroFee = (S, h) => r1(h.fee * clamp(S.stars[h.id].m, .75, 1.7)), heroPull = (S, h) => h.pull * clamp(S.stars[h.id].m, .7, 1.45);
const level = S => { let l = 0; CONFIG.levels.forEach((x, i) => { if (S.prestige >= x[0]) l = i; }); return l; };
const reading = s => clamp(Math.round((s.hv - 33) / 10.5), 1, 5); // the vague hint: a script reader's stars
function dealScripts(S) {
  let pool = SCRIPTS.map((s, i) => i).filter(i => !S.used.includes(i));
  if (pool.length < 5) { S.used.forEach(i => S.seq[i] = (S.seq[i] || 1) + 1); S.used = []; pool = SCRIPTS.map((s, i) => i); }
  const make = (i, sc) => { const x = { i, t: SCRIPTS[i][0] + (S.seq[i] ? ' ' + S.seq[i] : ''), g: SCRIPTS[i][1], p: SCRIPTS[i][2], sc }; x.q = Math.round(clamp(30 + 65 * (rnd() + rnd() * 1.1) / 2.1 + 2, CONFIG.quality.scriptMin, CONFIG.quality.scriptMax)); x.hv = clamp(x.q + rnd(-11, 11), 38, 85); x.fee = r1(.2 + need(x).req * .035 + Math.max(0, x.hv - 55) * .02); return x; };
  const out = [], ok = i => !out.some(o => o.i === i || o.g === SCRIPTS[i][1]); // three different sizes of film, at least one within easy reach
  const easy = sc => SCALES[sc].req * 2 + 1 <= S.cash, sizes = shuffle(Object.keys(SCALES)), first = sizes.filter(easy)[0] || 'art'; [first, ...sizes.filter(x => x !== first)].forEach(sc => { if (out.length < 3 && (easy(sc) || S.cash > SCALES[sc].req)) { const c = shuffle(pool).find(i => ok(i) && SCRIPTS[i][3].includes(sc)); if (c !== undefined) out.push(make(c, sc)); } });
  shuffle(pool).forEach(i => { if (out.length < 3 && ok(i)) out.push(make(i, SCRIPTS[i][3][SCRIPTS[i][3].length - 1])); }); S.offer = shuffle(out);
  if (!S.offer.some(s => canMake(S, s, 'share'))) S.offer[0] = make(shuffle(pool.concat(18, 19, 20)).find(i => SCRIPTS[i][3].includes('art') && !S.offer.slice(1).some(o => o.i === i)) ?? 18, 'art');
  S.F = null; S.stage = 'script';
}
const dealCost = (s, d) => d === 'share' ? r2(s.fee * .3) : d === 'polish' ? r2(s.fee + CONFIG.deals.polishCost) : s.fee;
const estimate = s => { const n = need(s); return n.req * 1.55 + n.vfx + n.music + 1; };
function fundAmt(S, s, k) { const e = estimate(s); return k === 'loan' ? r1(Math.min(e * .6, 8 + S.cash * .9 + S.prestige * .3)) : k === 'co' ? r1(Math.min(e * .4, 12 + S.cash * .5 + S.prestige)) : k === 'adv' ? r1(Math.min(e * .26 * S.trust / 80, 6 + S.cash * .5 + S.prestige * .5)) : 0; }
function setFund(S, k) { const F = S.F; F.fund = { k, amt: fundAmt(S, F.s, k) }; S.cash = r2(S.cash + F.fund.amt); S.stage = 'hero'; }
function undoFund(S) { const F = S.F; S.cash = r2(S.cash - F.fund.amt); F.fund = null; S.stage = 'fund'; }
const loanDue = (S, F, w) => r2(F.fund.amt * (1 + CONFIG.loan.flat + CONFIG.loan.week * (w - S.week)));
const canMake = (S, s, d, extra = 0) => dealCost(s, d) + Math.min(...HEROES.map(h => heroFee(S, h) * .5)) + .15 + DIRECTORS[5].fee + CREWMIN + minBudget({ s }) <= S.cash + extra + .001;
function startFilm(S, k, deal) {
  const s = S.offer[k], D = CONFIG.deals; S.used.push(s.i);
  const F = { s, no: S.films.length + 1, deal, q: 0, o: 0, f: 0, wk: 0, extra: 0, hin: 0, aud: 0, leak: 0, writerCut: 0, heroCut: 0, crew: { ...S.crew }, got: 0, terr: null, ott: null, rights: {}, log: [] };
  if (deal === 'flat') F.scriptCost = s.fee; if (deal === 'share') { F.scriptCost = r2(s.fee * .3); F.writerCut = D.writerShare; }
  if (deal === 'polish') { F.scriptCost = r2(s.fee + D.polishCost); F.wk += D.polishWeeks; F.q += Math.round(rnd() < .75 ? rnd(4, 8) : rnd(-4, 0)); }
  S.F = F; S.stage = 'fund';
}
const heroCost = (S, F) => r2(heroFee(S, hero(F)) * ({ full: 1, share: CONFIG.deals.heroHalf, control: CONFIG.deals.heroControl })[F.hdeal]);
const hero = F => HEROES.find(h => h.id === F.hero), dirr = F => DIRECTORS.find(d => d.id === F.dir);
const crewCost = F => r2(Object.keys(CREW).reduce((a, k) => a + CREW[k].who[F.crew[k]][2], 0)), CREWMIN = .4;
const sliderCost = F => F.b ? F.b.prod + F.b.music + F.b.vfx + F.b.promo : 0;
const committed = (S, F) => r2((F.scriptCost || 0) + (F.hero ? heroCost(S, F) : 0) + (F.dir ? dirr(F).fee + crewCost(F) : 0));
const minBudget = F => { const G = need(F.s); return r1(G.req * .05 + .4); };
const needAfter = (F, st) => (st === 'hero' ? DIRECTORS[5].fee + CREWMIN : 0) + minBudget(F);
const affords = (S, F, st) => committed(S, F) + needAfter(F, st) <= S.cash + .001; // leaves enough for the cheapest version of every later step
function limits(S, F) { const G = need(F.s), p = heroPull(S, hero(F)); return { prod: [Math.max(.1, Math.floor(G.req * .5) / 10), r1(G.req * 1.4)], music: [.1, r1(G.music * 2)], vfx: [0, r1(G.vfx * 2)], promo: [.2, r1(1.5 + p * .7)] }; }
const promoNeed = (S, F) => .6 + heroPull(S, hero(F)) * .4;
function preset(S, F, k) { // spreads what you can afford the way the genre needs it
  const G = need(F.s), L = limits(S, F), want = { prod: G.req, music: G.music, vfx: G.vfx, promo: promoNeed(S, F) }, m = { lean: .5, balanced: .9, grand: 1.25 }[k], free = S.cash - committed(S, F); F.b = {};
  const min = L.prod[0] + L.music[0] + L.promo[0]; let sum = 0; for (const x in want) { F.b[x] = clamp(want[x] * m, L[x][0], L[x][1]); sum += F.b[x]; }
  if (sum > free) { const z = clamp((free - min) / (sum - min), 0, 1); for (const x in want) F.b[x] = L[x][0] + (F.b[x] - L[x][0]) * z; }
  for (const x in F.b) F.b[x] = Math.floor(F.b[x] * 10 + 1e-6) / 10;
}
const prodScore = F => Math.min(100, 100 * F.b.prod / need(F.s).req);
function filmWeeks(S, F) { const t = committed(S, F) + sliderCost(F), W = CONFIG.weeks; return Math.round(W.min + (W.max - W.min) * Math.sqrt(clamp(t / W.budgetForMax, 0, 1))); }
const who = F => Object.keys(CREW).map(k => CREW[k].who[F.crew[k]]), teamWeeks = F => dirr(F).w + who(F).reduce((a, x) => a + x[4], 0), teamAudio = F => who(F).reduce((a, x) => a + x[5], 0);
const daysGap = (F, h = hero(F)) => Math.max(0, 1 - h.days / need(F.s).days);
function lockBudget(S) { const F = S.F; F.cost = r2(committed(S, F) + sliderCost(F)); S.cash = r2(S.cash - F.cost); S.crew = { ...F.crew }; F.base = filmWeeks(S, F) + teamWeeks(F); F.aud += teamAudio(F); F.budget = F.cost; S.stage = 'plan'; }
const PACE = { rush: { n: 'Day and night', t: 'Finish 4 weeks early. Tired crew.', w: -4, q: -4, risk: .3 }, normal: { n: 'Normal pace', t: 'As planned.', w: 0, q: 0, risk: 0 }, slow: { n: 'No hurry', t: '4 more weeks and 5% more money, for better takes.', w: 4, q: 4, c: 5, risk: -.15 } };
const PLACE = { set: { n: 'Studio set', t: 'Safe and dry. Looks like a set.', q: -1, risk: -.15 }, city: { n: 'Real streets', t: 'Feels alive. Crowds, rain and dogs included.', q: 2, risk: .25 }, abroad: { n: 'Songs abroad', t: '6% more money for a bigger opening.', c: 6, o: 8, risk: .05 } };
const pct = (F, x) => Math.max(.1, r1(F.budget * x / 100));
function pay(S, F, x) { const c = pct(F, x); S.cash = r2(S.cash - c); F.cost = r2(F.cost + c); }
function setPlan(S, a, b) { const F = S.F, A = PACE[a], B = PLACE[b]; F.pace = a; F.place = b; F.q += A.q + (B.q || 0); F.o += B.o || 0; F.wk += A.w; if (A.c) pay(S, F, A.c); if (B.c) pay(S, F, B.c); F.shoots = 1 + (rnd() < .3 + A.risk + B.risk ? 1 : 0); nextEvent(S, 'shoot'); }
function nextEvent(S, ph) {
  const F = S.F; F.seen = F.seen || []; if (ph === 'run') { const o = F.terr.map((t, i) => [t, i]).filter(([t]) => !t.off && t.pick !== 'own').sort((a, b) => b[0].exp - a[0].exp)[0]; if (o) F.cx = { t: o[1], d: o[0].pre ? 0 : o[0].pick === 'mg' ? o[0].b : o[0].a }; } let l = EVENTS.filter(e => e.ph === ph && !F.seen.includes(e.id) && (!e.if || e.if(F))); const fresh = l.filter(e => !S.evs.includes(e.id)); if (fresh.length) l = fresh;
  const bag = []; l.forEach(e => { const n = e.ego ? Math.ceil(hero(F).ego / 25) : 2 * (e.hot || 1); for (let i = 0; i < n; i++) bag.push(e); }); const e = pick(bag); F.seen.push(e.id); S.evs = [e.id, ...S.evs].slice(0, 9); S.ev = e.id; S.stage = 'event';
}
const evCost = (F, e, k) => e[k][1].c ? pct(F, e[k][1].c) : 0;
function applyEff(S, F, x) { ['q', 'o', 'f', 'hin', 'aud', 'leak'].forEach(k => { if (x[k]) F[k] += x[k]; }); if (x.w) { F.wk += x.w; if (F.week) { F.week += x.w; } } if (x.fan) { const z = S.stars[F.hero]; z.fans = clamp(z.fans + x.fan, 5, 100); } if (x.di && F.cx) S.dist[F.cx.d] = (S.dist[F.cx.d] || 0) + x.di; if (x.tr) S.trust = clamp(S.trust + x.tr, 30, 100); }
function chooseEvent(S, k) {
  const F = S.F, e = EVENTS.find(x => x.id === S.ev), x = e[k][1]; if (x.c) pay(S, F, x.c); applyEff(S, F, x); let res = x;
  if (x.p) { const w = rnd() < x.p; res = w ? x.x : x.y; applyEff(S, F, res); F.last = { win: w, x: res }; } else F.last = { x: res };
  
}
function afterEvent(S) {
  const F = S.F, e = EVENTS.find(x => x.id === S.ev);
  if (e.ph === 'shoot') { if (--F.shoots > 0) return nextEvent(S, 'shoot'); S.stage = 'post'; }
  else if (e.ph === 'pre') S.stage = 'lang'; else finalRun(S);
}
function quality(F) {
  const G = need(F.s), Q = CONFIG.quality, d = dirr(F), st = k => CREW[k].who[F.crew[k]][1] - 3;
  let q = Q.script * F.s.q + Q.director * d.skill + Q.production * prodScore(F) + F.q + (d.g.includes(F.s.g) ? 2.5 : -2) + (d.best.includes(F.s.sc) ? 1.5 : -3) + st('vfx') * 1.5 * Math.min(1, G.vfx / 9) - daysGap(F) * CONFIG.daysPenalty + (hero(F).g.includes(F.s.g) ? 1 : -1.5) + st('camera') * 1.2 + st('editor') * (F.s.q < 60 ? 1.8 : .7);
  const gap = clamp(1 - F.b.vfx / G.vfx, 0, 1); q -= gap * Q.vfxPenalty * Math.min(1, G.vfx / 6); if (F.hdeal === 'control') q += CONFIG.deals.heroControlQuality; return clamp(q, 12, 98);
}
function testScreen(S) { const F = S.F, q = quality(F), e = rnd(-2.5, 2.5); pay(S, F, 1.5); F.wk += 1; F.known = [Math.round(q + e - 4), Math.round(q + e + 4)]; }
const POST = { lock: { n: 'Lock the film', t: 'Free. What we have is what they see.' }, trim: { n: 'Cut 20 minutes', t: 'Drops two songs. Tighter film, cheaper audio rights.', }, reshoot: { n: 'Reshoot the climax', t: 'Costs 7% and 4 weeks. Great for a weak film, risky for a good one.', c: 7 } };
function doPost(S, k) {
  const F = S.F, q = quality(F); let r = 0; if (k === 'trim') { r = Math.round(rnd(1, 4)); F.aud -= 35; F.o -= 2; } if (k === 'reshoot') { pay(S, F, 7); F.wk += 4; r = Math.round(q < 62 ? rnd(5, 9) : rnd(-4, 4)); }
  F.q += r; F.postd = k; F.postr = r; if (F.known) F.known = F.known.map(x => x + r); nextEvent(S, 'pre');
}
const langCost = (F, k) => LANGS[k].cost ? r1(F.budget * LANGS[k].cost + LANGS[k].fix) : 0;
function setLang(S, k) { const F = S.F, c = langCost(F, k); F.lang = k; S.cash = r2(S.cash - c); F.cost = r2(F.cost + c); dates(S); }
const readyWeek = S => S.week + clamp(S.F.base + S.F.wk, CONFIG.weeks.min, CONFIG.weeks.max + 6);
function dates(S) { S.F.ready = Math.min(readyWeek(S), S.end); S.F.week = null; S.stage = 'date'; }
const rivalsAt = (S, w) => S.rel.filter(r => r.w === w), isFree = (S, w) => w <= S.end && !rivalsAt(S, w).length;
function firstFree(S, w) { while (w <= S.end && !isFree(S, w)) w++; return w <= S.end ? w : null; }
function lockDate(S, w) {
  const F = S.F; F.week = w; F.clash = []; RIVALS.forEach(r => { if (rnd() < CONFIG.rivalMoveChance) { const c = S.rel.filter(x => x.id === r.id && x.w >= S.week && Math.abs(x.w - w) <= 26).sort((a, b) => Math.abs(a.w - w) - Math.abs(b.w - w))[0]; if (c) { c.w = w; F.clash.push(r.id); } } });
  if (F.clash.length) S.stage = 'clash'; else openSales(S);
}
function resolveClash(S, hold) { const F = S.F; if (!hold) { const n = firstFree(S, F.week + 1); if (n) { pay(S, F, CONFIG.postponeCostPct * 100); F.week = n; F.moved = 1; } } openSales(S); }
function mult(q) { const c = CONFIG.run; return c.multBase + c.multSpan * Math.pow(clamp((q - 35) / 60, 0, 1.05), c.multPower); }
function factors(S, F, q) {
  const C = CONFIG.crowd, h = hero(F), d = dirr(F), G = need(F.s), st = k => CREW[k].who[F.crew[k]][1] - 3, p = heroPull(S, h), fit = h.g.includes(F.s.g) ? C.genreMatch : C.genreMiss, fan = C.fansLow + C.fansSpan * S.stars[h.id].fans / 100;
  const base = C.rate * (C.pullScale * Math.pow(p, C.pullPower) * fan * fit + d.pull * .7 * (d.g.includes(F.s.g) ? 1.1 : .9) + G.base + C.base), ps = clamp(F.b.promo / promoNeed(S, F), 0, 1.35), ms = clamp(F.b.music / G.music, 0, 1.4), sco = SCALES[F.s.sc].open * (S.raja ? 1.05 : 1), hype = C.hypeBase + C.hypePromo * ps + C.hypeMusic * ms;
  const action = ['mass', 'faction', 'myth', 'thriller'].includes(F.s.g), crew = 1 + st('music') * .035 + st('camera') * .015 + (action ? st('stunts') * .025 : 0), w = F.week, dem = season(w)[1], cr = cricket(w) ? CONFIG.cricket.factor : 1;
  const comp = (wk, k) => { const s = rivalsAt(S, wk).reduce((a, r) => a + r.s, 0) * .55; return s ? 1 - k * s / (s + base) : 1; }, clash = comp(w, CONFIG.clash.same) * comp(w - 1, CONFIG.clash.near) * comp(w + 1, CONFIG.clash.near), scr = SCREENS[F.screens || 'regular'];
  const del = F.late ? .85 : 1, so = scr.o, sf = scr.f(q);
  return { sco, base, fit, hype, crew, dem, cr, clash, so, sf, del, ev: 1 + F.o / 100, evf: 1 + F.f / 100, ps };
}
const SCREENS = { limited: { n: 'Limited, 250 screens', t: 'Small opening. Good films grow from here.', cost: .02, o: .84, f: q => q >= 68 ? 1.22 : 1.04 }, regular: { n: 'Regular, 700 screens', t: 'The sensible number.', cost: .04, o: 1, f: () => 1 }, wide: { n: 'Everywhere, 1,500 screens', t: 'Huge first day. If talk is bad, it empties by Monday.', cost: .08, o: 1.16, f: q => q < 58 ? .82 : .97 } };
const DELIVERY = { safe: { n: 'ReelBeam Digital', t: 'Locked files, on time, to every projector.', cost: .025, late: .02, leak: 0 }, cheap: { n: 'PenDrive Express', t: 'A third of the price. 1 in 4 chance the keys arrive late: opening drops 15%.', cost: .008, late: .25, leak: 10 }, sponsor: { n: 'AdScreen Network', t: 'Free, but 20 minutes of ads before your film: final run drops 6%.', cost: 0, late: .05, leak: 0, f: -6 } };
function calc(S, F, q, noise = 1) { const x = factors(S, F, q), home = x.base * x.sco * x.hype * x.crew * x.dem * x.cr * x.clash * x.so * x.del * x.ev * CONFIG.difficulty[S.diff].crowd * noise, G = need(F.s), wom = Math.max(0, q - CONFIG.run.wordOfMouthFrom) * CONFIG.run.wordOfMouthRate * (.6 + G.base * .4) * x.dem * x.clash * (.7 + .3 * x.ps), homeFin = Math.max(home * 1.6, (home * mult(q) + wom) * x.sf * x.evf * (F.early ? CONFIG.ott.earlyWindow : 1)), reg = regions(F, homeFin, q), fin = reg.reduce((a, b) => a + b, 0), open = home * (.35 + .65 * fin / homeFin), wk = open * (CONFIG.run.weekendBase + q / 100); return { open, weekend: Math.min(wk, fin * .92), final: fin, wom, x, reg, home }; }
function regions(F, total, q) { // splits the Telugu-market run by star reach and genre, then adds the dubbed markets on top
  const g = GENRES[F.s.g], h = hero(F), av = (h.reach[0] + h.reach[1] + h.reach[2]) / 3, G5 = [g.terr[0], g.terr[1], g.terr[2], g.terr[3], 0, 0, g.terr[4]], w = TERR.map((t, i) => t.w * G5[i] * Math.pow(clamp(h.reach[i] / av, .2, 3), .75)), s = w.reduce((a, b) => a + b, 0), out = w.map(x => total * x / s), L = CONFIG.lang, k = SCALES[F.s.sc].out * clamp((q - 32) / 38, .1, 1.35) * g.north;
  if (F.lang === 'south' || F.lang === 'pan') { out[3] *= 1 + L.karnataka * clamp((q - 32) / 38, .1, 1.2); out[4] = total * L.south * (h.reach[4] / 18 * .8 + .2) * k; } if (F.lang === 'pan') out[5] = total * L.north * (h.reach[5] / 20 * .85 + .15) * k; return out;
}
const guess = F => F.known ? (F.known[0] + F.known[1]) / 2 : .6 * F.s.hv + .25 * dirr(F).skill + .15 * prodScore(F) + F.q * .5, trade = F => 55 + (guess(F) - 58) * .25;
function openSales(S) {
  const F = S.F, o = CONFIG.difficulty[S.diff].offers * (.7 + S.trust / 250) * (1 + level(S) * .025), t = calc(S, F, trade(F)).reg, e = calc(S, F, guess(F)).reg;
  F.trade = t; F.terr = TERR.map((x, i) => {
    if (!t[i]) return { off: 1, exp: 0, cash: 0, mg: 0, a: 0, b: 0, pick: 'cash' }; if (F.fund.k === 'adv' && i < 2) return { pre: 1, exp: r1(e[i]), cash: r2(F.fund.amt * (i ? .32 : .68)), mg: 0, a: 0, b: 0, pick: 'cash' };
    const [a, b] = shuffle(DISTS.map((d, k) => k).filter(k => DISTS[k].home.includes(i))), like = k => DISTS[k].pay * (1 + .04 * clamp(S.dist[k] || 0, -4, 5)), base = t[i] * rnd(.72, 1.02) * o; return { exp: r1(e[i]), cash: r1(Math.max(.1, base * like(a))), mg: r1(Math.max(.1, base * like(b) * rnd(.98, 1.14))), a, b, pick: 'cash' };
  }); S.stage = 'terr';
}
const terrNow = t => t.pick === 'cash' ? r2(t.cash * (t.pre ? 1 : DISTS[t.a].up)) : t.pick === 'mg' ? r2(t.mg * CONFIG.sale.mgNow) : 0;
function income(S, F, x) { S.cash = r2(S.cash + x); F.got = r2(F.got + x); }
const ottFair = final => CONFIG.ott.base + CONFIG.ott.share * final;
function sellTerr(S) {
  const F = S.F; F.terr.forEach(t => { if (t.pre) F.got = r2(F.got + t.cash); else income(S, F, terrNow(t)); }); const fair = ottFair(calc(S, F, trade(F)).final) * CONFIG.difficulty[S.diff].offers * (1 + level(S) * .025), low = rnd() < .45 ? Math.floor(rnd(3)) : -1;
  F.ottExp = r1(ottFair(calc(S, F, guess(F)).final)); F.offers = PLATFORMS.map((p, i) => { const m = i === low ? rnd(.18, .35) : rnd(.6, 1.05), v = fair * m * (p.id === 'early' ? 1.25 : 1); return p.id === 'bonus' ? { id: p.id, now: r1(Math.max(.1, v * .45)), bonus: r1(v * CONFIG.ott.hitBonus * .8) } : { id: p.id, now: r1(Math.max(.1, v)), bonus: 0 }; }); S.stage = 'ott';
}
function haggle(S, i) { const o = S.F.offers[i]; o.tried = 1; if (rnd() < CONFIG.ott.haggleWin) { const m = rnd(1.2, 1.5); o.now = r1(Math.max(o.now + .1, o.now * m)); o.bonus = r1(o.bonus * m); o.res = 'up'; } else { o.gone = 1; o.res = 'gone'; } }
function sellOtt(S, i) { const F = S.F; if (i !== null) { const o = F.offers[i]; F.ott = { ...o }; income(S, F, o.now); if (o.id === 'early') F.early = 1; } else F.ott = { hold: 1 }; openRights(S); }
const RIGHTS = [['sat', 'Satellite TV', 'Holding pays more only if families love it'], ['audio', 'Audio', 'Music stars and viral songs raise it'], ['hindi', 'Hindi dub', 'Action and myths travel north'], ['remake', 'Remake', 'Nobody remakes a flop']];
function rightVal(F, k, final, q) { const c = CONFIG.rights, G = GENRES[F.s.g]; return ({ sat: .3 + final * c.sat * (F.s.g === 'family' ? 1.4 : 1), audio: (.2 + final * c.audio + (CREW.music.who[F.crew.music][1] - 1) * .15) * (1 + F.aud / 100), hindi: (.1 + final * c.hindi * G.north) * (1 + F.hin / 100), remake: final * c.remake * clamp((q - 45) / 25, .2, 2) })[k]; }
function openRights(S) { const F = S.F, est = calc(S, F, trade(F)).final; F.rs = RIGHTS.filter(([k]) => k !== 'hindi' || F.lang !== 'pan').map(([k]) => ({ k, v: r1(Math.max(.1, rightVal(F, k, est, trade(F)) * rnd(.6, 1) * CONFIG.difficulty[S.diff].offers)), sell: 1 })); S.stage = 'rights'; }
function sellRights(S) { const F = S.F; F.rs.forEach(r => { if (r.sell) income(S, F, r.v); }); S.stage = 'screens'; }
const releaseCost = (F, s, d) => r2(F.budget * (SCREENS[s].cost + DELIVERY[d].cost) + .1);
function openFilm(S, s, d) {
  const F = S.F; F.screens = s; F.delivery = d; F.over = r2(F.budget * dirr(F).over); F.relCost = r2(releaseCost(F, s, d) + F.over); F.cost = r2(F.cost + F.relCost); F.late = rnd() < DELIVERY[d].late ? 1 : 0; F.f += DELIVERY[d].f || 0; F.leak += DELIVERY[d].leak; if (F.leak && rnd() < F.leak / 100) { F.f -= 8; F.pir = 1; }
  F.noise = 1 + rnd(-CONFIG.crowd.noise, CONFIG.crowd.noise); F.qf = quality(F); const r = calc(S, F, F.qf, F.noise); F.res = { open: r1(r.open), weekend: r1(r.weekend) }; F.reviews = reviews(S, F); F.nth = rnd() < .75 ? 1 : 0; S.stage = 'opening';
}
function afterOpening(S) { if (S.F.nth) nextEvent(S, 'run'); else finalRun(S); }
function finalRun(S) {
  const F = S.F, q = F.qf, r = calc(S, F, q, F.noise), C = CONFIG.sale; F.res.final = Math.max(F.res.weekend, r1(r.final)); const act = r.reg.map(x => x * F.res.final / r.final); let later = 0, tr = 0;
  F.terr.forEach((t, i) => { t.act = r1(act[i]); t.get = t.pick === 'cash' ? (t.act >= t.cash && !t.pre && !t.off ? r2(t.cash * (1 - DISTS[t.a].up)) : 0) : t.pick === 'mg' ? Math.max(0, r2((act[i] - t.mg * C.mgNow) * C.mgShare)) : r2(act[i] * (1 - C.ownFee)); later += t.get; const paid = terrNow(t); if (!t.off && t.pick !== 'own') { const k = t.pick === 'mg' ? t.b : t.a, cost = t.pick === 'cash' ? terrNow(t) + t.get : paid; S.dist[k] = (S.dist[k] || 0) + (act[i] > cost * 1.05 ? 1 : act[i] < cost * .85 ? -1 : 0); } if (!t.off && t.pick !== 'own') tr += act[i] >= paid * 1.05 ? 1.2 : act[i] < paid * .8 ? -1.6 : 0; });
  F.rs.forEach(x => { if (!x.sell) { x.act = r1(Math.max(0, rightVal(F, x.k, F.res.final, q) * rnd(.85, 1.15) * (x.k === 'remake' && q < 60 ? .1 : 1))); later += x.act; } });
  const ratio = (F.res.final * .92 + ottFair(F.res.final)) / F.cost; F.ratio = ratio; const v = CONFIG.verdicts.find(x => ratio < x[0]); let vv = v; if (v[1] === 'Industry Hit' && F.res.final < 70) vv = CONFIG.verdicts[5]; F.verdict = vv[1]; F.starsN = vv[2];
  if (F.ott.bonus && ratio >= 1.1) { F.ott.paid = F.ott.bonus; later += F.ott.bonus; } S.trust = clamp(S.trust + tr, 30, 100); S.prestige = Math.max(0, S.prestige + vv[3] + (F.res.final > 100 ? 3 : 0));
  if (['art', 'small'].includes(F.s.sc) && q >= CONFIG.award.from && rnd() < (q - 60) / 30) { F.award = CONFIG.award.cash; later += F.award; S.prestige += CONFIG.award.fame; }
  const z = S.stars[F.hero]; z.m = clamp(z.m * (ratio >= 1.5 ? 1.08 : ratio >= 1.1 ? 1.03 : ratio < .8 ? .93 : 1), .7, 1.8); z.fans = clamp(z.fans + (ratio >= 1.1 ? 3 : ratio < .8 ? -4 : 0), 5, 100);
  F.later = r2(later); F.why = reasons(S, F, r); if (F.ott.hold) { const m = ratio >= 1.5 ? 1.45 : ratio >= 1.1 ? 1.15 : ratio >= .8 ? .75 : .35, fair = ottFair(F.res.final) * m; F.offers = PLATFORMS.map((p, i) => ({ id: p.id, now: r1(Math.max(.1, fair * rnd(.55, 1.1))), bonus: 0 })); S.stage = 'ottlate'; } else settle(S);
}
function lateOtt(S, i) { S.F.ott = { hold: 1, id: S.F.offers[i].id, now: S.F.offers[i].now }; S.F.later = r2(S.F.later + S.F.offers[i].now); settle(S); }
function settle(S) {
  const F = S.F; F.later = r2(F.later - F.relCost); const fu = F.fund; F.interest = fu.k === 'loan' ? r2(loanDue(S, F, F.week) - fu.amt) : 0; let gross = F.got + F.later + F.relCost - F.cost - F.interest; F.shares = gross > 0 ? r2(gross * (F.writerCut + F.heroCut)) : 0; F.partner = fu.k === 'co' ? r2(Math.max(-fu.amt, (gross - F.shares) * CONFIG.coShare)) : 0; F.profit = r2(gross - F.shares - F.partner); S.cash = r2(S.cash + F.later - F.shares - F.interest - F.partner - (fu.k === 'loan' || fu.k === 'co' ? fu.amt : 0));
  if (S.debt > 0 && F.profit > 0) { const c = Math.min(S.debt, r2(F.profit * CONFIG.rescue.cut)); S.debt = r2(S.debt - c); S.cash = r2(S.cash - c); F.debtPaid = c; }
  const from = S.week; S.rel.forEach(r => { if (r.w >= from && r.w <= F.week && !r.done) rivalPlay(S, r); });
  S.films.push({ t: F.s.t, g: F.s.g, sc: F.s.sc, aw: F.award ? 1 : 0, d: F.dir, v: F.verdict, p: F.profit, f: F.res.final, h: F.hero, w: F.week, c: F.cost, st: F.starsN }); S.stage = 'verdict';
}
function rivalPlay(S, r) { r.done = 1; const R0 = S.rivals.find(x => x.id === r.id); const g = r.id === 'S' ? r.s * rnd(-.55, 1.1) : r.id === 'G' ? r.s * rnd(-.1, .6) : rnd() < .1 ? rnd(8, 20) : rnd(-1, 1.5); R0.value = r1(Math.max(5, R0.value + g)); }
const value = S => r1(S.cash - S.debt + S.prestige + (S.raja ? S.price * 1.25 : 0)), canBuy = S => !S.raja && S.cash >= S.price;
function buyRaja(S) { S.cash = r2(S.cash - S.price); S.raja = yr(S.week); S.prestige += 15; }
function league(S) { return [{ n: S.name, v: value(S), me: 1 }, ...S.rivals.map(r => ({ n: RIVALS.find(x => x.id === r.id).n, v: r.value }))].sort((a, b) => b.v - a.v); }
const cheapest = S => { return r1(Math.min(...HEROES.map(h => heroFee(S, h))) * .5 + .15 + .3 + CREWMIN + .75 + .25); };
function nextFilm(S) {
  S.week = S.F.week + 1; if (S.week + CONFIG.weeks.min > S.end) { S.rel.forEach(r => { if (r.w <= S.end && !r.done) rivalPlay(S, r); }); S.stage = 'end'; S.why = 'time'; S.F = null; return; }
  if (S.cash < cheapest(S)) { S.F = null; if (S.rescued) { S.stage = 'end'; S.why = 'broke'; } else S.stage = 'rescue'; return; } dealScripts(S);
}
function rescue(S, yes) { if (yes) { S.rescued = 1; S.cash = r2(S.cash + CONFIG.rescue.cash); S.debt = r2(S.debt + CONFIG.rescue.debt); if (S.cash < cheapest(S)) { S.stage = 'end'; S.why = 'broke'; return; } dealScripts(S); } else { S.stage = 'end'; S.why = 'broke'; } }
const PAPERS = [['Film Nagar Express', -.2], ['Masala Meter', .1], ['First Day First Show', .3], ['The Second Half', -.4], ['Balcony Class', .2]];
function reviews(S, F) { // Friday reviews talk about what is really good and bad in this film
  const N = need(F.s), h = hero(F).n.split(' ')[0], d = dirr(F).n.split(' ')[0], mu = CREW.music.who[F.crew.music], ps = prodScore(F), v = clamp(F.b.vfx / N.vfx, 0, 1.3), P = [
    [F.s.q, 'The story holds you from the first scene', 'The writing falls apart after the interval'], [dirr(F).skill + (dirr(F).best.includes(F.s.sc) ? 6 : -14), `${d} is in full control`, `${d} loses grip of a film this size`], [ps * .9, 'Every rupee is on the screen', 'The sets look borrowed'],
    [35 + mu[1] * 9 + 8 * Math.min(1, F.b.music / N.music), `${mu[0]} gives the film its heartbeat`, `The songs by ${mu[0]} stop the film dead`], [hero(F).g.includes(F.s.g) ? 82 : 42, `${h} has not been this good in years`, `${h} looks lost in this genre`]]; if (N.vfx > 2) P.push([20 + v * 40 + CREW.vfx.who[F.crew.vfx][1] * 6, 'The visual effects are world class', 'The visual effects look unfinished']); if (F.postd === 'trim') P.push([75, 'Tight, with not a minute wasted', '']); if (daysGap(F) > .15) P.push([38, '', `You can see where ${h} was replaced by a double`]);
  const good = shuffle(P.filter(x => x[0] >= 66)), bad = shuffle(P.filter(x => x[0] < 58 && x[2])), end = r => r >= 4 ? 'Go with the whole family.' : r >= 3 ? 'Worth one ticket.' : r >= 2 ? 'Wait for streaming.' : 'Save the ticket money.';
  return shuffle(PAPERS).slice(0, 4).map(([n, b], i) => { const r = Math.round(clamp((F.qf - 8) / 18 + b + rnd(-.4, .4), .5, 5) * 2) / 2, g = good[i % (good.length || 1)], w = bad[i % (bad.length || 1)], a = []; if (r >= 3) { a.push(g ? g[1] : 'It does its job without surprises'); if (w && r < 4 && i % 2) a.push(w[2]); } else { a.push(w ? w[2] : 'Nothing is terrible, nothing stays with you'); if (g && i % 2) a.push(g[1]); } return { n, r, t: a.join('. ') + '. ' + end(r) }; });
}
function reasons(S, F, r) {
  const x = r.x, q = F.qf, a = [], P = v => (v > 1 ? '+' : '\u2212') + Math.round(Math.abs(v - 1) * 100) + '%', add = (v, up, dn) => { if (Math.abs(v - 1) > .03) a.push({ up: v > 1, t: v > 1 ? up : dn, d: P(v), z: Math.abs(Math.log(v)) }); }; const h = hero(F).n.split(' ')[0], s = season(F.week)[0];
  add((mult(q) + r.wom / r.home) / mult(60), q >= 78 ? 'People went back twice' : 'Good word of mouth', q < 45 ? 'Bad talk by the interval' : 'The film did not hold them'); add(x.fit, h + ' was made for this genre', h + ' in the wrong genre'); add(x.dem, s + ' crowds', s === 'Exam season' ? 'Everyone was at exams' : s + ' slowed bookings');
  add(x.clash, '', 'Rival films split the audience'); add(x.hype / .98, 'Promotions landed', 'Not enough people knew about it'); add(x.cr, '', 'Cricket kept people home'); add(x.so * x.sf, 'The right number of screens', 'Wrong number of screens'); add(x.ev * x.evf, 'Your big calls paid off', 'Trouble around the release'); add(x.del, '', 'Projector keys arrived late'); add(x.crew, 'Star technicians', 'Raw technicians'); if (F.lang !== 'te') { const ex = r.reg[4] + r.reg[5]; if (ex > r.final * .08) a.push({ up: true, t: 'Dubbed versions found an audience', d: '+' + Math.round(ex / (r.final - ex) * 100) + '%', z: ex / r.final }); else a.push({ up: false, t: 'Dubbed versions hardly sold', d: '+' + Math.round(ex / (r.final - ex) * 100) + '%', z: .2 }); }
  if (F.early) add(CONFIG.ott.earlyWindow, '', 'Early streaming cut the run short');
  return a.sort((m, n) => n.z - m.z).slice(0, 4);
}
if (typeof module !== 'undefined') module.exports = { FUNDS, fundAmt, setFund, need, LANGS, langCost, setLang, SCALES, canBuy, buyRaja, daysGap, affords, canMake, CONFIG, GENRES, SCRIPTS, HEROES, DIRECTORS, CREW, EVENTS, PACE, PLACE, SCREENS, DELIVERY, newGame, startFilm, heroFee, heroCost, committed, needAfter, preset, lockBudget, setPlan, chooseEvent, afterEvent, testScreen, doPost, lockDate, resolveClash, isFree, season, sellTerr, sellOtt, haggle, sellRights, openFilm, afterOpening, lateOtt, nextFilm, rescue, league, value, evCost, guess, level, R, firstFree, quality, sliderCost, calc };
