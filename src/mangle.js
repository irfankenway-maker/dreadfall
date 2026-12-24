// Drives the ice rollers of rollers.js over the ice: turning drums, snow, smoke, and the fall through the ice.
import * as THREE from 'three';
import { merge, colorize, box, ringOf } from './geo.js';
import { V, rnd, sym, clamp, damp, HDR } from './math.js';
import { ROLLS, IRON } from './rollers.js';
import { SEA } from './shore.js';
import { play } from './audio.js';
import { buzz } from './input.js';

const { F1, F3, F4, OC, RU, BR } = IRON;
const G = {}, keep = (k, f) => (G[k] ||= f()), T2 = Math.PI * 2;
// One drum, axle along x: rows of steel teeth, and a spoked wheel at each end.
const drumG = (R, W, rows, per) => { const l = [colorize(new THREE.CylinderGeometry(R * .9, R * .9, W * 2 - 8, 30).rotateZ(Math.PI / 2), F3)]; for (let i = 0; i < rows; i++) { const t = i / rows * T2; for (let j = 0; j < per; j++) { const w = W * 2 / per, x = -W + (j + .5) * w + (i % 2 ? w * .2 : -w * .2), g = box(x, 0, 0, w * .56, R * .13, R * .1, j % 2 ? '#a5adba' : '#8b93a1').applyMatrix4(new THREE.Matrix4().makeTranslation(0, R * .95, 0)); l.push(g.applyMatrix4(new THREE.Matrix4().makeRotationX(t))); } }
  for (const s of [1, -1]) { l.push(ringOf(R * .82, R * .07, 0, OC, 30).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2)).translate(s * (W + 1), 0, 0), ringOf(R * .3, R * .08, 0, BR, 18).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2)).translate(s * (W + 3), 0, 0)); for (let i = 0; i < 8; i++) l.push(box(s * (W + 1), R * .55, 0, 5, R * .56, R * .1, i % 2 ? F1 : F4).applyMatrix4(new THREE.Matrix4().makeRotationX(i / 8 * T2))); } return merge(l); };
const FLAME = HDR(2.8, 1, .25), a = V(), b = V(), E = new THREE.Euler();

