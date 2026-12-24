// The common big ships of both fleets. The Dominion builds forks, ribs and hoops you can fly through; the Lantern Fleet builds sails, rings and outriggers. Same recipes as in capital.js.
import { merge, box, trap, rect } from './geo.js';

const D1 = '#aebad6', D2 = '#8a99be', D3 = '#606f9c', DK = '#3a4470', RED = '#d2404c', F1 = '#efe2c8', F2 = '#ccae86', F3 = '#93806c', FA = '#e4602a';
const HX = [D1, D2, D3, D2, DK, D1, D2, D3, D2, DK, D1, RED], FX = [F1, F2, F3, F2, '#c07a40'];
const oct = (z, w, h, y = 0, x = 0, k = .45) => ({ z, p: [[x - w * k, y + h], [x + w * k, y + h], [x + w, y + h * k], [x + w, y - h * k], [x + w * k, y - h], [x - w * k, y - h], [x - w, y - h * k], [x - w, y + h * k]] });
const arc = (z, r0, r1, a0, a1, y = 0) => { const q = (r, t) => [Math.cos(t) * r, y + Math.sin(t) * r]; return { z, p: [q(r1, a1), q(r1, a0), q(r0, a0), q(r0, a1)] }; };
// a hoop across the ship: from angle a to angle c, in n pieces, bevelled at both ends
const hoop = (b, z0, z1, r0, r1, a, c, n, y, col, alt = col) => { const e = (r1 - r0) * .3, d = Math.min(12, (z1 - z0) * .3); for (let i = 0; i < n; i++) { const t0 = a + (c - a) * i / n, t1 = a + (c - a) * (i + 1) / n, C = i % 2 ? alt : col; b.block(arc(z0, r0 + e, r1 - e, t0, t1, y), arc(z0 + d, r0, r1, t0, t1, y), C).block(arc(z0 + d, r0, r1, t0, t1, y), arc(z1 - d, r0, r1, t0, t1, y), C).block(arc(z1 - d, r0, r1, t0, t1, y), arc(z1, r0 + e, r1 - e, t0, t1, y), C); } };

