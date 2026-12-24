// The sea comes back: one long breaking wave, rolled up into a tunnel you can fly through. The tunnel is a formula, so the picture, the walls you bump into and the rings all agree.
import * as THREE from 'three';
import { lit } from './light.js';
import { merge, box, loft, tube, rng } from './geo.js';
import { V, Q, HDR, rnd, sym, clamp } from './math.js';
import { SEA, GL, stone } from './shore.js';
import { play } from './audio.js';

const a = V(), b = V(), c = V(), RAD = Math.PI / 180, A0 = -96, FOAM = HDR(1.1, 1.3, 1.35), GLASS = HDR(.25, 1.5, 1.15), f1 = (x) => x.toFixed(5);
// Where the middle of the tunnel is, how wide it is, and how far round the water curls (degrees, 0 is right, 90 is up).
export const mid = (z) => 78 * Math.sin(z * .0019) + 42 * Math.sin(z * .0043 + 1), wideAt = (z) => 162 + 18 * Math.sin(z * .0027 + 2), highAt = (z) => SEA + wideAt(z) * .88;
const curl = (z, end) => { const k = clamp((end - z) / 1100, 0, 1), e = k * k * (3 - 2 * k); return 204 - 142 * e; };
// A spot in the tunnel: s to the side and u up from its middle, both as a part of its width.
export const inWave = (z, s = 0, u = 0) => [mid(z) + s * wideAt(z), highAt(z) + u * wideAt(z), z];
const SHAPE = `uniform float T, Zc, Ze, Pz; float midX(float z){ return 78. * sin(z * .0019) + 42. * sin(z * .0043 + 1.); } float wide(float z){ return 162. + 18. * sin(z * .0027 + 2.); }`;

