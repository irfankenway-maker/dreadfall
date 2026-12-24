// The Night Loom from the inside: a long hall whose walls are a formula, two sheets of glowing thread that open and close along it, the machines that work between them, and the round room where the spindle turns.
import * as THREE from 'three';
import { Hull, rect, trap, merge, rng } from './geo.js';
import { hullMat } from './capital.js';
import { SHAPES, Works } from './mill.js';
import { LOOM, ringZ, drumY, oct } from './loomships.js';
import { V, Q, HDR, rnd, sym, clamp } from './math.js';
import { play } from './audio.js';

const T2 = Math.PI * 2, a = V(), b = V(), c = V(), n1 = V(), q1 = Q(), f1 = (x) => x.toFixed(5), ss = (p, q, x) => { const t = clamp((x - p) / (q - p), 0, 1); return t * t * (3 - 2 * t); };
export const ROSE = HDR(2.5, .72, .95), MILK = HDR(2.6, 1.75, 1.6), COOL = HDR(.75, 1.5, 2.3), WARN = HDR(3, .45, .2), HOTR = HDR(3.2, 1.1, 1.2);
const I1 = '#d8dcec', I2 = '#aeb6d4', I3 = '#7d88b0', N1 = '#3d4a78', N2 = '#2a3560', N3 = '#1c2548', BR = '#c9945c', DX = [N1, N2, N3, N2, I3, N1, N3, BR];

// ---------------------------------------------------------------- threads of light: straight lines that shiver, carry sparks of light along them, and curl up when they are cut
const strG = (n = 14) => { const g = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let i = 0; i <= n; i++) { P.push(-1, i / n, 0, 1, i / n, 0); if (i < n) { const o = i * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };
export class Strings {
  // list: [from, to, half width, phase]. They live in the space of whatever they are added to.
  constructor(list, o = {}) {
    const n = list.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 2).fill(-1), r = rng(o.seed || 3); list.forEach(([p, q, w = 1, ph], i) => { A.set([...p, w], i * 4); B.set([...q, ph ?? r()], i * 4); C[i * 2 + 1] = .6 + r() * .5; }); const g = strG(o.seg); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); this.cutA = new THREE.InstancedBufferAttribute(C, 2); g.setAttribute('iC', this.cutA); g.instanceCount = n;
    this.u = { T: { value: 0 }, col: { value: (o.col || ROSE).clone() }, k: { value: o.k ?? 1 }, sp: { value: o.speed ?? .5 } };
    this.M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: this.u, vertexShader: `attribute vec4 iA, iB; attribute vec2 iC; uniform float T; varying vec4 v; varying float D;
      void main(){ float t = position.y, cut = iC.x < 0. ? 0. : clamp((T - iC.x) * iC.y, 0., 1.); vec3 A = iA.xyz, d = iB.xyz - A; float l = length(d); vec3 n = d / max(l, .001), s = normalize(cross(n, abs(n.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), b = cross(n, s);
        float e = t * (1. - cut * cut * .85), am = cut > 0. ? l * .16 * sin(min(1., cut * 1.3) * 3.1416) * t : l * .0011 * sin(t * 3.1416), w = t * (cut > 0. ? 9. : 21.) - T * (cut > 0. ? 15. : 9.) + iB.w * 6.283; vec3 P = A + d * e + (s * sin(w) + b * cos(w * .8)) * am;
        vec4 q = modelViewMatrix * vec4(P, 1.), r = modelViewMatrix * vec4(P + n * l * .02, 1.); vec3 z = cross(r.xyz - q.xyz, q.xyz); z /= max(length(z), 1e-4); float W = max(iA.w, -q.z * .0012); q.xyz += z * position.x * W; v = vec4(position.x, t * l / 900., iB.w, (1. - cut) * min(1., iA.w / W * 1.6 + .25)); D = -q.z; gl_Position = projectionMatrix * q; }`,
      fragmentShader: `uniform vec3 col; uniform float T, k, sp; varying vec4 v; varying float D; void main(){ float h = 1. - abs(v.x), p = fract(v.y - T * sp + v.z), z = exp(-p * 9.) + exp(-(1. - p) * 40.); vec3 c = col * (h * h * .55 + smoothstep(.55, .95, h) * .5) * (.5 + 1.5 * z) + vec3(1.5) * smoothstep(.6, 1., h) * z * .7; gl_FragColor = vec4(c * v.w * k * exp(-D * .00016) * smoothstep(3., 30., D), 1.); }` });
    this.mesh = new THREE.Mesh(g, this.M); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.n = n;
  }
  cut(i) { if (this.cutA.array[i * 2] >= 0) return; this.cutA.array[i * 2] = this.u.T.value + Math.random() * .12; this.cutA.needsUpdate = true; }
  update(dt) { this.u.T.value += dt; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.M.dispose(); }
}

// Light wound up on a bobbin: glowing yarn, turn on turn. `fold` lets it take part in the fall of the hall.
const FOLD = `attribute vec2 cen; uniform float Zc; vec3 fold(vec3 p){ float k = smoothstep(-20., 460., p.z - Zc); if (k <= 0.) return p; float an = k * 2.2 * sin(p.z * .013); vec2 q = (p.xy - cen) * mix(1., .1, k); q = mat2(cos(an), sin(an), -sin(an), cos(an)) * q; return vec3(cen + q, p.z - k * 190.); }\n`;
const woundM = (u = {}, folds = false) => new THREE.ShaderMaterial({ uniforms: { T: { value: 0 }, k: { value: 1 }, col: { value: ROSE.clone() }, Zc: { value: 1e9 }, ...u }, vertexShader: (folds ? FOLD : '') + `varying vec2 w; varying float f, D; void main(){ w = uv; vec4 p = modelViewMatrix * vec4(${folds ? 'fold(position)' : 'position'}, 1.); f = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); D = -p.z; gl_Position = projectionMatrix * p; }`, fragmentShader: `uniform vec3 col; uniform float T, k; varying vec2 w; varying float f, D; void main(){ float far = smoothstep(2200., 500., D), a = w.x * 6.283, y = w.y + sin(a - T * 5.) * .06, s = .5 + .5 * sin(y * 6.283), g = .5 + .5 * sin(w.y * .7 + sin(a) * .5); s = mix(.5, s * s, far); float run = exp(-fract(w.x - T * .8 + w.y * .13) * 7.); vec3 c = col * (.08 + s * (.34 + .3 * g) + run * .35 * s); gl_FragColor = vec4(c * (.25 + .85 * f * f) * k + vec3(.03, .02, .05), 1.); }` });
// A bobbin's worth of yarn, standing up or lying along z. Every turn of thread is `pitch` wide.
const yarn = (r, len, pitch = 7, up = true) => { const g = new THREE.CylinderGeometry(r, r, len, 20, 1, true).toNonIndexed(), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setY(i, U.getY(i) * len / pitch); return up ? g : g.rotateX(Math.PI / 2); };
const share = { m: null }, wound = () => (share.m ||= woundM()); export const wind = (dt) => { if (share.m) share.m.uniforms.T.value += dt; };

