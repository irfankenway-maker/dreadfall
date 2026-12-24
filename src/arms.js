// Everything you fire: lasers and their heat, seekers, special weapons, decoys, and the trick each ship knows. Methods of Game.
import * as THREE from 'three';
import { V, Q, FWD, clamp, damp, rnd, sym, segDist, HDR } from './math.js';
import { STD, CANNONS, ORDERS } from './data.js';
import { makeOurs } from './props.js';
import { animate } from './ships.js';
import { play, shoot, shot } from './audio.js';
import { input, buzz, auto } from './input.js';

const a = V(), b = V(), c = V(), n = V(), q1 = Q();
const FIRE = HDR(2.4, 1.2, .4), ION = HDR(.4, .9, 2.6), GOLD = HDR(3, 1.6, .4), ALLY = HDR(3, .32, .16), WHITE = HDR(2, 2.2, 2.6), VOID = HDR(1.6, .6, 2.8);
export const FOEM = { n: 1, speed: 300, turn: 1.02, life: 7, hue: '#ff4a3a' }, FAR = { n: 1, speed: 380, turn: .82, life: 8 };
const air = (d) => !d.part && !d.T.site && !d.T.big, solid = (d) => !!(d.part || d.T.site || d.T.big);

export const ARMS = {
  range(r = STD.range) { return r * this.M.range * this.J.range; },
  // Orders the enemy nearest to the nose first, mission targets a little ahead of the rest, and turrets and strays after them.
  rank(d) { return d.ang * 760 + d.dist * .42 - (d.must ? 190 : 0) + (d.dist > 2600 ? 900 : 0) + (d.gunner ? 330 : 0) + (d.extra ? 260 : 0) + (d.type === 'mine' ? 500 : 0) - (d.tail && d.dist < 900 ? 150 : 0); },
  choose(skip) { let best = null, bs = 1e9; for (const d of this.foes) { if (d === skip || d.turned > 0 || d.type === 'gleaneye' && (d.dist > 620 || this.tow)) continue; const s = this.rank(d); if (s < bs) { bs = s; best = d; } } return best; },
  aim(t, by) { this.target = t; this.lock = 0; this.locked = false; this.tk = this.aimT = 0; if (by) { this.pickT = 7; play('tap'); } },
  quit() { this.target = null; this.beamT = 0; this.salvo = null; this.locked = this.firing = this.aimed = this.onIt = false; this.lock = 0; this.seek = []; input.missile = input.special = input.next = input.flare = input.skill = false; },
  // What your streak, your speed and a battered hull add to everything you fire.
  hot() { const M = this.M; return (M.streak ? 1 + Math.min(.3, this.combo * .06) : 1) * (M.fast && this.p.speed > 172 * this.J.speed * 1.2 ? 1.25 : 1) * (M.stand && this.hull < this.hullMax * .5 ? 1.5 : 1); },

  arms(dt) {
    const p = this.p, W = this.W, M = this.M, C = this.C; this.flares(dt); this.dronesFly(dt); for (const d of this.foes) { b.subVectors(d.pos, p.pos); d.dist = b.length(); d.ang = Math.acos(clamp(b.dot(p.fwd) / (d.dist || 1), -1, 1)); } if (this.dead || this.result) return this.quit();
    // target: stays until it is destroyed, you switch, or you clearly line up on another one
    this.aimT += dt; this.pickT -= dt; let t = this.target; if (t && (t.gone || !this.foes.includes(t) || t.type === 'gleaneye' && this.pickT < 0 && (this.tow || t.dist > 800))) t = null; if (!t) { t = this.choose(); if (t !== this.target) this.aim(t); }
    if (input.next) { input.next = false; const l = this.foes.filter((d) => d !== t && d.dist < 3200).sort((x, y) => (x.seen > this.t - 5) - (y.seen > this.t - 5) || this.rank(x) - this.rank(y)); if (l[0]) { if (t) t.seen = this.t; this.aim(t = l[0], true); } }
    if (t && this.pickT < 0 && (t.ang > .5 || t.gunner && t.ang > .2)) { const o = this.choose(t); this.swapT = o && o.ang < .3 && o.dist < this.range() ? this.swapT + dt : 0; if (this.swapT > .55) { this.swapT = 0; this.aim(t = o); } } else this.swapT = 0;
    if (t) {   // lock: hold the target inside the seeker's view and range
      this.seeT = (this.seeT || 0) - dt; if (this.seeT <= 0) { this.seeT = .15; t.clear = this.sees(p.pos, t.pos, t.T.r + 26); } this.inRange = t.dist < this.range(); const can = t.ang < (solid(t) ? .6 : .5) * M.wide * this.J.wide && this.inRange && t.clear !== false, was = this.lock;
      if (can) { this.lock = Math.min(1, this.lock + dt / (STD.lock * this.D.lock) * M.lock * this.J.lock); this.tk -= dt; if (this.lock < 1 && this.tk <= 0) { this.tk = .13; play('tick'); } if (this.lock >= 1 && was < 1) { this.locked = true; play('lock'); buzz(18); } } else { this.lock = Math.max(0, this.lock - dt * 2.2); if (this.lock < .6) this.locked = false; }
    }
    this.lasers(dt, t); this.special(dt, t); const quick = STD.reload * M.load * (this.order === 'form' ? .7 : 1), full = () => this.rails.filter((x) => x >= 1).length; this.rails.forEach((r, i) => { if (r < 1 && this.msl > full()) this.rails[i] = Math.min(1, r + dt / quick); });
    if (input.missile && this.G?.goal === 'shot' && this.sunshot()) input.missile = false; if (input.missile && this.skims) { input.missile = false; this.cast(); } if (input.missile) { input.missile = false; const i = this.rails.findIndex((r) => r >= 1); if (!this.locked) this.onEvent('nolock', t && !this.inRange ? 'Too far to lock' : 'Not locked yet'); else if (i < 0) this.onEvent('nolock', this.msl ? 'Reloading' : 'No seekers left'); else { this.rails[i] = 0; if (!this.D.free) this.msl--; this.launch('me', t, this.from(i % 2 ? 3 : -3, -1.4, -1), p.vel, STD); buzz(35); } }
  },
  from(x, y, z) { return b.set(x, y, z).applyMatrix4(this.ship.matrixWorld); },

  // ---------------------------------------------------------------- lasers
  lasers(dt, t) {
    const p = this.p, M = this.M, C = this.C, over = this.skillOn > 0 && this.J.skill === 'overcharge', shell = this.skillOn > 0 && this.J.skill === 'shells', cool = .46 * this.J.cool * M.cool; this.gunT -= dt; this.heatT += dt; if (this.heatT > .16 || this.over) this.heat = Math.max(0, this.heat - cool * (this.over ? .8 : 1) * dt); if (this.over && this.heat < .12) { this.over = false; play('charged'); } if (this.heat < .4) this.rest = false;
    // You aim. Each enemy has a spot ahead of it where the bolts would meet it, and a circle around that spot. On the circle the bolts bend the last bit of the way by themselves.
    // Just beside it they bend a little, and further out they fly straight on. The lasers fire by themselves once the nose is close to the circle, and take a breath before they overheat.
    const reach = C.reach * M.reach; let g = null, gb = 9; for (const d of this.foes) { if (d.dist > reach || d.turned > 0 || d.ang > .7) continue; const off = this.offLead(d), rad = d.rad = this.D.circle + Math.min(.04, d.T.r / d.dist * .4), k = off / rad - (d === t ? .5 : 0) + (d.gunner && t && !t.gunner ? .4 : 0); if (off < rad * 1.7 && k < gb) { gb = k; g = d; d.off = off; } }
    if (g) { if (this.t > (g.gc || 0)) { g.gc = this.t + .2; g.gs = this.sees(p.pos, g.pos, g.T.r + 26); } if (!g.gs) g = null; } this.onIt = !!g && g.off <= g.rad; const want = !!g && auto() && !this.rest || input.fire; this.firing = want && !this.over; this.gunAt = g; if (!this.firing || this.gunT > 0) return;
    this.gunT = C.gap * M.rate * (over ? .5 : 1); this.heatT = 0; if (!over) { this.heat += C.heat * M.hot * (shell ? .5 : 1); if (this.heat >= 1) { this.heat = 1; this.over = true; play('overheat'); this.onEvent('note', 'Lasers overheated'); } else if (this.heat > .92 && !input.fire) this.rest = true; }
    const G = this.ship.userData.guns, gi = this.gunN++ % G.length, m = G[gi], from = this.from(...m).clone(), dir = p.fwd.clone(); if (g) { this.leadOf(g, c, from).sub(from).normalize(); dir.lerp(c, .94 * clamp((g.rad * 1.6 - g.off) / (g.rad * .6), 0, 1)).normalize(); }
    const dmg = C.dmg * this.J.gun * M.gun * this.hot() * (shell ? 1.35 : 1), col = (C.hdr ||= HDR(...C.col)), N = C.pellets || 1; for (let i = 0; i < N; i++) { const v = dir.clone(), s = N > 1 ? .055 : .005; v.x += sym(s); v.y += sym(s); v.z += sym(s); this.bullets.push({ p: from.clone(), v: v.normalize().multiplyScalar(C.speed), sp: C.speed, life: reach / C.speed + .06, w: shell ? C.w * 1.7 : C.w, len: C.len, col, lamp: shell ? 110 : 74, me: true, C, dmg, sk: 0, R: shell ? 34 : 0, sm: 0 }); } shoot(this.kind, C.id, Math.sign(m[0]), over ? .85 : 1);
    // the weight of a shot: a flash at the barrel, the barrel and the ship jump back, and a low thump under the laser
    const wt = clamp(Math.sqrt(C.dmg * N / 9), .5, 1.6) * (shell ? 1.3 : 1) * (over ? .6 : 1), F = this.fx, pv = p.vel; this.ship.userData.kick[gi % 2] = 1; this.kick = Math.min(1.6, (this.kick || 0) * .5 + wt * .8); play('thump', wt); F.p(from.x, from.y, from.z, pv.x, pv.y, pv.z, .07, 8 + 4 * wt, 3, col.r * 1.3, col.g * 1.3, col.b * 1.3, 1, 2); F.p(from.x + p.fwd.x * 2, from.y + p.fwd.y * 2, from.z + p.fwd.z * 2, pv.x, pv.y, pv.z, .045, 4 + 2 * wt, 2, 3, 3, 3, .9, 2); F.light(from, 50 + 16 * wt, col, 2.2, .08);
  },
  // Where to point so that the bolts meet the enemy, and how far the nose is from there.
  leadOf(d, out, from = this.p.pos) { return out.copy(d.pos).addScaledVector(d.vel, d.pos.distanceTo(from) / this.C.speed); },
  offLead(d) { this.leadOf(d, c).sub(this.p.pos).normalize(); return Math.acos(clamp(c.dot(this.p.fwd), -1, 1)); },
  // How much a laser does to this particular thing.
  bite2(d, o) { const M = this.M, C = o.C; if (!C) return o.dmg; const cover = d.sh > 0 || d.type === 'dome' || d.type === 'drum' || d.type === 'node'; let k = cover ? C.shield : C.hull; if (d === this.target && this.locked) k *= M.crack; if (solid(d)) k *= M.ripper; return o.dmg * k; },

  // ---------------------------------------------------------------- special weapons
  use(k) { if (!this.D.free) this.sp -= k; this.spT = Math.max(0, this.spT - k / this.slots); },
  special(dt, t) {
    const p = this.p, W = this.W, M = this.M, S = this.salvo; if (S) { S.t -= dt; while (S.n > 0 && S.t <= 0) { S.t += .07; S.n--; const from = this.from(S.n % 2 ? 4.4 : -4.4, -1.1, -2).clone(), dir = p.fwd.clone(); if (t) { c.copy(t.pos).addScaledVector(t.vel, t.dist / 620).sub(from).normalize(); if (c.dot(dir) > .965) dir.lerp(c, .78).normalize(); } dir.x += sym(.013); dir.y += sym(.013); dir.z += sym(.013); this.bullets.push({ p: from, v: dir.multiplyScalar(620), sp: 620, life: W.range * M.range / 620, w: 1.5, len: 9, col: FIRE, lamp: 90, me: true, dmg: W.dmg * M.sdmg * this.hot(), R: W.splash, sm: 0, sk: 0 }); play('rocket'); this.shake = Math.max(this.shake, .14); } if (S.n <= 0) this.salvo = null; }
    this.beamT = Math.max(0, this.beamT - dt); if (this.beamT > 0) this.lance(dt, t, W.dmg * M.sdmg * this.hot(), W.range * M.range, HDR(3, 1, .35), Math.min(1, this.beamT * 5)); this.slugT = Math.max(0, (this.slugT || 0) - dt); if (this.slugT > 0) this.beams.push({ a: this.slugA, b: this.slugB, w: .5 + this.slugT * 3, col: WHITE, k: (this.slugT / .4) ** 2 * 1.5 });
    // Each target locks one after the other while it stays in view, and one shot goes to each. Shots come back one at a time.
    this.spT = Math.min(1, this.spT + dt / (W.reload * M.sload)); const seeker = !W.kind, more = seeker ? this.J.extra : 0, slots = this.slots = W.slots + (W.kind && W.kind !== 'rail' ? 0 : M.salvo) + more, ready = this.ready = Math.min(this.sp, Math.floor(this.spT * slots + .001)), N = Math.min(ready, W.n + M.salvo + more);
    const fits = (d) => !(d.turned > 0) && (W.on === 'any' ? d.type !== 'mine' : W.on === 'part' ? solid(d) : !solid(d)), view = W.view * Math.min(1.35, this.J.wide), key = (d) => (d === t ? -1 : 0) - (d.must ? .3 : 0) - (d.sl || 0) * .5 + d.ang + (d.gunner ? .25 : 0), R = this.range(W.range);
    const seek = this.seek = seeker && N ? this.foes.filter((d) => fits(d) && d.dist < R && d.ang < view).sort((x, y) => key(x) - key(y)).slice(0, N) : []; let busy = false; for (const d of this.foes) if (!seek.includes(d)) d.sl = Math.max(0, (d.sl || 0) - dt * 2.5); for (const d of seek) if ((d.sl || 0) < 1 && !busy) { busy = true; d.sl = Math.min(1, (d.sl || 0) + dt / (.4 * this.D.lock) * M.lock * this.J.lock); if (d.sl >= 1) play('tick'); }
    this.marks = seek.filter((d) => d.sl >= 1); this.aimed = W.kind === 'rail' && ready > 0 && this.foes.some((d) => d.dist < R && d.ang < .03 + d.T.r * .6 / d.dist); if (!input.special) return; input.special = false;
    if (!this.sp) return this.onEvent('nolock', `No ${W.name} left`); if (!ready) return this.onEvent('nolock', 'Reloading'); const l = this.marks;
    if (W.kind === 'rocket') { this.call('rocket'); this.use(1); this.salvo = { n: W.n + M.salvo * 4, t: 0 }; buzz(60); } else if (W.kind === 'laser') { this.call('laser'); this.use(1); this.beamT = 2.5 + M.salvo * .6; play('beam'); buzz(40); } else if (W.kind === 'rail') { this.call('rail'); this.use(1); this.fireSlug(); buzz(70); } else if (W.kind === 'drone') { this.use(1); this.sendDrones(W.n + M.salvo); buzz(40); }
    else if (W.kind === 'hole') { this.use(1); this.bullets.push({ p: this.from(0, -1, -8).clone(), v: p.fwd.clone().multiplyScalar(620), sp: 620, life: clamp(t && t.ang < .35 ? t.dist / 620 : .9, .35, R / 620), w: 3, len: 5, col: VOID, lamp: 160, me: true, hole: true, sk: 0, dmg: 0 }); play('hole'); buzz(60); }
    else if (!l.length) this.onEvent('nolock', seek.length ? 'Not locked yet' : W.on === 'part' ? 'No big target in range' : 'No target in range');
    else { this.call(W.range > 2000 ? 'far' : 'special'); this.use(l.length); l.forEach((d, k) => { c.copy(p.vel).addScaledVector(p.rt, (k - (l.length - 1) / 2) * 70); this.launch('me', d, this.from((k % 2 ? 1 : -1) * (3 + k), -1.6, -1), c, W); d.sl = 0; }); buzz(50); }
  },
  // A beam that burns whatever the nose is on. Used by the lance and by the Halberd's own trick.
  lance(dt, t, dps, R, col, k) {
    const p = this.p, B = this.beam, from = this.from(0, -1, -9); B.a.copy(from); let hit = null, best = .15, len = R; for (const d of this.foes) if (d.ang < best + (d === t ? .06 : 0) + d.T.r / d.dist * .4 && d.dist < len && !(d.turned > 0) && this.sees(p.pos, d.pos, d.T.r + 26)) { best = d.ang; hit = d; } n.copy(p.fwd); if (hit) { n.subVectors(hit.pos, B.a); len = n.length(); n.divideScalar(len); } else for (let s = 20; s < R;) { const g = this.gapAt(c.copy(B.a).addScaledVector(n, s), null); if (g < 2) { len = s; break; } s += Math.max(8, g); }
    B.b.copy(B.a).addScaledVector(n, len); B.w = (2.2 + sym(.4)) * k; B.col.copy(col); B.k = k * (.85 + rnd(.3)); this.beams.push(B); this.shake = Math.max(this.shake, .12); if (Math.random() < dt * 50) this.fx.hit(B.b, col, .9); if (Math.random() < dt * 20) this.fx.smoke(B.b, 5, 1); if (hit) { this.hitT = .1; this.damage(hit, dps * dt * (solid(hit) ? this.J.ships : this.J.air)); }
  },
  // The railgun: one slug that crosses the battle at once and goes through every fighter in line.
  fireSlug() {
    const p = this.p, W = this.W, from = this.from(0, -.9, -9).clone(), dir = p.fwd.clone(), R = this.range(W.range); let best = null, bs = 9; for (const d of this.foes) if (d.dist < R && d.ang < .035 + d.T.r * .6 / d.dist && d.ang < bs) { bs = d.ang; best = d; } if (best) dir.copy(best.pos).sub(from).normalize(); let len = R; for (let s = 20; s < R;) { const g = this.gapAt(c.copy(from).addScaledVector(dir, s), null); if (g < 1) { len = s; break; } s += Math.max(8, g); }
    const dmg = W.dmg * this.M.sdmg * this.hot(); for (const d of [...this.foes]) { const s = c.copy(d.pos).sub(from).dot(dir); if (s < 0 || s > len + d.T.r + 20 || c.addScaledVector(dir, -s).length() > d.T.r + 8) continue; this.hitT = .16; this.fx.hit(d.pos, WHITE, 2.4); this.damage(d, dmg * (solid(d) ? this.J.ships : this.J.air)); } this.slugA = from; this.slugB = from.clone().addScaledVector(dir, len); this.slugT = .4;
    for (let s = 20; s < Math.min(len, 1500); s += 26 + s * .05) { c.copy(from).addScaledVector(dir, s); this.fx.p(c.x, c.y, c.z, sym(8), sym(8), sym(8), .8, 3, 9, .5, .9, 1.6, .5, 2); } if (len < R) this.fx.hit(this.slugB, WHITE, 3); play('rail'); this.shake = Math.max(this.shake, .5); p.vel.addScaledVector(p.fwd, -30);
  },
  // Three small drones that circle you and shoot at whatever comes near.
  sendDrones(k) { for (let i = 0; i < k; i++) { const obj = (this.dronePool ||= []).pop() || makeOurs('locust'); if (!obj.parent) this.scene.add(obj); obj.visible = true; obj.scale.setScalar(.45); this.drones.push({ obj, p: this.p.pos.clone(), t: 0, life: 13, gun: i * .1, ph: i / k * 6.283 }); } play('drones'); },
  dronesFly(dt) {
    const p = this.p, W = this.W; for (let i = this.drones.length - 1; i >= 0; i--) { const o = this.drones[i]; o.t += dt; if (o.t > o.life || this.dead) { this.fx.boom(o.p, .4); o.obj.visible = false; this.dronePool.push(o.obj); this.drones.splice(i, 1); continue; } const A = this.t * 2.1 + o.ph; c.copy(p.pos).addScaledVector(p.rt, Math.cos(A) * 19).addScaledVector(p.up, Math.sin(A) * 13 + 3).addScaledVector(p.fwd, 10); o.p.lerp(c, 1 - Math.exp(-9 * dt)).addScaledVector(p.vel, dt * .9); o.gun -= dt; let t = null, bs = 700; for (const d of this.foes) if (d.dist < bs && !(d.turned > 0) && d.type !== 'mine') { bs = d.dist * (d.gunner ? 1.6 : 1); t = d; } n.copy(p.fwd); if (t) { n.subVectors(t.pos, o.p).normalize(); if (o.gun <= 0) { o.gun = .16; this.shoot(o.p, n, 900, GOLD, { me: true, dmg: 5 * this.M.sdmg, life: .85, w: .55, len: 16 }); if (i === 0) this.heard('drone', o.p, .4); } } o.obj.position.copy(o.p); o.obj.quaternion.slerp(q1.setFromUnitVectors(FWD, n), 1 - Math.exp(-12 * dt)); animate(o.obj, 1, 0, dt, this.t); }
  },
  shoot(from, dir, speed, col, o) { this.bullets.push({ p: from.clone(), v: dir.clone().multiplyScalar(speed), sp: speed, col, lamp: 60, w: .8, len: 22, life: 1, sk: 0, ...o }); },

  // A gunner who picks targets alone. way: 1 = only ahead, -1 = only behind, 0 = all round. `small` = fighters only.
  gunner(dt, i, gap, dmg, R, at, way, small) {
    const T = (this.turT ||= [0, 0]); T[i] -= dt; if (T[i] > 0) return; let t = null, bs = R; for (const d of this.foes) if (d.dist < R && d.type !== 'mine' && !(d.turned > 0) && !(small && d.part) && (!way || (way > 0 ? d.ang < 1.25 : d.ang > 1.4))) { const s = d.dist * (d.part ? 1.7 : 1); if (s < bs) { bs = s; t = d; } }
    if (!t) { T[i] = .12; return; } T[i] = gap; this.from(...at); a.copy(b); n.copy(t.pos).addScaledVector(t.vel, t.dist / 950).sub(a).normalize(); this.shoot(a, n, 950, ALLY, { me: true, dmg: dmg * this.M.gun, life: R / 800, w: .7 }); shot('gunner', small ? .32 : .55);
  },
  // ---------------------------------------------------------------- the ship's own trick
  skill(dt) {
    const p = this.p, K = this.K, k = this.J.skill; this.skillT = Math.max(0, this.skillT - dt); const was = this.skillOn; this.skillOn = Math.max(0, this.skillOn - dt); if (was > 0 && this.skillOn <= 0 && k === 'ghost') p.hid = 0; if (this.dead || this.result) { this.skillOn = 0; input.skill = false; return; }
    if (this.J.tail && !(this.skillOn > 0)) this.gunner(dt, 0, .24, 6, 640, this.ship.userData.turret, -1, true);
    if (input.skill) { input.skill = false; if (this.skillT > 0) this.onEvent('nolock', `${K.name} not ready`); else { this.skillT = this.skillMax; this.skillOn = K.last; this.onEvent('skill', K.name); play('skill'); buzz([20, 30, 40]); if (k === 'repair') { this.patch(.33); this.sh = this.shMax; this.fx.light(p.pos, 60, GOLD, 2, .8); } if (k === 'ghost') { p.hid = K.last; for (const m of this.missiles) if (m.on && m.foe) m.lost = true; for (const d of this.foes) if (!d.part) { d.st = 'roam'; d.stT = 3; d.wt = 0; } } if (k === 'overcharge') { this.heat = 0; this.over = this.rest = false; } if (k === 'wildfire') { this.fx.wave(p.pos, 360, FIRE, .8); this.fx.light(p.pos, 260, FIRE, 4, .8); this.shake = Math.max(this.shake, .6); play('boom', .8); for (const m of this.missiles) if (m.on && m.foe) m.lost = true; for (const d of [...this.foes]) if (d.dist < 420 + d.T.r && !(d.turned > 0) && d.type !== 'reactor') { this.fx.hit(d.pos, FIRE, 2); this.damage(d, 170 * (1 - .5 * Math.min(1, d.dist / 420))); } } if (k === 'burst') { this.fx.wave(p.pos, 40, FIRE, .5); for (const m of this.missiles) if (m.on && m.foe) m.lost = true; } if (k === 'colours') { this.fx.wave(p.pos, 260, GOLD, .9); let c = 0; for (const d of [...this.foes].sort((x, y) => x.dist - y.dist)) if (!d.part && !d.T.site && !d.T.path && !d.T.ace && !d.T.big && d.dist < 1200 && c++ < 4) { d.turned = K.last; d.tg = null; } } this.call('skill_' + k); } }
    if (!(this.skillOn > 0)) return; if (k === 'swallow') for (const m of this.missiles) if (m.on && m.foe) m.lost = true; if (k === 'focus') this.lance(dt, this.target, 230 * this.J.gun * this.M.gun, 900, HDR(.5, 1.3, 3.4), Math.min(1, this.skillOn * 4));
    if (k === 'gunner') this.gunner(dt, 0, .11, 8, 760, this.ship.userData.turret || [0, 2, 0], 0); if (k === 'crossfire') { this.gunner(dt, 0, .12, 9, 860, this.ship.userData.turret, -1); this.gunner(dt, 1, .12, 9, 860, [0, -1.3, -9], 1); }
    if (k === 'ram') { if (Math.random() < dt * 40) this.fx.spark(this.from(sym(6), sym(4), -12), 1, ION, 60, .3); for (const d of [...this.foes]) if (d.dist < d.T.r + 16 && d.type !== 'reactor') { this.damage(d, 420 * (d.rammed > this.t ? 0 : 1)); d.rammed = this.t + .8; this.shake = Math.max(this.shake, .5); this.fx.hit(d.pos, ION, 2); } }
  },
  setOrder(id) { this.order = id; this.orderT = this.t; const o = ORDERS.find((x) => x.id === id); for (const f of this.allies) { f.tg = null; f.away = 0; f.msl = Math.min(f.msl, 1.5 + f.i); } this.onEvent('order', o); if (this.allies.length) this.call('order_' + id); },

  // ---------------------------------------------------------------- missiles
  launch(who, target, pos, vel, W) {
    const m = this.missiles.find((x) => !x.on && x.who === who); if (!m) return null; m.on = true; m.t = 0; m.tg = target; m.W = W; m.p.copy(pos); m.v.copy(vel).multiplyScalar(who === 'foe' ? 1.1 : 1.25); m.k = who === 'me' ? this.M.motor : 1; if (m.v.length() < 60) m.v.copy(target?.pos || FWD).sub(target ? pos : V()).setLength(90); m.m.visible = true; m.m.scale.setScalar(W.big || 1); m.sm = 0; m.lost = m.spoof = m.tried = false; m.bait = null; m.from = target?.pos.distanceTo(pos) || 0; m.cam = who === 'me' && !!W.big && W.big > 1.2; play('missile', who === 'ally' ? .35 : 1); if (who === 'me') this.shake = Math.max(this.shake, .18); return m;
  },
  kill(m) { m.on = false; m.m.visible = false; },
  // A missile that lost you, by a hard turn or by decoys.
  shook(note, how = 'dodge') { this.score += 50; this.call(how); this.onEvent('note', note + ' +50'); if (this.M.cold) { this.patch(.05); this.rails.forEach((r, i) => { if (this.msl > i) this.rails[i] = 1; }); play('lock'); } },
  moveShots(dt) {
    const p = this.p, B = this.bullets, live = !this.dead && !this.result, S = this.J.size || 1;
    for (let i = B.length - 1; i >= 0; i--) {
      const o = B[i]; o.life -= dt; b.copy(o.p); o.p.addScaledVector(o.v, dt); let dead = o.life <= 0;
      if (o.me && !dead) {
        for (const d of this.foes) { if (o.C && d.dist > 2600) continue; const r = d.T.r + (o.R ? 6 : 0); if (Math.abs(d.pos.x - o.p.x) > r + 40 || Math.abs(d.pos.y - o.p.y) > r + 40 || segDist(b, o.p, d.pos) > r) continue; dead = true; this.hitT = .16; if (d.turned > 0) { this.fx.hit(o.p, o.col, .7); break; } o.p.lerp(d.pos, .35); this.fx.hit(o.p, d.sh > 0 ? ION : o.col, o.C ? .85 : 1.2); if (!(d.sh > 0) && o.C) this.fx.chips(o.p, a.copy(d.vel || o.v).multiplyScalar(d.vel ? .8 : 0).addScaledVector(o.v, -.035), 2, d.part ? 1.2 : .6); this.hitK = 1; play(d.sh > 0 ? 'shield2' : 'hit'); const dmg = this.bite2(d, o); if (o.C?.jam) { d.ion = (d.ion || 0) + dmg; if (d.ion > 34 && !d.T.ace && !(d.jam > 0)) { d.ion = 0; d.jam = d.part ? 3.5 : 2.6; this.fx.ion(d.pos, .5); } } if (o.R || o.C?.splash) this.blast(o.p.clone(), o.R || o.C.splash, dmg, d, o.R ? .55 : .3); else this.damage(d, dmg, false, o); if (this.M.arc && o.C) this.arc(d, dmg * .5); break; }
        if (!dead && (o.sk -= o.sp * dt) <= 0) { const g = this.gapAt(o.p, n); if (g < 1.5) { dead = true; const s = this.caps.find((x) => !x.dead && x.up && x.sh && o.p.distanceTo(x.pos) < x.r * 1.05 && x.gap(o.p.x, o.p.y, o.p.z) < 6); if (s && !s.friend) { s.shieldHit(o.p); play('shield2', .5); } this.fx.hit(o.p, o.col, o.C ? .8 : 1.3); if (o.R || o.C?.splash) this.blast(o.p.clone(), o.R || o.C.splash, o.dmg * .7, null, o.R ? .55 : .3); } else o.sk = g - 1; }
        if (o.R && !dead && (o.sm -= dt) <= 0) { o.sm = .03; this.fx.smoke(o.p, 2.2, .7, 0); } if (dead && o.hole) this.openHole(o.p);
      } else if (!dead && o.foe) {
        if (live && segDist(b, o.p, p.pos) < 6.4 * S) { dead = true; this.hurt(o.dmg, false, o.src || b); this.fx.hit(o.p, this.sh > 0 ? ION : o.col, .7); } else if (live && !o.near && o.p.distanceToSquared(p.pos) < 1500) { o.near = 1; play('zip', .7); }
        if (!dead && this.friend?.hp > 0 && segDist(b, o.p, this.friend.pos) < (this.friend.R || 26)) { dead = true; this.hitFriend(o.dmg); this.fx.hit(o.p, o.col, .8); }
      } else if (dead && o.fin) { this.fx.hit(o.p, o.col, o.fin); if (o.on?.up && o.on.sh) o.on.shieldHit(o.p); }
      if (dead) { B[i] = B[B.length - 1]; B.pop(); }
    }
    this.holesPull(dt); this.incoming = false; this.inc = null; this.airb = 0; let near = 1e9;
    for (const m of this.missiles) {
      if (!m.on) continue; m.t += dt; const W = m.W, tgt = m.foe ? (live ? p : null) : m.tg, life = W.life || Math.max(5.4, W.range / W.speed + 1.6), sp = clamp(m.v.length() + dt * (W.acc || 280), 0, W.speed * m.k), alive = m.foe ? tgt : tgt && !tgt.gone && this.foes.includes(tgt);
      if (!m.foe && !alive && !m.lost) m.tg = this.foes.find((d) => d.pos.distanceTo(m.p) < 520 && !d.gone && !(d.turned > 0) && (!W.on || W.on === 'any' || (W.on === 'part') === solid(d))) || null; n.copy(m.v).normalize();
      if (alive && !m.lost) {
        c.copy(tgt.pos).addScaledVector(tgt.vel, Math.min(1, tgt.pos.distanceTo(m.p) / 500) * .6); const L = c.distanceTo(m.p); if (tgt.part && L > 90) c.addScaledVector(tgt.out(a), Math.min(170, (L - 60) * .5)); c.sub(m.p).normalize(); const ang = Math.acos(clamp(n.dot(c), -1, 1)), max = (m.foe ? this.D.seek * (.6 + .4 * S) * W.turn : (W.turn + m.t) * m.k) * dt; if (ang > 1e-4) n.lerp(c, Math.min(1, max / ang)).normalize(); m.v.copy(n).multiplyScalar(sp);
        if (W.once && m.t > .5 && ang > 1.3) { m.lost = true; this.onEvent('miss'); this.call('miss', tgt); }   // the big fast ones do not come back for a second try
        if (m.foe && m.t > .8 && ang > 1.15) { m.lost = true; this.shook('Missile dodged'); }
        if (m.foe && !m.lost && this.decoyT > 0 && m.t > .2 && L < 700) { m.lost = true; m.bait = (this.lights.at(-1)?.p || p.pos).clone(); this.shook('Missile fooled', 'flared'); }
        if (m.foe && !m.lost && m.t > .9 && !m.spoof) { m.spoof = true; if (this.allies.length && Math.random() < (this.order === 'cover' ? .6 : this.M.escort ? .3 : 0) + (this.order === 'cover' && this.M.escort ? .2 : 0)) { m.lost = true; this.flare(this.allies[0].pos); this.onEvent('note', 'Your squadron drew the missile away'); this.call('drew'); } }
        if (m.foe && !m.lost) { this.incoming = true; this.airb++; if (L < near) { near = L; this.inc = m; } }
        // enemy pilots fight back: decoys and a hard break. Close shots, and shots from behind, are much harder to shake
        if (m.who === 'me' && !m.tried && L < 260 && air(tgt) && !tgt.T.path) { m.tried = true; let k = this.D.evade * (tgt.T.ace ? 1.7 : tgt.type === 'shrike' || tgt.type === 'locust' ? .55 : 1) * (1 - (W.sure || 0)) * this.M.sure; k *= (m.from < 450 ? .4 : m.from > 1100 * this.M.range * this.J.range ? 1.35 : 1) / m.k; if (tgt.fwd.dot(n) > .7) k *= .6; if (this.t > (tgt.flr || 0) && !(tgt.jam > 0) && Math.random() < k) { tgt.flr = this.t + 7; tgt.brk = 1.5; this.flare(tgt.pos); m.lost = true; this.onEvent('note', 'Decoys! It shook the seeker off'); this.call('evade', tgt); continue; } }
        if (L < (m.foe ? 12 : tgt.T.r + (W.prox || 9))) { this.kill(m); if (m.foe) { this.fx.boom(m.p, .5); this.hurt(20, false, m.p); play('boom', .6); } else { this.fx.boom(m.p, W.stun ? .4 : W.splash ? 1.5 : .55); this.strike(tgt, m); } continue; }
        if (W.split && L < 420 && m.t > .35) { this.kill(m); this.fx.boom(m.p, .4); play('split'); const near = this.foes.filter((d) => d.pos.distanceTo(m.p) < 760 && !(d.turned > 0) && d.type !== 'mine').sort((x, y) => (x === tgt ? -1e4 : x.pos.distanceTo(m.p)) - (y === tgt ? -1e4 : y.pos.distanceTo(m.p))).slice(0, 5); for (let i = 0; i < W.split + this.M.salvo * 2; i++) { const d = near[i % near.length] || tgt; c.copy(n).multiplyScalar(300).add(a.set(sym(150), sym(150), sym(150))); this.launch('me', d, m.p, c, W.bit ||= { dmg: W.dmg, speed: 520, turn: 6, range: 760, life: 3.2, splash: 0, on: 'any', sure: .4, big: .6, small: true, n: 8 }); } continue; }
      } else { if (m.bait) { c.subVectors(m.bait, m.p); if (c.length() < 18) { this.kill(m); this.fx.boom(m.p, .6); play('boom', .4); continue; } n.lerp(c.normalize(), Math.min(1, dt * 5)).normalize(); } m.v.copy(n).multiplyScalar(Math.max(sp, 1)); }
      m.p.addScaledVector(m.v, dt); m.m.position.copy(m.p); m.m.quaternion.setFromUnitVectors(FWD, n); m.sm -= dt; while (m.sm <= 0) { m.sm += m.who === 'ally' || W.n > 1 ? .034 : .022; c.copy(m.p).addScaledVector(n, -4 - rnd(4)); this.fx.p(c.x, c.y, c.z, sym(3), sym(3), sym(3), 1.1, 1.6 * (W.big || 1), 6 * (W.big || 1), .42, .42, .46, .3, 0); } this.fx.light(m.p, 60, m.foe ? FIRE : GOLD, 1.3, .05);
      if (m.who === 'me' && !m.lost && alive && m.t > life && !W.small) { this.onEvent('miss'); this.call('miss', tgt); } const wall = m.t > .35 && this.gapAt(m.p, null) < -2; if (m.t > life || m.lost && m.t > 5 || wall) { this.fx.boom(m.p, .45); play('boom', .25); this.kill(m); if (wall && m.who === 'me' && W.splash) this.burst(m.p, W, m); else if (wall && alive && !m.foe && tgt.part && tgt.pos.distanceTo(m.p) < tgt.T.r + 40) this.strike(tgt, m); }
    }
    this.near = near;
  },
  arc(d, dmg) { let t = null, bs = 210; for (const o of this.foes) { const L = o === d || o.turned > 0 ? 1e9 : o.pos.distanceTo(d.pos) - o.T.r; if (L < bs) { bs = L; t = o; } } if (t) { this.shoot(d.pos, n.subVectors(t.pos, d.pos).normalize(), 2400, ION, { life: d.pos.distanceTo(t.pos) / 2400, w: .6, len: 60 }); this.damage(t, dmg); } },
  strike(d, m) {
    const W = m.W, ally = m.who === 'ally', big = solid(d); if (!ally) { d.shot = m.from; d.shotT = this.t; this.hitT = .16; } let dmg = W.dmg * (ally ? 1 : (W === STD ? this.M.dmg * (d.hp >= d.max ? this.M.opener : 1) : this.M.sdmg) * this.hot() * (big ? this.J.ships : this.J.air)); if (W.stun) return this.burst(m.p, W, m); if (!ally && d.hp > dmg && !W.small) this.onEvent('hit', d.T.name);
    const R = W.splash || (!ally && W === STD && this.M.frag ? 95 : 0), at = d.pos.clone(); if (R) { for (const o of [...this.foes]) if (o !== d && !(o.turned > 0) && o.pos.distanceTo(at) < R + o.T.r) this.damage(o, dmg * (W.splash ? .6 : .35 * this.M.frag), ally); if (W.splash) { play('boom', .8); this.shake = Math.max(this.shake, clamp(.6 - d.dist / 1800, 0, .5)); } } this.damage(d, ally && d.must && this.order !== 'attack' ? Math.min(dmg, Math.max(0, d.hp - d.max * .12)) : dmg, ally);
  },
  // Something that goes off in the open: the ion torpedo, or a heavy one that met the hull first.
  burst(at, W, m) { at = at.clone(); const R = W.splash, dmg = W.dmg * this.M.sdmg * this.hot(); if (W.stun) { this.fx.ion(at, 2.6); play('ion'); } else { this.fx.boom(at, 1.6); play('boom', .9); } this.shake = Math.max(this.shake, clamp(.7 - at.distanceTo(this.p.pos) / 1500, 0, .5)); for (const o of [...this.foes]) { const D = o.pos.distanceTo(at) - o.T.r; if (D > R || o.turned > 0) continue; this.hitT = .16; if (W.stun && !o.T.ace) o.jam = Math.max(o.jam || 0, W.stun); this.damage(o, dmg * (W.dome && (o.type === 'dome' || o.type === 'drum' || o.type === 'node' || o.sh > 0) ? W.dome : 1) * (solid(o) ? this.J.ships : this.J.air) * (1 - .4 * clamp(D / R, 0, 1))); } },
  blast(at, R, dmg, first, k = .35) { this.fx.boom(at, k); play('boom', k * .8); if (first) this.damage(first, dmg); for (const o of [...this.foes]) if (o !== first && !(o.turned > 0) && o.pos.distanceTo(at) < R + o.T.r) this.damage(o, dmg * .7); },
  // The singularity: pulls fighters in, tears turrets off, and collapses.
  openHole(at) { this.holes.push({ p: at.clone(), t: 0, life: 4 + this.M.salvo }); play('hole2'); this.call('hole'); },
  holesPull(dt) {
    for (let i = this.holes.length - 1; i >= 0; i--) { const h = this.holes[i]; h.t += dt; const R = 380, k = Math.min(1, h.t * 2); this.fx.p(h.p.x, h.p.y, h.p.z, 0, 0, 0, .06, 74 * k, 66 * k, .9, .35, 1.8, 1, 2); this.fx.light(h.p, 420, VOID, 3, .05); for (let j = 0; j < 3; j++) if (Math.random() < dt * 60) { const an = rnd(6.28), r = 60 + rnd(120), x = Math.cos(an) * r, z = Math.sin(an) * r; this.fx.p(h.p.x + x, h.p.y + sym(14), h.p.z + z, -x * 2.4 - z * 2, 0, -z * 2.4 + x * 2, .5, 7, 1, 1.4, .6, 2.6, .8, 2); }
      this.beams.push({ a: h.p, b: n.copy(h.p).add(a.set(.1, .1, .1)).clone(), w: 7 * k, col: BLACK, k: 1 }); for (const d of [...this.foes]) { const L = d.pos.distanceTo(h.p); if (L > R || d.turned > 0) continue; if (!d.part && !d.T.site) { d.pos.lerp(h.p, Math.min(1, dt * 1.5 * (1 - L / R) * (d.T.big ? .15 : 1))); if (L < 40) this.damage(d, 220 * dt * (d.T.ace ? .8 : 2)); } this.damage(d, this.W.dmg * this.M.sdmg * dt * (1.2 - L / R) * (d.gunner ? 1.5 : 1)); }
      if (h.t > h.life) { this.fx.ion(h.p, 3); this.fx.boom(h.p, 2, VOID); play('boom'); this.shake = Math.max(this.shake, .5); for (const d of [...this.foes]) if (d.pos.distanceTo(h.p) < 180 + d.T.r && !(d.turned > 0)) this.damage(d, 90 * this.M.sdmg); this.holes.splice(i, 1); } }
  },

  // ---------------------------------------------------------------- decoys
  get flareWait() { return Math.max(0, this.flareT - this.flareMax * (this.M.drops - 1)); },
  flares(dt) {
    const p = this.p; this.flareT = Math.max(0, this.flareT - dt); this.decoyT = Math.max(0, this.decoyT - dt);
    if (input.flare) { input.flare = false; if (!this.dead && !this.result) { if (this.flareT > this.flareMax * (this.M.drops - 1)) this.onEvent('nolock', 'Decoys reloading'); else { this.flareT += this.flareMax; this.decoyT = 1.5; if (this.M.dazzle) for (const d of this.foes) if (!d.part && !d.T.site && !d.T.big && d.dist < 900) { d.st = 'roam'; d.stT = 6; d.wt = 0; d.gun = Math.max(d.gun, 3); } this.burstT = .6; this.burstN = 0; if (this.M.screen) this.foeGap = Math.max(this.foeGap, this.t + this.M.screen); play('flare'); buzz([20, 40, 20, 40, 20]); } } }
    if (this.burstT > 0) { this.burstT -= dt; this.burstN -= dt; while (this.burstN <= 0) { this.burstN += .085; for (const s of [-1, 1]) this.lights.push({ p: this.from(s * 2.5, -1.2, 5).clone(), v: V(s * rnd(46, 86), sym(26), 0).applyQuaternion(p.q).addScaledVector(p.vel, .86), t: 0 }); } }
    for (let i = this.lights.length - 1; i >= 0; i--) { const o = this.lights[i]; o.t += dt; if (o.t > 1.9) { this.lights.splice(i, 1); continue; } o.v.multiplyScalar(1 - Math.min(1, dt * 1.3)); o.p.addScaledVector(o.v, dt); const k = Math.min(1, (1.9 - o.t) * 1.6), z = rnd(6, 10); this.fx.p(o.p.x, o.p.y, o.p.z, 0, 0, 0, .06, z * 1.7 * k, z * k, 2.6, 1.5, .5, .9, 2); if (i % 3 === 0) this.fx.light(o.p, 110, FIRE, 2.4 * k, .05); if (Math.random() < dt * 9) this.fx.spark(o.p, 1, GOLD, 30, .4, .25); }
  },
  flare(at) { for (let i = 0; i < 12; i++) this.fx.p(at.x, at.y, at.z, sym(90), sym(90), sym(90), 1.2, 8, 2, 2.6, 1.6, .7, .95, 2); this.fx.light(at, 130, GOLD, 2.4, .6); },
};
const BLACK = HDR(.02, .01, .03);
for (const k in CANNONS) CANNONS[k].id = k;
