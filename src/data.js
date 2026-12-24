// Everything you can fly, fit, buy or pick up, how hard the enemy fights, and the save game.
export const NAME = 'Red Nova';

// ---------------------------------------------------------------- ships
// Every ship is worth flying: each is best at something and pays for it somewhere else. Price buys variety, not power.
// hull does not come back in a fight, shield does. msl = seekers carried, sp = special weapons carried, gun = laser damage, rails = seekers ready at once.
// These multiply the usual figure of 1: push = how hard it speeds up, drift = how sharply it swings its tail round, cool = how fast the lasers cool, lock = how fast it locks, wide = how far off the nose, range = from how far,
// extra = more targets for special weapons, air and ships = missile damage to fighters and to big ships, size = how easy it is to hit, stealth = how often enemies fire missiles at it, regen = how fast the shield fills.
const STOCK = { push: 1, drift: 1, cool: 1, lock: 1, wide: 1, range: 1, extra: 0, air: 1, ships: 1, size: 1, stealth: 1, regen: 1, rails: 2 };
export const SHIPS = {
  lodestar: { name: 'Lodestar', nick: 'Swing-sail fighter', cost: 0, skill: 'overcharge', about: 'Two long sails that swing forward for the fight. Good at everything, and it never lets you down.', pros: ['Lasers cool quickly', 'Locks on fast', 'Good at every range'], cons: ['Wide wings are easy to hit', 'Slow to swing round in a drift'], speed: 1.03, turn: 1.08, hull: 104, shield: 72, msl: 44, sp: 8, gun: 1.08, cool: 1.3, lock: 1.25, size: 1.15, drift: .8, coat: ['#ecdcb8', '#2c5f6b', '#f2992e', 'Half and half', 'satin'] },
  // the three newest are yours from the start
  firebrand: { name: 'Firebrand', nick: 'Fan fighter', cost: 0, skill: 'wildfire', about: 'Two engines that are far too big, and wings that spread like a hand of cards. It likes to be in the middle of things.', pros: ['Strong lasers', 'Speeds up hard', 'Solid hull'], cons: ['Few seekers', 'Hot engines draw missiles'], speed: 1.08, turn: 1.12, hull: 122, shield: 60, msl: 34, sp: 8, gun: 1.24, push: 1.35, stealth: 1.3, size: 1.15, coat: ['#c9922f', '#3b414b', '#2fb3a4', 'Plain', 'worn'] },
  longjaw: { name: 'Longjaw', nick: 'Jaw gunship', cost: 0, skill: 'shells', about: 'Two armoured arms that part like a bite, and a very long gun run out beside each of them.', pros: ['Very heavy lasers', 'Hits big ships harder', 'Thick hull and shield'], cons: ['Slow and wide in a turn', 'Few seekers'], speed: .92, turn: .95, hull: 146, shield: 88, msl: 32, sp: 13, gun: 1.42, cool: .85, push: .85, ships: 1.25, size: 1.25, coat: ['#7d8b86', '#33383d', '#e6b030', 'Plain', 'worn'] },
  martlet: { name: 'Martlet', nick: 'Swallow racer', cost: 0, skill: 'swallow', about: 'Wings that beat down into a turn and a forked tail that steers. Nobody has flown one home without a grin.', pros: ['Very quick in a turn', 'Fast', 'Small and hard to hit'], cons: ['Thin hull', 'Few special weapons'], speed: 1.16, turn: 1.24, hull: 86, shield: 66, msl: 42, sp: 5, gun: 1.02, push: 1.2, drift: 1.25, size: .8, coat: ['#2d4c7d', '#e3d8bf', '#e0702c', 'Plain', 'worn'] },
  quill: { name: 'Quill', nick: 'Feather racer', cost: 1400, skill: 'burst', about: 'Two engines and a seat. Nothing in the fleet catches it.', pros: ['The fastest ship', 'Picks up speed at once', 'Small and hard to hit'], cons: ['Thin hull', 'Few special weapons'], speed: 1.22, turn: 1.2, hull: 76, shield: 60, msl: 38, sp: 5, gun: 1, push: 1.5, size: .7, coat: ['#e9e3d0', '#2c7a62', '#f0c23c', 'Chevron', 'satin'] },
  anvil: { name: 'Anvil', nick: 'Beetle bomber', cost: 2200, skill: 'gunner', about: 'Old, slow and stubborn. It carries more than anything else that small has a right to.', pros: ['The strongest hull', 'Hits big ships much harder', 'Carries the most special weapons'], cons: ['The slowest ship', 'Turns wide'], speed: .86, turn: .92, hull: 160, shield: 92, msl: 40, sp: 16, gun: 1.02, push: .8, ships: 1.4, size: 1.1, coat: ['#c0a673', '#574636', '#e2622c', 'Half and half', 'satin'] },
  halberd: { name: 'Halberd', nick: 'Long-gun ship', cost: 3000, skill: 'focus', about: 'Somebody built a very long gun and then remembered the pilot. You sit out on the left, well clear of the noise.', pros: ['The heaviest lasers', 'Hits big ships harder'], cons: ['Lasers heat up quickly', 'Big and easy to hit'], speed: .94, turn: .97, hull: 132, shield: 84, msl: 38, sp: 12, gun: 1.5, cool: .75, ships: 1.2, size: 1.25, coat: ['#94aaba', '#34424f', '#46c4f4', 'Fade', 'satin'] },
  heron: { name: 'Heron', nick: 'Three-seat patrol fighter', cost: 3800, skill: 'repair', about: 'Pilot, gunner and a repair drone that never stops complaining.', pros: ['Repairs itself in flight', 'Carries the most seekers', 'Special weapons take one more target'], cons: ['Slow to speed up', 'Enemies spot it early'], speed: .98, turn: .99, hull: 138, shield: 78, msl: 58, sp: 10, gun: 1.12, push: .8, extra: 1, stealth: 1.25, size: 1.2, coat: ['#e2d8c0', '#7a5d86', '#ef8a5a', 'Stripe', 'satin'] },
  stormcrow: { name: 'Stormcrow', nick: 'Long-range heavy fighter', cost: 5200, skill: 'crossfire', tail: 1, back: 1.42, about: 'A crew of three, two tail booms and wings like feathers. The gunner in the glass ball at the back never sleeps.', pros: ['The tail gunner always guards your back', 'Thick hull and a strong shield', 'Locks on from far away'], cons: ['Turns wide and drifts badly', 'The biggest target in the squadron'], speed: .97, turn: .91, hull: 150, shield: 98, msl: 50, sp: 13, gun: 1.22, push: .72, drift: .7, range: 1.2, ships: 1.15, size: 1.35, coat: ['#43586e', '#8595a3', '#f0b13a', 'Plain', 'satin'] },
  mirador: { name: 'Mirador', nick: 'Mirror yacht', cost: 4600, skill: 'ghost', about: 'Built for a queen, stolen for a war. It sees you long before you see it.', pros: ['Locks on from the furthest away', 'Shield fills up quickly', 'High top speed'], cons: ['Light lasers', 'Thin hull'], speed: 1.15, turn: 1.05, hull: 84, shield: 104, msl: 46, sp: 9, gun: .88, range: 1.4, regen: 1.6, coat: ['#c9ced6', '#7f93b8', '#6fdcf6', 'Fade', 'metal'] },
  sickle: { name: 'Sickle', nick: 'Clan fang fighter', cost: 6000, skill: 'ram', about: 'The clans fly it close enough to read your name. You should too.', pros: ['Swings round hardest in a drift', 'Strong lasers', 'Tight turns'], cons: ['Weak shield', 'Short lock range'], speed: 1.1, turn: 1.24, hull: 116, shield: 42, msl: 38, sp: 7, gun: 1.32, drift: 1.6, range: .78, coat: ['#6d7c46', '#39412a', '#f2a232', 'Tiger', 'matt'] },
  turncoat: { name: 'Turncoat', nick: 'Captured hoop fighter', cost: 7500, skill: 'colours', about: 'One of theirs, painted by us. Please tell our gunners before you take off.', pros: ['Nothing turns tighter', 'Enemies rarely fire missiles at it', 'Tiny and hard to hit'], cons: ['No shield at all', 'Few seekers'], speed: 1.14, turn: 1.36, hull: 150, shield: 0, msl: 32, sp: 7, gun: 1.3, stealth: .5, size: .72, coat: ['#8a3f5a', '#2f2838', '#f5b04a', 'Checker', 'satin'] },
};
for (const k in SHIPS) SHIPS[k] = { ...STOCK, ...SHIPS[k] };
// Lent for one battle, never in the hangar.
export const LENT = { skimmer: { ...STOCK, name: 'Skimmer', nick: 'Ferry boat', skill: 'burst', about: 'It has crossed these flats every spring for sixty years.', speed: .92, turn: 1.12, hull: 150, shield: 105, msl: 0, rails: 0, sp: 6, gun: 1.15, cool: 1.2, size: .95, coat: ['#f1e6cf', '#2f6f6c', '#f07a4a', 'Plain', 'satin'] } };
// One trick per ship. wait = seconds until it is ready again, last = how long it lasts.
export const SKILLS = {
  overcharge: { name: 'Overcharge', about: 'For five seconds the lasers fire twice as fast and never overheat.', wait: 24, last: 5 },
  burst: { name: 'Afterburst', about: 'Three seconds at a speed no missile can follow.', wait: 18, last: 3 },
  gunner: { name: 'Tail gunner', about: 'The turret shoots at everything around you for nine seconds.', wait: 24, last: 9 },
  crossfire: { name: 'Crossfire', about: 'For nine seconds both gunners fire at once: one ahead, one behind.', wait: 25, last: 9 },
  focus: { name: 'Focus beam', about: 'All guns join into one burning beam for two seconds.', wait: 26, last: 2.2 },
  repair: { name: 'Repair drone', about: 'Mends a third of the hull and fills the shield.', wait: 32, last: .8 },
  ghost: { name: 'Ghost', about: 'Enemies lose sight of you for six seconds.', wait: 26, last: 6 },
  ram: { name: 'Ram shield', about: 'Nothing from the front hurts you for five seconds, and what you fly into breaks.', wait: 24, last: 5 },
  wildfire: { name: 'Wildfire', about: 'Both engines cough out a ring of fire that burns everything close to you.', wait: 20, last: .8 },
  shells: { name: 'Heavy shells', about: 'For six seconds the long guns fire shells that burst where they land.', wait: 26, last: 6 },
  swallow: { name: 'Swallow turn', about: 'For five seconds it turns almost twice as tight, and missiles lose you.', wait: 20, last: 5 },
  colours: { name: 'False colours', about: 'For seven seconds nearby enemies shoot at each other.', wait: 28, last: 7 },
};

