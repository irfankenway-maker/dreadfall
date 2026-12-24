// The Great Battles: long fights in several acts, open from the start. Every act is a small mission with its own scene, and a checkpoint stands between two acts.
// Coordinates: you fly towards -z, x is to the right, y is up. Ships are put on the stage by `scene(g, q)`, q = picture quality 0..2.
const O = 'Sorrel', J = 'Moth', B = 'Kettle', R = 'Vane', LV = 'Long Vigil', DC = 'Dominion Control', NJ = 'Nightjar', T9 = 'Cutter Nine';
const DOM = ['halo', 'thorn', 'halo', 'manta'], HARD = ['thorn', 'warden', 'halo', 'manta', 'thorn'];
const duelAll = (g, A, E) => { for (const a of A) for (const e of E) g.duel(a, e); };
// Far lines of both fleets, for the size of it all. They shoot, but nobody can reach them.
const lines = (g, q, z = 0) => { const l = [g.put('beacon', 'ally', [3300, 420, z - 900], .15, { friend: true, far: true, sail: 0 }), g.put('vigil', 'ally', [3900, -160, z + 900], .1, { friend: true, far: true, sail: 0 })], e = [g.put('bastion', 'foe', [-3500, 260, z - 700], Math.PI - .1, { far: true, sail: 0 }), g.put('frigate', 'foe', [-3000, -260, z + 600], Math.PI, { far: true, sail: 0 })]; if (q) { e.push(g.put('bastion', 'foe', [-1500, 560, z - 5200], 2.5, { far: true, sail: 0 })); l.push(g.put('hearth', 'ally', [2300, 640, z - 4300], -.5, { friend: true, far: true, sail: 0 })); } if (q > 1) e.push(g.put('corvette', 'foe', [-2700, 520, z + 1500], 3, { far: true, sail: 0 })); duelAll(g, l, e); return [l, e]; };

