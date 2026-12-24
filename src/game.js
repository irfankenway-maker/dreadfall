// The flight itself: you, the camera, damage, and the order things happen in. Weapons are in arms.js, pilots and turrets in foes.js, big ships and goals in stages.js.
import * as THREE from 'three';
import { pad } from './pad.js';
import { V, Q, Y, RIGHT, FRONT, FWD, clamp, damp, wrap, face } from './math.js';
import { save, SHIPS, LENT, WEAPONS, CANNONS, LEVELS, SKILLS, PARTS, fitted, mods, mode, coat } from './data.js';
import { harder } from './threat.js';
import { MISSIONS } from './campaign.js';
import { makeShip, makeMissile, animate, repaint, outfit } from './ships.js';
import { makeWingman, makeOurs } from './props.js';
import { Space } from './space.js';
import { play, muffle } from './audio.js';
import { input, buzz, settings } from './input.js';
import { ARMS } from './arms.js';
import { FOES } from './foes.js';
import { BREAKS } from './breakup.js';
import { STAGES } from './stages.js';
import { SETPIECES } from './setpiece.js';
import { TIDE } from './cable.js';
import { SURGE } from './wave.js';
import { FRAY } from './loom.js';
import { Flume } from './land.js';
import { Shore } from './shore.js';
import { Ice } from './ice.js';
import { Under } from './under.js';
import { FROST } from './icefield.js';

const LANDS = { flume: Flume, shore: Shore, ice: Ice, under: Under };

const a = V(), b = V(), c = V(), n = V(), up = V(), q1 = Q(), q2 = Q(), eu = new THREE.Euler(), M4 = new THREE.Matrix4();
// ---- balance
export const ARENA = 2600, ROOF = 950;
// Hold the throttle to gain or lose speed, let go and the ship carries it, easing back to cruise. Brake hard while turning and the tail swings out: a drift.
export const FLIGHT = { cruise: 172, top: 305, boost: 292, slow: 78, push: 62, brake: 82, ease: .11, settle: 11, pitch: 1.16, yaw: 1.12 };
const AHEAD = [.16, .36, .62, .95, 1.4, 1.95];

export class Game {
  constructor(scene, fx, cam, renderer) {
    Object.assign(this, { scene, fx, cam, renderer }); this.ships = {}; this.pool = {}; this.quality = 1;
    this.missiles = [...Array(16).fill('me'), ...Array(6).fill('ally'), ...Array(6).fill('foe')].map((who) => { const m = makeMissile(who === 'foe' ? '#ff4a3a' : who === 'me' ? '#ffb04a' : '#7db4ff'); m.visible = false; scene.add(m); return { m, on: false, who, foe: who === 'foe', p: V(), v: V() }; });
    this.p = { pos: V(), q: Q(), vq: Q(), fwd: V(), up: V(), rt: V(), vel: V(), bank: 0, sx: 0, sy: 0, speed: 150, hid: 0 };
    this.crew = this.allies = ['Moth', 'Kettle', 'Vane'].map((name, i) => { const obj = makeWingman(name); obj.visible = false; scene.add(obj); return { obj, pos: V(), vel: V(), fwd: V(0, 0, -1), up: V(0, 1, 0), av: V(), avT: 0, i, gun: 0, burst: 0, msl: 4 + i * 2, name, thr: 0, sp: 170 }; });
    this.pals = []; this.foes = []; this.caps = []; this.blocks = []; this.wrecks = []; this.bullets = []; this.beams = []; this.cq = Q(); this.camPos = V(); this.arena = ARENA; this.roof = ROOF; this.ribs = []; this.lights = []; this.drones = []; this.holes = []; this.mode = 'menu'; this.t = 0; this.shake = 0; this.onEvent = () => {}; this.said = {}; this.head = V(); this.eye = V(); this.beam = { a: V(), b: V(), w: 1, col: new THREE.Color(), k: 0 };
  }
  // ---------------------------------------------------------------- the place
  loadPlace(m) {
    const key = [m.place, m.seed, m.sky, m.land, m.shift, m.ground && JSON.stringify(m.ground), m.home, this.quality].join(); if (this.placeKey === key) return this.land?.renew?.(); this.placeKey = key; for (const x of this.blocks) x.dispose(); this.blocks.length = 0; this.clearCaps();
    const keep = this.layout(m); this.spaceArgs = [m.seed, { place: m.place, sky: m.sky, nova: m.nova, planet: m.planet, front: m.front, home: m.home, sunAt: m.sunAt, keep, rocks: m.rocks }]; this.relook(); this.land?.dispose(); this.land = m.land ? new LANDS[m.land](this.scene, this.quality, m.shift || 0, m.ground) : null; this.land?.sun?.(this.space); this.furnish(m);
  }
  // The same place again, everything where it was, in the chosen light.
  relook() { if (!this.spaceArgs) return; this.space?.dispose(); const [seed, o] = this.spaceArgs; this.space = new Space(this.scene, this.renderer, seed, { ...o, quality: this.quality }); this.land?.sun?.(this.space); }
  setShip(kind) {
    const K = this.ships[kind] ||= (() => { const s = makeShip(kind, coat(kind)); s.userData.mat.userData.u.hotC.value.set(1, .35, .1); this.scene.add(s); return s; })(); for (const k in this.ships) this.ships[k].visible = k === kind; this.ship = K; this.kind = kind; this.J = SHIPS[kind] || LENT[kind]; this.eye.fromArray(K.userData.eye || [0, 1.4, -2]); this.K = SKILLS[this.J.skill]; this.dress(kind);
  }
  dress(kind) { if (this.ships[kind]) outfit(this.ships[kind], fitted(kind), FLAME); }
  wear(kind) { if (this.ships[kind]) repaint(this.ships[kind].userData.mat, coat(kind)); }
  // Anything solid nearby: distance to it (below 0 is inside) and, in `out`, the way away from it.
  gapAt(v, out, rocks = true) {
    let m = 1e9; for (const S of [this.caps, this.blocks]) for (const s of S) { if (s.dead || s.arr || s.ghost) continue; const d = v.distanceTo(s.pos) - s.r; if (d > 200 || d > m) { m = Math.min(m, Math.max(d, 1)); continue; } const g = s.gap(v.x, v.y, v.z, out ? n : null); if (g < m) { m = g; out?.copy(n); } }
    if (this.land && v.y < 420) { const g = this.land.gap(v.x, v.y, v.z, out ? n : null); if (g < m) { m = g; out?.copy(n); } } if (rocks && this.space) { HIT.o = null; const g = this.space.gap(v.x, v.y, v.z, HIT); if (g < m) { m = g; if (out && HIT.o) out.set(v.x - HIT.o.x, v.y - HIT.o.y, v.z - HIT.o.z).normalize(); } } return m;
  }
  // How much war there is around you, 0 to 1: the fleets, the duels, the fighters and the bolts in the air. The sound of the battlefield follows it.
  get war() { const alone = this.mission.solo || this.gliding; let n = 0; for (const d of this.foes) if (!d.part && d.dist < 2200) n++; const k = (this.armada ? .5 : 0) + Math.min(.24, (this.duels?.length || 0) * .06) + Math.min(.3, n * .035) + Math.min(.24, this.bullets.length * .004) + (this.armies?.length ? .25 : 0); this.warK = (this.warK || 0) + (clamp(k * (alone ? .3 : 1), 0, 1) * (this.result ? .4 : 1) - (this.warK || 0)) * .02; return this.warK; }
  // Can one see the other? Steps along the line by the distance to the nearest hull or rock.
  sees(f, t, slack = 14) { c.subVectors(t, f); const L = c.length(); c.divideScalar(L); let s = 8; for (let i = 0; i < 44 && s < L - slack; i++) { a.copy(f).addScaledVector(c, s); const g = this.gapAt(a, null); if (g < .4) return false; s += Math.max(g, 7); } return true; }