// ---------------------------------------------------------------- the machines. They hang in the hall in the plane across your way, like everything a Works is.
const plank = (h, ...l) => { const t = new Hull(1e6); for (const [p, q] of l) t.block(p, q, '#fff'); h.solids.push(...t.solids); };   // solid, but not drawn
Object.assign(SHAPES, {
  // Heddles: two combs, one from above and one from below. The gap between them travels up and down.
  heddle(h, L) {
    for (const s of [1, -1]) { const y = (p, q) => (s > 0 ? [p, q] : [-q, -p]); h.block(rect(-17, 330, ...y(84, 104)), rect(17, 330, ...y(84, 104)), I1, false).block(rect(-21, 334, ...y(89, 97)), rect(21, 334, ...y(89, 97)), BR, false).block(rect(-15, 330, ...y(196, 210)), rect(15, 330, ...y(196, 210)), I2, false); for (let k = -11; k < 12; k++) { h.block(rect(-5, 4.5, ...y(104, 400), k * 28), rect(5, 4.5, ...y(104, 400), k * 28), k % 2 ? I2 : I3, false); L.fire.push(new THREE.SphereGeometry(3.4, 6, 5).translate(k * 28, s * 112, 0)); } for (const z of [-18.5, 18.5]) for (let k = -5; k < 6; k++) L.lamp.push(new THREE.BoxGeometry(24, 4, 2.4).translate(k * 56, s * 93, z)); plank(h, [rect(-17, 330, ...y(84, 104)), rect(17, 330, ...y(84, 104))], [rect(-8, 330, ...y(104, 400)), rect(8, 330, ...y(104, 400))]); } L.tint = [COOL, ROSE]; return 520;
  },
  // The same lying on its side: the gap goes left and right.
  reeds(h, L) {
    for (const s of [1, -1]) { h.block(rect(-17, 10, -300, 300, s * 92), rect(17, 10, -300, 300, s * 92), I1, false).block(rect(-21, 4, -300, 300, s * 92), rect(21, 4, -300, 300, s * 92), BR, false).block(rect(-15, 7, -300, 300, s * 210), rect(15, 7, -300, 300, s * 210), I2, false); for (let k = -10; k < 11; k++) { h.block(rect(-5, 150, k * 28 - 4.5, k * 28 + 4.5, s * 252), rect(5, 150, k * 28 - 4.5, k * 28 + 4.5, s * 252), k % 2 ? I2 : I3, false); L.fire.push(new THREE.SphereGeometry(3.4, 6, 5).translate(s * 110, k * 28, 0)); } for (const z of [-18.5, 18.5]) for (let k = -4; k < 5; k++) L.lamp.push(new THREE.BoxGeometry(4, 24, 2.4).translate(s * 92, k * 56, z)); plank(h, [rect(-17, 10, -300, 300, s * 92), rect(17, 10, -300, 300, s * 92)], [rect(-8, 150, -300, 300, s * 252), rect(8, 150, -300, 300, s * 252)]); } L.tint = [COOL, ROSE]; return 500;
  },
  // The batten: a heavy comb on two arms that swings from side to side like a pendulum, from a pivot over the ceiling.
  batten(h, L) {
    for (const s of [1, -1]) h.block(rect(-9, 8, -170, 30, s * 46), rect(9, 8, -170, 30, s * 46), I2).block(rect(-12, 4, -170, 10, s * 46), rect(12, 4, -170, 10, s * 46), BR, false); h.block(rect(-26, 70, -190, -164), rect(26, 70, -190, -164), I1).block(trap(-20, 70, -190, 52, -262), trap(20, 70, -190, 52, -262), N1).block(trap(-28, 52, -200, 40, -250), trap(28, 52, -200, 40, -250), BR, false); for (let k = -5; k < 6; k++) h.block(rect(-15, 3.4, -286, -256, k * 9.4), rect(15, 3.4, -286, -256, k * 9.4), I1, false); for (const z of [-27.5, 27.5]) L.lamp.push(new THREE.BoxGeometry(116, 6, 2.4).translate(0, -177, z)); L.fire.push(new THREE.BoxGeometry(100, 5, 44).translate(0, -254, 0)); h.block(oct(-40, 24, 24), oct(40, 24, 24), N2, false); L.tint = [COOL, HOTR]; return 330;
  },
  // The pattern card: a disc that fills the hall and turns, with one round hole in it that is not in the middle.
  card(h, L) {
    const R = 330, r = CARD.r, o = CARD.off, N = 20; for (let i = 0; i < N; i++) { const t0 = i / N * T2, t1 = (i + 1) / N * T2, q = (t, k) => [o * (1 - k) + Math.cos(t) * (r + (R - r) * k), Math.sin(t) * (r + (R - r) * k)], s = (z, k0, k1) => ({ z, p: [q(t1, k1), q(t0, k1), q(t0, k0), q(t1, k0)] }); h.block(s(-14, 0, 1), s(14, 0, 1), i % 2 ? N1 : N2).block(s(-24, 0, .07), s(24, 0, .07), i % 2 ? I1 : I2).block(s(-20, .3, .34), s(20, .3, .34), BR, false).block(s(-18, .5, .53), s(18, .5, .53), I3, false); if (i % 2) h.block(s(-19, .1, .28), s(19, .1, .28), I3, false).block(s(-18, .36, .48), s(18, .36, .48), N3, false); const m = q((t0 + t1) / 2, .03); for (const z of [-25, 25]) L.lamp.push(new THREE.SphereGeometry(4.6, 7, 5).translate(m[0], m[1], z)); } const g = rng(6); for (let i = 0; i < 46; i++) { const t = g() * T2, k = 130 + g() * 170, x = Math.cos(t) * k, y = Math.sin(t) * k; if (Math.hypot(x - o, y) < r + 26) continue; for (const z of [-15.5, 15.5]) L.fire.push(new THREE.BoxGeometry(g() < .4 ? 22 : 9, 9, 2).translate(x, y, z)); } L.tint = [COOL, ROSE]; return R + 6;
  },
  // A shuttle: a boat as long as a house that shoots from wall to wall. Its long side is z here, so it is put in sideways.
  shuttle(h, L) {
    const S = [[-96, 3, 4], [-74, 15, 13], [-34, 24, 19], [34, 24, 19], [74, 15, 13], [96, 3, 4]]; for (let i = 0; i < 5; i++) h.block(oct(S[i][0], S[i][1], S[i][2]), oct(S[i + 1][0], S[i + 1][1], S[i + 1][2]), i === 2 ? I2 : I1); for (const s of [1, -1]) h.block(oct(Math.min(s * 96, s * 118), s > 0 ? 3 : .6, 3), oct(Math.max(s * 96, s * 118), s > 0 ? .6 : 3, 3), BR, false).block(rect(-60, 3, -4, 4, s * 23.5), rect(60, 3, -4, 4, s * 23.5), BR, false); L.lamp.push(new THREE.BoxGeometry(5, 5, 128).translate(0, 19, 0), new THREE.BoxGeometry(5, 5, 128).translate(0, -19, 0)); L.dress = (g) => { const m = new THREE.Mesh((share.yb ||= yarn(21.5, 58, 6, false)), wound()); g.add(m); }; L.tint = [WARN, ROSE]; return 124;
  },
  // A bobbin as thick as a tower, standing from floor to ceiling and spinning.
  bobbin(h, L) { drumY(h, 46, -330, 330, N2, true); for (const y of [-110, 0, 110]) { drumY(h, 60, y - 7, y + 7, I1, true); drumY(h, 64, y - 2.5, y + 2.5, BR, false); } L.dress = (g) => { for (const y of [-165, -55, 55, 165]) { const m = new THREE.Mesh((share.yp ||= yarn(50, 94, 8)), wound()); m.position.y = y; g.add(m); } }; for (const y of [-110, 0, 110]) for (let i = 0; i < 8; i++) L.lamp.push(new THREE.BoxGeometry(6, 3, 6).translate(Math.cos(i / 8 * T2) * 60, y + 8, Math.sin(i / 8 * T2) * 60)); L.tint = [COOL, ROSE]; return 340; },
  // A roof beam. It comes down when the loom falls apart.
  girder(h, L) { h.block(rect(-13, 210, -13, 13), rect(13, 210, -13, 13), I2); for (let k = -5; k < 6; k++) h.block(rect(-17, 7, -19, 19, k * 38), rect(17, 7, -19, 19, k * 38), k % 2 ? N1 : BR, false); h.block(rect(-8, 200, 15, 21), rect(8, 200, 15, 21), I3, false); for (const s of [1, -1]) L.fire.push(new THREE.BoxGeometry(5, 24, 24).translate(s * 211, 0, 0)); L.tint = [WARN, HDR(3.2, 1.2, .35)]; return 232; },
});
// One half of a sliding door, drawn to the right of its middle.
SHAPES.leaf = (h, L) => { for (let i = 0; i < 5; i++) { const y = -190 + i * 76; h.block(rect(-14, 104, y - 38, y + 38, 106), rect(14, 104, y - 38, y + 38, 106), i % 2 ? N1 : N2); for (const z of [-17, 17]) h.block(rect(z - 3, 80, y - 26, y + 26, 112), rect(z + 3, 80, y - 26, y + 26, 112), i % 2 ? N2 : I3, false); } h.block(rect(-20, 9, -190, 190, 9), rect(20, 9, -190, 190, 9), I1).block(rect(-23, 3, -190, 190, 20), rect(23, 3, -190, 190, 20), BR, false); for (const z of [-21.5, 21.5]) for (let k = -4; k < 5; k++) L.lamp.push(new THREE.BoxGeometry(5, 22, 2.4).translate(8, k * 40, z)); L.tint = [WARN, WARN]; return 290; };
// Doors across the hall at z. `D.to` = 1 shuts them, 0 opens them.
export const doors = (g, H, z, shut = 0) => { const D = { k: shut, to: shut }; for (const s of [1, -1]) mover(g, 'leaf', H, z, (S, dt, g) => { if (s > 0) { const was = D.k; D.k += clamp(D.to - D.k, -dt * 1.4, dt * 1.4); if (was !== D.k && (D.k === 1 || was === 0 || was === 1)) { play(D.k === 1 ? 'scrape' : 'creak', .7); if (D.k === 1) g.shake = Math.max(g.shake, .25); } } const e = D.k * D.k * (3 - 2 * D.k); S.pos.x = S.home.x + s * (1 - e) * 214; }, { yaw: s > 0 ? 0 : Math.PI }); return D; };
export const CARD = { r: 86, off: 66 };

