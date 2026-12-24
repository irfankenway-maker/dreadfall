// The battle itself: where the big ships are, how they come apart, and what you have to do. Methods of Game.
import * as THREE from 'three';
import { V, Q, Y, clamp, damp, rnd, sym, face, any, HDR } from './math.js';
import { TYPES, PLAN, SHIPNAME } from './campaign.js';
import { Capital } from './capital.js';
import { Block, derelict, makeOurs } from './props.js';
import { animate } from './ships.js';
import { rng } from './geo.js';
import { play } from './audio.js';
import { buzz } from './input.js';
import { Rise } from './gleaner.js';
import { Armada } from './armada.js';

const a = V(), b = V(), c = V(), w = V(), q1 = Q(), eu = new THREE.Euler(), FIRE = HDR(2.4, 1.1, .35), BLUE = HDR(.5, 1.1, 3), GREEN = HDR(.5, 2.4, .7);
const SIZE = { bastion: 390, vigil: 420, crown: 860, collar: 260, cistern: 260, basket: 460, corvette: 110, frigate: 205, hulk: 240, carrier: 330, dreadnought: 560, station: 480, titan: 900, spool: 300, spindle: 540, loom: 2400, mangle: 300, press: 720 }, SCORE = { bastion: 3600, crown: 9000, collar: 1200, cistern: 2200, basket: 5200, corvette: 800, frigate: 1500, hulk: 1800, carrier: 3000, dreadnought: 4500, station: 4500, titan: 7000, spool: 1400, spindle: 5000, loom: 12000, mangle: 2600, press: 9000 }, LAST = { bastion: 4, vigil: 5, crown: 7.5, collar: 2.4, cistern: 2.8, basket: 6, corvette: 1.7, frigate: 2.6, hulk: 2.6, dreadnought: 5, carrier: 6, station: 5.5, titan: 6, spool: 2.4, spindle: 6, loom: 8, mangle: 7, press: 11 };
const BIGPOS = { bastion: [0, 0, -700, 1.9], crown: [0, -40, -900, 2.7], basket: [0, 310, -760, 2.5], dreadnought: [0, -30, -760, 2.45], carrier: [0, 20, -520, 2.86], station: [0, -20, -640, 0], titan: [0, -90, -900, 2.62] }, PARTSCORE = { battery: 260, light: 60, heavy: 160, flak: 50, launcher: 120, dome: 500, drum: 500, node: 500, engine: 400, bridge: 600, hangar: 500, reactor: 0 };
const SLOT = [[0, 40, -700, 2.2], [-1150, 120, -100, 1.1], [1150, -100, -300, -2.1]], YARD = [[0, 60, -700, 1.4], [60, 430, 120, 1.9], [-60, -390, -160, -1.2]], HEARTH = [-430, -165, 1330], PATH = 860, isBig = (k) => !!BIGPOS[k];
const DOCKS = [[-760, 0, -330, .35], [760, -50, -240, -.4], [-560, 90, -1330, 1.15], [640, 30, -1300, -1]], DEAD = [['dreadnought', -1250, -260, -1250, .5, .8, .35], ['frigate', 1050, 170, -980, 1.2, 2.2, .3], ['corvette', 560, -190, 260, .4, 1.1, 2], ['frigate', -640, 260, 420, -.7, -.6, 1.1]];
const count = (l, f) => { let n = 0; for (const x of l) if (f(x)) n++; return n; };
const GREATS = new Set(['gates', 'parts', 'tugs', 'shot', 'cable', 'tear', 'sink', 'guide', 'song', 'dive', 'walls']);
export const isSystem = (p) => ['engine', 'bridge', 'hangar'].includes(p.type);

