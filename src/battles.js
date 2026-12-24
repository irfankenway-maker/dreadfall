// The Great Battles: long fights in several acts, open from the start. Every act is a small mission with its own scene, and a checkpoint stands between two acts.
// Coordinates: you fly towards -z, x is to the right, y is up. Ships are put on the stage by `scene(g, q)`, q = picture quality 0..2.
import { course, width, FIRE_Y } from './land.js';
import { Works, Spout, Stream, Pin, PINS, slider } from './mill.js';
import { V } from './math.js';
import { Gleaner, Buoy, Bones, Village } from './gleaner.js';
import { Wave, Flotsam, Twister, inWave, mid } from './wave.js';
import { SEA } from './shore.js';
import { Armada, Barrel } from './armada.js';
import { LOOMED } from './nightloom.js';
import { HUSH } from './icefield.js';
import { Euler } from 'three';
const O = 'Sorrel', J = 'Moth', B = 'Kettle', R = 'Vane', LV = 'Long Vigil', DC = 'Dominion Control', NJ = 'Nightjar', T9 = 'Cutter Nine', OV = 'Overseer', PIM = 'Auntie Pim', HM = 'Harbourmaster';
const DOM = ['halo', 'thorn', 'halo', 'manta'], HARD = ['thorn', 'warden', 'halo', 'manta', 'thorn'];
const duelAll = (g, A, E) => { for (const a of A) for (const e of E) g.duel(a, e); };
// Far lines of both fleets, for the size of it all. They shoot, but nobody can reach them. The Armada adds dozens more: they only cost a few draw calls.
const lines = (g, q, z = 0, o = {}) => { const l = [g.put('beacon', 'ally', [3300, 420, z - 900], .15, { friend: true, far: true, sail: 0 }), g.put('vigil', 'ally', [3900, -160, z + 900], .1, { friend: true, far: true, sail: 0 })], e = [g.put('bastion', 'foe', [-3500, 260, z - 700], Math.PI - .1, { far: true, sail: 0 }), g.put('frigate', 'foe', [-3000, -260, z + 600], Math.PI, { far: true, sail: 0 })]; duelAll(g, l, e); new Armada(g, { z, keep: [...l, ...e], ...o }); return [l, e]; };

const SIEGE = {
  id: 'siege', name: 'The Siege of Ovandis', where: 'Above the storm world Ovandis', col: ['#2f6fb0', '#9fd6ff', '#ffb25a'], long: 'About 12 minutes', gift: 'vigillamp', seed: 41, place: 'orbit',
  brief: 'The Dominion wants Ovandis, and it has sent every ship it can spare. So have we. Two fleets lie side by side with their guns out, and the only way through is down the middle.',
  acts: [
    { title: 'Between the walls', sky: 'azure', arena: 6400, roof: 900, start: [40, 260, 6000, 0, 0], time: 335, level: .6,
      scene(g, q) {
        const E = [g.stand('w1', 'bastion', 'foe', [-560, 10, 3300], Math.PI + .06), g.stand('w2', 'bastion', 'foe', [-600, 150, 1300], Math.PI - .05), g.stand('w3', 'bastion', 'foe', [-150, -40, -2750], Math.PI * .5 + .25, { name: 'Iron Litany', crew: true, bare: true })], A = [g.stand('lv', 'vigil', 'ally', [620, -60, 2500], .04), g.stand('a2', 'hearth', 'ally', [640, 120, 500], -.05)]; for (const S of E.slice(0, 2)) S.lance = [40, 5, 20];
        if (q) { E.push(g.stand('w4', 'frigate', 'foe', [-420, -260, 2300], Math.PI)); A.push(g.stand('a3', 'beacon', 'ally', [430, 300, 3700], .1), g.stand('a4', 'runner', 'ally', [360, -250, 1400], 0)); E[3].lance = [0, 0, -190]; } if (q > 1) E.push(g.stand('w5', 'corvette', 'foe', [-380, 300, 400], Math.PI)); g.hearth = A[0]; duelAll(g, A, E.filter((x) => x.tag !== 'w3')); lines(g, q, -600, { lane: 1500, seed: 3 }); new Barrel(g, 40, 260, 6150);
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
        { goal: 'ship', foes: HARD, mend: .4, lances: { every: 10 }, text: 'Bring down the Iron Coronal', core: [[O, 'Her reactor is open, right in the middle of the ring. End this.']], say: [[LV, 'All ships, all guns, on the Coronal. Follow Spark!']] },
      ],
      win: [[O, 'The crown is broken. Ovandis is free. Light every lantern we have.'], [J, 'All of them?'], [O, 'All of them, Moth.']] },
  ],
};

