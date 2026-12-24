// Things that float about: sentry guns, fuel depots, mines, relays, torpedoes, shipyard docks and dead ships.
import * as THREE from 'three';
import { merge, box, tube, ball, ringOf, loft, Hull, rng } from './geo.js';
import { makeShip, makeMissile, paintMat } from './ships.js';
import { Capital, hullMat } from './capital.js';
import { glow } from './light.js';

const K = '#3a4264', G = '#7a88ae', L = '#a9b5d4', rad = (g, x = 0, y = 0, z = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z)));
const lampM = {}, lamp = (hex, k = 2.6) => (lampM[hex + k] ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k) })), geos = {}, keep = (k, f) => (geos[k] ||= f());
const group = (geo, extra) => { const g = new THREE.Group(), mat = paintMat({ main: '#94a2c4', second: '#55628e', accent: '#ee2f3e' }), m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); g.userData = { mat, flames: [], wings: [], guns: [[0, 6, -8]], tips: [], spin: 0 }; extra?.(g, mat); return g; };
const PROP = {
  sentry: () => group(keep('sentry', () => merge([loft([{ z: -9, w: 3, h: 1.4 }, { z: -3, w: 9, h: 2.4 }, { z: 5, w: 9, h: 2.4 }, { z: 10, w: 4, h: 1.4 }], G, 6), box(0, -4.5, 0, 3, 7, 3, K), box(-11, 0, 1, 8, 1, 7, K), box(11, 0, 1, 8, 1, 7, K), box(-15.5, 0, 1, 1.4, 9, 10, L), box(15.5, 0, 1, 1.4, 9, 10, L)])), (g, mat) => {
    const t = new THREE.Mesh(keep('sentryT', () => merge([loft([{ z: -4, w: 2.6, h: 1.6 }, { z: 0, w: 4, h: 2.6 }, { z: 4, w: 3, h: 2 }], L, 8), tube(-1.4, .2, -14, -3, .5, .7, K, 6), tube(1.4, .2, -14, -3, .5, .7, K, 6)])), mat); t.position.y = 5; t.castShadow = true; g.add(t); g.userData.top = t; const l = new THREE.Mesh(keep('eye', () => new THREE.IcosahedronGeometry(.9, 1)), lamp('#ff4a2a', 4)); l.position.set(0, 1.8, -3.4); t.add(l); }),
  pod: () => group(keep('pod', () => { const l = []; for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283, x = Math.cos(a) * 9, y = Math.sin(a) * 9; l.push(loft([{ z: -20, y, w: 2, h: 2 }, { z: -15, y, w: 7.6, h: 7.6 }, { z: 15, y, w: 7.6, h: 7.6 }, { z: 20, y, w: 2, h: 2 }], '#b9a888', 12, x), ...[-9, 0, 9].map((z) => ringOf(7.9, .7, 0, K, 14).translate(x, y, z))); } l.push(tube(0, 0, -25, 25, 3, 3, K, 8), ringOf(18, 1, -21, G, 18), ringOf(18, 1, 21, G, 18)); return merge(l); }), (g) => { for (const z of [-4.5, 4.5]) { const m = new THREE.Mesh(keep('podL', () => new THREE.TorusGeometry(17, .55, 5, 26)), lamp('#ffa03a', 3)); m.position.z = z; g.add(m); } g.userData.spin = .12; }),
  mine: () => group(keep('mine', () => { const l = [ball(0, 0, 0, 4.4, K, 1)]; for (const [x, y] of [[0, 0], [0, 1.57], [0, 3.14], [0, -1.57], [1.57, 0], [-1.57, 0], [.78, .78], [.78, -2.3], [-.78, .78], [-.78, -2.3]]) l.push(rad(tube(0, 0, -7.6, -3, .35, .8, L, 5), x, y)); return merge(l); }), (g) => { const m = new THREE.Mesh(keep('mineL', () => new THREE.TorusGeometry(4.6, .5, 5, 20)), lamp('#ff3a22', 4)); g.add(m, m.clone().rotateX(1.57)); g.userData.spin = .8; g.userData.blink = m; }),
  grapnel: () => group(keep('grapnel', () => merge([loft([{ z: -14, w: 4, h: 3 }, { z: -9, w: 9, h: 7 }, { z: 6, w: 10, h: 8 }, { z: 13, w: 6, h: 5 }], G, 8), rad(tube(0, 0, -11, 11, 6.5, 6.5, K, 12), 0, 1.5708).translate(0, 9, 1), ringOf(9, 1.6, 9, L, 14), ...[-1, 1].flatMap((s) => [box(s * 13, -1, 2, 7, 3, 14, K), loft([{ z: -4, y: -1, w: 2.4, h: 2.4 }, { z: 12, y: -1, w: 3.6, h: 3.6 }], L, 8, s * 18), box(s * 7, 7, -16, 2.4, 2.4, 12, '#c23a2a'), box(s * 5, 7, -22, 5, 2.2, 2.2, '#c23a2a')]), box(0, 4, -12, 7, 3, 3, 'glass')])), (g) => { for (const s of [-1, 1]) g.add(glow('#6ab0ff', 20, s * 18, -1, 14, 3)); g.add(glow('#6aff8a', 16, 0, 9, 1, 2.4)); }),
  relay: () => group(keep('relay', () => merge([tube(0, 0, -26, 26, 3.4, 3.4, G, 8), box(0, 0, 14, 44, 1, 12, K), box(0, 0, 20, 2, 34, 2, K), ...[-1, 1].map((s) => rad(loft([{ z: 0, w: 1, h: 1 }, { z: 4, w: 9, h: 9 }, { z: 7, w: 13, h: 13 }], L, 14), 0, s * 1.2).translate(s * 9, 0, -14)), ball(0, 0, -27, 5, K, 1)])), (g) => { for (const s of [-1, 1]) { const l = glow('#ff4a2a', 20, s * 22, 2, 14, 3); g.add(l); } g.userData.spin = .2; }),
  torp: () => { const g = makeMissile('#6aff8a', 3.4); g.userData = { mat: paintMat({}), flames: [], wings: [], guns: [], tips: [], spin: 0 }; return g; },
};
const COAT = { dom: { main: '#8f86b8', second: '#46406e', accent: '#ff4a6a' }, clan: { main: '#c07038', second: '#37606e', accent: '#ffb42c', pattern: 'Splinter' }, ours: { main: '#f0e2c2', second: '#3a7480', accent: '#f8922a', pattern: 'Half and half' } };
const WINGMEN = { Moth: ['quill', '#e8e2d4', '#5a88b0', '#f0c040', 'Chevron'], Kettle: ['anvil', '#d8d0bc', '#8f8a80', '#d0542a', 'Half and half'], Vane: ['lodestar', '#d6dccf', '#4c5a66', '#4ab08a', 'Half and half'] };
export const makeWingman = (name) => { const [k, main, second, accent, pattern] = WINGMEN[name]; return makeShip(k, { main, second, accent, pattern, finish: 'satin' }); };
// Anything that can be shot at: fighters come from ships.js, the rest from here.
export function makeFoe(type, T) { if (PROP[T.look || type]) return PROP[T.look || type](); return makeShip(T.look || type, T.paint ? { main: T.paint[0], second: T.paint[1], accent: T.paint[2], pattern: T.paint[3], finish: T.paint[4] } : COAT[T.of]); }
export const makeOurs = (kind) => makeShip(kind, COAT.ours);