export const WAR = {
  // A spine under four great ribs, with a crescent for a bow. You can fly between the ribs. 960 long.
  dreadnought(b, k) {
    const S = [[-352, 30, 22, 0], [-300, 58, 42, 0], [-60, 64, 50, 0], [180, 72, 58, 0], [380, 66, 52, 0], [424, 52, 42, 0]]; for (let i = 0; i < S.length - 1; i++) b.block(oct(...S[i]), oct(...S[i + 1]), i % 2 ? D1 : D2);
    const H = [[-540, 5, 5, 330], [-460, 26, 13, 306], [-380, 48, 20, 244], [-312, 74, 24, 150], [-262, 62, 22, 84]]; for (let i = 0; i < H.length - 1; i++) b.pair(trap(H[i][0], H[i][1] * .5, H[i][2], H[i][1], -H[i][2] * .3, H[i][3]), trap(H[i + 1][0], H[i + 1][1] * .5, H[i + 1][2], H[i + 1][1], -H[i + 1][2] * .3, H[i + 1][3]), i % 2 ? D1 : D2);
    for (const s of [1, -1]) { b.block(oct(-150, 8, 8, -8, s * 196), oct(-90, 26, 30, -8, s * 190), D2).block(oct(-90, 26, 30, -8, s * 190), oct(330, 32, 36, -8, s * 182), D1).block(oct(330, 32, 36, -8, s * 182), oct(410, 24, 26, -8, s * 176), D2); for (const z of [-40, 120, 280]) b.block(rect(z - 16, 60, -18, 4, s * 116), rect(z + 16, 60, -18, 4, s * 116), D3); }
    for (const [z, r] of [[-70, 176], [70, 196], [210, 186], [334, 164]]) hoop(b, z - 20, z + 20, r - 26, r + 6, -.02, Math.PI + .02, 11, 6, D1, D3);
    for (const [z, h] of [[-190, 26], [-130, 44], [0, 34], [140, 40], [276, 30]]) b.block(trap(z - 26, 8, 44 + h * .6, 18, 40), trap(z + 10, 10, 48 + h, 20, 44), D2).block(trap(z + 10, 10, 48 + h, 20, 44), trap(z + 28, 7, 46 + h * .5, 17, 44), D3);
    b.block(trap(-104, 34, 188, 44, 166), trap(-46, 40, 198, 48, 166), D2);   // the bridge, a gallery on the first rib
    for (const s of [1, -1]) { b.greeble([s * 34, 44, -286], [s * 34, 60, 372], [s * 70, 22, 372], [s * 60, 18, -286], 120, 7, HX, k.r, [s, .7, 0]); b.greeble([s * 62, -16, -286], [s * 70, -20, 372], [s * 32, -56, 372], [s * 28, -44, -286], 90, 7, HX, k.r, [s, -.7, 0]); b.greeble([s * 220, 8, -80], [s * 216, 10, 320], [s * 216, -24, 320], [s * 220, -20, -80], 80, 6, HX, k.r, [s, 0, 0]); b.greeble([s * 100, 22, -300], [s * 190, 22, -330], [s * 300, 14, -450], [s * 268, 16, -400], 60, 7, HX, k.r, [0, 1, 0]); b.raw(merge([box(s * 190, 24, 120, 14, 1.6, 200, RED)])); }
    k.engine(0, 0, 424, 38, 34); for (const s of [1, -1]) k.engine(s * 176, -8, 410, 24, 28);
    k.part('dome', [0, 212, 210], [0, 1, 0], 15); k.part('dome', [0, 222, 70], [0, 1, 0], 15); k.part('bridge', [0, 184, -105], [0, .1, -1], 22, { w: 70, h: 9 }); k.part('hangar', k.on(0, 60, -1).p, [0, -1, 0], 30, { w: 56, d: 110 });
    for (const s of [1, -1]) { for (const z of [-10, 130, 270, 380]) k.gun('heavy', s * 188, z, 1); for (const z of [-300, -350]) k.gun('heavy', s * 170, z, 1); for (const z of [-240, -100, 20, 160]) k.gun('light', s * 46, z, 1); for (const z of [-400, -440]) k.gun('light', s * 280, z, 1); for (const z of [-60, 60, 200, 340]) k.gun('light', s * 188, z, -1); for (const z of [-200, 200]) k.gun('light', s * 30, z, -1); k.gun('flak', s * 40, 300, 1); k.gun('flak', s * 40, -20, 1); k.gun('launcher', s * 34, -80, -1); }
    k.part('reactor', k.on(0, 280, -1).p, [0, -1, 0], 36); return { name: 'Dreadnought', r: 560, shield: [350, 240, 570, 30], cut: 60, side: 'foe' };
  },
  // Fast escort, shaped like a tuning fork with a hoop at the hilt. 350 long.
  frigate(b, k) {
    b.block(trap(-30, 26, 14, 40, 0), trap(150, 46, 26, 70, 0), D1).block(trap(-30, 40, 0, 26, -14), trap(150, 70, 0, 44, -24), D1).pair(trap(-190, 4, 16, 6, -10, 48), trap(20, 12, 18, 20, -8, 44), D2).block(rect(150, 40, -18, 20), rect(164, 36, -15, 17), DK).pair(trap(-196, 2, 26, 5, 6, 48), trap(-150, 4, 16, 6, 8, 48), D3);
    hoop(b, 74, 116, 54, 70, -.02, Math.PI + .02, 9, 6, D1, D3); b.block(trap(66, 13, 80, 17, 64), trap(120, 15, 83, 18, 64), D2);
    for (const s of [1, -1]) { b.greeble([s * 37, 17, -170], [s * 34, 18, 10], [s * 54, 18, 10], [s * 52, 17, -170], 24, 4, HX, k.r, [0, 1, 0]); b.greeble([s * 40, 0, -28], [s * 70, 0, 148], [s * 48, 24, 148], [s * 28, 13, -28], 40, 5, HX, k.r, [s, .5, 0]); b.greeble([s * 40, 0, -28], [s * 70, 0, 148], [s * 46, -22, 148], [s * 28, -13, -28], 30, 5, HX, k.r, [s, -.5, 0]); }
    for (const x of [-24, 24]) k.engine(x, 1, 164, 17, 20); k.part('dome', [0, 93, 98], [0, 1, 0], 9); k.part('bridge', [0, 73, 65], [0, .2, -1], 12, { w: 24, h: 5 });
    for (const s of [1, -1]) { k.gun('heavy', s * 44, -60, 1); k.gun('light', s * 47, -130, 1); k.gun('light', s * 47, -110, -1); k.gun('light', s * 38, 40, 1); k.gun('light', s * 40, 60, -1); k.gun('flak', s * 30, 134, 1); }
    k.part('reactor', k.on(0, 90, -1).p, [0, -1, 0], 15); return { name: 'Frigate', r: 205, shield: [90, 100, 205, 24], cut: 20, side: 'foe' };
  },
  // Small, quick, and never alone: a beetle with two horns. 180 long.
  corvette(b, k) {
    b.block(oct(-56, 12, 6, 0), oct(-20, 25, 13, 1), D1).block(oct(-20, 25, 13, 1), oct(40, 28, 15, 1), D1).block(oct(40, 28, 15, 1), oct(84, 17, 10, 1), D2);
    b.pair(trap(-96, 1.5, 15, 2.5, 9, 14), trap(-62, 3.5, 12, 6, 0, 27), D3).pair(trap(-62, 3.5, 12, 6, 0, 27), trap(-8, 5, 10, 9, -7, 24), D2).block(trap(-6, 3, 20, 9, 13), trap(30, 5, 34, 10, 14), D2).block(trap(30, 5, 34, 10, 14), trap(68, 3, 24, 8, 12), D3);
    for (const s of [1, -1]) { b.greeble([s * 14, 13.5, -10], [s * 15, 15.5, 38], [s * 27, 8, 38], [s * 24, 7, -10], 18, 3, HX, k.r, [s * .6, 1, 0]); k.engine(s * 9, 1, 84, 8, 11); }
    k.part('bridge', [0, 22, -5], [0, .5, -1], 7, { w: 9, h: 3.4 }); for (const s of [1, -1]) { k.gun('light', s * 16, 6, 1); k.gun('light', s * 14, 20, -1); } k.gun('flak', 0, -30, 1); k.gun('launcher', 0, 76, 1); k.part('reactor', k.on(0, 40, -1).p, [0, -1, 0], 9); return { name: 'Corvette', r: 110, shield: null, cut: 6, side: 'foe' };
  },
  // Our escort frigate: a slim hull through a lantern ring, with two sails at the back. 310 long.
  beacon(b, k) {
    const S = [[-156, 4, 4, 0], [-120, 14, 13, 0], [-20, 19, 17, 0], [90, 24, 20, 0], [142, 18, 15, 0]]; for (let i = 0; i < S.length - 1; i++) b.block(oct(...S[i]), oct(...S[i + 1]), i === 2 ? F2 : F1); b.block(oct(142, 15, 12), oct(152, 12, 10), '#4a4640');
    hoop(b, -92, -66, 48, 60, 0, Math.PI * 2, 14, 0, F1, F2); for (let i = 0; i < 3; i++) { const t = Math.PI / 2 + i * Math.PI * 2 / 3, x = Math.cos(t), y = Math.sin(t); b.block(oct(-86, 4, 4, y * 50, x * 50), oct(-30, 5, 5, y * 16, x * 16), F3); }
    b.pair(trap(40, 2.5, 26, 3, 10, 20), trap(84, 2.5, 90, 3, 8, 24), F2).pair(trap(84, 2.5, 90, 3, 8, 24), trap(138, 2.5, 76, 3, 12, 24), F1).block(trap(-6, 6, 26, 10, 15), trap(36, 8, 30, 12, 16), F2);
    for (const s of [1, -1]) b.greeble([s * 15, 10, -14], [s * 20, 11, 86], [s * 22, -12, 86], [s * 18, -10, -14], 26, 4, FX, k.r, [s, 0, 0]);
    b.raw(merge([box(27.2, 60, 108, .8, 22, 34, FA), box(-27.2, 60, 108, .8, 22, 34, FA), box(0, 60.6, -79, 16, 1, 18, FA)])); for (const [x, y] of [[-7, -1], [7, -1]]) k.engine(x, y, 152, 7, 12); k.part('bridge', [0, 24, -7], [0, .3, -1], 6, { w: 11, h: 4 });
    for (const s of [1, -1]) { k.gun('light', s * 7, -44, 1); k.gun('light', s * 10, 60, 1); k.gun('light', s * 8, 100, -1); } return { name: 'Frigate', r: 165, shield: [70, 95, 165, 0], cut: 10, side: 'ally' };
  },
  // Our corvette: a fat little hull with an engine out on each arm and a keel sail below. 170 long.
  runner(b, k) {
    const S = [[-86, 5, 4, 2], [-66, 17, 9, 1], [-10, 22, 14, 0], [40, 15, 11, 0], [72, 7, 6, 1]]; for (let i = 0; i < S.length - 1; i++) b.block(oct(...S[i]), oct(...S[i + 1]), i === 2 ? F2 : F1);
    b.block(trap(-34, 6, 22, 10, 12), trap(8, 8, 25, 11, 12), F2).block(trap(-14, 2.5, -10, 2, -26), trap(34, 2.5, -8, 2, -44), F2).block(trap(34, 2.5, -8, 2, -44), trap(58, 2, -8, 1.6, -36), F1);
    for (const s of [1, -1]) { b.block(rect(-2, 12, 0, 4, s * 30), rect(22, 12, 1, 5, s * 30), F3).block(oct(-26, 3, 3, 3, s * 46), oct(-8, 9, 9, 3, s * 46), FA).block(oct(-8, 9, 9, 3, s * 46), oct(52, 8, 8, 3, s * 46), F1); k.engine(s * 46, 3, 54, 7, 10); b.greeble([s * 14, 9, -56], [s * 20, 12, -12], [s * 21, -6, -12], [s * 16, -5, -56], 12, 3, FX, k.r, [s, .3, 0]); }
    b.raw(merge([box(0, 14.4, 24, 8, .5, 22, FA)])); k.engine(0, 1, 72, 5, 8); k.part('bridge', [0, 19, -35], [0, .3, -1], 5, { w: 11, h: 3 }); k.gun('light', 0, 14, 1); k.gun('light', 0, -40, -1); k.gun('flak', 10, 30, 1); k.gun('flak', -10, -30, -1); return { name: 'Corvette', r: 100, shield: null, cut: 0, side: 'ally' };
  },
};
export { hoop };
