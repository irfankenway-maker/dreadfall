// The Long Tide's ground: a sea floor that the tide has just left. It is flat and wet and works as a mirror: the sky below the horizon is a mirror image already,
// so the ground lets it through where it is wet, and everything that stands on it has a twin hanging upside down underneath.
import * as THREE from 'three';
import { lit, shine } from './light.js';
import { rng, colorize, merge, loft, box, tube, ball, panel } from './geo.js';
import { noise } from './land.js';
import { V } from './math.js';

export const SEA = -120;
const C = (h) => new THREE.Color(h), TAU = Math.PI * 2, a = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), E = new THREE.Euler();
export const GL = `float h2(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 37.); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1,0)), f.x), mix(h2(i + vec2(0,1)), h2(i + vec2(1,1)), f.x), f.y); }\n`;
const strip = (l) => merge(l.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }));
// Stone, bone and wood: painted by its corners, with some grain, and wet and dark at the foot.
export const stone = (o = {}) => lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? .82, metalness: 0, envMapIntensity: .7, flatShading: !!o.flat }), (s) => {
  s.vertexShader = 'varying vec3 wP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 wq = vec4(position, 1.);\n#ifdef USE_INSTANCING\n wq = instanceMatrix * wq;\n#endif\n wP = (modelMatrix * wq).xyz;');
  s.fragmentShader = 'varying vec3 wP;\n' + GL + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n { float hh = abs(wP.y - (${SEA.toFixed(1)})), g = n2(vec2(wP.x + wP.z * .7, wP.y * 2.4) * .14), g2 = n2(vec2(wP.x - wP.z, wP.y) * .55); diffuseColor.rgb *= .78 + .3 * g + .16 * g2; float w = smoothstep(26. + g * 14., 4., hh); diffuseColor.rgb *= 1. - .5 * w; }`);
}, 'stone' + (o.flat ? 1 : 0));

// ---- a sea stack: thin at the foot where the tide eats it, wide above, grass on top
const stackR = (t) => (t < .12 ? .62 + t * 1.2 : t < .5 ? .76 + (t - .12) * .72 : 1.03 - (t - .5) * .5) * (t > .9 ? 1 - (t - .9) * 2.6 : 1);
function stackG(seed) {
  const r = rng(seed), n = 16, m = 22, P = [], K = [], I = [], k = C('#fff'), c = ['#4a4048', '#b9a48e', '#a88468', '#c49a76', '#6f7a4e'].map(C), sq = [.8 + r() * .4, .8 + r() * .4], o = r() * 60, ln = [(r() - .5) * .5, (r() - .5) * .5]; for (let i = 0; i <= n; i++) { const t = i / n; for (let j = 0; j <= m; j++) { const u = j % m / m * TAU, w = noise(Math.cos(u) * 1.7 + o, Math.sin(u) * 1.7 + t * 2.6 + o), led = .5 + .5 * Math.sin(t * 30 + w * 6), w2 = noise(Math.cos(u) * 4.2 + o, Math.sin(u) * 4.2 + t * 1.2), R = stackR(t) * (.6 + w * .56 + w2 * .26 + (led > .5 ? .07 : 0)); P.push(Math.cos(u) * R * sq[0] + ln[0] * t * t, t + (t > .8 ? (noise(Math.cos(u) * 1.2 + o * 2, Math.sin(u) * 1.2) - .5) * .5 * (t - .8) * 5 : 0), Math.sin(u) * R * sq[1] + ln[1] * t * t); k.copy(t < .1 ? c[0] : t < .17 ? c[1] : led > .55 ? c[2] : c[3]).lerp(c[4], t > .9 ? .9 : t > .8 ? .5 * w : 0); K.push(k.r, k.g, k.b); if (i < n && j < m) { const q = i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); } } }
  const T = P.length / 3; P.push(0, 1.02, 0); K.push(c[4].r, c[4].g, c[4].b); for (let j = 0; j < m; j++) I.push(n * (m + 1) + j, T, n * (m + 1) + j + 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

export class Shore {
  // o: { seed, stacks: how many, keep: [[x, z, r]] places without rocks, sea: 0 = flats, 1 = open water, lights: how many sea lanterns lie about }
  constructor(scene, q = 1, z0 = 0, o = {}) {
    this.g = new THREE.Group(); scene.add(this.g); this.q = q; this.soft = true; this.t = { value: 0 }; this.sea = { value: o.sea || 0 }; this.run = { value: new THREE.Vector2() }; this.mid = { value: new THREE.Vector2() }; this.twins = []; this.grid = new Map(); this.stacks = []; this.mats = [];
    this.under = new THREE.Group(); this.under.scale.y = -1; this.under.position.y = 2 * SEA; this.under.updateMatrixWorld(); this.g.add(this.under); this.floor(); if (o.stacks) this.rocks(o); if (o.lights) this.lanterns(o);
  }
  floor() {
    const q = this.q, m = [48, 72, 96][q], R = [0]; for (let r = 12; r < 15000; r *= [1.17, 1.13, 1.1][q]) R.push(r); const P = [], I = []; R.forEach((r, i) => { for (let j = 0; j <= m; j++) { const t = j / m * TAU; P.push(Math.cos(t) * r, 0, Math.sin(t) * r); if (i < R.length - 1 && j < m) { const p = i * (m + 1) + j; I.push(p, p + 1, p + m + 1, p + 1, p + m + 2, p + m + 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
    const mat = lit(new THREE.MeshStandardMaterial({ color: '#fff', roughness: .4, metalness: 0, envMapIntensity: 0, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), (s) => {
      Object.assign(s.uniforms, { T: this.t, SEA_: this.sea, run: this.run }); s.vertexShader = 'varying vec3 wP; varying float wH; uniform float T, SEA_; uniform vec2 run;\n' + GL + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wq = modelMatrix * vec4(position, 1.); wH = 0.; if (SEA_ > 0.) { float f = SEA_ * smoothstep(6000., 500., length(position.xz)); float a0 = dot(wq.xz, vec2(.0098, .0051)) + n2(wq.xz * .0021) * 5. - T * .95, a1 = dot(wq.xz, vec2(-.0061, .0142)) + n2(wq.xz * .0031 + 7.) * 4. - T * 1.2; wH = (1. - abs(sin(a0 * .5))) * .62 + (1. - abs(sin(a1 * .5))) * .38; transformed.y += f * ((wH - .36) * 62. + (n2(wq.xz * .012 + T * .13) - .5) * 14.); } wP = wq.xyz; wP.xz += run;`);
      s.fragmentShader = `varying vec3 wP; varying float wH; uniform float T, SEA_; float wA, wW; vec2 wN; vec3 wG, lampS;\n${GL}` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 p = wP.xz; float L = length(vViewPosition), near = smoothstep(900., 120., L), mid = smoothstep(4200., 900., L); float b = n2(p * .00125 + 3.1) * .56 + n2(p * .0047 + 9.) * .29 + n2(p * .017) * .15 * mid + .0; float land = smoothstep(.5, .56, b) * (1. - SEA_), rim = smoothstep(.028, .0, abs(b - .503)) * (1. - SEA_);
          float wv = n2(p * .021 + 5.), rp = sin(dot(p, vec2(.36, .21)) + wv * 9. + n2(p * .06) * 4.); wN = land * near * vec2(cos(dot(p, vec2(.36, .21)) + wv * 9.)) * vec2(.36, .21) * 1.1;
          float dry = smoothstep(.55, .68, b); vec3 sand = mix(vec3(.105, .094, .125), vec3(.33, .255, .235), dry * .8); sand *= .84 + .2 * wv + .13 * rp * near; float weed = smoothstep(.63, .75, n2(p * .0082 + 21.)) * smoothstep(.45, .7, n2(p * .05 + 2.)); sand = mix(sand, vec3(.05, .085, .066), weed * .75);
          vec3 sea = mix(vec3(.012, .045, .062), vec3(.02, .07, .08), wv); float f = pow(1. - max(dot(normalize(vViewPosition), normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)), 0.), 3.); wW = 1. - land; 
          float a0 = mix(.34, .1, f), a1 = mix(.95, .62, f) * mix(.86, 1., dry); wA = mix(a0, a1, land); vec3 col = mix(sea, sand, land); 
          if (SEA_ > 0.) { vec2 w = p + vec2(T * 14., -T * 9.); float e = 1.5, h0 = n2(w * .03) + n2(w * .083 + T * .2) * .5, hx = n2((w + vec2(e, 0.)) * .03) + n2((w + vec2(e, 0.)) * .083 + T * .2) * .5, hz = n2((w + vec2(0., e)) * .03) + n2((w + vec2(0., e)) * .083 + T * .2) * .5; vec3 fn = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); fn = (vec4(fn, 0.) * viewMatrix).xyz; if (fn.y < 0.) fn = -fn; wN = vec2(h0 - hx, h0 - hz) * 2.4 * mid * SEA_ + clamp(fn.xz / max(fn.y, .3), -.5, .5) * .8 * SEA_ * smoothstep(5000., 1500., L); float lace = n2(p * .045 + h0 * 1.6) * .55 + n2(p * .16 + vec2(T * .3, 0.)) * .45, cr = smoothstep(.62, .9, wH); float fm = smoothstep(.5, .74, lace) * (cr * .95 + .13 * smoothstep(.55, .75, h0)) * smoothstep(5200., 1500., L); fm = max(fm, smoothstep(.86, .97, wH) * (.35 + .65 * lace) * smoothstep(5200., 1500., L)); col = mix(col, mix(mix(vec3(.012, .05, .075), vec3(.03, .17, .17), clamp(wH * 1.1 - .15 + h0 * .2, 0., 1.)), vec3(.66, .72, .72), fm * .85), SEA_); wA = mix(wA, mix(mix(.92, .6, f), 1., fm), SEA_); }
          if (SEA_ < .5) { float g = n2(p * .013 + vec2(T * .12, 0.)), g2 = n2(p * vec2(.2, .1) + vec2(T * 1.4, T * .5)); wA += wW * .09 * smoothstep(.52, .7, g) * g2 * mid; wN += wW * near * (vec2(n2(p * .1 + T * .6), n2(p * .1 + 40. - T * .5)) - .5) * .1; col = mix(col, vec3(.62, .55, .5), rim * (.35 + .4 * g2) * mid); wA = mix(wA, .8, rim * .4 * mid); }
          // small sea lanterns under the water: spots of light that breathe
          vec2 cl = floor(p / 74.), cp = (cl + .2 + .6 * vec2(h2(cl), h2(cl + 7.7))) * 74.; float who = h2(cl + 3.3), dl = length(p - cp); wG = who > .7 ? mix(vec3(.16, .95, .78), vec3(1., .72, .32), step(.9, who)) * (exp(-dl * dl * .09) * 1.7 + exp(-dl * .16) * .22) * (.55 + .45 * sin(T * (.7 + who) + who * 40.)) * wW * mid * (1. - SEA_) : vec3(0.);
          diffuseColor.rgb = col; }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.62, .16, wW);')
        .replace('#include <normal_fragment_maps>', '{ vec3 up = normalize((viewMatrix * vec4(wN.x, 1., wN.y, 0.)).xyz); normal = up; }')
        .replace('outgoingLight += dS;', 'outgoingLight += dS; lampS = dS;').replace('if (haze > 0.)', `{ vec3 sp = min(reflectedLight.directSpecular * .3, vec3(.9)) + lampS * .55 * wW; outgoingLight = outgoingLight * wA + sp * (1. - wA) + wG; diffuseColor.a = wA; } float hD0 = length(vViewPosition) * haze, hK0 = 1. - exp(-hD0 * hD0); diffuseColor.a = mix(diffuseColor.a, 1., hK0 * .9); if (haze > 0.)`);
    }, 'shore'); this.mats.push(mat); const o = (this.plane = new THREE.Mesh(g, mat)); o.position.y = SEA; o.receiveShadow = true; o.frustumCulled = false; o.renderOrder = -20; this.g.add(o);
  }
  // Puts a mesh on the ground, and its twin under it.
  add(o, twin = true) { this.g.add(o); if (twin && (this.q || o.isInstancedMesh)) { const t = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, o.material, 1) : o.clone(); if (o.isInstancedMesh) { t.instanceMatrix = o.instanceMatrix; t.count = o.count; } t.castShadow = t.receiveShadow = false; t.frustumCulled = o.frustumCulled; this.under.add(t); o.twin = t; } return o; }
  // Something that moves: its twin copies its place every frame.
  follow(o) { const t = o.clone(true); t.traverse((x) => { x.castShadow = x.receiveShadow = false; }); t.matrixAutoUpdate = false; this.g.add(t); this.twins.push([o, t]); return t; }
  unfollow(o) { this.twins = this.twins.filter(([x, t]) => { if (x === o) t.removeFromParent(); return x !== o; }); }
  rocks(o) {
    const r = rng((o.seed || 5) * 31 + 7), keep = o.keep || [], n = Math.round(o.stacks * [.7, 1, 1][this.q]), wide = o.wide || 5200, L = [[], [], []]; for (let i = 0, k = 0; i < n && k < 4000; k++) { const x = (r() * 2 - 1) * wide, z = (r() * 2 - 1) * wide, R = 34 + r() ** 2 * 100, h = R * (1.5 + r() * 2.2); if (keep.some((c) => (c.length > 3 ? Math.abs(x - c[0]) < c[2] + R && Math.abs(z - c[1]) < c[3] + R : (x - c[0]) ** 2 + (z - c[1]) ** 2 < (c[2] + R) ** 2)) || this.stacks.some((b) => (b.x - x) ** 2 + (b.z - z) ** 2 < (b.R + R + 60) ** 2)) continue; i++; const b = { x, z, R, h, yaw: r() * TAU }; this.stacks.push(b); L[(r() * 3) | 0].push(b); for (let u = Math.floor((x - R - 220) / 400); u <= Math.floor((x + R + 220) / 400); u++) for (let w = Math.floor((z - R - 220) / 400); w <= Math.floor((z + R + 220) / 400); w++) { const key = u * 1000 + w; if (!this.grid.has(key)) this.grid.set(key, []); this.grid.get(key).push(b); } }
    const mat = stone(); this.mats.push(mat); L.forEach((l, i) => { if (!l.length) return; const m = new THREE.InstancedMesh(stackG(i * 7 + 3), mat, l.length); l.forEach((b, j) => m.setMatrixAt(j, M.compose(a.set(b.x, SEA - 3, b.z), Q.setFromEuler(E.set(0, b.yaw, 0)), S.set(b.R, b.h, b.R)))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.add(m); });
  }
  // Sea lanterns: round shells of light that lie in the pools, in small groups.
  lanterns(o) {
    const r = rng((o.seed || 5) * 91), n = Math.round(o.lights * [.5, .8, 1][this.q]), at = o.beds || [[0, 0, 2200]], g = colorize(new THREE.IcosahedronGeometry(1, this.q > 1 ? 1 : 0).scale(1, .8, 1), '#fff'), low = colorize(new THREE.IcosahedronGeometry(1, 0).scale(1, .8, 1), '#fff'), sets = [[], []]; for (let i = 0; i < n;) { const [x, z, w] = at[(r() * at.length) | 0], t = r() * TAU, d = Math.sqrt(r()) * w, X = x + Math.cos(t) * d, Z = z + Math.sin(t) * d, m = 2 + (r() * 5) | 0; for (let k = 0; k < m && i < n; k++, i++) sets[r() < .8 ? 0 : 1].push([X + (r() - .5) * 60, Z + (r() - .5) * 60, 2.2 + r() * 3.4]); }
    this.orbs = sets.map((l, i) => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: C(i ? '#ffc070' : '#8affe0').multiplyScalar(i ? 1.9 : 1.6) }), l.length); this.mats.push(m.material); l.forEach(([x, z, s], j) => m.setMatrixAt(j, M.makeScale(s, s, s).setPosition(x, SEA + s * .35, z))); m.frustumCulled = false; this.add(m); if (m.twin) m.twin.geometry = low; return m; });
  }
  near(x, z) { return this.grid.get(Math.floor(x / 400) * 1000 + Math.floor(z / 400)); }
  gap(x, y, z, n) {
    let m = this.skip ? 1e9 : y - SEA - 3; n?.set(0, 1, 0); const l = this.near(x, z); if (l && y < 420) for (const b of l) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), t = (y - SEA) / b.h; if (t > 1.25) continue; const g = t > 1 ? Math.max(d - b.R * .8, y - SEA - b.h) : d - b.R * Math.max(.55, stackR(Math.max(0, t))) * 1.02; if (g < m) { m = g; if (n) { if (t > 1 && y - SEA - b.h > d - b.R * .8) n.set(0, 1, 0); else n.set(dx / (d || 1), .15, dz / (d || 1)).normalize(); } } } return m;
  }
  h() { return SEA; }
  update(dt, p) {
    this.t.value += dt; if (p) { this.plane.position.x = p.pos.x; this.plane.position.z = p.pos.z; } for (const [o, t] of this.twins) { t.visible = o.visible && o.parent !== null; if (!t.visible) continue; o.updateMatrixWorld(); t.matrix.copy(this.under.matrixWorld).multiply(o.matrixWorld); t.matrixWorldNeedsUpdate = true; const sync = (A, B) => { for (let i = 0; i < B.children.length; i++) { const x = A.children[i], y = B.children[i]; if (!x || !y) break; y.position.copy(x.position); y.quaternion.copy(x.quaternion); y.scale.copy(x.scale); y.visible = x.visible; if (y.children.length) sync(x, y); } }; sync(o, t); }
  }
  dispose() { this.g.removeFromParent(); this.under.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); this.g.traverse((o) => { if (o.geometry && !this.twins.some(([, t]) => { let x = o; while (x) { if (x === t) return true; x = x.parent; } return false; })) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of this.mats) m.dispose(); }
}
