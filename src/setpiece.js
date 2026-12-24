// The special moments of the Great Battles: rings to fly through, siege guns to silence, lances that sweep the lane, tugs that drag a giant down. Methods of Game.
import * as THREE from 'three';
import { V, Q, Y, clamp, damp, rnd, sym, any, segDist, HDR } from './math.js';
import { Gate } from './gates.js';
import { PLAN } from './campaign.js';
import { play } from './audio.js';
import { buzz } from './input.js';
import { FIRE_Y, course } from './land.js';

const a = V(), b = V(), c = V(), n = V(), w = V(), LANCE = HDR(5, .7, .25), THIN = HDR(2.2, .35, .15), CABLE = HDR(.5, 2.6, .7), FIRE = HDR(2.6, 1, .3), SPARK = HDR(3, 1.8, .7), SUN = 900, EU = new THREE.Euler();
const count = (l, f) => { let k = 0; for (const x of l) if (f(x)) k++; return k; };

export const SETPIECES = {
  // ---------------------------------------------------------------- setting the scene
  // Puts a big ship somewhere with a tag, so that a stage can talk about it. o.crew = its guns are awake.
  stand(tag, kind, side, pos, yaw, o = {}) { const S = this.put(kind, side, pos, yaw, { friend: side === 'ally', sail: 0, ...o }); S.tag = tag; if (o.crew) this.man(S); return S; },
  tagged(t) { return this.caps.find((S) => S.tag === t); },
  // Gives a big ship its health: from now on its guns, systems and reactor can be hit.
  man(S) {
    S.foe = {};    S.up = S.domes.length > 0 && !S.bare; S.plan = S.bare ? ['', 0] : PLAN[S.kind] || ['', 0]; S.score = this.scoreOf(S.kind); const k = this.D.part * (1 + this.level * .07) * (S.kind === 'carrier' ? .85 : 1);
    for (const P of S.parts) P.foe = this.partFoe(S, P, k); for (const P of S.guns) this.foes.push(P.foe); return S;
  },
  // ---------------------------------------------------------------- rings to fly through
  gates(list, o = {}) {
    this.clearGates(); const S = o.on ? this.tagged(o.on) : null, P = list.map(([x, y, z]) => S ? V(x, y, z).applyMatrix4(S.g.matrixWorld) : V(x, y, z)); this.rings = P.map((p, i) => { const q = P[i + 1] || p, o2 = P[i - 1] || this.p.pos; a.subVectors(q, p).add(b.subVectors(p, o2).normalize().multiplyScalar(Math.max(1, a.length()))); const G = new Gate(this.scene, p, list[i][3] || 90, a.lengthSq() > 1 ? a : b); G.follow = list[i][4]; return G; }); this.ringI = 0; this.missed = 0; this.rings[0]?.set('next'); this.way = this.rings[0]?.pos || null;
  },
  clearGates() { for (const g of this.rings || []) g.remove(); this.rings = []; this.way = null; },
  stepGates(dt) {
    const p = this.p; for (const g of this.rings) if (g.follow) g.pos.copy(g.follow.pos); for (let i = this.rings.length - 1; i >= 0; i--) if (!this.rings[i].update(dt) && i < this.ringI) this.rings[i].g.visible = false; const g = this.rings[this.ringI]; if (!g) return true;
    a.subVectors(p.pos, g.pos); const along = a.dot(g.dir), side = Math.sqrt(Math.max(0, a.lengthSq() - along * along)), step = p.speed * dt + 4, hit = Math.abs(along) < step + 10 && side < g.r * 1.12, past = along > 60 && side < 620 && a.length() < 900; if (!hit && !past) return false;
    g.set(hit ? 'pass' : 'wait'); this.ringI++; if (hit) { this.score += 150; play('part'); buzz(24); this.fx.wave(p.pos, g.r * .8, SPARK, .4); this.boost = Math.min(1, this.boost + .3); this.G.on_?.(this, this.ringI - 1); } else { this.missed++; play('tick'); } const o = this.rings[this.ringI]; o?.set('next'); this.way = o?.pos || null; if (!o) play('jump'); return !o;
  },
  // A charge dropped inside a ship: it sticks, blinks and waits.
  charge(i) { const p = this.p, at = p.pos.clone().addScaledVector(p.up, -14); (this.marksOn ||= []).push(at); play('lock'); this.fx.light(at, 160, FIRE, 3, .6); this.onEvent('note', i < 3 ? 'First charge set' : 'Second charge set. Get out!'); for (let k = 0; k < 9; k++) this.later(.3 + k * .3, () => { this.fx.light(at, 120, FIRE, 2.4, .18); this.fx.spark(at, 2, SPARK, 30, .3); }, at); },
  // ---------------------------------------------------------------- lances: a thin line warns you, then it burns
  stepLances(dt) {
    const L = this.lances, p = this.p; if (!L || this.dead || this.result) return; if (L.at) {
      const S = L.at; S.t += dt; const hot = S.t > 1.5, end = S.t > 1.5 + L.last; if (end || S.from.dead || S.from.dying) { L.at = null; L.t = rnd(.8, 1.25) * L.every / this.D.fire; return; }
      S.off += S.sweep * dt * (hot ? 1 : .35); a.copy(S.lp).applyMatrix4(S.from.g.matrixWorld); b.copy(S.aim).addScaledVector(S.side, S.off).sub(a).normalize(); c.copy(a).addScaledVector(b, 3600); const k = hot ? Math.min(1, (S.t - 1.5) * 8) * Math.min(1, (1.5 + L.last - S.t) * 6) : 0;
      if (!hot) { this.beams.push({ a: a.clone(), b: c.clone(), w: 1.1 + Math.sin(S.t * 40) * .3, col: THIN, k: .35 + .5 * (S.t / 1.5) }); if (Math.random() < dt * 30) this.fx.spark(a, 2, THIN, 60, .3); return; }
      if (!S.fired) { S.fired = true; play('beam', 1); this.shake = Math.max(this.shake, .35); this.fx.light(a, 400, LANCE, 5, .5); } this.beams.push({ a: a.clone(), b: c.clone(), w: 17 * k, col: LANCE, k: 1 }, { a: a.clone(), b: c.clone(), w: 34 * k, col: FIRE, k: .25 }); for (let i = 0; i < 2; i++) this.lamp?.(a.x + b.x * (400 + i * 500), a.y + b.y * (400 + i * 500), a.z + b.z * (400 + i * 500), 520, LANCE, 1.6);
      const d = segDist(a, c, p.pos); S.hurt = (S.hurt || 0) - dt; if (d < 26 && S.hurt <= 0) { S.hurt = .3; this.hurt(15, false, a); this.shake = Math.max(this.shake, .6); } else if (d < 90) this.shake = Math.max(this.shake, .22); for (const f of [...this.foes]) if (!f.part && !f.T.ace && f.pos && segDist(a, c, f.pos) < 24) this.damage(f, 300 * dt, true); return;
    }
    if ((L.t -= dt) > 0) return; const from = [...this.caps, ...this.herd].filter((S) => S.lance && !S.dead && !S.dying && S.pos.distanceTo(p.pos) < 3000 && S.pos.distanceTo(p.pos) > 260); if (!from.length) { L.t = 1; return; } from.sort((x, y) => this.ahead(y) - this.ahead(x)); const F = from[Math.random() < .7 ? 0 : (Math.random() * from.length) | 0];
    const aim = p.pos.clone().addScaledVector(p.vel, 2.6), side = V().crossVectors(n.subVectors(aim, F.pos).normalize(), Y).normalize(); if (side.dot(p.fwd) < 0) side.negate(); const way = Math.random() < .5 ? 1 : -1; side.addScaledVector(Y, sym(.6)).normalize(); L.at = { from: F, lp: V(...F.lance), aim, side, off: -way * 190, sweep: way * 175, t: 0 }; play('charged'); if (!this.said.lance) { this.said.lance = 1; this.onEvent('note', 'Lance charging. Stay out of the red line'); }
  },
  ahead(S) { a.subVectors(S.pos, this.p.pos); return a.dot(this.p.fwd) / (a.length() + 1); },
  // ---------------------------------------------------------------- the tugs: grapnel cables that drag a crippled ship into the sky below
  tugs(S, k) {
    const F = this.tagged(S.ward), G = this.G; G.ward_ = F; G.sink = 0; G.y0 = F.pos.y; const R = F.info.shield || [120, 100, 380]; for (let i = 0; i < k; i++) this.add('grapnel', (d) => { const t = (i + .5) / k, z = -300 + t * 640, s = i % 2 ? 1 : -1; d.hook = V(s * 40, -30, z); d.hang = V(s * (170 + (i % 3) * 60), -240 - (i % 3) * 70, z + sym(50)); d.pos.copy(F.pos).add(d.hang); d.fwd.copy(d.hang).normalize(); d.up.set(0, 1, 0); }, { must: true });
  },
  stepTugs(dt) {
    const G = this.G, F = G.ward_, l = this.foes.filter((d) => d.type === 'grapnel'); if (!F) return true; G.sink = clamp(G.sink + dt * l.length / (G.of0 ||= l.length || 1) / G.time * (this.D.free ? .4 : 1), 0, 1); F.pos.y = damp(F.pos.y, G.y0 - G.sink * 260, 2, dt); F.g.rotation.z = Math.sin(this.t * .5) * .02 + G.sink * .12; F.sync(); F.mat.userData.u.heat.value = .12 + G.sink * .5;
    for (const d of l) { d.pos.copy(F.pos).add(d.hang); d.obj.position.copy(d.pos); a.copy(d.hook).applyMatrix4(F.g.matrixWorld); let o = a.clone(); for (let i = 1; i <= 6; i++) { const t = i / 6; b.lerpVectors(a, d.pos, t); b.x += Math.sin(t * 9 + this.t * 5) * 5 * Math.sin(t * Math.PI); b.y -= Math.sin(t * Math.PI) * 14; this.beams.push({ a: o, b: b.clone(), w: 2.6, col: CABLE, k: .9 }); o = b.clone(); } }
    if (G.sink > .6 && !G.warned) { G.warned = true; this.onEvent('note', `${F.name} is falling`); play('alarm'); } if (G.sink >= 1 && !this.result) { this.finish('fail'); return false; } return !l.length;
  },
  // ---------------------------------------------------------------- burning air: sparks stream past while a ship falls through the top of the sky
  stepBurn(dt) { const k = this.burn || 0, p = this.p; if (!k || !this.quality && Math.random() < .5) return; for (let i = 0; i < 2; i++) if (Math.random() < dt * 50 * k) { a.copy(p.pos).addScaledVector(p.fwd, rnd(120, 420)).add(b.set(sym(170), sym(110) - 40, sym(170))); this.fx.p(a.x, a.y, a.z, sym(20), rnd(120, 260), sym(20), rnd(.4, 1), 1.4, .3, 1, .5, .18, .9, 2); } for (const S of this.caps) if (S.burning && !S.dead && Math.random() < dt * 26 * k) { this.spot(S, a); if (a.y < S.pos.y) this.fx.p(a.x, a.y, a.z, sym(10), rnd(70, 150), sym(10), rnd(.6, 1.4), 16, 46, 1, .45, .14, .7, 1); } },

  // ---------------------------------------------------------------- the sunshot: one slow, bright bolt, fired by hand between the sails of a turning wheel
  aimShot(dt) {
    const G = this.G, p = this.p; G.load = Math.max(0, G.load - dt); let best = null, bs = 1e9; for (const P of G.pins) { if (P.gone) continue; a.subVectors(P.pos, p.pos); const d = a.length(), s = Math.acos(clamp(a.dot(p.fwd) / d, -1, 1)) + (P === G.pin ? -.12 : 0); if (s < bs) { bs = s; best = P; } } const was = G.go; G.pin = best; if (!best) { G.go = G.ready = false; return; }
    a.subVectors(best.pos, p.pos); G.d = a.length(); G.ang = Math.acos(clamp(a.dot(p.fwd) / G.d, -1, 1)); G.ready = G.d < G.reach && G.d > 150 && G.ang < .3 && -a.dot(best.n) > G.d * .42; if (!G.ready || G.load > 0) G.go = false; else if ((G.look = !G.look)) G.go = best.wheel.clear(p.pos, best.pos, SUN, 4.5); if (G.go && !was) play('tick');
  },
  sunshot() {
    const G = this.G, p = this.p; if (!G.pin || G.ang > .45 || this.dead || this.result) return false; if (G.load > 0) { this.onEvent('nolock', 'The sunshot is charging'); return true; } if (!G.ready) { this.onEvent('nolock', G.d > G.reach ? 'Too far from the pin' : G.d <= 150 ? 'Too close' : 'Line up in front of the wheel'); return true; }
    G.load = G.wait; const from = this.from(0, -1.6, -6).clone(), P = G.pin; G.shots.push({ p: from, a: from.clone(), v: b.subVectors(P.pos, from).normalize().clone(), P, rib: this.fx.ribbon('#ffd27a', 2.4, 1) }); play('rocket'); buzz(50); this.shake = Math.max(this.shake, .3); this.fx.light(from, 120, SPARK, 4, .25); return true;
  },
  stepShot(dt) {
    const G = this.G; this.aimShot(dt); for (let i = G.shots.length - 1; i >= 0; i--) {
      const s = G.shots[i], W = s.P.wheel, step = SUN * dt; let end = 0; for (let k = 0; k < step && !end; k += 6) { s.p.addScaledVector(s.v, Math.min(6, step - k)); if (s.p.distanceTo(s.P.pos) < s.P.r * .7) end = 2; else if (W.gap(s.p.x, s.p.y, s.p.z, n) < 1.5) end = 1; } this.beams.push({ a: s.p.clone().addScaledVector(s.v, -46), b: s.p.clone(), w: 5, col: SPARK, k: 1 }); this.lamp?.(s.p.x, s.p.y, s.p.z, 260, SPARK, 1.8); this.fx.feed(s.rib, s.p, dt, 1); if (!end && s.p.distanceToSquared(s.a) < 4e6) continue; G.shots.splice(i, 1); this.fx.drop(s.rib);
      if (end === 2 && !s.P.gone) this.pinOut(s.P); else if (end === 1) { this.fx.boom(s.p, 1.1); this.fx.spark(s.p, 26, FIRE, 160, .7); play('boom', .7); G.miss = (G.miss || 0) + 1; this.onEvent('note', G.miss < 3 ? 'It hit a sail. Fire when the ring is green' : 'It hit a sail. Fly round and try again'); this.call('miss'); }
    } return G.pins.every((P) => P.gone) && (G.after = (G.after || 0) + dt) > .6;
  },
  pinOut(P) {
    const G = this.G, W = P.wheel; P.gone = true; P.g.visible = false; this.score += 1200; this.fx.boom(P.pos, 3.4 * W.s + 1); this.fx.wave(P.pos, 420 * W.s + 80, SPARK, .9); this.fx.light(P.pos, 900, FIRE, 7, 1); play('boom2'); play('part'); this.shake = Math.max(this.shake, .6); this.slowT = .7; this.slow = .3; buzz([60, 30, 120]); const left = count(G.pins, (x) => !x.gone); if (left) W.w *= 1.28; this.onEvent('kill', { name: 'Wheel pin', pts: 1200, big: true, combo: 1 }); G.pinned?.(this, G.pins.length - left, W);
  },
  // ---------------------------------------------------------------- the wheel that comes after you, down the gorge
  roll(dt, G) {
    const W = this.roller, p = this.p; if (!W || this.dead) return; const dir = W.way, D = (p.pos.z - W.pos.z) * dir - 330; if (this.result) { W.w = 0; return; } const v = clamp(232 + this.level * 6 + (D - 310) * .3, 110, 350) * Math.min(1, G.t / 2.5 + .1), r = 510 * W.s; W.pos.z += dir * v * dt; const z0 = W.pos.z - (this.land?.z0 || 0); W.pos.x = course(z0); W.pos.y = FIRE_Y + 470 * W.s + Math.abs(Math.sin(W.pos.z * .011)) * 14; const s = (course(z0 + 20) - course(z0 - 20)) / 40; W.base.setFromEuler(EU.set(0, Math.PI / 2 + Math.atan(s), 0)); W.w = -dir * v / r;
    G.lead = clamp(D / 900, 0, 1); const near = clamp(1 - D / 700, 0, 1); this.shake = Math.max(this.shake, near * .42); if ((G.rumble = (G.rumble || 0) - dt) <= 0) { G.rumble = .62; play('boom', .25 + near * .6); } const k = this.quality ? 1 : .5;
    for (let i = 0; i < 3; i++) if (Math.random() < dt * 50 * k) { const x = W.pos.x + sym(60); this.fx.p(x, FIRE_Y + 10, W.pos.z + dir * rnd(60, 260), sym(60), rnd(60, 220), dir * rnd(40, 200), rnd(.7, 1.5), 9, 26, 1, .5, .16, .9, 1); this.fx.spark(a.set(W.pos.x + (Math.random() < .5 ? -1 : 1) * 130, rnd(-60, 160), W.pos.z + dir * rnd(100, 300)), 2, FIRE, 130, .8); }
    this.lamp?.(W.pos.x, FIRE_Y + 60, W.pos.z + dir * 260, 620, FIRE, 1.6); if (D < 0 && this.t > (G.bitT || 0)) { G.bitT = this.t + 1.5; W.pos.z -= dir * 330; this.hurt(46, false, W.pos); p.vel.z += dir * 120; this.fx.boom(p.pos, 1.2); play('scrape'); this.onEvent('note', 'The wheel hit you. Faster!'); }
    if (D < 260 && !G.tight) { G.tight = true; this.call('getout_wheel'); } else if (D > 460) G.tight = false;
  },
  // ---------------------------------------------------------------- how the new stages begin, run and read on the screen
  beginGreat(S, G) {
    if (S.run) S.run(this, G); if (S.lances !== undefined) this.lances = S.lances ? { t: 2.5, every: 7, last: 1.5, ...S.lances } : null; if (S.burn !== undefined) this.burn = S.burn;
    this.beginTide(S, G); this.beginIce(S, G);
    if (S.goal === 'gates') { this.gates(typeof S.list === 'function' ? S.list(this) : S.list, S); G.left = S.time; if (S.want) this.spawn(S.pool.slice(0, S.want), { must: false }); }
    if (S.goal === 'parts') { const on = S.on.map((t) => this.tagged(t)).filter(Boolean); G.list = []; for (const C of on) { if (!C.parts[0]?.foe) this.man(C); const l = C.parts.filter((P) => S.type.includes(P.type) && !P.dead && (!S.near || S.near(P))); for (const P of l.slice(0, S.n || 99)) { P.foe.must = true; if (!this.foes.includes(P.foe)) this.foes.push(P.foe); G.list.push(P); } } G.of = G.list.length; if (S.want) this.spawn(S.pool.slice(0, S.want), { must: false }); }
    if (S.goal === 'shot') { Object.assign(G, { pins: this.blocks.filter((x) => x.pin && !x.gone && (!S.of || x.wheel.tag === S.of)), shots: [], load: .8, wait: S.wait || 1.6, reach: S.reach || 1250, d: 9e3, ang: 9 }); G.of = G.pins.length; if (S.want) this.spawn(S.pool.slice(0, S.want), { must: false }); }
    if (S.goal === 'tugs') { this.tugs(S, S.n + (this.D.extra > 1 ? 1 : 0)); if (S.want) this.spawn(S.pool.slice(0, S.want), { must: false }); }
  },
  stepGreat(dt, G) {
    if (G.goal === 'gates') { const ok = this.stepGates(dt); if (G.want) this.feed(G, G.want, G.gap || 9); if (G.left && !this.D.free && !ok && (G.left -= dt) <= 0) { this.finish('late'); return false; } return ok; }
    if (G.goal === 'cable' || G.goal === 'tear') return this.stepTide(dt, G);
    if (G.goal === 'sink' || G.goal === 'guide' || G.goal === 'song') return this.stepIce(dt, G);
    if (G.goal === 'shot') { if (G.want) this.feed(G, G.want, G.gap || 10); return this.stepShot(dt); }
    if (G.goal === 'parts') { if (G.want) this.feed(G, G.want, 11); return G.list.every((P) => P.dead); }
    if (G.goal === 'tugs') { if (G.want) this.feed(G, G.want, 10); return this.stepTugs(dt); }
    return false;
  },
  leftGreat(G) {
    if (G.goal === 'cable' || G.goal === 'tear') return this.leftTide(G);
    if (G.goal === 'sink' || G.goal === 'guide' || G.goal === 'song') return this.leftIce(G);
    if (G.goal === 'shot') return { text: G.text, n: count(G.pins, (P) => P.gone), of: G.of };
    if (G.lead !== undefined) return { text: G.text, n: Math.min(this.ringI, this.rings.length), of: this.rings.length, k: G.lead, ours: true };
    if (G.goal === 'gates') return G.time ? { text: G.text, clock: G.left } : { text: G.text, n: Math.min(this.ringI, this.rings.length), of: this.rings.length };
    if (G.goal === 'parts') return { text: G.text, n: count(G.list, (P) => P.dead), of: G.of };
    if (G.goal === 'tugs') return { text: G.text, left: count(this.foes, (d) => d.type === 'grapnel'), k: 1 - G.sink, name: G.ward_?.name || '', ours: true };
    return null;
  },
};