// Drives a machine along its road on the ice, turns its drums, throws snow, and sinks it.
// o: { path: [[x, z], ...], v: speed, wait: seconds before it starts, plates: [{ at: how far along, r, n }] }
export class Crawler {
  constructor(g, S, o) {
    this.live = true; this.S = S; S.crawler = this; Object.assign(this, { v: 16, wait: 0, plates: [] }, o); const K = (this.K = ROLLS[S.kind]); this.t = 0; this.s = 0; this.sp = 0; this.pos = S.pos; this.r = S.r; this.turn = 0; this.halt = false; this.slow = 1;
    this.L = this.path.slice(1).map((p, i) => { const q = this.path[i], d = Math.hypot(p[0] - q[0], p[1] - q[1]); return { x: q[0], z: q[1], ux: (p[0] - q[0]) / d, uz: (p[1] - q[1]) / d, d }; }); this.len = this.L.reduce((x, l) => x + l.d, 0); const geo = keep('drum' + S.kind, () => drumG(K.R, K.W, S.kind === 'press' ? 22 : 18, S.kind === 'press' ? 9 : 6)), mat = S.tm();
    this.drums = K.at.map((z) => { const m = new THREE.Mesh(geo, mat); m.position.set(0, 0, z); m.castShadow = m.receiveShadow = true; S.g.add(m); return m; }); this.fly_ = [1, -1].map((s) => { const m = new THREE.Mesh(keep('fly' + S.kind, () => { const R = K.R * .78, l = [ringOf(R, R * .09, 0, RU, 26), ringOf(R * .24, R * .1, 0, BR, 12)]; for (let i = 0; i < 5; i++) l.push(box(0, R * .55, 0, R * .13, R * .9, R * .1, F4).applyMatrix4(new THREE.Matrix4().makeRotationZ(i / 5 * T2))); return merge(l).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2)); }), mat); m.position.set(s * (K.W * (S.kind === 'press' ? 1.36 : 1.38)), K.R * .55, S.kind === 'press' ? 0 : 0); m.castShadow = true; S.g.add(m); return m; });
    // furnace doors along both sides, open a hand's width
    { const [x, y, w, h, l] = K.fire, m = (this.doors = new THREE.Mesh(keep('fire' + S.kind, () => merge(l.flatMap((z) => [1, -1].flatMap((s) => [-1, 0, 1].map((n) => box(s * x, y + n * h * .34, z, 3, h * .2, w, '#ffffff')))))), new THREE.MeshBasicMaterial({ color: FLAME }))); S.g.add(m); }
    if (S.kind === 'press') this.clocks(S);
    this.at(0, a); this.yaw = this.head(0); this.i = o.track ?? -1; this.x0 = a.x; this.z0 = a.z; this.put(a); g.blocks.push(this); (g.crawlers ||= []).push(this);
  }
  // A lit clock on both sides of the tower: warm glass, twelve marks, and two hands that really go round.
  clocks(S) {
    const R = 47, tm = S.tm(), D = '#191c24', face = keep('clockF', () => { const g = new THREE.RingGeometry(0, R, 44, 5), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = 1 - .5 * (Math.hypot(p.getX(i), p.getY(i)) / R) ** 2.2; c.set([k, k * .97, k * .9], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }), trim = keep('clockT', () => { const l = [ringOf(R + 2, 5, 0, BR, 44), ringOf(R - 5, .9, 1.6, D, 44)]; for (let i = 0; i < 12; i++) { const L = i % 3 ? 7 : 12; l.push(box(0, R - 7 - L / 2, 1.6, i % 3 ? 2.4 : 4.4, L, 1.2, D).applyMatrix4(new THREE.Matrix4().makeRotationZ(i / 12 * T2))); } return merge(l); }), hand = (L, w) => keep('clockH' + L, () => merge([box(0, L * .44, 0, w, L * 1.12, 1.5, D), box(0, L * .74, 0, w * 2.1, L * .18, 1.3, D), ringOf(3.4, 2.2, .5, BR, 12)]));
    this.dialM = new THREE.MeshBasicMaterial({ vertexColors: true, color: HDR(2.05, 1.62, .98) }); this.hands = []; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(0, 340, s < 0 ? -254 : -116); if (s < 0) g.rotation.y = Math.PI; const f = new THREE.Mesh(face, this.dialM), t = new THREE.Mesh(trim, tm), h = new THREE.Mesh(hand(24, 5), tm), m = new THREE.Mesh(hand(36, 3.4), tm); h.position.z = 3.2; m.position.z = 5; g.add(f, t, h, m); S.g.add(g); this.hands.push([h, m]); } this.clock = 2.2;
  }
  tock(dt, mad) { if (!this.hands) return; this.clock += dt * (mad ? 9 * Math.sin(this.t * 1.7) + 7 : .32); for (const [h, m] of this.hands) { m.rotation.z = -this.clock; h.rotation.z = -this.clock / 12 - (mad ? this.t * 3 : 0) - 1.9; } if (mad) this.dialM.color.setRGB(2.05, 1.62, .98).multiplyScalar(Math.random() < .25 ? .25 : 1); }
  at(s, out) { let l = this.L[0]; for (const q of this.L) { l = q; if (s <= q.d) break; if (q !== this.L[this.L.length - 1]) s -= q.d; } return out.set(l.x + l.ux * Math.min(s, l.d), SEA + this.K.up, l.z + l.uz * Math.min(s, l.d)); }
  head(s) { let l = this.L[0]; for (const q of this.L) { l = q; if (s <= q.d) break; s -= q.d; } return Math.atan2(-l.ux, -l.uz); }
  put(p) { const S = this.S; S.g.position.copy(p); S.g.rotation.set(0, this.yaw, 0); S.sync(); }
  get left() { return this.len - this.s; }
  // The nose of the machine, on the ice.
  nose() { return this.s + Math.abs(this.K.at[0]); }
  // How far it is to the nearest drum: solid steel, for you and for every bolt.
  gap(x, y, z, n) {
    if (this.over) return 1e9; const K = this.K; a.set(x, y, z).applyMatrix4(this.S.inv); let m = 1e9; const ax = Math.abs(a.x) - K.W - 5; for (const z0 of K.at) { const dz = a.z - z0, l = Math.hypot(a.y, dz), rr = l - K.R * 1.03, g = ax > 0 && rr > 0 ? Math.hypot(ax, rr) : Math.max(ax, rr); if (g >= m) continue; m = g; if (n) { if (rr > ax) n.set(0, a.y / (l || 1), dz / (l || 1)); else n.set(Math.sign(a.x), 0, 0); } } if (n) { n.y += .5; n.applyQuaternion(this.S.quat).normalize(); } return m;
  }
  get dead() { return !!this.over; }
  sink(g, plate) { if (this.sinking) return; this.sinking = .001; this.plate = plate; this.halt = true; const S = this.S; this.tail = this.s + this.K.at[0] * -1 > plate.at ? 1 : 0; S.dying = .001; for (const P of S.parts) if (P.foe) { g.drop(P); if (P.gun) P.cool = 99; } this.down?.(g, this); }
  update(dt, g) {
    const S = this.S, K = this.K, p = g.p; if (this.over) return; this.t += dt; const big = S.kind === 'press' ? 1.9 : 1, near = S.pos.distanceTo(p.pos);
    if (this.sinking) return this.fall(dt, g, near, big); S.vel.set(0, 0, 0); if (S.dead) return;
    const go = this.t > this.wait && !this.halt && !g.result; this.sp = damp(this.sp, go ? Math.max(this.hurry || 0, this.v * this.slow) : 0, this.hurry ? 1.3 : .8, dt); this.tock(dt); this.s = Math.min(this.len, this.s + this.sp * dt); this.at(this.s, a); const h = this.head(this.s), dy = Math.atan2(Math.sin(h - this.yaw), Math.cos(h - this.yaw)); this.yaw += clamp(dy, -.12 * dt, .12 * dt); if (Math.abs(dy) > .02 && this.sp > 1) { this.x0 = a.x; this.z0 = a.z; }
    a.y += Math.sin(this.t * 2.1) * .5 * Math.min(1, this.sp / 8); this.put(a); S.g.rotation.z = Math.sin(this.t * 1.3) * .004; b.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); S.vel.copy(b).multiplyScalar(this.sp); const w = this.sp / K.R * dt; for (const m of this.drums) m.rotation.x -= w; for (const m of this.fly_) m.rotation.x -= dt * (.4 + this.sp * .09);
    if (this.i >= 0 && g.land?.track) g.land.track(this.i, this.x0, this.z0, a.x + b.x * K.at[0] * -1, a.z + b.z * K.at[0] * -1, K.W, T2 * K.R / (S.kind === 'press' ? 22 : 18), K.W * 2 / (S.kind === 'press' ? 9 : 6));
    if (near < 2600) { const q = g.quality ? 1 : .5, N = this.sp / 16; // snow off the front drum, ice dust along the sides, smoke
      if (Math.random() < dt * 42 * q * N * big) { a.set(sym(K.W), -K.R + 4, K.at[0] - K.R * .7).applyMatrix4(S.g.matrixWorld); g.fx.p(a.x, a.y, a.z, b.x * rnd(10, 40) + sym(16), rnd(12, 46) * big, b.z * rnd(10, 40) + sym(16), rnd(.8, 1.8), 8 * big, 30 * big, .82, .87, .95, .34, 0); } if (Math.random() < dt * 20 * q * N * big) { const s = Math.random() < .5 ? 1 : -1; a.set(s * (K.W + 12), -K.R + 4, rnd(K.at[0], -K.at[0])).applyMatrix4(S.g.matrixWorld); g.fx.p(a.x, a.y, a.z, sym(8) - b.z * s * -14, rnd(6, 20), sym(8), rnd(1, 2), 9, 34, .8, .85, .93, .24, 0); }
      this.doors.material.color.copy(FLAME).multiplyScalar(.75 + .2 * Math.sin(this.t * 7) + .15 * Math.random()); const top = S.kind === 'press' ? [[-76, 474, 30], [76, 474, 30], [-76, 424, 250], [76, 424, 250]] : [[-44, 238, 24], [44, 238, 24], [0, 206, 58]]; if (Math.random() < dt * 34 * q * this.slow * (this.hurry ? 2.2 : 1)) { a.set(...top[(Math.random() * top.length) | 0]).applyMatrix4(S.g.matrixWorld); const hot = Math.random() < (this.hurry ? .7 : .3); g.fx.p(a.x + sym(4), a.y, a.z + sym(4), 16 + sym(6), rnd(26, 48) * big ** .5, sym(8), rnd(3, 5), 11 * big, 66 * big, .085, .08, .095, .62, 0); if (hot) g.fx.p(a.x + sym(5), a.y, a.z + sym(5), sym(12), rnd(40, 90), sym(12), rnd(.5, 1.1), 2, .4, 2.4, .9, .2, 1, 2); }
      if (near < 1500 && (this.rum = (this.rum || 0) - dt) <= 0 && this.sp > 3) { this.rum = 1.15 / Math.max(.5, N); play('grind', clamp(1 - near / 1500, .06, .7)); if (near < 700) g.shake = Math.max(g.shake, .1 * (1 - near / 700) * big); } g.lamp?.(S.pos.x + b.x * 300 * big, SEA + 60 * big, S.pos.z + b.z * 300 * big, 260 * big, FLAME, .5); }
  }
  // The ice is gone under one end. It hangs for a moment, tips, and goes down in steam.
  fall(dt, g, near, big) {
    const S = this.S, K = this.K, e = (this.sinking += dt), P = this.plate, end = this.tail ? 1 : -1, u = S.mat.userData.u, D = big > 1 ? 11 : 7.5; if (!this.hit) { this.hit = true; g.land?.open(P.p); play('icebreak'); play('boom2', .9); g.shake = Math.max(g.shake, clamp(1.3 - near / 2200, .2, 1)); g.slowT = .8; g.slow = .3; buzz([60, 30, 160]); g.wet?.go(P.p.x, P.p.z, P.p.r * .62, big > 1 ? 360 : 215, .5); g.fx.wave(a.set(P.p.x, SEA + 10, P.p.z), P.p.r * 2, HDR(1.4, 2.4, 2.8), 1.1); }
    this.tock(dt, true); const k = clamp((e - .25) / D, 0, 1), tip = Math.min(1, k * 1.7) ** 1.5, dn = Math.max(0, k - .16) / .84; S.g.rotation.set(end * tip * .62 * (big > 1 ? .7 : 1), this.yaw, Math.sin(e * 1.7) * .02 + tip * .16, 'YXZ'); this.at(this.s, a); S.g.position.set(a.x, a.y - tip * K.R * 1.1 - dn ** 1.6 * (big > 1 ? 1250 : 560), a.z); S.g.position.x += (P.p.x - a.x) * tip * .4; S.g.position.z += (P.p.z - a.z) * tip * .4; S.sync(); for (const m of this.drums) m.rotation.x -= dt * 2.4 * (1 - k); this.doors.material.color.copy(FLAME).multiplyScalar(Math.max(0, 1 - k * 3) * (.5 + .5 * Math.random())); u.heat.value = Math.max(0, .5 - k * .7) * Math.min(1, e); u.power.value = Math.random() < .35 + k * .5 ? .05 : .8 * (1 - k); S.vel.set(0, 0, 0);
    const q = g.quality ? 1 : .5; if (near < 3000) { for (let i = 0; i < 3; i++) if (Math.random() < dt * 60 * q) { const t = rnd(T2), d = P.p.r * rnd(.4, 1); a.set(P.p.x + Math.cos(t) * d, SEA + 3, P.p.z + Math.sin(t) * d); g.fx.p(a.x, a.y, a.z, Math.cos(t) * rnd(4, 30), rnd(40, 130) * big ** .5 * (1 - k * .5), Math.sin(t) * rnd(4, 30), rnd(1, 2), 10 * big, 40 * big, .78, .86, .94, .4, 0); } if (Math.random() < dt * 34 * q) { a.set(sym(K.W), rnd(-20, 60), rnd(K.at[0], -K.at[0])).applyMatrix4(S.g.matrixWorld); if (a.y < SEA + 60) g.fx.p(a.x, SEA + 8, a.z, sym(20), rnd(50, 110), sym(20), rnd(1.6, 3), 18 * big, 90 * big, .9, .92, .96, .32, 0); } }
    if ((this.pop = (this.pop || .4) - dt) <= 0 && k < .92) { this.pop = rnd(.25, .7); g.spot(S, a); if (a.y > SEA - 10) { g.fx.boom(a, rnd(1, 2.2) * big ** .6); play('boom', clamp(1.1 - near / 1800, .1, .8)); } } if (k > .3 && !this.moan) { this.moan = true; play('groan'); } if (k > .62 && !this.gulp) { this.gulp = true; g.wet?.go(P.p.x, P.p.z, P.p.r * .4, big > 1 ? 260 : 150, .3); play('blow'); } if (Math.random() < dt * 1.2) g.shake = Math.max(g.shake, .22 * clamp(1.4 - near / 1500, 0, 1));
    if (k >= 1) { this.over = true; S.dead = true; S.gone = 30; S.g.visible = false; g.after?.(.1, () => {}); }
  }
  dispose() { this.over = true; this.doors.material.dispose(); this.dialM?.dispose(); }
}
