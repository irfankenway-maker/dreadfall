// The view from the pilot's seat. Metres, with the eye at the origin and forward along -Z. Every ship has its own frame around the glass,
// a hologram of the target on the dash, live screens, and lasers that light up the inside.
import * as THREE from 'three';
import { colorize, merge, loft, both, box, tube, ball, damp, clamp } from './geo.js';
import { paintMat, repaint, design, has } from './ships.js';
import { blueprint } from './capital.js';
import { coat, SHIPS } from './data.js';
import { glow } from './light.js';

const V3 = THREE.Vector3, v = new V3(), q = new THREE.Quaternion(), TAU = Math.PI * 2, DK = '#1b1e25', MD = '#2b2f38', LT = '#4a505c';
const keep = (l) => merge(l.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'mark'].includes(k)) g.deleteAttribute(k); return g; }));
const bar = (a, b, w, hex, h = w) => { const A = new V3(...a), d = new V3(...b).sub(A), g = new THREE.CylinderGeometry(.5, .5, d.length(), 6).rotateX(Math.PI / 2).scale(w * 1.12, h * 1.12, 1); g.applyQuaternion(q.setFromUnitVectors(v.set(0, 0, 1), d.clone().normalize())).translate(...A.addScaledVector(d, .5).toArray()); return colorize(g, hex); };
const hoop = (r, t, z, hex, a0 = 0, sweep = TAU, y = 0, tilt = 0, seg = 28) => colorize(new THREE.TorusGeometry(r, t, 5, seg, sweep).rotateZ(a0).rotateX(tilt).translate(0, y, z), hex);
const plate = (x, y, z, w, h, d, hex, rx = 0, ry = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.applyQuaternion(q.setFromEuler(new THREE.Euler(rx, ry, rz))); return colorize(g.translate(x, y, z), hex); };
const bolts = (a, b, n, hex = LT) => Array.from({ length: n }, (_, i) => { const p = new V3(...a).lerp(v.set(...b), (i + .5) / n); return ball(p.x, p.y, p.z, .0075, hex, 0); });

