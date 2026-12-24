// The machines of the Sunmill: wheels that turn in the fire, gates that slide, yokes over the gorge, spouts of flame, and the pins that hold a wheel in its place.
import * as THREE from 'three';
import { Hull, trap, rect, merge, box, ball, rng } from './geo.js';
import { hullMat, Capital } from './capital.js';
import { V, Q, HDR, rnd, sym } from './math.js';

const T = Math.PI * 2, B1 = '#a8743e', B2 = '#7c5230', B3 = '#c99a58', B4 = '#4a3a3c', VG = '#3f7a70', STEEL = '#5a5f7c', HX = [B1, B2, B3, B4, VG, B1, B2];
const Zed = new THREE.Vector3(0, 0, 1), q1 = Q(), a = V(), b = V(), cache = {}, LAMP = HDR(2.2, 1.05, .32), HEART = HDR(4.6, 3, 1.2), BLAZE = HDR(3, 1.2, .3), GO = HDR(.6, 3, 1.4);
const glowM = {}, glow = (c) => (glowM[c.getHexString() + c.r] ||= new THREE.MeshBasicMaterial({ color: c }));
// a four-cornered piece of a ring, or of a spoke that gets wider on its way out
const arc = (z, r0, r1, t0, t1) => { const q = (r, t) => [Math.cos(t) * r, Math.sin(t) * r]; return { z, p: [q(r1, t1), q(r1, t0), q(r0, t0), q(r0, t1)] }; };
const spoke = (z, r0, w0, r1, w1, t) => { const c = Math.cos(t), s = Math.sin(t), q = (r, w) => [c * r - s * w, s * r + c * w]; return { z, p: [q(r1, w1), q(r1, -w1), q(r0, -w0), q(r0, w0)] }; };
const disc = (z, r, n = 12, x = 0, y = 0) => ({ z, p: Array.from({ length: n }, (_, i) => { const t = -i / n * T; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; }) });
const ringed = (h, z0, z1, r0, r1, n, c, alt = c, from = 0, to = T) => { for (let i = 0; i < n; i++) { const t0 = from + (to - from) * i / n, t1 = from + (to - from) * (i + 1) / n; h.block(arc(z0, r0, r1, t0, t1), arc(z1, r0, r1, t0, t1), i % 2 ? alt : c); } };