// ---------------------------------------------------------------- lasers
// gap = seconds between shots, heat = how much of the limit one shot uses, shield and hull = how well it hurts each, col = its light.
export const CANNONS = {
  pulse: { name: 'Red pulse', nick: 'Pulse lasers', cost: 0, tint: '#ff5a48', col: [3, .28, .14], about: 'Fast red bolts. Honest work at any range.', pros: ['Quick and steady'], cons: ['No special strength'], dmg: 5.4, gap: .1, speed: 1000, reach: 760, heat: .026, w: .85, len: 30, shield: 1, hull: 1 },
  ion: { name: 'Blue ion', nick: 'Ion cannons', cost: 1200, tint: '#58a8ff', col: [.25, .85, 3.3], about: 'Eats shields, and enough hits leave a ship drifting without power.', pros: ['Tears down shields and domes', 'Stuns fighters and turrets'], cons: ['Weak against bare hull'], dmg: 5.2, gap: .12, speed: 900, reach: 700, heat: .024, w: 1, len: 24, shield: 2.4, hull: .74, jam: 1 },
  plasma: { name: 'Green plasma', nick: 'Plasma throwers', cost: 1800, tint: '#5cff6a', col: [.25, 3, .35], about: 'Slow, heavy bolts that burst where they land.', pros: ['Bursts hurt everyone nearby', 'Hard on turrets'], cons: ['Slow bolts are easy to dodge'], dmg: 17, gap: .27, speed: 700, reach: 720, heat: .066, w: 1.5, len: 20, shield: 1, hull: 1, splash: 26 },
  scatter: { name: 'Gold scatter', nick: 'Scatter guns', cost: 2400, tint: '#ffc24a', col: [3, 1.7, .3], about: 'Five bolts at once. Terrible from far away, terrifying from close.', pros: ['Huge damage up close', 'Hard to miss with'], cons: ['Very short reach'], dmg: 3.9, gap: .19, speed: 820, reach: 430, heat: .046, w: .75, len: 18, shield: 1, hull: 1, pellets: 5 },
  needle: { name: 'Violet needle', nick: 'Needle lasers', cost: 3200, tint: '#c88aff', col: [1.7, .5, 3.2], about: 'One thin bolt, very fast, from very far. Make it count.', pros: ['Reaches almost twice as far', 'Bolts arrive at once'], cons: ['Runs hot', 'Few shots'], dmg: 27, gap: .44, speed: 2100, reach: 1300, heat: .12, w: .7, len: 90, shield: 1, hull: 1.1 },
};