// ---- what stands between you and the stars. cut = everything of the ship behind this stays out of the picture
const FRAMES = {
  // four thin posts, like a greenhouse, and the long nose ahead
  lodestar: { cut: -4.6, up: 0, b: () => [...both(bar([.24, -.24, -.98], [.15, .5, -.42], .026, 'second')), ...both(bar([.5, -.2, -.56], [.15, .5, -.42], .022, 'second')), bar([-.16, .5, -.42], [.16, .5, -.42], .03, 'second'), ...both(bar([.15, .5, -.42], [.2, .52, .6], .03, 'second')), bar([-.24, -.24, -.98], [.24, -.24, -.98], .03, 'second'), ...bolts([.23, -.2, -.95], [.152, .47, -.43], 7).flatMap(both)] },
  // nothing but one thin bow: the best view in the fleet
  quill: { cut: -3.4, b: () => [hoop(.6, .014, -.5, 'main', 0, Math.PI, -.16, -.2), hoop(.6, .005, -.485, 'accent', 0, Math.PI, -.16, -.2), bar([0, .44, -.58], [0, .62, .6], .02, 'main')] },
  // an open boat: a low brass windscreen, two rails and a mast stay over your head
  skimmer: { cut: -5.2, b: () => [hoop(.5, .016, -.6, 'accent', 0, Math.PI, -.3, -.34), hoop(.5, .006, -.585, 'second', 0, Math.PI, -.3, -.34), bar([0, .2, -.74], [0, 1.1, .5], .011, 'second'), ...both(bar([.5, -.3, -.6], [.6, -.26, .5], .036, 'main'))] },
  // a tin box with windows, and switches over your head
  anvil: { cut: -8.4, b: () => [...both(bar([.27, -.24, -.86], [.25, .37, -.62], .04, 'main')), ...both(bar([.54, -.22, -.6], [.47, .37, -.42], .045, 'main')), plate(0, .4, -.6, 1.02, .05, .09, 'main', .4), plate(0, .5, -.3, .5, .04, .5, MD), plate(0, .47, -.42, .34, .03, .2, DK, .3), ...both(bar([.27, .02, -.76], [.51, .04, -.52], .02, 'second')), ...bolts([-.46, .372, -.64], [.46, .372, -.64], 12)] },
  // a seat inside a ring that never tilts
  halberd: { cut: -3.6, up: -4, b: () => [hoop(.66, .026, -.62, 'main'), hoop(.655, .008, -.592, 'accent'), hoop(.36, .009, -.8, 'second'), ...[45, 135, 225, 315].map((a) => { const c = Math.cos(a / 57.3), s = Math.sin(a / 57.3); return bar([c * .36, s * .36, -.8], [c * .66, s * .66, -.62], .015, 'second'); }), ...Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU; return plate(Math.cos(a) * .628, Math.sin(a) * .628, -.6, .01, i % 6 ? .018 : .04, .012, i % 6 ? LT : 'accent', 0, 0, a + Math.PI / 2); })] },
  // built for three: wide panes, straight posts and a roof rail
  heron: { cut: -4.4, b: () => [...both(bar([.36, -.24, -.86], [.29, .46, -.5], .03, 'main')), bar([-.31, .46, -.5], [.31, .46, -.5], .035, 'main'), ...both(bar([.29, .46, -.5], [.34, .5, .6], .035, 'main')), bar([0, .46, -.5], [0, .55, .6], .03, 'second'), ...both(bar([.56, -.2, -.3], [.33, .5, .1], .03, 'main')), plate(0, .425, -.5, .2, .035, .05, DK), ...bolts([.35, -.2, -.84], [.292, .43, -.51], 6).flatMap(both)] },
  // a broad greenhouse of small panes, with the second seat looking over your shoulder
  stormcrow: { cut: -6.4, up: -2, b: () => [...both(bar([.34, -.24, -.9], [.24, .42, -.62], .03, 'main')), ...both(bar([.6, -.16, -.5], [.44, .46, -.3], .034, 'main')), bar([-.25, .42, -.62], [.25, .42, -.62], .032, 'main'), bar([-.45, .46, -.3], [.45, .46, -.3], .034, 'main'), ...both(bar([.24, .42, -.62], [.45, .46, -.3], .026, 'second')), bar([0, .42, -.62], [0, .5, .5], .022, 'second'), ...both(bar([.29, .08, -.76], [.52, .13, -.42], .016, 'second')), ...bolts([-.24, .42, -.6], [.24, .42, -.6], 9), ...both(plate(.33, .445, -.45, .1, .012, .14, 'accent', 0, 0, -.1))] },
  // polished metal, two sweeping arcs, no corners
  mirador: { cut: -3.2, b: () => [hoop(.62, .011, -.42, 'metal', 0, Math.PI, -.14, -.42), hoop(.62, .011, -.2, 'metal', 0, Math.PI, -.14, .5), bar([0, .43, -.62], [0, .46, .3], .012, 'metal'), hoop(.72, .014, -.56, 'second', Math.PI * 1.18, Math.PI * .64, .42, .3)] },
  // welded together, and nothing matches
  sickle: { cut: -2.6, charm: true, b: () => [bar([.3, -.24, -.86], [.33, .5, -.44], .034, 'second'), bar([-.3, -.24, -.86], [-.15, .52, -.44], .04, MD), bar([-.36, .4, -.5], [.36, .47, -.45], .036, 'main'), bar([-.55, .05, -.5], [-.24, .1, -.68], .02, 'second'), ...both(bar([.34, .47, -.45], [.4, .5, .6], .035, MD)), plate(-.215, .19, -.63, .07, .1, .012, 'accent', .5, .2, -.2), plate(.31, .06, -.71, .08, .06, .012, LT, .5, -.1, .1), ...bolts([-.24, .15, -.64], [-.19, .24, -.6], 3, 'metal'), ...bolts([-.34, .4, -.485], [.34, .467, -.435], 8, 'metal')] },
  // one of theirs: the round window with eight spokes
  turncoat: { cut: -99, b: () => [hoop(.8, .036, -.62, 'second', TAU / 16, TAU, 0, 0, 8), hoop(.755, .009, -.62, 'accent', TAU / 16, TAU, 0, 0, 8), hoop(.42, .011, -.8, MD, TAU / 16, TAU, 0, 0, 8), ...Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * TAU, c = Math.cos(a), s = Math.sin(a); return bar([c * .42, s * .42, -.8], [c * .77, s * .77, -.62], .016, MD); }), colorize(new THREE.RingGeometry(.81, 1.6, 8, 1, TAU / 16).translate(0, 0, -.6), '#3a3e47')] },
};
// The dash, the sills and the consoles are the same idea everywhere, in the ship's own colours.
const tub = (K) => [
  loft([{ z: -.5, y: -.268, w: .12, h: .02 }, { z: -.44, y: -.268, w: .125, h: .03 }, { z: .44, y: -.268, w: .125, h: .03 }, { z: .5, y: -.268, w: .12, h: .02 }], DK, 8).rotateY(Math.PI / 2).translate(0, 0, -.76), plate(0, -.36, -.665, 1, .2, .02, MD, -.42), plate(0, -.262, -.642, .94, .01, .012, 'accent'),
  plate(-.215, -.352, -.648, .25, .165, .02, DK, -.42), plate(.215, -.352, -.648, .25, .165, .02, DK, -.42), colorize(new THREE.CylinderGeometry(.07, .082, .03, 14).translate(0, -.25, -.68), LT), colorize(new THREE.CylinderGeometry(.056, .056, .036, 14).translate(0, -.25, -.68), DK),
  ...both(loft([{ z: -.9, y: -.26, w: .035, h: .03 }, { z: -.6, y: -.235, w: .05, h: .04 }, { z: .6, y: -.2, w: .06, h: .05 }], 'main', 8, .56)), ...both(plate(.6, -.42, -.1, .03, .4, 1.4, MD)), ...both(plate(.45, -.44, -.12, .2, .04, .9, DK)), ...both(plate(.45, -.43, -.36, .15, .05, .3, LT)), plate(0, -.58, -.3, 1.2, .03, 1.2, DK), ...both(bar([.33, -.31, -.655], [.33, -.45, -.6], .012, LT))];
