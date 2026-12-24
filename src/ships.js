// Every small ship, built from vertices. Forward is -Z. Wings that move, cockpits that stay level and engines that breathe are separate pieces.
import * as THREE from 'three';
import { merge, loft, blade, panel, both, mirror, box, tube, ball, ringOf, colorize } from './geo.js';
import { lit, glow } from './light.js';
import { fighters } from './fighters.js';
import { dress } from './detail.js';

// ---- paint: three colours, a pattern and a finish, worked out in the shader so changing them costs nothing
export const PATTERNS = ['Plain', 'Stripe', 'Chevron', 'Splinter', 'Checker', 'Tiger', 'Fade', 'Half and half'];
export const FINISHES = { satin: [.52, .25], matt: [.85, .05], gloss: [.22, .3], metal: [.3, .95], worn: [.58, .2] };
const wearOf = (o) => o.wear ?? (o.finish === 'worn' ? .85 : 0);   // chipped, scorched paint
// Small moving parts and lost pieces are done here too: mv says where a corner may go and which lever takes it there, bit says which piece it belongs to.
const PV = ['attribute float mark, bit; attribute vec4 mv; uniform float lv[6]; uniform int lost; varying float vK; varying vec3 vO;\n', '#include <begin_vertex>\n vK = mark; vO = position; transformed += mv.xyz * lv[int(mv.w + .5)]; if (((lost >> int(bit + .5)) & 1) == 1) transformed = vec3(0.);'];
const PF = `
  float kk = floor(vK + .5); vec3 cell = floor(vO * vec3(.62, .62, .34) + .37), fc = fract(vO * vec3(.62, .62, .34) + .37); float hs = fract(sin(dot(cell, vec3(12.98, 78.23, 37.71))) * 43758.5);
  if (kk > .5 && kk < 3.5) { vec3 P = vO; float t = 0.;
    if (pat == 1) t = step(abs(P.x), .52) ; else if (pat == 2) t = step(.5, fract((P.z + abs(P.x) * .9) * .16)); else if (pat == 3) t = step(.5, fract(sin(dot(floor((P.xz + P.zx * vec2(.6, -.6)) * .34), vec2(12.9, 78.2))) * 437.5)); else if (pat == 4) t = mod(floor(P.x * .62 + 99.) + floor(P.z * .62 + 99.), 2.);
    else if (pat == 5) t = step(.55, sin(P.z * 1.5 + sin(P.x * 1.7) * 1.4 + P.y * 1.3) * .5 + .5); else if (pat == 6) t = smoothstep(-7., 6., P.z + sin(P.x * 3.) * .4); else if (pat == 7) t = step(0., P.x);
    diffuseColor.rgb *= kk < 1.5 ? mix(uA, uB, pat == 0 ? 0. : t) : kk < 2.5 ? uB : uC; }
  float ln = 1.;
  if (kk > 3.5 && kk < 4.5) { float r = abs(fract((vO.z + vO.y * .22) * 2.1) - .5); diffuseColor.rgb = mix(vec3(.022, .026, .04), vec3(.14, .16, .2), smoothstep(.34, .5, r)); }
  else if (kk < 4.5 || kk > 5.5) { ln = min(min(smoothstep(0., .05, fc.z), smoothstep(0., .07, fc.x)), 1.); diffuseColor.rgb *= (.86 + .22 * hs) * (.62 + .38 * ln) * (1. - .22 * smoothstep(.35, .9, fract(hs * 7.7)) * smoothstep(0., 1., fc.z)); }
  float px = length(fwidth(vO)), fine = 1. - smoothstep(.035, .16, px), rise = ln; grain = 0.;
  if (fine > .01 && (kk < 3.5 || kk > 5.5)) { vec3 S2 = vO * vec3(1.9, 1.9, .95) + hs * 3., c2 = floor(S2), f2 = fract(S2); float h2 = hq(c2 + 3.), cut = step(.42, hs), l2 = mix(1., min(smoothstep(0., .07, f2.z), smoothstep(0., .09, f2.x)), cut); grain = (h2 - .5) * cut * fine;
    vec2 rv = vec2(fc.x < .5 ? fc.x : 1. - fc.x, fract(vO.z * 2.6) - .5) / vec2(.62, 2.6); float rivet = step(hs, .75) * smoothstep(.055, .03, length(vec2(rv.x - .13, rv.y))) * step(.1, fc.z);
    float slot = step(.94, h2) * cut * step(.3, f2.x) * step(f2.x, .7) * step(.25, f2.z) * step(f2.z, .75), bars = slot * step(.5, fract(vO.z * 7.));
    diffuseColor.rgb *= mix(1., (.9 + .16 * h2) * (.74 + .26 * l2) * (1. + .16 * rivet) * (1. - .45 * bars), fine); rise += fine * (.3 * l2 + .22 * rivet - .3 * bars + .2 * step(.6, h2) * cut); }
  float chip = 0.; if (wear > 0. && kk > .5 && kk < 3.5) { float a1 = nq(vO * 1.7), a2 = nq(vO * 5.3), a3 = nq(vO * vec3(2.6, 2.6, .28) + 7.); float a4 = nq(vO * 13.); chip = smoothstep(.0, .05, a1 * .34 + a2 * .3 + a4 * .36 + (1. - ln) * .16 - .67 + wear * .03) * min(1., wear * 1.3); diffuseColor.rgb *= 1. - wear * (.3 * smoothstep(.5, .85, a3) + .16 * smoothstep(-2., 7., vO.z) * a1); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .28, .3) * (.6 + .6 * a2), chip); }
  float gash = 0.; if (wnd.w > 0.) { float wd = distance(vO, wnd.xyz) + (nq(vO * 2.3) - .5) * 1.4; gash = 1. - smoothstep(.5, 2.6, wd); diffuseColor.rgb *= 1. - .82 * gash; }`;