export const WHEEL = { n: 8, r: 520, pin: 300, sail: .2, axle: 420 };
export const SHAPES = {
  // A mill wheel with eight sails and a bowl of fire at the end of each arm. It turns about its own z axis.
  wheel(h, L) {
    const { n, r, sail } = WHEEL, g = rng(9); h.block(disc(-64, 62), disc(-44, 88), B3).block(disc(-44, 88), disc(44, 88), B1).block(disc(44, 88), disc(64, 62), B3); ringed(h, -22, 22, 196, 214, 32, B2, VG); ringed(h, -34, 34, r - 40, r - 12, 48, B1, B2); ringed(h, -20, 20, r - 12, r, 48, B4);
    for (let i = 0; i < n; i++) {
      const t = i / n * T; h.block(spoke(-15, 80, 22, r - 34, 13, t), spoke(15, 80, 22, r - 34, 13, t), B3); h.block(arc(-9, 222, 392, t - sail, t + sail), arc(9, 222, 392, t - sail, t + sail), i % 2 ? VG : B2);
      for (const s of [1, -1]) { const u = t + s * sail; h.block(spoke(-13, 212, 5, 404, 5, u), spoke(13, 212, 5, 404, 5, u), B1); for (let k = 1; k < 4; k++) h.block(arc(-12, 222 + k * 42, 227 + k * 42, t, t + s * sail), arc(12, 222 + k * 42, 227 + k * 42, t, t + s * sail), B4, false); }
      h.block(arc(-84, r - 74, r - 40, t - .075, t + .075), arc(84, r - 74, r - 40, t - .075, t + .075), B4); L.fire.push(new THREE.SphereGeometry(27, 12, 8).scale(1, 1, 2.6).translate(Math.cos(t) * (r - 82), Math.sin(t) * (r - 82), 0)); for (const s of [1, -1]) L.lamp.push(new THREE.BoxGeometry(150, 3, 2).translate(155 + 160, s * 13.5, 15.5).rotateZ(t), new THREE.BoxGeometry(150, 3, 2).translate(155 + 160, s * 13.5, -15.5).rotateZ(t));
      const u = t + T / n / 2; h.block(spoke(-10, 398, 5, r - 36, 9, u), spoke(10, 398, 5, r - 36, 9, u), B2);
    }
    for (let i = 0; i < 90; i++) { const t = g() * T, q = r - 30 + g() * 22, z = g() < .5 ? -36 : 36; h.box(Math.cos(t) * q, Math.sin(t) * q, z, 6 + g() * 12, 6 + g() * 12, 8, HX[(g() * 7) | 0]); } return r + 10;
  },
  // What the wheel hangs in: a frame behind it, on two legs that stand in the pool.
  frame(h, L) {
    const P = WHEEL.pin, y0 = -560; h.block(disc(-150, 74), disc(-78, 96), B2).block(disc(-190, 50), disc(-150, 74), B4); for (const s of [1, -1]) { h.block(trap(-170, 30, 0, 44, y0, s * 0), trap(-168, 30, 0, 44, y0, s * 0), B4, false); const x = s * 330; h.block({ z: -176, p: [[s > 0 ? 20 : -60, 40], [s > 0 ? 60 : -20, 40], [x + 46, y0], [x - 46, y0]] }, { z: -112, p: [[s > 0 ? 20 : -60, 40], [s > 0 ? 60 : -20, 40], [x + 46, y0], [x - 46, y0]] }, B1); }
    for (const t of PINS) { h.block(spoke(-146, 70, 26, P + 34, 17, t), spoke(-92, 70, 26, P + 34, 17, t), B1).block(disc(-150, 46, 10, Math.cos(t) * P, Math.sin(t) * P), disc(-84, 38, 10, Math.cos(t) * P, Math.sin(t) * P), B3); for (const s of [1, -1]) L.lamp.push(new THREE.BoxGeometry(180, 4, 3).translate(170, s * 14, -91).rotateZ(t)); } ringed(h, -140, -110, P - 12, P + 12, 24, B2, B4, .3, .3 + T); return 700;
  },
  // Two leaves with a window between them. The pair slides, so the window never stays where it was.
  leaves(h, L) {
    for (const s of [1, -1]) { h.block(rect(-13, 190, -170, 190, s * 258), rect(13, 190, -170, 190, s * 258), B2).block(rect(-20, 11, -170, 200, s * 74), rect(20, 11, -170, 200, s * 74), B3); for (let k = 0; k < 4; k++) h.block(rect(-19, 176, -120 + k * 84, -106 + k * 84, s * 258), rect(19, 176, -120 + k * 84, -106 + k * 84, s * 258), B4, false); for (const z of [-21.5, 21.5]) for (let k = 0; k < 6; k++) L.lamp.push(new THREE.BoxGeometry(5, 26, 2.4).translate(s * 74, -92 + k * 50, z)); } return 500;
  },
  // The same thing lying down: the window goes up and down.
  shelves(h, L) {
    h.block(rect(-13, 400, 92, 330), rect(13, 400, 92, 330), B2).block(rect(-13, 400, -420, -92), rect(13, 400, -420, -92), B2); for (const s of [1, -1]) { h.block(rect(-20, 400, s > 0 ? 80 : -102, s > 0 ? 102 : -80), rect(20, 400, s > 0 ? 80 : -102, s > 0 ? 102 : -80), B3); for (const z of [-21.5, 21.5]) for (let k = -5; k < 6; k++) L.lamp.push(new THREE.BoxGeometry(26, 5, 2.4).translate(k * 50, s * 91, z)); for (let k = -4; k < 5; k++) h.block(rect(-19, 7, s > 0 ? 106 : -300, s > 0 ? 300 : -106, k * 84), rect(19, 7, s > 0 ? 106 : -300, s > 0 ? 300 : -106, k * 84), B4, false); } return 580;
  },
  // A bent beam from wall to wall with lanterns under it.
  yoke(h, L) { ringed(h, -20, 20, 214, 246, 14, B1, B2, -.35, Math.PI + .35); ringed(h, -28, 28, 224, 236, 14, B4, B4, -.35, Math.PI + .35); for (let i = 1; i < 6; i++) { const t = i / 6 * Math.PI, x = Math.cos(t) * 214, y = Math.sin(t) * 214, l = 14 + (i % 2) * 12; h.box(x, y - l / 2, 0, 2.4, l, 2.4, B4); L.fire.push(new THREE.SphereGeometry(6.5, 8, 6).translate(x, y - l - 5, 0)); } return 262; },
  // A chimney on the wall that breathes sparks.
  stack(h, L) { h.block(rect(-34, 34, -150, 60), rect(34, 34, -150, 60), B2).block(trap(-26, 18, 170, 30, 60), trap(26, 18, 170, 30, 60), B1).block(rect(-24, 24, 170, 184), rect(24, 24, 170, 184), B3); for (const z of [-35, 35]) for (let k = 0; k < 4; k++) L.lamp.push(new THREE.BoxGeometry(34, 5, 2).translate(0, -40 + k * 26, z)); return 240; },
};
export const PINS = [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6];
const shape = (kind) => (cache[kind] ||= (() => { const h = new Hull(1e6), L = { lamp: [], fire: [] }, r = SHAPES[kind](h, L); const j = (l) => (l.length ? merge(l.map((g) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; })) : null); return { geo: h.geometry(0), solids: h.solids, r, lamp: j(L.lamp), fire: j(L.fire), dress: L.dress, tint: L.tint }; })());

