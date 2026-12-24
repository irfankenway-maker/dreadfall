// The special moments of the Great Battles: rings to fly through, siege guns to silence, lances that sweep the lane, tugs that drag a giant down. Methods of Game.
import * as THREE from 'three';
import { V, Q, Y, clamp, damp, rnd, sym, any, segDist, HDR } from './math.js';
import { Gate } from './gates.js';
import { PLAN } from './campaign.js';
import { play } from './audio.js';
import { buzz } from './input.js';

const a = V(), b = V(), c = V(), n = V(), w = V(), LANCE = HDR(5, .7, .25), THIN = HDR(2.2, .35, .15), CABLE = HDR(.5, 2.6, .7), FIRE = HDR(2.6, 1, .3), SPARK = HDR(3, 1.8, .7);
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
    this.clearGates(); const S = o.on ? this.tagged(o.on) : null, P = list.map(([x, y, z]) => S ? V(x, y, z).applyMatrix4(S.g.matrixWorld) : V(x, y, z)); this.rings = P.map((p, i) => { const q = P[i + 1] || p, o2 = P[i - 1] || this.p.pos; a.subVectors(q, p).add(b.subVectors(p, o2).normalize().multiplyScalar(Math.max(1, a.length()))); return new Gate(this.scene, p, list[i][3] || 90, a.lengthSq() > 1 ? a : b); }); this.ringI = 0; this.missed = 0; this.rings[0]?.set('next'); this.way = this.rings[0]?.pos || null;
  },
  clearGates() { for (const g of this.rings || []) g.remove(); this.rings = []; this.way = null; },
  stepGates(dt) {
    const p = this.p; for (let i = this.rings.length - 1; i >= 0; i--) if (!this.rings[i].update(dt) && i < this.ringI) this.rings[i].g.visible = false; const g = this.rings[this.ringI]; if (!g) return true;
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
    if ((L.t -= dt) > 0) return; const from = this.caps.filter((S) => S.lance && !S.dead && !S.dying && S.pos.distanceTo(p.pos) < 3000 && S.pos.distanceTo(p.pos) > 260); if (!from.length) { L.t = 1; return; } from.sort((x, y) => this.ahead(y) - this.ahead(x)); const F = from[Math.random() < .7 ? 0 : (Math.random() * from.length) | 0];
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

  // ---------------------------------------------------------------- how the new stages begin, run and read on the screen
  beginGreat(S, G) {
    if (S.run) S.run(this, G); if (S.lances !== undefined) this.lances = S.lances ? { t: 2.5, every: 7, last: 1.5, ...S.lances } : null; if (S.burn !== undefined) this.burn = S.burn;
    if (S.goal === 'gates') { this.gates(typeof S.list === 'function' ? S.list(this) : S.list, S); G.left = S.time; if (S.want) this.spawn(S.pool.slice(0, S.want), { must: false }); }
    if (S.goal === 'parts') { const on = S.on.map((t) => this.tagged(t)).filter(Boolean); G.list = []; for (const C of on) { if (!C.parts[0]?.foe) this.man(C); const l = C.parts.filter((P) => S.type.includes(P.type) && !P.dead && (!S.near || S.near(P))); for (const P of l.slice(0, S.n || 99)) { P.foe.must = true; if (!this.foes.includes(P.foe)) this.foes.push(P.foe); G.list.push(P); } } G.of = G.list.length; if (S.want) this.spawn(S.pool.slice(0, S.want), { must: false }); }
    if (S.goal === 'tugs') { this.tugs(S, S.n + (this.D.extra > 1 ? 1 : 0)); if (S.want) this.spawn(S.pool.slice(0, S.want), { must: false }); }
  },
  stepGreat(dt, G) {
    if (G.goal === 'gates') { const ok = this.stepGates(dt); if (G.want) this.feed(G, G.want, G.gap || 9); if (G.left && !this.D.free && !ok && (G.left -= dt) <= 0) { this.finish('late'); return false; } return ok; }
    if (G.goal === 'parts') { if (G.want) this.feed(G, G.want, 11); return G.list.every((P) => P.dead); }
    if (G.goal === 'tugs') { if (G.want) this.feed(G, G.want, 10); return this.stepTugs(dt); }
    return false;
  },
  leftGreat(G) {
    if (G.goal === 'gates') return G.time ? { text: G.text, clock: G.left } : { text: G.text, n: Math.min(this.ringI, this.rings.length), of: this.rings.length };
    if (G.goal === 'parts') return { text: G.text, n: count(G.list, (P) => P.dead), of: G.of };
    if (G.goal === 'tugs') return { text: G.text, left: count(this.foes, (d) => d.type === 'grapnel'), k: 1 - G.sink, name: G.ward_?.name || '', ours: true };
    return null;
  },
};