export class Wave {
  // end: where the tunnel opens up. close: where the water has fallen in already.
  constructor(g, close, end) {
    this.live = true; this.close = close; this.end = end; this.pos = V(); this.r = 1e6; this.u = { T: { value: 0 }, Zc: { value: close }, Ze: { value: end }, Pz: { value: 0 } }; const q = g.quality, N = [44, 64, 84][q], L = [60, 100, 140][q], P = [], I = []; for (let i = 0; i <= L; i++) for (let j = 0; j <= N; j++) { P.push(j / N, i / L, 0); if (i < L && j < N) { const o = i * (N + 1) + j; I.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setIndex(I);
    this.mat = lit(new THREE.MeshStandardMaterial({ color: '#fff', roughness: .16, metalness: 0, side: THREE.DoubleSide }), (s) => {
      Object.assign(s.uniforms, this.u); s.vertexShader = SHAPE + 'varying vec3 wN, wP; varying vec4 wS;\n' + GL + s.vertexShader.replace('#include <begin_vertex>', `
        float k = position.y, z = Pz + 620. - 5200. * k * (.35 + .65 * k), R = wide(z), u = position.x, op = clamp((Ze - z) / 1100., 0., 1.), A1 = 204. - 142. * op * op * (3. - 2. * op), shutK = smoothstep(Zc + 260., Zc - 120., z), cx = midX(z), cy = ${f1(SEA)} + R * .88; float an, r = R, out_ = 0.; vec3 q; vec3 nn;
        if (u < .64) { an = mix(${f1(A0)}, A1, u / .64); } else if (u < .68) { an = A1; r = R + (u - .64) / .04 * 9.; out_ = (u - .64) / .04; } else { float t = min(1., (u - .68) / .2); an = mix(A1, 48., t); r = R + 9. + 20. * t; out_ = 1.; }
        float rad = an * ${f1(RAD)}, swell = (n2(vec2(z * .012, an * .03 - T * .8)) - .5) * 9. * (u < .64 ? 1. : 0.); r = (r - swell * smoothstep(-60., 0., an)) * mix(.05, 1., shutK); vec2 o = vec2(cos(rad), sin(rad)); q = vec3(cx + o.x * r, cy + o.y * r, z); nn = vec3(o * (out_ > .5 ? 1. : -1.), 0.);
        if (u > .88) { float s2 = (u - .88) / .12, h = q.y - ${f1(SEA)}; q.x += s2 * 1500.; q.y = ${f1(SEA)} - 4. + (h + 4.) * pow(1. - s2, 1.8) + (n2(q.xz * .01 + T * .4) - .5) * 26. * s2; nn = normalize(vec3(.4 * (1. - s2), 1., 0.)); }
        wN = nn; wP = q; wS = vec4(an, r, out_, shutK); vec3 transformed = q;`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>');
      s.fragmentShader = SHAPE + 'varying vec3 wN, wP; varying vec4 wS; vec3 glowW; float foamW;\n' + GL + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { float an = wS.x, arc = an * ${f1(RAD)} * 160., fl = arc - T * 150., dist = length(vViewPosition), near = smoothstep(1500., 200., dist); if (wS.z > .5) fl = wP.x + T * 40.;
          float n1 = n2(vec2(wP.z * .021, fl * .006)), n3 = n2(vec2(wP.z * .085 + n1 * 3., fl * .017)), n4 = n2(vec2(wP.z * .3, fl * .05)); float up = smoothstep(10., 150., an) * (1. - wS.z);
          vec3 deep = vec3(.004, .05, .075), glass = vec3(.02, .3, .27); vec3 col = mix(deep, glass, up * .8 + n1 * .3); foamW = smoothstep(.6, .86, n3 * .62 + n1 * .5 + smoothstep(182., 206., an) * .7 * (1. - wS.z) + smoothstep(-50., -88., an) * .55) * (.55 + .45 * n4); foamW = max(foamW, (1. - wS.w) * (.6 + .4 * n3)); foamW *= mix(.75, 1., near); if (wS.z > .5) foamW = max(foamW * .7, smoothstep(.5, .75, n2(wP.xz * .03 + T * .3) * .6 + n4 * .4) * .5 + smoothstep(150., 200., an) * step(wP.x, midX(wP.z)) * .6);
          diffuseColor.rgb = mix(col, vec3(.74, .82, .84), foamW); 
          // light comes through the thin water overhead, and lanterns ride up the wall
          glowW = (vec3(.02, .34, .27) * up * (.4 + n1 * .9) + vec3(.16, .62, .5) * smoothstep(120., 204., an) * (1. - wS.z) * (.35 + .65 * n3)) * (1. - foamW * .5) * wS.w; vec2 gp = vec2(wP.z, fl), cl = floor(gp / 86.), cp = (cl + .2 + .6 * vec2(h2(cl), h2(cl + 7.7))) * 86.; float who = h2(cl + 3.3), dl = length((gp - cp) * vec2(1., .8)); if (who > .62 && wS.z < .5 && an > -70.) glowW += mix(vec3(.2, 1.1, .9), vec3(1.2, .8, .34), step(.88, who)) * (exp(-dl * dl * .05) * 1.5 + exp(-dl * .11) * .2) * smoothstep(2600., 900., dist) * wS.w; }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.13, .8, foamW);')
        .replace('#include <normal_fragment_maps>', `{ float fl = wS.x * ${f1(RAD)} * 160. - T * 150.; vec2 e = vec2(2.2, 0.), p1 = vec2(wP.z * .05, fl * .018); float h0 = n2(p1), hz = n2(p1 + vec2(.12, 0.)), hs = n2(p1 + vec2(0., .1)); vec3 tn = vec3(-wN.y, wN.x, 0.); vec3 wn = normalize(wN + vec3(0., 0., 1.) * (h0 - hz) * 1.5 + tn * (h0 - hs) * 1.1); normal = normalize((viewMatrix * vec4(wn, 0.)).xyz); if (dot(normal, vViewPosition) < 0.) normal = -normal; }`)
        .replace('if (haze > 0.)', 'outgoingLight += glowW; if (haze > 0.)');
    }, 'wave'); this.g = new THREE.Group(); const m = new THREE.Mesh(geo, this.mat); m.frustumCulled = false; this.g.add(m);
    // the lip keeps falling: a thin curtain of water along the open side, with the evening behind it
    const cg = new THREE.BufferGeometry(), cp = [], ci = [], M = 7; for (let i = 0; i <= L; i++) for (let j = 0; j <= M; j++) { cp.push(j / M, i / L, 0); if (i < L && j < M) { const o = i * (M + 1) + j; ci.push(o, o + 1, o + M + 1, o + 1, o + M + 2, o + M + 1); } } cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setIndex(ci);
    this.veil = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u, vertexShader: SHAPE + `varying vec3 wP; varying vec2 u; varying float k2, D; void main(){ float k = position.y, z = Pz + 620. - 5200. * k * (.35 + .65 * k), R = wide(z), j = position.x, op = clamp((Ze - z) / 1100., 0., 1.), A1 = (204. - 142. * op * op * (3. - 2. * op)) * ${f1(RAD)}, sh = smoothstep(Zc + 260., Zc - 120., z); float x = midX(z) + cos(A1) * (R + 3.) - j * j * 16. + 5. * sin(z * .02 + T * 2.) * j, y0 = ${f1(SEA)} + R * .88 + sin(A1) * (R + 3.), y = mix(y0, ${f1(SEA)}, j); wP = vec3(x, y, z); u = vec2(z, (y0 - y)); k2 = sh * (1. - smoothstep(0., .5, op)); vec4 q = modelViewMatrix * vec4(wP, 1.); D = -q.z; gl_Position = projectionMatrix * q; }`, fragmentShader: SHAPE + 'varying vec3 wP; varying vec2 u; varying float k2, D;\n' + GL + `void main(){ float v = u.y * .035 - T * 3.2, n = n2(vec2(u.x * .06, v)) * .55 + n2(vec2(u.x * .19, v * 1.7)) * .45, a = smoothstep(.42, .8, n + .3 * smoothstep(40., 0., u.y) + .22 * smoothstep(90., 150., u.y)) * .8 * k2 * smoothstep(3600., 1600., D) * smoothstep(10., 60., D); gl_FragColor = vec4(vec3(1., .93, .86) * a, a * .8); }` });
    const v = new THREE.Mesh(cg, this.veil); v.frustumCulled = false; v.renderOrder = 2; this.g.add(v); g.scene.add(this.g); g.blocks.push(this); g.wave = this;
  }
  update(dt, g) {
    this.u.T.value += dt; this.u.Pz.value = g.p.pos.z; this.u.Zc.value = this.close; this.u.Ze.value = this.end; if (g.land?.run) g.land.run.value.x -= dt * 150; const p = g.p, q = g.quality ? 1 : .5, D = this.close - p.pos.z;
    // mist off the lip, foam along the foot, and the roar behind you
    for (let i = 0; i < 2; i++) if (Math.random() < dt * 55 * q) { const z = p.pos.z - rnd(120, 1100), A = curl(z, this.end) * RAD, R = wideAt(z); if (z < this.close - 100) { g.fx.p(mid(z) + Math.cos(A) * R, highAt(z) + Math.sin(A) * R, z, -rnd(20, 70), rnd(-20, 40), sym(20), rnd(.8, 1.7), 9, 38, .95, .93, .9, .2, 0); const w = p.pos.z - rnd(60, 700); g.fx.p(mid(w) + rnd(20, 80), SEA + 4, w, rnd(40, 110), rnd(20, 60), sym(12), rnd(.5, 1.1), 6, 24, .86, .92, .94, .26, 0); } }
    if (D < 700) for (let i = 0; i < 2; i++) if (Math.random() < dt * 60 * q) { const t = rnd(6.28), R = wideAt(this.close) * rnd(.3, .9); g.fx.p(mid(this.close) + Math.cos(t) * R, highAt(this.close) + Math.sin(t) * R, this.close - rnd(0, 80), sym(50), sym(50), -rnd(120, 330), rnd(.6, 1.2), 18, 64, .93, .97, .98, .5, 0); }
    const z = p.pos.z - 160; if (z > this.end - 600) g.lamp?.(mid(z) - 40, highAt(z) + 60, z, 420, GLASS, .3);
  }
  // Distance to the water, and the way back to the middle.
  gap(x, y, z, n) {
    const R = wideAt(z), cx = mid(z), cy = highAt(z), dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, A1 = curl(z, this.end); let t = Math.atan2(dy, dx) / RAD; if (t < A0) t += 360; if (d < R + 12) { if (t > A1 && A1 < 196) return 1e9; if (n) n.set(-dx / d, -dy / d, 0); return (R - d) * .96; }
    const s = (x - (cx + (R + 29) * .669)) / 1500; if (s > 0) { if (s > 1) return 1e9; const h = SEA + (cy + (R + 29) * .743 - SEA) * (1 - s) ** 1.8; if (n) n.set(.35, .94, 0); return (y - h) * .9; } if (t > A1 && A1 < 196) return 1e9; if (n) n.set(dx / d, dy / d, 0); return d - R - 29;
  }
  dispose() { this.g.removeFromParent(); for (const m of this.g.children) m.geometry.dispose(); this.mat.dispose(); this.veil.dispose(); }
}