const SIEGE = {
  id: 'siege', name: 'The Siege of Ovandis', where: 'Above the storm world Ovandis', col: ['#2f6fb0', '#9fd6ff', '#ffb25a'], long: 'About 12 minutes', gift: 'vigillamp', seed: 41, place: 'orbit',
  brief: 'The Dominion wants Ovandis, and it has sent every ship it can spare. So have we. Two fleets lie side by side with their guns out, and the only way through is down the middle.',
  acts: [
    { title: 'Between the walls', sky: 'azure', arena: 6400, roof: 900, start: [0, 260, 4900, 0, -.05], time: 330, level: .6,
      scene(g, q) {
        const E = [g.stand('w1', 'bastion', 'foe', [-560, 10, 3300], Math.PI + .06), g.stand('w2', 'bastion', 'foe', [-600, 150, 1300], Math.PI - .05), g.stand('w3', 'bastion', 'foe', [-150, -40, -2750], Math.PI * .5 + .25, { name: 'Iron Litany', crew: true, bare: true })], A = [g.stand('lv', 'vigil', 'ally', [620, -60, 2500], .04), g.stand('a2', 'hearth', 'ally', [640, 120, 500], -.05)]; for (const S of E.slice(0, 2)) S.lance = [40, 5, 20];
        if (q) { E.push(g.stand('w4', 'frigate', 'foe', [-420, -260, 2300], Math.PI)); A.push(g.stand('a3', 'beacon', 'ally', [430, 300, 3700], .1), g.stand('a4', 'runner', 'ally', [360, -250, 1400], 0)); E[3].lance = [0, 0, -190]; } if (q > 1) E.push(g.stand('w5', 'corvette', 'foe', [-380, 300, 400], Math.PI)); g.hearth = A[0]; duelAll(g, A, E.filter((x) => x.tag !== 'w3')); lines(g, q, -600);
      },
      open: [[O, 'All wings, the lantern is lit. Both fleets are in range of each other.'], [B, 'There are walls on the left. Flying walls. With guns on.'], [O, 'You are going between them. Stay out of the red lines and do not stop.']],
      stages: [
        { goal: 'gates', text: 'Follow the rings between the fleets', list: [[0, 200, 4100, 105], [-130, 70, 3300, 95], [130, -90, 2500, 95], [-60, 80, 1700, 90], [120, 200, 850, 90], [-150, -40, 0, 90], [60, 40, -850, 100]], pool: ['halo', 'halo', 'thorn'], want: 2, gap: 8, lances: { every: 6.5 } },
        { goal: 'parts', on: ['w3'], type: ['battery'], n: 5, text: 'Break the siege guns of the Iron Litany', lances: null, pool: DOM, want: 1, say: [[O, 'That is the Iron Litany across the lane. Her siege guns are pointed at our transports.'], [R, 'Then we unpoint them.']] },
        { goal: 'air', text: 'Clear the lane', foes: ['thorn', 'halo', 'thorn', 'manta', 'halo', 'thorn', 'manta'], say: [[DC, 'Iron Litany is falling back. All fighters, close the gap.'], [J, 'Falling back! Did you hear that? We made a wall fall back!']] },
      ],
      win: [[O, 'The lane is open. The transports are moving.']] },
    { title: 'The Long Vigil', sky: 'teal', arena: 2800, roof: 950, start: [260, 60, 1500, .1, 0], time: 330, level: .8,
      scene(g, q) { const F = g.stand('lv', 'vigil', 'ally', [-60, -40, 820], .25, { name: LV }); g.hearth = F; const [l, e] = lines(g, q, 0); g.duel(F, e[0]); if (q) { const S = g.stand('w2', 'bastion', 'foe', [-1500, 180, -900], 2.2); g.duel(F, S); } },
      open: [[LV, 'This is the Long Vigil. Our point defence is gone. We count torpedoes.'], [O, 'Spark, that ship carries nine hundred people. Be her point defence.']],
      stages: [
        { goal: 'defend', ward: 'lv', text: 'Shoot down the torpedoes', salvos: [2, 3, 3], spare: 2, pool: ['halo', 'thorn'], want: 2 },
        { goal: 'ship', ships: ['frigate', 'corvette'], foes: DOM, text: 'Destroy the torpedo ships', say: [[LV, 'Two torpedo ships are coming out of the smoke to finish it.'], [B, 'I would like to finish them first.']] },
        { goal: 'escort', name: T9, hp: 420, time: 46, want: 3, pool: ['thorn', 'halo', 'manta'], text: 'Guard the boarding cutter', say: [[T9, 'Cutter Nine away. Forty marines, two boxes of charges, one very nervous pilot.'], [J, 'Is the pilot you?'], [T9, 'The pilot is me.']] },
      ],
      win: [[LV, 'Long Vigil still burns. Thank you, Candle squadron.']] },
    { title: 'Through her heart', sky: 'gold', arena: 2800, roof: 950, start: [0, 120, 1900, 0, 0], time: 330, level: 1,
      scene(g, q) { const S = g.stand('nest', 'carrier', 'foe', [0, 20, -350], 2.95, { name: 'Mother of Hawks', crew: true }); S.vel.set(0, 0, 0); const [l, e] = lines(g, q, 0); g.hearth = l[1]; g.duel(l[0], S); if (q) g.duel(g.stand('b1', 'beacon', 'ally', [1100, -160, 300], -.6), S); },
      open: [[T9, 'We are inside the carrier. We are also stuck in the carrier.'], [O, 'Spark, take the charges in yourself. Break her shield, then fly in at the front door.'], [B, 'And out at the back. Please remember out at the back.']],
      stages: [
        { goal: 'parts', on: ['nest'], type: ['dome'], text: 'Destroy the shield domes', pool: ['halo', 'thorn', 'halo'], want: 3 },
        { goal: 'gates', on: 'nest', text: 'Fly through the hangar and drop the charges', list: [[0, 0, -620, 95], [0, 0, -380, 70], [0, 0, -130, 60], [0, 0, 120, 60], [0, 0, 480, 80]], pool: ['halo', 'thorn'], want: 2, run(g) { const S = g.tagged('nest'); S.hollow = true; for (const P of S.parts) if ((P.type === 'reactor' || P.type === 'hangar') && !P.dead) { g.drop(P); S.kill(P); } }, on_(g, i) { if (i > 1 && i < 4) g.charge(i); }, say: [[T9, 'Shield is down. The front door is the end without the fire coming out.']] },
        { goal: 'escort', name: T9, hp: 420, time: 42, want: 3, pool: ['halo', 'thorn', 'thorn'], text: 'Guard Cutter Nine on the way out', run(g) { const S = g.tagged('nest'); if (S && !S.dying && !S.dead) g.doom(S); }, say: [[T9, 'Charges set, marines aboard. Leaving through a window. Please keep everyone off us!'], [B, 'You brought your own window?']] },
        { goal: 'air', text: 'Finish her last fighters', foes: ['thorn', 'warden', 'thorn', 'halo', 'warden'], say: [[DC, 'Mother of Hawks is burning. Those fighters have nowhere to land.']] },
      ],
      win: [[J, 'You flew through a ship! Through it! Can I do the next one?'], [O, 'No.']] },
    { title: 'The falling giant', sky: 'ember', seed: 43, arena: 2800, roof: 950, start: [380, 160, 1500, .25, -.05], time: 330, level: 1.2,
      scene(g, q) { const F = g.stand('lv', 'vigil', 'ally', [0, 60, 100], .3, { name: LV, burning: true }); g.hearth = F; const [l, e] = lines(g, q, 0); if (q) g.duel(F, g.stand('w2', 'bastion', 'foe', [1300, 380, -1100], -2.3)); g.duel(F, e[0]); },
      open: [[LV, 'Engines are out. We have cables on us. Something is pulling us down into the air!'], [O, 'Tugs under her hull. Cut them loose, Spark, before she starts to burn.']],
      stages: [
        { goal: 'tugs', ward: 'lv', n: 6, time: 125, text: 'Destroy the tugs that drag her down', burn: .7, pool: ['thorn', 'halo', 'manta'], want: 3 },
        { goal: 'ace', foes: ['nightjar', 'thorn', 'thorn'], must: ['nightjar'], text: 'Beat the Nightjar', burn: .35, say: [[NJ, 'Six tugs. My tugs. I signed for those.'], [R, 'Dominion ace, green stripes. That one hunts squadron leaders.'], [NJ, 'Hello, squadron leader.']] },
      ],
      win: [[LV, 'Cables gone, engines lit. We are climbing. We are climbing!'], [NJ, 'Not bad. Not bad at all...']] },
    { title: 'The Iron Coronal', sky: 'dusk', seed: 47, arena: 3200, roof: 1100, start: [200, 240, 2300, .05, -.04], time: 480, level: 1.35,
      scene(g, q) { const S = g.stand('crown', 'crown', 'foe', [0, -20, -600], Math.PI - .32, { name: 'Iron Coronal', crew: true }); S.vel.set(0, 0, 0); S.lance = [0, 0, -330]; const F = g.stand('lv', 'vigil', 'ally', [1300, -220, 900], .9, { name: LV }); g.hearth = F; g.duel(F, S); const [l, e] = lines(g, q, 0); g.duel(l[0], S); g.duel(l[1], S); },
      open: [[DC, 'Iron Coronal to all ships. The crown is on the field. Nobody leaves.'], [B, 'It has spikes. Why does a ship need spikes?'], [O, 'So that you ask. Break the four domes on the ring, Spark. The whole fleet is behind you.']],
      stages: [
        { goal: 'parts', on: ['crown'], type: ['dome'], text: 'Destroy the domes on the ring', lances: { every: 9 }, pool: DOM, want: 3 },
        { goal: 'gates', on: 'crown', text: 'Fly through the crown', list: [[-160, 120, -1250, 100], [0, 118, -760, 90], [0, 128, -470, 70], [0, 250, -170, 80], [0, 380, 160, 100]], lances: null, pool: ['warden', 'thorn'], want: 2, run(g) { const S = g.tagged('crown'); S.up = false; g.phase(S); }, say: [[R, 'Her guns cannot turn inwards. The safest place out here is inside the crown.'], [J, 'That is the worst sentence I have ever heard. Let us do it!']] },
        { goal: 'ship', foes: HARD, lances: { every: 10 }, text: 'Bring down the Iron Coronal', core: [[O, 'Her reactor is open, right in the middle of the ring. End this.']], say: [[LV, 'All ships, all guns, on the Coronal. Follow Spark!']] },
      ],
      win: [[O, 'The crown is broken. Ovandis is free. Light every lantern we have.'], [J, 'All of them?'], [O, 'All of them, Moth.']] },
  ],
};

export const GREAT = [SIEGE];
// One act as a mission the game can fly.
export function act(id, i) { const G = GREAT.find((g) => g.id === id) || GREAT[0], A = G.acts[Math.min(i, G.acts.length - 1)]; return { place: G.place, seed: G.seed, keep: [], ...A, id: G.id, great: { id: G.id, act: i, of: G.acts.length, name: G.name, title: A.title } }; }
export const greatBy = (id) => GREAT.find((g) => g.id === id);
