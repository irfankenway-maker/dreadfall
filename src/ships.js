// Every small ship, built from vertices. Forward is -Z. Wings that move, cockpits that stay level and engines that breathe are separate pieces.
import * as THREE from 'three';
import { merge, loft, blade, panel, both, mirror, box, tube, ball, ringOf, colorize } from './geo.js';
import { lit, glow } from './light.js';

// ---- paint: three colours, a pattern and a finish, worked out in the shader so changing them costs nothing
export const PATTERNS = ['Plain', 'Stripe', 'Chevron', 'Splinter', 'Checker', 'Tiger', 'Fade', 'Half and half'];
export const FINISHES = { satin: [.52, .25], matt: [.85, .05], gloss: [.22, .3], metal: [.3, .95] };
const PV = ['attribute float mark; varying float vK; varying vec3 vO;\n', '#include <begin_vertex>\n vK = mark; vO = position;'];
const PF = `
  float kk = floor(vK + .5); vec3 cell = floor(vO * vec3(.62, .62, .34) + .37), fc = fract(vO * vec3(.62, .62, .34) + .37); float hs = fract(sin(dot(cell, vec3(12.98, 78.23, 37.71))) * 43758.5);
  if (kk > .5 && kk < 3.5) { vec3 P = vO; float t = 0.;
    if (pat == 1) t = step(abs(P.x), .52) ; else if (pat == 2) t = step(.5, fract((P.z + abs(P.x) * .9) * .16)); else if (pat == 3) t = step(.5, fract(sin(dot(floor((P.xz + P.zx * vec2(.6, -.6)) * .34), vec2(12.9, 78.2))) * 437.5)); else if (pat == 4) t = mod(floor(P.x * .62 + 99.) + floor(P.z * .62 + 99.), 2.);
    else if (pat == 5) t = step(.55, sin(P.z * 1.5 + sin(P.x * 1.7) * 1.4 + P.y * 1.3) * .5 + .5); else if (pat == 6) t = smoothstep(-7., 6., P.z + sin(P.x * 3.) * .4); else if (pat == 7) t = step(0., P.x);
    diffuseColor.rgb *= kk < 1.5 ? mix(uA, uB, pat == 0 ? 0. : t) : kk < 2.5 ? uB : uC; }
  float ln = 1.;
  if (kk > 3.5 && kk < 4.5) { float r = abs(fract((vO.z + vO.y * .22) * 2.1) - .5); diffuseColor.rgb = mix(vec3(.022, .026, .04), vec3(.14, .16, .2), smoothstep(.34, .5, r)); }
  else if (kk < 4.5 || kk > 5.5) { ln = min(min(smoothstep(0., .05, fc.z), smoothstep(0., .07, fc.x)), 1.); diffuseColor.rgb *= (.86 + .22 * hs) * (.62 + .38 * ln) * (1. - .22 * smoothstep(.35, .9, fract(hs * 7.7)) * smoothstep(0., 1., fc.z)); }`;