// ---------------------------------------------------------------- special weapons
// n = targets at once, slots = how many are ready at once, reload = seconds to refill all of them, sp = how many you carry, times the ship's own figure, on = what it can hit, view = how far off the nose it sees,
// kind = how it works (default: a seeker), sure = how often it ignores decoys, prox = goes off this close, far = best range, in words. A distance of 100 is 0.3 km on the screen. The standard seeker reaches 1300.
export const WEAPONS = {
  quad: { name: 'Quads', nick: 'Four-way seekers', cost: 0, far: 'Medium range', about: 'Locks up to four fighters and sends a seeker to each.', dmg: 72, n: 4, on: 'air', range: 1700, speed: 560, turn: 3.4, reload: 12, sp: 2.2, hue: '#ffb04a' },
  torp: { name: 'Torpedo', nick: 'Heavy torpedo', cost: 0, far: 'Medium range', about: 'Slow and very heavy. Made for the parts of big ships.', dmg: 230, n: 1, slots: 2, on: 'part', view: .7, range: 1500, speed: 330, turn: 2.4, reload: 8, splash: 60, sp: 1.8, hue: '#ff5a8a', big: 1.6, sure: 1 },
  hornet: { name: 'Hornet', nick: 'Close-range seeker', cost: 1100, far: 'Short range', about: 'Turns almost on the spot and keeps chasing. Very hard to dodge.', dmg: 150, n: 1, slots: 2, on: 'air', view: 1.2, range: 900, speed: 480, turn: 8, reload: 9, sp: 1.5, sure: .85, life: 9, hue: '#ffe04a' },
  rockets: { name: 'Rockets', nick: 'Rocket pods', cost: 1300, far: 'Short range', about: 'Fourteen rockets straight ahead. No lock needed, so aim with your nose.', kind: 'rocket', dmg: 40, n: 14, slots: 1, on: 'any', range: 1000, reload: 5, splash: 38, sp: 1.6 },
  blackout: { name: 'Blackout', nick: 'Ion torpedo', cost: 1700, far: 'Medium range', about: 'A blue burst that switches off every fighter and turret around it, and guts shield domes.', dmg: 110, n: 1, slots: 2, on: 'any', view: .7, range: 1500, speed: 420, turn: 3, reload: 10, splash: 220, prox: 34, stun: 6, dome: 3, sp: 1.5, hue: '#58b8ff', big: 1.4, sure: .5 },
  cluster: { name: 'Cluster', nick: 'Splitting missile', cost: 2100, far: 'Medium range', about: 'Flies out, then opens into eight small seekers that each pick a target.', dmg: 60, n: 1, slots: 2, on: 'any', range: 1500, speed: 520, turn: 3, reload: 11, split: 8, sp: 1.4, hue: '#ff8a3a' },
  longbow: { name: 'Longbow', nick: 'Long-range missile', cost: 2600, far: 'Very long range', about: 'One very fast missile from across the battle. Too fast to turn well up close.', dmg: 300, n: 1, slots: 2, on: 'any', view: .42, range: 3400, speed: 900, acc: 800, turn: .95, once: true, reload: 13, sp: 1.3, sure: .4, hue: '#e8f0ff' },
  drones: { name: 'Drones', nick: 'Hunter drones', cost: 3200, far: 'Close to you', about: 'Three small drones fly around you and shoot at whatever comes near.', kind: 'drone', dmg: 5, n: 3, slots: 1, on: 'any', range: 700, reload: 16, sp: .8 },
  spike: { name: 'Railgun', nick: 'Rail spike', cost: 4000, far: 'Any range', about: 'One slug that arrives at once and goes through everything in line. Aim it yourself.', kind: 'rail', dmg: 280, n: 1, slots: 1, on: 'any', range: 3000, reload: 5.5, sp: 1.5 },
  lance: { name: 'Lance', nick: 'Beam lance', cost: 5000, far: 'Medium range', about: 'A burning beam for two and a half seconds. Keep it on the target.', kind: 'laser', dmg: 185, n: 1, slots: 1, on: 'any', range: 1500, reload: 10, sp: .75 },
  hollow: { name: 'Hollow', nick: 'Singularity charge', cost: 6200, far: 'Medium range', about: 'Opens a small black hole for four seconds. Fighters fall in. Turrets come off.', kind: 'hole', dmg: 60, n: 1, slots: 1, on: 'any', range: 1100, reload: 15, sp: .6 },
};
for (const k in WEAPONS) WEAPONS[k] = { slots: WEAPONS[k].n, view: .5, sure: 0, hue: '#ff9a4a', big: 1, ...WEAPONS[k] };
export const STD = { dmg: 84, range: 1300, speed: 480, turn: 3.4, reload: 2.9, lock: .75, hue: '#ffb04a', big: 1, sure: 0 };   // the everyday seeker, two rails