  clearCaps() { for (const x of this.caps) x.dispose(); this.caps.length = 0; }
  clearAll() {
    for (const d of this.foes) if (!d.part) this.retire(d); for (const d of this.pals) this.retire(d); for (const d of this.wrecks) this.bin(d); this.foes.length = this.pals.length = this.wrecks.length = this.bullets.length = this.beams.length = this.lights.length = this.drones.length = this.holes.length = 0; for (const m of this.missiles) this.kill(m);
    this.clearPieces(); if (this.ship) this.mend(this.ship); this.clearCaps(); for (const x of this.blocks) if (x.live) x.dispose(); this.blocks = this.blocks.filter((x) => !x.live); this.fx.clear(); this.ride = this.armada = null; this.salvo = null; this.beamT = 0; this.beam.k = 0; for (const f of this.crew) f.obj.visible = false; this.endGoal(); this.fall = null; if (this.cine) { this.cine = null; this.onEvent('film', false); } muffle(0);
  }
  base(run, threat = 0) {
    this.run = run || null; const M = this.M = mods(this.run, LENT[this.kind] ? save.ship : this.kind), D = this.D = harder(mode.free ? LEVELS.free : LEVELS[settings.level] || LEVELS.normal, threat); M.wing *= D.wing; this.clearAll(); const p = this.p; p.sx = p.sy = p.bank = p.hid = 0; p.speed = 172; this.C = this.gunType || CANNONS.pulse;
    this.hullMax = Math.round(this.J.hull * M.hull); this.shMax = Math.round(this.J.shield * M.shield); this.msl = this.J.msl; this.rails = Array(LENT[this.kind] ? 0 : this.J.rails + M.rail).fill(1); this.sp = this.spMax = Math.max(1, Math.round(this.J.sp * this.W.sp * M.sp)); this.flareMax = D.flare * M.flares; this.skillMax = this.K.wait * M.skill;
    Object.assign(this, { hull: this.hullMax, sh: this.shMax, sinceHit: 9, boost: 1, boostLock: false, boosting: 0, braking: 0, drift: 0, gunT: 0, gunN: 0, heat: 0, over: false, rest: false, heatT: 9, time: 0, score: 0, kills: 0, mine: 0, target: null, lock: 0, locked: false, slow: 1, slowT: 0, out: 0, warnT: 0, incoming: false, inc: null, endT: 0, result: null, hitT: 0, killT: 0, kick: 0, combo: 0, comboT: 0, flash: 0, freeze: 0, dead: false, need: 0, reactT: 0, order: 'split', orderT: 0, flareT: 0, decoyT: 0, burstT: 0, pickT: 0, swapT: 0, aimT: 0, tk: 0, grab: 0, veer: 0, help: 0, skim: 0, level: 0, spT: 1, skillT: 0, skillOn: 0, airb: 0, foeGap: 0, near: 1e9, si: -1, said: {}, aimed: false, peek: 0, roller: null, wave: null, den: null, hall: null, tower: null, harps: null, cloth: null, crawlers: [], armies: [], whales: [], granny: null, town: null, boats: null, aurora: null, holeAt: null, wet: null, deep: null, cine: null, shore_: null, time_: 0, tow: null, tug: null, tugT: 0, storm: null, herd: [], buoys: [], rope: 84, seek: [], marks: [], fuse: 0, tint: 0, hullShake: 0 });
    this.ship.visible = true; this.ship.userData.mat.userData.u.hot.value = 0; const T = this.ship.userData.tips; this.ribs = (T.length ? T : [[-6, 0, 2], [6, 0, 2]]).slice(0, 2).map(() => this.fx.ribbon('#ffd8b0', .16, .8));
  }
  place(x, y, z, yaw = 0, pitch = 0) { const p = this.p; p.pos.set(x, y, z); p.q.setFromEuler(eu.set(pitch, yaw, 0, 'YXZ')); p.bank = 0; this.derive(); p.vel.copy(p.fwd).multiplyScalar(p.speed); this.cq.copy(p.q); this.placeCam(1, true); }