// ---- things the wave has picked up: they come out of the foot of the wall, ride up over your head and fall down on the other side
const WRECK = { boat: () => merge([loft([{ z: -46, y: 14, w: 2, h: 2 }, { z: -26, y: 4, w: 15, h: 11 }, { z: 20, y: 3, w: 17, h: 12 }, { z: 40, y: 10, w: 8, h: 7 }], '#c2563a', 9), box(0, 20, 8, 18, 16, 22, '#e3d3b4'), tube(0, 26, 6, 9, 1.4, 1.4, '#6f5644', 5), box(0, 30, 8, 24, 3, 28, '#2f7a74')]), pier: () => merge([box(0, 0, 0, 12, 12, 130, '#6f5644'), box(26, 0, -10, 10, 10, 110, '#8a6a4c'), ...[-44, -14, 16, 46].map((z) => box(12, 7, z, 52, 4, 13, '#a07a55'))]), shell: () => { const l = []; for (let i = 0; i < 5; i++) l.push(loft([{ z: i * 13 - 30, w: 34 * .72 ** i, h: 32 * .72 ** i }, { z: i * 13 - 20, w: 38 * .72 ** i, h: 36 * .72 ** i }, { z: i * 13 - 12, w: 30 * .72 ** i, h: 28 * .72 ** i }], i % 2 ? '#5a3560' : '#2a3f63', 14)); return merge(l); } }, cache = {}; let wood;
export class Flotsam {
  constructor(g, z, kind, o = {}) { this.live = true; wood ||= stone(); this.g = new THREE.Group(); this.m = new THREE.Mesh(cache[kind] ||= WRECK[kind](), wood); this.m.castShadow = true; this.g.add(this.m); this.z = z; this.pos = this.g.position; this.r = o.r || 34; this.an = -80; this.lead = o.lead || 760; this.v = o.v || 62; this.w = V(sym(1.6), sym(1.6), sym(1.6)); this.g.visible = false; this.ghost = true; this.put(); g.scene.add(this.g); g.blocks.push(this); }
  put() { const R = wideAt(this.z), k = clamp((this.an + 80) / 50, 0, 1), r = R + 20 - k * 52; if (this.an < 186) this.pos.set(mid(this.z) + Math.cos(this.an * RAD) * r, highAt(this.z) + Math.sin(this.an * RAD) * r, this.z); }
  update(dt, g) { if (this.done) return; const D = g.p.pos.z - this.z; if (!this.on) { if (D < this.lead && D > 0) { this.on = true; this.g.visible = true; this.ghost = false; } else return; } this.an += dt * this.v * (this.an > 120 ? 1.5 : 1); this.put(); if (this.an >= 186) { this.vy = (this.vy || 40) + dt * 190; this.pos.y -= this.vy * dt; } this.g.rotation.x += this.w.x * dt; this.g.rotation.y += this.w.y * dt; this.g.rotation.z += this.w.z * dt; if (Math.random() < dt * 40) g.fx.p(this.pos.x + sym(20), this.pos.y + sym(20), this.pos.z + sym(20), sym(20), rnd(-40, 10), sym(20), rnd(.5, 1), 6, 22, .86, .93, .95, .3, 0); if (this.pos.y < SEA - 40 || D < -500) { this.done = this.ghost = true; this.g.visible = false; } }
  gap(x, y, z, n) { a.set(x - this.pos.x, y - this.pos.y, z - this.pos.z); const d = a.length() || 1; if (n) n.copy(a).divideScalar(d); return d - this.r; }
  dispose() { this.g.removeFromParent(); }
}