// ---------------------------------------------------------------- how hard the enemy fights
// hunt = how many more come for you at once, evade = how often they shake off a missile, foes = enemy missiles in the air at once, flare = seconds between decoys.
export const LEVELS = {
  free: { name: 'Free Play', about: 'Endless weapons, no clock, and nothing can bring you down.', free: true, hp: .55, hurt: .12, fire: .5, aim: .55, hunt: -1, evade: 0, foes: 1, seek: .75, extra: 0, wing: 1.2, heal: 6, circle: .07, lock: .35, time: 1, pay: 1, flare: 4, part: .6 },
  easy: { name: 'Cadet', about: 'A gentle flight.', hp: .95, hurt: .85, fire: .9, aim: .9, hunt: 0, evade: 0, foes: 1, seek: 1.05, extra: 0, wing: 1, heal: 1, circle: .06, lock: 1, time: 1.15, pay: .8, flare: 13, part: .85 },
  normal: { name: 'Pilot', about: 'They dodge, hunt in packs and hit hard.', hp: 1.2, hurt: 1.2, fire: 1.35, aim: 1.4, hunt: 1, evade: .26, foes: 2, seek: 1.2, extra: 1, wing: .6, heal: .55, circle: .046, lock: 1.25, time: 1, pay: 1, flare: 21, part: 1 },
  ace: { name: 'Ace', about: 'For pilots who never fly straight. Pays half as much again.', hp: 1.4, hurt: 1.45, fire: 1.55, aim: 1.7, hunt: 2, evade: .38, foes: 3, seek: 1.36, extra: 2, wing: .42, heal: .3, circle: .034, lock: 1.45, time: .92, pay: 1.5, flare: 25, part: 1.15 },
};
export const ORDERS = [{ id: 'attack', name: 'Attack my target' }, { id: 'split', name: 'Pick your own targets' }, { id: 'cover', name: 'Cover me' }, { id: 'form', name: 'Form up on me' }];

// ---------------------------------------------------------------- permanent upgrades
export const SHOP = {
  hull: { name: 'Hull plates', about: 'More hull on every ship.', step: '+8% hull', base: 500 },
  shield: { name: 'Shield coils', about: 'A stronger shield on every ship that has one.', step: '+10% shield', base: 500 },
  gun: { name: 'Laser crystals', about: 'Lasers hit harder.', step: '+8% laser damage', base: 500 },
  dmg: { name: 'Warheads', about: 'Seekers and special weapons hit harder.', step: '+7% missile damage', base: 600 },
  wing: { name: 'Wingman training', about: 'Moth, Kettle and Vane hit harder.', step: '+12% wingman damage', base: 500 },
  pay: { name: 'Better contract', about: 'Every flight pays more.', step: '+10% credits', base: 700 },
  start: { name: 'Head start', about: 'Pick upgrades before a run begins.', step: '+1 upgrade at the start of a run', base: 1500, max: 3 },
  life: { name: 'Second chance', about: 'Survive being shot down once in each run.', step: 'One extra life per run', base: 4000, max: 1 },
};
export const shopMax = (k) => SHOP[k].max || 5, shopCost = (k) => Math.round(SHOP[k].base * 1.7 ** (save.shop[k] || 0) / 50) * 50;