const glove = (s) => [loft([{ z: -.055, y: 0, w: .024, h: .03 }, { z: -.01, y: .002, w: .038, h: .04 }, { z: .045, y: -.002, w: .03, h: .03 }], '#5a4632', 8), ...[-.028, -.01, .008, .025].map((y) => box(-s * .02, y, -.05, .055, .015, .022, '#6b543c')), box(s * -.03, .042, -.012, .02, .02, .055, '#6b543c'), loft([{ z: .04, y: 0, w: .036, h: .036 }, { z: .07, y: -.002, w: .042, h: .042 }, { z: .34, y: -.07, w: .06, h: .06 }], '#c4682a', 9), loft([{ z: .038, y: 0, w: .04, h: .04 }, { z: .052, y: 0, w: .04, h: .04 }], '#e8e0d0', 9)];

const HOLO = { vertexShader: 'varying vec3 n, p; varying float y; void main(){ n = normalMatrix * normal; vec4 q = modelViewMatrix * vec4(position, 1.); p = q.xyz; y = (modelMatrix * vec4(position, 1.)).y; gl_Position = projectionMatrix * q; }', fragmentShader: 'uniform vec3 c; uniform float t, a; varying vec3 n, p; varying float y; void main(){ float f = 1. - abs(dot(normalize(n), normalize(-p))), s = .72 + .28 * sin(y * 900. - t * 14.); gl_FragColor = vec4(c * (.16 + f * f * 1.5) * s * a, 1.); }' };
const FOE = new THREE.Color(2.2, 1.35, .3), HOT = new THREE.Color(2.6, .3, .2), KEYS = ['#ffb648', '#ff5a3a', '#58c8ff', '#7cffa0', '#e8ecf5'].map((h) => new THREE.Color(h)), SHOWN = {};
// The model of whatever you are aiming at, once per kind, made one unit long.
const small = (o) => { o.computeBoundingSphere(); const s = o.boundingSphere; o.translate(-s.center.x, -s.center.y, -s.center.z).scale(1 / s.radius, 1 / s.radius, 1 / s.radius); return o; };
const bare = (l) => merge(l.map((x) => { x = x.clone(); for (const k of Object.keys(x.attributes)) if (!['position', 'normal'].includes(k)) x.deleteAttribute(k); return x; }));
// Things without a ship's plan, such as torpedoes and mines, are copied from the object itself.
function whole(o) { const l = [], m = new THREE.Matrix4(); if (!o) return null; o.updateWorldMatrix(true, true); const back = o.matrixWorld.clone().invert(); o.traverse((x) => { if (!x.isMesh || x.isInstancedMesh || !x.geometry.attributes.normal || x.material.transparent) return; const g = x.geometry.index ? x.geometry.toNonIndexed() : x.geometry.clone(); g.applyMatrix4(m.multiplyMatrices(back, x.matrixWorld)); l.push(g); }); return l.length ? bare(l) : null; }
function shown(t) {
  const cap = t.ship || t.cap, id = cap ? cap.kind : t.T.look || t.type; if (id in SHOWN) return SHOWN[id]; let g = null;
  try { if (cap) g = bare(blueprint(id).geo); else if (!has(id)) g = whole(t.obj); else { const d = design(id); g = bare([d.body, ...(d.wings || []).map((w) => w.g.clone().applyMatrix4(new THREE.Matrix4().makeRotationZ(w.open)))]); } } catch (e) { console.warn('hologram', id, e.message); }
  return (SHOWN[id] = g ? small(g) : new THREE.OctahedronGeometry(.7));
}