// ---- the Sunmill
const TILT = new Euler();
// Which way the gorge runs at z, and a spot in it: s to the side, y up.
const yawAt = (z) => Math.atan2(course(z + 20) - course(z - 20), 40), spot = (z, s = 0, y = 0) => [course(z) + s, y, z], GAP = 60;
// The gates, fire spouts, beams and watch guns along a piece of the gorge. [z, 'leaves' | 'shelves' | 'yoke' | 'fire' | 'gun', ...]
const furnishGorge = (g, q, list) => { g.sluices = []; for (const [z, what, s = 0, o = {}] of list) { if (what === 'yoke') { if (q) new Works(g, 'yoke', V(...spot(z, 0, -40)), { yaw: yawAt(z) }); } else if (what === 'fire') new Spout(g, course(z) + s, FIRE_Y, z, { ph: o.ph || 0, high: o.high || 300 }); else if (what === 'gun') { const x = course(z) + s * (width(z) + 46), y = g.land.h(x, z - g.land.z0); new Works(g, 'stack', V(x, y - 30, z), { yaw: yawAt(z) }); g.add('sentry', (d) => d.pos.set(x, y + 178, z), { must: false }); } else g.sluices.push(Object.assign(slider(g, what, V(...spot(z)), yawAt(z), { ph: s, ...o }), { z })); } };
const through = (g, z, r = GAP) => { const S = g.sluices.find((x) => Math.abs(x.z - z) < 5); return [...spot(z), r, S]; };
const UPPER = [[5500, 'yoke'], [5000, 'leaves', 0, { speed: .7, far: 50 }], [4720, 'gun', 1], [4560, 'gun', -1], [4620, 'fire', -55], [4470, 'fire', 60, { ph: 1.7 }], [4250, 'leaves', 2, { speed: .85 }], [3980, 'yoke'], [3780, 'gun', -1], [3320, 'gun', 1], [3690, 'fire', 0, { ph: .6 }], [3560, 'fire', -70, { ph: 1.6 }], [3440, 'fire', 70, { ph: 2.6 }], [3180, 'shelves', 1, { speed: .8, far: 34 }], [2900, 'yoke'], [2640, 'gun', 1], [2250, 'gun', -1], [1900, 'gun', 1], [2420, 'leaves', 3, { speed: 1 }], [2160, 'fire', -40, { ph: .4 }], [2010, 'fire', 50, { ph: 1.5 }], [1760, 'shelves', 0, { speed: 1, far: 34 }]];
const LOWER = [[-60, 'yoke'], [-420, 'leaves', 1, { speed: 1 }], [-650, 'gun', -1], [-1080, 'gun', 1], [-820, 'fire', 40, { ph: .3 }], [-960, 'fire', -50, { ph: 1.3 }], [-1100, 'fire', 0, { ph: 2.3 }], [-1360, 'shelves', 2, { speed: 1.1, far: 36 }], [-1620, 'gun', 1], [-2300, 'gun', -1], [-1900, 'leaves', 0, { speed: 1.1 }], [-2120, 'leaves', 2.8, { speed: 1.1 }], [-2400, 'fire', -60, { ph: .9 }], [-2520, 'fire', 60, { ph: 2.4 }], [-2780, 'shelves', 0, { speed: 1.2, far: 38 }], [-3000, 'gun', -1], [-3420, 'gun', 1], [-3260, 'leaves', 1, { speed: 1.25 }], [-3480, 'yoke'], [-3700, 'fire', 0, { ph: 1 }]];
const BACK = [[-3500, 'yoke'], [-3100, 'leaves', 0, { speed: .9, far: 34 }], [-2650, 'fire', -60, { ph: .2 }], [-2480, 'fire', 60, { ph: 1.6 }], [-2100, 'shelves', 1, { speed: .9, far: 32 }], [-1500, 'leaves', 2, { speed: 1 }], [-1050, 'fire', 0, { ph: .8 }], [-900, 'fire', -70, { ph: 2 }], [-460, 'shelves', 0, { speed: 1, far: 32 }], [1720, 'leaves', 1, { speed: 1 }], [2160, 'fire', 50, { ph: .5 }], [2300, 'fire', -50, { ph: 1.9 }], [2700, 'leaves', 2.4, { speed: 1.1 }], [3240, 'shelves', 1, { speed: 1.1, far: 34 }], [3560, 'yoke'], [3760, 'fire', 0, { ph: 1 }], [4240, 'leaves', 0, { speed: 1.2 }], [4640, 'yoke']];
const FALLS = [[0, -118, -1320], [-10, -40, -1560], [-120, 420, -2100], [-620, 1700, -3500], [-1700, 4200, -6400]];
// The wheel breaks what stands in its way.
const crush = (g) => { const W = g.roller; for (const S of g.sluices) if (!S.broken && (W.pos.z - S.home.z) * W.way > -300) { S.broken = S.ghost = true; S.g.visible = false; for (let i = 0; i < 4; i++) g.fx.boom(V(S.pos.x + (i - 1.5) * 90, -40 + i * 30, S.pos.z), 2.2); } };