// ---------------------------------------------------------------- ship parts: pulled out of the wrecks of what you shoot down, and fitted to each ship by itself.
// up = what gets better (this much at Mark 1, a third more at each Mark after that), down = what it costs. A part you find twice goes up a Mark.
export const SLOTS = { engine: { name: 'Engine', std: 'Fleet engine' }, wings: { name: 'Wings', std: 'Fleet wings' }, core: { name: 'Reactor', std: 'Fleet reactor' }, shield: { name: 'Shield', std: 'Fleet shield' }, hull: { name: 'Hull', std: 'Fleet hull' }, eye: { name: 'Computer', std: 'Fleet computer' } };
export const MARKS = ['', 'Mk 1', 'Mk 2', 'Mk 3', 'Mk 4', 'Mk 5'], TOPMARK = 5, SCRAP = 350;
export const PARTS = {
  corvette: { slot: 'engine', name: 'Corvette drive', from: 'a corvette', up: { push: .25, top: .06 }, down: { turn: .04 }, col: '#ff9a4a' },
  burner: { slot: 'engine', name: 'Twin burner', from: 'a Raider', up: { push: .5 }, down: { cool: .1 }, col: '#ff5a2a' },
  quiet: { slot: 'engine', name: 'Cold drive', from: 'a Talon', up: { hide: .3 }, down: { top: .04 }, col: '#6ad8ff' },
  courier: { slot: 'engine', name: 'Courier drive', from: 'a courier', up: { top: .12 }, down: { hull: .08 }, col: '#b48aff' },
  night: { slot: 'engine', name: 'Nightfall drive', from: 'the flagship', rare: true, up: { top: .08, push: .3, turn: .05 }, down: { shield: .1 }, col: '#7aff9a' },
  vanes: { slot: 'wings', name: 'Thrust vanes', from: 'a Shrike', up: { turn: .09 }, down: { hull: .06 } },
  racks: { slot: 'wings', name: 'Third rail', from: 'a Mauler', up: { rail: 1 }, down: { turn: .05 } },
  barrels: { slot: 'wings', name: 'Long barrels', from: 'a sentry gun', up: { reach: .22 }, down: { hot: .1 } },
  swing: { slot: 'wings', name: 'Swing wings', from: 'the clans', up: { slide: .35 }, down: { top: .04 } },
  fang: { slot: 'wings', name: 'Fang wings', from: 'Jessamy Rake', rare: true, up: { turn: .1, close: .18 }, down: { shield: .12 } },
  jacket: { slot: 'core', name: 'Ice jacket', from: 'a frigate', up: { cool: .3 }, down: { gun: .05 } },
  hot: { slot: 'core', name: 'Hot core', from: 'a Warden', up: { gun: .15 }, down: { hot: .12 } },
  capacitor: { slot: 'core', name: 'Quick capacitor', from: 'a relay', up: { skill: .2 }, down: { shield: .08 } },
  feed: { slot: 'core', name: 'Crossfeed', from: 'a carrier', up: { sload: .18 }, down: { cool: .1 } },
  shard: { slot: 'core', name: 'Star shard', from: 'the Snuffer', rare: true, up: { gun: .12, dmg: .12, sdmg: .12 }, down: { hull: .1 } },
  dome: { slot: 'shield', name: 'Frigate dome', from: 'a frigate', up: { shield: .28 }, down: { regen: .15 } },
  flicker: { slot: 'shield', name: 'Flicker shield', from: 'a Warden', up: { regen: .5 }, down: { shield: .12 } },
  burst: { slot: 'shield', name: 'Bursting shield', from: 'a raider hulk', up: { nova: 1 }, down: { shield: .1 } },
  coil: { slot: 'shield', name: 'Coolant shield', from: 'a sentry gun', up: { shield: .12, cool: .15 }, down: { push: .1 } },
  aegis: { slot: 'shield', name: 'Dreadnought dome', from: 'a dreadnought', rare: true, up: { shield: .24, regen: .25 }, down: { top: .04 } },
  plates: { slot: 'hull', name: 'Corvette plates', from: 'a corvette', up: { hull: .22 }, down: { turn: .05 } },
  hollow: { slot: 'hull', name: 'Hollow frame', from: 'a Shrike', up: { push: .2, turn: .05 }, down: { hull: .12 } },
  foam: { slot: 'hull', name: 'Repair foam', from: 'a freighter', up: { medic: .02 }, down: { hull: .08 } },
  bay: { slot: 'hull', name: 'Wide bay', from: 'a carrier', up: { sp: .35 }, down: { push: .12 } },
  shell: { slot: 'hull', name: 'Living armour', from: 'a dreadnought', rare: true, up: { react: 1, hull: .08 }, down: { top: .04 } },
  lens: { slot: 'eye', name: 'Long lens', from: 'a relay', up: { range: .25 }, down: { lock: .08 } },
  snap: { slot: 'eye', name: 'Snap computer', from: 'a Talon', up: { lock: .35 }, down: { range: .08 } },
  spot: { slot: 'eye', name: 'Weak spot finder', from: 'a Mauler', up: { crack: .35 }, down: { dmg: .06 } },
  siege: { slot: 'eye', name: 'Siege computer', from: 'a frigate', up: { ripper: .28 }, down: { lock: .12 } },
  // prototypes: nothing given up for what they do. Only the higher threats have them.
  // One from each Great Battle, and from nowhere else.
  moonpearl: { slot: 'engine', name: 'Moonpearl', from: 'the Long Tide', rare: true, great: true, up: { push: .2, turn: .07, top: .05 }, down: {}, col: '#9affe6' },
  nightthread: { slot: 'wings', name: 'Night thread', from: 'the Night Loom', rare: true, great: true, up: { turn: .1, slide: .2, close: .1 }, down: {} },
  whalebone: { slot: 'hull', name: 'Whalebone', from: 'the Singing Ice', rare: true, great: true, up: { hull: .16, medic: .01, turn: .04 }, down: {} },
  sunspark: { slot: 'core', name: 'Sunspark', from: 'the Sunmill', rare: true, great: true, up: { gun: .13, cool: .15, crack: .15 }, down: {} },
  vigillamp: { slot: 'shield', name: 'Vigil lamp', from: 'the Siege of Ovandis', rare: true, great: true, up: { shield: .2, regen: .2, medic: .01 }, down: {} },
  comet: { slot: 'engine', name: 'Comet drive', from: 'threat 3 and higher', rare: true, proto: true, up: { push: .3, top: .08, turn: .04 }, down: {}, col: '#ffe08a' },
  razor: { slot: 'wings', name: 'Razor wings', from: 'threat 3 and higher', rare: true, proto: true, up: { turn: .11, slide: .25, reach: .08 }, down: {} },
  sun: { slot: 'core', name: 'Captive sun', from: 'threat 3 and higher', rare: true, proto: true, up: { gun: .14, cool: .2, sdmg: .1 }, down: {} },
  mirror: { slot: 'shield', name: 'Mirror shield', from: 'threat 3 and higher', rare: true, proto: true, up: { shield: .24, regen: .3 }, down: {} },
  phoenix: { slot: 'hull', name: 'Phoenix hull', from: 'threat 3 and higher', rare: true, proto: true, up: { hull: .18, medic: .015 }, down: {} },
  oracle: { slot: 'eye', name: 'Oracle', from: 'threat 3 and higher', rare: true, proto: true, up: { lock: .25, crack: .22, ripper: .16 }, down: {} },
  vesper: { slot: 'eye', name: "Vesper's computer", from: 'Vesper', rare: true, up: { lock: .25, crack: .25, motor: .12 }, down: { hull: .06 } },
};
// What each number means, in words, and which way round it counts.
const WORDS = { push: ['speeds up', '% quicker'], top: ['', '% top speed'], turn: ['turns', '% tighter'], hide: ['enemy missiles', '% rarer'], slide: ['swings', '% harder in a drift'], reach: ['lasers reach', '% further'], hot: ['lasers heat up', '% faster'], close: ['', '% damage up close'], cool: ['lasers cool', '% quicker'], gun: ['', '% laser damage'], dmg: ['', '% seeker damage'], sdmg: ['', '% special weapon damage'], skill: ['ship trick ready', '% sooner'], sload: ['special weapons reload', '% quicker'], shield: ['', '% shield'], regen: ['shield fills', '% quicker'], hull: ['', '% hull'], medic: ['each kill repairs', '% hull'], sp: ['', '% special weapons'], range: ['locks on from', '% further'], lock: ['locks on', '% faster'], crack: ['', '% laser damage to a locked target'], ripper: ['', '% laser damage to big ships'], motor: ['missiles fly', '% faster'] };
const DOWN = { push: ['speeds up', '% slower'], turn: ['turns', '% wider'], cool: ['lasers cool', '% slower'], regen: ['shield fills', '% slower'], lock: ['locks on', '% slower'], range: ['locks on from', '% closer'] }, BIG = { rail: ['One more seeker ready', ...[12, 24, 36, 48].map((n) => `and reloads ${n}% quicker`)], nova: ['Breaks in a burst that stuns', ...[15, 30, 45, 60].map((n) => `and fills ${n}% quicker`)], react: ['Shrugs off one hit every 12 seconds'] };
export const power = (mark) => 1 + (Math.max(1, mark) - 1) / 3, cap = (t) => t[0].toUpperCase() + t.slice(1);
export function partText(id, mark = 1) {
  const P = PARTS[id], up = [], down = []; for (const [k, v] of Object.entries(P.up)) { if (BIG[k]) { up.push(BIG[k][0] + (BIG[k][mark - 1] && mark > 1 ? ', ' + BIG[k][mark - 1] : '')); continue; } const n = Math.round(v * power(mark) * 100), [a, z] = WORDS[k]; up.push(cap(a ? `${a} ${n}${z}` : `+${n}${z}`)); } for (const [k, v] of Object.entries(P.down)) { const n = Math.round(v * 100), [a, z] = DOWN[k] || WORDS[k]; down.push(cap(a ? `${a} ${n}${z}` : `-${n}${z}`)); } return { up, down };
}
export const fitted = (ship) => { const F = save.fit?.[ship] || {}; return Object.fromEntries(Object.keys(SLOTS).map((s) => [s, save.parts?.[F[s]] && PARTS[F[s]]?.slot === s ? F[s] : null])); };
export function fit(ship, slot, id) { save.fit ||= {}; (save.fit[ship] ||= {})[slot] = id || null; persist(); }
// You found a part: new, better by `n` Marks, or scrap when it is already as good as this battle can make it. Without a threat that is Mark 3.
export function gain(id, top = 3, n = 1) { save.parts ||= {}; const had = save.parts[id] || 0; if (had >= top) { save.credits += SCRAP; persist(); return { id, mark: had, scrap: SCRAP }; } const mark = (save.parts[id] = Math.min(top, had + n)); persist(); return { id, mark, had, fresh: !had }; }
// Which part a battle gives. Things you do not have yet come first, rare ones mostly come out of the biggest ships, and what you shot down matters: `down` = names of what you destroyed.
export function findPart(rare = .08, down = [], pass = (P) => !P.proto) { const l = Object.keys(PARTS).filter((k) => !PARTS[k].great && pass(PARTS[k], save.parts?.[k] || 0, k)), at = [...down].map((x) => KIN[x] || x.toLowerCase()), w = l.map((k) => { const P = PARTS[k], m = save.parts?.[k] || 0; return (P.rare ? rare * 3 : 1) * ([2.4, 1, .7, .12][m] ?? .12) * (at.some((x) => P.from.toLowerCase().includes(x)) ? 6 : 1); }); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < l.length - 1) i++; return l[i]; }
const KIN = { Station: 'the snuffer', Locust: 'the clans', Raider: 'raider', Marigold: 'a freighter', 'Fuel depot': 'a freighter' };
function wearParts(M, ship) {
  const F = fitted(ship); for (const id of Object.values(F)) { if (!id) continue; const P = PARTS[id], mk = save.parts[id], k = power(mk); for (const [key, v] of Object.entries(P.up)) { if (key === 'rail') { M.rail += 1; M.load *= 1 - .12 * (mk - 1); } else if (key === 'nova' || key === 'react') { M[key] = 1; if (key === 'nova') M.regen *= 1 + .15 * (mk - 1); } else if (key === 'medic') M.medic += v * k; else if (key === 'skill' || key === 'sload') M[key] *= 1 - v * k; else M[key] = (M[key] ?? 1) * (1 + v * k); } for (const [key, v] of Object.entries(P.down)) M[key] = (M[key] ?? 1) * (key === 'hot' ? 1 + v : 1 - v); } return M;
}

