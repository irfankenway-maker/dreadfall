// Water thrown up by something very big: a crown of tongues that rises out of the ice, tears, leans outwards and falls back, with drops flying off the tips.
// All of it is one mesh that moves in the shader, so a splash costs nothing but its triangles.
import * as THREE from 'three';
import { lit, shared } from './light.js';
import { rng } from './geo.js';
import { V } from './math.js';
import { SEA } from './shore.js';

const TAU = Math.PI * 2, G0 = [], TEAL = new THREE.Color(.35, 2.1, 1.8);
// kind 0 = a tongue: v runs up along it, u across. kind 1 = a drop.
function crown(q) {
  if (G0[q]) return G0[q]; const r = rng(31), P = [], A = [], B = [], I = [], N = [26, 40, 52][q], M = [6, 8, 9][q], D = [30, 80, 130][q], put = (p, a, b) => { P.push(...p); A.push(...a); B.push(...b); return P.length / 3 - 1; };
  for (const ring of [0, 1]) for (let i = 0; i < N; i++) { const an = (i + r() * .8 + ring * .5) / N * TAU, big = r() ** 1.5, up = (ring ? .5 : .62) + big * (ring ? .3 : .42), out = (ring ? .85 : .34) + r() * .3, w = (TAU / N) * (1.15 + r() * .7), late = ring * .1 + r() * .16, o = P.length / 3; for (let j = 0; j <= M; j++) { const v = j / M; for (const u of [-1, 0, 1]) put([u, v, 0], [an, out, up, late], [v, u, 0, w]); if (j < M) for (const k of [0, 1]) { const s = o + j * 3 + k; I.push(s, s + 1, s + 3, s + 1, s + 4, s + 3); } } }
  const T = new THREE.OctahedronGeometry(1, 0).attributes.position; for (let i = 0; i < D; i++) { const a = [r() * TAU, .3 + r() * 1.05, .45 + r() * .75, r() * .3], s = .014 + r() ** 3 * .05, o = P.length / 3; for (let k = 0; k < T.count; k++) { put([T.getX(k), T.getY(k) * 1.5, T.getZ(k)], a, [r(), 0, 1, s]); I.push(o + k); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('sA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('sB', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(I); return (G0[q] = g);
}
class Crown {
  constructor(scene, q) {
    this.u = { sT: { value: 99 }, sD: { value: new THREE.Vector4(100, 100, 60, 0) }, sL: { value: new THREE.Color('#1fd0c0') } }; this.t = 99; this.end = 0;
    this.mat = lit(new THREE.MeshStandardMaterial({ color: '#fff', roughness: .3, metalness: 0, side: THREE.DoubleSide, flatShading: true, envMapIntensity: .9 }), (s) => {
      Object.assign(s.uniforms, this.u); s.vertexShader = `attribute vec4 sA, sB; uniform float sT; uniform vec4 sD; varying vec3 sV; varying float sK, sH;\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float t = max(0., sT - sA.w * 1.6), R = sD.x, H = sD.y, g = sD.z, up = sqrt(2. * g * H) * sA.z; vec3 d = vec3(cos(sA.x), 0., sin(sA.x)), e = vec3(-d.z, 0., d.x); float v = sB.x; sK = sB.z; sV = vec3(v, sB.y, t);
        if (sB.z < .5) { float lift = up * (.12 + .88 * v) * t - .5 * g * t * t * (.55 + .45 * v), r = R * (.8 + sA.y * v * v * t * .42 + t * .05), w = R * sB.w * .5 * (1. - v * v * .82) * (1. + .1 * t); w *= smoothstep(0., .25, t); float wob = sin(sA.x * 7. + v * 6. + t * 2.6) * R * .035 * v; transformed = d * (r + wob) + e * (sB.y * w + wob * .7); transformed.y = lift + (1. - sB.y * sB.y) * R * .03 * (1. - v); sH = lift / H; if (sT > 90.) transformed = vec3(0., -9e3, 0.); }
        else { float y = up * 1.12 * t - .5 * g * t * t, an = t * (3. + v * 5.) + v * 9.; mat2 m = mat2(cos(an), sin(an), -sin(an), cos(an)); vec3 p = position; p.xy = m * p.xy; p.yz = m * p.yz; transformed = d * R * (.7 + sA.y * t * .4) + vec3(0., y, 0.) + p * R * sB.w; sH = y / H; if (sT > 90. || y < -40.) transformed = vec3(0., -9e3, 0.); } }`);
      s.fragmentShader = `uniform vec3 sL; uniform vec4 sD; varying vec3 sV; varying float sK, sH; float sh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float sn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sh(i), sh(i + vec2(1, 0)), f.x), mix(sh(i + vec2(0, 1)), sh(i + vec2(1, 1)), f.x), f.y); }\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float foam = 1.; { if (sK < .5) { float n = sn(vec2(sV.y * 2.2 + 7., sV.x * 5.5 - sV.z * .9)) * .6 + sn(vec2(sV.y * 6., sV.x * 13. - sV.z * 1.6)) * .4; float tear = smoothstep(.2, 2.6, sV.z) * (.32 + .5 * sV.x) + abs(sV.y) * .16; if (n < tear) discard; foam = smoothstep(.12, .7, sV.x + (n - .5) * .7) * .85 + smoothstep(.1, .0, n - tear) * .5; } diffuseColor.rgb = mix(vec3(.05, .27, .33), vec3(.8, .88, .92), clamp(foam, 0., 1.)); }`)
      .replace('if (haze > 0.)', '{ outgoingLight += sL * (1. - clamp(foam, 0., 1.)) * .34 * sD.w + sL * .05 * sD.w; } if (haze > 0.)');
    }, 'splash'); this.m = new THREE.Mesh(crown(q), this.mat); this.m.frustumCulled = false; this.m.castShadow = false; this.m.receiveShadow = true; scene.add(this.m); this.warm = 3;
  }
}
// A few crowns, ready before they are needed. go(x, z, r, h, glow): how wide the hole is, how high the water goes, how much light there is in it.
export class Splashes {
  constructor(g) { this.live = this.ghost = true; this.pos = V(); this.r = 1; this.g = g; this.l = [0, 1, 2].map(() => new Crown(g.scene, g.quality)); this.i = 0; g.blocks.push(this); g.wet = this; }
  go(x, z, r, h, glow = .4, grav = 0) { const c = this.l[this.i++ % this.l.length], G = grav || Math.max(46, h * .24); c.t = 0; c.end = 2.6 * Math.sqrt(2 * h / G) + 1.2; c.u.sD.value.set(r, h, G, glow); c.m.position.set(x, SEA - 2, z); c.m.rotation.y = Math.random() * TAU; c.m.visible = true; }
  update(dt) { dt *= this.g.slow ?? 1; for (const c of this.l) { if (c.warm > 0) { c.warm--; continue; } if (c.t > 90) { c.m.visible = false; continue; } c.t += dt; if (c.t > c.end) { c.t = 99; c.m.visible = false; } c.u.sT.value = c.t; } }
  gap() { return 1e9; } dispose() { for (const c of this.l) { c.m.removeFromParent(); c.mat.dispose(); } this.dead = true; }
}
// The dark below the ice, all round the camera from the moment it is under: green light through the hole above you, thin places far off, and something very big that sings down there.
export class Deep {
  constructor(g, H) {
    this.live = this.ghost = true; this.pos = V(); this.r = 1; this.g = g; this.H = H; this.U = { T: { value: 0 }, C: { value: V() }, H: { value: new THREE.Vector4(H.x, SEA, H.z, H.r) } };
    this.m = new THREE.Mesh(new THREE.SphereGeometry(430, 40, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, uniforms: this.U, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 d; uniform float T; uniform vec3 C; uniform vec4 H;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 v = normalize(d); float up = v.y, dep = max(H.y - C.y, 1.); vec3 c = mix(vec3(.003, .026, .045), vec3(.02, .19, .23), smoothstep(-.8, .8, up)) * (.75 + .5 * n(vec2(atan(v.x, v.z) * 3., up * 4. - T * .06)));
        if (up > .02) { vec2 p = C.xz + v.xz / up * dep; float far = exp(-length(vec3(p.x - C.x, dep, p.y - C.z)) * .0016), th = smoothstep(.5, .78, n(p * .0061 + 4.) * .7 + n(p * .023) * .3), cr = smoothstep(.05, .0, abs(n(p * .017 + n(p * .04) * .6) - .5)); c += vec3(.05, .32, .35) * (th * 1.1 + cr * .5 + .1) * far * smoothstep(.02, .2, up); vec2 q = p - H.xz; float r = length(q) / H.w + (n(p * .05 + T * .5) - .5) * .12, ice = smoothstep(.45, .55, n(p * .021 + vec2(9., 2.)) + r * .35 - .3); c += vec3(.4, 1.15, 1.14) * smoothstep(1., .72, r) * (1. - ice * .75) * (.8 + .4 * n(p * .08 + T)) * (.35 + .65 * far); }
        vec3 L = normalize(vec3(H.x, H.y, H.z) - C); vec3 a = normalize(cross(L, vec3(.3, .1, 1.))), b = cross(L, a); float ang = atan(dot(v, a), dot(v, b)), off = acos(clamp(dot(v, L), -1., 1.)), ray = n(vec2(ang * 5., T * .25)) * n(vec2(ang * 13. + 4., T * .4)); c += vec3(.2, .95, .92) * (ray * exp(-off * 1.4) * smoothstep(.05, .3, off) * 2.1 + exp(-off * 3.4) * .16) * exp(-dep * .0009);
        gl_FragColor = vec4(c, 1.); }` })); this.m.visible = false; this.m.frustumCulled = false; this.m.renderOrder = -5; g.scene.add(this.m); this.warm = 2; g.blocks.push(this);
  }
  update(dt, g) {
    this.U.T.value += dt; if (this.warm > 0) { this.m.visible = this.warm-- === 2; this.m.scale.setScalar(.001); if (this.m.visible) return; } const cam = g.cam.position; if (!this.on) { if (!this.down || cam.y > SEA - 3) return; this.on = true; g.land.g.visible = false; this.dark(g); }
    this.m.position.copy(cam); this.U.C.value.copy(cam); const p = g.p; if (this.way) g.bend(this.way, .55 * dt); g.lamp?.(p.pos.x, p.pos.y + 60, p.pos.z, 240, TEAL, 1.1); for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) { const s = 26 + Math.random() * 60, t = Math.random() * TAU; g.fx.p(p.pos.x + p.fwd.x * 90 + Math.cos(t) * s, p.pos.y + p.fwd.y * 90 - 20, p.pos.z + p.fwd.z * 90 + Math.sin(t) * s, Math.random() * 8 - 4, 26 + Math.random() * 40, Math.random() * 8 - 4, 1 + Math.random(), .7, 2.2, .5, .95, 1, .5, 0); }
  }
  // Everything from above the ice is gone, and very little sun comes down here.
  dark(g) {
    this.m.scale.setScalar(4.4); this.m.visible = true; const hide = (o) => { if (o?.isObject3D) o.visible = false; }; for (const S of g.caps) hide(S.g); for (const d of [...g.foes, ...g.allies, ...g.pals]) hide(d.obj); for (const b of g.blocks) if (b !== this && b !== this.whale) for (const o of Object.values(b)) hide(o);
    const { sun, fill } = g.space, old = [sun.intensity, fill.intensity, fill.color.clone(), shared.haze.value]; sun.intensity *= .1; fill.intensity *= .4; fill.color.set('#4fd0cc'); shared.haze.value = 0; this.light = () => { sun.intensity = old[0]; fill.intensity = old[1]; fill.color.copy(old[2]); shared.haze.value = old[3]; };
  }
  gap() { return 1e9; } dispose() { this.light?.(); this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.dispose(); if (this.g.land?.g) this.g.land.g.visible = true; this.dead = true; }
}