// Puts one machine in the hall at z. The rings that lead through it follow its gap.
const PUT = {
  heddle: (g, H, z, o) => mover(g, 'heddle', H, z, (s) => { s.pos.y = s.home.y + Math.sin(s.t * (o.speed || .8)) * (o.far || 44); }, o, 'y'),
  reeds: (g, H, z, o) => mover(g, 'reeds', H, z, (s) => { s.pos.x = s.home.x + Math.sin(s.t * (o.speed || .8)) * (o.far || 62); }, o, 'x'),
  batten: (g, H, z, o) => { const S = mover(g, 'batten', H, z, (s, dt, g) => { const w = Math.sin(s.t * (o.speed || 1.5)); s.ang = w * .72; const v = Math.abs(Math.cos(s.t * (o.speed || 1.5))); if (v > .97 && !s.said && g.p.pos.distanceTo(s.pos) < 900) { s.said = true; play('whoosh', .5); } else if (v < .5) s.said = false; }, o); S.home.y = S.pos.y = H.cy(z) + H.h(z) + 62; return S; },
  card: (g, H, z, o) => { const S = mover(g, 'card', H, z, null, o); S.w = o.turn || .6; const e = { pos: V() }; S.eye = e; S.tick = (dt, g, s) => { e.pos.set(CARD.off, 0, 0).applyQuaternion(s.g.quaternion).add(s.pos); }; S.tick(0, g, S); return S; },
  shuttle: (g, H, z, o) => { const S = mover(g, 'shuttle', H, z, (s, dt, g) => { const P = o.every || 2.7, k = (s.t % (P * 2)) / P, d = k < 1 ? 1 : -1, u = k % 1, e = ss(.34, .66, u), was = s.pos.x; s.pos.x = s.home.x + d * (e * 2 - 1) * (H.w(z) + 70); if (Math.abs(s.pos.x - was) > 1 && g.quality) g.fx.p(was - d * 90, s.pos.y + sym(6), z + sym(6), 0, 0, 0, .35, 14, 3, 2.2, .6, .8, .5, 2); }, { ...o, yaw: Math.PI / 2 }); S.home.y = S.pos.y = H.cy(z) + (o.y || 0); return S; },
  bobbin: (g, H, z, o) => { const S = mover(g, 'bobbin', H, z, null, o); S.home.x = S.pos.x = H.cx(z) + (o.x || 0); S.sync(); return S; },
  // Falls when you are close, and stays where it lands.
  girder: (g, H, z, o) => { const S = mover(g, 'girder', H, z, (s, dt, g) => { if (s.k >= 1) return; if (!s.k) { if (g.p.pos.z - z > (o.lead || 760) || g.p.pos.z < z || g.mode !== 'play') return; s.k = .001; play('creak', .7); } const v = (s.k = Math.min(1, s.k + dt * 1.25)), e = v * v; s.pos.y = s.home.y + (o.y || 0) * e - (1 - e) * 0 - e * (H.h(z) * .9); s.pos.x = s.home.x + (o.x || 0); s.ang = (o.to || .6) * e; if (v >= 1) { g.fx.boom(a.set(s.pos.x + sym(80), s.pos.y, z + 20), 1.6); g.fx.spark(s.pos, 20, HOTR, 160, .8); play('boom', .6); g.shake = Math.max(g.shake, .35); } }, o); S.home.y = S.pos.y = H.cy(z) + H.h(z) * .96; S.sync(); return S; },
};
const mover = (g, kind, H, z, tick, o = {}, win) => { const S = new Works(g, kind, V(H.cx(z), H.cy(z), z), { yaw: o.yaw || 0, ph: o.ph || 0, lamp: '#5a6c98', tick: tick && ((dt, g, s) => tick(s, dt, g)) }); if (win) S.window = win; S.z = z; (H.works ||= []).push(S); return S; };
export const install = (g, H, list) => list.map(([z, kind, o = {}]) => PUT[kind](g, H, z, o));
// A ring at z: in the middle of the hall (s, u move it), or tied to the gap of the machine that stands there.
export const ring = (H, z, s = 0, u = 0, r = 78) => { const W = (H.works || []).find((x) => Math.abs(x.z - z) < 5 && (x.window || x.eye)); return W ? [W.pos.x, W.pos.y, z, W.eye ? 74 : 66, W.eye || W] : [H.cx(z) + s * H.w(z), H.cy(z) + u * H.h(z), z, r]; };