// ---------------------------------------------------------------- upgrades found during a run. Three from one family switch on its bonus.
export const FAMILIES = {
  guns: { name: 'Lasers', bonus: 'Lasers do 25% more damage' }, miss: { name: 'Missiles', bonus: 'One more seeker ready at a time' }, fly: { name: 'Engines', bonus: 'Turn 8% tighter, speed up 20% quicker' },
  hull: { name: 'Hull and shield', bonus: 'Take 15% less damage' }, trick: { name: 'Tricks', bonus: 'Drop decoys twice before they reload' }, team: { name: 'Support', bonus: 'Wingmen and special weapons do 25% more damage' }, deal: { name: 'Risky deal' },
};
export const SET = 3;
export const BOONS = {
  barrel: { of: 'guns', name: 'Hot crystals', about: 'Lasers do 30% more damage.', max: 3 },
  cool: { of: 'guns', name: 'Cold barrels', about: 'Lasers cool 45% faster.', max: 2 },
  reach: { of: 'guns', name: 'Long lenses', about: 'Lasers reach 30% further.', max: 2 },
  crack: { of: 'guns', name: 'Weak spots', about: 'Lasers do 70% more damage to the enemy you are locked on to.', max: 1 },
  ripper: { of: 'guns', name: 'Strafing run', about: 'Lasers do 50% more damage to big ships and turrets.', max: 2 },
  close: { of: 'guns', name: 'Knife fight', about: 'Do 30% more damage to enemies closer than 1.2 km.', max: 2 },
  vent: { of: 'guns', name: 'Vent on kill', about: 'Every kill cools your lasers at once.', max: 1, rare: true },
  arc: { of: 'guns', name: 'Arc bolts', about: 'Laser hits jump to one more enemy close by for half the damage.', max: 1, rare: true },
  streak: { of: 'guns', name: 'Killing streak', about: 'Each kill in a row adds 6% to all your damage, up to 30%.', max: 1, rare: true },
  loader: { of: 'miss', name: 'Fast loader', about: 'Seekers reload 22% faster.', max: 3 },
  warhead: { of: 'miss', name: 'Heavy warheads', about: 'Seekers do 25% more damage.', max: 3 },
  frag: { of: 'miss', name: 'Fragmentation', about: 'Seeker hits also damage enemies close by.', max: 2 },
  lock: { of: 'miss', name: 'Sharp eyes', about: 'Lock on 45% faster, and from wider angles.', max: 2 },
  range: { of: 'miss', name: 'Long eyes', about: 'Lock from 25% further away, and long shots are harder to dodge.', max: 2 },
  sure: { of: 'miss', name: 'Stubborn seekers', about: 'Enemy decoys fool your missiles half as often.', max: 2 },
  motor: { of: 'miss', name: 'Fast motors', about: 'Missiles fly 25% faster, turn harder and are harder to dodge.', max: 2 },
  opener: { of: 'miss', name: 'First strike', about: 'Seekers do 40% more damage to an enemy nobody has hit yet.', max: 1, rare: true },
  follow: { of: 'miss', name: 'Follow-up shot', about: 'Every kill makes one seeker ready at once.', max: 1, rare: true },
  chain: { of: 'miss', name: 'Chain reaction', about: 'Destroyed enemies explode and hurt others near them.', max: 2, rare: true },
  agile: { of: 'fly', name: 'Vector fins', about: 'Turn 15% tighter.', max: 2 },
  engine: { of: 'fly', name: 'Tuned engines', about: 'Speed up 30% quicker, with a higher top speed.', max: 2 },
  drift: { of: 'fly', name: 'Loose tail', about: 'Swing round 40% harder in a drift, and take 30% less damage while you do.', max: 1 },
  skim: { of: 'fly', name: 'Paint scraper', about: 'Take 35% less damage while you fly close to a hull or a rock.', max: 1 },
  fast: { of: 'fly', name: 'Need for speed', about: 'All your weapons do 25% more damage while you fly fast.', max: 1, rare: true },
  quickskill: { of: 'fly', name: 'Second wind', about: 'Your ship trick is ready 30% sooner.', max: 2 },
  plate: { of: 'hull', name: 'Extra plating', about: '20% more hull, and repairs 30% now.', max: 3 },
  coil: { of: 'hull', name: 'Bigger coils', about: '35% more shield.', max: 2 },
  regen: { of: 'hull', name: 'Quick charge', about: 'The shield starts to fill sooner, and fills faster.', max: 2 },
  medic: { of: 'hull', name: 'Field repairs', about: 'Each kill repairs 3% of your hull.', max: 3 },
  stand: { of: 'hull', name: 'Last stand', about: 'Do 50% more damage while your hull is under half.', max: 1 },
  react: { of: 'hull', name: 'Reactive armour', about: 'Shrugs off one hit every 12 seconds.', max: 1, rare: true },
  nova: { of: 'hull', name: 'Shield nova', about: 'When your shield breaks, it bursts and stuns everyone near you.', max: 1, rare: true },
  flares: { of: 'trick', name: 'Quick decoys', about: 'Decoys are ready again 30% sooner.', max: 2 },
  screen: { of: 'trick', name: 'Static screen', about: 'After you drop decoys, nobody can launch at you for 7 seconds.', max: 2 },
  dazzle: { of: 'trick', name: 'Dazzler', about: 'Your decoys also make nearby fighters break off their attack.', max: 1 },
  cloak: { of: 'trick', name: 'Dark paint', about: 'Enemies launch missiles at you 25% less often.', max: 2 },
  cold: { of: 'trick', name: 'Payback', about: 'Dodge or fool a missile and all your seekers are ready at once, and 5% of the hull is repaired.', max: 1, rare: true },
  special: { of: 'team', name: 'Extra pylons', about: 'Carry 60% more special weapons.', max: 2 },
  quick: { of: 'team', name: 'Quick pylons', about: 'Special weapons reload 28% faster.', max: 2 },
  pack: { of: 'team', name: 'Wolf pack', about: 'Your wingmen do 40% more damage.', max: 3 },
  escort: { of: 'team', name: 'Guardian', about: 'Your wingmen draw some missiles away from you, whatever their orders.', max: 1 },
  bounty: { of: 'team', name: 'Bounty', about: 'Earn 30% more credits this run.', max: 2 },
  salvo: { of: 'team', name: 'Wide salvo', about: 'Special weapons have one more ready and hit one more target, or last longer.', max: 1, rare: true },
  resup: { of: 'team', name: 'Supply drop', about: 'Every fourth kill gives you one special weapon back.', max: 1, rare: true },
  glass: { of: 'deal', name: 'Glass wings', about: 'Do 35% more damage with everything.', con: '25% less hull', max: 1 },
  tank: { of: 'deal', name: 'Flying brick', about: '35% more hull.', con: 'Turn 10% wider', max: 1 },
  hair: { of: 'deal', name: 'Hair trigger', about: 'Lasers fire 40% faster.', con: 'They overheat sooner', max: 1 },
  bare: { of: 'deal', name: 'Bare skin', about: 'Do 45% more damage with lasers.', con: 'Half the shield', max: 1 },
  lone: { of: 'deal', name: 'Lone wolf', about: 'Do 30% more damage with everything.', con: 'Your wingmen do 60% less', max: 1 },
  wanted: { of: 'deal', name: 'Most wanted', about: 'Earn 80% more credits this run.', con: 'Enemies launch 35% more missiles', max: 1 },
};
export const owned = (boons, of) => Object.entries(boons || {}).reduce((n, [k, v]) => n + (BOONS[k]?.of === of ? v : 0), 0);
// Three different upgrades that are not maxed out yet: never all from one family, at most one risky deal, and a little more often from families you have started.
export function draw(have, n = 3, not = [], rare = false) {
  const pool = Object.keys(BOONS).filter((k) => (have[k] || 0) < BOONS[k].max && !not.includes(k)), out = []; if (rare) { const l = pool.filter((k) => BOONS[k].rare), k = l[(Math.random() * l.length) | 0]; if (k) out.push(pool.splice(pool.indexOf(k), 1)[0]); }
  while (out.length < n && pool.length) {
    const w = pool.map((k) => { const x = BOONS[k], c = owned(have, x.of); return (x.rare ? .4 : x.of === 'deal' ? .5 : 1) * (x.of !== 'deal' && c && c < SET ? 1.4 : 1) * (out.some((o) => BOONS[o].of === x.of) ? (x.of === 'deal' || out.length > 1 && BOONS[out[0]].of === BOONS[out[1]].of ? 0 : .35) : 1); });
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < pool.length - 1) i++; out.push(pool.splice(i, 1)[0]);
  }
  return out;
}
// Everything permanent and everything picked up in this run, turned into plain numbers for the game.
export function mods(run, ship) {
  const s = (k) => save.shop[k] || 0, b = (k) => run?.boons[k] || 0, set = (f) => +(owned(run?.boons, f) >= SET), all = (1 + .35 * b('glass')) * (1 + .3 * b('lone'));
  return wearParts({ hull: (1 + .08 * s('hull')) * (1 + .2 * b('plate')) * (1 - .25 * b('glass')) * (1 + .35 * b('tank')), shield: (1 + .1 * s('shield')) * (1 + .35 * b('coil')) * (1 - .5 * b('bare')), regen: 1 + .4 * b('regen'),
    gun: (1 + .08 * s('gun')) * (1 + .3 * b('barrel')) * (1 + .25 * set('guns')) * (1 + .45 * b('bare')) * all, cool: 1 + .45 * b('cool'), rate: 1 - .286 * b('hair'), hot: 1 + .15 * b('hair'), reach: 1 + .3 * b('reach'), crack: 1 + .7 * b('crack'), ripper: 1 + .5 * b('ripper'), vent: b('vent'), arc: b('arc'), streak: b('streak'), close: 1 + .3 * b('close'),
    dmg: (1 + .07 * s('dmg')) * (1 + .25 * b('warhead')) * all, sdmg: (1 + .07 * s('dmg')) * (1 + .25 * set('team')) * all, wing: (1 + .12 * s('wing')) * (1 + .4 * b('pack')) * (1 + .25 * set('team')) * (1 - .6 * b('lone')), pay: (1 + .1 * s('pay')) * (1 + .3 * b('bounty')) * (1 + .8 * b('wanted')),
    load: .78 ** b('loader'), rail: set('miss'), motor: 1 + .25 * b('motor'), frag: b('frag'), chain: b('chain'), sure: .5 ** b('sure'), opener: 1 + .4 * b('opener'), follow: b('follow'), lock: 1.45 ** b('lock'), wide: 1 + .18 * b('lock'), range: 1 + .25 * b('range'),
    turn: (1 + .15 * b('agile')) * (1 + .08 * set('fly')) * (1 - .1 * b('tank')), push: (1 + .3 * b('engine')) * (1 + .2 * set('fly')), top: 1 + .07 * b('engine'), drift: b('drift'), skim: b('skim'), fast: b('fast'), skill: .7 ** b('quickskill'),
    medic: .03 * b('medic'), stand: b('stand'), react: b('react'), nova: b('nova'), tough: 1 - .15 * set('hull'),
    flares: .7 ** b('flares'), drops: 1 + set('trick'), screen: 7 * b('screen'), dazzle: b('dazzle'), hide: 1.35 ** b('cloak') * (b('wanted') ? .74 : 1), cold: b('cold'),
    sp: 1 + .6 * b('special'), sload: .72 ** b('quick'), salvo: b('salvo'), escort: b('escort'), resup: b('resup'), slide: 1 }, ship);
}

