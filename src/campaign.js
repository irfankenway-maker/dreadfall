// The enemies, the story and Seven Jumps, the run of random battles.
import { SHIPS, WEAPONS } from './data.js';

// ---------------------------------------------------------------- who you fight
// sh = shield, v = speed, turn = how tightly, gun = [bolt speed, bolts in a burst, damage], msl = seconds between missiles, at = [nearest, furthest] missile shot, guns = how close it must be to fire,
// from = how far out it arrives, roam = how far ahead of you it flies about, look = which model, mass = how big its explosion is.
export const TYPES = {
  shrike: { name: 'Shrike', of: 'dom', hp: 56, r: 13, v: 150, turn: .95, score: 100, gun: [560, 4, 4], guns: 650, from: 1000, roam: 480 },
  talon: { name: 'Talon', of: 'dom', hp: 84, r: 13, v: 182, turn: 1.25, score: 250, gun: [620, 5, 4], guns: 700, from: 1300, roam: 620 },
  mauler: { name: 'Mauler', of: 'dom', hp: 190, r: 17, v: 118, turn: .62, score: 400, gun: [480, 3, 5], guns: 600, msl: 12, at: [300, 1400], from: 1500, roam: 800, mass: 1.5 },
  warden: { name: 'Warden', of: 'dom', hp: 130, sh: 110, r: 15, v: 172, turn: 1.18, score: 500, gun: [620, 5, 5], guns: 720, msl: 11, at: [280, 1500], from: 1500, roam: 700, mass: 1.3 },
  halo: { name: 'Halo', of: 'dom', hp: 62, r: 13, v: 152, turn: 1, score: 120, gun: [570, 4, 4], guns: 650, from: 1000, roam: 480 },
  thorn: { name: 'Thorn', of: 'dom', hp: 78, r: 13, v: 188, turn: 1.3, score: 260, gun: [640, 6, 3.4], guns: 700, from: 1300, roam: 620 },
  manta: { name: 'Manta', of: 'dom', hp: 210, r: 18, v: 122, turn: .64, score: 420, gun: [480, 3, 5], guns: 600, msl: 11, at: [300, 1400], from: 1500, roam: 800, mass: 1.6 },
  brute: { name: 'Raider', of: 'clan', hp: 120, r: 15, v: 142, turn: 1, score: 220, gun: [520, 5, 5], guns: 600, from: 1100, roam: 520, mass: 1.2 },
  locust: { name: 'Locust', of: 'clan', hp: 34, r: 11, v: 168, turn: 1.45, score: 80, gun: [480, 3, 3], guns: 480, from: 1000, roam: 420, mass: .8 },
  courier: { name: 'Courier', of: 'dom', hp: 620, sh: 260, r: 26, v: 142, turn: .45, score: 2500, big: true, flee: true, mass: 2.4 },
  vesper: { name: 'Vesper', look: 'warden', of: 'dom', hp: 760, sh: 300, r: 15, v: 186, turn: 1.42, score: 3000, gun: [700, 7, 5], guns: 780, msl: 6.5, at: [260, 1700], ace: true, from: 1500, roam: 700, mass: 2, paint: ['#14161c', '#e8e4da', '#e23a4a', 'Splinter', 'gloss'] },
  rake: { name: 'Jessamy Rake', look: 'sickle', of: 'clan', hp: 760, sh: 160, r: 15, v: 178, turn: 1.4, score: 2500, gun: [620, 8, 5], guns: 700, msl: 8, at: [260, 1400], ace: true, from: 1400, roam: 600, mass: 1, paint: ['#3a1420', '#e8b04a', '#58c8ff', 'Tiger', 'gloss'] },
  hunter: { name: 'Bounty hunter', look: 'sickle', of: 'clan', hp: 420, sh: 170, r: 15, v: 180, turn: 1.4, score: 3000, gun: [680, 6, 5], guns: 740, msl: 8, at: [260, 1500], ace: true, from: 1500, roam: 650, mass: 1.8, paint: ['#1a1408', '#ffb43a', '#ff5a2a', 'Splinter', 'gloss'] },
  torp: { name: 'Torpedo', look: 'torp', of: 'dom', hp: 26, r: 14, v: 132, score: 200, path: true, mass: .9 },
  mine: { name: 'Mine', look: 'mine', of: 'dom', hp: 16, r: 13, score: 60, site: true, still: true, mass: 1.1 },
  sentry: { name: 'Sentry gun', look: 'sentry', of: 'dom', hp: 105, r: 18, score: 220, site: true, still: true, gun: [500, 3, 5], guns: 950, mass: 1.3 },
  pod: { name: 'Fuel depot', look: 'pod', of: 'dom', hp: 170, r: 24, score: 350, site: true, still: true, mass: 3 },
  ourA: { name: 'Lodestar', look: 'lodestar', of: 'ours', hp: 80, r: 14, v: 162, turn: 1.1, score: 0, gun: [620, 4, 3], guns: 650, from: 1200, roam: 500 },
  ourB: { name: 'Quill', look: 'quill', of: 'ours', hp: 70, r: 12, v: 184, turn: 1.3, score: 0, gun: [620, 4, 3], guns: 650, from: 1200, roam: 500 },
  grapnel: { name: 'Grapnel tug', look: 'grapnel', of: 'dom', hp: 300, r: 24, score: 450, site: true, still: true, mass: 2 },
  nightjar: { name: 'Nightjar', look: 'thorn', of: 'dom', hp: 820, sh: 340, r: 15, v: 188, turn: 1.45, score: 3500, gun: [720, 7, 5], guns: 800, msl: 6.5, at: [260, 1700], ace: true, from: 1500, roam: 700, mass: 2, paint: ['#1c2418', '#c8d8b0', '#9aff5a', 'Tiger', 'gloss'] },
  overseer: { name: 'The Overseer', look: 'warden', of: 'dom', hp: 900, sh: 420, r: 15, v: 178, turn: 1.32, score: 3800, gun: [680, 6, 6], guns: 800, msl: 6, at: [260, 1700], ace: true, from: 1500, roam: 700, mass: 2, paint: ['#6a3f1c', '#f0c060', '#ff7a2a', 'Splinter', 'gloss'] },
  harbour: { name: 'The Harbourmaster', look: 'thorn', of: 'dom', hp: 900, sh: 420, r: 15, v: 184, turn: 1.4, score: 3800, gun: [700, 6, 5], guns: 800, msl: 6, at: [260, 1700], ace: true, from: 1500, roam: 700, mass: 2, paint: ['#e8ecf2', '#1f3a5c', '#e0b040', 'Half and half', 'gloss'] },
  shuttle: { name: 'Shuttle', look: 'shuttle', of: 'dom', hp: 230, r: 22, v: 158, score: 600, rail: true, big: true, gun: [540, 3, 4], guns: 760, mass: 2.6 },
  thrum: { name: 'Thrum', look: 'bodkin', of: 'dom', hp: 960, sh: 440, r: 15, v: 186, turn: 1.42, score: 4000, gun: [720, 7, 5], guns: 800, msl: 6, at: [260, 1700], ace: true, from: 700, roam: 460, mass: 2, paint: ['#c4bfe4', '#27325c', '#f0a85a', 'Half and half', 'gloss'] },
  iron: { name: 'Iron', look: 'iron', of: 'dom', hp: 175, r: 20, v: 27, score: 420, crawl: true, big: true, gun: [470, 1, 5], guns: 900, mass: 2.2 },
  pot: { name: 'Fire pot', look: 'firepot', of: 'dom', hp: 38, r: 14, score: 120, site: true, still: true, mass: 1.5 },
  siphon: { name: 'Siphon', look: 'siphon', of: 'dom', hp: 210, r: 24, score: 500, site: true, still: true, gun: [430, 1, 5], guns: 460, mass: 2 },
  leech: { name: 'Leech', look: 'leech', of: 'dom', hp: 215, r: 23, v: 128, score: 600, big: true, mass: 2.2 },
  knot: { name: 'Ice knot', look: 'knot', of: 'dom', hp: 110, r: 21, score: 260, site: true, still: true, mass: 1.6 },
  grist: { name: 'Foreman Grist', look: 'flatiron', of: 'dom', hp: 600, sh: 150, r: 20, v: 162, turn: .92, score: 4000, gun: [680, 8, 6], guns: 820, msl: 6, at: [260, 1700], ace: true, from: 1500, roam: 700, mass: 2.4, paint: ['#6a7080', '#2a2e38', '#e0a030', 'Half and half', 'metal'] },
  gleaneye: { name: 'Eye lamp', look: 'gleaneye', of: 'dom', hp: 110, r: 17, score: 260, site: true, still: true, gun: [530, 3, 5], guns: 950, mass: 1.1 },
  gleanheart: { name: 'Heart', look: 'gleanheart', of: 'dom', hp: 620, r: 32, score: 1500, site: true, still: true, mass: 4 },
  cage: { name: 'Lantern cage', look: 'cage', of: 'dom', hp: 120, r: 24, score: 350, site: true, still: true, mass: 1.6 },
  relay: { name: 'Relay', look: 'relay', of: 'dom', hp: 260, r: 26, score: 500, site: true, still: true, mass: 2 },
};
export const SIDE = { dom: { col: [.25, 3, .32], trail: '#6aff7a' }, clan: { col: [.3, .9, 3.3], trail: '#7ac0ff' }, ours: { col: [3, .3, .14], trail: '#ffb070' } };
// The systems that have to go before the reactor opens: [part, how many]. A ship with a shield loses its domes first.
export const PLAN = { dreadnought: ['engine|bridge|hangar', 3], frigate: ['engine', 2], corvette: ['engine|bridge', 2], carrier: ['hangar', 2], bastion: ['engine|bridge', 2], crown: ['engine|bridge|hangar', 4], titan: ['engine|bridge|hangar', 3], station: ['', 0], hulk: ['engine', 2], cistern: ['engine|bridge', 1], basket: ['engine|bridge|hangar', 2] };
export const SHIPNAME = { dreadnought: 'Dreadnought', frigate: 'Frigate', corvette: 'Corvette', carrier: 'Carrier', titan: 'Flagship', station: 'Station', hulk: 'Raider hulk', cistern: 'Cistern', basket: 'Deep Basket', hearth: 'Hearth', beacon: 'Beacon', runner: 'Runner' };