// ---------------------------------------------------------------- the hall: eight-sided, winding, with rooms in it. The picture, the walls and the rings come from the same few formulas.
const COR = [[1, -.5], [1, .5], [.62, 1], [-.62, 1], [-1, .5], [-1, -.5], [-.62, -1], [.62, -1]], BAY = 120;
export class Hall {
  // o: from, to (z), seed, sway, rooms [[z, half length, extra width, extra height]], zones [[z0, z1]] where the threads open up, glass = how much of the roof is glass, straight = where the hall stops winding, cap = closed behind you
  constructor(g, o) {
    this.live = true; this.o = o; this.pos = V(); this.r = 1e6; this.from = o.from; this.to = o.to; this.rooms = o.rooms || []; this.zones = o.zones || []; this.sway = o.sway ?? 1; const s = o.seed || 1; this.p = [s * 1.7, s * 2.9 + 1, s * .7 + 2]; this.close = 1e9; this.straight = o.straight ?? -1e6; this.alarm = o.alarm ? 1 : 0; this.g = new THREE.Group(); g.hall = g.den = this; this.build(g.quality); this.warp(g.quality); g.scene.add(this.g); g.blocks.push(this);
  }
  calm(z) { return ss(this.straight, this.straight + 1300, z); }
  cx(z) { const [p, q] = this.p; return (150 * Math.sin(z * .0011 + p) + 58 * Math.sin(z * .0024 + q)) * this.sway * this.calm(z); }
  cy(z) { return 74 * Math.sin(z * .0014 + this.p[2]) * this.sway * this.calm(z); }
  room(z) { let k = 0, w = 0, h = 0; for (const [c, l, dw, dh] of this.rooms) { k = ss(l, l * .72, Math.abs(z - c)); w += dw * k; h += dh * k; } return [w, h]; }
  w(z) { return 188 + 12 * Math.sin(z * .0031) + this.room(z)[0]; }
  h(z) { return 146 + 8 * Math.sin(z * .0043 + 1) + this.room(z)[1]; }
  open(z, sh) { let k = 0; for (const [p, q] of this.zones) k = Math.max(k, ss(p, p - 240, z) * ss(q, q + 240, z)); return .94 + (.66 + .17 * Math.sin(z * .0058 + this.u.T.value * 1.1 + (sh > 0 ? 0 : 1.9)) - .94) * k; }
  zone(z) { return this.zones.some(([p, q]) => z < p - 200 && z > q + 200); }
  build(q) {
    this.u = { T: { value: 0 }, Zc: { value: 1e9 }, lamp: { value: new THREE.Color(1, 1, 1) }, k: { value: 1 }, col: { value: ROSE.clone() } }; const u = this.u, r = rng((this.o.seed || 1) * 13 + 5), folds = (m, key) => { const old = m.onBeforeCompile; m.onBeforeCompile = (s) => { old.call(m, s); s.uniforms.Zc = u.Zc; s.vertexShader = FOLD + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = fold(transformed);'); }; m.customProgramCacheKey = () => key; return m; };
    this.mat = folds(hullMat({ lamp: '#39496e' }), 'hall'); this.lampM = new THREE.ShaderMaterial({ uniforms: { Zc: u.Zc, lamp: u.lamp, T: u.T }, vertexShader: FOLD + 'attribute vec3 color; varying vec3 k; varying float z; void main(){ k = color; z = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(fold(position), 1.); }', fragmentShader: 'uniform vec3 lamp; uniform float T; varying vec3 k; varying float z; void main(){ float run = .75 + .9 * exp(-fract(z * .0011 + T * .55) * 6.); gl_FragColor = vec4(k * k * 2.6 * run * lamp, 1.); }' });
    this.yarnM = woundM({ T: u.T, Zc: u.Zc, k: u.k, col: u.col }, true); this.paneM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { Zc: u.Zc }, vertexShader: FOLD + 'varying vec3 w; varying float f, D; void main(){ w = position; vec4 p = modelViewMatrix * vec4(fold(position), 1.); f = 1. - abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); D = -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 w; varying float f, D; void main(){ float s = smoothstep(.4, .5, fract((w.x + w.y + w.z * .6) * .012)) * smoothstep(.62, .5, fract((w.x + w.y + w.z * .6) * .012)); gl_FragColor = vec4(vec3(.32, .42, .62) * (pow(f, 5.) * .22 + s * .05 + .012) * smoothstep(3000., 600., D), 1.); }' });
    const nb = Math.round((this.from - this.to) / BAY), per = 5; for (let i = 0; i < nb; i += per) {
      const h = new Hull(1e6), L = new Hull(1e6), P = new Hull(1e6), ys = []; h.solids = L.solids = P.solids = { push() {} };
      for (let j = i; j < Math.min(nb, i + per); j++) this.bay(h, L, P, ys, this.from - j * BAY, j, r, q, nb);
      const box = new THREE.Vector3(this.cx(this.from - (i + per / 2) * BAY), this.cy(this.from - (i + per / 2) * BAY), this.from - (i + per / 2) * BAY), put = (G, m, sh) => { const p = G.attributes.position, k = new Float32Array(p.count * 2); for (let v = 0; v < p.count; v++) { k[v * 2] = this.cx(p.getZ(v)); k[v * 2 + 1] = this.cy(p.getZ(v)); } G.setAttribute('cen', new THREE.BufferAttribute(k, 2)); G.boundingSphere = new THREE.Sphere(box, 760); const o = new THREE.Mesh(G, m); o.receiveShadow = !!sh; o.castShadow = !!sh; this.g.add(o); return o; };
      put(h.geometry(0), this.mat, true); if (L.t[0].length) put(L.geometry(0), this.lampM); if (P.t[0].length) put(P.geometry(0), this.paneM).renderOrder = 2; if (ys.length) put(merge(ys), this.yarnM);
    }
  }
  // the corner i of the wall at z, pushed out by d
  pt(z, i, d) { const [x, y] = COR[i % 8], w = this.w(z) + d, h = this.h(z) + d; return [this.cx(z) + x * w, this.cy(z) + y * h]; }
  // a slice across a piece of wall j: f0..f1 along it, d0..d1 deep (below 0 stands into the hall)
  cutAt(z, j, f0, f1, d0, d1) { const L = (d, f) => { const A = this.pt(z, j, d), B = this.pt(z, j + 1, d); return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]; }; return { z, p: [L(d1, f1), L(d1, f0), L(d0, f0), L(d0, f1)] }; }
  slab(h, z0, z1, j, f0, f1, d0, d1, hex) { h.block(this.cutAt(z1, j, f0, f1, d0, d1), this.cutAt(z0, j, f0, f1, d0, d1), hex, false); }
  bay(h, L, P, ys, z0, j, r, q, nb) {
    const z1 = z0 - BAY, m = (z0 + z1) / 2, glass = this.o.glass && Math.sin(j * .37 + this.p[0]) > 1 - this.o.glass * 2 && j > 1 && j < nb - 1, room = this.room(m)[0] > 20, last = j === nb - 1, S = (...x) => this.slab(h, ...x);
    for (let s = 0; s < 8; s++) {   // a rib, its brass seam, and its lamps
      S(z0 + 11, z0 - 11, s, 0, 1, -17, 20, j % 4 ? I2 : I1); if (j % 2 === 0) S(z0 + 5, z0 - 5, s, 0, 1, -21, -15, BR); if (last) S(z1 + 14, z1 - 14, s, 0, 1, -24, 34, I1);
      if (s % 2 === 0 || room) this.slab(L, z0 - 11, z0 - 13.6, s, .34, .66, -13, -9, s === 6 ? '#ff8aa0' : '#9ac4ff');
      const wall = s === 0 || s === 4, roof = s > 0 && s < 4, open = glass && roof, A = z0 - 11, B = z1 + 11;
      if (open) { for (const f of [.24, .49, .74]) S(A, B, s, f, f + .02, 0, 6, I3); S(m + 3, m - 3, s, 0, 1, 1, 6, I3); this.slab(P, A, B, s, 0, 1, 5, 5.5, '#fff'); continue; }
      if (wall && j % 3 === 1 && !room && !last) {   // a bobbin in a niche
        S(A, B, s, 0, 1, 74, 88, N3); S(A, B, s, 0, .06, 0, 88, N1); S(A, B, s, .94, 1, 0, 88, N1); S(A, A - 8, s, 0, 1, 0, 88, N2); S(B + 8, B, s, 0, 1, 0, 88, N2); const x = this.cx(m) + (s ? -1 : 1) * (this.w(m) + 38), y = this.cy(m), H = this.h(m); for (const k of [-.4, 0, .4]) h.box(x, y + k * H * 1.05, m, 66, 7, 66, k ? I2 : BR); for (const k of [-.2, .2]) { const Y = yarn(25, H * .38, 6).translate(x, y + k * H * 1.05, m); Y.deleteAttribute('color'); ys.push(Y); } continue;
      }
      S(A, B, s, 0, 1, 0, 15, s === 6 ? N3 : (j + s) % 3 ? N2 : N1); const pat = r();
      if (pat < .5) { S(A - 6, m + 5, s, .1, .47, -4, 0, N1); S(m - 5, B + 6, s, .53, .9, -4, 0, N1); S(A - 12, m + 10, s, .54, .86, -6, 0, (j + s) % 2 ? N2 : I3); } else { S(A - 5, B + 5, s, .12, .4, -5, 0, N1); S(A - 5, B + 5, s, .6, .88, -5, 0, N1); S(m + 16, m - 16, s, .3, .7, -11, 0, pat < .75 ? BR : I3); }
      S(A, B, s, .03, .055, -9, -2, s % 2 ? BR : I3); S(A, B, s, .945, .97, -9, -2, s % 2 ? I3 : BR); if (wall && r() < .75) this.slab(L, A - 10, B + 10, s, .485, .515, -7, -4, '#ff9ab0'); if (s === 6 && j % 2) this.slab(L, m + 24, m - 24, s, .47, .53, -3, -1, '#9ac4ff');
      if (q) { const p0 = this.pt(A - 8, s, -2), p1 = this.pt(A - 8, s + 1, -2), p2 = this.pt(B + 8, s + 1, -2), p3 = this.pt(B + 8, s, -2), t = (s * Math.PI / 4); h.greeble([...p0, A - 8], [...p1, A - 8], [...p2, B + 8], [...p3, B + 8], q > 1 ? 14 : 8, 5.5, DX, r, [-Math.cos(t), -Math.sin(t), 0]); }
    }
    if (j === 0 && this.o.cap) for (let s = 0; s < 8; s++) { const A = this.pt(z0, s, 0), B = this.pt(z0, s + 1, 0), c = [this.cx(z0), this.cy(z0)], p = [B, A, c, [c[0] + .1, c[1] + .1]]; h.block({ z: z0 + 4, p }, { z: z0 + 22, p }, s % 2 ? N1 : N2, false); }
  }
  // two sheets of threads, one over you and one under you, that open and close
  warp(q) {
    if (!this.zones.length) return; const N = [26, 38, 52][q], K = [34, 50, 70][q], P = [], S = [], I = []; for (const sh of [1, -1]) for (let i = 0; i < N; i++) { const s = (i + .5) / N * 2 - 1; for (let k = 0; k <= K; k++) for (const e of [-1, 1]) { P.push(s, k / K, e); S.push(sh, (i * .618 + (sh > 0 ? 0 : .31)) % 1); if (e > 0 && k < K) { const o = P.length / 3 - 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('st', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(I); const [p, p2, p3] = this.p, sw = this.sway, fl = (x) => (Number.isInteger(x) ? x + '.' : String(x));
    this.warpU = { T: this.u.T, Zc: this.u.Zc, Pz: { value: 0 }, k: { value: 1 } }; const zoneGL = this.zones.map(([a, b]) => `k = max(k, smoothstep(${fl(a)}, ${fl(a - 240)}, z) * smoothstep(${fl(b)}, ${fl(b + 240)}, z));`).join(' '), roomGL = this.rooms.map(([c, l, dw, dh]) => `{ float m = smoothstep(${fl(l)}, ${fl(l * .72)}, abs(z - ${fl(c)})); W += ${fl(dw)} * m; H += ${fl(dh)} * m; }`).join(' ');
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: this.warpU, vertexShader: `attribute vec2 st; uniform float T, Pz, Zc; varying vec4 v; varying float D;
      vec3 at(float z, float s){ float cm = smoothstep(${fl(this.straight)}, ${fl(this.straight + 1300)}, z) * ${f1(sw)}, W = 188. + 12. * sin(z * .0031), H = 146. + 8. * sin(z * .0043 + 1.), k = 0.; ${roomGL} ${zoneGL} float o = mix(.94, .66 + .17 * sin(z * .0058 + T * 1.1 + (st.x > 0. ? 0. : 1.9)), k); o += sin(z * .03 - T * 14. + st.y * 40.) * .006; float lim = mix(1., .62, clamp((o - .5) * 2., 0., 1.)) * .97; return vec3((150. * sin(z * .0011 + ${f1(p)}) + 58. * sin(z * .0024 + ${f1(p2)})) * cm + s * W * lim, 74. * sin(z * .0014 + ${f1(p3)}) * cm + st.x * H * o, z); }
      void main(){ float k = position.y, z = Pz + 240. - 3600. * k * (.3 + .7 * k); z = clamp(z, ${fl(this.to)}, ${fl(this.from)}); vec4 q = viewMatrix * vec4(at(z, position.x), 1.), r = viewMatrix * vec4(at(z - 12., position.x), 1.); vec3 n = cross(r.xyz - q.xyz, q.xyz); n /= max(length(n), 1e-4); float W = max(.55, -q.z * .0011); q.xyz += n * position.z * W; v = vec4(position.z, z / 700., st.y, .55 / W * smoothstep(-20., 60., Zc - z)); D = -q.z; gl_Position = projectionMatrix * q; }`,
      fragmentShader: `uniform float T, k; varying vec4 v; varying float D; void main(){ float h = 1. - abs(v.x), p = fract(v.y + T * .9 + v.z), z = exp(-p * 8.); vec3 c = vec3(2.3, .66, .88) * (h * h * .5 + smoothstep(.5, .95, h) * .45) * (.42 + 1.9 * z) + vec3(1.4, 1.2, 1.2) * smoothstep(.6, 1., h) * z * .8; gl_FragColor = vec4(c * (.35 + .65 * v.w) * k * smoothstep(3600., 900., D) * smoothstep(4., 40., D), 1.); }` });
    this.warpM = new THREE.Mesh(g, m); this.warpM.frustumCulled = false; this.warpM.renderOrder = 3; this.g.add(this.warpM);
  }
  update(dt, g) {
    this.u.T.value += dt; wind(dt); const p = g.p, z = p.pos.z, U = this.mat.userData.u; for (const o of this.g.children) { const c = o.geometry.boundingSphere?.center; if (c && o !== this.warpM) o.visible = c.z > z - 4600 && c.z < z + 1700; } for (const W of this.works || []) W.g.visible = W.z > z - 4300 && W.z < z + 900; if (this.warpU) this.warpU.Pz.value = z; this.u.Zc.value = this.close; if (this.strs) this.strs.update(dt);
    if (this.alarm) { const f = .55 + .45 * Math.sin(this.u.T.value * 7), dark = Math.random() < .06 ? .1 : 1; U.power.value = .5 * dark; this.u.lamp.value.setRGB(1.5 * f, .32 * f, .26 * f); this.u.k.value = .8 + .3 * Math.sin(this.u.T.value * 13); } U.T.value = this.u.T.value;
    if (z < this.from + 300 && z > this.to - 700) for (const [d, k] of [[120, .5], [-120, .8], [-420, 1], [-800, 1]]) { const y = z + d; if (y > this.from || y < this.to || y > this.close) continue; const on = this.zone(y), C = this.alarm ? WARN : on ? ROSE : COOL; for (const s of on ? [1, -1] : [1]) g.lamp?.(this.cx(y), this.cy(y) + s * this.h(y) * (on ? .62 : .72), y, 330 + this.room(y)[0], C, k * (on ? .32 : .3) * (this.alarm ? .5 + .5 * Math.sin(this.u.T.value * 7 + d) : 1)); }
    if (this.alarm && g.mode === 'play') { if (Math.random() < dt * 9) { const y = z - rnd(200, 1100), t = rnd(T2); a.set(this.cx(y) + Math.cos(t) * this.w(y) * .9, this.cy(y) + Math.sin(t) * this.h(y) * .9, y); if (y > this.to) { g.fx.spark(a, 7, HOTR, 90, .7); if (Math.random() < .3) { g.fx.boom(a, rnd(.8, 1.7)); g.fx.light(a, 260, WARN, 3, .4); } } } }
    if (this.keep) for (const d of g.foes) if (!d.part && !d.T.still) d.pos.z = clamp(d.pos.z, this.keep[0] - 80, this.keep[1] + 80);
    if (g.dead || g.result || g.mode !== 'play' || !this.zone(z)) return; const v = (p.pos.y - this.cy(z)) / this.h(z), sh = v > 0 ? 1 : -1; if (Math.abs(v) > this.open(z, sh) - .02) { p.vel.y -= sh * 420 * dt; if ((this.hot || 0) < g.t) { this.hot = g.t + .4; g.hurt(7, false, a.copy(p.pos).setY(p.pos.y + sh * 12)); g.fx.spark(p.pos, 12, ROSE, 120, .5); g.fx.light(p.pos, 90, ROSE, 3, .2); g.shake = Math.max(g.shake, .3); play('zap', .5); if (!g.said.thread) { g.said.thread = 1; g.onEvent('note', 'The threads burn. Stay between them'); } } }
  }
  // Distance to the wall, and the way back in.
  gap(x, y, z, n) {
    if (z < this.to || z > this.from + (this.o.cap ? 0 : 40)) { if (this.o.cap && z > this.from && z < this.from + 200) { n?.set(0, 0, -1); return this.from - z; } return 1e9; } const w = this.w(z), h = this.h(z), X = x - this.cx(z), Y = y - this.cy(z), dx = Math.abs(X), dy = Math.abs(Y), p = w - dx, q = h - dy, L = Math.hypot(.5 * h, .38 * w), d = (.69 * w * h - .5 * h * dx - .38 * w * dy) / L, m = Math.min(p, q, d); if (n) { if (m === p) n.set(-Math.sign(X), 0, 0); else if (m === q) n.set(0, -Math.sign(Y), 0); else n.set(-Math.sign(X) * .5 * h / L, -Math.sign(Y) * .38 * w / L, 0); } return m * .97;
  }
  at(z, s = 0, u = 0) { return V(this.cx(z) + s * this.w(z), this.cy(z) + u * this.h(z), z); }
  // Fighters come in from the far ends of a room, out of your sight.
  entry(g, out) { let best = -1e9; const [z0, z1] = this.keep || [this.to + 200, this.from - 200]; for (let k = 0; k < 24; k++) { const z = clamp(g.p.pos.z + (Math.random() < .5 ? -1 : 1) * rnd(this.keep ? 300 : 700, 1150), z0, z1); c.copy(this.at(z, sym(.4), sym(.3))); const s = Math.min(.5, g.hidden(c)) * 900 + Math.min(900, Math.abs(z - g.p.pos.z)) * .4 + rnd(120) - (z > this.close ? 1e4 : 0); if (s > best) { best = s; out.copy(c); } } return out.z > g.p.pos.z ? 'behind' : 'ahead'; }
  dispose() { this.g.removeFromParent(); for (const m of this.g.children) m.geometry.dispose(); for (const m of [this.mat, this.lampM, this.yarnM, this.paneM, this.warpM?.material]) m?.dispose(); }
}

// ---------------------------------------------------------------- the room of the spindle: a round tower, open to the sky at the top and to the planet below
const spin = (h, an, fn) => { const t = new Hull(1e6); fn(t); const co = Math.cos(an), si = Math.sin(an), f = ([x, y, z]) => [x * co + z * si, y, -x * si + z * co]; t.t[0].forEach((q, i) => { h.t[0].push(q.map(f)); h.c[0].push(t.c[0][i]); }); };
export class Room {
  constructor(g, o = {}) {
    this.live = true; this.R = o.R || 1050; this.H = o.H || 470; this.pos = V(); this.r = 1e6; this.g = new THREE.Group(); this.t = 0; g.den = g.tower = this; const { R, H } = this, N = 24, W = R * Math.tan(Math.PI / N) + 3, q = g.quality, r = rng(21), h = new Hull(1e6), L = new Hull(1e6), ys = [];
    for (let i = 0; i < N; i++) { const an = i / N * T2;
      spin(h, an, (b) => { const nic = i % 3 === 1; b.block(rect(R + 40, W + 8, -H - 60, H + 60), rect(R + 70, W + 12, -H - 60, H + 60), i % 2 ? N2 : N1); if (!nic) for (const y of [-H, -H * .33, H * .34]) { b.block(rect(R + 2, W - 30, y + 26, y + H * .66 - 26), rect(R + 40, W - 30, y + 26, y + H * .66 - 26), (i + y) % 2 ? N2 : N1); b.block(rect(R - 8, W - 64, y + 56, y + H * .66 - 60), rect(R + 4, W - 64, y + 56, y + H * .66 - 60), N3).block(rect(R - 14, 13, y + 40, y + H * .66 - 40, -W + 48), rect(R + 4, 13, y + 40, y + H * .66 - 40, -W + 48), I3).block(rect(R - 14, 13, y + 40, y + H * .66 - 40, W - 48), rect(R + 4, 13, y + 40, y + H * .66 - 40, W - 48), I3); if (q) b.greeble([-W + 70, y + 60, R - 9], [W - 70, y + 60, R - 9], [W - 70, y + H * .6, R - 9], [-W + 70, y + H * .6, R - 9], 16, 12, DX, r, [0, 0, -1]); }
        for (const y of [-H + 6, -H * .33, H * .34, H - 6]) b.block(rect(R - 46, W, y - 13, y + 13), rect(R + 40, W, y - 13, y + 13), I2).block(rect(R - 52, W, y - 4, y + 4), rect(R - 44, W, y - 4, y + 4), BR); });
      spin(h, an + Math.PI / N, (b) => { b.block(rect(R - 66, 17, -H - 40, H + 40), rect(R + 44, 24, -H - 40, H + 40), I1).block(rect(R - 74, 6, -H, H), rect(R - 64, 6, -H, H), BR); for (const s of [1, -1]) { b.block(rect(430, 9, s * H - 12 + s * 30, s * H + 12 + s * 30), rect(R - 60, 15, s * H - 16 + s * 30, s * H + 16 + s * 30), I2); b.block(trap(R - 170, 13, s > 0 ? H + 20 : -H + 6, 13, s > 0 ? H - 6 : -H - 20), trap(R - 60, 15, s > 0 ? H + 20 : -H + 130, 15, s > 0 ? H - 130 : -H - 20), I1); } });
      spin(h, an, (b) => { for (const s of [1, -1]) { b.block(rect(660, W * .62, s * (H + 34) - 6, s * (H + 34) + 6), rect(R, W, s * (H + 34) - 6, s * (H + 34) + 6), i % 2 ? N2 : N3); b.block(rect(420, 57, s * (H + 20) - 16, s * (H + 20) + 16), rect(452, 61, s * (H + 20) - 16, s * (H + 20) + 16), i % 2 ? BR : I1); if (i % 4 === 0) b.block(rect(120, 13, s * (H + 6) - 12, s * (H + 6) + 12), rect(430, 13, s * (H + 24) - 12, s * (H + 24) + 12), I2); } });
      spin(L, an, (b) => { for (const y of [-H * .33 - 19, H * .34 - 19, H - 26]) b.block(rect(R - 40, W * .8, y - 2, y + 2), rect(R - 36, W * .8, y - 2, y + 2), '#9ac4ff'); for (const y of [-240, 0, 240]) b.block(rect(R - 82, W * .9, y - 3, y + 3), rect(R - 78, W * .9, y - 3, y + 3), '#ff8aa0'); for (const s of [1, -1]) b.block(rect(454, 40, s * H + s * 8 - 2, s * H + s * 8 + 2), rect(460, 40, s * H + s * 8 - 2, s * H + s * 8 + 2), '#ff9ab0'); });
      if (i % 3 === 1) for (const y of [-H * .665, 0, H * .67]) { const x = Math.sin(an) * (R - 8), z = Math.cos(an) * (R - 8); ys.push(yarn(46, H * .5, 9).translate(x, y, z)); spin(h, an, (b) => { for (const k of [-1, 1]) b.box(0, y + k * H * .27, R - 8, 116, 12, 116, I2); }); }
    }
    this.mat = hullMat({ lamp: '#39496e' }); this.lampM = new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.4, 2.4, 2.4) }); const m = new THREE.Mesh(h.geometry(0), this.mat); m.receiveShadow = true; this.g.add(m, new THREE.Mesh(L.geometry(0), this.lampM), new THREE.Mesh(merge(ys), wound())); g.scene.add(this.g); g.blocks.push(this);
  }
  update(dt, g) { this.t += dt; wind(dt); this.mat.userData.u.T.value = this.t; const p = g.p.pos, A = Math.atan2(p.x, p.z); for (const [o, y] of [[0, -240], [.5, 0], [-.5, 240]]) g.lamp?.(Math.sin(A + o) * (this.R - 160), y, Math.cos(A + o) * (this.R - 160), 620, ROSE, .42); g.lamp?.(Math.sin(A) * 420, p.y > 0 ? this.H - 60 : 60 - this.H, Math.cos(A) * 420, 700, COOL, .4); }
  gap(x, y, z, n) { const r = Math.hypot(x, z) || 1, p = this.R - 66 - r, q = this.H - 8 - Math.abs(y); if (p < q) { n?.set(-x / r, 0, -z / r); return p; } n?.set(0, -Math.sign(y), 0); return q; }
  entry(g, out) { let best = -1e9; for (let k = 0; k < 30; k++) { const t = rnd(T2), r = this.R - 190; c.set(Math.sin(t) * r, sym(260), Math.cos(t) * r); const s = Math.min(.9, g.hidden(c)) * 700 + c.distanceTo(g.p.pos) * .3 + rnd(100); if (s > best) { best = s; out.copy(c); } } b.subVectors(out, g.p.pos).normalize(); return b.dot(g.p.fwd) < -.6 ? 'behind' : b.dot(g.p.rt) < 0 ? 'the left' : 'the right'; }
  dispose() { this.g.removeFromParent(); for (const m of this.g.children) m.geometry.dispose(); this.mat.dispose(); this.lampM.dispose(); }
}

