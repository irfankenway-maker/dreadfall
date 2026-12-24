// Ships coming apart: wings, tips and fins that break off where you hit, tumble away burning, and what the loss does to the pilot. Methods of Game.
import * as THREE from 'three';
import { V, Q, clamp, rnd, sym } from './math.js';
import { lose, mend, paintMat } from './ships.js';
import { play } from './audio.js';

const a = V(), b = V(), q1 = Q(), q2 = Q(), MAX = 14, STEPS = [.74, .48, .26], HEAT = new THREE.Color(1, .5, .16), COPY = ['uA', 'uB', 'uC', 'fin'];

export const BREAKS = {
  // One piece on its way: its own look, the speed of the ship, and a push outwards.
  piece(ship, k, vel, push = 1) {
    const u = ship.userData, B = u.pcs[k], P = this.bitsPool ||= [], o = P.find((x) => !x.on) || (P.length < MAX ? (P.push({ m: new THREE.Mesh(B.g, paintMat({})), v: V(), ax: V(), on: false }), this.scene.add(P[P.length - 1].m), P[P.length - 1]) : P.reduce((x, y) => (x.t > y.t ? x : y)));
    const S = u.mat.userData.u, D = o.m.material.userData.u; for (const n of COPY) D[n].value.copy(S[n].value); D.pat.value = S.pat.value; D.wear.value = S.wear.value; D.wnd.value.set(B.root[0] - B.mid[0], B.root[1] - B.mid[1], B.root[2] - B.mid[2], 1);
    o.on = true; o.t = 0; o.life = rnd(2.2, 3.6); o.r = B.r; o.w = sym(5) + (Math.random() < .5 ? 3 : -3); o.sm = 0; o.m.geometry = B.g; o.m.visible = true; o.m.castShadow = false; o.m.receiveShadow = true; o.m.scale.setScalar(ship.scale.x); o.m.quaternion.copy(ship.quaternion); a.fromArray(B.mid).multiplyScalar(ship.scale.x).applyQuaternion(ship.quaternion); o.m.position.copy(ship.position).add(a); o.root = b.fromArray(B.root).sub(a.fromArray(B.mid)).multiplyScalar(ship.scale.x).clone();
    a.fromArray(B.mid).setZ(0).applyQuaternion(ship.quaternion).normalize(); o.v.copy(vel).multiplyScalar(rnd(.72, .9)).addScaledVector(a, rnd(16, 34) * push).add(b.set(sym(10), sym(10), sym(10))); o.ax.set(sym(), sym(), sym(.6)).normalize(); return o;
  },
  // A hit that goes deep takes something off, on the side it came in. o = the bolt, if there was one.
  tear(d, o) {
    if (d.part || !d.obj) return; const u = d.obj.userData; if (!u.pcs || d.T.big) return; const f = d.hp / d.max; d.torn ||= 0; if (d.torn >= STEPS.length || f > STEPS[d.torn]) return; while (d.torn < STEPS.length && f <= STEPS[d.torn]) d.torn++;
    let s = Math.random() < .5 ? -1 : 1; if (o?.p) { a.subVectors(o.p, d.pos).applyQuaternion(q1.copy(d.obj.quaternion).invert()); if (Math.abs(a.x) > .3) s = Math.sign(a.x); } const L = s < 0 ? [1, 3, 5, 2, 4] : [2, 4, 5, 1, 3], k = L.find((k) => u.pcs[k] && !(u.lost >> k & 1)); if (!k || u.lost && Math.random() < .25) return; this.rip(d.obj, k, d.vel, d.dist);
    d.jolt = .5 * -s;
  },
  rip(ship, k, vel, dist = 0, push = 1) { for (const j of lose(ship, k)) this.piece(ship, j, vel, push); const u = ship.userData; a.fromArray(u.pcs[k].root).multiplyScalar(ship.scale.x).applyQuaternion(ship.quaternion).add(ship.position); const n = clamp(1.3 - dist / 1100, .3, 1); this.fx.p(a.x, a.y, a.z, vel.x, vel.y, vel.z, .24, 22, 44, 4, 2.1, .8, 1, 2); this.fx.spark(a, Math.round(12 * n), HEAT, 90, .7, .34); this.fx.light(a, 110, HEAT, 3.4, .3); play('tear', n); },
  // Everything that is still on comes off at once.
  shatter(d, n = 5) { if (!d.obj) return; const u = d.obj.userData; if (!u.pcs) return; const L = Object.keys(u.pcs).map(Number).filter((k) => !(u.lost >> k & 1)).sort(() => Math.random() - .5).slice(0, n); for (const k of L) if (!(u.lost >> k & 1)) for (const j of lose(d.obj, k)) this.piece(d.obj, j, d.vel, 1.9); },
  mend(ship) { mend(ship); },
  movePieces(dt) {
    for (const o of this.bitsPool || []) {
      if (!o.on) continue; o.t += dt; const m = o.m, left = o.life - o.t; if (left <= 0 || m.position.distanceToSquared(this.p.pos) > 4e6) { o.on = m.visible = false; if (left <= 0) { this.fx.p(m.position.x, m.position.y, m.position.z, o.v.x, o.v.y, o.v.z, .4, 6, 17, 1, .42, .12, .8, 1); this.fx.spark(m.position, 5, HEAT, 60, .4); } continue; }
      o.v.multiplyScalar(1 - .22 * dt); m.position.addScaledVector(o.v, dt); m.quaternion.premultiply(q2.setFromAxisAngle(o.ax, o.w * dt)); const U = m.material.userData.u; U.wnd.value.w = Math.max(.12, 1 - o.t * .45); U.hot.value = Math.max(0, .5 - o.t * 1.6);
      if ((o.sm -= dt) <= 0) { o.sm = .035; a.copy(o.root).applyQuaternion(m.quaternion).add(m.position); const k = 1 - o.t / o.life; this.fx.p(a.x, a.y, a.z, o.v.x * .3 + sym(4), o.v.y * .3 + sym(4), o.v.z * .3 + sym(4), .6, .9 + 1.1 * k, 3 + 4 * k, .8 * k + .1, .3 * k + .06, .08, .16 + .26 * k, 1); }
    }
  },
  clearPieces() { for (const o of this.bitsPool || []) o.on = o.m.visible = false; },
  // Fire, smoke and sparks from wherever a piece is missing.
  bleed(d, dt) {
    const u = d.obj.userData, f = d.hp / d.max; if (f > .5) return; const at = u.lost && u.pcs ? u.pcs[[3, 4, 1, 2, 5].find((k) => u.lost >> k & 1)]?.root : null, bad = clamp(1 - f / .5, 0, 1); d.sm = (d.sm || 0) - dt; if (d.sm > 0) return; d.sm = .045 - .017 * bad; if (at) a.fromArray(at).multiplyScalar(d.obj.scale.x).applyQuaternion(d.obj.quaternion).add(d.pos); else a.copy(d.pos).addScaledVector(d.fwd, -2); const v = .28;
    this.fx.p(a.x, a.y, a.z, d.vel.x * v + sym(5), d.vel.y * v + sym(5), d.vel.z * v + sym(5), .65 + .5 * bad, 1.3 + 1.2 * bad, 6 + 6 * bad, .62, .24, .07, .2 + .26 * bad, 1); if (Math.random() < .4) this.fx.smoke(a, 3 + 3 * bad, 1.3); if (f < .3 && Math.random() < .16) this.fx.spark(a, 2, HEAT, 60, .4, .24); if (d.dist < 700) this.fx.light(a, 46, HEAT, .9 + rnd(.7) * bad, .07);
  },
  // Your own ship shows its wounds as well, and gets its wing back when the hull is patched.
  scars() { const s = this.ship, u = s.userData, f = this.hull / this.hullMax; if (!u.pcs) return; if (!this.dead && f < .3 && !u.lost && f > 0) { const k = [1, 2].filter((k) => u.pcs[k] && !u.pcs[k].eng.length); if (k.length) this.rip(s, k[(Math.random() * k.length) | 0], this.p.vel, 0, .8); } else if (f > .42 && (u.lost || u.mat.userData.u.wnd.value.w)) mend(s); },
};