// Raised plates and sunken lines catch the light like real metal: the height is worked out above, the tilt from how it changes across the screen.
const BUMP = `#include <normal_fragment_maps>
  { vec3 qx = dFdx(-vViewPosition), qy = dFdy(-vViewPosition); float H = rise * .034; vec3 r1 = cross(qy, normal), r2 = cross(normal, qx); float dt = dot(qx, r1); vec3 gr = sign(dt) * (dFdx(H) * r1 + dFdy(H) * r2); normal = normalize(max(abs(dt), 1e-6) * normal - gr * (1. - smoothstep(.06, .3, px))); }`;
const NQ = 'float hq(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.71))) * 43758.5); } float nq(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hq(i), hq(i + vec3(1,0,0)), f.x), mix(hq(i + vec3(0,1,0)), hq(i + vec3(1,1,0)), f.x), f.y), mix(mix(hq(i + vec3(0,0,1)), hq(i + vec3(1,0,1)), f.x), mix(hq(i + vec3(0,1,1)), hq(i + vec3(1,1,1)), f.x), f.y), f.z); }\n';
export function paintMat(o = {}) {
  const f = FINISHES[o.finish] || FINISHES.satin, u = { uA: { value: new THREE.Color(o.main || '#d9d6cf') }, uB: { value: new THREE.Color(o.second || '#8c9097') }, uC: { value: new THREE.Color(o.accent || '#b8362a') }, pat: { value: Math.max(0, PATTERNS.indexOf(o.pattern || 'Plain')) }, fin: { value: new THREE.Vector2(...f) }, hot: { value: 0 }, wear: { value: wearOf(o) }, hotC: { value: new THREE.Color(1, .3, .08) }, lost: { value: 0 }, lv: { value: new Float32Array(6) }, wnd: { value: new THREE.Vector4(0, 0, 0, 0) }, lamp: { value: 0 } };
  const m = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3, envMapIntensity: 1.25 }), (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = PV[0] + s.vertexShader.replace('#include <begin_vertex>', PV[1]);
    s.fragmentShader = 'varying float vK; varying vec3 vO; uniform vec3 uA, uB, uC, hotC; uniform int pat; uniform vec2 fin; uniform float hot, wear, lamp; uniform vec4 wnd; float grain;\n' + NQ + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + PF)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kk > 4.5 && kk < 5.5 ? .06 : kk > 3.5 && kk < 4.5 ? .34 : kk > 5.5 ? .38 : kk > .5 ? fin.x : roughness; roughnessFactor = clamp(roughnessFactor + (1. - ln) * .3 + grain * .34 + (hs - .5) * .1, .06, 1.); roughnessFactor = mix(mix(roughnessFactor, .42, chip), .9, gash);')
      .replace('#include <normal_fragment_maps>', BUMP)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kk > 4.5 && kk < 5.5 ? .5 : kk > 5.5 ? .85 : kk > .5 && kk < 3.5 ? mix(fin.y, .8, chip) : metalness;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hotC * hot + vec3(2.4, .62, .12) * gash * gash * wnd.w * (.35 + nq(vO * 4.)) + (kk > 7.5 ? diffuseColor.rgb * lamp : vec3(0.));');
  }, 'ship'); m.userData.u = u; return m;
}
export const repaint = (mat, o) => { const u = mat.userData.u; u.uA.value.set(o.main); u.uB.value.set(o.second); u.uC.value.set(o.accent); u.pat.value = Math.max(0, PATTERNS.indexOf(o.pattern)); u.fin.value.set(...(FINISHES[o.finish] || FINISHES.satin)); u.wear.value = wearOf(o); };