// The spindle turns, and pulls its harps of thread round with it. Each knot holds one harp.
const HARPY = [-240, 0, 240];
export class Harps {
  constructor(g, S, R) {
    this.live = this.ghost = true; this.S = S; this.pos = S.pos; this.R = R; this.w = .15; this.r = 1; const l = []; this.arms = []; S.parts.filter((P) => P.type === 'node').forEach((P) => { const y = P.lp.y, an = Math.atan2(P.lp.x, P.lp.z) + Math.PI / 2, i0 = l.length; for (let i = 0; i < 9; i++) { const h = y + (i - 4) * 15; l.push([[Math.sin(an) * 205, y + (i - 4) * 6, Math.cos(an) * 205], [Math.sin(an) * (R - 80), h, Math.cos(an) * (R - 80)], 1.5, i * .11]); } this.arms.push({ P, an, y, i0, on: true }); }); this.str = new Strings(l, { k: 1.15, speed: .9 }); S.g.add(this.str.mesh);
    this.yarns = HARPY.concat([-370, 370]).map((y) => { const m = new THREE.Mesh((share.ys ||= yarn(100, 84, 8)), wound()); m.position.y = y > 300 || y < -300 ? y * .97 : y + (y < 0 ? 120 : -120); if (!y) m.position.y = 330; S.g.add(m); return m; }); g.blocks.push(this); g.harps = this;
  }
  update(dt, g) {
    const S = this.S; this.str.update(dt); if (S.dead) { this.str.mesh.visible = false; return; } S.g.rotateY(this.w * dt); S.sync(); const p = g.p, l = S.local(p.pos, a), r = Math.hypot(l.x, l.z), t = Math.atan2(l.x, l.z); for (const A of this.arms) { if (!A.on) continue; if (A.P.dead) { A.on = false; for (let i = 0; i < 9; i++) this.str.cut(A.i0 + i); play('snap'); g.fx.light(A.P.wp, 700, ROSE, 6, .8); this.w *= 1.14; continue; }
      const d = Math.atan2(Math.sin(t - A.an), Math.cos(t - A.an)); b.set(Math.sin(A.an) * 620, A.y, Math.cos(A.an) * 620).applyMatrix4(S.g.matrixWorld); g.lamp?.(b.x, b.y, b.z, 420, ROSE, .5); if (g.mode !== 'play' || g.dead || g.result) continue; if (Math.abs(d) * r < 11 + this.w * r * dt && Math.abs(l.y - A.y) < 72 && r > 190 && (this.hit || 0) < g.t) { this.hit = g.t + 1.1; g.hurt(11, false, b.copy(p.pos)); g.fx.spark(p.pos, 26, ROSE, 170, .6); g.fx.light(p.pos, 160, ROSE, 4, .3); g.shake = Math.max(g.shake, .5); play('zap', .9); if (!g.said.harp) { g.said.harp = 1; g.onEvent('note', 'The threads turn with the spindle. Fly over or under them'); } } }
  }
  gap() { return 1e9; } dispose() { this.str.dispose(); }
}