const MILL = {
  id: 'mill', name: 'The Sunmill', where: 'The broken moon Karrow', col: ['#5a2f9a', '#ff9a3c', '#ffe2a0'], long: 'About 14 minutes', gift: 'sunspark', seed: 43, place: 'moons',
  brief: 'The Dominion is milking a star. A river of its fire runs down to the moon Karrow, through a gorge, and into a wheel taller than any ship. Every lamp in their fleet burns with it. Somebody should stop that wheel.',
  acts: [
    { title: 'The burning river', sky: 'dusk', arena: 2800, roof: 950, rocks: .35, keep: [[-620, 260, -900, 420], [60, 0, 60, 420], [600, -260, 1050, 420], [-1050, 580, -1800, 300], [-280, 130, -420, 260], [330, -130, 550, 260], [900, -600, 1750, 300]], start: [760, 240, 1750, .3, -.06], time: 380, level: .6,
      scene(g, q) { const R = (g.river = new Stream(g, [[-3600, 2300, -6400], [-1500, 900, -2700], [-620, 260, -900], [60, 0, 60], [600, -260, 1050], [1250, -1000, 2500], [1700, -3200, 4600]], 62)); [[-620, 260, -900], [60, 0, 60], [600, -260, 1050]].forEach((p, i) => { const t = R.way(V(...p)); g.stand('c' + i, 'collar', 'foe', p, Math.atan2(-t.x, -t.z), { pitch: Math.asin(t.y), crew: true, bare: true }); }); const [l, e] = lines(g, q, 0); g.hearth = l[0]; },
      open: [[O, 'There it is. A river of fire, a thousand miles long, and all of it stolen.'], [J, 'They put a tap on a star?'], [O, 'A tap, a pipe and a mill at the end. We start with the pipe.']],
      stages: [
        { goal: 'air', text: 'Clear the patrol', foes: ['halo', 'thorn', 'halo', 'halo', 'thorn', 'manta'] },
        { goal: 'parts', on: ['c0', 'c1', 'c2'], type: ['node'], text: 'Break the generators', pool: DOM, want: 2, tick(g, dt, G) { const n = G.list.filter((P) => P.dead).length; if (n !== G.was) { G.was = n; g.river.wild = n * 9; if (n === 3) g.onEvent('radio', [[OV, 'Who is shaking my river? I have a wheel to feed.'], [B, 'She sounds like my grandmother.']]); } }, say: [[O, 'Three collars hold the stream in line, and they feed the shield over the moon. Break the generators, top and bottom.'], [R, 'Do not touch the stream. It is still a star.']] },
        { goal: 'ship', ships: ['frigate'], foes: ['halo', 'halo', 'thorn'], mend: .35, text: 'Destroy the guard ship', say: [[OV, 'Guard ship, somebody is breaking my collars. Go and be a guard.']] },
      ],
      win: [[O, 'The shield over the gorge is down. Follow the fire, Spark. All the way to the wheel.']] },
    { title: 'Down the race', sky: 'dusk', place: 'open', rocks: 0, land: 'flume', arena: 7600, roof: 120, floor: 30, crowd: 0, start: [0, 250, 6500, 0, -.1], time: 330, level: .9,
      scene(g, q) { furnishGorge(g, q, [...UPPER, ...LOWER]); const W = (g.little = new Works(g, 'wheel', V(course(700), 62, 700), { scale: .42, turn: .5 })); W.tag = 'little'; new Works(g, 'frame', V(course(700), 62, 700), { scale: .42 }); new Pin(g, W, PINS[0]); new Stream(g, FALLS.map(([x, y, z]) => [x, y, z - 5300]), 60); },
      open: [[O, 'Down you go. Stay under the rim, their big guns cannot see you there.'], [B, 'Fire below, rock on both sides, doors that move. Lovely spot.'], [J, 'Bet I can touch the wall. No? No. Understood.']],
      stages: [
        { goal: 'gates', text: 'Follow the fire down the gorge', list: (g) => [[...spot(5650, 0, 90), 100], through(g, 5000), [...spot(4560, 0, 30), 80], through(g, 4250), [...spot(3800, 0, 10), 80], [...spot(3500, 10, 60), 80], through(g, 3180), [...spot(2800, 0, 10), 80], through(g, 2420), [...spot(2080, 0, 60), 80], through(g, 1760), [...spot(1380, 0, 60), 100]], pool: ['halo', 'halo', 'thorn'], on_(g, i) { if (i === 3) { g.G.want = 3; g.G.gap = 5; g.onEvent('radio', [[R, 'Fighters are dropping in behind you.'], [OV, 'No visitors in the race while the wheel is turning!']]); } } },
        { goal: 'shot', of: 'little', run(g) { g.roof = 420; }, text: 'Shoot the pin', pool: ['halo', 'halo'], want: 1, gap: 14, say: [[O, 'A small wheel. Good, you can practise. A bright pin holds it to its frame, up high, behind the sails.'], [O, 'Your seekers are loaded with sunshot. Line up, wait until the ring turns green, and fire.']], pinned(g, k, W) { W.w *= 2.4; W.tick = (dt, g, s) => { s.fall = (s.fall || 0) + dt; s.pos.y -= dt * s.fall * 60; s.ang += dt * s.fall * .6; if (s.fall > 1 && !s.off) { s.off = true; for (let i = 0; i < 5; i++) g.fx.boom(V(s.pos.x + (i - 2) * 70, FIRE_Y + 20, s.pos.z + 30), 2.6); } if (s.pos.y < -420) { s.ghost = true; s.g.visible = false; } }; } },
        { goal: 'gates', text: 'Fly on to the great wheel', run(g) { g.roof = 120; }, list: (g) => [[...spot(60, 0, 60), 100], through(g, -420), [...spot(-900, 0, 30), 80], through(g, -1360), through(g, -1900), through(g, -2120), [...spot(-2460, 0, 60), 80], through(g, -2780), through(g, -3260), [...spot(-3720, 0, 90), 80], [...spot(-4180, 0, 100), 110]], pool: ['thorn', 'halo', 'thorn'], want: 3, gap: 6, say: [[OV, 'You broke my little one! It was the first wheel I ever built!'], [J, 'She built it. Now I feel bad.'], [R, 'Feel bad later. Doors ahead.']] },
      ],
      win: [[B, 'I can see the wheel. I can see it, and I am still a mile away.']] },
    { title: 'The great wheel', sky: 'dusk', place: 'open', rocks: 0, land: 'flume', shift: 5300, arena: 1900, roof: 1000, floor: 60, crowd: 0, start: [0, 120, 1850, 0, .06], time: 360, level: 1.1,
      scene(g, q) { const W = (g.wheel = new Works(g, 'wheel', V(0, 300, 0), { turn: .3 })); W.lampAt = q ? [[0, 440, 60, 420, .55], [440, 0, 60, 420, .55], [-440, 0, 60, 420, .55], [0, -440, 60, 420, .55]] : null; new Works(g, 'frame', V(0, 300, 0)); for (const t of PINS) new Pin(g, W, t); new Stream(g, FALLS, 60); g.towers = [[-.75, 1], [.75, 1], [-2.1, 1], [2.1, 1]].map(([t]) => { const x = Math.sin(t) * 1150, z = Math.cos(t) * 1150, y = g.land.h(x, z - g.land.z0); new Works(g, 'stack', V(x, y - 40, z), { yaw: t }); return [x, y + 168, z]; }); },
      open: [[J, 'That is not a wheel. That is a building that goes round.'], [OV, 'Forty years I have kept her turning. Forty! Mind the paint.'], [O, 'Watch guns on the rim, Spark. Clear them first, then we talk about the wheel.']],
      stages: [
        { goal: 'air', foes: ['thorn', 'halo', 'warden', 'halo'], text: 'Clear the guns round the wheel', run(g) { for (const s of g.towers) g.add('sentry', (d) => d.pos.set(...s), { must: true }); } },
        { goal: 'shot', text: 'Shoot the three pins', pool: ['halo', 'thorn', 'halo'], want: 2, gap: 9, say: [[O, 'Three pins hold her to the frame: one on top, two below. Same as before. Wait for green, then fire.'], [B, 'She turns faster every time one goes. Just so you know. No pressure.']], pinned(g, k, W) { if (k === 1) g.onEvent('radio', [[OV, 'That was a load-bearing pin! Do you know how long that took me?'], [O, 'One. Two to go.']]); if (k === 2) g.onEvent('radio', [[J, 'She is wobbling! Is she meant to wobble?'], [OV, 'She is NOT meant to wobble!']]); W.tick = (dt, g, s) => { s.base.setFromEuler(TILT.set(Math.sin(s.t * 2.1) * .012 * k, Math.sin(s.t * 1.6) * .02 * k, 0)); }; } },
      ],
      win: [[OV, 'No. No, no, no. Come back here. Not that way!'], [B, 'Spark. The wheel is off its frame. It is rolling. It is rolling at us.']] },
    { title: 'The wheel comes loose', sky: 'dusk', place: 'open', rocks: 0, land: 'flume', arena: 8600, roof: 120, floor: 30, crowd: 0, start: [0, 60, -4180, Math.PI, 0], time: 240, level: 1.1,
      scene(g, q) { furnishGorge(g, q, BACK); const W = (g.roller = new Works(g, 'wheel', V(0, 360, -5080), { yaw: Math.PI / 2 })); W.way = 1; },
      open: [[O, 'Back the way you came! Full speed, and do not look behind you!'], [J, 'I looked behind me!']],
      stages: [
        { goal: 'gates', text: 'Outrun the wheel', run(g) { g.peek = 2.1; }, list: (g) => [[...spot(-3560, 0, 40), 90], through(g, -3100, 64), [...spot(-2560, 0, 30), 80], through(g, -2100, 64), through(g, -1500, 64), [...spot(-980, 0, 20), 80], through(g, -460, 64), [...spot(200, 0, 50), 110], [...spot(1000, 0, 50), 110]], tick(g, dt, G) { g.roll(dt, G); crush(g); } },
        { goal: 'gates', text: 'Outrun the wheel', list: (g) => [through(g, 1720, 64), [...spot(2230, 0, 70), 80], through(g, 2700, 64), through(g, 3240, 64), [...spot(3700, 0, 70), 80], through(g, 4240, 64), [...spot(4760, 0, 40), 90], [...spot(5400, 0, 120), 100], [...spot(6000, 0, 330), 120], [...spot(6600, 0, 620), 140]], run(g) { g.roof = 120; }, tick(g, dt, G) { if (g.ringI > 6) g.roof = 1100; G.t += 3 * (G.t < 3); g.roll(dt, G); crush(g); }, say: [[OV, 'Slow down, my girl! Slow down! Not you, pilot!'], [R, 'Half way. It is eating the doors behind you.']], on_(g, i) { if (i === 6) g.onEvent('radio', [[O, 'The mouth of the gorge is ahead. Pull up as soon as you see stars!']]); if (i === 9) { const W = g.roller; for (let k = 0; k < 9; k++) g.after(k * .16, () => { const t = k / 9 * 6.28; g.fx.boom(V(W.pos.x + Math.sin(t) * 60, W.pos.y + Math.cos(t) * 420, W.pos.z + Math.sin(t) * 420), 4); g.shake = Math.max(g.shake, .5); }); g.after(1.3, () => { W.ghost = true; W.g.visible = false; g.fx.boom(W.pos, 9); g.shake = 1; g.roller = null; }); } } },
      ],
      win: [[J, 'We are out! We are out! Where is the wheel?'], [B, 'In about nine thousand places.']] },
    { title: 'Last light', sky: 'gold', seed: 47, rocks: .5, arena: 3000, roof: 1000, start: [260, 160, 1900, .1, -.03], time: 580, level: .45,
      scene(g, q) { const R = (g.river = new Stream(g, [[-4600, 2100, -5200], [-2600, 900, -2900], [-1500, 380, -1500], [-1650, 60, 0], [-1250, -300, 1500], [-1900, -1100, 3300]], 62)); R.wild = 130; const [l, e] = lines(g, q, 0); g.hearth = l[0]; g.duel(l[1], e[0]); },
      open: [[O, 'The stream is loose. The star is taking its fire back.'], [R, 'Two tankers are running with whatever they could fill.'], [OV, 'That is forty years of work in those tanks! Leave them be!']],
      stages: [
        { goal: 'ship', ships: ['cistern', 'cistern'], foes: ['halo', 'thorn', 'halo'], text: 'Stop the tankers' },
        { goal: 'ace', foes: ['overseer', 'thorn', 'halo'], must: ['overseer'], mend: .35, text: 'Beat the Overseer', say: [[OV, 'Fine. I built the wheel, and I can fly, too. I will do this myself.'], [B, 'She really does sound like my grandmother.']] },
        { goal: 'ship', ships: ['dreadnought'], foes: DOM, mend: .7, soft: .62, dim: true, text: 'Destroy the Harvest Moon', core: [[O, 'Reactor is open. One more light to put out.']], say: [[DC, 'Harvest Moon here. The mill is lost. Take the lantern pilots with it.'], [O, 'Look at her. No mill, no light: half her guns are dark. Last one, Spark.']] },
      ],
      win: [[J, 'Look at the star! It is brighter!'], [O, 'It got its river back.'], [OV, 'Hm. It does look nice. I might build a smaller one.']] },
  ],
};