export class Cockpit {
  constructor() {
    const s = (this.scene = new THREE.Scene()); this.cam = new THREE.PerspectiveCamera(68, 2, .02, 60); this.on = false; this.made = {}; this.n = 0; this.t = 0; this.wrap = new THREE.Group(); s.add(this.wrap);
    this.sun = new THREE.DirectionalLight('#fff', 4); this.hemi = new THREE.HemisphereLight('#fff', '#333', 1); s.add(this.sun, this.sun.target, this.hemi); const sh = this.sun.shadow; this.sun.castShadow = true; sh.mapSize.setScalar(1024); Object.assign(sh.camera, { left: -.9, right: .9, top: .9, bottom: -.9, near: .1, far: 6 }); sh.bias = -.002; sh.normalBias = .01; sh.radius = 3;
    // screens: left the map of the fight, right your ship
    this.c = document.createElement('canvas'); this.c.width = 512; this.c.height = 160; this.x = this.c.getContext('2d'); this.tx = new THREE.CanvasTexture(this.c); this.tx.colorSpace = THREE.SRGBColorSpace; const sm = new THREE.MeshBasicMaterial({ map: this.tx, color: new THREE.Color(1.9, 1.9, 1.9), fog: false });
    for (const [x, u] of [[-.215, 0], [.215, .5]]) { const g = new THREE.PlaneGeometry(.232, .145), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, u + uv.getX(i) * .5); const m = new THREE.Mesh(g, sm); m.position.set(x, -.3475, -.6365); m.rotation.x = -.42; this.wrap.add(m); }
    // keys and lamps
    const at = []; for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) at.push([sx * (.4 + j * .042), -.402, -.47 + i * .052, 0]); for (let i = 0; i < 6; i++) at.push([-.05 + i * .02, -.318, -.677, 1]); for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) at.push([sx * .4 + sx * (i % 3) * .035, -.31 - (i > 2 ? .035 : 0), -.678 + (i > 2 ? .015 : 0), 1]);
    this.keys = new THREE.InstancedMesh(new THREE.BoxGeometry(.021, .012, .021), new THREE.MeshBasicMaterial({ fog: false }), at.length); const M = new THREE.Matrix4(); at.forEach(([x, y, z, f], i) => { M.makeRotationX(f ? 1.15 : 0).setPosition(x, y, z); if (f) M.scale(v.set(.62, 1, .62)); this.keys.setMatrixAt(i, M); this.keys.setColorAt(i, KEYS[i % 5].clone().multiplyScalar(.3 + Math.random())); }); this.wrap.add(this.keys);
    // shield and hull as two rows of lights along the top of the dash
    this.led = new THREE.InstancedMesh(new THREE.BoxGeometry(.0165, .007, .012), new THREE.MeshBasicMaterial({ fog: false }), 24); for (let i = 0; i < 24; i++) { const s = i < 12 ? -1 : 1, k = i % 12; this.led.setMatrixAt(i, M.makeRotationX(.5).setPosition(s * (.115 + k * .0215), -.2455, -.665)); this.led.setColorAt(i, KEYS[0]); } this.wrap.add(this.led);
    // the target, in light
    const hu = (this.hu = { c: { value: new THREE.Color() }, t: { value: 0 }, a: { value: 0 } }), hm = new THREE.ShaderMaterial({ ...HOLO, uniforms: hu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); this.holo = new THREE.Mesh(new THREE.OctahedronGeometry(.5), hm); this.holo.position.set(0, -.17, -.68); this.holo.scale.setScalar(.066); this.cone = new THREE.Mesh(new THREE.ConeGeometry(.07, .085, 18, 1, true).rotateX(Math.PI).translate(0, -.193, -.68), new THREE.ShaderMaterial({ ...HOLO, uniforms: { ...hu, a: { value: .1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); this.disc = glow('#7ac8ff', .1, 0, -.231, -.68, 1.2); this.wrap.add(this.cone, this.holo, this.disc);
  }
  get(kind) {
    if (this.made[kind]) return this.made[kind]; const F = FRAMES[kind] || FRAMES.lodestar, g = new THREE.Group(), mat = paintMat({ ...coat(kind), pattern: 'Plain' }), eye = design(kind).eye, add = (geo, to = g, m = mat) => { const x = new THREE.Mesh(geo, m); x.castShadow = x.receiveShadow = true; to.add(x); return x; }; mat.envMapIntensity = .8;
    add(keep([...F.b(), ...tub(F)])); const stick = new THREE.Group(), thr = new THREE.Group(); stick.position.set(.02, -.5, -.36); add(keep([tube(0, 0, 0, .15, .013, .012, LT, 8).rotateX(-Math.PI / 2), loft([{ z: 0, w: .02, h: .024 }, { z: .05, w: .025, h: .028 }, { z: .1, w: .02, h: .024 }], DK, 8).rotateX(-Math.PI / 2).translate(0, .12, 0), ball(0, .225, -.012, .009, 'accent', 1), ...glove(1).map((x) => x.rotateY(.18).translate(.012, .165, .02))]), stick); thr.position.set(-.45, -.41, -.3); add(keep([bar([0, 0, 0], [.02, .075, 0], .014, LT), bar([-.03, .08, 0], [.06, .08, 0], .024, DK), ...glove(-1).map((x) => x.rotateX(-.25).translate(.015, .098, .012))]), thr); g.add(stick, thr);
    // the real nose, wing tips and guns of your ship, cut off just ahead of the window
    const nose = new THREE.Group(), nm = paintMat(coat(kind)), pl = new THREE.Plane(), d = design(kind); nm.clippingPlanes = [pl]; if (F.cut > -50) { add(d.body, nose, nm); for (const w of d.wings || []) { const x = add(w.g, nose, nm); x.rotation.z = w.open; } for (const x of nose.children) x.castShadow = false; } nose.position.set(-eye[0], -eye[1] - .1, -eye[2]); g.add(nose);
    let charm = null; if (F.charm) { charm = new THREE.Group(); charm.position.set(-.1, .43, -.47); add(keep([bar([0, 0, 0], [0, -.09, 0], .003, '#c8b48a'), loft([{ z: -.016, w: .006, h: .01 }, { z: 0, w: .02, h: .026 }, { z: .016, w: .006, h: .01 }], '#e8dcc0', 7).translate(0, -.115, 0), ball(.008, -.11, .012, .005, '#c0392b', 0), ball(-.008, -.11, .012, .005, '#c0392b', 0)]), charm); g.add(charm); }
    g.visible = false; this.wrap.add(g); return (this.made[kind] = { g, mat, nm, stick, thr, pl, cut: F.cut, eye, charm, sw: [0, 0, 0, 0] });
  }
  warm(kind) { const C = this.get(kind); repaint(C.mat, { ...coat(kind), pattern: 'Plain' }); repaint(C.nm, coat(kind)); }
  hide() { this.on = false; }
  update(g, cam, input, dt) {
    const kind = g.kind; if (!this.on || this.kind !== kind) { this.kind = kind; for (const k in this.made) this.made[k].g.visible = false; this.cur = this.get(kind); this.cur.g.visible = true; this.on = true; } this.t += dt; const C = this.cur, p = g.p, c = this.cam, S = g.space;
    c.fov = cam.fov; c.aspect = cam.aspect; c.updateProjectionMatrix(); c.quaternion.copy(cam.quaternion); c.position.copy(g.head).multiplyScalar(.6).add(v.set(0, .03, 0)).applyQuaternion(p.vq); this.wrap.quaternion.copy(p.vq); if (g.shake > .02) c.position.addScaledVector(v.set(Math.sin(this.t * 71), Math.sin(this.t * 83), 0), g.shake * .004);
    C.pl.normal.set(0, 0, -1).applyQuaternion(p.vq); C.pl.constant = C.cut - C.eye[2] > -99 ? Math.min(-1.3, C.cut - C.eye[2]) : -99; if (S) { this.scene.environment = g.scene.environment; this.scene.environmentIntensity = .9; this.sun.color.copy(S.sun.color); this.sun.intensity = S.sun.intensity * .85; this.sun.position.copy(S.sunDir).multiplyScalar(3); this.hemi.color.copy(S.fill.color); this.hemi.groundColor.copy(S.fill.groundColor); this.hemi.intensity = S.fill.intensity * .8; }
    C.stick.rotation.set(damp(C.stick.rotation.x, input.y * .2, 14, dt), 0, damp(C.stick.rotation.z, -input.x * .26, 14, dt)); C.thr.position.z = damp(C.thr.position.z, -.3 - g.boosting * .11 + g.braking * .09, 10, dt);
    if (C.charm) { const w = C.sw; w[1] += (-w[0] * 60 - w[1] * 1.6 - p.sx * 26) * dt; w[0] += w[1] * dt; w[3] += (-w[2] * 60 - w[3] * 1.6 + (g.boosting - g.braking) * 18) * dt; w[2] += w[3] * dt; C.charm.rotation.set(w[2] * .6, 0, w[0] * .6); }
    // the target
    const T = g.target && !g.target.gone ? g.target : null, u = this.hu; u.t.value = this.t; u.a.value = damp(u.a.value, T ? 1 : 0, 9, dt); this.cone.visible = this.holo.visible = u.a.value > .02; if (T) { const G = shown(T); if (this.holo.geometry !== G) { this.holo.geometry = G; u.a.value = 0; } const cap = T.ship || T.cap, o = cap ? cap.g : T.obj; if (o) this.holo.quaternion.copy(p.vq).invert().multiply(o.getWorldQuaternion(q)); u.c.value.copy(g.locked ? HOT : FOE).multiplyScalar(.55); } this.disc.material.color.setRGB(...(g.incoming ? [2.6, .3, .2] : [.5, 1, 1.6])).multiplyScalar(.6 + .4 * Math.sin(this.t * (g.incoming ? 18 : 3)));
    // lights on the dash
    if (++this.n % 6 === 0) {
      const L = this.led, a = g.shMax ? g.sh / g.shMax : 0, b = g.hull / g.hullMax; for (let i = 0; i < 24; i++) { const s = i < 12, k = (i % 12 + .5) / 12, on = k < (s ? a : b); if (s) this.col.setRGB(.25, .9, 2.4); else this.col.setRGB(...(b < .35 ? [2.6, .3, .15] : [2, 1.5, .8])); L.setColorAt(i, this.col.multiplyScalar(on ? 1 : .05)); } L.instanceColor.needsUpdate = true;
      for (let j = 0; j < 3; j++) { const i = (Math.random() * this.keys.count) | 0; this.keys.setColorAt(i, this.col.copy(g.incoming && Math.random() < .7 ? KEYS[1] : KEYS[(Math.random() * 5) | 0]).multiplyScalar(Math.random() < .35 ? .1 : .6 + Math.random())); } this.keys.instanceColor.needsUpdate = true; this.screens(g);
    }
  }
  col = new THREE.Color();
  screens(g) {
    const x = this.x, p = g.p, H = 160, W = 256; x.fillStyle = '#04101a'; x.fillRect(0, 0, 512, H); x.lineWidth = 2; x.strokeStyle = '#1d5a78'; const cx = 128, cy = 108; for (const r of [30, 62, 94]) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); } x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip();
    q.copy(p.vq).invert(); const put = (P, col, s) => { v.subVectors(P, p.pos).applyQuaternion(q); const k = 94 / 1500, X = cx + v.x * k, Y = cy + v.z * k; x.fillStyle = col; x.fillRect(X - s, Y - s, s * 2, s * 2); }; for (const c of g.caps) if (!c.dead) put(c.pos, c.side === 'ally' ? '#5ab8ff' : '#ff7a5a', 9); for (const f of g.foes) put(f.pos, f === g.target ? '#ffe14d' : '#ff6a5a', f === g.target ? 5 : 3.4); for (const f of g.allies) put(f.pos, '#7ac8ff', 3.4); for (const m of g.missiles) if (m.on && m.foe) put(m.p, '#ffffff', 3); x.fillStyle = '#e8f4ff'; x.beginPath(); x.moveTo(cx, cy - 9); x.lineTo(cx + 6, cy + 7); x.lineTo(cx - 6, cy + 7); x.fill(); x.restore();
    // the right one: your own ship from above, its shield, and how hot the lasers are
    x.strokeStyle = '#1d5a78'; x.strokeRect(257, 1, 253, 158); const b = g.hull / g.hullMax, a = g.shMax ? g.sh / g.shMax : 0, tip = g.J, X = 330, Y = 84; x.strokeStyle = b < .35 ? '#ff5a3a' : b < .7 ? '#ffb648' : '#e8ecf5'; x.lineWidth = 4; x.beginPath(); x.moveTo(X, Y - 50); x.lineTo(X + 11, Y + 4); x.lineTo(X + 50, Y + 26); x.lineTo(X + 14, Y + 36); x.lineTo(X, Y + 46); x.lineTo(X - 14, Y + 36); x.lineTo(X - 50, Y + 26); x.lineTo(X - 11, Y + 4); x.closePath(); x.stroke(); x.strokeStyle = '#4ab4ff'; x.lineWidth = 6; x.globalAlpha = .2 + a * .8; x.beginPath(); x.arc(X, Y, 66, -Math.PI / 2 - Math.PI * a, -Math.PI / 2 + Math.PI * a); x.stroke(); x.globalAlpha = 1;
    x.font = '600 24px Text'; x.textAlign = 'left'; x.fillStyle = '#9ad4ff'; x.fillText(tip.name, 412, 30); x.fillText(g.W.name, 412, 58); x.fillStyle = '#12384c'; x.fillRect(412, 78, 86, 14); x.fillRect(412, 110, 86, 14); x.fillStyle = g.over ? '#ff5a3a' : '#ffb648'; x.fillRect(412, 78, 86 * clamp(g.heat, 0, 1), 14); x.fillStyle = '#58c8ff'; x.fillRect(412, 110, 86 * clamp(p.speed / 420, 0, 1), 14); this.tx.needsUpdate = true;
  }
}
