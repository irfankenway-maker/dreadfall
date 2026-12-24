// The picture is drawn in high dynamic range, so lasers and engines are truly brighter than hulls. Then bloom, a sun flare and film-like tones.
import * as THREE from 'three';
import { look } from './looks.js';
const VS = 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
export class Post {
  constructor(r) {
    this.r = r; this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); this.tri.frustumCulled = false; this.scene.add(this.tri);
    const mk = (fs, uniforms, blend) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...(blend ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true } : { blending: THREE.NoBlending }) });
    const T = () => ({ value: null }), V2 = () => ({ value: new THREE.Vector2() });
    this.first = mk(`varying vec2 u; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); float w = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., (i == 0 || i == 2) ? -1. : 1.); vec3 s = min(texture2D(t, u + o * px).rgb, vec3(24.)); float l = max(s.r, max(s.g, s.b)), k = 1. / (1. + l * .35); c += s * k * smoothstep(.85, 2.1, l); w += k; } gl_FragColor = vec4(c / w, 1.); }`, { t: T(), px: V2() });
    this.down = mk(`varying vec2 u; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = texture2D(t, u).rgb * 4.; c += texture2D(t, u + px).rgb + texture2D(t, u - px).rgb + texture2D(t, u + vec2(px.x, -px.y)).rgb + texture2D(t, u + vec2(-px.x, px.y)).rgb; gl_FragColor = vec4(c / 8., 1.); }`, { t: T(), px: V2() });
    this.up = mk(`varying vec2 u; uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c = texture2D(t, u + vec2(-2., 0.) * px).rgb + texture2D(t, u + vec2(2., 0.) * px).rgb + texture2D(t, u + vec2(0., 2.) * px).rgb + texture2D(t, u + vec2(0., -2.) * px).rgb + 2. * (texture2D(t, u + px).rgb + texture2D(t, u - px).rgb + texture2D(t, u + vec2(px.x, -px.y)).rgb + texture2D(t, u + vec2(-px.x, px.y)).rgb); gl_FragColor = vec4(c / 12. * k, 1.); }`, { t: T(), px: V2(), k: { value: 1 } }, true);
    this.last = mk(`varying vec2 u; uniform sampler2D t, b; uniform vec4 grade; uniform vec2 flare; uniform float glow, expo, fade, warp, asp, time; uniform vec4 sun; uniform vec3 sunC, tint, hurt;
      vec3 aces(vec3 x){ x = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777) * x; vec3 a = x * (x + .0245786) - .000090537, c = x * (.983729 * x + .432951) + .238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602) * (a / c), 0., 1.); }
      void main(){ vec2 d = u - .5; vec3 c;
        if (warp > .003) { float w = warp * dot(d, d) * grade.x; c = vec3(texture2D(t, u - d * w).r, texture2D(t, u).g, texture2D(t, u + d * w).b); } else c = texture2D(t, u).rgb;
        c += texture2D(b, u).rgb * glow;
        if (sun.z > .002) { vec2 s = (u - sun.xy) * vec2(asp, 1.); float r = length(s); c += sunC * sun.z * (flare.x * exp(-abs(s.y) * 95.) * exp(-abs(s.x) * 2.6) + flare.y * exp(-r * 3.2));
          vec2 g = vec2(1.) - u - (u - .5) * 0.; for (int i = 0; i < 3; i++) { float k = i == 0 ? -.35 : i == 1 ? -.8 : -1.35; vec2 q = (u - .5 - (sun.xy - .5) * k) * vec2(asp, 1.); float R = i == 1 ? .035 : .075, e = length(q); c += sunC.bgr * sun.z * .035 * smoothstep(R, R * .82, e) * (.5 + .5 * smoothstep(0., R, e)); } }
        c = aces(c * expo * tint); c = pow(c, vec3(1. / 2.2)); c = clamp(mix(vec3(dot(c, vec3(.3, .55, .15))), c, grade.y), 0., 1.); float v = dot(d, d); c *= 1. - v * grade.z; c = mix(c, hurt, clamp((v * 2.6 - .25) * fade, 0., .8));
        float n = fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(c + (n - .5) / 170., 1.); }`,
      { t: T(), b: T(), glow: { value: .68 }, grade: { value: new THREE.Vector4(.045, 1.07, .34) }, flare: { value: new THREE.Vector2(.5, .17) }, expo: { value: 1.05 }, fade: { value: 0 }, warp: { value: 0 }, asp: { value: 2 }, time: { value: 0 }, sun: { value: new THREE.Vector4() }, sunC: { value: new THREE.Color(1, .9, .7) }, tint: { value: new THREE.Color(1, 1, 1) }, hurt: { value: new THREE.Color(.75, .02, .03) } });
    this.wear(look()); this.levels = 5; this.samples = 4; this.size = new THREE.Vector2();
  }
  wear(K) { const u = this.last.uniforms; u.glow.value = K.glow; u.grade.value.set(K.split, K.sat, K.edge); u.flare.value.fromArray(K.flare); }
  set(samples, levels) { if (samples === this.samples && levels === this.levels) return; this.samples = samples; this.levels = levels; this.W = 0; }
  fit() {
    const s = this.r.getDrawingBufferSize(this.size); if (s.x === this.W && s.y === this.H) return; this.W = s.x; this.H = s.y; this.free(); const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.main = new THREE.WebGLRenderTarget(s.x, s.y, { ...o, depthBuffer: true, samples: this.samples }); this.chain = []; let w = s.x, h = s.y; for (let i = 0; i < this.levels; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.chain.push(new THREE.WebGLRenderTarget(w, h, o)); }
  }
  free() { this.main?.dispose(); for (const t of this.chain || []) t.dispose(); }
  pass(m, to) { this.tri.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  begin() { this.fit(); this.r.setRenderTarget(this.main); this.r.clear(); }
  end() {
    const r = this.r, auto = r.autoClear, C = this.chain, px = (m, t, k = 1) => { m.uniforms.t.value = t.texture; m.uniforms.px.value.set(k / t.width, k / t.height); }; r.autoClear = false;
    px(this.first, this.main); this.pass(this.first, C[0]); for (let i = 1; i < C.length; i++) { px(this.down, C[i - 1]); this.pass(this.down, C[i]); } for (let i = C.length - 1; i > 0; i--) { px(this.up, C[i], .5); this.up.uniforms.k.value = .85; this.pass(this.up, C[i - 1]); }
    const u = this.last.uniforms; u.t.value = this.main.texture; u.b.value = C[0].texture; u.asp.value = this.W / this.H; u.time.value = (u.time.value + 7.3) % 91; this.pass(this.last, null); r.autoClear = auto;
  }
}
