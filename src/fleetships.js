// The three great ships of the Siege of Ovandis. Same recipes as in capital.js: b lays convex blocks, k puts engines, guns and systems on them.
import { merge, box, trap, rect } from './geo.js';

const D1 = '#aebad6', D2 = '#8a99be', D3 = '#606f9c', DK = '#3a4470', RED = '#d2404c', F1 = '#efe2c8', F2 = '#ccae86', F3 = '#93806c', FA = '#e4602a';
const HX = [D1, D2, D3, D2, DK, D1, D2, D3, D2, DK, D1, RED], FX = [F1, F2, F3, F2, '#c07a40'];
const oct = (z, w, h, y = 0, x = 0, k = .45) => ({ z, p: [[x - w * k, y + h], [x + w * k, y + h], [x + w, y + h * k], [x + w, y - h * k], [x + w * k, y - h], [x - w * k, y - h], [x - w, y - h * k], [x - w, y + h * k]] });
// one piece of a ring that stands across the ship, between two angles
const arc = (z, r0, r1, a0, a1, y = 0) => { const q = (r, t) => [Math.cos(t) * r, y + Math.sin(t) * r]; return { z, p: [q(r1, a1), q(r1, a0), q(r0, a0), q(r0, a1)] }; };

export const CUTS = { bastion: 0, vigil: 0, crown: -60 };
export const MORE = {
  // A wall that flies: tall as a cliff, narrow as a blade, its sides stepped with gun galleries. 660 long.
  bastion(b, k) {
    b.block(trap(-250, 14, 96, 18, -84), trap(-60, 26, 128, 34, -112), D1).block(trap(-60, 26, 128, 34, -112), trap(150, 30, 118, 36, -108), D1).block(trap(150, 30, 118, 36, -108), trap(286, 20, 84, 24, -74), D2);
    b.block(trap(-330, 5, 92, 7, 44), trap(-240, 13, 98, 17, 30), D2).block(trap(-330, 7, -36, 5, -80), trap(-240, 17, -22, 13, -86), D2).block(rect(-262, 9, -20, 28), rect(-240, 12, -22, 30), DK);   // two rams with a gap between them, like an open beak
    for (const [z, y0, y1, d] of [[-150, 34, 84, 26], [-10, 44, 100, 34], [128, 36, 88, 28], [-120, -78, -26, 26], [22, -92, -34, 34], [150, -76, -28, 26]]) { b.pair(trap(z - 62, d * .5, y1 - 8, d * .5, y0 + 8, 34), trap(z - 44, d, y1, d, y0, 34), D2).pair(trap(z - 44, d, y1, d, y0, 34), trap(z + 44, d, y1, d, y0, 34), D1).pair(trap(z + 44, d, y1, d, y0, 34), trap(z + 62, d * .5, y1 - 8, d * .5, y0 + 8, 34), D2); }
    for (const [z, h] of [[-96, 34], [-36, 66], [24, 92], [84, 58], [140, 30]]) b.block(trap(z - 13, 3, 122 + h * .82, 10, 108), trap(z + 13, 4, 122 + h, 12, 108), z === 24 ? D1 : D3);   // a comb of towers
    b.block(rect(286, 18, -70, 80), rect(304, 15, -62, 72), DK); for (const y of [-46, 5, 56]) k.engine(0, y, 304, 19, 22);
    for (const s of [1, -1]) { b.greeble([s * 27, 126, -56], [s * 31, 116, 146], [s * 37, -106, 146], [s * 35, -110, -56], 60, 5, HX, k.r, [s, 0, 0]); b.greeble([s * 15, 94, -246], [s * 27, 124, -64], [s * 34, -108, -64], [s * 19, -82, -246], 40, 5, HX, k.r, [s, 0, 0]); b.greeble([s * 31, 114, 154], [s * 22, 82, 282], [s * 26, -72, 282], [s * 37, -104, 154], 30, 5, HX, k.r, [s, 0, 0]); for (const [z, y, d] of [[-150, 58, 60], [-10, 72, 68], [128, 62, 62], [22, -64, 68]]) k.part('battery', [s * d, y, z], [s, .05, 0], 20); for (const [z, y, d] of [[-120, -52, 60], [150, -52, 60]]) k.part('light', [s * d, y, z], [s, 0, 0], 5); k.part('flak', [s * 60, 90, 60], [s, .4, 0], 4); }
    b.raw(merge([box(0, -112.4, 40, 40, .8, 180, RED), box(0, 5, -262.6, 14, 30, .6, RED)])); k.part('bridge', [0, 186, 10], [0, .2, -1], 12, { w: 9, h: 16 }); k.part('dome', [0, 226, 24], [0, 1, 0], 10); k.part('dome', [0, 192, -36], [0, 1, 0], 10); k.gun('light', 0, 190, 1); k.gun('light', 0, 90, -1); k.gun('heavy', 0, 30, -1); k.gun('light', 0, -60, -1);
    k.part('reactor', k.on(0, 150, -1).p, [0, -1, 0], 17); return { name: 'Siege wall', r: 350, shield: [130, 210, 380, 20], cut: 0, side: 'foe' };
  },
  // Our flagship: a lantern carried between two hulls. 780 long.
  vigil(b, k) {
    const S = [[-400, 6, 10, 24], [-360, 26, 26, 18], [-250, 60, 48, 8], [-150, 54, 56, 0], [-126, 34, 40, 0]], A = [[60, 34, 40, 0], [86, 58, 60, 0], [220, 74, 58, 0], [340, 60, 50, 0], [372, 46, 40, 0]];
    for (const L of [S, A]) for (let i = 0; i < L.length - 1; i++) b.block(oct(...L[i]), oct(...L[i + 1]), i === 3 ? F3 : F1); b.block(oct(372, 40, 34), oct(384, 34, 28), '#4a4640');
    for (let i = 0; i < 8; i++) { const t = (i + .5) / 8 * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); b.block(oct(-132, 6, 6, y * 34, x * 32), oct(-84, 6, 6, y * 70, x * 70), F2).block(oct(-84, 6, 6, y * 70, x * 70), oct(18, 6, 6, y * 70, x * 70), F2).block(oct(18, 6, 6, y * 70, x * 70), oct(66, 6, 6, y * 34, x * 32), F2); }   // the cage of the lantern
    for (const s of [1, -1]) { b.block(trap(120, 26, 8, 26, -8, s * 80), trap(300, 14, 6, 14, -6, s * 150), F2).block(oct(210, 10, 14, 0, s * 158), oct(236, 17, 22, 0, s * 164), F2).block(oct(236, 17, 22, 0, s * 164), oct(338, 15, 19, 0, s * 164), F1); k.engine(s * 164, 0, 340, 14, 18); }
    b.block(trap(110, 8, 92, 16, 54), trap(180, 10, 104, 20, 54), F2).block(trap(180, 10, 104, 20, 54), trap(250, 6, 78, 14, 54), F2).block(oct(-300, 10, 8, 60), oct(-190, 16, 12, 60), F2);
    for (const s of [1, -1]) { b.greeble([s * 40, 40, -245], [s * 40, 46, -156], [s * 56, -20, -156], [s * 60, -20, -245], 30, 5, FX, k.r, [s, .6, 0]); b.greeble([s * 44, 48, 92], [s * 52, 48, 330], [s * 66, -26, 330], [s * 60, -26, 92], 50, 5, FX, k.r, [s, .5, 0]); }
    b.raw(merge([box(0, 48.4, -210, 10, .8, 90, FA), box(0, 105, 200, 6, 1, 70, FA)])); for (const [x, y] of [[-18, 12], [18, 12], [0, -16]]) k.engine(x, y, 384, 15, 16);
    k.part('bridge', [0, 74, -190], [0, .1, -1], 8, { w: 20, h: 4 }); for (const s of [1, -1]) { for (const z of [-300, -200, 130, 260]) { k.gun('light', s * 24, z, 1); k.gun('light', s * 24, z, -1); } k.gun('heavy', s * 34, 200, 1); k.gun('heavy', s * 34, -220, -1); }
    return { name: 'Long Vigil', r: 400, shield: [190, 130, 430, 0], cut: 0, side: 'ally', lantern: [0, 0, -33, 44] };
  },
  // The Dominion's flagship: a spiked crown the size of a town on the end of a spear. You can fly through the ring. 1500 long.
  crown(b, k) {
    const N = 16, T = Math.PI * 2 / N; for (let i = 0; i < N; i++) { const a0 = i * T, a1 = a0 + T, am = a0 + T / 2, big = i % 2 === 0; b.block(arc(-560, 226, 262, a0, a1), arc(-500, 208, 286, a0, a1), D1).block(arc(-500, 208, 286, a0, a1), arc(-400, 204, 292, a0, a1), i % 4 === 1 ? D2 : D1).block(arc(-400, 204, 292, a0, a1), arc(-330, 222, 268, a0, a1), D2); const x = Math.cos(am), y = Math.sin(am), R = 248; b.block(oct(big ? -800 : -680, 2, 2, y * (R + (big ? 34 : 14)), x * (R + (big ? 34 : 14))), oct(-552, big ? 17 : 11, big ? 17 : 11, y * R, x * R), big ? D3 : D2); if (big) b.block(oct(-480, 9, 9, y * 292, x * 292), oct(-380, 13, 13, y * 300, x * 300), DK); }
    for (let i = 0; i < 4; i++) { const t = (i + .5) / 4 * Math.PI * 2, x = Math.cos(t), y = Math.sin(t); b.block(oct(-440, 14, 14, y * 206, x * 206), oct(-250, 16, 16, y * 60, x * 60), D3); }   // four struts back to the spear
    const S = [[-300, 26, 26, 0], [-240, 62, 58, 0], [-60, 72, 66, 0], [220, 86, 74, 0], [520, 104, 70, 0], [680, 78, 56, 0]]; for (let i = 0; i < S.length - 1; i++) b.block(oct(...S[i]), oct(...S[i + 1]), i % 2 ? D1 : D2); b.block(oct(680, 70, 50), oct(700, 62, 44), DK);
    for (const [z, h, w] of [[60, 40, 22], [170, 84, 30], [300, 130, 36], [430, 74, 28]]) b.block(trap(z - 46, w * .4, 60 + h * .8, w, 50), trap(z + 30, w * .5, 66 + h, w * 1.1, 50), D1).block(trap(z + 30, w * .5, 66 + h, w * 1.1, 50), trap(z + 52, w * .3, 60 + h * .6, w * .9, 50), D2);
    for (const s of [1, -1]) { b.block(trap(300, 60, 10, 60, -10, s * 120), trap(640, 40, 8, 40, -8, s * 210), D2).block(oct(420, 16, 30, 0, s * 236), oct(660, 24, 40, 0, s * 246), D1); k.engine(s * 246, 0, 662, 26, 26); b.greeble([s * 40, 60, -230], [s * 46, 68, 210], [s * 70, -20, 210], [s * 62, -20, -230], 70, 7, HX, k.r, [s, .6, 0]); b.greeble([s * 48, 68, 230], [s * 50, 64, 640], [s * 90, -20, 640], [s * 84, -20, 230], 70, 7, HX, k.r, [s, .6, 0]); b.greeble([s * 70, -18, -230], [s * 88, -22, 500], [s * 44, -66, 500], [s * 30, -54, -230], 60, 7, HX, k.r, [s, -.7, 0]); }
    for (const [x, y] of [[-34, 0], [34, 0], [0, 24], [0, -24]]) k.engine(x, y, 700, 19, 22); b.raw(merge([box(0, 67, -150, 16, 1, 120, RED), box(0, -67, 40, 26, 1, 160, RED)]));
    for (const t of [45, 135, 225, 315]) { const x = Math.cos(t / 57.296), y = Math.sin(t / 57.296); k.part('dome', [x * 300, y * 300, -450], [x, y, 0], 17); } k.part('bridge', [0, 172, 262], [0, .1, -1], 16, { w: 34, h: 12 }); k.part('hangar', k.on(0, 330, -1).p, [0, -1, 0], 30, { w: 58, d: 90 });
    for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2 + .39, x = Math.cos(t), y = Math.sin(t); k.part(i % 2 ? 'light' : 'flak', [x * 291, y * 291, -430], [x, y, 0], i % 2 ? 5 : 4); } for (const s of [1, -1]) { for (const z of [-160, 0, 200, 420]) k.gun('light', s * 46, z, 1); for (const z of [-100, 140, 460]) k.gun('light', s * 46, z, -1); k.gun('heavy', s * 50, 80, 1); k.gun('heavy', s * 60, 560, 1); k.gun('heavy', s * 50, 0, -1); k.gun('launcher', s * 40, 480, 1); k.part('battery', [s * 78, 0, 100], [s, 0, 0], 20); k.part('battery', [s * 94, 0, 380], [s, 0, 0], 20); }
    k.part('reactor', [0, 0, -302], [0, 0, -1], 26); return { name: 'Crown', r: 800, shield: [380, 380, 830, 0], cut: -60, side: 'foe' };
  },
};
export const BATTERY = (merge, colorize, THREE, loft, tube, box, L, G, K) => merge([colorize(new THREE.CylinderGeometry(17, 19, 7, 10).translate(0, 3.5, 0), K), loft([{ z: -17, y: 14, w: 11, h: 5 }, { z: -8, y: 15, w: 17, h: 9 }, { z: 14, y: 14, w: 15, h: 8 }], L, 8), box(0, 23, 2, 16, 3, 12, G), ...[-8, 0, 8].flatMap((x) => [tube(x, 15, -58, -14, 2, 3.2, K, 8), tube(x, 15, -61, -55, 3, 2.8, G, 8)])]);