// ---- small helpers
const rot = (g, x = 0, y = 0, z = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z)));
const at = (g, x, y, z) => g.translate(x, y, z);
const bubble = (z0, z1, w, h, y, hex = 'glass', x = 0) => loft(Array.from({ length: 7 }, (_, i) => { const k = i / 6, s = Math.sin(Math.PI * Math.min(.97, .06 + k * .9)) ** .7; return { z: z0 + (z1 - z0) * k, y, w: w * s + .03, h: h * s + .03 }; }), hex, 8, x);
// A bar between two points, square in section.
function bar(a, b, w, hex) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.BoxGeometry(w, w, d.length()); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().normalize())).translate(...A.add(B).multiplyScalar(.5).toArray()); return colorize(g, hex); }
const rim = (pts, w, hex) => pts.map((p, i) => bar(p, pts[(i + 1) % pts.length], w, hex));
function engineAt(list, x, y, z, r, len, hex = '#d8d4cb', ring = '#3b3e46') { list.push(loft([{ z: z - len * .5, y, w: r * .92, h: r * .92 }, { z: z - len * .42, y, w: r, h: r }, { z: z + len * .25, y, w: r * .96, h: r * .96 }, { z: z + len * .3, y, w: r * .72, h: r * .72 }, { z: z + len * .5, y, w: r * .82, h: r * .82 }], hex, 10, x), tube(x, y, z + len * .46, z + len * .53, r * .9, r * .8, ring, 10), tube(x, y, z - len * .53, z - len * .5, r * .7, r * .74, '#17181d', 10)); }

let coneG; const flameMat = {}; const discs = {};
// Engine fire: a white-hot disc and a soft plume that stretches with the throttle.
function plume(hex, r, x, y, z) {
  coneG ||= new THREE.ConeGeometry(1, 1, 10, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2);
  flameMat[hex] ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(hex) } }, vertexShader: 'varying float k; varying float f; void main(){ k = position.z; vec4 p = modelViewMatrix * vec4(position, 1.); f = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 c; varying float k; varying float f; void main(){ float a = pow(1. - k, 1.7) * (.25 + .75 * f); gl_FragColor = vec4((c * 2.2 + vec3(1.6) * pow(1. - k, 5.)) * a, 1.); }' });
  discs[hex] ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).lerp(new THREE.Color('#fff'), .45).multiplyScalar(3.4) });
  const g = new THREE.Group(), c = new THREE.Mesh(coneG, flameMat[hex]), d = new THREE.Mesh(new THREE.CircleGeometry(1, 12), discs[hex]); c.scale.set(r * .82, r * .82, r * 5); d.scale.setScalar(r * .74); g.add(c, d); g.position.set(x, y, z); g.userData = { r, c }; return g;
}