  start(mission, ship, weapon, cannon, run) {
    this.arena = mission.arena || ARENA; this.roof = mission.roof || ROOF; this.floor = mission.floor; this.mission = mission; this.W = WEAPONS[weapon]; this.gunType = CANNONS[cannon]; this.setShip(ship); const L = (this.perks = mission.rules || []); this.trophy = 0; this.base(run, mission.threat); if (L.includes('storm')) this.M.regen *= .5; if (L.includes('hot')) this.M.cool *= .72; this.loadPlace(mission); this.level = mission.level ?? (this.D.extra ? MISSIONS.findIndex((m) => m.id === mission.id) * .24 : 0); if (run) this.hull = Math.min(this.hullMax, Math.max(1, run.hull * this.hullMax));
    this.time = this.timeMax = Math.round(mission.time * this.D.time); this.mode = 'play'; const TW = mission.twist?.id; this.hunted = TW === 'hunted' || L.some((r) => r === 'hunter' || r === 'pair') ? 32 : -1; this.allies = TW === 'alone' || mission.solo ? [] : this.crew; if (TW === 'light' || L.includes('light')) { this.msl = Math.ceil(this.msl * .45); this.sp = this.spMax = Math.ceil(this.sp * .5); }
    this.place(...(mission.start || [0, 40, 1750])); for (const f of this.allies) { f.obj.visible = true; f.fwd.copy(this.p.fwd); f.up.set(0, 1, 0); f.tg = null; f.away = 0; this.slot(f, f.pos); }
    this.opening = true; if (mission.scene) { this.duels = []; this.hearth = null; mission.scene(this, this.quality); } else this.fleet(mission); if (TW === 'mines' || L.includes('mines')) this.minefield(26); if (mission.crowd !== 0) this.crowd(); else this.crowdN = 0; if (run?.great && mission.stages[run.at]?.check) this.si = run.at - 1; else if (mission.kind) this.onEvent('chat', 'open_' + mission.kind); else this.onEvent('radio', mission.open); this.nextStage(); this.opening = false;
  }
  menu(ship, weapon) { this.arena = ARENA; this.roof = ROOF; this.W = WEAPONS[weapon]; this.setShip(ship); this.base(); this.mode = 'menu'; this.show = 0; this.p.speed = 60; this.place(0, 40, 1750, .35); if (this.space) this.fleet({ place: this.space.place, stages: [] }, true); }