// ---------------------------------------------------------------- the story
// O Captain Sorrel on the cruiser Hearth, the wingmen Moth, Kettle and Vane, and across from them the Dominion, its ace Vesper, and Jessamy Rake of the clans.
const O = 'Sorrel', J = 'Moth', B = 'Kettle', R = 'Vane', C = 'Dominion Control', A = 'Admiral Crane', M = 'Vesper', Q = 'Jessamy Rake', T = 'Marigold', S = 'Dominion bridge', N = 'Nightfall';
export const ENEMY = new Set([C, A, M, Q, S, N, 'The Needle', 'Raider hulk', 'Nightjar', 'Overseer', 'Harbourmaster', 'Thrum', 'Grist']), FRIENDS = new Set();
// goal: air (shoot them all down), ship (take a big ship apart), escort, defend, hold, chase, raid, ace. Fighters named in `foes` have to go unless the stage has another goal.
export const MISSIONS = [
  {
    id: 's1', gift: 'corvette', title: 'First Light', place: 'belt', sky: 'crimson', nova: 1, seed: 11, time: 250, brief: 'Raiders are picking off cargo ships in the Kesh belt. It is your first flight with the Lantern Fleet, so stay close to your squadron and chase them off.',
    open: [[O, 'Candle flight, this is Captain Sorrel. Raiders in the belt. You are clear to launch.'], [J, 'First day, Spark? Rule one. Don\'t fly into the rocks.'], [B, 'Rule two. Rule one is harder than it sounds.']],
    stages: [
      { goal: 'air', foes: ['locust', 'locust', 'brute'], text: 'Shoot down the raiders' },
      { goal: 'air', foes: ['brute', 'brute', 'locust', 'locust'], say: [[R, 'More of them, coming round the big rock.'], [B, 'They always bring cousins.']], text: 'Shoot down the raiders' },
      { goal: 'ship', ships: ['corvette'], foes: ['shrike', 'shrike'], say: [[O, 'Something big is dropping out of hyperspace. That is not a raider.'], [R, 'Grey hull, green guns. That\'s the Dominion.'], [J, 'Out here? Why would they be out here?']], text: 'Destroy the corvette', core: [[R, 'Its reactor is open. One good shot, Spark.']] },
    ],
    win: [[O, 'The Dominion, helping raiders steal cargo. I don\'t like that at all.'], [B, 'Did the new one just kill a corvette on their first day?'], [J, 'I killed a corvette on MY first day.'], [R, 'You scratched one, Moth.']],
  },
  {
    id: 's2', gift: 'dome', title: 'Long Shadow', place: 'orbit', sky: 'ember', seed: 4, time: 300, brief: 'A Dominion frigate has parked over the farm world of Halden and is turning ships away. Break its shield dome first, then its engines, then the reactor.',
    open: [[O, 'That frigate has no business here. Take it apart.'], [R, 'Dome first. Nothing gets through while the shield is up.'], [B, 'And the turrets? They look awake.'], [R, 'They are awake.']],
    stages: [
      { goal: 'air', foes: ['shrike', 'shrike', 'shrike'], ships: ['frigate'], text: 'Clear the escort' },
      { goal: 'ship', foes: ['shrike', 'shrike', 'talon'], say: [[O, 'Escort is thin. Go for the frigate.'], [C, 'All fighters, protect the shield dome.']], text: 'Destroy the frigate', core: [[J, 'I can see the reactor! It\'s glowing! Is it meant to glow?'], [R, 'Not for long.']] },
    ],
    win: [[O, 'Halden can land its harvest again. Good work.'], [C, 'Frigate lost. Send the report to the Admiral.'], [A, 'Four fighters did this? Find out who they are.']],
  },
  {
    id: 's3', gift: 'foam', title: 'Slow Boat', place: 'rings', sky: 'gold', seed: 23, time: 300, brief: 'The freighter Marigold is carrying lamp cores to a dying star. Keep the Dominion off her until she can jump.',
    open: [[T, 'Marigold here. Forty years old, no guns, and I\'m carrying the only spare sun in the sector.'], [O, 'Stay on her, Candle. If she goes, a whole system goes dark.'], [B, 'So, no pressure.']],
    stages: [
      { goal: 'escort', time: 78, hp: 560, want: 3, pool: ['shrike', 'shrike', 'talon'], text: 'Protect the Marigold' },
      { goal: 'ship', ships: ['corvette', 'corvette'], foes: ['shrike', 'shrike'], keep: true, say: [[T, 'Two corvettes, right on my road! I can\'t jump with those in the way!'], [O, 'Clear the road, Candle!']], text: 'Clear the road', core: [[J, 'Reactor\'s open on that one!']] },
    ],
    win: [[T, 'Jump drive is singing. Thank you, Candle. I\'ll name a cat after each of you.'], [J, 'I want the orange one.'], [O, 'Why would anyone want that star to go out?']],
  },
  {
    id: 's4', gift: 'barrels', title: 'Night Shift', place: 'yard', sky: 'dusk', seed: 31, time: 270, brief: 'The Dominion builds its corvettes in a hidden shipyard. Go in while the crews are asleep and burn the fuel depots between the docks.',
    open: [[O, 'They don\'t know you\'re coming. That will last about ten seconds.'], [B, 'I like the first ten seconds best.'], [R, 'Depots first. The docks will do the rest.']],
    stages: [
      { goal: 'raid', pods: 6, guns: 4, foes: ['shrike', 'shrike'], scramble: 22, pool: ['shrike', 'talon'], text: 'Burn the fuel depots' },
      { goal: 'ship', ships: ['frigate'], foes: ['talon', 'talon'], say: [[C, 'Shipyard is under attack! The frigate is breaking dock!'], [J, 'It isn\'t even painted yet!']], text: 'Destroy the frigate', core: [[B, 'Reactor! Somebody shoot the reactor!']] },
    ],
    win: [[O, 'We pulled plans from the yard. Vast plans. They call it the Snuffer.'], [J, 'That\'s a terrible name.'], [O, 'It puts out suns, Moth.'], [J, 'Oh.']],
  },
  {
    id: 's5', gift: 'fang', title: 'The Rake', place: 'wrecks', sky: 'azure', seed: 45, time: 300, brief: 'The raider queen Jessamy Rake knows where the Snuffer is. She will not talk to anyone who cannot beat her, so go into the ship graveyard and beat her.',
    open: [[Q, 'Lantern Fleet, in my graveyard. How brave. How silly.'], [O, 'We only want to talk.'], [Q, 'Then win. I don\'t talk to people who lose.']],
    stages: [
      { goal: 'air', foes: ['brute', 'brute', 'locust', 'locust', 'locust'], text: 'Shoot down the raiders' },
      { goal: 'ship', ships: ['hulk'], foes: ['brute', 'locust', 'locust'], say: [[Q, 'Not bad. Meet my house.'], [B, 'Her house has guns.'], [R, 'Two shield generators, on the sides. Those first.']], text: 'Break the raider hulk', core: [[Q, 'Mind the reactor, that\'s the kitchen!']] },
      { goal: 'ace', foes: ['rake', 'brute'], must: ['rake'], say: [[Q, 'You broke my house. Fine. Outside, you and me.']], text: 'Beat Jessamy Rake', yields: true },
    ],
    win: [[Q, 'Enough! Enough. My engine\'s on fire and I like my engine.'], [O, 'The Snuffer. Where is it?'], [Q, 'I\'ll do better. I\'ll take you there. They put out MY sun first.']],
  },
  {
    id: 's6', gift: 'feed', title: 'Open Doors', place: 'cloud', sky: 'violet', seed: 58, time: 320, brief: 'A Dominion carrier is hiding in the Lyric nebula with a hundred fighters on board. Its flight deck runs from one end of the ship to the other. Fly in one door and out of the other.',
    open: [[O, 'The hangars are inside, and so is the reactor. There is only one way to reach them.'], [J, 'You want us to fly THROUGH it?'], [Q, 'Oh, I like this captain.']],
    stages: [
      { goal: 'air', foes: ['talon', 'talon', 'shrike', 'shrike'], ships: ['carrier'], text: 'Clear the patrol' },
      { goal: 'ship', foes: ['talon', 'shrike', 'mauler'], say: [[R, 'Shield domes on top. Then straight in through the front door.'], [B, 'Has anyone measured the door?']], text: 'Destroy the carrier', core: [[R, 'Reactor is in the ceiling of the flight deck. Hit it, and do not stop flying.']] },
    ],
    win: [[B, 'I flew through a ship. INSIDE a ship. I\'m telling everyone.'], [A, 'You are becoming expensive, Captain Sorrel.'], [M, 'Let me have them, Admiral.'], [R, 'I know that voice.']],
  },
  {
    id: 's7', gift: 'vesper', title: 'Vesper', place: 'moons', sky: 'pale', seed: 63, time: 290, brief: 'Vesper flew with Vane once, and was the best pilot the Lantern Fleet ever had. Now the Dominion pays her. She is waiting among the broken moons, and she asked for you by name.',
    open: [[M, 'Candle flight. Still keeping the lights on, Vane?'], [R, 'You used to.'], [M, 'I got tired of the dark winning. So I joined it. Send me the new one.']],
    stages: [
      { goal: 'air', foes: ['warden', 'talon', 'talon'], text: 'Break through her squadron' },
      { goal: 'air', foes: ['warden', 'warden', 'shrike', 'shrike'], say: [[M, 'Better. You waste less than Vane did.'], [J, 'Is she grading us?']], text: 'Break through her squadron' },
      { goal: 'ace', foes: ['vesper', 'talon', 'talon'], must: ['vesper'], say: [[M, 'All right, Spark. My turn.'], [O, 'Shields first. She has a strong one.']], text: 'Defeat Vesper' },
    ],
    win: [[M, 'There it is. That\'s how we used to fly.'], [R, 'Come home, Vesper.'], [M, 'Listen to me. The Snuffer fires in two days. Its generators... four of them...'], [O, 'All ships, we move now.']],
  },
  {
    id: 's8', gift: 'aegis', title: 'Hold the Hearth', place: 'open', sky: 'teal', seed: 71, time: 420, brief: 'Admiral Crane has found the Hearth. Stop the torpedoes before they reach her, then do what nobody in the fleet has ever done: bring down a dreadnought.',
    open: [[O, 'Torpedoes, all of them for us. Candle, please.'], [B, 'She said please. We\'re in trouble.'], [A, 'Captain Sorrel. I will make this quick.']],
    stages: [
      { goal: 'defend', salvos: [4, 5, 5], spare: 4, want: 2, pool: ['shrike', 'talon'], text: 'Shoot down the torpedoes' },
      { goal: 'ship', ships: ['dreadnought'], foes: ['talon', 'talon', 'shrike', 'shrike'], say: [[J, 'What... what is that?'], [R, 'That\'s a dreadnought.'], [O, 'Two shield domes, on top of the ribs. Then hurt it wherever you can. Then its reactor, underneath.'], [Q, 'Clans, with me! Keep those fighters busy!']], text: 'Destroy the dreadnought', core: [[O, 'Its reactor shield is down! Underneath, Spark! Fly underneath!'], [A, 'That is not possible.']] },
    ],
    win: [[J, 'It broke in HALF.'], [B, 'We broke it in half!'], [O, 'All ships, form up on the Hearth. We\'re going to the Snuffer.']],
  },
  {
    id: 's9', gift: 'shard', title: 'The Snuffer', place: 'forge', sky: 'rose', seed: 86, time: 360, brief: 'Every four hours the Snuffer drinks from this star. Burst its four shield generators, open the heart of the station, and light it up.',
    open: [[O, 'Four generators around the ring, just as Vesper said. Break them all and the core opens.'], [Q, 'That thing ate my sun. I want the last shot.'], [B, 'Get in line.']],
    stages: [
      { goal: 'air', foes: ['warden', 'talon', 'talon', 'shrike'], ships: ['station'], text: 'Clear a way in' },
      { goal: 'ship', foes: ['warden', 'talon', 'shrike', 'shrike'], say: [[C, 'They are at the station! All squadrons to the station!'], [R, 'In between the arms. The guns can\'t turn that fast.']], text: 'Destroy the Snuffer', core: [[O, 'The core is open! Fly into the ring and hit it!']] },
    ],
    win: [[J, 'The star... it\'s getting brighter.'], [O, 'It\'s breathing again. Oh, well done. Well done, all of you.'], [N, 'All ships. This is the flagship Nightfall. Burn everything.']],
  },
  {
    id: 's10', gift: 'night', title: 'Red Nova', place: 'orbit', sky: 'ember', nova: 1, seed: 97, time: 460, brief: 'The Nightfall is over Halden with everything the Dominion has left. Break her shield, cut her systems, then fly in between her horns and set free the light she stole.',
    open: [[O, 'All ships, all pilots. This is the last one. Lanterns lit.'], [R, 'Lanterns lit.'], [J, 'Lanterns lit!'], [B, 'Lit. Very lit.'], [Q, 'You people are strange. Lanterns lit.']],
    stages: [
      { goal: 'air', foes: ['talon', 'talon', 'warden', 'shrike', 'shrike'], ships: ['titan'], text: 'Break through the fighters' },
      { goal: 'ship', foes: ['warden', 'warden', 'talon', 'talon'], say: [[A, 'So this is Spark. You have cost me a great deal of money.'], [O, 'Four domes, Spark. Then whatever you like.']], text: 'Bring down the Nightfall', core: [[O, 'There it is. The light she took from Halden, right between her horns. Go and let it out!'], [A, 'Turn the guns inward! All of them!'], [R, 'In from the front, Spark, and turn away early. That ring is not soft.']] },
    ],
    win: [[A, 'I would have made it all so quiet...'], [O, 'Nightfall is down! She\'s down! It\'s over!'], [T, 'Marigold here. The whole of Halden has its lamps on. You can see it from orbit.'], [J, 'I\'m not crying. It\'s the smoke.'], [B, 'There\'s no smoke in here, Moth.'], [O, 'Candle flight, come home.']],
  },
];