// ---- solid scenery: a dock is a tunnel of frames you can fly through
const cache = {}, v = new THREE.Vector3();
function dock() {
  if (cache.dock) return cache.dock; const h = new Hull(1e6), W = 150, H = 96, r = rng(5), T = 13, C = ['#6c7a9e', '#525e86', '#8592b6'];
  for (const z of [-330, -165, 0, 165, 330]) { h.box(0, H, z, W * 2 + T * 2, T * 2, 26, C[0], true).box(0, -H, z, W * 2 + T * 2, T * 2, 26, C[0], true).box(-W, 0, z, T * 2, H * 2, 26, C[1], true).box(W, 0, z, T * 2, H * 2, 26, C[1], true); h.box(-W, 0, z, T * 2 + 8, 40, 38, C[2]).box(W, 0, z, T * 2 + 8, 40, 38, C[2]).box(0, H, z, 60, T * 2 + 8, 38, C[2]); }
  for (const x of [-W, W]) for (const y of [-H, H]) h.box(x, y, 0, 15, 15, 700, C[1], true); for (const s of [-1, 1]) h.box(s * (W + 46), 0, 0, 70, 84, 250, C[0], true).greeble([s * (W + 82), 40, -120], [s * (W + 82), 40, 120], [s * (W + 82), -40, 120], [s * (W + 82), -40, -120], 40, 7, C, r, [s, 0, 0]);
  const lamps = []; for (const z of [-330, -165, 0, 165, 330]) for (const x of [-1, 1]) lamps.push(new THREE.BoxGeometry(2, 60, 3).translate(x * (W - T - 1.4), 0, z), new THREE.BoxGeometry(70, 2, 3).translate(x * 60, H - T - 1.4, z)); return (cache.dock = { geo: h.geometry(0), solids: h.solids, lamps: merge(lamps), r: 390 });
}
export class Block {
  constructor(kind, pos, yaw = 0, roll = 0) { const b = dock(); this.g = new THREE.Group(); this.mat = hullMat({ lamp: '#ffd8a0' }); const m = new THREE.Mesh(b.geo, this.mat); m.castShadow = m.receiveShadow = true; this.g.add(m, new THREE.Mesh(b.lamps, lamp('#ffd8a0', 2.4))); this.solids = b.solids; this.r = b.r; this.pos = this.g.position; this.pos.copy(pos); this.g.rotation.set(0, yaw, roll); this.g.updateMatrixWorld(true); this.inv = this.g.matrixWorld.clone().invert(); this.vel = new THREE.Vector3(); this.still = true; }
  gap(x, y, z, n) { return Capital.prototype.gap.call(this, x, y, z, n); }
  at(x, y, z, out) { return out.set(x, y, z).applyMatrix4(this.g.matrixWorld); }
  update() {} dispose() { this.g.removeFromParent(); this.mat.dispose(); }
}
// A ship that died a long time ago: no lights, no guns, still solid.
export function derelict(kind, pos, rot) { const c = new Capital(kind, { side: 'foe', name: 'Wreck' }); c.still = true; c.old = true; for (const p of c.parts) if (p.gun || p.type === 'dome' || p.type === 'engine' || p.type === 'reactor' || p.type === 'bridge') { p.dead = true; if (p.m && p.type !== 'bridge') p.m.visible = p.type === 'reactor'; if (p.core) p.core.visible = false; if (p.jets) for (const j of p.jets) j.visible = false; } c.turnGuns(); for (const h of c.halves) h.traverse((o) => { if (o.isMesh && (o.material === c.fire || o.material === c.disc || o.material === Capital.winMat || o.material === c.fieldM)) o.visible = false; }); c.mat.userData.u.power.value = 0; c.g.quaternion.setFromEuler(new THREE.Euler(...rot)); c.place(pos); return c; }
export const LIT = v;
