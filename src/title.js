// The name of the game, as real metal letters in space. Whatever flies past lights them up.
import * as THREE from 'three';
import { lit, shine } from './light.js';
import { NAME } from './data.js';
import { LETTERS as L } from './letters.js';
const KERN = { OV: -1.3, VA: -2.6, RE: .2 }, V = (l) => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(new THREE.Vector2(l[i], l[i + 1])); return o; }, wide = (c) => Math.max(...L[c][0].filter((_, i) => !(i % 2)));
export class Title {
  constructor(cam) {
    const g = (this.g = new THREE.Group()); this.face = lit(new THREE.MeshStandardMaterial({ color: '#fff6ea', roughness: .42, metalness: .1, envMapIntensity: .5, emissive: '#ffe9dc', emissiveIntensity: .2 }), null, 'title'); this.side = lit(new THREE.MeshStandardMaterial({ color: '#5a0a24', roughness: .5, metalness: .3, envMapIntensity: .3, emissive: '#c00c34', emissiveIntensity: .7 }), null, 'title');
    // one word for each line, the last one on the bar
    const words = NAME.toUpperCase().split(' '); this.tall = words.length * 12.6 - 2.6; this.w = 0; this.letters = words.flatMap((word, row) => { let x = 0; return [...word].map((c, i) => { const [o, ...holes] = L[c], s = new THREE.Shape(V(o)); for (const h of holes) s.holes.push(new THREE.Path(V(h).reverse())); x += KERN[word[i - 1] + c] || 0; const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: true, bevelThickness: .28, bevelSize: .26, bevelOffset: .02, bevelSegments: 2 }), [this.face, this.side]); m.userData.x = x; m.userData.y = (words.length - 1 - row) * 12.6; m.position.set(x, m.userData.y, 0); x += wide(c) + 1.15; this.w = Math.max(this.w, x - 1.15); g.add(m); return m; }); });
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