  // ---------------------------------------------------------------- per step
  step(dt) {
    this.t += dt; this.beams.length = 0; this.land?.update(dt, this.p); for (const x of this.blocks) x.update(dt, this); if (this.mode === 'menu') return this.menuFly(dt);
    if (this.slowT > 0) { this.slowT -= dt; this.slow = this.slowT > 0 ? .3 : 1; }
    const real = dt; if (this.freeze > 0) { this.freeze -= dt; dt = 0; } else dt *= this.slow; this.dt = dt;   // a beat of stillness on each kill
    if (dt > 0) { if (!this.dead) this.fly(dt); this.moveCaps(dt); if (!this.ride) this.arms(dt); this.skill(dt); this.stepGoal(dt); this.ai(dt); this.turrets(dt); this.wing(dt); this.backdrop(dt); this.stepLances(dt); this.stepBurn(dt); this.stepCable(dt); this.stepStorm(dt); this.moveShots(dt); this.moveWrecks(dt); this.movePieces(dt); this.scars(); }
    this.rules(dt, real); this.shake = Math.max(0, this.shake - real * 1.6); this.flash = Math.max(0, this.flash - real * 2.2); this.placeCam(real);
  }
  menuFly(dt) {
    const p = this.p; p.speed = 46; p.sx = damp(p.sx, Math.sin(this.t * .33) * .4, 1.2, dt); if (!this.show) { p.q.multiply(q1.setFromAxisAngle(Y, -p.sx * .1 * dt)); if (p.pos.distanceTo(HOME) > 700) this.place(0, 40, 1750, .35); } this.derive(); p.bank = damp(p.bank, this.show ? 0 : -p.sx * .8, 2, dt); p.vel.copy(p.fwd).multiplyScalar(p.speed); p.pos.addScaledVector(p.vel, dt); this.boosting = .25; this.moveCaps(dt); this.backdrop(dt); this.moveShots(dt); this.pose(dt, .1); this.placeCam(dt);
  }
  derive() { const p = this.p; p.q.normalize(); p.fwd.set(0, 0, -1).applyQuaternion(p.q); p.up.set(0, 1, 0).applyQuaternion(p.q); p.rt.set(1, 0, 0).applyQuaternion(p.q); }
  spin(axis, ang) { this.p.q.multiply(q1.setFromAxisAngle(axis, ang)); }
  // Turns the nose towards a direction by at most `ang`.
  bend(dir, ang) { const p = this.p; b.crossVectors(p.fwd, dir); const l = b.length(); if (l < 1e-4) return; p.q.premultiply(q1.setFromAxisAngle(b.divideScalar(l), Math.min(ang, Math.atan2(l, p.fwd.dot(dir))))); this.derive(); }
  throttle(dt, end, load) {
    const p = this.p, F = FLIGHT, k = this.J.speed, cruise = F.cruise * k, go = input.boost && !end ? input.thr : 0, down = input.brake && !end ? input.brk : 0, v = p.speed, burst = this.skillOn > 0 && this.J.skill === 'burst'; this.braking = damp(this.braking, down, 6, dt);
    const was = this.drift; this.drift = damp(this.drift, down > .4 && load > .4 && v > F.slow * 1.15 ? 1 : 0, this.drift > .5 ? 3.2 : 7, dt); if (was < .5 && this.drift >= .5) { play('whoosh'); buzz(26); }
    if (burst) { this.boosting = damp(this.boosting, 1.35, 6, dt); return void (p.speed = damp(v, 560, 3.4, dt)); }
    if (settings.speed !== 'throttle') {   // the boost meter: hold for full speed until it runs dry
      const want = go && !this.boostLock; if (want) { if (!this.D.free) this.boost -= dt * .2; if (this.boost <= 0) { this.boost = 0; this.boostLock = true; } } else { this.boost = Math.min(1, this.boost + dt * .16); if (this.boost > .25) this.boostLock = false; }
      this.boosting = damp(this.boosting, want ? 1 : 0, 5, dt); const to = (cruise + this.boosting * (F.boost * this.M.top * k - cruise)) * (1 - this.braking) + F.slow * this.braking; p.speed += (to - v) * (to > v ? 1 + this.boosting * .8 : .7 + this.braking * 1.4) * dt; return;
    }
    // The boost button adds a burst on top of the throttle, as long as its meter lasts.
    const turbo = input.turbo && !end && !this.boostLock; if (turbo) { if (!this.D.free) this.boost -= dt * .24; if (this.boost <= 0) { this.boost = 0; this.boostLock = true; } } else { this.boost = Math.min(1, this.boost + dt * .15); if (this.boost > .25) this.boostLock = false; }
    if (turbo) { if (!this.turbo) { play('whoosh'); buzz(24); } this.turbo = true; this.boosting = damp(this.boosting, 1.3, 6, dt); const to = F.top * k * this.M.top * 1.22; p.speed = clamp(v + ((to - v) * 1.5 - load * 9 - F.brake * down) * dt, F.slow * .8, 600); return; } this.turbo = false;
    this.boosting = damp(this.boosting, go * (1 - down * .6), 5, dt); const roof = F.top * k * this.M.top, top = cruise + go * (roof - cruise);
    let q = go && v < top ? F.push * this.J.push * this.M.push * (.4 + .6 * go) * Math.min(1, (top - v) / 40) : clamp((cruise - v) * F.ease, -F.settle, F.settle * 2.4); if (down) q = Math.min(q, 6) - F.brake * down * (1 - this.drift * .55); if (v > roof) q -= (v - roof) * .8; p.speed = clamp(v + (q - load * 9 * (1 - go * .5)) * dt, F.slow * .8, 600);
  }
  // Slow ships turn tighter and fast ones wider. A drift beats both for as long as the speed lasts.
  bite() { const r = this.p.speed / (FLIGHT.cruise * this.J.speed); return (r < 1 ? 1 + (1 - r) * .5 : 1 - Math.min(1, (r - 1) / .75) * .24) * (1 + this.drift * .62 * this.J.drift * this.M.slide * (this.M.drift ? 1.4 : 1)); }
  // One-thumb flying: sideways turns, up and down climbs and dives (hold it to loop), and the ship rights itself.
  // p.q is the frame you steer in. The bank you see is added on top of it.
  fly(dt) {
    const p = this.p, end = this.result === 'win' || !!this.cine, turn = this.J.turn * this.M.turn * (this.skillOn > 0 && this.J.skill === 'swallow' ? 1.75 : 1); if (this.ride?.carry(dt, this)) { this.derive(); return this.pose(dt, 0); } p.sx = damp(p.sx, end ? 0 : input.x, 10, dt); p.sy = damp(p.sy, end ? 0 : input.y, 10, dt); const load = Math.min(1, Math.hypot(p.sx, p.sy)), rate = turn * this.bite() * (1 - (this.zoom || 0) * .36), grab = this.grab;
    let pitch = p.sy * FLIGHT.pitch * rate, yaw = -p.sx * FLIGHT.yaw * rate; if (settings.help && this.away) { a.copy(this.away).applyQuaternion(q1.copy(p.q).invert()); if (pitch * a.y < 0) pitch *= 1 - grab * .85; if (-yaw * a.x < 0) yaw *= 1 - grab * .85; }
    const t = this.target;   // slight aim help: with the stick nearly still, the nose drifts slowly towards the circle
    if (t && !end && load < .45 && t.dist < 1100 && t.ang < .3 && this.offLead(t) < .14) { this.leadOf(t, c).sub(p.pos).normalize().applyQuaternion(q1.copy(p.q).invert()); const k = 1 - load / .45; yaw += clamp(-c.x * 2, -.14, .14) * k; pitch += clamp(c.y * 2, -.14, .14) * k; }
    this.spin(RIGHT, pitch * dt); this.spin(Y, yaw * dt); this.derive(); if (p.up.y > .1 || Math.abs(p.sy) < .35) { const roll = Math.atan2(p.rt.y, p.up.y); this.spin(FRONT, -roll * Math.min(1, dt * 2.6) * Math.max(0, 1 - Math.abs(p.fwd.y) ** 5)); this.derive(); }
    this.zoom = damp(this.zoom || 0, input.zoom && !end ? 1 : 0, 11, dt); this.throttle(dt, end, load); const L = this.land, wet = L?.soft && this.skims; if (wet) L.skip = true; if (settings.help && !end) this.avoid(dt); else this.grab = 0; if (wet) this.skate(dt); this.edge(dt);
    const wb = clamp(-(p.sx + this.veer * .5) * (1.2 + this.drift * .35), -1.5, 1.5); p.bank = damp(p.bank, wb, 6.5, dt); b.copy(p.fwd).multiplyScalar(p.speed); p.vel.lerp(b, 1 - Math.exp(-(6 - 5.1 * this.drift) * dt)); p.pos.addScaledVector(p.vel, dt); this.contact(); if (wet) { L.skip = false; this.float(); } this.pose(dt, load);
  }
  // Collision help: looks along the way ahead and leans the nose away from whatever is in it.
  avoid(dt) {
    const p = this.p; let best = 0; this.away ||= V(); this.skim = Math.max(0, this.skim - dt * 3); for (const s of AHEAD) { up.copy(p.pos).addScaledVector(p.vel, s * .5).addScaledVector(p.fwd, p.speed * s * .5); const need = 8 + s * 11, g = this.gapAt(up, b); if (g < 26 && s < .5) this.skim = 1; if (g < need) { const w = (1 - Math.max(-.6, g / need)) * (1.3 - s * .42); if (w > best) { best = w; up.copy(b).addScaledVector(p.fwd, -b.dot(p.fwd)); if (up.lengthSq() < .02) up.copy(p.up); this.away.copy(up).normalize(); } } }
    this.grab = damp(this.grab, clamp(best * 1.1, 0, 1), 9, dt); this.help = damp(this.help, best > .3 ? 1 : 0, 8, dt); this.veer = damp(this.veer, best > .05 ? this.away.dot(p.rt) * Math.min(1, best * 1.5) : 0, 6, dt); if (best > .02) { up.copy(p.fwd).multiplyScalar(.35).add(this.away).normalize(); this.bend(up, Math.min(3, best * 3.1) * dt); }
  }
  edge(dt) { const p = this.p, r = Math.max((Math.hypot(p.pos.x, p.pos.z) - this.arena) / 300, (p.pos.y > 0 || !this.land ? Math.abs(p.pos.y) - this.roof : -999) / 160); this.out = clamp(r, 0, 1); if (this.out > 0) { if (this.land && p.pos.y > this.roof) up.copy(p.fwd).setY(-.55).normalize(); else up.set(-p.pos.x, -p.pos.y * 2, -p.pos.z).normalize(); this.bend(up, 1.7 * this.out * dt); } }
  contact() {
    const p = this.p, end = this.result === 'win' || !!this.cine, g = this.gapAt(p.pos, b); if (g > 5) { if (g < 20) this.skim = 1; return; } const nrm = up.copy(b), d = p.vel.dot(nrm), ram = this.skillOn > 0 && this.J.skill === 'ram'; p.pos.addScaledVector(nrm, 6.5 - g); if (end) return;
    const D = this.crawlers?.find((C) => !C.over && !C.S.far && C.pos.distanceToSquared(p.pos) < 1e6 && C.gap(p.pos.x, p.pos.y, p.pos.z, null) < 8); if (D && Math.abs(D.sp) > 2 && !ram) { p.vel.copy(nrm).multiplyScalar(170).addScaledVector(p.fwd, 40); p.vel.y = Math.max(p.vel.y, 60); a.copy(p.vel).normalize(); this.bend(a, 1.4); this.fx.spark(p.pos, 30, HOT, 170, .7); play('scrape'); this.shake = Math.max(this.shake, .9); if (this.t > (this.drumT || 0)) { this.drumT = this.t + 1.2; this.onEvent('note', 'The drum threw you off'); this.hurt(22, true); } return; }
    if (d < 0) p.vel.addScaledVector(nrm, -1.6 * d); a.copy(p.vel).normalize().addScaledVector(nrm, .25).normalize(); this.bend(a, .9); this.fx.spark(p.pos, 16, HOT, 110, .5); play('scrape'); if (ram) return; this.shake = Math.max(this.shake, .5);
    const hard = -d / (p.speed || 1); if (!settings.help && hard > .55 && !this.D.free) return this.hurt(999, true); const again = this.den && this.t - (this.bumpT ?? -9) < 1; this.bumpT = this.t; this.hurt((15 + 34 * clamp(hard, 0, .8)) * (this.wave ? .4 : again ? .2 : this.crawlers?.length ? .55 : 1), true); if (again && this.harps) { a.copy(p.pos).setY(0).normalize(); p.vel.addScaledVector(a, 150); this.bend(a, 1.2); }
  }
  pose(dt, load) {
    const p = this.p, s = this.ship, on = this.boosting > .55 && !this.firing ? 1 : 0; p.vq.copy(p.q).multiply(q1.setFromAxisAngle(FRONT, p.bank)); this.kick = (this.kick || 0) * Math.exp(-14 * dt); s.position.copy(p.pos).addScaledVector(p.fwd, -this.kick * .42); s.quaternion.copy(p.vq); if (this.kick > .02) s.quaternion.multiply(q1.setFromAxisAngle(RIGHT, this.kick * .012)); if (this.drift > .02) s.quaternion.multiply(q1.setFromAxisAngle(Y, -p.sx * .22 * this.drift)); s.updateMatrixWorld(); animate(s, (.62 + this.boosting * .75) * (1 - this.braking * .6), this.mode === 'menu' ? (this.show ? 0 : 0) : on, dt, this.t, p.bank);
    const T = s.userData.tips; this.ribs.forEach((r, i) => { if (!r) return; a.fromArray(T[i] || [i ? 6 : -6, 0, 2]).applyMatrix4(s.matrixWorld); this.fx.feed(r, a, dt, clamp(.05 + load * .5 + this.boosting * .55 + this.drift * .8, 0, 1.2)); });
    const h = s.userData.mat.userData.u.hot; h.value = Math.max(0, h.value - dt * 5); p.hid = Math.max(0, p.hid - dt); for (const f of s.userData.flames.slice(0, 2)) { f.getWorldPosition(a); this.lamp?.(a.x, a.y, a.z, 26, s.userData.fire, .16 + this.boosting * .3); }
  }