// ---------------------------------------------------------------- Seven Jumps: a run of random battles
export const RUN_LEN = 7;
const rep = (t, n) => Array(n).fill(t), pick = (l) => l[(Math.random() * l.length) | 0], shuffle = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
// n fighters for a battle at step l: the further you get, the better they are.
const dom = (n, l) => Array.from({ length: n }, () => { const r = Math.random() * 3 + l; return l > 1.5 && Math.random() < .14 ? 'mauler' : r > 5.6 ? 'warden' : r > 2.9 ? 'talon' : 'shrike'; }), clan = (n, l) => Array.from({ length: n }, () => (Math.random() < .42 + l * .04 ? 'brute' : 'locust'));
const ANY = ['open', 'belt', 'rings', 'cloud', 'orbit', 'wrecks', 'cluster', 'forge', 'hole', 'moons'], WIDE = ['open', 'cloud', 'orbit', 'rings', 'moons', 'forge', 'hole'];
export const KINDS = {
  dogfight: { name: 'Dogfight', about: 'Shoot down every fighter.', places: ANY, time: 190, stages: (l) => [{ goal: 'air', foes: dom(4 + (l > 1), l), text: 'Shoot them all down' }, { goal: 'air', foes: dom(4 + (l > 2) + (l > 4), l + 1), text: 'Shoot them all down' }] },
  raiders: { name: 'Raider nest', about: 'The clans, their fighters and their hulk.', places: ['belt', 'wrecks', 'cluster', 'rings', 'cloud'], time: 260, pay: 1.2, stages: (l) => [{ goal: 'air', foes: clan(5 + (l > 2), l), text: 'Shoot down the raiders' }, { goal: 'ship', ships: ['hulk'], foes: clan(3 + (l > 3), l), text: 'Break the raider hulk' }] },
  frigate: { name: 'Frigate hunt', about: 'Break its shield, its engines, then its reactor.', places: ANY, time: 250, stages: (l) => [{ goal: 'ship', ships: ['frigate'], foes: dom(3 + (l > 2), l), text: 'Destroy the frigate' }] },
  blockade: { name: 'Blockade', about: 'Corvettes across the road. Clear them.', places: ANY, time: 250, stages: (l) => [{ goal: 'ship', ships: rep('corvette', 2), foes: dom(2 + (l > 1), l), text: 'Destroy the corvettes' }].concat(l > 2 ? [{ goal: 'ship', ships: ['corvette'], foes: dom(3, l), text: 'Destroy the last corvette' }] : []) },
  carrier: { name: 'Carrier strike', about: 'Fly through the ship and burn it from inside.', places: WIDE, from: 2, time: 300, pay: 1.4, stages: (l) => [{ goal: 'ship', ships: ['carrier'], foes: dom(4, l), text: 'Destroy the carrier' }] },
  raid: { name: 'Shipyard raid', about: 'Burn the fuel depots before they scramble.', places: ['yard'], time: 230, stages: (l) => [{ goal: 'raid', pods: 6 + (l > 2), guns: 3 + (l > 1) + (l > 4), foes: dom(2, l), scramble: 26 - l * 2, pool: dom(6, l), text: 'Burn the fuel depots' }] },
  escort: { name: 'Guard the freighter', about: 'Keep the fighters off a freighter until it jumps.', places: ['rings', 'belt', 'moons', 'open', 'orbit', 'cluster'], from: 1, pay: .9, fail: ['The Marigold is gone', 'Hit any fighter that chases the freighter, and it will turn on you instead.'], stages: (l) => [{ goal: 'escort', time: 88, hp: 520, want: 3 + (l > 4), pool: dom(8, l), text: 'Protect the freighter' }] },
  defend: { name: 'Torpedo run', about: 'Shoot down torpedoes before they hit the Hearth.', places: WIDE, from: 1, pay: 1, fail: ['The Hearth was hit too often', 'Fly out to meet each group, and use your lasers when the torpedoes are close together.'], stages: (l) => [{ goal: 'defend', salvos: l > 3 ? [4, 5, 6, 6] : l > 1 ? [4, 5, 5] : [3, 4, 5], spare: 3, want: 2 + (l > 2), pool: dom(6, l), text: 'Shoot down the torpedoes' }] },
  hold: { name: 'Hold the line', about: 'They keep coming. Last until the fleet arrives.', places: ANY, pay: .8, stages: (l) => [{ goal: 'hold', time: 72 + l * 3, want: 3 + (l > 2) + (l > 4), pool: dom(8, l), text: 'Stay alive' }] },
  chase: { name: 'Courier', about: 'Catch a fast courier before it jumps.', places: ['open', 'belt', 'rings', 'moons', 'cluster', 'cloud'], from: 1, time: 100, fail: ['It got away', 'Fly at full speed, and use blue ion lasers or a torpedo on its shield.'], stages: (l) => [{ goal: 'chase', foes: ['courier'].concat(dom(2 + (l > 2), l)), must: ['courier'], text: 'Catch the courier' }] },
  ace: { name: 'Ace duel', about: 'A Dominion ace and escorts. Pays double.', places: ANY, from: 3, time: 230, pay: 2, stages: (l) => [{ goal: 'air', foes: dom(3, l), text: 'Clear the escort' }, { goal: 'ace', foes: ['vesper'].concat(dom(l > 4 ? 2 : 1, l)), must: ['vesper'], text: 'Shoot down the ace' }] },
};
const final = (l) => { const k = pick(['dreadnought', 'titan', 'station']); return { ...{ dreadnought: { title: 'Dreadnought', text: 'Destroy the dreadnought', brief: 'A dreadnought and everything around it. Win this and you win the run.' }, titan: { title: 'The Nightfall', text: 'Bring down the flagship', brief: 'The Dominion flagship. Domes, systems, then the stolen light between her horns. Win this and you win the run.' }, station: { title: 'The Snuffer', text: 'Destroy the station', brief: 'Four generators, then the heart of the station. Win this and you win the run.' } }[k], k }; };
// About one route in three has a twist, and pays for it with a better reward.
export const TWISTS = { alone: { text: 'No wingmen' }, vets: { text: 'Veteran pilots' }, light: { text: 'Half missiles', not: ['frigate', 'carrier'] }, mines: { text: 'Minefield', not: ['raid'] }, hurry: { text: 'Less time', not: ['hold', 'escort', 'defend'] }, hunted: { text: 'Hunted by an ace', from: 2, not: ['ace', 'escort', 'hold'] } };
export const PRIZES = { rare: '+ rare card', two: '+ 2 upgrades', fix: '+ full repair', rolls: '+ 2 swaps', cash: '+ 2x credits', part: '+ ship part' };
const roll = () => ({ seed: 1 + ((Math.random() * 1e6) | 0) });
export function sortie(kind, place, step, twist, prize) {
  const K = KINDS[kind], stages = K.stages(step), m = { id: 'run', kind, title: K.name, place, ...roll(), time: K.time || 200 + step * 5, brief: K.about, pay: (K.pay || 1) * (prize === 'cash' ? 2 : 1), level: step, stages, fail: K.fail };
  if (twist) { m.twist = { id: twist, text: TWISTS[twist].text }; m.prize = prize; if (twist === 'vets') m.level += 2.5; if (twist === 'hurry') m.time = Math.round(m.time * .75); } return m;
}
export const finale = (step) => { const f = final(step); return { id: 'run', kind: 'final', title: f.title, place: pick(f.k === 'station' ? ['forge', 'hole', 'cloud'] : ['open', 'orbit', 'cloud', 'hole', 'moons']), ...roll(), time: 400, brief: f.brief, pay: 3, level: step, stages: [{ goal: 'ship', ships: [f.k], foes: dom(4, step), text: f.text }] }; };
export function routes(step, seen = [], done = []) {   // three different battles in three different places, away from the last few kinds and places
  if (step >= RUN_LEN - 1) return [finale(step)];
  const pool = shuffle(Object.keys(KINDS).filter((k) => step >= (KINDS[k].from || 0))), kinds = [...pool.filter((k) => !done.includes(k)), ...pool.filter((k) => done.includes(k))].slice(0, 3), prizes = shuffle(Object.keys(PRIZES)), twists = shuffle(Object.keys(TWISTS)), used = new Set(); let n = 0;
  return kinds.map((k) => { const free = shuffle(KINDS[k].places.filter((p) => !used.has(p))), place = free.find((p) => !seen.includes(p)) || free[0] || KINDS[k].places[0]; used.add(place); let tw = null; if (step > 0 && n < 2 && Math.random() < .38) { tw = twists.find((t) => !(TWISTS[t].not || []).includes(k) && step >= (TWISTS[t].from || 0)); if (tw) { twists.splice(twists.indexOf(tw), 1); n++; } } return sortie(k, place, step, tw, tw && prizes.pop()); });
}
export const kinds = () => Object.keys(KINDS);