// Something solid that may move. `tick(dt, game, this)` moves it.
export class Works {
  constructor(g, kind, pos, o = {}) {
    const S = shape(kind); this.kind = kind; this.s = o.scale || 1; this.solids = S.solids; this.r = S.r * this.s; this.R0 = S.r; this.g = new THREE.Group(); this.mat = hullMat({ lamp: o.lamp || '#ffc070' }); const m = new THREE.Mesh(S.geo, this.mat); m.castShadow = m.receiveShadow = true; this.g.add(m); if (S.lamp) this.g.add(new THREE.Mesh(S.lamp, glow(S.tint?.[0] || LAMP))); if (S.fire) this.g.add((this.bowls = new THREE.Mesh(S.fire, glow(S.tint?.[1] || HEART)))); S.dress?.(this.g);
    this.pos = this.g.position; this.pos.copy(pos); this.home = this.pos.clone(); this.g.scale.setScalar(this.s); this.base = Q().setFromEuler(new THREE.Euler(0, o.yaw || 0, 0)); this.ang = o.ang || 0; this.w = o.turn || 0; this.vel = V(); this.still = this.live = true; this.inv = new THREE.Matrix4(); this.tick = o.tick; this.t = o.ph || 0; this.sync(); g.scene.add(this.g); g.blocks.push(this);
  }
  sync() { this.g.quaternion.copy(this.base).multiply(q1.setFromAxisAngle(Zed, this.ang)); this.g.updateMatrixWorld(true); this.inv.copy(this.g.matrixWorld).invert(); }
  update(dt, g) { this.t += dt; if (this.w) this.ang += this.w * dt; this.tick?.(dt, g, this); if (this.w || this.tick) this.sync(); if (this.lampAt && g.quality) for (const [x, y, z, r, k] of this.lampAt) { a.set(x, y, z).applyMatrix4(this.g.matrixWorld); g.lamp?.(a.x, a.y, a.z, r, BLAZE, k); } }
  gap(x, y, z, n) { const r = this.r; this.r = this.R0; const m = this.s === 1 ? 0 : 1, v = m && Capital.prototype.gap.call({ solids: this.solids, inv: this.inv, r: this.R0, g: this.g }, x, y, z, n); this.r = r; const d = m ? v * this.s : Capital.prototype.gap.call(this, x, y, z, n); if (n && this.window) { b.set(x, y, z).applyMatrix4(this.inv); if (Math.abs(b.z) < 90) { if (this.window === 'x') a.set(-Math.sign(b.x), 0, 0); else a.set(0, -Math.sign(b.y), 0); n.multiplyScalar(.45).add(a.applyQuaternion(this.g.quaternion)).normalize(); } } return d; }   // near a sliding gate, "away from it" means towards its window
  at(x, y, z, out) { return out.set(x, y, z).applyMatrix4(this.g.matrixWorld); }
  // Would something that flies from A to B at speed v get between the sails? Each step looks at where the wheel will be by then.
  clear(A, B, v, room = 5) { const L = a.subVectors(B, A).length(), ang = this.ang; b.copy(a).divideScalar(L); let ok = true; for (let s = Math.max(0, L - 330 * this.s); s < L - 20 && ok; s += 9) { a.copy(A).addScaledVector(b, s); this.ang = ang + this.w * s / v; this.sync(); if (this.gap(a.x, a.y, a.z, null) < room) ok = false; } this.ang = ang; this.sync(); return ok; }
  dispose() { this.g.removeFromParent(); this.mat.dispose(); }
}
// The two sliding gates.
export const slider = (g, kind, pos, yaw, o = {}) => { const S = new Works(g, kind, pos, { yaw, ph: o.ph, tick(dt, g, s) { const k = Math.sin(s.t * (o.speed || .8)) * (o.far || 60); s.pos.copy(s.home); if (kind === 'leaves') s.pos.addScaledVector(a.set(1, 0, 0).applyQuaternion(s.base), k); else s.pos.y += k; } }); S.window = kind === 'leaves' ? 'x' : 'y'; S.lampAt = [[74, 0, 30, 150, .45], [-74, 0, 30, 150, .45]]; return S; };