  // ---------------------------------------------------------------- damage to you
  patch(k) { if (!this.dead) this.hull = Math.min(this.hullMax, this.hull + this.hullMax * k); }
  hurt(x, crash, from) {
    const p = this.p; if (this.dead || this.ride || this.cine || this.result === 'win' || crash && this.sinceHit < .5 && x < 900) return; const M = this.M, ram = this.skillOn > 0 && this.J.skill === 'ram';
    if (!crash) { if (ram && (!from || c.subVectors(from, p.pos).dot(p.fwd) > 0)) { this.fx.hit(p.pos, BLUE, 1); play('shield'); return; } x *= (1 + this.level * .05) * this.D.hurt * M.tough * (this.G?.soft || 1); if (this.G?.goal === 'ship' && this.G.ships.every((s) => s.dying || s.dead)) x *= .15;   // the fight is won: stray shots may not take it back
      if (M.react && this.sinceHit > 1 && this.t > this.reactT) { this.reactT = this.t + 12; this.sinceHit = 0; this.onEvent('note', 'The armour held'); play('shield'); return; } if (M.drift && this.drift > .5) x *= .7; if (M.skim && this.skim > .3) x *= .65; }
    const free = this.D.free; this.sinceHit = 0; let y = x; if (this.sh > 0 && x < 900) { const s = Math.min(this.sh, x); this.sh -= s; y = (x - s) * .8; this.shHit = .3; if (from) this.shAt = a.subVectors(from, p.pos).normalize().clone(); play('shield'); buzz(18); if (this.sh <= 0) { this.sh = 0; this.onEvent('note', 'Shield down'); play('break'); if (M.nova) { this.fx.ion(p.pos, 2.4); for (const d of this.foes) if (!d.part && d.dist < 420) d.jam = 4; } } }
    if (y <= 0) { this.shake = Math.max(this.shake, .16); return; } const was = this.hull; this.hull -= y; if (free) this.hull = Math.max(this.hull, this.hullMax * .4); this.flash = Math.min(1, this.flash + y / 18); this.shake = Math.max(this.shake, Math.min(1, .2 + y / 40)); this.ship.userData.mat.userData.u.hot.value = .6; play('hurt'); buzz(y > 10 ? 90 : 30);
    if (this.hull <= 0 && this.run?.lives > 0) { this.run.lives--; this.hull = this.hullMax * .5; this.sh = this.shMax; this.fx.boom(p.pos, 1); play('boom'); this.onEvent('note', 'Second chance used'); this.call('again'); return; }
    if (this.hull <= 0) { this.hull = 0; this.dead = true; this.crashed = x > 900; this.ship.visible = false; this.fx.boom(p.pos, 2); play('boom'); this.shake = 1.1; this.ribs.forEach((r) => this.fx.drop(r)); this.finish('down'); }
    else if (was > this.hullMax * .3 && this.hull <= this.hullMax * .3) this.call('low'); else if (!this.result) this.call(crash ? 'bump' : 'hit');
  }
  call(k, about) { this.onEvent('chat', k, about); }   // tells the radio that something happened, and who it happened to

