// The Dominion's ice rollers. A Mangle is a house on two toothed drums, each as wide as a street; the Great Press is a whole works on six. Same recipes as in capital.js.
import { rect, trap } from './geo.js';
import { drumY } from './loomships.js';

// iron, slate, ochre stripes, warm brass, soot
const F1 = '#5b616e', F2 = '#444a57', F3 = '#30343f', F4 = '#7c828e', OC = '#d99a2b', RU = '#8a4a34', BR = '#b98a4c', SO = '#1d2027', FX = [F1, F2, F3, F2, F1, F4, F3, RU, F2, BR], RF = [F2, F3, F1, F3, F2, RU];
const oct = (z, w, h, y = 0, x = 0, k = .5) => ({ z, p: [[x - w * k, y + h], [x + w * k, y + h], [x + w, y + h * k], [x + w, y - h * k], [x + w * k, y - h], [x - w * k, y - h], [x - w, y - h * k], [x - w, y + h * k]] });
const stripes = (b, z, w, y0, y1, n, d = 3) => { for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 * w - w; b.box(x, (y0 + y1) / 2, z, w / n * 1.98, y1 - y0, d, i % 2 ? OC : SO); } };

// The drums of each machine: where their axles are, how big and how wide. The ground is R below the axle.
export const ROLLS = { mangle: { R: 64, W: 104, at: [-168, 168], up: 64, fire: [104, 27, 14, 10, [-66, -40, -14, 14, 40, 66]] }, press: { R: 112, W: 205, at: [-420, 0, 420], up: 112, fire: [202, 90, 30, 22, [-290, -225, -160, -95, -32, 32, 95, 160, 225, 290]] } };
export const ROLLERS = {
  // 460 long. Drums in front and behind, a boiler house slung between them, a wheelhouse that leans out over the front drum.
  mangle(b, k) {
    for (const s of [1, -1]) {   // side frames that carry the axles
      b.block(rect(-196, 9, -13, 15, s * 122), rect(196, 9, -13, 15, s * 122), F2).block(rect(-150, 11, 15, 27, s * 122), rect(150, 11, 15, 27, s * 122), F3); for (const z of [-168, 168]) { b.block(oct(z - 26, 12, 27, 0, s * 123), oct(z + 26, 12, 27, 0, s * 123), F1).box(s * 137, 0, z, 6, 22, 22, BR); } for (let i = 0; i < 9; i++) b.box(s * 132, 1, -128 + i * 32, 4, 20, 13, i % 2 ? OC : SO); b.greeble([s * 133, -12, -150], [s * 133, -12, 150], [s * 133, 13, 150], [s * 133, 13, -150], 34, 6, FX, k.r, [s, 0, 0]);
    }
    b.block(trap(-92, 104, 44, 96, -36), trap(92, 104, 44, 96, -36), F3).block(trap(-74, 84, 86, 100, 44), trap(80, 84, 86, 100, 44), F2).block(trap(-40, 58, 112, 76, 86), trap(66, 58, 112, 76, 86), F1);
    b.block(rect(-250, 96, 62, 74), rect(-92, 104, 50, 66), F2).block(rect(92, 104, 50, 66), rect(246, 92, 62, 74), F2);   // roofs over the drums
    b.block(trap(-262, 40, 118, 52, 74), trap(-186, 46, 128, 58, 74), F1).block(trap(-270, 44, 128, 44, 118), trap(-180, 50, 138, 50, 128), F3).box(0, 143, -214, 30, 12, 40, F2, true).box(0, 86, -262, 90, 5, 10, OC).box(0, 111, -268, 92, 3, 12, F1);   // the wheelhouse
    b.block(trap(150, 62, 104, 74, 74), trap(236, 56, 98, 70, 74), F1); stripes(b, -252, 94, 54, 64, 14, 5); stripes(b, 248, 92, 54, 64, 14, 5);
    for (const s of [1, -1]) { b.block(rect(-120, 5, 66, 74, s * 88), rect(160, 5, 66, 74, s * 88), BR, false); drumY(b, 15, 86, 178, F3, true, 12); b.box(s * 46, 120, 18, 12, 60, 12, F3); }
    // chimneys, with a collar and a rim
    for (const [x, z, h, r] of [[-44, 24, 236, 15], [44, 24, 236, 15], [0, 58, 204, 12]]) { const D = { block: (p, q, c, d) => b.block({ z: p.z + z, p: p.p.map(([u, v]) => [u + x, v]) }, { z: q.z + z, p: q.p.map(([u, v]) => [u + x, v]) }, c, d) }; drumY(D, r * 1.35, 84, 118, RU); drumY(D, r, 118, h, F3, true, r * .86); drumY(D, r * 1.3, h - 16, h, OC, false); drumY(D, r * 1.12, h * .5 + 60, h * .5 + 66, BR, false); }
    for (const s of [1, -1]) { b.greeble([s * 100, 44, -72], [s * 100, 44, 78], [s * 85, 85, 78], [s * 85, 85, -72], 60, 9, FX, k.r, [s, .4, 0]); b.greeble([s * 97, -34, -90], [s * 97, -34, 90], [s * 104, 42, 90], [s * 104, 42, -90], 80, 10, FX, k.r, [s, 0, 0]); } b.greeble([-90, 74, -178], [90, 74, -178], [90, 66, -96], [-90, 66, -96], 40, 8, RF, k.r, [0, 1, 0]).greeble([-86, 67, 96], [86, 67, 96], [80, 74, 148], [-80, 74, 148], 30, 8, RF, k.r, [0, 1, 0]).greeble([-94, -36, -86], [94, -36, -86], [94, -36, 86], [-94, -36, 86], 50, 9, RF, k.r, [0, -1, 0]);
    k.part('bridge', [0, 101, -260], [0, .1, -1], 14, { w: 74, h: 13 }); for (const s of [1, -1]) k.part('node', [s * 106, 66, 4], [s, .35, 0], 15, { name: 'Boiler' });
    for (const s of [1, -1]) { k.gun('heavy', s * 74, -140, 1); k.gun('light', s * 76, 130, 1); k.gun('light', s * 84, -60, 1); k.gun('flak', s * 62, 206, 1); } k.gun('launcher', 0, 192, 1);
    return { name: 'Mangle', r: 300, shield: null, cut: 0, side: 'foe', still: 1 };
  },
  // 1150 long, 460 high. Three pairs of drums, a works with a clock tower, and four round chillers on outriggers that freeze the ice under it.
  press(b, k) {
    for (const s of [1, -1]) {
      b.block(rect(-470, 18, -24, 30, s * 236), rect(470, 18, -24, 30, s * 236), F2).block(rect(-400, 22, 30, 56, s * 236), rect(400, 22, 30, 56, s * 236), F3); for (const z of [-420, 0, 420]) b.block(oct(z - 48, 24, 50, 0, s * 238), oct(z + 48, 24, 50, 0, s * 238), F1).box(s * 266, 0, z, 10, 42, 42, BR); for (let i = 0; i < 24; i++) b.box(s * 256, 3, -391 + i * 34, 7, 42, 17, i % 2 ? OC : SO); b.greeble([s * 259, 32, -390], [s * 259, 32, 390], [s * 259, 55, 390], [s * 259, 55, -390], 70, 9, FX, k.r, [s, 0, 0]);
      for (const z of [-210, 210]) { b.block(rect(z - 26, 60, 40, 62, s * 300), rect(z + 26, 60, 40, 62, s * 300), F2).block(rect(z - 14, 14, -20, 42, s * 338), rect(z + 14, 14, -20, 42, s * 338), F1); }   // outriggers
    }
    b.block(rect(-350, 204, 20, 62), rect(-70, 204, 20, 62), F3).block(rect(70, 204, 20, 62), rect(350, 204, 20, 62), F3).block(rect(-560, 196, 116, 136), rect(560, 196, 116, 136), F2).block(rect(-330, 200, 62, 116), rect(330, 200, 62, 116), F3);
    b.block(trap(-380, 150, 226, 178, 136), trap(380, 150, 226, 178, 136), F1).block(trap(-290, 118, 286, 140, 226), trap(150, 118, 286, 140, 226), F2).block(trap(-560, 92, 176, 118, 136), trap(-380, 104, 200, 128, 136), F2).block(trap(380, 110, 190, 130, 136), trap(560, 96, 168, 120, 136), F2);
    b.block(trap(-250, 62, 392, 84, 286), trap(-120, 62, 392, 84, 286), F1).block(trap(-262, 74, 408, 66, 392), trap(-108, 74, 408, 66, 392), OC).block(trap(-236, 40, 452, 62, 408), trap(-134, 40, 452, 62, 408), F3);   // the tower. Its clocks are made in mangle.js, because their hands move
    stripes(b, -562, 194, 116, 134, 22, 6); stripes(b, 562, 194, 116, 134, 22, 6); for (let i = 0; i < 7; i++) for (const s of [1, -1]) b.block(rect(-340 + i * 106, 8, 136, 222, s * 172), rect(-322 + i * 106, 8, 136, 222, s * 172), i % 2 ? F3 : BR, false);
    for (const [x, z, h, r] of [[-76, 30, 470, 26], [76, 30, 470, 26], [-76, 250, 420, 24], [76, 250, 420, 24]]) { const D = { block: (p, q, c, d) => b.block({ z: p.z + z, p: p.p.map(([u, v]) => [u + x, v]) }, { z: q.z + z, p: q.p.map(([u, v]) => [u + x, v]) }, c, d) }; drumY(D, r * 1.4, 224, 300, RU); drumY(D, r, 300, h, F3, true, r * .84); drumY(D, r * 1.25, h - 26, h, OC, false); drumY(D, r * 1.12, h * .5 + 170, h * .5 + 180, BR, false); }
    for (const s of [1, -1]) { b.greeble([s * 178, 138, -376], [s * 178, 138, 376], [s * 151, 224, 376], [s * 151, 224, -376], 180, 14, FX, k.r, [s, .3, 0]); b.greeble([s * 140, 228, -286], [s * 140, 228, 146], [s * 119, 284, 146], [s * 119, 284, -286], 90, 12, FX, k.r, [s, .3, 0]); b.greeble([s * 84, 288, -246], [s * 84, 288, -124], [s * 63, 390, -124], [s * 63, 390, -246], 40, 9, FX, k.r, [s, .2, 0]); } b.greeble([-140, 226, 156], [140, 226, 156], [140, 226, 370], [-140, 226, 370], 80, 13, RF, k.r, [0, 1, 0]).greeble([-114, 286, -106], [114, 286, -106], [114, 286, 144], [-114, 286, 144], 60, 12, RF, k.r, [0, 1, 0]).greeble([-190, 136, -556], [190, 136, -556], [190, 136, -384], [-190, 136, -384], 40, 11, RF, k.r, [0, 1, 0]).greeble([-190, 136, 390], [190, 136, 390], [190, 136, 556], [-190, 136, 556], 40, 11, RF, k.r, [0, 1, 0]);
    k.part('bridge', [0, 428, -240], [0, .1, -1], 24, { w: 70, h: 18 }); k.part('bridge', [0, 158, -562], [0, .1, -1], 26, { w: 150, h: 14 }); for (const s of [1, -1]) for (const z of [-210, 210]) k.part('node', [s * 338, 64, z], [0, 1, 0], 34, { name: 'Chiller' });
    for (const s of [1, -1]) { k.gun('battery', s * 128, -470, 1); k.gun('heavy', s * 128, 470, 1); k.gun('heavy', s * 128, 190, 1); k.gun('heavy', s * 90, -20, 1); for (const z of [-340, -120, 100, 330]) k.gun('light', s * 170, z, 1); for (const z of [-500, 520]) k.gun('flak', s * 60, z, 1); k.gun('flak', s * 50, 340, 1); } k.gun('launcher', 0, 120, 1); k.gun('launcher', 0, 320, 1);
    return { name: 'The Great Press', r: 720, shield: null, cut: 0, side: 'foe', still: 1 };
  },
};
export const IRON = { F1, F2, F3, F4, OC, RU, BR, SO };
