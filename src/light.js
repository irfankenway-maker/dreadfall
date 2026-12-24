// Light: every laser bolt, blast and engine near the camera lights up the hulls around it.
// The closest of them are handed to every lit material each frame, and far away things melt into the nebula behind them.
import * as THREE from 'three';
export const LIGHTS = 14;
const P = new Float32Array(LIGHTS * 4), C = new Float32Array(LIGHTS * 4);
export const shared = { dlP: { value: P }, dlC: { value: C }, dlN: { value: 0 }, skyC: { value: null }, haze: { value: 0 }, rim: { value: .7 }, camR: { value: new THREE.Matrix3() } };

const v = new THREE.Vector3(), pool = [];
let n = 0;
export const wipe = () => { n = 0; };
// Offer a light for this frame. r = how far it reaches, k = how bright.
export function shine(x, y, z, r, col, k) { const o = pool[n] ||= { x: 0, y: 0, z: 0, r: 0, cr: 0, cg: 0, cb: 0, s: 0 }; n++; o.x = x; o.y = y; o.z = z; o.r = r; o.cr = col.r * k; o.cg = col.g * k; o.cb = col.b * k; }
export function settle(cam) {
  const c = cam.position, best = []; for (let i = 0; i < n; i++) { const o = pool[i], d = Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z); o.s = d - o.r * 1.6 - (o.cr + o.cg + o.cb) * 6; if (d > 1500 + o.r * 3) continue; if (best.length < LIGHTS) best.push(o); else { let w = 0; for (let k = 1; k < LIGHTS; k++) if (best[k].s > best[w].s) w = k; if (o.s < best[w].s) best[w] = o; } }
  best.forEach((o, i) => { v.set(o.x, o.y, o.z).applyMatrix4(cam.matrixWorldInverse); P[i * 4] = v.x; P[i * 4 + 1] = v.y; P[i * 4 + 2] = v.z; P[i * 4 + 3] = 1 / (o.r * o.r); C[i * 4] = o.cr; C[i * 4 + 1] = o.cg; C[i * 4 + 2] = o.cb; }); shared.dlN.value = best.length; shared.camR.value.setFromMatrix4(cam.matrixWorld);
}
const HEAD = `uniform vec4 dlP[${LIGHTS}]; uniform vec4 dlC[${LIGHTS}]; uniform int dlN; uniform samplerCube skyC; uniform float haze, rim; uniform mat3 camR;\n`;
const BODY = `
  { vec3 dV = normalize(vViewPosition); float dR = clamp(roughnessFactor, .12, 1.); vec3 dD = diffuseColor.rgb * (1. - metalnessFactor * .55), dS = vec3(0.);
    for (int i = 0; i < ${LIGHTS}; i++) { if (i >= dlN) break; vec3 d = dlP[i].xyz + vViewPosition; float q = dot(d, d), a = 1. - q * dlP[i].w; if (a <= 0.) continue; a *= a; d *= inversesqrt(q + .01);
      float s = pow(max(dot(normal, normalize(d + dV)), 0.), mix(70., 5., dR)) * (1.15 - dR); dS += dlC[i].rgb * a * (dD * (max(dot(normal, d), 0.) * .9 + .1) + s * .6); }
    outgoingLight += dS; float rm = pow(1. - max(dot(normal, dV), 0.), 3.); vec3 wn = camR * normal; vec3 av = textureLod(skyC, wn, 7.).rgb; av = mix(vec3(dot(av, vec3(.33))), av, .7); outgoingLight += (dD * .9 + .03) * (av * .9 + vec3(.03, .034, .046)) + (rm * rim) * textureLod(skyC, camR * reflect(-dV, normal), 5.).rgb + rm * vec3(.022, .026, .036); }
  if (haze > 0.) { float hD = length(vViewPosition) * haze, hK = 1. - exp(-hD * hD); outgoingLight = mix(outgoingLight, textureLod(skyC, camR * -vViewPosition, 4.).rgb * 1.15, hK); }
  #include <opaque_fragment>`;
// Turns a standard material into one that takes part in all this. `also` can add more to the shader.
export function lit(mat, also, key = '') {
  mat.customProgramCacheKey = () => 'lit' + key;
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, shared); s.fragmentShader = HEAD + s.fragmentShader.replace('#include <opaque_fragment>', BODY); also?.(s); }; return mat;
}
let dot; export function glowTexture() {
  if (dot) return dot; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 10; i++) { const k = i / 10; g.addColorStop(k, `rgba(255,255,255,${((1 - k) ** 3.2).toFixed(3)})`); } x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (dot = new THREE.CanvasTexture(c));
}
export const glow = (hex, s, x, y, z, k = 2.4) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: new THREE.Color(hex).multiplyScalar(k), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); p.scale.setScalar(s); p.position.set(x, y, z); return p; };