// ---------------------------------------------------------------- the loom from outside: threads from the masts to the ribs, bobbins that turn between them, and light wound on the spools
export class Rigging {
  constructor(g, S, o = {}) {
    this.live = this.ghost = true; this.S = S; this.pos = S.pos; this.r = 1; const l = [], top = LOOM.rib(0, .95)[1]; this.turns = [];
    if (S.kind === 'loom') { for (const z of LOOM.mast) for (const s of [1, -1]) LOOM.ribs.forEach((q, i) => { const near = Math.abs(q - z); if (near > 1300) return; const y = [LOOM.top - 120, 900, 640][i % 3], x = [100, 165, 230][i % 3], e = LOOM.rib(q, .95); l.push([[s * x, y, z], [s * e[0], e[1] + 60, q], 2.4]); l.push([[s * x * .9, y - 30, z], [s * (e[0] - 6), e[1] + 50, q + 60], 1.6]); }); for (const s of [1, -1]) for (let i = 0; i < 6; i++) l.push([[s * [100, 165, 230][i % 3], [1130, 900, 640][i % 3] - (i > 2 ? 24 : 0), LOOM.mast[0]], [s * [100, 165, 230][i % 3], [1130, 900, 640][i % 3] - (i > 2 ? 24 : 0), LOOM.mast[1]], 2]); for (const s of [1, -1]) l.push([[0, LOOM.top, s * 800], [0, LOOM.keel(2300) + 90, s * 2320], 3.4]);
      for (const z of [-1650, -1050, -750, -150, 150, 750, 1050, 1650]) for (const s of [1, -1]) { const m = this.bob(72, 210, 12); m.position.set(s * (430 * LOOM.fat(z)), -20, z); S.g.add(m); this.turns.push([m, .8 * s]); } }
    if (S.kind === 'spool') { const m = new THREE.Mesh((share.yl ||= yarn(118, 330, 13, false)), wound()); S.g.add(m); this.turn = o.turn ?? .22; }
    if (l.length) { this.str = new Strings(l, { k: o.k ?? 1, speed: .35, seg: 18 }); S.g.add(this.str.mesh); } this.top = top; g.blocks.push(this); S.rig = this;
  }
  bob(r, len, pitch) { const o = new THREE.Group(), y = new THREE.Mesh((share['b' + r] ||= yarn(r, len, pitch)), wound()), h = (share.bh ||= (() => { const h = new Hull(1e6); for (const y of [-1, 0, 1]) { drumY(h, 1.35, y * .54 - .035, y * .54 + .035, I1, false); drumY(h, 1.42, y * .54 - .012, y * .54 + .012, BR, false); } drumY(h, .5, -.8, .8, N1, false); return h.geometry(0); })()), m = new THREE.Mesh(h, this.S.mat); m.scale.set(r, len, r); o.add(y, m); return o; }
  update(dt, g) { if (!g.den) wind(dt); this.str?.update(dt); for (const [m, w] of this.turns) m.rotation.y += w * dt; const S = this.S; if (this.turn && !S.dead) { S.g.rotateZ(this.turn * dt); S.sync(); } if (S.dead || S.dying) { if (this.str && Math.random() < dt * 30) this.str.cut((Math.random() * this.str.n) | 0); } }
  gap() { return 1e9; } dispose() { this.str?.dispose(); }
}