  // ---------------------------------------------------------------- the clock, repairs, winning and losing
  rules(dt, real) {
    this.sinceHit += dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; const M = this.M; this.shHit = Math.max(0, (this.shHit || 0) - dt);
    if (!this.dead && !this.result) { if (this.shMax && this.sinceHit > 3.6 / (M.regen * this.J.regen) && this.sh < this.shMax) { const was = this.sh; this.sh = Math.min(this.shMax, this.sh + this.shMax * .2 * M.regen * this.J.regen * dt); if (was < this.shMax && this.sh >= this.shMax) play('charged'); } if (this.D.free ? this.sinceHit > 2 : this.sinceHit > 6 && (!this.run || this.run.great)) this.hull = Math.min(this.hullMax, this.hull + dt * 2 * this.D.heal * (this.shMax ? 1 : 2)); else if (!this.shMax && this.sinceHit > 6) this.hull = Math.min(this.hullMax, this.hull + dt * 1.1); }
    if (this.result) { this.endT += real; return; } this.hunt(dt); this.warnT -= dt; if (this.incoming && this.warnT <= 0) { this.warnT = clamp(this.near / 1600, .12, .4); play('warn'); }
    const own = this.G && ['hold', 'escort'].includes(this.G.goal); if (!this.D.free && !own && !this.pause && !this.cine) this.time -= dt; if (this.time < 30 && !own && !this.said.time) { this.said.time = 1; this.call('time'); } if (this.time <= 0 && !own) { this.time = 0; this.finish('time'); }
  }
  win() { const g = this.mission.great; if (g && g.act < g.of - 1) { if (this.result) return; this.result = 'win'; this.endT = 0; this.onEvent('act', g.act + 1); return; } this.bonus = { time: Math.round(Math.max(0, this.time)) * 15, hull: Math.round(this.hull / this.hullMax * 100) * 10 }; this.score += this.bonus.time + this.bonus.hull; this.finish('win'); }
  finish(r) {
    if (this.result) return; this.result = r; this.endT = 0; this.stars = r !== 'win' ? 0 : 1 + (this.hull >= this.hullMax * .6) + (this.time >= this.timeMax * .3 || ['hold', 'escort'].includes(this.G?.goal));
    if (this.mission.great) { this.score += this.run?.score || 0; if (r === 'win') this.stars = 1 + (this.hull >= this.hullMax * .5) + !this.run?.falls; } this.credits = Math.round(this.score / (r === 'win' ? 11 : 24) * this.M.pay * this.D.pay * (r === 'win' ? this.mission.pay || 1 : 1) / 10) * 10; this.onEvent('end', r); const k = this.mission.kind; if (r === 'win' && this.mission.win && !k) this.onEvent('radio', this.mission.win, true); else this.call(r === 'win' ? (k ? 'win_' + k : 'win') : r === 'down' ? 'down' : k ? 'late_' + k : 'late');
  }