export const STAGES = {
  // ---------------------------------------------------------------- the place
  // Which spots have to stay free of rocks: around you, around every ship that will be there, and along the freighter's road.
  layout(m) {
    if (m.keep) return m.keep;
    const keep = [[0, 40, 1750, 260], [HEARTH[0], HEARTH[1], HEARTH[2], 390]], kinds = m.stages.flatMap((s) => s.ships || []), slots = m.place === 'yard' ? YARD : SLOT; for (const k of kinds) if (isBig(k)) keep.push([...BIGPOS[k].slice(0, 3), SIZE[k] + 70]); if (kinds.some((k) => !isBig(k))) for (const s of slots) keep.push([...s.slice(0, 3), 270]);
    if (m.stages.some((s) => s.goal === 'escort')) for (let i = 0; i < 12; i++) keep.push([Math.sin(i * .5236) * PATH, 0, Math.cos(i * .5236) * PATH, 230]); if (m.place === 'yard') for (const d of DOCKS) keep.push([...d.slice(0, 3), 420]); if (m.place === 'wrecks') for (const d of DEAD) keep.push([d[1], d[2], d[3], (SIZE[d[0]] || 200) * .8]); return keep;
  },
  furnish(m) {
    if (m.furnish) return m.furnish(this);
    if (m.place === 'yard') for (const [x, y, z, yaw] of DOCKS) { const d = new Block('dock', V(x, y, z), yaw, 0); this.scene.add(d.g); this.blocks.push(d); }
    if (m.place === 'wrecks') for (const [kind, x, y, z, ...rot] of this.quality ? DEAD : DEAD.slice(0, 3)) { if (m.stages.some((s) => (s.ships || []).some((k) => isBig(k)) && kind === 'dreadnought')) continue; const d = derelict(kind, V(x, y, z), rot); this.scene.add(d.g); this.blocks.push(d); }
  },
  // ---------------------------------------------------------------- the two fleets around you
  put(kind, side, pos, yaw, o = {}) { const S = new Capital(kind, { side, name: o.name }); S.g.quaternion.setFromEuler(eu.set(o.pitch || 0, yaw, o.roll || 0, 'YXZ')); S.place(V(...pos)); Object.assign(S, o); S.fires = []; this.scene.add(S.g); S.vel.set(0, 0, -(o.sail ?? (isBig(kind) ? 3 : 5))).applyQuaternion(S.quat); if (kind === 'station') S.vel.set(0, 0, 0); this.caps.push(S); return S; },
  fleet(m, menu) {
    this.duels = []; const r = rng((m.seed || 3) * 7 + 5), clan = m.stages.length && m.stages.every((s) => (s.foes || []).concat(s.pool || []).every((t) => TYPES[t].of === 'clan') && !(s.ships || []).some((k) => k !== 'hulk')), q = this.quality; this.hearth = this.put('hearth', 'ally', HEARTH, .12, { friend: true, far: true, sail: 0, name: 'Hearth' });
    if (menu) { const e = [this.put('dreadnought', 'foe', [-620, 90, 3150], 2.2, { far: true }), this.put('frigate', 'foe', [560, 330, 3500], 2.5, { far: true })]; const o = this.put('beacon', 'ally', [330, -160, 2380], -.7, { friend: true, far: true }); this.duel(this.hearth, e[0]); this.duel(o, e[1]); if (q) this.duel(o, e[0]); return; }
    if (clan || m.stages.some((s) => s.goal === 'raid')) return;   // all around the place where you fight the two fleets shell each other
    new Armada(this, { n: 22, clouds: [2, 4, 6][q], side: r() < .5 ? -1 : 1, seed: (m.seed || 3) + 11, keep: [this.hearth], flak: 0 });
  },
  duel(A, B) { this.duels.push({ a: A, b: B, t: rnd(2), n: 0, way: Math.random() < .5 }); },
  minefield(n) { for (let i = 0; i < n; i++) this.add('mine', (d) => { for (let k = 0; k < 30; k++) { d.pos.set(sym(1500), sym(340), rnd(-1700, 1250)); if (d.pos.distanceTo(this.p.pos) > 420 && this.gapAt(d.pos, null) > 60) break; } }, { must: false }); },

  // ---------------------------------------------------------------- one stage after the other
  nextStage() {
    const m = this.mission, S = m.stages[++this.si]; if (!S) return this.win(); const first = this.si === 0, G = (this.G = { ...S, t: 0, more: 0, wave: 0, queue: [], done: false }), D = this.D; this.need = 0; this.nextT = 0; if (S.check && this.run?.great && !(this.run.at >= this.si)) { this.run.at = this.si; this.onEvent('half'); }
    if (!first) { this.patch(S.mend || .16); this.sh = this.shMax; if (!this.D.free) { this.msl += Math.ceil(this.J.msl * .22); this.sp = Math.min(this.spMax, this.sp + Math.ceil(this.spMax * .34)); } } const extra = D.extra && this.mission.kind ? D.extra : D.extra ? Math.max(0, D.extra - (this.si === 0 && m.id === 's1' ? 1 : 0)) : 0, foes = [...(S.foes || [])]; if (S.goal === 'air') for (let i = 0; i < extra; i++) foes.push(any(S.foes.filter((t) => !TYPES[t].ace)));
    this.onEvent('wave', { text: S.text, n: this.si + 1, of: m.stages.length }); if (S.say) this.onEvent('radio', S.say); else if (!first) this.call('stage_' + S.goal);
    const ships = S.ships || []; G.ships = this.caps.filter((x) => !x.far && !x.dead && !x.friend && !x.bare && x.foe); ships.forEach((k, i) => { if (first || S.goal === 'air') { G.ships.push(this.enemyShip(k, i, true)); } else this.after(i * 1.1 + .7, () => G.ships.push(this.enemyShip(k, i))); G.due = (G.due || 0) + (first ? 0 : 1); });
    if (S.goal === 'air' || S.goal === 'ace') { const now = Math.min(foes.length, S.goal === 'ace' ? 9 : 4); if (foes.length) this.spawn(foes.slice(0, now), G.how = (t) => ({ must: S.must ? S.must.includes(t) : true, prey: !!S.prey?.includes(t) })); G.queue = foes.slice(now); }
    if (S.goal === 'ship') { if (foes.length) this.spawn(foes.slice(0, 4), { must: false }); G.pool = S.foes || []; G.want = Math.min(6, 2 + extra + (this.level > 3)); for (const s of G.ships) this.phase(s); }
    if (S.goal === 'escort') { this.friend = this.convoy(S.hp); this.friend.name = S.name || 'Marigold'; G.left = S.time; this.spawn(S.pool.slice(0, S.want), (t, i) => ({ must: false, prey: i !== 1 })); G.want = S.want + (extra > 1); }
    if (S.goal === 'defend') { G.home = V(HEARTH[0], HEARTH[1] + 20, HEARTH[2] - 60); G.hits = 0; G.salvoT = 3.5; G.shot = 0; if (S.want) this.spawn(S.pool.slice(0, S.want), { must: false }); }
    if (S.goal === 'hold') { G.left = S.time; G.want = S.want + (extra > 0); this.spawn(S.pool.slice(0, S.want), { must: false }); }
    if (S.goal === 'chase') { const pos = V(); this.add('courier', (d) => { d.pos.copy(this.p.pos).addScaledVector(this.p.fwd, 820).add(a.set(sym(160), 60, 0)); d.fwd.copy(this.p.fwd); d.up.set(0, 1, 0); d.wp.copy(d.pos); }, { must: true }); this.spawn(foes.filter((t) => t !== 'courier'), { must: false }); G.pos = pos; }
    if (S.goal === 'defend' && S.ward) { const H = this.tagged(S.ward); G.home = H.pos; G.ship_ = H; }
    this.beginGreat(S, G);
    if (S.goal === 'raid') { this.depots(S); this.spawn(foes, { must: false }); G.want = 3 + extra; }
  },
  after(t, f) { (this.soon ||= []).push({ t, f, at: null }); },
  // Fuel depots inside and between the docks, with sentry guns watching over them.
  depots(S) {
    const B = this.blocks.length ? this.blocks : null, spots = [], guns = []; if (B) for (const d of B) { spots.push(d.at(0, 0, -90, V()), d.at(0, 0, 110, V())); guns.push(d.at(0, 150, 0, V()), d.at(0, -140, 60, V())); } else for (let i = 0; i < 8; i++) { const p = V(Math.sin(i * .8) * 700, sym(120), -500 + Math.cos(i * .8) * 700); spots.push(p); guns.push(p.clone().add(a.set(0, 90, 0))); }
    const mix = (l) => l.map((x, i) => [((i * 3) % l.length) + i * .01, x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); mix(spots).slice(0, S.pods).forEach((s) => this.add('pod', (d) => { d.pos.copy(s); d.fwd.set(sym(), 0, sym()).normalize(); }, { must: true })); mix(guns).slice(0, S.guns).forEach((s) => this.add('sentry', (d) => d.pos.copy(s), { must: false }));
  },
  convoy(hp) { const obj = makeOurs('barge'); this.scene.add(obj); const f = { obj, hp: hp * (this.D.free ? 3 : 1), max: hp * (this.D.free ? 3 : 1), pos: V(0, 0, PATH), vel: V(1, 0, 0), fwd: V(1, 0, 0), an: 0, name: 'Marigold', T: { r: 30 } }; f.rib = this.fx.ribbon('#ffd8a0', 1.2, .6); return f; },
  hitFriend(x) { const f = this.friend; if (!f || f.hp <= 0 || this.result) return; const was = f.hp / f.max; f.hp -= x * .8 * (this.D.own ?? this.D.hurt) * (1 + this.level * .04); f.hit = this.t; const k = f.hp / f.max; for (const s of [.7, .4, .2]) if (was > s && k <= s) this.call((f.still ? 'town_' : 'friend_') + s * 100); if (f.hp <= 0) { this.fx.boom(f.pos, 3.4); play('boom2'); f.obj.visible = false; this.shake = Math.max(this.shake, .5); this.finish('fail'); } else if (f.still && this.t > (f.boomT || 0)) { f.boomT = this.t + .5; this.fx.boom(a.set(f.pos.x + sym(170), f.pos.y - 100, f.pos.z + sym(120) + 60), rnd(.8, 1.5)); play('boom', .5); } },
  sail(dt) { const f = this.friend; if (!f || f.still) return; if (f.gone > 0) { f.gone += dt; f.vel.multiplyScalar(1 + dt * 5); f.pos.addScaledVector(f.vel, dt); f.obj.position.copy(f.pos); f.obj.visible = f.gone < .8; return; } if (f.hp <= 0) return; f.an += dt * 54 / PATH; a.set(Math.sin(f.an) * PATH, Math.sin(f.an * 2) * 60, Math.cos(f.an) * PATH); f.vel.subVectors(a, f.pos).divideScalar(Math.max(dt, .001)); if (f.vel.lengthSq() > 1e5) f.vel.setLength(54); f.pos.copy(a); f.fwd.copy(f.vel).normalize(); face(q1, f.fwd, Y); f.obj.quaternion.slerp(q1, 1 - Math.exp(-3 * dt)); f.obj.position.copy(f.pos); animate(f.obj, .8, 0, dt, this.t); this.fx.feed(f.rib, a.copy(f.pos).addScaledVector(f.fwd, -34), dt, .7); if (f.hp < f.max * .5 && Math.random() < dt * 14) this.fx.p(f.pos.x + sym(8), f.pos.y + 6, f.pos.z + sym(8), sym(6), sym(6), sym(6), 1.4, 5, 18, 1, .4, .12, .7, 1); },

  // ---------------------------------------------------------------- big enemy ships
  enemyShip(kind, i, there) {
    const p = this.p, big = isBig(kind), slots = this.space?.place === 'yard' ? YARD : SLOT; let at; if (big) at = [...BIGPOS[kind]]; else { const free = slots.filter((s) => !this.caps.some((x) => !x.far && !x.dead && Math.hypot(x.pos.x - s[0], x.pos.y - s[1], x.pos.z - s[2]) < 300)), sc = (s) => { b.set(s[0], s[1], s[2]).sub(p.pos); const L = b.length(); return (L < 520 ? 9 : 0) - b.dot(p.fwd) / L + (this.opening ? i * .01 : 0); }; at = [...(free.length ? free : slots).sort((x, y) => sc(x) - sc(y))[0]]; }
    const S = this.put(kind, kind === 'hulk' ? 'raider' : 'foe', at.slice(0, 3), at[3] + (big ? 0 : sym(.3)), { name: SHIPNAME[kind] }), room = S.r * .8 + 240; if (!there) { a.subVectors(S.pos, p.pos); const L = a.length(); if (L < room) S.place(b.copy(S.pos).addScaledVector(L > 1 ? a.divideScalar(L) : a.set(0, -1, 0), room - L)); }
    S.up = kind === 'station' || S.domes.length > 0; S.plan = PLAN[kind]; S.score = SCORE[kind]; S.foe = {}; if (kind === 'titan') S.name = 'Nightfall'; if (kind === 'crown') S.name = 'Iron Coronal'; if (kind === 'station') S.name = 'The Snuffer'; const k = this.D.part * (1 + this.level * .07) * (kind === 'carrier' ? .85 : 1);
    for (const P of S.parts) P.foe = this.partFoe(S, P, k); for (const P of S.guns) this.foes.push(P.foe); if (this.G?.dim) S.guns.forEach((P, j) => { if (j % 2) { this.drop(P); S.kill(P); } }); this.phase(S);
    if (this.hearth) this.duel(this.hearth, S); if (!there) { S.arr = { t: 0, to: S.pos.clone(), f: a.set(0, 0, -1).applyQuaternion(S.quat).clone() }; S.g.visible = false; } return S;
  },
  partFoe(S, P, k) { const T = { name: P.name, r: P.r + (P.gun ? 5 : 3), score: PARTSCORE[P.type] }; return { type: P.type, T, part: true, big: !P.gun, gunner: P.gun, p: P, ship: S, pos: P.wp, vel: S.vel, hp: P.hp * k, max: P.hp * k, sh: 0, must: false, hurt: 0, jam: 0, gun: rnd(1, 3), burst: 0, dist: 999, ang: 9, turned: 0, wp: P.wp, out: (o) => o.copy(P.ln).applyQuaternion(S.quat) }; },
  scoreOf(kind) { return SCORE[kind] || 1000; },
  // What can be hurt on a ship now, and what has to be: the shield, then its systems, then the reactor.
  phase(S) {
    if (S.dying || S.dead) return; const goal = this.G?.goal === 'ship', on = (P, must) => { const f = P.foe; if (P.dead) return; f.must = must && goal; if (!this.foes.includes(f)) this.foes.push(f); }, station = S.kind === 'station', shield = S.up ? S.domes.filter((P) => !P.dead && (!station || P.type === 'node')) : [];
    if (goal && this.mission.great && S.core?.locked) this.time = Math.max(this.time, 90);   // a long battle is never lost to the clock while the ship is still coming apart
    if (S.up && !shield.length) { S.up = false; for (const P of S.domes) if (!P.dead) { this.drop(P); S.kill(P); this.fx.boom(P.wp, 1.4); } if (S.sh) { S.sh.visible = true; S.sh.material.uniforms.all.value = 1; } this.fx.ion(S.pos, Math.min(7, S.r / 60)); play('shieldfall'); this.shake = Math.max(this.shake, .4); if (goal) { this.onEvent('phase', { ship: S, text: 'Shield down' }); this.call('shielddown', { ship: S }); } }
    if (S.up) { S.step = 0; for (const P of shield) on(P, true); return; } const [re, n] = S.plan, sys = S.parts.filter((P) => isSystem(P) && new RegExp(`^(${re || 'x'})$`).test(P.type)), broken = count(sys, (P) => P.dead), want = Math.min(n, sys.length); S.sys = [broken, want];
    if (broken < want) { S.step = 1; for (const P of S.parts) if (isSystem(P)) on(P, sys.includes(P)); return; } for (const P of S.parts) if (isSystem(P) && !P.dead) on(P, false);
    if (S.core && S.core.locked) { S.open(); if (goal) { if (this.mission.great) this.time = Math.max(this.time, 140); this.onEvent('phase', { ship: S, text: 'Reactor open', core: true }); if (this.G.core && !this.G.told) { this.G.told = true; this.onEvent('radio', this.G.core); } else this.call('core', { ship: S }); play('charged'); } } S.step = 2; if (S.core) on(S.core, true);
  },
  drop(P) { const i = this.foes.indexOf(P.foe); if (i >= 0) this.foes.splice(i, 1); P.foe.gone = true; },
  // A piece of a ship was shot off.
  broken(d, ally) {
    const S = d.ship, P = d.p, near = clamp(1.3 - d.dist / 2400, .2, 1), k = { battery: 2.3, light: .8, flak: .7, launcher: 1.1, heavy: 1.7, dome: 2.6, drum: 2.4, node: 2.6, engine: 3, bridge: 2.8, hangar: 2.8, reactor: 4 }[P.type] * (S.r > 400 ? 1.15 : 1); S.kill(P); this.fx.boom(P.wp, k); if (P.type === 'drum') new Rise(this, P.wp.clone(), this.quality ? 110 : 50, 110, 1.4); play(k > 2 ? 'boom2' : 'boom', near); this.shake = Math.max(this.shake, near * Math.min(.7, k * .2)); if (k > 1.5) { S.fires.push({ p: P.lp.clone(), n: P.ln.clone(), r: Math.min(P.r, 26), t: 0 }); this.slowT = Math.max(this.slowT, ally ? 0 : .12); } S.lastHit = this.t; const u = S.mat.userData.u; if (P.type === 'engine') { S.vel.multiplyScalar(.55); u.power.value = Math.max(.35, u.power.value - .12); }
    if (P.type === 'reactor') return this.doom(S, ally); if (!P.gun && !this.dead && !this.result) { const hurt = this.hull < this.hullMax * .97; this.patch(S.r > 400 ? .11 : .09); this.sh = Math.min(this.shMax, this.sh + this.shMax * .5); if (hurt) this.onEvent('note', 'Salvage: hull patched'); } this.phase(S);
  },
  // The reactor is gone: explosions run along the hull until it breaks.
  doom(S, ally) {
    S.dying = .001; S.last = LAST[S.kind]; S.popT = 0; for (const P of S.parts) if (P.foe) { this.drop(P); if (P.gun) P.cool = 99; } const pts = (S.score || this.scoreOf(S.kind)) * (ally ? .5 : 1); this.score += pts; this.onEvent('kill', { name: S.name, pts, big: true, combo: 1 }); this.onEvent('phase', { ship: S, text: S.kind === 'carrier' ? 'Get out of there!' : S.kind === 'titan' || S.kind === 'station' ? 'Get clear!' : '', dying: true }); this.call(S.kind === 'carrier' ? 'getout' : 'dying', { ship: S }); play('doom'); buzz([60, 40, 90, 40, 140]);
    if (this.G?.goal === 'ship' && this.si === this.mission.stages.length - 1 && !this.caps.some((x) => x !== S && !x.far && !x.friend && !x.bare && !x.dead && !x.dying)) this.fall = S;
  },
  spot(S, out) { const P = any(S.solids); let x = 0, y = 0, z = 0, k = 0; for (let i = 0; i < P.length; i += 4) { x += P[i] * P[i + 3]; y += P[i + 1] * P[i + 3]; z += P[i + 2] * P[i + 3]; k++; } const f = (Math.random() * (P.length / 4)) | 0, i = f * 4; out.set(x / k * 2, y / k * 2, z / k * 2); const d = P[i] * out.x + P[i + 1] * out.y + P[i + 2] * out.z - P[i + 3]; out.x -= P[i] * d; out.y -= P[i + 1] * d; out.z -= P[i + 2] * d; return out.applyMatrix4(S.g.matrixWorld); },
  moveCaps(dt) {
    const me = this.p; for (let i = this.caps.length - 1; i >= 0; i--) {
      const S = this.caps[i], u = S.mat.userData.u; if (S.arr) { const A = S.arr; A.t += dt; if (A.t > .3 && !A.on) { A.on = true; S.g.visible = true; this.fx.jump(A.to, A.f, S.r * .5); play('jumpin'); this.fx.light(A.to, S.r * 5, BLUE, 5, 1); } const e = clamp((A.t - .3) / .75, 0, 1), k = (1 - e) ** 3; S.g.position.copy(A.to).addScaledVector(A.f, -k * 5200); S.g.scale.set(1, 1, 1 + k * 5); if (e >= 1) { S.arr = null; S.g.scale.set(1, 1, 1); S.place(A.to); this.shake = Math.max(this.shake, clamp(1.1 - A.to.distanceTo(me.pos) / 3600, .15, .8)); this.fx.wave(A.to, S.r * 1.5, BLUE, .9); if (this.gapAt(me.pos, w) < 9) { me.pos.addScaledVector(w, 60); } } S.update(dt); continue; }
      if (!S.dead) { if (S.kind === 'station') S.g.rotateY(dt * .011); if (!S.still && !(S.friend && !S.vel.lengthSq())) { S.pos.addScaledVector(S.vel, dt); S.sync(); } } S.update(dt); if (S.far && !S.dying) continue; u.heat.value = damp(u.heat.value, S.dead ? .5 : S.dying ? .85 : S.step === 2 ? .22 : S.fires.length * .015, 1.4, dt);
      const D = S.pos.distanceTo(me.pos) - S.r; if (!S.dead) for (const f of S.fires) { f.t -= dt; if (f.t > 0 || D > 1500) continue; f.t = .05 + S.fires.length * .012 + (this.quality ? 0 : .05); a.copy(f.p).applyMatrix4(S.g.matrixWorld); b.copy(f.n).applyQuaternion(S.quat); this.fx.p(a.x + sym(f.r * .4), a.y + sym(f.r * .4), a.z + sym(f.r * .4), b.x * 26 + sym(8), b.y * 26 + sym(8), b.z * 26 + sym(8), rnd(.9, 1.7), f.r * .5, f.r * 1.7, 1, .42, .12, .75, 1); if (Math.random() < .12) this.fx.light(a, f.r * 9, FIRE, 1.7, .3); }
      if (S.dying && S.crawler) continue; if (S.dying && !S.dead) {
        S.dying += dt; const e = S.dying / S.last; u.power.value = Math.random() < .3 + e * .4 ? .15 : .8; S.popT -= dt; while (S.popT <= 0) { S.popT += Math.max(.05, .34 - e * .24) * (S.r > 300 ? .8 : 1); this.spot(S, a); const k = rnd(.9, 2.2) * (S.r > 300 ? 1.7 : 1); this.fx.boom(a, k); const L = a.distanceTo(me.pos); if (L < 1600) { play('boom', clamp(1 - L / 1600, .1, .9)); this.shake = Math.max(this.shake, clamp(.5 - L / 1600, 0, .5)); } } S.g.rotateZ(dt * .012 * e); S.sync(); if (e >= 1) this.breakUp(S);
      } else if (S.dead) { S.gone = (S.gone || 0) + dt; if (S.gone < 5 && Math.random() < dt * 5) { this.spot(S, a); this.fx.boom(a, rnd(1, 2)); } if (S.gone > 16) { S.g.scale.multiplyScalar(1 - dt * .6); if (S.gone > 22) { S.dispose(); this.caps.splice(i, 1); } } }
    }
    this.sail(dt);
  },
  breakUp(S) {
    S.dead = true; S.shatter(); const p = this.p, k = clamp(S.r / 62, 2.4, 11), L = p.pos.distanceTo(S.pos); this.fx.boom(S.pos, k); this.fx.wave(S.pos, S.r * 2.6, S.side === 'raider' ? BLUE : FIRE, 1.6); this.fx.light(S.pos, S.r * 7, FIRE, 9, 1.8); if (S.core) this.fx.boom(S.core.wp, k * .7); play('shipdown'); this.shake = Math.max(this.shake, clamp(1.4 - L / 2600, .3, 1.15)); this.flash = Math.max(this.flash, 0); this.tint = 1; this.slowT = .8; this.slow = .3; buzz([180, 60, 260]);
    const R = S.r * .62; if (L < R && !this.dead) this.hurt(70 * (1 - L / R) + 8, false, S.pos); for (const d of [...this.foes]) if (!d.part && !d.T.ace && d.pos.distanceTo(S.pos) < S.r * .8) this.damage(d, 60, true); this.duels = this.duels.filter((x) => x.a !== S && x.b !== S); this.call('shipdown', { ship: S });
  },

  // ---------------------------------------------------------------- goals
  endGoal() { this.clearGates(); this.lances = null; this.burn = 0; const f = this.friend; if (f) { f.obj.removeFromParent(); this.fx.drop(f.rib); } this.friend = null; this.G = null; this.pause = 0; this.soon = []; },
  // Keeps fighters coming, from outside your view.
  feed(G, want, gap, o) { const n = count(this.foes, (d) => !d.part && !d.extra && !d.T.site && !d.T.path && !d.T.big && !(d.turned > 0)); G.feedT = (G.feedT ?? gap) - (n < want ? this.dt : 0); if (G.feedT > 0 || n >= want || !G.pool?.length) return; G.feedT = gap; const k = Math.min(want - n, 2 + (want > 4)); this.spawn(Array.from({ length: k }, () => G.pool[G.more++ % G.pool.length]), o || { must: false }); if (Math.random() < .6) this.call('more', { side: this.side3 }); },
  stepGoal(dt) {
    const G = this.G; if (!G || this.result) return; G.t += dt; const fighters = () => this.foes.some((d) => d.must && !d.part && !d.gone);
    if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) { this.pause = 0; this.nextStage(); } return; } let done = false;
    if (G.goal === 'air' || G.goal === 'ace') { const n = count(this.foes, (d) => d.must && !d.part); if (G.queue.length && n <= 2) { const l = G.queue.splice(0, 3); this.spawn(l, G.how || { must: true }); this.call('more', { side: this.side3 }); } done = !n && !G.queue.length; }
    if (G.goal === 'ship') { const S = G.ships; done = S.length >= (G.due || 0) && S.length > 0 && S.every((s) => s.dead); if (!done && S.some((s) => !s.dead && !s.dying)) this.feed(G, G.want, this.D.extra ? 13 : 18); }
    if (G.goal === 'raid') { done = !this.foes.some((d) => d.type === 'pod'); if (G.t > G.scramble) { if (!G.alarm) { G.alarm = true; this.onEvent('note', 'They are scrambling'); this.call('scramble'); play('alarm'); } this.feed(G, G.want, 9); } }
    if (G.goal === 'chase') done = !this.foes.some((d) => d.type === 'courier');
    if (G.goal === 'hold') { G.left -= dt; this.feed(G, G.want + (G.t > 40), 4); if (G.left < 12 && !G.near) { G.near = true; this.call('nearly'); } if (G.left <= 0) { done = true; this.rescue(); } }
    if (G.goal === 'escort') { G.left -= dt; this.feed(G, G.want, 7, (t) => ({ must: false, prey: Math.random() < .7 })); if (G.left < 12 && !G.near) { G.near = true; this.call('nearly'); } if (G.left <= 0) { done = true; if (this.si === this.mission.stages.length - 1) this.leave(); } }
    if (G.goal === 'defend') {
      if (G.want) this.feed(G, G.want, 11); G.salvoT -= dt; const live = this.foes.filter((d) => d.T.path); if (G.shot < G.salvos.length && (G.salvoT <= 0 || !live.length && G.salvoT > 2.5 && G.shot)) { if (G.salvoT > 2.5) G.salvoT = 2.5; else { this.salvoOf(G.salvos[G.shot++] + (this.D.extra > 1 ? 1 : 0)); G.salvoT = 21; } }
      for (const d of live) if (d.home < 250) { d.gone = true; this.foes.splice(this.foes.indexOf(d), 1); this.retire(d); this.fx.boom(d.pos, 3); play('boom2', .8); (G.ship_ || this.hearth)?.mat && ((G.ship_ || this.hearth).mat.userData.u.heat.value = .4); this.shake = Math.max(this.shake, .3); G.hits++; if (G.hits > G.spare) { if (!this.D.free) { this.finish('fail'); return; } } else { this.onEvent('note', `${G.ship_?.name || 'The Hearth'} was hit. ${G.spare + 1 - G.hits} more and she is gone`); this.call('homehit'); } } done = G.shot >= G.salvos.length && !this.foes.some((d) => d.T.path);
    }
    if (GREATS.has(G.goal)) done = this.stepGreat(dt, G);
    G.tick?.(this, dt, G); if (!done || G.done) return; G.done = true; const last = this.si >= this.mission.stages.length - 1; if (last) { for (const d of this.foes) if (!d.part && !d.T.still) { d.st = 'roam'; d.stT = 30; } this.after(this.fall ? .5 : .9, () => { if (!this.result && !this.dead) this.win(); }); this.pause = 0; this.G.goal = G.goal; } else { this.pause = G.lead !== undefined ? .02 : 2.2; if (this.pause > 1) this.onEvent('clear'); }
  },
  salvoOf(n) { const G = this.G, H = G.home; let best = 1e9; const dir = V(); for (let k = 0; k < 14; k++) { const an = -Math.PI / 2 + sym(1.25); a.set(Math.cos(an), sym(.22), Math.sin(an)); c.copy(H).addScaledVector(a, 2500); const s = -this.hidden(c) * .5 + rnd(.6) + (G.last && a.dot(G.last) > .8 ? .8 : 0); if (s < best) { best = s; dir.copy(a); } } G.last = dir; w.crossVectors(dir, Y).normalize(); for (let i = 0; i < n; i++) this.add('torp', (d) => { d.pos.copy(H).addScaledVector(dir, 2500 + rnd(160)).addScaledVector(w, (i - (n - 1) / 2) * 62).add(a.set(0, sym(70), 0)); d.fwd.copy(dir).negate(); }, { must: true, home: 2500 }); this.onEvent('note', 'Torpedoes launched'); this.call('torps'); play('alarm'); },
  rescue() { const p = this.p; for (const s of [-1, 1]) { const S = this.put(s < 0 ? 'beacon' : 'runner', 'ally', a.copy(p.pos).addScaledVector(p.fwd, 900).addScaledVector(p.rt, s * 460).add(b.set(0, 120 * s, 0)).toArray(), Math.atan2(-p.fwd.x, -p.fwd.z) + s * .15, { friend: true }); S.arr = { t: s < 0 ? 0 : -.4, to: S.pos.clone(), f: a.set(0, 0, -1).applyQuaternion(S.quat).clone() }; S.g.visible = false; } },
  leave() { const f = this.friend; if (!f) return; f.gone = .01; f.vel.setLength(140); this.fx.jump(f.pos, f.fwd, 40); this.fx.light(f.pos, 300, BLUE, 4, .8); play('jumpin'); },
  hunt(dt) { if (this.hunted < 0) return; this.hunted -= dt; if (this.hunted <= 0) { this.hunted = -1; const L = this.perks || [], n = L.includes('pair') ? 2 : L.includes('hunter') ? 1 : 0; this.spawn(n ? Array(n).fill('hunter') : ['vesper'], { must: false }); if (!n) this.call('hunter'); this.onEvent('note', n > 1 ? 'Two bounty hunters are after you' : n ? 'A bounty hunter is after you' : 'An ace is hunting you'); play('alarm'); } },
  // What the goal box says: how many are left, or how far along the ship is.
  left() {
    const G = this.G; if (!G) return null; const own = this.leftGreat(G); if (own) return own; if (G.goal === 'ship') { const S = G.ships.filter((s) => !s.dead)[0]; if (!S) return { n: 0 }; const D = S.kind === 'station' ? S.domes.filter((p) => p.type === 'node') : S.domes, dome = count(D, (p) => p.dead), f = S.core?.foe; if (S.dying) return { ship: S, text: 'It is breaking up' }; if (S.up) return { ship: S, text: S.kind === 'basket' ? 'Break the lantern drums' : S.kind === 'station' || S.kind === 'hulk' ? 'Destroy the shield generators' : 'Destroy the shield domes', n: dome, of: D.length, step: 0 }; if (S.step === 1) return { ship: S, text: SYS[S.plan[0]] || 'Destroy its systems', n: S.sys[0], of: S.sys[1], step: 1 }; return { ship: S, text: 'Hit the reactor', k: f ? f.hp / f.max : 0, step: 2 }; }
    if (G.goal === 'air' || G.goal === 'ace') { const l = this.foes.filter((d) => d.must && !d.part), A = G.goal === 'ace' && (l.find((d) => d.T.ace) || l[0]); if (A) return { text: G.text, k: (A.hp + A.sh) / (A.max + A.shm), name: A.T.name }; if (this.friend?.still) return { text: G.text, left: l.length + G.queue.length, k: Math.max(0, this.friend.hp / this.friend.max), name: this.friend.name, ours: true }; return { text: G.text, left: l.length + G.queue.length }; } if (G.goal === 'raid') return { text: G.text, left: count(this.foes, (d) => d.type === 'pod') }; if (G.goal === 'chase') { const d = this.foes.find((x) => x.type === 'courier'); return { text: G.text, k: d ? (d.hp + d.sh) / (d.max + d.shm) : 0, name: 'Courier' }; }
    if (G.goal === 'escort') return { text: G.text, clock: G.left, k: this.friend ? Math.max(0, this.friend.hp / this.friend.max) : 0, name: this.friend?.name || 'Marigold', ours: true }; if (G.goal === 'hold') return { text: G.text, clock: G.left }; if (G.goal === 'defend') return { text: G.text, n: Math.min(G.shot, G.salvos.length), of: G.salvos.length, k: 1 - G.hits / (G.spare + 1), name: G.ship_?.name || 'Hearth', ours: true }; return { text: G.text };
  },
};
const SYS = { engine: 'Destroy the engines', hangar: 'Destroy the hangars inside', 'engine|bridge': 'Destroy the engines or the bridge', 'engine|bridge|hangar': 'Break any three systems' };