// ---------------------------------------------------------------- a thread in the open that shuttles run along: a closed loop
export class Rail {
  constructor(g, pts, o = {}) {
    this.live = this.ghost = true; this.r = 1; this.c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), true); this.len = this.c.getLength(); this.P = this.c.getSpacedPoints(Math.round(this.len / 24)); this.n = 0; this.pos = this.P[0]; this.u = { T: { value: 0 }, k: { value: 1 } }; this.M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: this.u, vertexShader: 'varying vec2 w; varying float f, D; uniform float T, k; void main(){ w = uv; vec3 p = position + normal * (1. - k) * 40. * sin(uv.x * 90. + T * 9.); vec4 q = modelViewMatrix * vec4(p, 1.); vec3 n = normalize(normalMatrix * normal); q.xyz += n * max(0., -q.z * .0014 - 1.6); f = abs(dot(n, normalize(-q.xyz))); D = -q.z; gl_Position = projectionMatrix * q; }', fragmentShader: `uniform float T, k; varying vec2 w; varying float f, D; void main(){ float p = fract(w.x * ${f1(this.len / 420)} - T * .8), z = exp(-p * 7.); gl_FragColor = vec4((vec3(2.3, .66, .88) * (f * f * .5) * (.45 + 1.8 * z) + vec3(1.4) * pow(f, 4.) * z * .7) * k * exp(-D * .0002), 1.); }` }); this.g = new THREE.Mesh(new THREE.TubeGeometry(this.c, Math.round(this.len / 40), o.w || 2.6, 6, true), this.M); g.scene.add(this.g); g.blocks.push(this);
  }
  at(s, out, dir) { const n = this.P.length - 1, f = (((s / this.len) % 1 + 1) % 1) * n, i = f | 0; out.lerpVectors(this.P[i], this.P[(i + 1) % (n + 1)], f - i); dir?.subVectors(this.P[(i + 1) % n], this.P[i]).normalize(); return out; }
  // Nobody runs on it any more: it goes slack, and out.
  update(dt) { this.u.T.value += dt; if (this.was && !this.n) this.u.k.value = Math.max(0, this.u.k.value - dt * .8); if (this.n) this.was = true; }
  gap() { return 1e9; } dispose() { this.g.removeFromParent(); this.g.geometry.dispose(); this.M.dispose(); }
}