  // ---------------------------------------------------------------- cameras
  // A few seconds of film: the camera leaves you and shows something big. f(t, at, look, game) puts it somewhere. Any press ends it.
  film(T, f, o = {}) { if (this.dead || this.result || this.cine) return; this.cine = { t: 0, T, f, fov: 46, at: V(), look: V(), ...o }; this.onEvent('film', true); }
  cut() { const C = this.cine; if (C && C.t > (C.least || 1.2)) C.T = 0; }
  roll_(dt) {
    const C = this.cine, cam = this.cam; C.t += dt; if (C.t >= C.T) { this.cine = null; input.missile = input.special = input.flare = input.skill = input.next = false; this.p.hid = Math.max(this.p.hid, 1.6); this.sinceHit = Math.max(this.sinceHit, 1); if (this.fall && this.fall === C.fall) this.fall = null; this.onEvent('film', false); this.placeCam(dt, true); return; }
    this.inside = false; if (this.ship) this.ship.visible = !this.dead; C.f(C.t, C.at, C.look, this); if (this.land && !C.under) C.at.y = Math.max(C.at.y, this.land.h(C.at.x, C.at.z) + 9); cam.up.copy(Y); cam.position.copy(C.at); cam.lookAt(C.look); this.camPos.copy(C.at); if (Math.abs(cam.fov - C.fov) > .02) { cam.fov = C.fov; cam.updateProjectionMatrix(); } this.jolt(cam);
  }
  placeCam(dt, snap) {
    if (this.cine && this.mode === 'play') return this.roll_(dt); const p = this.p, cam = this.cam; this.inside = settings.cockpit && this.mode === 'play' && !this.dead && !(this.fall && this.result); if (this.ship) this.ship.visible = !this.dead && !this.inside; if (this.inside) return this.seat(dt, snap);
    if (this.mode === 'menu') return this.menuCam(dt); const lk = this.lk ||= { x: 0, y: 0 };
    if (this.dead) { const o = this.endT * .25; cam.up.copy(this.camUp || Y); cam.position.copy(this.camPos).addScaledVector(p.vel, .02); cam.position.x += Math.sin(o) * 8; cam.position.y += this.endT * 5; cam.lookAt(p.pos); return this.jolt(cam); }
    if (this.fall && this.result) { a.copy(p.pos).addScaledVector(p.fwd, -34).addScaledVector(p.up, 10); this.camPos.lerp(a, 1 - Math.exp(-1.3 * dt)); cam.position.copy(this.camPos); q1.setFromRotationMatrix(M4.lookAt(cam.position, this.fall.pos, Y)); cam.quaternion.slerp(q1, 1 - Math.exp(-2 * dt)); return this.jolt(cam); }
    this.view = damp(this.view || 0, input.watch && this.target && !this.result ? 1 : 0, 9, dt); q2.copy(p.q).multiply(q1.setFromAxisAngle(FRONT, p.bank * .26)); if (snap) this.cq.copy(q2); else this.cq.slerp(q2, 1 - Math.exp(-(6.6 - this.drift * 2.6) * dt)); up.set(0, 1, 0).applyQuaternion(this.cq); a.set(0, 0, -1).applyQuaternion(this.cq); const Z = this.zoom || 0; (this.camUp ||= V()).copy(up);
    this.dist = damp(this.dist || 33, 32 + this.boosting * 7 - this.braking * 6 + this.drift * 3, 5, dt); const wide = this.J.back || 1; b.copy(p.pos).addScaledVector(a, -this.dist * wide * (1 - Z * .3)).addScaledVector(up, (9.6 + Z * 1.8) * wide); const g = this.gapAt(b, n); if (g < 3) b.addScaledVector(n, 3 - g); this.camPos.copy(b); cam.position.copy(b); cam.up.copy(up);
    if (this.view > .02 && this.target) { n.subVectors(this.target.pos, p.pos).normalize(); c.copy(p.pos).addScaledVector(n, -36).addScaledVector(up, 9); cam.position.lerp(c, this.view); q1.setFromRotationMatrix(M4.lookAt(cam.position, c.copy(p.pos).addScaledVector(a, 260), up)); q2.setFromRotationMatrix(M4.lookAt(cam.position, this.target.pos, up)); cam.quaternion.copy(q1).slerp(q2, this.view); return this.jolt(cam); }
    cam.lookAt(c.copy(p.pos).addScaledVector(a, 260).addScaledVector(up, 1)); const f = (57 + this.boosting * 16 * (1 - Z * .7) - this.braking * 4) * (1 - Z * .42); if (Math.abs(cam.fov - f) > .02) { cam.fov = snap ? f : damp(cam.fov, f, 6 + Z * 8, dt); cam.updateProjectionMatrix(); }
    if (this.peek > 0) this.peek -= dt; lk.x = damp(lk.x, this.peek > 0 ? 1.16 : pad.look.x, this.peek > 0 ? 7 : 9, dt); lk.y = damp(lk.y, pad.look.y, 9, dt); if (Math.hypot(lk.x, lk.y) > .01 && this.view < .5) { q1.setFromAxisAngle(up, -lk.x * 2.7); q2.setFromAxisAngle(p.rt, -lk.y * .9); q1.multiply(q2); cam.position.sub(p.pos).applyQuaternion(q1).add(p.pos); cam.quaternion.premultiply(q1); } this.jolt(cam);
  }
  // From the pilot's seat. The head leans with the load, the right stick looks around, and holding "target" turns to the target.
  seat(dt, snap) {
    const p = this.p, cam = this.cam, lk = this.lk ||= { x: 0, y: 0 }, H = this.head; lk.x = damp(lk.x, pad.look.x, 8, dt); lk.y = damp(lk.y, pad.look.y, 8, dt); this.view = 0; this.watch = damp(this.watch || 0, input.watch && this.target && !this.result ? 1 : 0, 9, dt);
    let yaw = -lk.x * 2.4, pit = .02 - lk.y * .85; if (this.watch > .01 && this.target) { n.subVectors(this.target.pos, p.pos).applyQuaternion(q1.copy(p.vq).invert()).normalize(); yaw += (clamp(Math.atan2(-n.x, -n.z), -2.6, 2.6) - yaw) * this.watch; pit += (clamp(Math.asin(clamp(n.y, -1, 1)), -.5, 1.35) - pit) * this.watch; }
    H.x = damp(H.x, clamp(-p.sx * .035, -.05, .05), 5, dt); H.y = damp(H.y, -Math.abs(p.sy) * .012, 5, dt); H.z = damp(H.z, this.boosting * .04 - this.braking * .06, 5, dt); if (snap) H.set(0, 0, 0); cam.position.copy(this.eye).add(H).applyQuaternion(p.vq).add(p.pos); q2.copy(p.q).multiply(q1.setFromAxisAngle(FRONT, p.bank * .8)); cam.quaternion.copy(q2).multiply(q1.setFromEuler(eu.set(pit, yaw, 0, 'YXZ'))); this.camPos.copy(cam.position); this.cq.copy(p.q); (this.camUp ||= V()).copy(p.up);
    const Z = this.zoom || 0, f = (68 + this.boosting * 9 * (1 - Z * .7) - this.braking * 3) * (1 - Z * .42); if (Math.abs(cam.fov - f) > .02) { cam.fov = snap ? f : damp(cam.fov, f, 6 + Z * 8, dt); cam.updateProjectionMatrix(); } if (this.boosting > .5) this.shake = Math.max(this.shake, .1); this.jolt(cam);
  }
  // The title, the hangar and the paint shop.
  menuCam(dt) {
    const p = this.p, cam = this.cam, h = this.show, T = h > 1, e = (1 - (this.reveal = Math.min(1, (this.reveal ?? 1) + dt / 1.1))) ** 3, big = (this.ship.userData.wide ||= new THREE.Box3().setFromObject(this.ship).getSize(new THREE.Vector3()).length()) / 22, yaw = Math.atan2(-p.fwd.x, -p.fwd.z), o = yaw + (T ? this.turn : h ? this.t * .42 : .72 + Math.sin(this.t * .13) * .16) - e * 2.4, R = (T ? 31 : h ? 29 : 27) * (h ? big ** .7 : 1) * (1 + e * 1.6), l = T ? this.tilt : h ? .2 + Math.sin(this.t * .21) * .06 : .1; cam.up.copy(Y); cam.position.set(p.pos.x + Math.sin(o) * R * Math.cos(l), p.pos.y + Math.sin(l) * R, p.pos.z + Math.cos(o) * R * Math.cos(l));
    if (h) cam.lookAt(p.pos.x + Math.cos(o) * 3.4 * big, p.pos.y - .5, p.pos.z - Math.sin(o) * 3.4 * big); else { cam.lookAt(p.pos.x, p.pos.y + 2.2, p.pos.z); a.set(-1, 0, 0).applyQuaternion(cam.quaternion).multiplyScalar(R * .36 * Math.min(1.25, cam.aspect / 2)); cam.position.add(a); } cam.fov = 48; cam.updateProjectionMatrix(); this.camPos.copy(cam.position);
  }
  jolt(cam) { if (settings.shake && this.kick > .02) cam.rotateX(this.kick * .0026); const s = settings.shake ? this.shake * this.shake : 0; if (s > .001) { cam.rotateX(Math.sin(this.t * 71) * s * .05); cam.rotateY(Math.sin(this.t * 57 + 2) * s * .05); cam.rotateZ(Math.sin(this.t * 49 + 4) * s * .06); } }
}
const FLAME = Object.fromEntries(Object.entries(PARTS).filter(([, x]) => x.col).map(([k, x]) => [k, x.col]));
export const HOT = new THREE.Color(2.4, 1.2, .4), BLUE = new THREE.Color(.4, .9, 2.4);
const HIT = { o: null }, HOME = V(0, 40, 1750);
for (const part of [ARMS, FOES, BREAKS, STAGES, SETPIECES, TIDE, SURGE, FRAY, FROST]) Object.defineProperties(Game.prototype, Object.getOwnPropertyDescriptors(part));