// ---- the Long Tide: a sea that goes out once a year, and comes back all at once
const cages = (g, l) => l.forEach(([x, z, gun]) => { g.add('cage', (d) => { d.pos.set(x, SEA + 20, z); d.fwd.set(0, 0, -1); }, { must: true }); if (gun) g.add('sentry', (d) => d.pos.set(x + 60, SEA + 74, z - 40), { must: true }); });
const chasers = (g, k) => { for (let i = 0; i < k; i++) g.add('halo', (d) => { const z = g.p.pos.z - 640 - i * 130; d.pos.set(...inWave(z, i ? .25 : -.25, .1)); d.fwd.set(0, 0, -1); d.vel.set(0, 0, -230); }, { must: false, extra: true }); };
const wall = (z, s = 0, u = 0, r = 78) => [...inWave(z, s, u), r];

const TIDE = {
  id: 'tide', name: 'The Long Tide', where: 'The sea world Ninemere', col: ['#1d6f7a', '#ffb88a', '#8affe0'], long: 'About 14 minutes', gift: 'moonpearl', seed: 45, place: 'shore',
  brief: 'Once a year the moon pulls the whole sea away from Ninemere, and the sand glows with lanterns. People light one lamp from each and leave them be. This year the Dominion has come to take them all, before the water returns.',
  acts: [
    { title: 'The sea goes out', loan: 'skimmer', solo: true, sky: 'ebb', land: 'shore', rocks: 0, crowd: 0, arena: 5200, roof: 170, start: [520, -84, 4500, .22, 0], time: 400, level: .5,
      ground: { seed: 4, stacks: 70, lights: 700, wide: 5600, keep: [[150, 2300, 380, 2500], [0, -700, 1100], [330, 2130, 260]], beds: [[0, -500, 900], [60, 1700, 700], [300, 3400, 700], [-1400, 400, 900]] },
      scene(g, q) { g.old = [new Bones(g, 210, 3180, .24, { seed: 7 }), new Bones(g, -120, 1230, -.2, { n: 7, seed: 12, side: -1 })]; new Village(g, 330, 2130, .5); new Gleaner(g, -120, -900, { tag: 'first', yaw: 2.4, path: [[500, -300], [200, -1300], [-600, -900]], hp: .42, eyes: 1, long: 18 }); for (const [x, z] of [[-260, -120], [330, -60], [560, -900], [-560, -1300]]) new Buoy(g, x, z); if (q) { new Gleaner(g, -2900, 300, { far: true, yaw: .4, s: 1.3 }); new Gleaner(g, 2700, -2300, { far: true, yaw: -1.2, s: 1.2 }); } },
      open: [[PIM, 'Mind the rocks, love. That skimmer is my sister\'s, and she counts the scratches.'], [O, 'Thank you for the loan, Auntie Pim.'], [J, 'Where did the sea go?'], [PIM, 'The moon has it. She gives it back tonight.']],
      stages: [
        { goal: 'gates', text: 'Ride out over the flats', list: (g) => { const [A, B] = g.old; return [[440, SEA + 44, 4010, 90], [...A.at(0, 74, 330), 70], [...A.at(0, 84, -40), 70], [...A.at(30, 70, -560), 80], [150, SEA + 30, 2180, 80], [60, SEA + 60, 1760, 80], [...B.at(0, 70, 270), 70], [...B.at(0, 72, -180), 70], [30, SEA + 40, 420, 90]]; }, on_(g, i) { if (i === 1) g.onEvent('radio', [[PIM, 'Straight through the old fellow\'s ribs. He does not mind.']]); if (i === 4) g.onEvent('radio', [[PIM, 'That is my house on the right. Wave!'], [J, 'I waved!']]); if (i === 6) g.onEvent('radio', [[O, 'Look at the sand. It is glowing.'], [PIM, 'Sea lanterns. One lamp lit from each, and then we leave them be. Yours came from here, too.']]); } },
        { goal: 'air', text: 'Clear the patrol', foes: ['halo', 'halo', 'thorn', 'halo'], say: [[HM, 'Good evening. This beach is closed for the harvest. Do leave by the nearest exit.'], [B, 'He is polite. I never trust polite.']] },
        { goal: 'cable', of: 'first', text: 'Stop the Gleaner', pool: ['halo', 'halo'], want: 1, gap: 14, run(g) { const M = g.herd.find((x) => x.tag === 'first'); if (M) M.down = (g) => g.onEvent('radio', [[PIM, 'Look at them go! All those lights, straight back to the water.'], [HM, 'That was Dominion property. I shall have to write this down.']]); }, say: [[J, 'What IS that thing?'], [PIM, 'A Gleaner. It rakes up everything that glows.'], [O, 'Lasers will not scratch that shell. Fly close to a storm buoy and your cable will hook it.'], [O, 'Then line up with the crown, wait for green, and throw it.']] },
      ],
      win: [[R, 'One down. I count three more, further out.'], [PIM, 'Then you had better hurry. She is getting restless, that moon.']] },
    { title: 'Storm on the sand', loan: 'skimmer', solo: true, sky: 'storm', land: 'shore', rocks: 0, crowd: 0, arena: 3000, roof: 200, start: [0, -70, 2500, 0, 0], time: 500, level: 1,
      ground: { seed: 9, stacks: 60, lights: 700, wide: 4800, keep: [[0, 2100, 420, 900], [-700, 300, 620], [820, -100, 620], [0, -1300, 640], [0, 100, 500], [1230, -750, 220], [-1260, 310, 220], [1500, 1500, 260], [-1700, -1700, 520]], beds: [[-700, 300, 700], [820, -100, 700], [0, -1300, 700]] },
      scene(g, q) { const loop = (x, z, r) => [[x + r, z], [x, z - r], [x - r, z], [x, z + r]]; new Gleaner(g, -700, 300, { yaw: -.6, hp: .46, path: loop(-700, 300, 260) }); new Gleaner(g, 820, -100, { yaw: 2, hp: .46, path: loop(820, -100, 260) }); new Gleaner(g, 0, -1300, { yaw: 3, hp: .46, path: loop(0, -1300, 280) }); for (const [x, z] of [[0, 1500], [-1200, 900], [260, 500], [1300, 500], [-300, -400], [560, -900], [-700, -1500], [-1500, -300]]) new Buoy(g, x, z); new Bones(g, -1700, -1700, .8, { seed: 5 }); new Village(g, 1500, 1500, 2, 8); if (q) new Gleaner(g, -3600, -1500, { far: true, yaw: 1.4, s: 1.3 }); },
      open: [[R, 'Weather coming in from the west.'], [PIM, 'Good. The buoys drink lightning. They will be nice and full.'], [B, 'And what do we drink?'], [O, 'Three Gleaners on the lantern beds, Spark. Same trick. Watch the rings on the sand, that is where it strikes.']],
      stages: [
        { goal: 'cable', storm: 7, text: 'Stop the Gleaners', pool: DOM, want: 2, gap: 9, run(g) { let n = 0; for (const M of g.herd) M.down = (g) => { n++; if (n === 1) g.onEvent('radio', [[HM, 'I say. Would you mind not doing that?'], [J, 'We would not mind!']]); if (n === 2) g.onEvent('radio', [[B, 'That is two. It smells like fish and thunder down there.']]); }; } },
        { goal: 'air', storm: 9, text: 'Break the cages', foes: ['thorn', 'halo', 'halo'], run(g) { cages(g, [[-1300, 260, 1], [-1220, 360], [1180, -700, 1], [1280, -800], [60, -1700]]); }, say: [[PIM, 'They have got lanterns in cages, the poor things. Would you mind, love?'], [R, 'Guns are watching them. Take the guns first.']] },
      ],
      win: [[HM, 'Well. You leave me no choice. I have sent for the old girl.'], [PIM, 'Oh no. Not her.']] },
    { title: 'Old Thirsty', loan: 'skimmer', solo: true, sky: 'storm', land: 'shore', rocks: 0, crowd: 0, arena: 2600, roof: 330, start: [0, -60, 2100, 0, .04], time: 440, level: 1.5,
      ground: { seed: 15, stacks: 44, lights: 800, wide: 4400, keep: [[0, 0, 1350], [0, 1700, 400, 700]], beds: [[0, 0, 1500]] },
      scene(g) { const M = new Gleaner(g, 0, -300, { tag: 'old', name: 'Old Thirsty', yaw: 2.6, s: 2.3, plates: 3, hp: 1, long: 15, v: 22, lance_: true, stamp: 11, path: [[500, 200], [200, -700], [-500, -500], [-400, 400]] }); g.oldGirl = M; new Bones(g, 1700, -700, 1.2, { seed: 9 }); },
      open: [[J, 'It is a hill. Why is the hill moving?'], [PIM, 'Old Thirsty. The first one they ever built. She has emptied the beds of four worlds.'], [HM, 'She is a lady of a certain age. Please be gentle.'], [O, 'Plates hold her crown shut. Hook one by its ring, then fly away and pull.']],
      stages: [
        { goal: 'tear', of: 'old', text: 'Pull off the plates', pool: ['halo', 'thorn'], want: 2, gap: 11, lances: { every: 6.5, last: 1.4 }, storm: 0 },
        { goal: 'cable', of: 'old', text: 'Break Old Thirsty', pool: ['thorn', 'halo', 'warden', 'halo'], want: 3, gap: 9, storm: 8, lances: { every: 7.5, last: 1.4 }, run(g) { for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283 + .4; new Buoy(g, Math.cos(t) * 1250, Math.sin(t) * 1250); } g.oldGirl.down = (g) => g.onEvent('radio', [[HM, 'Oh, you brutes. She had a name.'], [J, 'We know! We were shouting it!']]); }, say: [[O, 'Her crown is loose. The buoys are drifting in from the west.'], [B, 'Same trick, bigger snail.']] },
      ],
      win: [[PIM, 'Hush a moment. Hear that?'], [J, 'I do not hear anything.'], [PIM, 'That is what I mean. Even the birds have gone. It is coming, love. RUN.']] },
    { title: 'The sea comes back', loan: 'skimmer', solo: true, sky: 'ebb', land: 'shore', rocks: 0, crowd: 0, arena: 15000, roof: 120, start: [mid(12300), -30, 12300, 0, 0], time: 260, level: .9,
      ground: { seed: 21, lights: 0 },
      scene(g) { new Wave(g, 12730, -9200); const K = ['boat', 'pier', 'shell']; [10300, 9500, 8700, 7100, 6300, 5700, 4500, 3500, 3100, 1300, 700, -100, -1500, -2300, -2900, -4300, -5100, -5700].forEach((z, i) => new Flotsam(g, z, K[(i * 2 + (i >> 2)) % 3], { r: 30 })); },
      open: [[O, 'Spark, the sea is right on top of you!'], [PIM, 'Do not climb it, you will never make it. Go in! Fly the pipe, all the way to the harbour!'], [R, 'INTO the wave?'], [PIM, 'It is how we all learn to drive.']],
      stages: [
        { goal: 'gates', text: 'Ride the wave', list: () => [wall(11500), wall(10800, .22, -.12), wall(10000, -.2, .1), wall(9200, .1, .24), wall(8300, -.24, -.14), wall(7500, .2, .1), wall(6700, 0, -.2)], tick(g, dt, G) { g.surge(dt, G); }, on_(g, i) { if (i === 2) g.onEvent('radio', [[J, 'There is a boat on the ceiling!'], [PIM, 'That is Tomas. He never ties his knots.']]); } },
        { goal: 'gates', text: 'Ride the wave', list: () => [wall(5900, .24, .1), wall(5000, -.22, -.1), wall(4100, .1, -.24), wall(3300, -.1, .24), wall(2400, .24, 0), wall(1600, -.24, .1), wall(800, .16, -.2), wall(0)], tick(g, dt, G) { g.surge(dt, G); }, run(g) { chasers(g, 2); }, on_(g, i) { if (i === 4) chasers(g, 2); if (i === 5) g.onEvent('radio', [[HM, 'Pilots, a little faster, please. I believe there is some weather behind you.']]); }, say: [[HM, 'Do follow that boat. Carefully, please.'], [R, 'Two of theirs flew in after you. Brave or silly, I cannot tell.']] },
        { goal: 'gates', text: 'Ride the wave', list: () => [wall(-900, -.2, .14), wall(-1800, .24, -.1), wall(-2700, -.1, -.24), wall(-3500, .2, .16), wall(-4400, -.24, 0), wall(-5300, .1, .2), wall(-6200, .2, -.1), wall(-7000, 0, .1, 84), [mid(-8000) + 90, SEA + 210, -8000, 100], [mid(-8000) + 260, SEA + 400, -8800, 120], [mid(-8000) + 420, SEA + 640, -9700, 130]], tick(g, dt, G) { if (g.ringI > 6) { g.roof = 900; if (g.land?.sea) g.land.sea.value = Math.min(1, g.land.sea.value + dt * .12); } g.surge(dt, G); }, on_(g, i) { if (i === 3) g.onEvent('radio', [[B, 'I can see the end of it! Nearly there!']]); if (i === 7) g.onEvent('radio', [[PIM, 'Now, love! Up over the top!']]); }, say: [[PIM, 'Halfway! You are doing lovely. Do not touch the sides.'], [J, 'She is so calm. Why is she so calm?']] },
      ],
      win: [[J, 'You drove through the SEA!'], [PIM, 'Not bad. My sister does it with her hat on.']] },
    { title: 'High water', sky: 'flood', land: 'shore', rocks: 0, seed: 49, arena: 3300, roof: 1250, start: [-300, 220, 2300, -.12, 0], time: 600, level: .7,
      ground: { seed: 27, sea: 1, stacks: 26, lights: 0, wide: 5200, keep: [[0, -700, 1100], [-300, 2300, 500]] },
      scene(g, q) { for (const [x, z] of [[-1500, 200], [1400, -300], [300, 1200], [-600, -2300]].slice(0, q ? 4 : 2)) new Twister(g, x, z, { r: 42, h: 1150 }); new Village(g, 1250, 1500, .4, 6); },
      open: [[O, 'Welcome back to your own ship, Spark. Same sky, a good deal more sea.'], [HM, 'I must insist on my lanterns. There are four drums of them on the Deep Basket, and she leaves at once.'], [PIM, 'Four drums! That is every light we have.'], [R, 'Waterspouts all over. Give them room.']],
      stages: [
        { goal: 'air', text: 'Clear the sky', foes: ['halo', 'thorn', 'manta', 'halo', 'thorn', 'warden'] },
        { goal: 'ace', text: 'Beat the Harbourmaster', foes: ['harbour', 'thorn', 'halo'], must: ['harbour'], say: [[HM, 'One moment. I am putting on my gloves.'], [HM, 'There. Good evening. I am afraid I shall have to shoot you down myself.']] },
        { goal: 'ship', ships: ['basket'], foes: DOM, mend: .5, dim: true, text: 'Destroy the Deep Basket', core: [[O, 'Reactor open, under the hull. Mind the waves.']], say: [[HM, 'Well flown. I am in a rather small boat now, but the Basket is still leaving.'], [O, 'The drums feed her shield. Break them, and let everybody out.']] },
      ],
      win: [[PIM, 'Look at that. Every light, back in the water.'], [PIM, 'Keep one, love. For the road.'], [HM, 'You will be hearing from me. By letter. Once it is dry.']] },
  ],
};

export const GREAT = [SIEGE, MILL, TIDE, LOOMED, HUSH];
// One act as a mission the game can fly.
export function act(id, i) { const G = GREAT.find((g) => g.id === id) || GREAT[0], A = G.acts[Math.min(i, G.acts.length - 1)]; return { place: G.place, seed: G.seed, keep: [], ...A, id: G.id, great: { id: G.id, act: i, of: G.acts.length, name: G.name, title: A.title } }; }
export const greatBy = (id) => GREAT.find((g) => g.id === id);
