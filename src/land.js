// Ground to fly low over. A land is a height field that follows a winding course, so the same few formulas draw it and tell the ship how close it is.
import * as THREE from 'three';
import { lit, shine } from './light.js';
import { rng } from './geo.js';

const C = (h) => new THREE.Color(h), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const GLSL = 'float hh(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.71))) * 43758.5); } float nz(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n';

// ---- the Flume: a gorge of dark glassy rock with a river of star fire at the bottom, and two round pools where the mill wheels stand.
export const FIRE_Y = -120, POOLS = [{ z: 700, r: 520 }, { z: -5300, r: 1080 }], TOP = 6300, END = -9200, HEAD = 2400;
const bump = (t) => (Math.abs(t) >= 1 ? 0 : Math.cos(t * Math.PI / 2) ** 1.2);
export const course = (z) => { const calm = Math.min(1, ...POOLS.map((p) => ss(p.r * .5, p.r * 2.2, Math.abs(z - p.z)))) * ss(TOP + 400, TOP - 900, z); return (230 * Math.sin(z / 640 + .6) + 95 * Math.sin(z / 300 + 1.9)) * calm; };
export const width = (z) => { let w = 122 + 26 * Math.sin(z / 210) + 20 * Math.sin(z / 87 + 2); for (const p of POOLS) w = Math.max(w, mix(w, p.r, bump((z - p.z) / p.r))); return w + ss(TOP - 200, TOP + 500, z) * 260; };
const slant = (z) => { const d = (course(z + 6) - course(z - 6)) / 12; return 1 / Math.sqrt(1 + d * d); };
export class Flume {
  constructor(scene, q = 1, z0 = 0) {
    this.g = new THREE.Group(); this.g.position.z = this.z0 = z0; scene.add(this.g); this.t = { value: 0 }; this.q = q; this.hot = { value: 1 }; this.stop = { value: 0 }; this.lampC = C('#ffc070'); this.rows(); this.river();
  }
  // height of the rock at (x, z)
  h(x, z) {
    const s = (x - course(z)) * slant(z), d = Math.abs(s) - width(z), n = noise(x * .011 + 9, z * .011), m = noise(x * .037, z * .037 + 5); if (d < -30) return FIRE_Y - 40; const e = d + (n - .5) * 34 + (m - .5) * 12, t = Math.max(0, Math.min(1, (e + 14) / 74)), step = .5 * t + .5 * (Math.floor(t * 4) + ss(.18, .82, t * 4 % 1)) / 4;
    return FIRE_Y - 34 + step * (262 + n * 50) + ss(40, 420, d) * (noise(x * .0042, z * .0042 + 3) * 150 - 40 + m * 22) - Math.max(0, d - 700) ** 2 * .00009;
  }
  // distance to the rock or the fire, and the way off it
  gap(x, y, z, n) {
    z -= this.z0;     if (y > 420) { n?.set(0, 1, 0); return y - 300; } const h = this.h(x, z), f = y - FIRE_Y - 6; const e = 5, hx = (this.h(x + e, z) - this.h(x - e, z)) / (2 * e), hz = (this.h(x, z + e) - this.h(x, z - e)) / (2 * e), k = 1 / Math.sqrt(1 + hx * hx + hz * hz), r = (y - h) * k; this.fire = f < r; if (f < r) { n?.set(0, 1, 0); return f; } n?.set(-hx * k, k, -hz * k); return r;
  }
  rows() {
    const q = this.q, dz = [40, 28, 22][q], S = []; for (const s of [-46, -30, -18, -8, 0, 8, 17, 26, 35, 44, 54, 66, 84, 120, 190, 300, 460, 700, 1100, 1900, 3000]) S.push(s); const cols = S.length * 2, n = Math.ceil((TOP + HEAD - END) / dz), per = 24, col = [C('#241f3d'), C('#3b3260'), C('#5d5480'), C('#2c5a66'), C('#86a6a0')], k = new THREE.Color();
    const M = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, envMapIntensity: .8 }), (h) => { Object.assign(h.uniforms, { T: this.t, hot: this.hot }); h.vertexShader = 'varying vec3 vO;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position;'); h.fragmentShader = `varying vec3 vO; uniform float T, hot; ${GLSL}` + h.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float up = vO.y - (${FIRE_Y.toFixed(1)}), b0 = nz(vec3(vO.xz * .018, vO.y * .11)), b1 = nz(vO * .09), b2 = nz(vO * .31); diffuseColor.rgb *= .62 + .55 * b0 + .3 * b1; float far = smoothstep(1500., 300., length(vViewPosition)), lay = nz(vec3(vO.x * .006, vO.y * .055 + nz(vO * .02) * 1.6, vO.z * .006)); diffuseColor.rgb *= .8 + .45 * smoothstep(.3, .7, lay); float vein = smoothstep(.055, .0, abs(nz(vO * vec3(.008, .02, .008) + 4.) - .5)) * smoothstep(.52, .72, nz(vO * .011 + 9.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.14, .52, .5), vein * .6);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 g = vec3(dFdx(b1 * 6. + b2 * 2. * far), dFdy(b1 * 6. + b2 * 2. * far), 0.), px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec3 r1 = cross(py, normal), r2 = cross(normal, px); float de = dot(px, r1); vec3 nn = abs(de) * normal - sign(de) * (g.x * r1 + g.y * r2) * .42 * (.3 + .7 * far); if (dot(nn, nn) > 1e-12) normal = normalize(nn); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float near = exp(-max(up, 0.) / 46.), crack = smoothstep(.09, 0., abs(nz(vO * .045) - .5)) * exp(-max(up, 0.) / 20.); totalEmissiveRadiance += (diffuseColor.rgb * vec3(2., .85, .4) * near * (.75 + .25 * sin(T * 1.3 + vO.z * .02)) + vec3(1.7, .6, .16) * crack + vec3(.12, .75, .7) * vein * .16) * hot; }`); }, 'flume');
    this.rock = M; for (let a = 0; a < n; a += per) {
      const m = Math.min(per, n - a), P = new Float32Array((m + 1) * cols * 3), K = new Float32Array((m + 1) * cols * 3), I = []; for (let i = 0; i <= m; i++) { const z = TOP + HEAD - (a + i) * dz, c = course(z), w = width(z), sl = slant(z); for (let j = 0; j < cols; j++) { const side = j < S.length ? -1 : 1, s = side < 0 ? S[S.length - 1 - j] : S[j - S.length], x = c + side * (w + s) / sl, y = this.h(x, z), o = (i * cols + j) * 3; P.set([x, y, z], o); const u = (y - FIRE_Y) / 300, r = noise(x * .02, z * .02); k.copy(col[0]).lerp(col[1], ss(.05, .5, u + r * .2)).lerp(col[2], ss(.55, 1, u + r * .3)).lerp(col[4], ss(.72, .95, r) * .35 * ss(.5, .9, u)); K.set([k.r, k.g, k.b], o); if (i < m && j < cols - 1) { const p = i * cols + j; I.push(p, p + 1, p + cols, p + 1, p + cols + 1, p + cols); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, M); o.receiveShadow = true; o.castShadow = q > 1; this.g.add(o);
    }
  }
  river() {
    const dz = 40, n = Math.ceil((TOP + HEAD - END) / dz), P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const z = TOP + HEAD - i * dz, c = course(z), w = (width(z) + 26) / slant(z); for (let j = 0; j < 7; j++) { const s = j / 3 - 1; P.push(c + s * w, FIRE_Y, z); U.push(s, w); if (i < n && j < 6) { const p = i * 7 + j; I.push(p, p + 1, p + 7, p + 1, p + 8, p + 7); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('q', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { T: this.t, hot: this.hot }, vertexShader: 'attribute vec2 q; varying vec2 u; varying vec3 w; void main(){ u = q; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 u; varying vec3 w; uniform float T, hot; ${GLSL}
      void main(){ vec2 p = vec2(w.x, w.z - T * 150.) * .014; float a = nz(vec3(p * vec2(1.6, .55), T * .22)), b = nz(vec3(p * vec2(3.4, 1.3) + a * 2.2, T * .4)), c = nz(vec3(p * vec2(8., 3.) + b * 1.6, 2.)); float f = a * .5 + b * .34 + c * .2, e = smoothstep(1., .8, abs(u.x)); f += (1. - e) * -.28; vec3 k = mix(vec3(.16, .012, .1), vec3(.72, .1, .1), smoothstep(.24, .48, f)); k = mix(k, vec3(1.35, .46, .1), smoothstep(.46, .66, f)); k = mix(k, vec3(2.1, 1.3, .5), smoothstep(.68, .86, f)); float crust = smoothstep(.36, .26, f); gl_FragColor = vec4(mix(k, vec3(.05, .02, .07), crust * .8) * hot, 1.); }` })); this.g.add(m); this.fireMesh = m;
  }
  update(dt, p) {
    this.t.value += dt * (1 - this.stop.value * .8); if (!p) return; const z0 = p.pos.z - this.z0, k = Math.max(0, 1 - (p.pos.y - FIRE_Y) / 900) * this.hot.value; if (k > 0) for (const d of [30, -170, -420]) { const z = z0 + d; shine(course(z) + Math.max(-60, Math.min(60, p.pos.x - course(z))) * (d === 30 ? 1 : 0), FIRE_Y + 10, z + this.z0, 300, this.lampC, .42 * k); }
  }
  dispose() { this.g.removeFromParent(); this.g.traverse((o) => o.geometry?.dispose()); this.rock.dispose(); this.fireMesh.material.dispose(); }
}
export const LANDS = { flume: Flume };
