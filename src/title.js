// The name of the game, as real metal letters in space. Whatever flies past lights them up.
import * as THREE from 'three';
import { lit, shine } from './light.js';
import { NAME } from './data.js';
// Every letter as an outline 10 high, then its holes. The strokes are 2.3 wide and the corners are cut.
const L = {
  A: [[-.3, 0, 2.1, 0, 2.6, 2.1, 5, 2.1, 5.5, 0, 7.9, 0, 5.1, 10, 2.5, 10], [3.1, 4.1, 4.5, 4.1, 3.9, 7, 3.7, 7]],
  B: [[0, 0, 4.9, 0, 6.8, 1.9, 6.8, 4.1, 5.8, 5.1, 6.5, 5.9, 6.5, 8.3, 4.8, 10, 0, 10], [2.3, 2.1, 3.9, 2.1, 4.5, 2.7, 4.5, 3.6, 3.9, 4.2, 2.3, 4.2], [2.3, 6.1, 3.7, 6.1, 4.2, 6.6, 4.2, 7.4, 3.7, 7.9, 2.3, 7.9]],
  C: [[2.1, 0, 5.5, 0, 6.3, 2.1, 3, 2.1, 2.3, 2.8, 2.3, 7.2, 3, 7.9, 6.3, 7.9, 5.5, 10, 2.1, 10, 0, 7.9, 0, 2.1]],
  D: [[0, 0, 4.7, 0, 6.8, 2.1, 6.8, 7.9, 4.7, 10, 0, 10], [2.3, 2.1, 3.8, 2.1, 4.5, 2.8, 4.5, 7.2, 3.8, 7.9, 2.3, 7.9]],
  E: [[0, 0, 5.4, 0, 6.2, 2.1, 2.3, 2.1, 2.3, 4, 5, 4, 5, 6, 2.3, 6, 2.3, 7.9, 6.2, 7.9, 5.4, 10, 0, 10]],
  F: [[0, 0, 2.3, 0, 2.3, 3.9, 5, 3.9, 5, 5.9, 2.3, 5.9, 2.3, 7.9, 6.2, 7.9, 5.4, 10, 0, 10]],
  G: [[2.1, 0, 4.9, 0, 6.9, 2, 6.9, 5.6, 3.9, 5.6, 3.9, 3.7, 4.6, 3.7, 4.6, 2.8, 3.9, 2.1, 3, 2.1, 2.3, 2.8, 2.3, 7.2, 3, 7.9, 6.7, 7.9, 5.9, 10, 2.1, 10, 0, 7.9, 0, 2.1]],
  H: [[0, 0, 2.3, 0, 2.3, 4, 4.7, 4, 4.7, 0, 7, 0, 7, 10, 4.7, 10, 4.7, 6.1, 2.3, 6.1, 2.3, 10, 0, 10]],
  I: [[0, 0, 2.3, 0, 2.3, 10, 0, 10]],
  J: [[.7, 0, 3.9, 0, 5.8, 1.9, 5.8, 10, 3.5, 10, 3.5, 2.7, 2.9, 2.1, 0, 2.1]],
  K: [[0, 0, 2.3, 0, 2.3, 3.7, 4.6, 0, 7.4, 0, 4.1, 5.2, 7.2, 10, 4.5, 10, 2.3, 6.5, 2.3, 10, 0, 10]],
  L: [[0, 0, 5.2, 0, 6, 2.1, 2.3, 2.1, 2.3, 10, 0, 10]],
  M: [[0, 0, 2.3, 0, 2.3, 5.6, 4.4, 1.6, 6.5, 5.6, 6.5, 0, 8.8, 0, 8.8, 10, 6.6, 10, 4.4, 5.6, 2.2, 10, 0, 10]],
  N: [[0, 0, 2.3, 0, 2.3, 5.9, 4.9, 0, 7.2, 0, 7.2, 10, 4.9, 10, 4.9, 4.1, 2.3, 10, 0, 10]],
  O: [[2.1, 0, 4.9, 0, 7, 2.1, 7, 7.9, 4.9, 10, 2.1, 10, 0, 7.9, 0, 2.1], [3, 2.1, 4, 2.1, 4.7, 2.8, 4.7, 7.2, 4, 7.9, 3, 7.9, 2.3, 7.2, 2.3, 2.8]],
  P: [[0, 0, 2.3, 0, 2.3, 3.4, 4.9, 3.4, 6.7, 5.2, 6.7, 8.2, 4.9, 10, 0, 10], [2.3, 5.5, 3.8, 5.5, 4.4, 6.1, 4.4, 7.3, 3.8, 7.9, 2.3, 7.9]],
  Q: [[2.1, 0, 4.4, 0, 5.6, -1.3, 7.5, -1.3, 6, 1.1, 7, 2.1, 7, 7.9, 4.9, 10, 2.1, 10, 0, 7.9, 0, 2.1], [3, 2.1, 4, 2.1, 4.7, 2.8, 4.7, 7.2, 4, 7.9, 3, 7.9, 2.3, 7.2, 2.3, 2.8]],
  R: [[0, 0, 2.3, 0, 2.3, 3.5, 3.1, 3.5, 4.5, 0, 7, 0, 5.3, 4, 6.7, 5.4, 6.7, 8.2, 4.9, 10, 0, 10], [2.3, 5.5, 3.8, 5.5, 4.4, 6.1, 4.4, 7.3, 3.8, 7.9, 2.3, 7.9]],
  S: [[.8, 0, 4.6, 0, 6.4, 1.8, 6.4, 4.3, 4.7, 6, 2.8, 6, 2.3, 6.5, 2.3, 7.4, 2.8, 7.9, 6.3, 7.9, 5.5, 10, 1.8, 10, 0, 8.2, 0, 5.7, 1.7, 4, 3.6, 4, 4.1, 3.5, 4.1, 2.6, 3.6, 2.1, 0, 2.1]],
  T: [[2.5, 0, 4.8, 0, 4.8, 7.9, 7.3, 7.9, 7.3, 10, 0, 10, 0, 7.9, 2.5, 7.9]],
  U: [[2.1, 0, 4.9, 0, 7, 2.1, 7, 10, 4.7, 10, 4.7, 2.8, 4, 2.1, 3, 2.1, 2.3, 2.8, 2.3, 10, 0, 10, 0, 2.1]],
  V: [[2.5, 0, 5.1, 0, 7.9, 10, 5.4, 10, 3.8, 3.6, 2.2, 10, -.3, 10]],
  W: [[1.6, 0, 4, 0, 5.2, 5, 6.4, 0, 8.8, 0, 10.5, 10, 8.1, 10, 7.3, 4.4, 6.1, 9, 4.3, 9, 3.1, 4.4, 2.3, 10, -.1, 10]],
  X: [[-.1, 0, 2.5, 0, 3.8, 2.9, 5.1, 0, 7.7, 0, 5.2, 5, 7.6, 10, 5.1, 10, 3.8, 7.1, 2.5, 10, 0, 10, 2.4, 5]],
  Y: [[2.6, 0, 4.9, 0, 4.9, 4, 7.6, 10, 5.1, 10, 3.75, 6.5, 2.4, 10, -.1, 10, 2.6, 4]],
  Z: [[0, 0, 6.6, 0, 6.6, 2.1, 3, 2.1, 6.6, 7.9, 6.6, 10, .2, 10, 1, 7.9, 3.7, 7.9, 0, 2.1]],
};
const KERN = { VA: -1.7, AV: -1.7, TA: -1.3, AT: -1.3, YP: -.3, LT: -1.2, LY: -1.2, RY: -.5, PA: -.8 }, V = (l) => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(new THREE.Vector2(l[i], l[i + 1])); return o; }, wide = (c) => Math.max(...L[c][0].filter((_, i) => !(i % 2)));
export class Title {
  constructor(cam) {
    const g = (this.g = new THREE.Group()); this.face = lit(new THREE.MeshStandardMaterial({ color: '#fff6ea', roughness: .42, metalness: .1, envMapIntensity: .5, emissive: '#ffe9dc', emissiveIntensity: .2 }), null, 'title'); this.side = lit(new THREE.MeshStandardMaterial({ color: '#5a0a24', roughness: .5, metalness: .3, envMapIntensity: .3, emissive: '#c00c34', emissiveIntensity: .7 }), null, 'title');
    // one word for each line, the last one on the bar
    const words = NAME.toUpperCase().split(' '); this.tall = words.length * 12.6 - 2.6; this.w = 0; this.letters = words.flatMap((word, row) => { let x = 0; return [...word].map((c, i) => { const [o, ...holes] = L[c], s = new THREE.Shape(V(o)); for (const h of holes) s.holes.push(new THREE.Path(V(h).reverse())); x += KERN[word[i - 1] + c] || 0; const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: true, bevelThickness: .28, bevelSize: .24, bevelOffset: -.24, bevelSegments: 1 }), [this.face, this.side]); m.userData.x = x; m.userData.y = (words.length - 1 - row) * 12.6; m.position.set(x, m.userData.y, 0); x += wide(c) + 1.15; this.w = Math.max(this.w, x - 1.15); g.add(m); return m; }); });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1, .26, .4), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .5, .4), fog: false })); bar.position.set(this.w / 2, -1.9, 1); this.bar = bar; g.add(bar); g.visible = false; cam.add(g); this.t = 0; this.p = new THREE.Vector3(); this.warm = new THREE.Color(1, .3, .22); this.k = 0;
  }
  // w and h: what the camera sees at the depth of the title
  size(w, h) { const two = this.tall > 10; this.sc = Math.min(w * (two ? .5 : .64) / this.w, h * (two ? .37 : .3) / this.tall); this.x = -w / 2 + w * .045; this.y = h * .5 - this.sc * this.tall - h * (two ? .06 : .085); }
  update(dt, t, cam) {
    const g = this.g; if (!g.visible) return; this.t += dt; const S = this.sc; g.position.set(this.x, this.y + Math.sin(t * .5) * .3, -60); g.scale.setScalar(S); g.rotation.set(-.05, .2 + Math.sin(t * .31) * .035, 0);
    this.letters.forEach((m, i) => { const k = Math.min(1, Math.max(0, (this.t - i * .05) / .75)), e = (1 - k) ** 4; m.position.set(m.userData.x + e * 30, m.userData.y, e * 70); m.rotation.y = e * 1.6; m.visible = k > 0; });
    const b = Math.min(1, Math.max(0, (this.t - .7) / .5)); this.bar.scale.x = Math.max(.001, this.w * (1 - (1 - b) ** 3)); this.bar.position.x = this.bar.scale.x / 2; cam.updateMatrixWorld(); const p = this.p.set(this.w * (.5 + .5 * Math.sin(t * .4)), -3.5, 5); g.localToWorld(p); shine(p.x, p.y, p.z, 34 * S, this.warm, b * 1.1);
  }
  show(on) { if (on && !this.g.visible) this.t = 0; this.g.visible = on; }
}