// ---- the designs. Each returns { body: [geometry], wings?: [{ g, side, open }], gyro?: geometry list, eng: [[x,y,z,r]], guns: [[x,y,z]], tips: [[x,y,z]], fire, eye }
const D = {
  // Storm crow: a long-range fighter for three, with a drooping beak, two tail booms, wings that spread like feathers and a glass ball at the back for the gunner.
  stormcrow() {
    const b = [loft([{ z: -11.6, y: -1.25, w: .16, h: .14 }, { z: -10.2, y: -.95, w: .6, h: .5 }, { z: -7.6, y: -.35, w: 1.25, h: 1.05 }, { z: -3.4, y: .1, w: 1.7, h: 1.5 }, { z: 2.4, y: .2, w: 1.6, h: 1.55 }, { z: 6.2, y: .1, w: 1.05, h: 1.0 }], 'main', 10), loft([{ z: -11.8, y: -1.3, w: .17, h: .13 }, { z: -10.4, y: -1.0, w: .6, h: .46 }, { z: -9.2, y: -.72, w: .88, h: .74 }], 'accent', 10),
      bubble(-7.6, -3.6, .92, .8, .78), bubble(-2.6, .8, .86, .74, 1.35), box(0, 1.55, 2.6, .9, .6, 3.4, 'second'), ball(0, -.1, 6.9, 1.12, 'glass', 2), ringOf(1.12, .13, 6.55, 'second', 14).translate(0, -.1, 0), tube(-.3, -.1, 7.6, 10.4, .13, .1, 'metal', 6), tube(.3, -.1, 7.6, 10.4, .13, .1, 'metal', 6)];
    b.push(...both(tube(.85, -1.35, -9.6, -3.2, .13, .2, 'metal', 7)), ...both(box(.85, -1.3, -4.4, .55, .6, 3.6, 'second')));
    const e = []; engineAt(e, 4.3, .55, 6.4, .98, 6.4, 'second'); e.push(loft([{ z: -5.2, y: .5, w: .5, h: .42 }, { z: -3.6, y: .55, w: .95, h: .85 }, { z: 6.6, y: .55, w: .9, h: .9 }], 'main', 9, 4.3), loft([{ z: -5.5, y: .5, w: .4, h: .3 }, { z: -4.9, y: .5, w: .6, h: .5 }], '#17181d', 9, 4.3), box(4.3, 1.5, .8, .5, .36, 5.6, 'accent'));
    e.push(panel([[1.3, .4, -3.2], [4.4, .6, -2.6], [4.4, .6, 3.4], [1.3, .4, 4.2]], .5, 'main'), blade([4.3, 1.2, 7.4], [4.3, 1.2, 11], [6.0, 4.4, 10.4], [6.0, 4.4, 12.8], .16, 'main', [.88, -.46, 0], .5), blade([4.3, 3.0, 9.4], [4.3, 3.0, 11.2], [.1, 2.4, 10.6], [.1, 2.4, 12], .12, 'second', [0, 1, 0], .8)); b.push(...e.flatMap(both));
    // the moving part: a gull wing that ends in four feathers
    const w = [panel([[4.6, .55, -2.2], [8.6, 2.0, -.6], [8.6, 2.0, 4.4], [4.6, .55, 3.6]], .38, 'main'), panel([[8.5, 2.0, -.6], [12.2, 1.0, 1.4], [12.2, 1.0, 5.0], [8.5, 2.0, 4.4]], .28, 'main'), panel([[8.7, 2.06, -.4], [9.8, 1.78, .16], [9.8, 1.78, 4.4], [8.7, 2.06, 4.2]], .34, 'accent'), tube(8.6, 2.0, -4.6, .4, .1, .16, 'metal', 6), box(8.6, 1.96, .6, .62, .62, 3.2, 'second')];
    for (let i = 0; i < 4; i++) { const z = 1.2 + i * 1.08; w.push(panel([[12.0, 1.04, z], [15.6 - i * .75, -.5 + i * .16, z + .9 + i * .95], [15.4 - i * .75, -.44 + i * .16, z + 1.7 + i * .95], [12.0, 1.04, z + .86]], .16, i % 2 ? 'second' : 'main')); }
    const L = w.map((g) => mirror(g)); return { body: b, wings: [{ g: w, open: .13, shut: -.16 }, { g: L, open: -.13, shut: .16 }], eng: [[4.3, .55, 9.9, .82], [-4.3, .55, 9.9, .82]], guns: [[.85, -1.35, -9.8], [-.85, -1.35, -9.8], [8.6, 3.0, -4.8], [-8.6, 3.0, -4.8]], turret: [0, -.1, 10.6], tips: [[15.2, 1.6, 3], [-15.2, 1.6, 3]], fire: '#ff9a4a', eye: [0, 1.35, -5.6], lift: .6 };
  },
};
Object.assign(D, {
  // Clan brawler: a cargo tug with guns welded on.
  brute() {
    const b = [loft([{ z: -6, y: -.2, w: 1.4, h: .9 }, { z: -3.4, y: 0, w: 2.6, h: 1.7 }, { z: 3.6, y: 0, w: 2.8, h: 1.9 }, { z: 6, y: 0, w: 2.0, h: 1.5 }], '#8a5a38', 6), bubble(-5.8, -2.4, 1.3, .9, 1.1), box(0, 1.9, 1.6, 2.4, .8, 4, '#4d4f57'), box(-1.4, 2.3, 2.2, .8, .7, 1.8, '#a8803c'), box(3.4, 0, .4, 1.8, 2.6, 5.4, '#5d6068'), box(-3.3, .3, .8, 1.6, 2, 4.4, '#7a4a30'), panel([[-3.6, .2, -1], [-9, .9, 1.4], [-9, .9, 4], [-3.6, .2, 4.4]], .3, '#6a6d75'), panel([[4.2, .2, -1.6], [7.4, -1.8, 1], [7.4, -1.8, 4.2], [4.2, .2, 4]], .3, '#8a5a38'), tube(-9, .9, -4, 2, .22, .34, '#3b3e46', 6), tube(7.4, -1.8, -4.4, 2, .3, .42, '#3b3e46', 8), tube(3.4, 1.4, -6.4, -1, .2, .3, '#3b3e46', 6)];
    const e = []; engineAt(e, 1.6, 0, 6.2, 1.2, 3.8, '#6a6d75'); b.push(...e.flatMap(both));
    return { body: b, eng: [[1.6, 0, 8.2, .95], [-1.6, 0, 8.2, .95]], guns: [[-9, .9, -4.2], [7.4, -1.8, -4.6], [3.4, 1.4, -6.6]], tips: [[-9, .9, 4], [7.4, -1.8, 4.2]], fire: '#58a8ff', eye: [0, 1.5, -4] };
  },
  // A robot no bigger than its gun. Comes in swarms.
  locust() {
    const b = [loft([{ z: -3.2, y: 0, w: .3, h: .3 }, { z: -1.8, y: 0, w: .95, h: .75 }, { z: 1.6, y: 0, w: 1.0, h: .7 }, { z: 2.4, y: 0, w: .6, h: .5 }], '#9aa0ab', 6), box(0, .1, -2.9, .9, .22, .3, '#ff4030')];
    for (const s of [1, -1]) b.push(...both(panel([[.8, s * .2, -.6], [3.2, s * 1.5, -4.6], [3.6, s * 1.7, -1.4], [.8, s * .2, 1.6]], .12, '#6c727c')));
    return { body: b, eng: [[0, 0, 2.5, .5]], guns: [[3.1, 1.4, -4.7], [-3.1, -1.4, -4.7]], tips: [[3.6, 1.7, -1.4], [-3.6, 1.7, -1.4]], fire: '#ff4a3a', eye: [0, .5, -1] };
  },
  // Our transports: a shell of armour with cargo hung underneath.
  barge() {
    const b = [loft([{ z: -34, y: -1, w: 2.4, h: 1.4 }, { z: -30, y: .4, w: 7, h: 3.8 }, { z: -14, y: 1.6, w: 11.5, h: 6.4 }, { z: 12, y: 1.6, w: 11, h: 6.2 }, { z: 28, y: .8, w: 7, h: 4.4 }, { z: 33, y: .4, w: 5, h: 3.2 }], '#c9c2b4', 10), box(0, 7.6, 20, 4.4, 3.6, 7, '#a59d8e'), box(0, 9.7, 17.6, 3.8, 1, 2.4, 'glass'), loft([{ z: -31, y: -4, w: 1, h: 1 }, { z: 30, y: -4, w: 1.2, h: 1.2 }], '#6b6e77', 6)];
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) b.push(box(s * (3.4 + (i % 2) * .5), -5.6 - (i % 3) * .5, -24 + i * 6, 5.6, 4.2, 5, ['#b06a3a', '#5d7a8c', '#8c8f97', '#a8894a', '#6d5a78'][(i * 2 + (s > 0 ? 1 : 0)) % 5]));
    b.push(...both(panel([[8, 5, -20], [11.8, 2.2, -14], [11.6, 2.2, 10], [7, 5.6, 16]], .3, '#b0452e')));
    return { body: b, eng: [[3.4, .4, 33.2, 2], [-3.4, .4, 33.2, 2], [0, 2.8, 33.2, 1.6]], guns: [], tips: [], fire: '#ffb25a', eye: [0, 11, 16] };
  },
});
const TAU3 = Math.PI * 2 / 3;
// ---- the Dominion's war fleet flies its own fighters: nothing on them is round where it could be sharp
Object.assign(D, {
  // A dart with three long blades set round a needle, like the head of a thistle.
  thorn() {
    const b = [loft([{ z: -9.5, w: .08, h: .08 }, { z: -5.5, w: .42, h: .42 }, { z: -1, w: .85, h: .95 }, { z: 3.2, w: .95, h: .95 }, { z: 5.4, w: .6, h: .6 }], 'main', 6), loft([{ z: -5.2, y: .32, w: .1, h: .1 }, { z: -3.2, y: .62, w: .34, h: .32 }, { z: -.8, y: .8, w: .3, h: .24 }], 'glass', 6), ringOf(1.05, .22, 3.4, 'second', 12)];
    for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * TAU3; b.push(rot(panel([[.5, 0, -1.8], [1.6, 0, -.2], [5.2, 0, 4.4], [5.6, 0, 8.2], [2.6, 0, 4.6], [.7, 0, 4.8]], .1, 'main'), 0, 0, a), rot(panel([[2.0, 0, .9], [2.7, 0, 1.6], [4.9, 0, 5.4], [3.3, 0, 4.6]], .15, 'accent'), 0, 0, a), rot(tube(1.6, 0, -4.8, .4, .07, .13, 'metal', 5), 0, 0, a)); }
    return { body: b, eng: [[0, 0, 5.5, .62]], guns: [[0, 1.6, -5], [1.4, -.8, -5], [-1.4, -.8, -5]], tips: [[0, 5.6, 8.2], [4.85, -2.8, 8.2]], fire: '#6ab0ff', eye: [0, .8, -2.6] };
  },
  // A fighter built inside its own wing: a hoop of armour with the pilot slung in the middle.
  halo() {
    const b = [loft([{ z: -4.6, w: .3, h: .24 }, { z: -3, w: .95, h: .8 }, { z: .6, w: 1.15, h: 1 }, { z: 3.4, w: .6, h: .55 }], 'main', 8), loft([{ z: -4.1, y: .2, w: .3, h: .22 }, { z: -2.6, y: .52, w: .62, h: .5 }, { z: -.6, y: .74, w: .5, h: .4 }], 'glass', 8)], N = 14, R = 4.6;
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, c = (r, z, d) => [Math.cos(a + d) * r, Math.sin(a + d) * r, z], w = Math.PI / N, gap = i === 3 || i === 4 ? 0 : 1; if (!gap) continue; b.push(panel([c(R, -1.9, -w), c(R, -1.9, w), c(R - .35, 2.5, w), c(R - .35, 2.5, -w)], .24, i % 2 ? 'main' : 'second')); }
    for (const a of [-.52, Math.PI + .52, -Math.PI / 2]) b.push(rot(panel([[.8, 0, -1], [4.3, 0, -.6], [4.3, 0, 1.2], [.8, 0, 1.8]], .16, 'accent'), 0, 0, a)); b.push(...both(tube(3.6, 2.9, -4.6, 1.2, .16, .26, 'metal', 6)), ...both(box(3.6, 2.9, 1.2, .7, .7, 2, 'second')));
    return { body: b, eng: [[1.9, -4.0, 2.7, .42], [-1.9, -4.0, 2.7, .42], [0, 0, 3.4, .42]], guns: [[3.6, 2.9, -4.8], [-3.6, 2.9, -4.8]], tips: [[4.3, 0, 2.5], [-4.3, 0, 2.5]], fire: '#6ab0ff', eye: [0, .8, -2] };
  },
  // A heavy bomber, flat and wide as a ray, with a whip of a tail and its torpedoes under the wings.
  manta() {
    const b = [loft([{ z: -7.4, y: 0, w: 1.0, h: .2 }, { z: -4.6, y: .12, w: 2.2, h: .9 }, { z: 0, y: .2, w: 2.4, h: 1.35 }, { z: 5, y: .1, w: 1.3, h: .8 }, { z: 14, y: .1, w: .1, h: .1 }], 'main', 8), loft([{ z: -5.4, y: .7, w: .9, h: .2 }, { z: -3.8, y: 1.0, w: 1.3, h: .42 }, { z: -2, y: 1.3, w: .9, h: .32 }], 'glass', 8), box(0, 1.4, 1.2, 1.4, .5, 3.6, 'second')];
    b.push(...both(panel([[1.6, 0, -5.4], [5.4, .5, -3.4], [10.6, -.7, 2.2], [9.8, -.7, 4.4], [5.4, .3, 3.2], [1.8, 0, 5]], .34, 'main')), ...both(panel([[6.6, .3, -1.7], [8.2, -.05, 0], [8.0, -.05, 3.3], [6.4, .25, 3.0]], .42, 'accent')), ...both(panel([[1.5, 0, -5.6], [2.4, 0, -8.6], [3.0, 0, -8.2], [2.9, .1, -4.8]], .28, 'second')));
    for (const x of [3.6, 5.6]) b.push(...both(loft([{ z: -2.6, y: -1.0, w: .1, h: .1 }, { z: -1.6, y: -1.0, w: .42, h: .42 }, { z: 2.4, y: -1.0, w: .42, h: .42 }, { z: 2.8, y: -1.0, w: .24, h: .24 }], 'metal', 8, x)));
    return { body: b, eng: [[2.0, .1, 4.8, .7], [-2.0, .1, 4.8, .7]], guns: [[2.7, 0, -8.6], [-2.7, 0, -8.6]], tips: [[10.4, -.7, 3.4], [-10.4, -.7, 3.4]], fire: '#6ab0ff', eye: [0, 1.3, -3.4] };
  },
});
Object.assign(D, fighters({ rot, bubble, engineAt }));
// One of theirs, flown by us: painted, and with a second pair of guns bolted on.
D.turncoat = () => { const d = D.shrike(); d.body.push(...both(tube(4.7, 0, -4.4, 1.6, .2, .3, 'metal', 6)), ...both(box(4.75, 0, 1.4, .8, 1.1, 2.4, 'accent')), box(0, 1.15, 1, .6, .5, 1.8, 'accent')); return { ...d, guns: [[4.7, 0, -4.6], [-4.7, 0, -4.6], [3.6, 2.9, -4.8], [-3.6, 2.9, -4.8]], fire: '#ffb04a' }; };