// ---- a waterspout: a turning column of sea that wanders about. Going near it pulls, going into it hurts.
const twistM = (u) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: 'uniform float T, sd; varying vec2 u; varying float f, D; void main(){ u = uv; float h = position.y, w = mix(1.5, .8, smoothstep(0., .12, h)) + h * h * 4.6; vec3 p = position; p.xz *= w; p.x += sin(h * 5. + T * 1.3 + sd) * 1.4 * h + sin(h * 13. - T * 2.) * .3; p.z += cos(h * 4. + T * 1.1 + sd) * 1.3 * h; vec4 q = modelViewMatrix * vec4(p, 1.); f = abs(dot(normalize(normalMatrix * normal), normalize(-q.xyz))); D = -q.z; gl_Position = projectionMatrix * q; }', fragmentShader: 'uniform float T, sd; varying vec2 u; varying float f, D;\n' + GL + 'void main(){ float a0 = u.x * 6., v = u.y * 9.; float s = n2(vec2(a0 * 2. + v * .9 - T * 5., v * 1.6 - T * 1.2 + sd)) * .6 + n2(vec2(a0 * 5. + v * 2. - T * 9., v * 4.)) * .4; s = mix(s, n2(vec2(u.x * 24. - T * 9., v)), .15); float a = smoothstep(.25, .75, s) * (.25 + .75 * f) * smoothstep(1., .72, u.y) * .8 * smoothstep(30., 120., D); a = max(a, smoothstep(.07, 0., u.y) * .6); gl_FragColor = vec4(mix(vec3(.13, .27, .33), vec3(.82, .86, .86), s * s * 1.3) * a, a); }' });
export class Twister {
  constructor(g, x, z, o = {}) { this.ghost = this.live = true; this.R = o.r || 34; this.u = { T: { value: 0 }, sd: { value: rnd(9) } }; this.g = new THREE.Mesh(cache.twist ||= new THREE.CylinderGeometry(1, 1, 1, 28, 40, true).translate(0, .5, 0), twistM(this.u)); this.g.frustumCulled = false; this.g.renderOrder = 1; this.pos = this.g.position.set(x, SEA - 4, z); this.home = this.pos.clone(); this.ph = rnd(6); this.r = 1; this.g.scale.set(this.R, o.h || 820, this.R); g.scene.add(this.g); g.blocks.push(this); this.t = 0; }
  update(dt, g) { this.t += dt; this.u.T.value += dt; this.pos.x = this.home.x + Math.sin(this.t * .11 + this.ph) * 420; this.pos.z = this.home.z + Math.cos(this.t * .083 + this.ph) * 420; const p = g.p, dx = this.pos.x - p.pos.x, dz = this.pos.z - p.pos.z, d = Math.hypot(dx, dz), h = clamp((p.pos.y - SEA) / 820, 0, 1), R = this.R * (1 + h * h * 4.6); if (d < 1700) for (let i = 0; i < 2; i++) if (Math.random() < dt * 30) { const t = rnd(6.28), k = this.R * rnd(1, 2.4); g.fx.p(this.pos.x + Math.cos(t) * k, SEA + 5, this.pos.z + Math.sin(t) * k, -Math.sin(t) * 90, rnd(30, 110), Math.cos(t) * 90, rnd(.7, 1.4), 14, 52, .8, .86, .88, .36, 0); }
    if (g.mode !== 'play' || g.dead || g.result) return; if (d < R + 190 && h < .9) { const k = 1 - Math.max(0, d - R) / 190; p.pos.x += (dx * .7 - dz) / (d || 1) * 62 * k * dt; p.pos.z += (dz * .7 + dx) / (d || 1) * 62 * k * dt; g.shake = Math.max(g.shake, .22 * k); } if (d < R + 6 && h < .9 && (this.hit || 0) < g.t) { this.hit = g.t + .7; g.hurt(16, false, this.pos); g.shake = Math.max(g.shake, .7); play('scrape'); p.vel.x -= dx * 2; p.vel.z -= dz * 2; if (!g.said.twist) { g.said.twist = 1; g.onEvent('note', 'Keep away from the waterspouts'); } } }
  gap() { return 1e9; } dispose() { this.g.removeFromParent(); this.g.material.dispose(); }
}

