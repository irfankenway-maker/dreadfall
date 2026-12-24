// The small ships of Red Nova. The Lantern Fleet builds with sails, booms and open frames, the Dominion with blades and hoops. Forward is -Z. Kit = the tools in ships.js.
import * as THREE from 'three';
import { loft, panel, blade, both, mirror, box, tube, ball, ringOf } from './geo.js';
const T3 = Math.PI * 2 / 3;

export const fighters = ({ rot, bubble, engineAt }) => ({
  // Swing-sail fighter: a pod in front of one tall lantern ring, with two long sails that lean forward and drop when it runs.
  lodestar() {
    const b = [loft([{ z: -8.2, y: -.3, w: .3, h: .22 }, { z: -6.8, y: -.12, w: 1.0, h: .7 }, { z: -3.6, y: .1, w: 1.45, h: 1.15 }, { z: .6, y: .1, w: 1.2, h: 1.1 }, { z: 4.4, y: 0, w: .8, h: .8 }], 'main', 10), bubble(-6, -1.4, .95, .86, .72), box(0, 1.2, .8, .7, .5, 3, 'second'), ringOf(2.3, .34, 4.4, 'second', 18), ringOf(2.3, .16, 5.0, 'accent', 18), loft([{ z: 2.6, w: .7, h: .7 }, { z: 4.6, w: 1.25, h: 1.25 }, { z: 6.6, w: .95, h: .95 }], 'metal', 12)];
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; b.push(rot(box(1.6, 0, 4.4, 1.2, .24, 1.2, 'main'), 0, 0, a)); } b.push(blade([0, 2.4, 3.4], [0, 2.4, 6], [0, 5.4, 5.4], [0, 5.4, 6.8], .14, 'main', [1, 0, 0], .5), ...both(blade([.7, -.9, 1.4], [.7, -.9, 4.2], [2.3, -3.4, 3.4], [2.3, -3.4, 5], .14, 'second', [.8, .5, 0], .5)), ...both(box(1.35, -.2, -4.2, .3, .5, 3.6, 'accent')));
    const w = [panel([[2.0, .3, 2.4], [8.4, 1.0, -3.8], [9.4, 1.1, -2.2], [2.2, .3, 6]], .2, 'main'), panel([[6.2, .78, -1.3], [7.4, .9, -2.5], [8.1, .98, -.8], [6.8, .82, .5]], .26, 'accent'), tube(9.1, 1.08, -6.4, -1.4, .14, .26, 'metal', 7), tube(5.2, .3, -3.2, 1.6, .12, .22, 'metal', 6), box(9.1, 1.08, -1.6, .5, .5, 1.8, 'second')], l = w.map((g) => mirror(g));
    return { body: b, wings: [{ g: w, open: .2, shut: -.1 }, { g: l, open: -.2, shut: .1 }], eng: [[0, 0, 6.7, 1.05], [0, 2.3, 5.1, .3], [2, -1.15, 5.1, .3], [-2, -1.15, 5.1, .3]], guns: [[9.1, 2.8, -6.6], [-9.1, 2.8, -6.6], [5.2, 1.3, -3.4], [-5.2, 1.3, -3.4]], tips: [[9.2, 2.9, -1], [-9.2, 2.9, -1]], fire: '#ffb04a', eye: [0, 1.12, -3.8] };
  },
  // Feather racer: a long quill of a body under one high swept sail, with two thin canards. The engines sit one above the other.
  quill() {
    const b = [loft([{ z: -9.4, y: -.2, w: .06, h: .08 }, { z: -5, y: -.05, w: .55, h: .5 }, { z: -1, y: .1, w: .85, h: .95 }, { z: 3.6, y: .3, w: .6, h: 1.35 }, { z: 5.6, y: .3, w: .4, h: 1.2 }], 'main', 8), bubble(-4.2, .2, .58, .62, .72), blade([0, 1.2, 0], [0, 1.4, 5.2], [0, 6.4, 5.4], [0, 6.2, 8.6], .12, 'second', [1, 0, 0], .3), blade([0, 4.4, 3.7], [0, 4.4, 6.9], [0, 6.0, 5.1], [0, 5.9, 8.2], .17, 'accent', [1, 0, 0], .4)];
    b.push(...both(panel([[.6, -.1, 1.2], [4.6, -.7, 3.9], [5.4, -.8, 6.2], [.5, -.1, 4.6]], .13, 'main')), ...both(panel([[3.6, -.56, 3.4], [4.5, -.7, 4], [5.2, -.8, 6.0], [4.2, -.64, 5.8]], .18, 'accent')), ...both(panel([[.4, .1, -5.4], [2.6, .5, -4.2], [2.6, .5, -3.6], [.5, .1, -4.2]], .08, 'second')), ...both(tube(1.1, -.35, -5.2, 1.8, .1, .17, 'metal', 6)), ...both(blade([.4, -.8, 2.4], [.4, -.8, 5], [1.5, -2.7, 4.6], [1.5, -2.7, 6], .1, 'second', [.86, .5, 0], .5)));
    const e = []; engineAt(e, 0, 1.0, 5, .72, 3, 'second'); engineAt(e, 0, -.55, 5, .72, 3, 'second'); b.push(...e); return { body: b, eng: [[0, 1.0, 6.6, .56], [0, -.55, 6.6, .56]], guns: [[1.1, -.35, -5.4], [-1.1, -.35, -5.4]], tips: [[5.3, -.8, 6], [-5.3, -.8, 6]], fire: '#9affd0', eye: [0, 1.1, -2.1] };
  },
  // Beetle bomber: a blunt shell on stub wings with a great fan in each, four engines in a row and bombs under its belly.
  anvil() {
    const b = [loft([{ z: -7.2, y: -.2, w: 1.9, h: .8 }, { z: -6, y: 0, w: 2.7, h: 1.5 }, { z: -1, y: .2, w: 3.0, h: 1.9 }, { z: 4.6, y: .2, w: 2.6, h: 1.6 }, { z: 6.4, y: .2, w: 2.2, h: 1.2 }], 'main', 8), bubble(-6.6, -3, 1.5, .8, 1.15), box(0, 2.05, .8, 2.6, .5, 5, 'second'), box(0, 2.3, 3.4, 1, .8, 2, 'accent'), ball(0, 2.5, -.6, .7, 'metal', 1), tube(-.3, 2.7, -3.4, -.8, .1, .14, 'metal', 6), tube(.3, 2.7, -3.4, -.8, .1, .14, 'metal', 6)];
    const f = ringOf(2.1, .5, 0, 'main', 18).rotateX(Math.PI / 2).translate(5.4, .1, .6); b.push(...both(f), ...both(panel([[2.6, .1, -2.4], [4.2, .1, -2.6], [4.2, .1, 3.6], [2.4, .1, 4]], .5, 'main')), ...both(panel([[7.2, .1, -1.2], [9, -.1, 0], [9, -.1, 2.6], [7.2, .1, 2.4]], .3, 'accent')), ...both(ball(5.4, .1, .6, .55, 'accent', 1))); for (let i = 0; i < 5; i++) b.push(...both(rot(box(1, 0, 0, 1.8, .1, .5, 'metal'), 0, i / 5 * Math.PI * 2).translate(5.4, .1, .6)));
    for (const x of [1.1, 3.1]) for (const z of [-1.6, 1.8]) b.push(...both(loft([{ z: z - 1.5, y: -1.9, w: .1, h: .1 }, { z: z - .9, y: -1.9, w: .38, h: .38 }, { z: z + 1, y: -1.9, w: .38, h: .38 }], 'second', 7, x))); b.push(...both(tube(1.2, -.9, -10.4, -5.6, .22, .34, 'metal', 8)), ...both(blade([1.8, 1.4, 4], [1.8, 1.4, 6.4], [2.9, 3.6, 6], [2.9, 3.6, 7.6], .14, 'second', [.9, -.4, 0], .6)));
    const e = []; for (const x of [.8, 2.1]) engineAt(e, x, .2, 6, .68, 2.6, 'second'); b.push(...e.flatMap(both)); return { body: b, eng: [[.8, .2, 7.4, .54], [-.8, .2, 7.4, .54], [2.1, .2, 7.4, .54], [-2.1, .2, 7.4, .54]], guns: [[1.2, -.9, -10.6], [-1.2, -.9, -10.6]], turret: [0, 2.7, -3.4], tips: [[9, -.1, 1.2], [-9, -.1, 1.2]], fire: '#ff8a4a', eye: [0, 1.75, -4.6], lift: .4 };
  },
  // A long gun with a ship built round it: barrel in the middle, axe blade on one side, the pilot out on the other.
  halberd() {
    const b = [loft([{ z: -12.6, w: .62, h: .62 }, { z: -11.8, w: .85, h: .85 }, { z: -10.6, w: .62, h: .62 }, { z: -4, w: .7, h: .7 }, { z: -3.4, w: 1.25, h: 1.25 }, { z: 5.4, w: 1.2, h: 1.2 }, { z: 7, w: .8, h: .8 }], 'metal', 10), ringOf(.95, .2, -9, 'accent', 14), ringOf(.95, .2, -7.4, 'accent', 14), ringOf(.95, .2, -5.8, 'accent', 14), box(0, 1.35, 1.2, 1.3, .8, 6.4, 'second')];
    b.push(panel([[1.1, 0, -2.4], [6.4, 0, -7.6], [8.4, 0, -4.2], [8.9, 0, .6], [7.4, 0, 4.4], [1.1, 0, 3.4]], .3, 'main'), panel([[6.4, 0, -7.6], [8.4, 0, -4.2], [8.9, 0, .6], [7.4, 0, 4.4], [7.7, 0, .4], [7.1, 0, -3.8]], .42, 'accent'), box(4, .5, .2, 2.4, .7, 3.4, 'second'), tube(4.6, -.6, -8.4, -1, .16, .26, 'metal', 6), tube(3, -.6, -7, -1, .16, .26, 'metal', 6));
    b.push(loft([{ z: -5.6, y: .1, w: .5, h: .4 }, { z: -4.2, y: .15, w: 1.15, h: .95 }, { z: -.8, y: .2, w: 1.2, h: 1.1 }, { z: 2.8, y: .1, w: .6, h: .6 }], 'main', 9, -4.6), bubble(-4.9, -.6, .8, .78, .72, 'glass', -4.6), panel([[-3.6, .1, -1.6], [-1, .1, -1.8], [-1, .1, 2.6], [-3.8, .1, 1.6]], .28, 'main'), blade([-4.9, .9, .4], [-4.9, .9, 2.6], [-6, 3.6, 1.8], [-6, 3.6, 3.4], .13, 'second', [.93, .37, 0], .5), blade([-4.9, -.6, .4], [-4.9, -.6, 2.6], [-6, -3.0, 1.8], [-6, -3.0, 3.4], .13, 'second', [.93, -.37, 0], .5));
    const e = []; engineAt(e, 0, 0, 7, 1.05, 3, 'second'); engineAt(e, 3.6, 0, 4.4, .7, 3, 'second'); engineAt(e, -4.6, .1, 3.4, .5, 2.2, 'second'); b.push(...e); return { body: b, eng: [[0, 0, 8.6, .82], [3.6, 0, 6, .54], [-4.6, .1, 4.6, .38]], guns: [[0, 0, -12.8], [4.6, -.6, -8.6], [3, -.6, -7.2]], tips: [[8.8, 0, 2], [-6, 3.6, 3]], fire: '#58c8ff', eye: [-4.6, 1.2, -2.8] };
  },
  // Parasol patrol ship: three seats under one long wing on struts, two pods hanging from its ends and a slim tail.
  heron() {
    const b = [loft([{ z: -8.6, y: -1.0, w: .3, h: .3 }, { z: -7.2, y: -.9, w: 1.1, h: .9 }, { z: -3, y: -.7, w: 1.45, h: 1.25 }, { z: 2, y: -.6, w: 1.2, h: 1.1 }, { z: 6, y: -.2, w: .45, h: .5 }, { z: 11, y: .2, w: .2, h: .24 }], 'main', 10), bubble(-7.4, -4.6, .95, .66, -.3), bubble(-4.3, -1.6, .95, .72, .05), bubble(-1.3, 1.6, .85, .68, .05), box(0, -1.75, -1.6, 1, .5, 5, 'second')];
    b.push(panel([[-12, 3.3, -1], [12, 3.3, -1], [12, 3.3, 1.7], [-12, 3.3, 1.7]], .2, 'main'), ...both(panel([[8.4, 3.34, -1.02], [10.6, 3.34, -1.02], [10.6, 3.34, 1.72], [8.4, 3.34, 1.72]], .24, 'accent')), ...both(blade([.8, .2, -1.2], [.8, .2, .4], [2.6, 3.2, -.6], [2.6, 3.2, 1], .16, 'second', [.86, -.5, 0], .8)), ...both(blade([1.1, -.5, -.6], [1.1, -.5, .8], [7.6, 3.1, -.3], [7.6, 3.1, .9], .1, 'second', [.5, -.86, 0], .8)));
    const e = []; engineAt(e, 11.4, 2.0, .6, 1.0, 5.6, 'second'); e.push(loft([{ z: -4.6, y: 2.0, w: .2, h: .2 }, { z: -3.2, y: 2.0, w: .85, h: .85 }, { z: -2, y: 2.0, w: .98, h: .98 }], 'accent', 10, 11.4), tube(11.4, 1.0, -5.4, 1, .12, .18, 'metal', 6)); b.push(...e.flatMap(both), ...both(panel([[.2, .2, 9], [3.6, 1.4, 10], [3.6, 1.4, 11.4], [.2, .2, 11.2]], .1, 'main')), ball(0, -.4, 5.4, .8, 'glass', 1), tube(-.2, -.2, 6.4, 8.2, .09, .07, 'metal', 5), tube(.2, -.2, 6.4, 8.2, .09, .07, 'metal', 5));
    return { body: b, eng: [[11.4, 2.0, 3.6, .8], [-11.4, 2.0, 3.6, .8]], guns: [[11.4, 1.0, -5.6], [-11.4, 1.0, -5.6]], turret: [0, -.2, 8.2], tips: [[12, 3.3, 1.7], [-12, 3.3, 1.7]], fire: '#ffb86a', eye: [0, -.02, -6.1] };
  },
  // Mirror yacht: two polished hulls side by side, joined by an arch with the pilot at the top of it.
  mirador() {
    const hull = [loft([{ z: -10.6, y: -.8, w: .06, h: .08 }, { z: -6, y: -.8, w: .5, h: .62 }, { z: 0, y: -.8, w: .82, h: 1.0 }, { z: 5.4, y: -.8, w: .6, h: .8 }, { z: 9.6, y: -.7, w: .06, h: .5 }], 'metal', 12, 3.7), loft([{ z: -10.7, y: -.78, w: .07, h: .09 }, { z: -8, y: -.79, w: .36, h: .44 }, { z: -6.9, y: -.8, w: .46, h: .56 }], 'accent', 12, 3.7), box(3.7, .12, .6, .5, .2, 5.6, 'accent')];
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI / 2, c = (i + 1) / 6 * Math.PI / 2, P = (t, z) => [Math.cos(t) * 3.6, -.4 + Math.sin(t) * 2.5, z]; hull.push(panel([P(a, -1.4 + i * .1), P(c, -1.5 + i * .1), P(c, 2.6 - i * .12), P(a, 2.8 - i * .12)], .16, i % 2 ? 'main' : 'second')); }
    const b = [...hull.flatMap(both), loft([{ z: -5, y: 1.9, w: .1, h: .1 }, { z: -3, y: 2.1, w: .75, h: .55 }, { z: .4, y: 2.2, w: 1.0, h: .85 }, { z: 4.8, y: 2.1, w: .1, h: .1 }], 'main', 12), bubble(-3.4, .8, .7, .66, 2.6), ...both(blade([3.7, 0, 5], [3.7, 0, 8], [3.4, 2.6, 8.2], [3.4, 2.6, 9.6], .08, 'main', [1, 0, 0], .5))];
    return { body: b, eng: [[3.7, -.8, 6.2, .56], [-3.7, -.8, 6.2, .56]], guns: [[3.7, -.8, -10.8], [-3.7, -.8, -10.8]], tips: [[3.5, 2.6, 9.4], [-3.5, 2.6, 9.4]], fire: '#7ae0ff', eye: [0, 3.0, -1.5] };
  },
  // Clan crescent: one curved blade with its points forward and saw teeth along the inside, the pilot at the back of the curve.
  sickle() {
    const b = [loft([{ z: -1.4, y: .1, w: .5, h: .4 }, { z: .4, y: .15, w: 1.25, h: 1.0 }, { z: 4, y: .15, w: 1.35, h: 1.15 }, { z: 6.6, y: .1, w: .8, h: .75 }], 'main', 7), bubble(-.2, 3.8, .85, .78, .85), box(0, 1.2, 4.8, .8, .5, 2, 'accent')], P = (t, r) => [Math.sin(t) * r, .1 + Math.abs(Math.sin(t)) * .5, 3.4 - (1 - Math.cos(t)) * r * 1.25 + (r - 7) * .9];
    for (let i = 0; i < 7; i++) { const a = .1 + i * .29, c = a + .29, w0 = 2.3 * (1 - i / 8.2), w1 = 2.3 * (1 - (i + 1) / 8.2); b.push(...both(panel([P(a, 7 - w0), P(c, 7 - w1), P(c, 7), P(a, 7)], .22, i % 3 === 1 ? 'second' : 'main'))); if (i > 0 && i < 6) { const q = P(a + .1, 7 - w0), u = P(a + .24, 7 - w1), m = P(a + .2, 5.9 - w1); b.push(...both(panel([q, m, u], .1, 'accent'))); } }
    b.push(...both(tube(3.4, -.3, -4.4, 2.6, .15, .24, 'metal', 6)), ...both(blade([.7, .9, 4.4], [.7, .9, 6.4], [2.2, 3.2, 6.4], [2.2, 3.2, 7.8], .12, 'second', [.84, -.54, 0], .4))); const e = []; engineAt(e, .85, .1, 6.6, .66, 2.8, 'second'); b.push(...e.flatMap(both));
    return { body: b, eng: [[.85, .1, 8.1, .52], [-.85, .1, 8.1, .52]], guns: [[3.4, -.3, -4.6], [-3.4, -.3, -4.6]], tips: [[6.6, .6, -4.4], [-6.6, .6, -4.4]], fire: '#58a8ff', eye: [0, 1.35, 1.5] };
  },
  // ---- the Dominion. Shrike: a fighter built inside its own wing, a hoop of armour with the pilot slung in the middle.
  shrike() {
    const b = [loft([{ z: -4.6, w: .3, h: .24 }, { z: -3, w: .95, h: .8 }, { z: .6, w: 1.15, h: 1 }, { z: 3.4, w: .6, h: .55 }], 'main', 8), loft([{ z: -4.1, y: .2, w: .3, h: .22 }, { z: -2.6, y: .52, w: .62, h: .5 }, { z: -.6, y: .74, w: .5, h: .4 }], 'glass', 8)], N = 14, R = 4.6;
    for (let i = 0; i < N; i++) { if (i === 3 || i === 4) continue; const a = i / N * Math.PI * 2, c = (r, z, d) => [Math.cos(a + d) * r, Math.sin(a + d) * r, z], w = Math.PI / N; b.push(panel([c(R, -1.9, -w), c(R, -1.9, w), c(R - .35, 2.5, w), c(R - .35, 2.5, -w)], .24, i % 2 ? 'main' : 'second')); }
    for (const a of [-.52, Math.PI + .52, -Math.PI / 2]) b.push(rot(panel([[.8, 0, -1], [4.3, 0, -.6], [4.3, 0, 1.2], [.8, 0, 1.8]], .16, 'accent'), 0, 0, a)); b.push(...both(tube(3.6, 2.9, -4.6, 1.2, .16, .26, 'metal', 6)), ...both(box(3.6, 2.9, 1.2, .7, .7, 2, 'second')));
    return { body: b, eng: [[1.9, -4.0, 2.7, .42], [-1.9, -4.0, 2.7, .42], [0, 0, 3.4, .42]], guns: [[3.6, 2.9, -4.8], [-3.6, 2.9, -4.8]], tips: [[4.3, 0, 2.5], [-4.3, 0, 2.5]], fire: '#6ab0ff', eye: [0, 1.0, -2.3] };
  },
  // Talon: a dart with three long blades set round a needle, like the head of a thistle.
  talon() {
    const b = [loft([{ z: -9.5, w: .08, h: .08 }, { z: -5.5, w: .42, h: .42 }, { z: -1, w: .85, h: .95 }, { z: 3.2, w: .95, h: .95 }, { z: 5.4, w: .6, h: .6 }], 'main', 6), loft([{ z: -5.2, y: .32, w: .1, h: .1 }, { z: -3.2, y: .62, w: .34, h: .32 }, { z: -.8, y: .8, w: .3, h: .24 }], 'glass', 6), ringOf(1.05, .22, 3.4, 'second', 12)];
    for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * T3; b.push(rot(panel([[.5, 0, -1.8], [1.6, 0, -.2], [5.2, 0, 4.4], [5.6, 0, 8.2], [2.6, 0, 4.6], [.7, 0, 4.8]], .1, 'main'), 0, 0, a), rot(panel([[2.0, 0, .9], [2.7, 0, 1.6], [4.9, 0, 5.4], [3.3, 0, 4.6]], .15, 'accent'), 0, 0, a), rot(tube(1.6, 0, -4.8, .4, .07, .13, 'metal', 5), 0, 0, a)); }
    return { body: b, eng: [[0, 0, 5.5, .62]], guns: [[0, 1.6, -5], [1.4, -.8, -5], [-1.4, -.8, -5]], tips: [[0, 5.6, 8.2], [4.85, -2.8, 8.2]], fire: '#6ab0ff', eye: [0, .8, -2.6] };
  },
  // Mauler: a bomber as flat and wide as a ray, with a whip of a tail and its torpedoes under the wings.
  mauler() {
    const b = [loft([{ z: -7.4, y: 0, w: 1.0, h: .2 }, { z: -4.6, y: .12, w: 2.2, h: .9 }, { z: 0, y: .2, w: 2.4, h: 1.35 }, { z: 5, y: .1, w: 1.3, h: .8 }, { z: 14, y: .1, w: .1, h: .1 }], 'main', 8), loft([{ z: -5.4, y: .7, w: .9, h: .2 }, { z: -3.8, y: 1.0, w: 1.3, h: .42 }, { z: -2, y: 1.3, w: .9, h: .32 }], 'glass', 8), box(0, 1.4, 1.2, 1.4, .5, 3.6, 'second')];
    b.push(...both(panel([[1.6, 0, -5.4], [5.4, .5, -3.4], [10.6, -.7, 2.2], [9.8, -.7, 4.4], [5.4, .3, 3.2], [1.8, 0, 5]], .34, 'main')), ...both(panel([[6.6, .3, -1.7], [8.2, -.05, 0], [8.0, -.05, 3.3], [6.4, .25, 3.0]], .42, 'accent')), ...both(panel([[1.5, 0, -5.6], [2.4, 0, -8.6], [3.0, 0, -8.2], [2.9, .1, -4.8]], .28, 'second')));
    for (const x of [3.6, 5.6]) b.push(...both(loft([{ z: -2.6, y: -1.0, w: .1, h: .1 }, { z: -1.6, y: -1.0, w: .42, h: .42 }, { z: 2.4, y: -1.0, w: .42, h: .42 }, { z: 2.8, y: -1.0, w: .24, h: .24 }], 'metal', 8, x)));
    return { body: b, eng: [[2.0, .1, 4.8, .7], [-2.0, .1, 4.8, .7]], guns: [[2.7, 0, -8.6], [-2.7, 0, -8.6]], tips: [[10.4, -.7, 3.4], [-10.4, -.7, 3.4]], fire: '#6ab0ff', eye: [0, 1.3, -3.4] };
  },
  // Warden: the elite. A split shield in front, four hooked claws behind it, and a slit to look through.
  warden() {
    const b = [loft([{ z: -2.6, w: 1.1, h: .9 }, { z: .4, w: 1.35, h: 1.15 }, { z: 4.4, w: .8, h: .75 }], 'main', 8), box(0, 0, -3.9, .5, 3.4, .5, 'glass'), ringOf(1.5, .22, 1, 'accent', 12)];
    b.push(...both(panel([[.5, 3.6, -3.5], [.5, -3.6, -3.5], [2.6, -2.6, -4.4], [3.4, 0, -4.7], [2.6, 2.6, -4.4]], .26, 'main')), ...both(panel([[.9, 1.6, -3.95], [.9, -1.6, -3.95], [2.2, -1, -4.5], [2.2, 1, -4.5]], .32, 'second')), ...both(tube(1.7, 0, -4.4, 0, .3, .5, 'second', 6)));
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; b.push(rot(panel([[1, 0, .2], [5.4, 0, 2.2], [6.2, 0, 1.2], [6.8, 0, -3.4], [7.3, 0, 1.6], [5.8, 0, 4.4], [1, 0, 3.4]].slice(0, 3).concat([[5.8, 0, 4.4], [1, 0, 3.4]]), .2, 'main'), 0, 0, a), rot(panel([[5.7, 0, 2.6], [6.0, 0, .4], [6.7, 0, -3.8], [6.9, 0, 1.6]], .16, 'accent'), 0, 0, a), rot(tube(4.4, 0, -3.2, 2, .1, .18, 'metal', 5), 0, 0, a)); }
    return { body: b, eng: [[.7, .4, 4.5, .4], [-.7, .4, 4.5, .4], [0, -.6, 4.5, .4]], guns: [[3.1, 3.1, -3.4], [-3.1, 3.1, -3.4], [3.1, -3.1, -3.4], [-3.1, -3.1, -3.4]], tips: [[4.6, 4.6, 2], [-4.6, 4.6, 2]], fire: '#8a7aff', eye: [0, .6, -2.6] };
  },
  // Courier: a sealed letter with engines. A flat arrowhead between two upright fins, made to run and not to fight.
  courier() {
    const b = [loft([{ z: -17, y: 0, w: .4, h: .3 }, { z: -9, y: .2, w: 3.4, h: 1.6 }, { z: 2, y: .4, w: 5.4, h: 2.7 }, { z: 11, y: .4, w: 4.4, h: 2.3 }], 'main', 6), loft([{ z: -11, y: 1.2, w: .8, h: .3 }, { z: -8, y: 1.8, w: 1.9, h: .8 }, { z: -4.6, y: 2.4, w: 1.4, h: .5 }], 'glass', 6), box(0, 3.1, 4, 4, .9, 7, 'second'), box(0, 3.7, 4, 1.1, .6, 7.4, 'accent')];
    b.push(...both(panel([[4.4, 0, -6], [12.6, 0, 4], [13.2, 0, 12], [4.2, 0, 9]], .5, 'main')), ...both(blade([12.8, -4.6, 5], [12.8, -4.6, 13], [13.4, 5.4, 8], [13.4, 5.4, 15], .34, 'second', [1, 0, 0], .5)), ...both(panel([[7.4, .1, -1.6], [9.4, .1, .8], [9.4, .1, 10.4], [7.4, .1, 9.8]], .62, 'accent')));
    const e = []; engineAt(e, 2.4, .4, 11, 1.7, 5, 'second'); engineAt(e, 6.6, .1, 10, 1.1, 4, 'second'); b.push(...e.flatMap(both)); return { body: b, eng: [[2.4, .4, 13.6, 1.35], [-2.4, .4, 13.6, 1.35], [6.6, .1, 12.2, .85], [-6.6, .1, 12.2, .85]], guns: [], tips: [[13.4, 5.4, 14], [-13.4, 5.4, 14]], fire: '#6ab0ff', eye: [0, 2.4, -7] };
  },
});