const cache = {}, enemyMat = {};
const LOOK = { shrike: {}, talon: { metalness: .4 }, mauler: {}, warden: {}, brute: {}, locust: {}, courier: {}, barge: {} };
function parts(kind) { return (cache[kind] ||= (() => { const d = D[kind](), m = (l) => merge(l.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'mark'].includes(k)) g.deleteAttribute(k); return g; })); const x = dress(d, kind, place); return { ...d, ...x, gyro: d.gyro && { ...d.gyro, g: m(d.gyro.g) } }; })()); }
export const has = (kind) => !!D[kind];
export const design = (kind) => parts(kind);
// Puts a moving part in its place: k = 0 open for a fight, 1 folded for speed. ax = the axis it turns about, at = its hinge, to = how far it slides out when open.
const O3 = [0, 0, 0];
export function place(o, w, k = 0) { const a = w.at || O3, t = w.to || O3, s = 1 - k; o.rotation[w.ax || 'z'] = w.open + (w.shut - w.open) * k; o.position.set(a[0] + t[0] * s, a[1] + t[1] * s, a[2] + t[2] * s); return o; }
// A ship ready to fly. userData: { mat, flames, wings, gyro, guns, tips, eye }
export function makeShip(kind, paint) {
  const d = parts(kind), g = new THREE.Group(), mat = paint ? paintMat(paint) : (enemyMat[kind] ||= paintMat({ main: '#9da3ad', second: '#6c727c', accent: '#c23a2a' })), flames = []; const add = (geo, to = g) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = !!paint; to.add(m); return m; };
  add(d.body); const wings = (d.wings || []).map((w) => { const p = new THREE.Group(); p.userData = w; place(p, w); add(w.g, p); g.add(p); return p; }); let gyro = null; if (d.gyro) { gyro = new THREE.Group(); gyro.position.set(...d.gyro.at); add(d.gyro.g, gyro); g.add(gyro); }
  d.eng.forEach(([x, y, z, r], i) => { const f = plume(d.fire, r, x, y, z); (d.onWing ? wings[[0, 1, 2, 3][i]] : g).add(f); flames.push(f); });
  g.userData = { kind, mat, flames, wings, gyro, guns: d.guns, tips: d.tips, eye: d.eye, turret: d.turret, lift: d.lift || 0, fire: new THREE.Color(d.fire), fold: 0, pcs: d.bits, lost: 0, kick: [0, 0], flap: [0, 0], q0: new THREE.Quaternion().set(0, 0, 0, 0) }; return g;
}
// ---- losing pieces. 1 and 2: outer left and right, 3 and 4: inner left and right, 5: whatever stands above or below. An inner piece takes the outer one with it.
const turnQ = new THREE.Quaternion();
export function lose(ship, k) { const u = ship.userData; if (!u.pcs?.[k] || u.lost >> k & 1) return []; const out = []; for (const j of k === 3 || k === 4 ? [k - 2, k] : [k]) { const b = u.pcs[j]; if (!b || u.lost >> j & 1) continue; u.lost |= 1 << j; for (const i of b.eng) if (u.flames[i]) u.flames[i].visible = false; out.push(j); } const W = u.mat.userData.u; W.lost.value = u.lost; W.wnd.value.set(...u.pcs[k].root, 1); return out; }
export function mend(ship) { const u = ship.userData; if (!u.pcs || !u.lost && !u.mat.userData.u.wnd.value.w) return; u.lost = 0; for (const f of u.flames) f.visible = true; const W = u.mat.userData.u; W.lost.value = 0; W.wnd.value.w = 0; }
// Call every frame: throttle 0..1.4, how far the wings are folded, roll for the gyro cockpit.
export function animate(ship, thr, fold, dt, t, roll = 0) {
  const u = ship.userData; for (let i = 0; i < u.flames.length; i++) { const f = u.flames[i], r = f.userData.r, k = Math.max(.12, thr); f.userData.c.scale.set(r * .8, r * .8, r * (1.5 + 6.5 * k * k) * (.92 + .16 * Math.sin(t * 61 + i * 2.1))); f.children[1].scale.setScalar(r * (.5 + .28 * Math.min(1.2, k))); }
  if (u.wings.length) { u.fold += (fold - u.fold) * (1 - Math.exp(-5 * dt)); for (const w of u.wings) place(w, w.userData, u.fold); }
  // flaps answer the turn, nozzles open with the throttle, barrels jump back with each shot, lamps blink
  const L = u.mat?.userData.u?.lv?.value; if (L && dt > 0) { const q = ship.quaternion, p = u.q0; let px = 0, rz = 0; if (p.w || p.x || p.y || p.z) { turnQ.copy(p).invert().multiply(q); const s = (turnQ.w < 0 ? -2 : 2) / dt; px = turnQ.x * s; rz = turnQ.z * s; } p.copy(q); const k = 1 - Math.exp(-9 * dt), up = -px * .55, ro = rz * .4, c1 = (v) => Math.max(-1, Math.min(1, v)); u.flap[0] += (c1(up - ro) - u.flap[0]) * k; u.flap[1] += (c1(up + ro) - u.flap[1]) * k; L[1] = Math.max(0, 1 - thr / 1.15); L[2] = u.flap[0]; L[3] = u.flap[1]; for (let i = 0; i < 2; i++) { L[4 + i] = u.kick[i]; u.kick[i] *= Math.exp(-15 * dt); } u.mat.userData.u.lamp.value = .4 + 5 * Math.max(0, Math.sin(t * 3.1)) ** 14; }
  if (u.gyro) { const d = Math.atan2(Math.sin(-roll - u.gyro.rotation.z), Math.cos(-roll - u.gyro.rotation.z)); u.gyro.rotation.z += d * (1 - Math.exp(-7 * dt)); }
}