export const SURGE = {
  // The tunnel falls in behind you. Fast flyers get a lead, slow ones get wet.
  surge(dt, G) {
    const W = this.wave, p = this.p; if (!W || this.dead || this.result) return; const D = W.close - p.pos.z, v = clamp(243 + this.level * 7 + (D - 330) * .36, 110, 420) * Math.min(1, this.time_ = (this.time_ || 0) + dt / 2.5); W.close -= v * dt; G.lead = clamp(D / 560, 0, 1); const near = clamp(1 - D / 620, 0, 1); this.shake = Math.max(this.shake, near * .34); if ((G.rumble = (G.rumble || 0) - dt) <= 0) { G.rumble = .7; play('boom', .16 + near * .55); }
    if (D < 40 && this.t > (G.bitT || 0)) { G.bitT = this.t + 1.5; W.close += 460; this.hurt(38, false, a.copy(p.pos).setZ(p.pos.z + 40)); p.vel.z -= 130; p.speed = Math.max(p.speed, 280); this.boost = Math.max(this.boost, .5); play('scrape'); this.onEvent('note', 'The wave caught you. Faster!'); for (let i = 0; i < 16; i++) this.fx.p(p.pos.x + sym(50), p.pos.y + sym(50), p.pos.z + rnd(0, 60), sym(60), sym(60), -rnd(200, 380), rnd(.5, 1.1), 18, 60, .92, .97, .98, .5, 0); }
    if (D < 230 && !G.tight) { G.tight = true; this.call('getout_wave'); } else if (D > 420) G.tight = false;
  },
};
