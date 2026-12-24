// Rings of projected light that show the way through a set piece. The next one is amber and alive, the ones after it wait in blue.
import * as THREE from 'three';
import { merge, colorize } from './geo.js';
let G, AMBER, WAIT, PASS;
const T = Math.PI * 2;
function shapes() {
  const plain = (g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; }, arc = (r, t, a0, a1, z = 0) => plain(new THREE.TorusGeometry(r, t, 4, Math.max(4, Math.round((a1 - a0) * 9)), a1 - a0).rotateZ(a0).translate(0, 0, z)), join = (l) => { const n = l.reduce((s, g) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3); let i = 0; for (const g of l) { P.set(g.attributes.position.array, i); i += g.attributes.position.array.length; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); return o; };
  const ring = join([arc(1, .012, 0, T), arc(1.05, .005, 0, T)]), spin = join(Array.from({ length: 6 }, (_, i) => arc(.94, .016, i / 6 * T, i / 6 * T + .5))), chev = join(Array.from({ length: 4 }, (_, i) => { const a = i / 4 * T + T / 8, s = new THREE.Shape([[-.09, .05], [0, -.05], [.09, .05], [.09, .01], [0, -.09], [-.09, .01]].map((p) => new THREE.Vector2(...p))); return plain(new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: false }).translate(0, 1.16, 0).rotateZ(a)); }));
  return { ring, spin, chev };
}
export class Gate {
  constructor(scene, pos, r, dir) {
    G ||= shapes(); const mat = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: .9 }); AMBER ||= mat('#ffb757', 2.6); WAIT ||= mat('#3f9ccf', .8); PASS ||= mat('#bfe9ff', 3);
    this.g = new THREE.Group(); this.pos = this.g.position.copy(pos); this.r = r; this.dir = dir.clone().normalize(); this.g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), this.dir); this.k = 0; this.t = Math.random() * 9; this.ring = new THREE.Mesh(G.ring, WAIT); this.spin = new THREE.Mesh(G.spin, WAIT); this.chev = new THREE.Mesh(G.chev, WAIT); this.g.add(this.ring, this.spin, this.chev); this.g.scale.setScalar(.01); scene.add(this.g); this.state = 'wait'; this.done = 0;
  }
  set(s) { if (this.state === s) return; this.state = s; for (const m of [this.ring, this.spin, this.chev]) m.material = s === 'next' ? AMBER : s === 'pass' ? PASS : WAIT; }
  update(dt) { this.t += dt; const pass = this.state === 'pass'; if (pass) this.done += dt; this.k += ((pass ? 1.5 + this.done * 2 : this.state === 'next' ? 1 : .86) - this.k) * (1 - Math.exp(-(pass ? 9 : 5) * dt)); this.g.scale.setScalar(this.r * this.k * (this.state === 'next' ? 1 + Math.sin(this.t * 4) * .015 : 1)); this.spin.rotation.z += dt * (this.state === 'next' ? 1.5 : .3); this.g.visible = !pass || this.done < .35; return !pass || this.done < .35; }
  remove() { this.g.removeFromParent(); }
}