// ---- missiles, by colour of their fire
const mis = {};
export function makeMissile(hex = '#ff9a4a', big = 1) {
  mis.g ||= merge([loft([{ z: -2.2, w: .05, h: .05 }, { z: -1.6, w: .24, h: .24 }, { z: 1.4, w: .26, h: .26 }, { z: 1.7, w: .2, h: .2 }], '#dfe2e8', 8), box(0, 0, 1, 1.5, .07, .7, '#8b8f98'), box(0, 0, 1, .07, 1.5, .7, '#8b8f98'), tube(0, 0, -1.2, -.8, .27, .27, '#c23a2a', 8)]); mis.m ||= paintMat({});
  const g = new THREE.Group(), s = glow(hex, 7, 0, 0, 2.2, 3.2), p = plume(hex, .34, 0, 0, 1.8); p.userData.c.scale.z = 3.4; g.add(new THREE.Mesh(mis.g, mis.m), s, p); g.scale.setScalar(big); return g;
}

// ---- parts won in battle, visible on the ship: `own` = { engine: id, wings: id, ... }, colours = flame colour by engine part
const bitG = {}, bitMat = () => (bitG.m ||= paintMat({ main: '#c9ced8', second: '#5b616b', accent: '#ffb648' }));
export function outfit(ship, own, colours = {}) {
  const u = ship.userData, key = JSON.stringify(own); if (u.worn === key) return; u.worn = key; if (u.bits) { u.bits.removeFromParent(); u.bits.traverse((o) => o.geometry?.dispose()); } const g = (u.bits = new THREE.Group()), l = []; ship.add(g); const [tx, ty, tz] = u.tips[0] || [5, 0, 2], [ex, ey, ez] = u.eye, X = Math.max(1.2, Math.min(3, Math.abs(tx) * .4));
  const S = own.shield, H = own.hull, W = own.wings, C = own.core, E = own.eye;
  if (W) { const n = W === 'barrels' ? [box(tx, ty, tz - 4, .3, .3, 7, '#3a3e47'), box(tx, ty, tz - 7.4, .5, .5, .8, 'accent')] : W === 'racks' ? [box(tx * .62, ty * .6 - 1, tz - 1, .7, .7, 4.4, '#8b8f98'), box(tx * .62, ty * .6 - 1, tz - 3.6, .5, .5, 1, 'accent')] : [box(tx, ty + 1.2, tz + .4, .16, 2.4, 1.9, W === 'fang' ? 'accent' : 'main'), box(tx, ty - 1, tz + .6, .16, 1.5, 1.4, 'second')]; l.push(...n.flatMap(both)); }
  if (H) l.push(...[box(ex + 1.5, ey - 1.1, ez + 2.4, .3, 1.3, 3.4, H === 'shell' ? '#4a5a4e' : '#7d838f'), box(ex + 1.42, ey - .5, ez - .6, .28, .8, 2.2, 'second')].flatMap(both));
  if (E) l.push(tube(ex, ey - .1, ez + 1.6, ez + 1.9, .16, .16, '#5b616b', 6), box(ex, ey + .75, ez + 2.3, .16, 1.1, .3, '#5b616b'), box(ex, ey + 1.35, ez + 2.2, 1.7, .22, .6, 'main'), box(ex, ey + 1.35, ez + 1.86, 1.2, .12, .12, 'accent'));
  if (S) l.push(ball(ex, ey - .15, ez + 4.4, .72, S === 'aegis' ? 'accent' : 'main', 1), box(ex, ey - .7, ez + 4.4, 1.8, .4, 1.8, 'second'));
  if (l.length) { const m = new THREE.Mesh(merge(l.map((x) => { for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'color', 'mark'].includes(k)) x.deleteAttribute(k); return x; })), u.mat); m.castShadow = true; g.add(m); }
  if (C) for (const s of [-1, 1]) g.add(glow(C === 'shard' ? '#fff2c0' : C === 'jacket' ? '#6ad8ff' : C === 'hot' ? '#ff5a2a' : '#ffb648', 2.6, ex + s * X * .7, ey - .7, ez + 5.4, 2));
  const hex = colours[own.engine] || null; u.fire0 ||= u.fire.clone(); u.fire.copy(hex ? new THREE.Color(hex) : u.fire0); for (const f of u.flames) { f.children[0].material = f.userData.m0 ||= f.children[0].material; f.children[1].material = f.userData.m1 ||= f.children[1].material; if (hex) { const p = plume(hex, 1, 0, 0, 0); f.children[0].material = p.children[0].material; f.children[1].material = p.children[1].material; } }
}