// ---------------------------------------------------------------- save game
// Free Play keeps its own save beside the pilot's, so nothing done in one ever touches the other.
const store = globalThis.localStorage, KEYS = { pilot: 'rednova-save', free: 'rednova-free' }, MODE = 'rednova-mode', STORY = 10;
export const mode = { free: store?.getItem(MODE) === 'free' };
function read() {
  let x = {}; try { x = JSON.parse(store?.getItem(mode.free ? KEYS.free : KEYS.pilot) || '{}'); } catch {}
  const s = Object.assign({ credits: 0, ships: ['lodestar'], cannons: ['pulse'], weapons: ['quad', 'torp'], ship: 'lodestar', cannon: 'pulse', weapon: 'quad', stage: 0, best: {}, rank: {}, flown: false, shop: {}, run: null, wars: 0, far: 0, paint: {}, parts: {}, fit: {} }, x);
  for (const k in SHIPS) if (!SHIPS[k].cost && !s.ships.includes(k)) s.ships.push(k);   // ships that cost nothing are everyone's
  if (mode.free) return Object.assign(s, { ships: Object.keys(SHIPS), cannons: Object.keys(CANNONS), weapons: Object.keys(WEAPONS), shop: Object.fromEntries(Object.keys(SHOP).map((k) => [k, SHOP[k].max || 5])), stage: STORY, flown: true, parts: Object.fromEntries(Object.keys(PARTS).map((k) => [k, TOPMARK])) });
  return s;
}
export const save = read();
export const persist = () => store?.setItem(mode.free ? KEYS.free : KEYS.pilot, JSON.stringify(save));
// Starts the save you are in over again: the pilot's, or Free Play's. Settings, controls and paint jobs stay.
export function resetSave() { const paint = save.paint; store?.removeItem(mode.free ? KEYS.free : KEYS.pilot); for (const k of Object.keys(save)) delete save[k]; Object.assign(save, read(), { paint }); persist(); }
export function setFree(on) { persist(); mode.free = on; store?.setItem(MODE, on ? 'free' : 'pilot'); for (const k of Object.keys(save)) delete save[k]; Object.assign(save, read()); }

// ---------------------------------------------------------------- paint: three colours, a pattern and a finish per ship
export const factory = (id) => { const [main, second, accent, pattern, finish] = (SHIPS[id] || LENT[id]).coat; return { main, second, accent, pattern, finish }; };
const HEX = /^#[0-9a-f]{6}$/i;
export const coat = (id) => { const f = factory(id), x = save.paint[id]; return !x ? f : { main: HEX.test(x.main) ? x.main : f.main, second: HEX.test(x.second) ? x.second : f.second, accent: HEX.test(x.accent) ? x.accent : f.accent, pattern: x.pattern || f.pattern, finish: x.finish || f.finish }; };
