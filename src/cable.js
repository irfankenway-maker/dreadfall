// Flying the skimmer: it hovers over the wet sand, hooks storm buoys with its cable, throws them, and pulls armour off a shell. Also the lightning that falls on the flats, and the wave that chases you. Methods of Game.
import * as THREE from 'three';
import { V, Y, clamp, damp, rnd, sym, HDR } from './math.js';
import { SEA } from './shore.js';
import { VOLT, AMBER } from './gleaner.js';
import { play } from './audio.js';
import { buzz } from './input.js';

const a = V(), b = V(), c = V(), n = V(), up = V(), ROPE = HDR(.9, 1.5, 1.5), HOT = HDR(3.4, 1, .3), TAUT = 210, REACH = 950, STEEL = new THREE.Color();
const count = (l, f) => { let k = 0; for (const x of l) if (f(x)) k++; return k; };

export const TIDE = {
  winch(o) { return o.set(0, -1, 7).applyMatrix4(this.ship.matrixWorld); },
  // How high enemy fighters go: a skimmer cannot follow them up, so they come down.
  get lid() { return this.kind === 'skimmer' ? this.roof - 40 : 620; },
  get skims() { return this.kind === 'skimmer' && this.mode === 'play'; },
  // The boat rides on a cushion of air: near the ground the nose comes up by itself, and it never hurts to touch the water.
  skate(dt) {
    const p = this.p, h = p.pos.y - SEA; if (h < 30 && p.fwd.y < .25) { up.copy(p.fwd); up.y = Math.max(up.y, (30 - h) * .005); this.bend(up.normalize(), (.4 + (30 - h) * .13) * dt); }
    if (h < 34 && p.speed > 70 && !this.dead) { const k = (1 - h / 34) * p.speed / 200; this.skim = Math.max(this.skim, .5); for (const s of [1, -1]) if (Math.random() < dt * 60 * k * (this.quality ? 1 : .5)) { a.set(s * 4.4, -2, 5).applyMatrix4(this.ship.matrixWorld); this.fx.p(a.x, SEA + 1.5, a.z, p.vel.x * .35 + p.rt.x * s * rnd(12, 46), rnd(14, 46) * k, p.vel.z * .35 + p.rt.z * s * rnd(12, 46), rnd(.4, .95), 2, rnd(9, 17), .86, .9, .98, .34, 0); } }
  },
  float() { const p = this.p; if (p.pos.y < SEA + 6.5) { p.pos.y = SEA + 6.5; if (p.vel.y < -30 && this.t > (this.dipT || 0)) { this.dipT = this.t + .4; play('scrape', .3); for (let i = 0; i < 8; i++) this.fx.p(p.pos.x + sym(6), SEA + 2, p.pos.z + sym(6), p.vel.x * .3 + sym(40), rnd(30, 80), p.vel.z * .3 + sym(40), rnd(.4, .9), 4, 20, .86, .9, .98, .4, 0); } p.vel.y = Math.max(0, p.vel.y); } },

  // ---------------------------------------------------------------- the cable
  // Only for the skimmer: a wheel's pin uses the same names, and must be left alone.
  stepCable(dt) {
    const G = this.G; if (!this.skims) return; if (G) { G.pin = null; G.go = G.ready = false; } if (this.dead || this.result) { this.tow?.lose(this); this.tug = null; return; } const p = this.p;
    if (!this.tow && !this.tug && (G?.goal === 'cable' || G?.goal === 'tear')) {
      for (const B of this.buoys) if (B.state === 'float' && B.pos.distanceTo(p.pos) < 125) { this.tow = B; B.state = 'tow'; B.v.copy(p.vel).multiplyScalar(.5); play('part'); buzz(40); this.fx.spark(B.pos, 14, VOLT, 90, .5); this.onEvent('note', 'Buoy hooked'); this.call('hooked'); break; }
      if (!this.tow && this.t > (this.tugT || 0)) for (const M of this.herd) for (const P of M.state === 'shut' ? M.plates : []) if (P.on && !this.tug && P.pos.distanceTo(p.pos) < 150) { this.tug = { P, k: 0, t: 0 }; play('lock'); buzz(50); this.fx.spark(P.pos, 16, AMBER, 90, .5); this.onEvent('note', 'Hooked. Fly away and pull'); }
    }
    this.winch(a); if (this.tow) this.line(a, this.tow.pos, 5, ROPE, .75); if (this.tug) this.stepTug(dt); if ((G?.goal === 'cable' || G?.goal === 'tear') && this.herd.length) this.aimCable(G);
  },
  // The cable as a chain of short lines that sags and swings.
  line(A, B, sag, col, w, shiver = 0) { const o = V().copy(A); let q = o; for (let i = 1; i <= 7; i++) { const t = i / 7, m = Math.sin(t * Math.PI), e = V().lerpVectors(A, B, t); e.y -= m * sag; if (shiver) { e.x += sym(shiver) * m; e.y += sym(shiver) * m; } this.beams.push({ a: q, b: e, w, col, k: .9 }); q = e; } },
  stepTug(dt) {
    const T = this.tug, p = this.p, P = T.P; T.t += dt; b.subVectors(P.pos, a); const L = b.length(); b.divideScalar(L || 1); const pull = -p.vel.dot(b), out = L > TAUT; if (!P.on || T.t > 16 || L > TAUT * 2.2) { this.tug = null; this.tugT = this.t + 1; this.onEvent('note', 'The cable slipped'); play('break'); return; }
    if (out) { p.pos.addScaledVector(b, (L - TAUT) * Math.min(1, dt * 6)); T.k += dt * clamp(pull / 170, 0, 1.5) / 2.1; this.shake = Math.max(this.shake, .16 + T.k * .3); if ((T.s = (T.s || 0) - dt) <= 0) { T.s = .22; play('tick'); buzz(20); } if (Math.random() < dt * 30 * T.k) this.fx.spark(P.pos, 3, AMBER, 130, .5); } else T.k = Math.max(0, T.k - dt * .1);
    this.line(a, P.pos, out ? 1 : 16, STEEL.copy(ROPE).lerp(HOT, T.k).clone(), .8 + T.k * .7, out ? .5 + T.k * 1.6 : 0); if (T.k < 1) return; this.tug = null; this.tugT = this.t + 1.4; P.tear(this, b.negate()); p.speed = Math.max(p.speed, 300); this.boost = 1; buzz([80, 30, 120]); this.call('torn');
  },
  // What the ring on the screen is about: a hook on a plate, a buoy to pick up, or a shell to throw it at.
  aimCable(G) {
    if (!this.tow && !this.tug && this.herd.some((x) => x.state === 'open' && x.pos.distanceTo(this.p.pos) < 2600)) return;   // an open heart comes first
    const p = this.p; G.load = 0; G.wait = 1; G.reach = REACH; const look = (v) => { b.subVectors(v, p.pos); G.d = b.length(); G.ang = Math.acos(clamp(b.dot(p.fwd) / (G.d || 1), -1, 1)); return G.ang * 700 + G.d; }, best = (l, at) => { let m = 1e9, w = null; for (const x of l) { const s = look(at(x)) - (x === G.was ? 90 : 0); if (s < m) { m = s; w = x; } } if (w) { G.was = w; look(G.pin_ = at(w)); G.pin = { pos: G.pin_ }; } return w; };
    if (this.tug) { G.pin = this.tug.P; look(G.pin.pos); G.load = 1 - this.tug.k; G.ready = true; G.word = 'Pull'; return; } const up_ = this.herd.filter((x) => x.state === 'shut'), plates = up_.flatMap((x) => x.plates.filter((P) => P.on)); G.word = '';
    if (plates.length) { best(plates, (x) => x.pos); G.ready = G.d < 400; G.word = G.d < 700 ? 'Hook the ring' : ''; return; } if (!up_.length) return;
    if (this.tow) { const t = best(up_, (x) => x.crown(V())); G.prey = t; G.ready = G.d < REACH && G.d > 110 && G.ang < .5; if (G.ready && (G.look = !G.look)) G.clear = this.sees(p.pos, G.pin.pos, 90 * t.s); G.go = G.ready && G.ang < .24 && G.clear; G.word = G.go ? 'Throw' : G.d > REACH ? '' : G.d < 110 ? 'Too close' : 'Line up'; if (G.go && !this.wasGo) play('tick'); this.wasGo = G.go; return; }
    if (best(this.buoys.filter((x) => x.state === 'float'), (x) => x.pos)) { G.ready = G.d < 500; G.word = G.d < 700 ? 'Hook the buoy' : ''; }
  },
  cast() {
    const G = this.G, p = this.p, B = this.tow; if (!B) { this.onEvent('nolock', this.tug ? 'Fly away to pull' : 'No buoy on the cable'); return; } this.tow = null; B.state = 'fly'; B.life = 2.7; B.aim = G?.pin && G.prey && G.ready ? G.prey : null; if (B.aim) b.subVectors(G.pin.pos, B.pos).normalize(); else b.copy(p.fwd); B.v.copy(b).multiplyScalar(G?.go ? 440 : 330).addScaledVector(p.vel, G?.go ? .1 : .5); B.v.y += G?.go ? 26 : 50; if (B.aim && !G.go && Math.random() < .5) B.aim = null; play('rocket'); buzz(50); this.shake = Math.max(this.shake, .22); this.fx.light(B.pos, 160, VOLT, 4, .3); this.fx.spark(B.pos, 12, VOLT, 120, .5);
  },

  // ---------------------------------------------------------------- lightning looks for you: a ring of light on the water, then the bolt
  stepStorm(dt) {
    const S = this.storm, p = this.p; if (!S) return; if (!S.at) { if ((S.t = (S.t ?? 4) - dt) > 0 || this.dead || this.result) return; a.copy(p.pos).addScaledVector(p.vel, 1.75); S.at = V(a.x + sym(90), SEA + 1, a.z + sym(90)); S.k = 0; play('charged'); return; }
    S.k += dt; const T = 1.35, A = S.at, hot = S.k > T; if (!hot) { const r = 62 * (1.25 - .25 * S.k / T); let o = null; for (let i = 0; i <= 18; i++) { const t = i / 18 * 6.2832 + this.t, e = V(A.x + Math.cos(t) * r, A.y + 1, A.z + Math.sin(t) * r); if (o) this.beams.push({ a: o, b: e, w: .8 + S.k * .6, col: VOLT, k: .35 + S.k * .5 }); o = e; } if (Math.random() < dt * 40) this.fx.p(A.x + sym(50), A.y, A.z + sym(50), 0, rnd(40, 130), 0, rnd(.4, .8), 2.4, .5, .5, 1.6, 3, .9, 2); this.lamp?.(A.x, A.y + 20, A.z, 130, VOLT, .4 + S.k * .6); return; }
    if (!S.hit) { S.hit = true; S.path = []; let x = A.x + sym(260), z = A.z + sym(260), y = 900; while (y > SEA + 60) { S.path.push(V(x, y, z)); const k = (y - SEA) / 1000; x += (A.x - x) * .22 + sym(60) * k; z += (A.z - z) * .22 + sym(60) * k; y -= rnd(60, 110); } S.path.push(A.clone()); const d = p.pos.distanceTo(A); play('boom2', clamp(1.3 - d / 1400, .25, 1)); this.fx.light(V(A.x, A.y + 60, A.z), 900, VOLT, 7, .35); this.fx.spark(A, 30, VOLT, 240, .8); this.fx.wave(A, 150, VOLT, .5); this.shake = Math.max(this.shake, clamp(.8 - d / 900, 0, .7)); for (let i = 0; i < 14; i++) this.fx.p(A.x + sym(30), SEA + 4, A.z + sym(30), sym(60), rnd(60, 190), sym(60), rnd(.6, 1.3), 10, 44, .8, .86, .96, .45, 0); if (Math.hypot(p.pos.x - A.x, p.pos.z - A.z) < 58 && !this.dead && !this.result) this.hurt(24, false, A); }
    const e = 1 - (S.k - T) / .32; for (let i = 1; i < S.path.length; i++) this.beams.push({ a: S.path[i - 1], b: S.path[i], w: 5 * e * (Math.random() * .5 + .6), col: VOLT, k: e * 1.3 }); if (e <= 0) { S.at = S.path = null; S.hit = false; S.t = S.every * rnd(.6, 1.35) / this.D.fire; }
  },
  // ---------------------------------------------------------------- goals
  beginTide(S, G) {
    if (S.storm !== undefined) this.storm = S.storm ? { every: S.storm } : null; if (S.goal === 'cable' || S.goal === 'tear') { G.list = this.herd.filter((x) => x.state !== 'dead' && (!S.of || x.tag === S.of)); for (const M of G.list) M.wake(this); G.of = S.goal === 'tear' ? G.list.reduce((k, x) => k + x.plates.length, 0) : G.list.length; if (S.want) this.spawn(S.pool.slice(0, S.want), { must: false }); }
  },
  stepTide(dt, G) { if (G.want) this.feed(G, G.want, G.gap || 10); return G.goal === 'tear' ? !G.list.some((x) => x.plates.some((P) => P.on)) : G.list.every((x) => x.state === 'dead' && x.gone > 1.6); },
  leftTide(G) {
    if (G.goal === 'tear') return { text: G.text, n: G.list.reduce((k, x) => k + count(x.plates, (P) => !P.on), 0), of: G.of }; const B = G.of === 1 && G.list[0]; if (B) return { text: G.text, k: B.heart ? Math.max(0, B.heart.hp / B.heart.max) : 1, name: B.name }; return { text: G.text, n: count(G.list, (x) => x.state === 'dead'), of: G.of };
  },
};
