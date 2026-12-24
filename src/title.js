// The name of the game, as real metal letters in space. Whatever flies past lights them up.
import * as THREE from 'three';
import { lit, shine } from './light.js';
const L = {
  D: [[0, 0, 4.7, 0, 6.8, 2.1, 6.8, 7.9, 4.7, 10, 0, 10], [2.3, 2.1, 3.8, 2.1, 4.5, 2.8, 4.5, 7.2, 3.8, 7.9, 2.3, 7.9]], R: [[0, 0, 2.3, 0, 2.3, 3.5, 3.1, 3.5, 4.5, 0, 7, 0, 5.3, 4, 6.7, 5.4, 6.7, 8.2, 4.9, 10, 0, 10], [2.3, 5.5, 3.8, 5.5, 4.4, 6.1, 4.4, 7.3, 3.8, 7.9, 2.3, 7.9]],
  E: [[0, 0, 5.4, 0, 6.2, 2.1, 2.3, 2.1, 2.3, 4, 5, 4, 5, 6, 2.3, 6, 2.3, 7.9, 6.2, 7.9, 5.4, 10, 0, 10]], A: [[-.3, 0, 2.1, 0, 2.6, 2.1, 5, 2.1, 5.5, 0, 7.9, 0, 5.1, 10, 2.5, 10], [3.1, 4.1, 4.5, 4.1, 3.9, 7, 3.7, 7]], F: [[0, 0, 2.3, 0, 2.3, 3.9, 5, 3.9, 5, 5.9, 2.3, 5.9, 2.3, 7.9, 6.2, 7.9, 5.4, 10, 0, 10]], L: [[0, 0, 5.2, 0, 6, 2.1, 2.3, 2.1, 2.3, 10, 0, 10]],
};
const W = { D: 6.8, R: 6.9, E: 6.1, A: 7.6, F: 6.1, L: 6 }, V = (l) => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(new THREE.Vector2(l[i], l[i + 1])); return o; };
export class Title {
  constructor(cam) {
    const g = (this.g = new THREE.Group()); this.face = lit(new THREE.MeshStandardMaterial({ color: '#eceff5', roughness: .3, metalness: .4, envMapIntensity: 1.5, emissive: '#8fa3c8', emissiveIntensity: .3 }), null, 'title'); this.side = lit(new THREE.MeshStandardMaterial({ color: '#7d3a14', roughness: .5, metalness: .4, emissive: '#ff8a2a', emissiveIntensity: .55 }), null, 'title');
    let x = 0; this.letters = [...'DREADFALL'].map((c) => { const [o, h] = L[c], s = new THREE.Shape(V(o)); if (h) s.holes.push(new THREE.Path(V(h).reverse())); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: true, bevelThickness: .28, bevelSize: .24, bevelOffset: -.24, bevelSegments: 1 }), [this.face, this.side]); m.position.set(x, 0, 0); m.userData.x = x; x += W[c] + 1.15; g.add(m); return m; }); this.w = x - 1.15;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1, .26, .4), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.3, .55), fog: false })); bar.position.set(this.w / 2, -1.9, 1); this.bar = bar; g.add(bar); g.visible = false; cam.add(g); this.t = 0; this.p = new THREE.Vector3(); this.warm = new THREE.Color(1, .55, .2); this.k = 0;
  }
  // w and h: what the camera sees at the depth of the title
  size(w, h) { this.sc = Math.min(w * .64 / this.w, h * .3 / 10); this.x = -w / 2 + w * .045; this.y = h * .5 - this.sc * 10 - h * .085; }
  update(dt, t, cam) {
    const g = this.g; if (!g.visible) return; this.t += dt; const S = this.sc; g.position.set(this.x, this.y + Math.sin(t * .5) * .3, -60); g.scale.setScalar(S); g.rotation.set(-.05, .2 + Math.sin(t * .31) * .035, 0);
    this.letters.forEach((m, i) => { const k = Math.min(1, Math.max(0, (this.t - i * .05) / .75)), e = (1 - k) ** 4; m.position.set(m.userData.x + e * 30, 0, e * 70); m.rotation.y = e * 1.6; m.visible = k > 0; });
    const b = Math.min(1, Math.max(0, (this.t - .7) / .5)); this.bar.scale.x = Math.max(.001, this.w * (1 - (1 - b) ** 3)); this.bar.position.x = this.bar.scale.x / 2; cam.updateMatrixWorld(); const p = this.p.set(this.w * (.5 + .5 * Math.sin(t * .4)), -3.5, 5); g.localToWorld(p); shine(p.x, p.y, p.z, 34 * S, this.warm, b * 1.1);
  }
  show(on) { if (on && !this.g.visible) this.t = 0; this.g.visible = on; }
}