export function paintMat(o = {}) {
  const f = FINISHES[o.finish] || FINISHES.satin, u = { uA: { value: new THREE.Color(o.main || '#d9d6cf') }, uB: { value: new THREE.Color(o.second || '#8c9097') }, uC: { value: new THREE.Color(o.accent || '#b8362a') }, pat: { value: Math.max(0, PATTERNS.indexOf(o.pattern || 'Plain')) }, fin: { value: new THREE.Vector2(...f) }, hot: { value: 0 }, hotC: { value: new THREE.Color(1, .3, .08) } };
  const m = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3, envMapIntensity: 1.25 }), (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = PV[0] + s.vertexShader.replace('#include <begin_vertex>', PV[1]);
    s.fragmentShader = 'varying float vK; varying vec3 vO; uniform vec3 uA, uB, uC, hotC; uniform int pat; uniform vec2 fin; uniform float hot;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + PF)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kk > 4.5 && kk < 5.5 ? .06 : kk > 3.5 && kk < 4.5 ? .34 : kk > 5.5 ? .38 : kk > .5 ? fin.x : roughness; roughnessFactor = min(1., roughnessFactor + (1. - ln) * .3);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = kk > 4.5 && kk < 5.5 ? .5 : kk > 5.5 ? .85 : kk > .5 && kk < 3.5 ? fin.y : metalness;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hotC * hot;');
  }, 'ship'); m.userData.u = u; return m;
}
export const repaint = (mat, o) => { const u = mat.userData.u; u.uA.value.set(o.main); u.uB.value.set(o.second); u.uC.value.set(o.accent); u.pat.value = Math.max(0, PATTERNS.indexOf(o.pattern)); u.fin.value.set(...(FINISHES[o.finish] || FINISHES.satin)); };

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
  // Four wings that open into a cross for the fight and fold flat for speed. The one everybody wants to fly.
  lodestar() {
    const b = [loft([{ z: -11.4, y: -.1, w: .3, h: .2 }, { z: -11, y: -.08, w: .52, h: .36 }, { z: -8, y: 0, w: .74, h: .52 }, { z: -3.4, y: .08, w: 1.02, h: .78 }, { z: -.6, y: .1, w: 1.22, h: 1.02 }, { z: 4.6, y: .08, w: 1.36, h: 1.16 }, { z: 6.4, y: .05, w: 1.2, h: 1.02 }], 'main', 8), bubble(-3.6, 1.1, .72, .62, .92), box(0, 1.18, 3.7, 1.1, .5, 3.6, 'second'), ball(0, 1.5, 2.1, .52, 'accent', 1), box(0, 1.52, 1.72, .18, .16, .3, '#cfe8ff'), box(0, 0, 6.6, 1.9, 1.5, .5, '#2b2d34'), box(0, -.98, 0, .7, .3, 6, 'second')];
    b.push(...both(loft([{ z: -10.9, y: .12, w: .1, h: .16, x: .42 }, { z: -4.2, y: .3, w: .12, h: .22, x: .92 }], 'accent', 4)), ...both(box(1.18, .25, 2.4, .3, .8, 4.6, 'second')));
    const wing = () => [panel([[1.0, 0, .2], [8.3, 0, 1.9], [8.3, 0, 5.1], [1.0, 0, 5.6]], .13, 'main'), panel([[3.6, .02, .84], [5.0, .02, 1.16], [5.0, .02, 5.34], [3.6, .02, 5.43]], .16, 'accent'), box(6.6, .16, 3.4, 1.8, .12, 1.4, 'second'), box(2.9, .18, 4.3, .5, .2, 1.8, '#55585f')];
    const up = [...wing()]; engineAt(up, 2.05, .78, 3.4, .84, 7.4, 'second');
    up.push(tube(8.45, 0, -1.2, 5.6, .3, .34, 'second', 8), tube(8.45, 0, -7.6, -1.2, .1, .14, 'metal', 6), tube(8.45, 0, -8.1, -7.5, .19, .16, '#3b3e46', 6), tube(8.45, 0, -2.6, -2.1, .3, .3, 'accent', 8), tube(8.45, 0, 5.5, 6.4, .16, .1, '#3b3e46', 6));
    const flip = (l) => l.map((g) => { const m = g.clone(), p = m.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, -p.getY(i)); for (const a of Object.values(m.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const u = a.getComponent(i + 1, k); a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, u); } m.computeVertexNormals(); return m; });
    const w = [[up, 1], [flip(up), -1], [up.map(mirror), -1], [flip(up).map(mirror), 1]];
    return { body: b, wings: w.map(([g, s]) => ({ g, open: s * .25, shut: s * .03 })), eng: [[2.05, .78, 7.2, .62], [2.05, -.78, 7.2, .62], [-2.05, .78, 7.2, .62], [-2.05, -.78, 7.2, .62]], onWing: true, guns: [[8.2, 2.1, -8], [-8.2, -2.1, -8], [-8.2, 2.1, -8], [8.2, -2.1, -8]], tips: [[8.3, 2.1, 6], [-8.3, 2.1, 6]], fire: '#ff5a7a', eye: [0, 1.25, -.7] };
  },
  // A flat arrowhead that is mostly engine.
  quill() {
    const b = [loft([{ z: -6.8, y: -.05, w: .75, h: .12 }, { z: -6, y: 0, w: 1.35, h: .3 }, { z: -2, y: .06, w: 2.35, h: .66 }, { z: 1.6, y: .1, w: 3.2, h: .86 }, { z: 3.4, y: .1, w: 3.1, h: .8 }], 'main', 6, 0, 0), bubble(-1.7, 3.2, 1.0, .92, .72), box(0, .5, 3.4, 1.3, .7, 1.6, 'second')];
    b.push(...both(panel([[.5, .3, -6.4], [1.15, .24, -6.0], [2.5, .42, -.6], [1.5, .74, -.6]], .07, 'accent')), ...both(panel([[2.0, .1, -2.6], [4.1, 0, 1.0], [4.1, 0, 3.4], [2.0, .1, 3.6]], .24, 'main')), ...both(box(3.3, .28, 2.2, .7, .14, 1.9, 'accent')));
    const e = []; engineAt(e, 2.25, .1, 4, 1.12, 5.2, 'second'); b.push(...e.flatMap(both));
    b.push(...both(blade([2.5, .8, 2.5], [2.6, .8, 6.1], [3.5, 3.0, 5.2], [3.6, 3.0, 6.9], .1, 'main', [.9, -.35, 0], .6)), ...both(blade([2.5, -.7, 3], [2.6, -.7, 6.1], [3.4, -2.3, 5.4], [3.5, -2.3, 6.8], .1, 'main', [.9, .35, 0], .6)), ...both(blade([3.05, 2.0, 4.2], [3.12, 2.0, 6.5], [3.5, 3.0, 5.2], [3.6, 3.0, 6.9], .14, 'accent', [.9, -.35, 0], .7)));
    b.push(...both(tube(4.3, 0, -.6, 2.2, .3, .34, 'second', 8)), ...both(tube(4.3, 0, -3.6, -.6, .1, .12, 'metal', 6)), ...both(tube(4.3, 0, -3.9, -3.5, .17, .15, '#3b3e46', 6)));
    return { body: b, eng: [[2.25, .1, 6.7, .86], [-2.25, .1, 6.7, .86]], guns: [[4.3, 0, -4], [-4.3, 0, -4]], tips: [[3.6, 3, 6.9], [-3.6, 3, 6.9]], fire: '#ff8a4a', eye: [0, 1.25, .2] };
  },
  // The old bomber: cockpit out front, bare machinery down the spine, two long engine booms.
  anvil() {
    const b = [loft([{ z: -10.6, y: -.2, w: .75, h: .22 }, { z: -9.8, y: -.12, w: 1.35, h: .5 }, { z: -6.6, y: .05, w: 1.75, h: .95 }, { z: -3.4, y: .05, w: 1.5, h: .95 }], 'main', 6, 0, 0), panel([[-.8, .5, -9.4], [.8, .5, -9.4], [1.1, 1.0, -7], [-1.1, 1.0, -7]], .1, 'accent'), loft([{ z: -7.6, y: .75, w: .7, h: .2 }, { z: -6.4, y: .95, w: 1.0, h: .62 }, { z: -4.6, y: .95, w: .95, h: .6 }, { z: -3.8, y: .8, w: .8, h: .4 }], 'glass', 6, 0, 0), box(0, .1, 2, 1.7, 1.1, 11, '#5a5d66'), box(0, .8, 1.6, 1.0, .5, 8.6, '#7b7e86'), ball(0, 1.45, -2.4, .55, 'accent', 1), tube(-.22, 1.5, -5.0, -2.6, .09, .11, 'metal', 5), tube(.22, 1.5, -5.0, -2.6, .09, .11, 'metal', 5)];
    for (let i = 0; i < 11; i++) b.push(box((i % 3 - 1) * .5, .98 + (i % 2) * .12, -1 + i * .82, .5 + (i % 4) * .13, .4, .46, ['#8e9199', '#4b4e57', 'second', '#a2805a'][i % 4]), ...(i % 2 ? both(box(.95, .1, -2 + i * .85, .36, .6, .5, ['#6b6e77', '#3e4048'][i % 2])) : []));
    b.push(panel([[-5.6, 0, 3.2], [5.6, 0, 3.2], [5.6, 0, 6.4], [-5.6, 0, 6.4]], .3, 'second'), box(0, .34, 4.8, 6, .22, 1.4, '#6b6e77'));
    const pod = [ball(5.9, 0, -1.6, 1.12, 'main', 2), tube(5.9, 0, -1.6, 1.4, 1.2, 1.24, 'accent', 12), tube(5.9, 0, 1.4, 6.6, 1.24, 1.2, 'main', 12), tube(5.9, 0, 6.6, 7.4, 1.0, .9, '#3b3e46', 12), tube(5.9, 0, 7.4, 9.4, 1.14, 1.02, '#6b6e77', 12)];
    for (const a of [0, 1, 2, 3]) { const c = Math.cos(a * Math.PI / 2 + .78), s = Math.sin(a * Math.PI / 2 + .78); pod.push(bar([5.9 + c * 1.1, s * 1.1, 7], [5.9 + c * 1.25, s * 1.25, 14.2], .15, '#9a9da5'), bar([5.9 + c * 1.25, s * 1.25, 13.8], [5.9, 0, 13.8], .14, '#6b6e77')); }
    pod.push(at(ringOf(1.32, .13, 0, '#7b7e86', 14), 5.9, 0, 13.9), at(ringOf(1.24, .11, 0, '#3b3e46', 14), 5.9, 0, 10.4), box(5.9, 1.25, 3.2, .5, .3, 3.2, 'second'), box(7.05, 0, 3.2, .3, .5, 3.2, 'second')); b.push(...pod.flatMap(both));
    b.push(...both(tube(.55, -.3, -12.6, -9.6, .1, .13, 'metal', 6)));
    return { body: b, eng: [[5.9, 0, 9.5, .95], [-5.9, 0, 9.5, .95]], guns: [[.55, -.3, -12.8], [-.55, -.3, -12.8]], turret: [0, 1.6, -5], tips: [[5.9, 0, 14], [-5.9, 0, 14]], fire: '#ff7a5a', eye: [0, 1.5, -6.6] };
  },
  // One tall blade with folding arms. The cockpit is a gyroscope: it stays level while the ship rolls around it.
  halberd() {
    const b = [loft([{ z: -2.2, y: 0, w: .5, h: .6 }, { z: -1, y: 0, w: .95, h: 1.4 }, { z: 4.2, y: 0, w: 1.0, h: 1.5 }, { z: 5.4, y: 0, w: .8, h: 1.2 }], 'second', 8), panel([[0, 1, -1.6], [0, 4.4, -.6], [0, 4.4, 2.6], [0, 1, 4.6]], .42, 'main'), panel([[0, -1, -1.8], [0, -9.4, .2], [0, -9.4, 3.1], [0, -1, 4.8]], .36, 'main'), panel([[0, -5.0, -.92], [0, -6.6, -.5], [0, -6.6, 3.62], [0, -5.0, 3.98]], .42, 'accent'), loft([{ z: -2.6, y: -9.7, w: .3, h: .35 }, { z: -1.6, y: -9.7, w: .62, h: .7 }, { z: 3.4, y: -9.7, w: .6, h: .66 }], 'second', 8), tube(0, -9.7, -5.4, -2.4, .12, .16, 'metal', 6), box(.46, -3.2, 1.6, .2, 2.4, 2.4, '#5a5d66'), box(-.46, -3.2, 1.6, .2, 2.4, 2.4, '#5a5d66')];
    b.push(...both(panel([[.8, 0, .4], [6.4, .3, 1.4], [6.4, .3, 3.6], [.8, 0, 4.2]], .2, 'main')), ...both(tube(6.5, .3, -.4, 4.2, .3, .3, 'second', 8)), ...both(tube(6.5, .3, -4.2, -.4, .1, .14, 'metal', 6)), ...both(panel([[3.6, .16, .96], [4.8, .22, 1.16], [4.8, .22, 3.78], [3.6, .16, 3.9]], .24, 'accent')));
    const e = []; for (const [x, y] of [[.95, .95], [.95, -.95], [-.95, .95], [-.95, -.95]]) engineAt(e, x, y, 4.4, .62, 3, '#7b7e86'); b.push(...e, at(rot(ringOf(1.5, .22, 0, '#4b4e57', 16), 0, 0, 0), 0, 5.2, .6));
    const gy = [loft([{ z: -4, y: 0, w: .5, h: .3 }, { z: -3, y: .05, w: 1.0, h: .75 }, { z: 0, y: .08, w: 1.28, h: 1.15 }, { z: 2.6, y: .05, w: 1.0, h: .9 }], 'main', 8), bubble(-3.2, .8, .8, .55, .72), box(0, -.8, 0, .8, .4, 2.6, 'second')];
    return { body: b, gyro: { g: gy, at: [0, 5.2, .2] }, eng: [[.95, .95, 6.1, .5], [.95, -.95, 6.1, .5], [-.95, .95, 6.1, .5], [-.95, -.95, 6.1, .5]], guns: [[6.5, .3, -4.4], [-6.5, .3, -4.4], [0, -9.7, -5.6]], tips: [[6.5, .3, 4.4], [-6.5, .3, 4.4]], fire: '#ffb04a', eye: [0, 6.4, -1.6], lift: 1.6 };
  },
  // Long-range heavy fighter with a gunner looking backwards.
  heron() {
    const b = [loft([{ z: -9.8, y: -.2, w: .35, h: .2 }, { z: -8.6, y: -.14, w: .9, h: .42 }, { z: -4, y: .05, w: 1.35, h: .92 }, { z: 3, y: .12, w: 1.4, h: 1.05 }, { z: 9.4, y: .2, w: .62, h: .6 }], 'main', 8), bubble(-5.4, -.6, .9, .72, .8), bubble(.2, 3.2, .8, .62, .95), bubble(7.2, 9.9, .55, .55, .55), box(0, .85, 5.2, .8, .4, 3.6, 'second'), ball(0, 1.15, 4.1, .46, 'accent', 1), tube(-.2, .7, 9.6, 11.6, .1, .08, 'metal', 5), tube(.2, .7, 9.6, 11.6, .1, .08, 'metal', 5)];
    const e = []; engineAt(e, 2.7, -.1, .6, 1.3, 7.6, 'second'); e.push(box(2.7, 1.2, .4, .9, .3, 3.4, 'accent'), loft([{ z: -4, y: -.1, w: .5, h: .5 }, { z: -3.2, y: -.1, w: .95, h: .95 }], '#1b1c22', 10, 2.7)); b.push(...e.flatMap(both));
    b.push(...both(panel([[1.2, 0, -1], [11.2, .2, 1.2], [11.2, .2, 3.8], [1.2, 0, 4.4]], .2, 'main')), ...both(panel([[7.2, .1, .42], [8.8, .14, .78], [8.8, .14, 4.0], [7.2, .1, 4.1]], .24, 'accent')), ...both(tube(11.4, .2, -.6, 4.4, .36, .36, 'second', 8)), ...both(tube(11.4, .2, -5.6, -.6, .12, .16, 'metal', 6)), ...both(blade([.6, .6, 7], [.6, .6, 9.6], [2.6, 2.4, 9], [2.6, 2.4, 10.4], .1, 'main', [.6, -.7, 0], .6)));
    return { body: b, eng: [[2.7, -.1, 4.7, 1.0], [-2.7, -.1, 4.7, 1.0]], guns: [[11.4, .2, -5.8], [-11.4, .2, -5.8]], turret: [0, .8, 11], tips: [[11.4, .2, 4.4], [-11.4, .2, 4.4]], fire: '#ff6a5a', eye: [0, 1.3, -3.4] };
  },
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
  // A chrome needle built for racing, carried off to war.
  mirador() {
    const b = [loft([{ z: -9.4, y: 0, w: .12, h: .1 }, { z: -7.4, y: 0, w: .55, h: .32 }, { z: -3, y: .05, w: 1.15, h: .7 }, { z: 1, y: .1, w: 1.5, h: .9 }, { z: 5, y: .1, w: .75, h: .55 }, { z: 12.4, y: .1, w: .08, h: .08 }], 'main', 10), bubble(-2.6, 1.4, .72, .68, .72), ball(0, 1.02, 2.1, .44, 'accent', 1), loft([{ z: -9.5, y: 0, w: .13, h: .11 }, { z: -7.4, y: 0, w: .57, h: .34 }, { z: -4.8, y: .03, w: .92, h: .56 }], 'metal', 10)];
    b.push(...both(loft([{ z: -1.2, y: 0, w: .02, h: .03, x: 4.3 }, { z: 0, y: 0, w: .02, h: .03, x: 4.3 }], 'main', 4)), ...both(panel([[.9, 0, -2.2], [3.7, 0, -.6], [3.7, 0, 1.6], [.9, 0, 3.0]], .24, 'main')), ...both(panel([[2.0, .02, -1.5], [2.7, .02, -1.1], [2.7, .02, 2.1], [2.0, .02, 2.45]], .28, 'accent')));
    b.push(...both(loft([{ z: -4.4, y: 0, w: .2, h: .2 }, { z: -3.9, y: 0, w: .72, h: .72 }, { z: -2.6, y: 0, w: .9, h: .9 }, { z: 1.6, y: 0, w: .62, h: .62 }, { z: 9.6, y: 0, w: .06, h: .06 }], 'metal', 12, 4.4)), ...both(tube(4.4, 0, -2.7, -2.1, .93, .93, 'accent', 12)));
    return { body: b, eng: [[4.4, 0, 1.7, .6], [-4.4, 0, 1.7, .6]], guns: [[.8, 0, -7], [-.8, 0, -7]], tips: [[4.4, 0, 9.6], [-4.4, 0, 9.6]], fire: '#6ad8ff', eye: [0, 1.15, -.5] };
  },
  // Clan fighter: two bent fangs reaching forward past the cockpit.
  sickle() {
    const b = [loft([{ z: -4.6, y: -.1, w: .5, h: .3 }, { z: -3.4, y: 0, w: 1.0, h: .8 }, { z: 0, y: .1, w: 1.3, h: 1.1 }, { z: 4.6, y: .05, w: .85, h: .75 }], 'main', 6), bubble(-3.8, .4, .85, .72, .62), box(0, .9, 2.4, .7, .5, 3.2, 'second')];
    b.push(...both(panel([[1, .2, -.6], [4.4, 1.5, -1.6], [4.6, 1.5, 2.2], [1, .2, 3.6]], .2, 'main')), ...both(panel([[4.4, 1.5, -1.6], [5.9, -.6, -7.6], [6.0, -.7, -3.4], [4.6, 1.5, 2.2]], .16, 'second')), ...both(panel([[4.55, 1.55, -.6], [5.35, .4, -4.2], [5.5, .3, -2.4], [4.65, 1.5, 1.0]], .24, 'accent')), ...both(blade([.6, -.6, 0], [.6, -.6, 3.4], [2.6, -2.9, 1.8], [2.6, -2.9, 3.8], .12, 'second', [.75, .65, 0], .5)), ...both(tube(4.5, 1.5, -5.4, 1.6, .14, .22, 'metal', 6)));
    const e = []; engineAt(e, 1.0, .1, 4.2, .72, 3.6, 'second'); b.push(...e.flatMap(both));
    return { body: b, eng: [[1.0, .1, 6.1, .56], [-1.0, .1, 6.1, .56]], guns: [[4.5, 1.5, -5.6], [-4.5, 1.5, -5.6]], tips: [[6, -.7, -3.4], [-6, -.7, -3.4]], fire: '#58a8ff', eye: [0, 1.15, -1.8] };
  },
};
// ---- the Dominion's fighters all share the ball cockpit with its round spoked window
const eyeball = (r = 2.1, hex = '#8f959f', w = '#0c0e13') => { const l = [ball(0, 0, 0, r, hex, 2), at(ringOf(r * .56, .17, 0, '#5b616b', 8), 0, 0, -r * .86), colorize(new THREE.CylinderGeometry(r * .54, r * .54, .12, 8).rotateX(Math.PI / 2).translate(0, 0, -r * .9), 'glass')]; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + .39; l.push(bar([Math.cos(a) * r * .54, Math.sin(a) * r * .54, -r * .96], [-Math.cos(a) * r * .54, -Math.sin(a) * r * .54, -r * .96], .09, '#5b616b')); } l.push(at(ringOf(r * .18, .09, 0, '#5b616b', 8), 0, 0, -r * .97), box(0, r * .98, .2, .9, .16, 1.2, '#6c727c'), tube(0, 0, r * .8, r * 1.12, r * .5, r * .42, '#3a3e47', 8), ...both(tube(.62, -r * .74, -r * 1.02, -r * .5, .13, .16, '#3a3e47', 6))); return l; };
const pylon = (x0, x1, r0, r1, hex = '#7d838d') => rot(loft([{ z: x0, w: r0, h: r0 }, { z: x0 + (x1 - x0) * .55, w: r1, h: r1 }, { z: x1, w: r1 * 1.5, h: r1 * 1.5 }], hex, 6), 0, Math.PI / 2, 0);
const solar = (pts, hub, fr = '#7d838d') => [panel(pts, .1, 'solar'), ...rim(pts, .26, fr), ...(hub ? pts.map((p) => bar(p, hub, .17, fr)) : [])];
Object.assign(D, {
  // Two tall six-sided panels and a ball between them. That scream is this one.
  shrike() {
    const X = 4.9, hex = [[X, 4.9, -1.9], [X, 4.9, 1.9], [X, 0, 3.7], [X, -4.9, 1.9], [X, -4.9, -1.9], [X, 0, -3.7]], b = [...eyeball(), ...both(pylon(1.8, X, 1.15, .5))]; b.push(...solar(hex, [X, 0, 0]).flatMap(both), ...both(rot(colorize(new THREE.CylinderGeometry(.85, .85, .42, 6), '#6c727c'), 0, 0, Math.PI / 2).translate(X, 0, 0)));
    return { body: b, eng: [[.62, 0, 2.3, .3], [-.62, 0, 2.3, .3]], guns: [[.62, -1.55, -2.4], [-.62, -1.55, -2.4]], tips: [[X, 4.9, 1.9], [-X, 4.9, 1.9]], fire: '#ff4a3a', eye: [0, .3, -.6] };
  },
  // The same ball with four dagger points: panels bent inward and cut to spikes.
  talon() {
    const X = 4.7, half = (s) => [[X, 0, -.9], [X - 1.9, s * 4.1, -6.2], [X - 2.05, s * 4.4, 2.3], [X, 0, 3.4]], b = [...eyeball(), ...both(pylon(1.8, X, 1.05, .48))];
    for (const s of [1, -1]) { const h = half(s); b.push(...[panel(h, .1, 'solar'), ...rim(h, .24, '#7d838d'), bar(h[0], h[2], .15, '#7d838d'), bar([X - 1.0, s * 2.1, -3.6], [X - 1.02, s * 2.2, 2.85], .15, '#7d838d'), tube(X - 1.85, s * 4.0, -7.2, -4.4, .1, .17, '#4a4f59', 6)].flatMap(both)); }
    b.push(...both(rot(colorize(new THREE.CylinderGeometry(.8, .8, .5, 6), '#6c727c'), 0, 0, Math.PI / 2).translate(X, 0, 1)));
    return { body: b, eng: [[.62, 0, 2.3, .34], [-.62, 0, 2.3, .34]], guns: [[2.85, 4, -7.3], [-2.85, -4, -7.3], [-2.85, 4, -7.3], [2.85, -4, -7.3]], tips: [[2.6, 4.4, 2.3], [-2.6, 4.4, 2.3], [2.6, -4.4, 2.3], [-2.6, -4.4, 2.3]], fire: '#ff4a3a', eye: [0, .3, -.6] };
  },
  // Twin hulls slung between curved panels. Slow, and full of bombs.
  mauler() {
    const X = 6.3, b = eyeball(1.75).map((g) => at(g, -2, 0, -.6)); b.push(tube(-2, 0, 0, 4.4, 1.72, 1.5, '#8f959f', 10), loft([{ z: -4.4, w: .7, h: .7 }, { z: -3.4, w: 1.5, h: 1.5 }, { z: 3.4, w: 1.7, h: 1.7 }, { z: 4.6, w: 1.2, h: 1.2 }], '#878d97', 10, 2), box(2, -1.6, -.4, 1.4, .5, 5, '#3a3e47'), box(0, 0, 1, 3, .9, 2.4, '#6c727c'), tube(2, 0, -4.6, -4.3, .5, .56, '#ff5a3a', 8), ...both(pylon(3.2, X, .9, .5)));
    for (const s of [1, -1]) { const h = [[X, s * .1, -3.2], [X, s * 1.7, -3.2], [X, s * 1.7, 3.2], [X, s * .1, 3.2]], t = [[X, s * 1.7, -3.2], [X - 1.8, s * 4.5, -2.4], [X - 1.8, s * 4.5, 2.4], [X, s * 1.7, 3.2]]; b.push(...[...solar(h), ...solar(t), bar([X, s * 1.7, 0], [X - 1.8, s * 4.5, 0], .16, '#7d838d')].flatMap(both)); }
    return { body: b, eng: [[-2, 0, 4.6, .55], [2, 0, 4.8, .55]], guns: [[-1.5, -1.4, -2.6], [-2.5, -1.4, -2.6]], tips: [[X - 1.8, 4.5, 2.4], [-X + 1.8, 4.5, 2.4]], fire: '#ff5a3a', eye: [-2, .3, -1] };
  },
  // The elite: three bent panels around the ball, shields, and a pilot who has done this before.
  warden() {
    const b = eyeball(2.0, '#6f7580');
    for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3, part = [pylon(1.7, 4.4, .95, .5, '#5b616b')]; for (const s of [1, -1]) { const h = [[4.5, 0, -2.4], [3.1, s * 2.9, -5.6], [2.9, s * 3.3, 2.0], [4.5, 0, 3.5]]; part.push(panel(h, .1, 'solar'), ...rim(h, .25, '#5b616b'), bar(h[0], h[2], .14, '#5b616b')); } part.push(tube(4.5, 0, -6.4, -2, .12, .2, '#4a4f59', 6)); b.push(...part.map((g) => rot(g, 0, 0, a))); }
    const G = [0, 1, 2].map((i) => { const a = Math.PI / 2 + i * Math.PI * 2 / 3; return [Math.cos(a) * 4.5, Math.sin(a) * 4.5, -6.5]; });
    return { body: b, eng: [[.7, 0, 2.2, .4], [-.7, 0, 2.2, .4], [0, .8, 2.2, .3]], guns: G, tips: G.map(([x, y]) => [x, y, 3.4]), fire: '#a05aff', eye: [0, .3, -.6] };
  },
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
  // Three-winged shuttle: two wings down, one tall fin.
  courier() {
    const b = [loft([{ z: -13, y: -.8, w: .9, h: .6 }, { z: -9, y: -.3, w: 2.2, h: 1.5 }, { z: -5, y: 0, w: 1.7, h: 1.4 }, { z: -3, y: .2, w: 3.0, h: 2.4 }, { z: 8, y: .2, w: 3.2, h: 2.6 }, { z: 10, y: .2, w: 2.6, h: 2.2 }], '#a9aeb8', 6), loft([{ z: -12.4, y: .1, w: 1.0, h: .35 }, { z: -9.4, y: .7, w: 1.9, h: .8 }], 'glass', 6), panel([[0, 2, -3], [0, 17, 5], [0, 17, 9.6], [0, 2, 9]], .42, '#b9bec8'), ...both(panel([[2.8, 0, -3.4], [10.5, -9, 1.6], [10.5, -9, 6.8], [2.8, 0, 8]], .36, '#b9bec8')), ...both(panel([[2.9, .2, -2.8], [6, -3.6, -.6], [6, -3.6, 7.6], [2.9, .2, 8]], .5, '#8f959f')), box(0, .4, 9.6, 5, 1.6, 1.6, '#4a4f59')];
    return { body: b, eng: [[1.4, .4, 10.6, 1], [-1.4, .4, 10.6, 1]], guns: [[2.6, 0, -9]], tips: [[0, 17, 9.6], [10.5, -9, 6.8], [-10.5, -9, 6.8]], fire: '#8ab8ff', eye: [0, 1, -10] };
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
// One of theirs, flown by us: the panels cut down, the ball painted.
D.turncoat = () => {
  const X = 4.9, hex = [[X, 3.4, -2.6], [X, 4.6, 1.0], [X, 2.4, 3.6], [X, -2.4, 3.6], [X, -4.6, 1.0], [X, -3.4, -2.6]], b = [...eyeball(2.1, 'main'), ...both(pylon(1.8, X, 1.2, .55, 'second')), ...both(box(1.5, 1.5, .4, .5, .5, 2.6, 'accent')), box(0, 2.05, 1.1, .8, .5, 1.6, 'accent'), ball(0, 2.1, .1, .4, 'second', 1)];
  b.push(...solar(hex, [X, 0, 0], 'second').flatMap(both), ...both(rot(colorize(new THREE.CylinderGeometry(1.25, 1.25, .5, 6), 'main'), 0, 0, Math.PI / 2).translate(X, 0, 0)), ...both(panel([[X + .14, 3.4, -2.5], [X + .14, 4.5, .9], [X + .14, 3.0, .7], [X + .14, 2.4, -1.8]], .1, 'accent')));
  return { body: b, eng: [[.62, 0, 2.3, .34], [-.62, 0, 2.3, .34]], guns: [[.62, -1.55, -2.4], [-.62, -1.55, -2.4]], tips: [[X, 4.6, 1], [-X, 4.6, 1]], fire: '#ffb04a', eye: [0, .3, -.6] };
};

const cache = {}, enemyMat = {};
const LOOK = { shrike: {}, talon: { metalness: .4 }, mauler: {}, warden: {}, brute: {}, locust: {}, courier: {}, barge: {} };
function parts(kind) { return (cache[kind] ||= (() => { const d = D[kind](), m = (l) => merge(l.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'mark'].includes(k)) g.deleteAttribute(k); return g; })); return { ...d, body: m(d.body), wings: d.wings?.map((w) => ({ ...w, g: m(w.g) })), gyro: d.gyro && { ...d.gyro, g: m(d.gyro.g) } }; })()); }
export const has = (kind) => !!D[kind];
export const design = (kind) => parts(kind);
// A ship ready to fly. userData: { mat, flames, wings, gyro, guns, tips, eye }
export function makeShip(kind, paint) {
  const d = parts(kind), g = new THREE.Group(), mat = paint ? paintMat(paint) : (enemyMat[kind] ||= paintMat({ main: '#9da3ad', second: '#6c727c', accent: '#c23a2a' })), flames = []; const add = (geo, to = g) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = !!paint; to.add(m); return m; };
  add(d.body); const wings = (d.wings || []).map((w) => { const p = new THREE.Group(); p.userData = w; p.rotation.z = w.open; add(w.g, p); g.add(p); return p; }); let gyro = null; if (d.gyro) { gyro = new THREE.Group(); gyro.position.set(...d.gyro.at); add(d.gyro.g, gyro); g.add(gyro); }
  d.eng.forEach(([x, y, z, r], i) => { const f = plume(d.fire, r, x, y, z); (d.onWing ? wings[[0, 1, 2, 3][i]] : g).add(f); flames.push(f); });
  g.userData = { kind, mat, flames, wings, gyro, guns: d.guns, tips: d.tips, eye: d.eye, turret: d.turret, lift: d.lift || 0, fire: new THREE.Color(d.fire), fold: 0 }; return g;
}
// Call every frame: throttle 0..1.4, how far the wings are folded, roll for the gyro cockpit.
export function animate(ship, thr, fold, dt, t, roll = 0) {
  const u = ship.userData; for (let i = 0; i < u.flames.length; i++) { const f = u.flames[i], r = f.userData.r, k = Math.max(.12, thr); f.userData.c.scale.set(r * .8, r * .8, r * (1.5 + 6.5 * k * k) * (.92 + .16 * Math.sin(t * 61 + i * 2.1))); f.children[1].scale.setScalar(r * (.5 + .28 * Math.min(1.2, k))); }
  if (u.wings.length) { u.fold += (fold - u.fold) * (1 - Math.exp(-5 * dt)); for (const w of u.wings) w.rotation.z = w.userData.open + (w.userData.shut - w.userData.open) * u.fold; }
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