// ---------------------------------------------------------------- the shroud: a woven cloth round the planet, not finished yet
export function shroud(g, o = {}) {
  const P = g.space?.planets[0]; if (!P) return null; const old = P.getObjectByName('shroud'); if (old) { old.material.uniforms.edge.value = o.edge ?? .2; old.material.uniforms.torn.value = o.torn || 0; return (g.cloth = old.material.uniforms); } const R = P.userData.radius, U = { T: { value: 0 }, edge: { value: o.edge ?? .2 }, torn: { value: o.torn || 0 }, sun: { value: g.space.sunDir.clone() }, ax: { value: V(...(o.axis || [.2, .3, 1])).normalize() } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1.012, 96, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 o; varying float f; void main(){ o = position; vec4 p = modelViewMatrix * vec4(position, 1.); f = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: `uniform float T, edge, torn; uniform vec3 sun, ax; varying vec3 o; varying float f;
    float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float nz(vec2 p){ vec2 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q); return mix(mix(hh(i), hh(i + vec2(1., 0.)), q.x), mix(hh(i + vec2(0., 1.)), hh(i + vec2(1., 1.)), q.x), q.y); }
    void main(){ vec3 n = normalize(o), t = normalize(cross(vec3(0., 1., 0.), ax)), b = cross(ax, t); vec2 q = vec2(dot(n, t), dot(n, b)); float h = dot(n, ax), e = h - edge - (nz(q * 9.) - .5) * .05; vec2 g = q * 210., c = fract(g) - .5, i = floor(g); float ov = mod(i.x + i.y, 2.), px = max(fwidth(g.x), fwidth(g.y)), fine = smoothstep(.9, .25, px); float ta = smoothstep(.46, .3, abs(c.y)), tb = smoothstep(.46, .3, abs(c.x)); float w = mix(.72, max(ta, tb), fine), sh = mix(.8, ov > .5 ? ta * (.6 + .4 * cos(c.y * 5.)) : tb * (.6 + .4 * cos(c.x * 5.)), fine);
      float loose = smoothstep(.0, .11, e), row = step(.35, hh(vec2(i.y, 3.)) + loose), a = smoothstep(-.012, .004, e) * w * mix(row * step(abs(c.y), .3), 1., loose); float hole = nz(q * 6. + 3.) * .6 + nz(q * 17.) * .4; float gone = torn * 1.3 - .12, left = smoothstep(gone - .02, gone + .02, hole); a *= left; float rim = exp(-abs(hole - gone - .02) * 38.) * smoothstep(.0, .06, torn) * smoothstep(1., .8, torn);
      float L = clamp(dot(n, sun) * 1.2 + .25, 0., 1.); vec3 k = mix(vec3(.018, .016, .045), vec3(.16, .12, .24), L * sh) + vec3(.5, .34, .4) * pow(1. - f, 3.) * L * .35; float seam = exp(-abs(e - .004) * 130.) * left + rim * 1.5, run = exp(-fract(q.x * 3. + T * .06 + hh(vec2(i.y, 1.))) * 9.); k += vec3(2., .5, .72) * (seam * .5 + run * .5 * row * smoothstep(.24, .0, e) * step(0., e)); a = max(a, seam * .5 * step(-.02, e)); gl_FragColor = vec4(k, clamp(a, 0., .96)); }` }));
  m.name = 'shroud'; m.scale.setScalar(R); m.renderOrder = 2; P.add(m); return (g.cloth = U);
}

// ---------------------------------------------------------------- the hall comes down behind you
export const FRAY = {
  fray(dt, G) {
    const H = this.hall, p = this.p; if (!H || this.dead || this.result) return; const D = H.close - p.pos.z, v = clamp(238 + this.level * 6 + (D - 340) * .34, 110, 420) * Math.min(1, (this.time_ = (this.time_ || 0) + dt / 2.5)); H.close -= v * dt; G.lead = clamp(D / 600, 0, 1); const near = clamp(1 - D / 640, 0, 1); this.shake = Math.max(this.shake, near * .36); if ((G.rumble = (G.rumble || 0) - dt) <= 0) { G.rumble = .45; play('boom', .18 + near * .55); }
    const k = this.quality ? 1 : .5; for (let i = 0; i < 3; i++) if (Math.random() < dt * 40 * k && D < 1500) { const z = H.close - rnd(-60, 120), t = rnd(T2), R = rnd(.3, 1); a.set(H.cx(z) + Math.cos(t) * H.w(z) * R, H.cy(z) + Math.sin(t) * H.h(z) * R, z); this.fx.p(a.x, a.y, a.z, sym(40), sym(40), -rnd(60, 260), rnd(.6, 1.3), 18, 60, 1, .5, .2, .85, 1); if (i === 0) this.fx.spark(a, 5, HOTR, 180, .8); } this.lamp?.(H.cx(H.close), H.cy(H.close), H.close - 40, 520, WARN, 1.6);
    if (D < 30 && this.t > (G.bitT || 0)) { G.bitT = this.t + 1.5; H.close += 470; this.hurt(38, false, a.copy(p.pos).setZ(p.pos.z + 40)); p.speed = Math.max(p.speed, 285); p.vel.z -= 130; this.boost = Math.max(this.boost, .5); play('scrape'); this.fx.boom(a, 1.6); this.onEvent('note', 'The hall caught you. Faster!'); } if (D < 230 && !G.tight) { G.tight = true; this.call('getout_loom'); } else if (D > 430) G.tight = false;
  },
};