// ---- fire that jumps out of the river. It glows and bubbles first.
let spoutG; const spoutM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { T: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying vec2 u; varying float f; uniform float T, k; void main(){ u = uv; vec3 p = position; float w = 1. + .25 * sin(p.y * 9. - T * 14.) * p.y; p.xz *= w; vec4 q = modelViewMatrix * vec4(p, 1.); f = abs(dot(normalize(normalMatrix * normal), normalize(-q.xyz))); gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec2 u; varying float f; uniform float T, k; void main(){ float s = sin(u.x * 25. + T * 6. + sin(u.y * 9. - T * 11.) * 2.) * .5 + .5, a = f * f * (1. - u.y) * k * (.55 + .45 * s) * smoothstep(0., .04, u.y); gl_FragColor = vec4(mix(vec3(2.6, .5, .12), vec3(4.4, 3., 1.3), f * (1. - u.y)) * a, 1.); }' });
export class Spout {
  constructor(g, x, y, z, o = {}) { spoutG ||= [new THREE.CylinderGeometry(.5, 1, 1, 18, 10, true).translate(0, .5, 0), new THREE.CylinderGeometry(.2, .5, 1, 14, 8, true).translate(0, .5, 0)]; this.ghost = this.live = true; this.g = new THREE.Group(); this.pos = this.g.position.set(x, y, z); this.M = spoutM(); this.g.add(new THREE.Mesh(spoutG[0], this.M), new THREE.Mesh(spoutG[1], this.M)); this.r = o.r || 30; this.high = o.high || 330; this.every = o.every || 3.4; this.t = o.ph || 0; this.k = 0; this.g.visible = false; g.scene.add(this.g); g.blocks.push(this); }
  update(dt, g) {
    this.t += dt; const L = Math.hypot(g.p.pos.x - this.pos.x, g.p.pos.z - this.pos.z); if (L > 1700) { this.g.visible = false; return; } const t = this.t % this.every, on = t > 1.1 && t < 2.5; this.k += ((on ? 1 : 0) - this.k) * (1 - Math.exp(-(on ? 9 : 5) * dt)); this.g.visible = this.k > .02; this.g.scale.set(this.r, this.high * this.k, this.r); this.M.uniforms.T.value = this.t; this.M.uniforms.k.value = this.k * .8;
    if (t < 1.1 && Math.random() < dt * 34) g.fx.p(this.pos.x + sym(this.r), this.pos.y + 4, this.pos.z + sym(this.r), sym(8), rnd(20, 90 * t + 30), sym(8), rnd(.4, .9), 5, 14, 1, .5, .16, .8, 1); if (this.k > .1) { g.lamp?.(this.pos.x, this.pos.y + this.high * .35 * this.k, this.pos.z, 300, BLAZE, .75 * this.k); if (Math.random() < dt * 40) g.fx.p(this.pos.x + sym(12), this.pos.y + rnd(this.high * this.k), this.pos.z + sym(12), sym(40), rnd(40, 130), sym(40), rnd(.4, 1), 2, .4, 1, .6, .2, .9, 2); }
    if (this.k > .5 && L < this.r * .85 && g.p.pos.y < this.pos.y + this.high * .85 && !g.dead && (this.hit || 0) < g.t) { this.hit = g.t + .5; g.hurt(14, false, this.pos); g.shake = Math.max(g.shake, .5); }
  }
  gap() { return 1e9; } dispose() { this.g.removeFromParent(); this.M.dispose(); }
}

// ---- a pin: the glowing bolt that keeps a wheel on its frame. Only a sunshot can break it.
export class Pin {
  constructor(g, wheel, t) { this.ghost = this.live = this.pin = true; this.wheel = wheel; const k = wheel.s, P = WHEEL.pin; this.g = new THREE.Group(); this.pos = this.g.position; a.set(Math.cos(t) * P * k, Math.sin(t) * P * k, -62 * k).applyQuaternion(wheel.base); this.pos.copy(wheel.home).add(a); this.r = 30 * k; this.core = new THREE.Mesh(new THREE.IcosahedronGeometry(21 * k, 2), new THREE.MeshBasicMaterial({ color: HEART.clone() })); this.cage = new THREE.Mesh(new THREE.TorusGeometry(31 * k, 3 * k, 6, 20), glow(LAMP)); this.cage.quaternion.copy(wheel.base); this.g.add(this.core, this.cage); this.n = V(0, 0, 1).applyQuaternion(wheel.base); this.t = Math.random() * 6; g.scene.add(this.g); g.blocks.push(this); }
  update(dt, g) { this.t += dt; if (this.gone) return; this.core.scale.setScalar(1 + Math.sin(this.t * 5) * .1); this.core.material.color.copy(HEART).multiplyScalar(.7 + .3 * Math.sin(this.t * 5)); this.cage.scale.setScalar(1 + Math.sin(this.t * 5 + 1) * .05); g.lamp?.(this.pos.x + this.n.x * 30, this.pos.y + this.n.y * 30, this.pos.z + this.n.z * 30, 260 * this.wheel.s + 60, HEART, .7); }
  gap() { return 1e9; } dispose() { this.g.removeFromParent(); this.core.material.dispose(); this.core.geometry.dispose(); this.cage.geometry.dispose(); }
}
export { HEART, GO, BLAZE };

// ---- a river of star fire that hangs in space, along a line of points. It burns whoever touches it, and it writhes more the freer it gets.
export class Stream {
  constructor(g, pts, r) {
    this.ghost = this.live = true; this.R = r; this.c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))); const L = this.c.getLength(), n = Math.min(260, Math.round(L / 60)); this.line = this.c.getSpacedPoints(Math.round(L / 45)); this.pos = this.line[(this.line.length / 2) | 0]; this.r = r; this.t = { value: 0 }; this.free = { value: 0 }; this.wild = 0;
    const mat = (k) => new THREE.ShaderMaterial({ transparent: k > 0, depthWrite: !k, blending: k ? THREE.AdditiveBlending : THREE.NormalBlending, side: k ? THREE.BackSide : THREE.FrontSide, uniforms: { T: this.t, F: this.free }, vertexShader: 'varying vec2 u; varying float f; uniform float T, F; void main(){ u = vec2(uv.x * ' + (L / 100).toFixed(2) + ', uv.y); vec3 p = position + normal * (sin(u.x * 1.7 - T * 5. + uv.y * 12.566) * .09 + sin(u.x * .7 - T * 3.) * .08) * ' + r.toFixed(1) + '; p += vec3(sin(u.x * .23 - T * 1.6), cos(u.x * .19 - T * 1.3), sin(u.x * .15 - T)) * F; vec4 q = modelViewMatrix * vec4(p, 1.); f = abs(dot(normalize(normalMatrix * normal), normalize(-q.xyz))); gl_Position = projectionMatrix * q; }',
      fragmentShader: k ? 'varying vec2 u; varying float f; void main(){ gl_FragColor = vec4(vec3(1.5, .42, .2) * pow(f, 2.6) * .55, 1.); }' : 'varying vec2 u; varying float f; uniform float T; float hh(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.71))) * 43758.5); } float nz(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); } void main(){ float a = u.y * 6.28318; vec3 p = vec3(u.x * .9 - T * 2.4, cos(a) * 1.6, sin(a) * 1.6); float n = nz(p) * .55 + nz(p * 2.3 + 4.) * .3 + nz(p * 5.1) * .15; vec3 k = mix(vec3(.7, .08, .2), vec3(2.6, .75, .22), smoothstep(.25, .5, n)); k = mix(k, vec3(4.4, 3., 1.4), smoothstep(.5, .72, n)); gl_FragColor = vec4(k * (.55 + .6 * f), 1.); }' });
    const tube = (q, s) => new THREE.TubeGeometry(this.c, n, q, s); this.g = new THREE.Group(); this.M = [mat(0), mat(1)]; this.g.add(new THREE.Mesh(tube(r, 14), this.M[0]), new THREE.Mesh(tube(r * 2.3, 12), this.M[1])); g.scene.add(this.g); g.blocks.push(this);
  }
  near(p, out) { let m = 1e12; for (const q of this.line) { const d = q.distanceToSquared(p); if (d < m) { m = d; out.copy(q); } } return Math.sqrt(m); }
  // The way along the stream at the point closest to p.
  way(p) { let k = 0, m = 1e12; this.line.forEach((q, i) => { const d = q.distanceToSquared(p); if (d < m) { m = d; k = i; } }); return this.line[Math.min(this.line.length - 1, k + 1)].clone().sub(this.line[Math.max(0, k - 1)]).normalize(); }
  update(dt, g) { this.t.value += dt; this.free.value += (this.wild - this.free.value) * Math.min(1, dt * .7); const d = this.near(g.p.pos, a); if (d < 900) { g.lamp?.(a.x, a.y, a.z, 700, BLAZE, 1.5); if (Math.random() < dt * 30) g.fx.p(a.x + sym(this.R), a.y + sym(this.R), a.z + sym(200), sym(60), sym(60), sym(60), rnd(.5, 1.2), 2.4, .4, 1, .6, .22, .9, 2); } if (d < this.R + 12 && !g.dead && !g.result && (this.hit || 0) < g.t) { this.hit = g.t + .45; g.hurt(12, false, a); g.shake = Math.max(g.shake, .5); g.onEvent('note', 'The stream burns. Keep off it'); } }
  gap() { return 1e9; } dispose() { this.g.removeFromParent(); this.g.traverse((o) => o.geometry?.dispose()); this.M.forEach((m) => m.dispose()); }
}
