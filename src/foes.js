// Everyone else who flies or shoots: enemy pilots, the friendly squadrons fighting around you, your three wingmen, and the turrets on big ships. Methods of Game.
import * as THREE from 'three';
import { V, Q, Y, clamp, damp, rnd, sym, face, any, HDR } from './math.js';
import { TYPES, SIDE } from './campaign.js';
import { STD } from './data.js';
import { makeFoe, makeOurs } from './props.js';
import { animate } from './ships.js';
import { FOEM, FAR } from './arms.js';
import { play, shot } from './audio.js';
import { buzz } from './input.js';

const a = V(), b = V(), c = V(), n = V(), w = V(), q1 = Q(), Z = V(0, 0, 1);
const COL = Object.fromEntries(Object.entries(SIDE).map(([k, s]) => [k, HDR(...s.col)])), HEAVY = HDR(.5, 3.4, .6), HEAVYC = HDR(.5, 1.4, 4), FLAK = HDR(2.6, 1.5, .6), OURS = HDR(3.4, .5, .2), SMOKEY = HDR(1, .5, .2);
const SIZE = 1.3;   // fighters are drawn a little larger than life, so you can see what you shoot off them
const SLOTS = [[-40, 4, 12], [40, 2, 12], [-78, 9, 36]];

// An elite pilot flies the same ship better, behind a shield of its own. Gold bolts and a gold trail give them away.
const GOLD = HDR(3.6, 2, .3), best = {}, elite = (k) => { const T = TYPES[k]; return (best[k] ||= { ...T, name: `Elite ${T.name}`, hp: T.hp * 1.15, sh: (T.sh || 0) + T.hp * .45, turn: T.turn * 1.12, v: T.v * 1.04, score: T.score * 2, gun: [T.gun[0] * 1.08, T.gun[1] + 1, T.gun[2]], trail: '#ffc24a' }); };

export const FOES = {
  // ---------------------------------------------------------------- making and removing
  add(type, set, o = {}) {
    const B = TYPES[type], best = this.D.elite && B.turn && !B.ace && !B.big && !o.pal && !o.extra && Math.random() < this.D.elite, T = best ? elite(type) : B, obj = (this.pool[type] ||= []).pop() || (() => { const x = makeFoe(type, T); this.scene.add(x); return x; })(); obj.visible = true; if (B.turn && !B.big) obj.scale.setScalar(SIZE); const k = (1 + this.level * .11) * this.D.hp, hp = T.hp * k, sh = (T.sh || 0) * k;
    const d = { type, T, obj, must: true, hp, max: hp, sh, shm: sh, pos: V(), vel: V(), fwd: V(0, 0, -1), up: V(0, 1, 0), wp: V(), av: V(), avT: 0, wt: 0, st: 'roam', stT: rnd(1.5, 4), gun: rnd(1.2, 3), msl: rnd(5, 9), burst: 0, hurt: 0, rib: null, ph: rnd(6), dist: 999, ang: 9, brk: 0, sp: T.v || 0, slow: rnd(.94, 1.06), jam: 0, turned: 0, ...o };
    if (T.v && !T.path) d.rib = this.fx.ribbon(T.trail || SIDE[T.of].trail, T.big ? 1.1 : .5, .55); else if (T.path) d.rib = this.fx.ribbon('#8aff9a', .8, 1); set?.(d); if (d.fwd) face(obj.quaternion, d.fwd, d.up); obj.position.copy(d.pos); d.b = 0; (d.pal ? this.pals : this.foes).push(d); if (obj.userData.mat?.userData.u) obj.userData.mat.userData.u.hot.value = 0; this.mend(obj); return d;
  },
  bin(d) { d.obj.visible = false; this.pool[d.type].push(d.obj); },
  retire(d) { this.bin(d); this.fx.drop(d.rib); },
  // How far a place is outside your view, in radians. Below 0 it can be seen, and nothing may appear there out of thin air.
  hidden(v) { const cam = this.cam, half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect); cam.getWorldDirection(n); c.subVectors(v, this.p.pos).normalize(); return Math.acos(clamp(n.dot(c), -1, 1)) - half - .16; },
  // Where the next fighters come from: a side you are not looking at, inside the battle, with nothing solid in the way.
  entry(R, out) {
    if (this.den?.entry) return this.den.entry(this, out); const p = this.p; let bs = 1e9; for (let k = 0; k < 40; k++) { w.set(sym(), sym(.45), sym()).normalize().multiplyScalar(R * rnd(.85, 1.15)).add(p.pos); w.y = clamp(w.y, this.floor ?? -520, this.lid); const h = this.opening ? 1 : this.hidden(w), s = (h < .1 ? 3000 - h * 1500 : h * 200) + Math.max(0, Math.hypot(w.x, w.z) - (this.arena - 250)) * 2 + (this.gapAt(w, null) < 70 ? 900 : 0) + rnd(200); if (s < bs) { bs = s; out.copy(w); } }
    b.subVectors(out, p.pos).normalize(); const f = b.dot(p.fwd), r = b.dot(p.rt); return f < -.6 ? 'behind' : b.y > .5 ? 'above' : b.y < -.5 ? 'below' : r < 0 ? 'the left' : 'the right';
  },
  spawn(types, o = {}) {
    const p = this.p, list = []; let side = ''; const far = Math.max(...types.map((t) => TYPES[t].from || 1200)), at = V(); if (!this.opening) side = this.entry(far, at); else { for (let k = 0; k < 24; k++) { at.copy(p.pos).addScaledVector(p.fwd, far * .8 + 250).addScaledVector(p.rt, sym(420)).add(a.set(0, rnd(-60, 260), 0)); if (this.gapAt(at, null) > 80) break; } }
    types.forEach((type, i) => list.push(this.add(type, (d) => { for (let k = 0; k < 12; k++) { d.pos.set(sym(1), sym(.6), sym(1)).multiplyScalar(90 + i * 34 + k * 14).add(at); if (this.gapAt(d.pos, null) > 40) break; } d.fwd.subVectors(p.pos, d.pos).normalize(); if (this.opening) { d.fwd.add(a.set(sym(.9), sym(.3), sym(.9))).normalize(); d.st = i < 1 ? 'hunt' : 'roam'; d.stT = rnd(3, 5); } else { d.msl += 5; d.st = 'hunt'; d.stT = rnd(4, 7); } d.wp.copy(d.pos); }, typeof o === 'function' ? o(type, i) : o))); this.side3 = side; return list;
  },
  // Hit something that belongs to them. o = the bolt, if it was one.
  damage(d, dmg, ally, o) {
    if (d.gone || d.locked) return; if (!ally) { if (d.dist < 400) dmg *= this.M.close; d.prey = false; } d.hurt = 1; if (d.sh > 0) { const s = Math.min(d.sh, dmg); d.sh -= s; dmg -= s; d.shT = this.t; if (d.sh <= 0) { this.fx.ion(d.pos, .7); if (!ally) { play('break'); this.onEvent('hit', d.T.name, 'shield down'); } } if (dmg <= 0) return; }
    d.hp -= dmg; if (d.hp > 0) { this.tear(d, o); this.scare(d, ally); return; } d.gone = true; this.foes.splice(this.foes.indexOf(d), 1); const T = d.T, near = clamp(1.25 - d.dist / 1500, .25, 1);
    if (ally) { this.score += T.score >> 1; if (!d.part && !d.extra) this.call('wing', d); }
    else {
      const M = this.M; if (M.medic) this.patch(M.medic); this.mine++; this.killT = .3; if (M.vent) { this.heat = 0; this.over = false; } if (M.follow) { const i = this.rails.findIndex((r) => r < 1); if (i >= 0 && this.msl > this.rails.filter((x) => x >= 1).length) this.rails[i] = 1; } if (M.resup && this.mine % 4 === 0 && this.sp < this.spMax) this.sp++;
      this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 8; const how = d.shot > 1150 && this.t - d.shotT < .1 ? 'Long shot' : !solid(d) && d.dist < 200 ? 'Close kill' : '', pts = T.score * Math.min(this.combo, 5) + (how ? 100 : 0); this.score += pts; this.onEvent('kill', { name: T.name, pts, combo: this.combo, how, part: !!d.part }); if (!d.part || d.big) this.call(how && !T.ace && Math.random() < .5 ? (how === 'Long shot' ? 'longshot' : 'closekill') : this.fate(d), d); buzz(45); this.freeze = d.part && !d.big ? 0 : .05;
    }
    this.kills++; if (d.type === 'hunter') { this.trophy++; this.onEvent('note', 'Bounty hunter destroyed. Prototype part found'); } if (d.must) this.need++; if (d.part) { this.broken(d, ally); return; } if (this.G?.yields && d.must) { this.fx.boom(d.pos, .7); this.fx.jump(d.pos, d.fwd, 16); play('boom'); return this.retire(d); } const k = T.mass || 1; this.fx.boom(d.pos, k * 1.05); play(k > 1.6 ? 'boom2' : 'boom', near); this.shake = Math.max(this.shake, near * .32 * k * (d.dist < 700 ? 1 : .4));
    if (this.M.chain && !ally || T.look === 'pod' || d.type === 'mine') { const R = T.look === 'pod' ? 170 : 150, at = d.pos.clone(), x = T.look === 'pod' ? 90 : 45 * (this.M.chain || 1); for (const o of [...this.foes]) if (!o.gone && o.pos.distanceTo(at) < R + o.T.r) this.damage(o, x, true); if (T.look === 'pod' && d.dist < 120) this.hurt(22, false, d.pos); }
    // Three ways to go: blown to pieces, a wing off and spinning away on fire, or a long burning fall
    if (T.site || T.path || T.big) this.retire(d); else { const w = Math.random(); this.shatter(d, w < .4 ? 5 : w < .78 ? 1 : 2); if (w < .4) { this.fx.spark(d.pos, 18, SMOKEY, 190, .9, .5); this.retire(d); } else { this.fx.drop(d.rib); d.rib = null; d.t = 0; d.spin = (Math.random() < .5 ? -1 : 1) * (w < .78 ? rnd(7, 12) : rnd(1.5, 3.5)); d.end = w < .78 ? rnd(1, 1.7) : rnd(2, 3); d.fall = V(sym(18), rnd(-26, 8), sym(18)); this.wrecks.push(d); } }
  },
  // A shot fired somewhere around you, from the side it is on.
  heard(type, at, vol, reach = 800, rate = 1) { const p = this.p, x = at.x - p.pos.x, y = at.y - p.pos.y, z = at.z - p.pos.z, L = Math.hypot(x, y, z) || 1; if (L < reach) shot(type, vol * (1 - L / reach) ** .8, (x * p.rt.x + y * p.rt.y + z * p.rt.z) / L * .8, L, rate); },
  // What kind of loss this is, for the radio.
  fate(d) { const T = d.T; return d.part ? 'part' : T.path ? 'killtorp' : T.ace ? 'killace' : T.look === 'pod' ? 'killpod' : T.look === 'cage' ? 'killcage' : T.look === 'gleaneye' ? 'killeye' : T.look === 'gleanheart' ? 'gleandown' : T.site ? 'killsite' : T.of === 'clan' ? 'killclan' : this.combo > 3 && Math.random() < .5 ? 'streak' : 'kill'; },
  moveWrecks(dt) { for (let i = this.wrecks.length - 1; i >= 0; i--) { const d = this.wrecks[i]; d.t += dt; d.vel.addScaledVector(d.fall, dt); d.pos.addScaledVector(d.vel, dt); d.obj.position.copy(d.pos); d.obj.rotateZ(d.spin * dt); d.obj.rotateX((Math.abs(d.spin) > 5 ? .8 : .25) * dt); d.obj.userData.mat.userData.u.hot.value = .3 + .25 * Math.sin(d.t * 23) ** 2; if (Math.random() < dt * 46) this.fx.p(d.pos.x + sym(3), d.pos.y + sym(3), d.pos.z + sym(3), d.vel.x * .25 + sym(6), d.vel.y * .25 + sym(6), d.vel.z * .25 + sym(6), 1.1, 4.5, 16, 1, .42, .12, .85, 1); if (Math.random() < dt * 9) this.fx.spark(d.pos, 3, SMOKEY, 90, .5); if (d.t > d.end || this.gapAt(d.pos, null) < 4) { this.fx.boom(d.pos, .9); this.shatter(d, 2); play('boom', clamp(.6 - d.pos.distanceTo(this.p.pos) / 1800, .12, .5)); this.bin(d); this.wrecks.splice(i, 1); } } },

  // ---------------------------------------------------------------- pilots
  ai(dt) {
    const me = this.p, quiet = this.dead || this.result, D = this.D; this.hunters = this.foes.filter((x) => x.st === 'hunt' && !x.extra && !x.prey).length;
    for (const d of [...this.foes, ...this.pals]) {
      if (d.part || d.gone) continue; const T = d.T, u = d.obj.userData; d.stT -= dt; d.wt -= dt; d.gun -= dt; d.msl -= dt; d.brk -= dt; d.jam = Math.max(0, d.jam - dt); if (d.turned > 0) d.turned -= dt; d.hurt = Math.max(0, d.hurt - dt * 6); if (u.mat?.userData.u) { const h = u.mat.userData.u; h.hotC.value.setRGB(...(d.sh > 0 && d.hurt > 0 ? [.3, .7, 2] : d.jam > 0 ? [.2, .6, 1.8] : [1.6, .6, .2])); h.hot.value = d.hurt * .7 + (d.jam > 0 ? .3 + sym(.3) : 0); }
      if (d.shm && this.t - (d.shT || -9) > 7 && d.sh < d.shm) d.sh = Math.min(d.shm, d.sh + d.shm * .12 * dt); if (d.hp < d.max * .5) this.bleed(d, dt);
      if (T.still) { this.site(d, dt, quiet); continue; } if (T.path) { this.torpedo(d, dt); continue; } if (T.rail) { this.runRail(d, dt, quiet); continue; } if (d.jam > 0) { d.pos.addScaledVector(d.vel, dt * .55); d.obj.position.copy(d.pos); d.obj.rotateZ(dt * 1.6); this.fx.feed(d.rib, d.pos, dt, .1); continue; }
      const tg = this.pickFight(d), P = tg || me; b.subVectors(P.pos, d.pos); const L = b.length(), front = d.fwd.dot(b) / (L || 1); d.tail = !d.pal && P === me && front > .8 && me.fwd.dot(b) > 0; this.pilot(d, P, L, front, quiet, dt); if (quiet && !tg || !T.gun) continue;
      if (L < 170 && P === me && this.t > (d.howl || 0)) { d.howl = this.t + 3; if (this.t > (this.howlT || 0)) { this.howlT = this.t + .5; play('howl', .75); } } const seen = P === me ? me.hid <= 0 : true; if (d.gun <= 0 && L < T.guns && front > .955 && seen && this.sees(d.pos, P.pos, 20)) {
        const [v, rounds, dmg] = T.gun; u.kick && (u.kick[d.b % 2] = 1); d.burst = d.burst > 0 ? d.burst - 1 : rounds; d.gun = d.burst ? .13 : (T.ace ? 1.2 : 2) / D.fire; c.copy(P.pos).addScaledVector(P.vel, L / v * Math.min(1.02, .84 + (D.aim - 1) * .15)).sub(d.pos).normalize(); const s = .032 / D.aim; c.x += sym(s); c.y += sym(s); c.z += sym(s); c.normalize(); const G = u.guns[d.b++ % (u.guns.length || 1)]; if (G) w.fromArray(G).multiplyScalar(d.obj.scale.x).applyQuaternion(d.obj.quaternion).add(d.pos); else w.copy(d.pos); const real = P === me || P === this.friend;
        this.bullets.push({ p: w.clone(), v: c.clone().multiplyScalar(v), sp: v, life: real ? Math.min(2.2, 1100 / v) : L / v, w: .85, len: 22, col: d.pal ? COL.ours : T.trail ? GOLD : COL[T.of], lamp: 62, foe: real && !d.pal, dmg, src: d.pos, fin: real ? 0 : .7 }); this.heard(d.type, w, P === me ? .9 : .56, 950, T.trail ? .9 : 1); if (!real && tg.T) this.scrap(d, tg, dmg);
      }
      if (T.msl && P === me && !d.pal && me.hid <= 0 && d.msl <= 0 && front > .84 && L > T.at[0] && L < T.at[1] && this.airb < D.foes && this.t > this.foeGap && this.sees(d.pos, P.pos, 20)) { const hide = this.J.stealth ** -1 * this.M.hide; d.msl = (T.msl + rnd(4)) * hide / D.fire; this.airb++; this.foeGap = this.t + 2.3 * hide; this.launch('foe', me, d.pos, d.vel, L > 900 ? FAR : FOEM); this.incoming = true; this.onEvent('warn'); this.call('missile', d); }
    }
  },
  // Who a pilot is after: you, the freighter, or, for those fighting their own battle around you, someone on the other side.
  pickFight(d) {
    if (d.turned > 0 || d.pal || d.extra) { let t = d.tg; if (!t || t.gone || t === d || !(d.pal ? this.foes : d.turned > 0 ? this.foes : this.pals).includes(t)) { const L = (d.pal || d.turned > 0 ? this.foes : this.pals).filter((x) => x !== d && !x.part && !x.T.still && !(x.turned > 0) && (!d.pal || x.extra || Math.random() < .2)); L.sort((x, y) => x.pos.distanceToSquared(d.pos) - y.pos.distanceToSquared(d.pos)); t = d.tg = L[(Math.random() * Math.min(3, L.length)) | 0] || null; } return t || (d.pal ? { pos: a.copy(this.p.pos).addScaledVector(this.p.fwd, 600).clone(), vel: this.p.vel, T: null } : null); } return d.prey && this.friend?.hp > 0 ? this.friend : null;
  },
  // Fights between others are decided by dice, so they cost nothing and never steal your targets.
  scrap(d, t, dmg) { if (Math.random() > .3) return; t.hurt = 1; const k = d.turned > 0 ? 34 : d.pal ? 5 : 4; if (this.foes.includes(t)) { if (t.must && t.hp < t.max * .3 && !(d.turned > 0)) return; this.damage(t, k, true); } else if ((t.hp -= k) > 0) this.tear(t); else { this.shatter(t, 3); t.gone = true; this.pals.splice(this.pals.indexOf(t), 1); this.fx.boom(t.pos, 1); play('boom', clamp(1 - t.pos.distanceTo(this.p.pos) / 1500, .05, .5)); this.retire(t); } },
  pilot(d, P, L, front, quiet, dt) {
    const p = P, T = d.T, me = this.p; let sp = T.v * d.slow; const lost = P === me && me.hid > 0;
    if (T.flee || d.run > this.t) return this.runAway(d, dt, d.run > this.t ? .84 : 1); if (d.prey || d.extra || d.pal || d.turned > 0) { if (!(d.wide > this.t)) { d.st = 'hunt'; d.stT = 3; if (L < 120) { d.wide = this.t + rnd(2, 3.5); d.st = 'roam'; d.wt = 0; } } }
    else if (d.stT <= 0) { d.st = d.st === 'hunt' || quiet || lost || this.hunters >= 2 + (this.si > 0 || this.level > 2) + this.D.hunt && !T.ace ? 'roam' : 'hunt'; d.stT = d.st === 'hunt' ? (T.msl ? 9 : 6) : (T.ace ? 2 : 3.4) + rnd(3.5); d.wt = 0; }
    if (d.st === 'hunt' && !lost) { d.wp.copy(p.pos).addScaledVector(p.vel, clamp(L / 480, 0, .9)); if (T.msl && L < 900 && front < .3 && P.fwd) d.wp.addScaledVector(P.fwd, -170); if (L < 125) { d.st = 'roam'; d.stT = rnd(3, 5); d.wt = 0; } }
    else if (d.wt <= 0 || d.wp.distanceToSquared(d.pos) < 9000) {   // fly about where you can see them and get at them
      d.wt = 5; const R = T.roam || 500, home = d.pal || d.extra ? d.pos : null; for (let k = 0; k < 12; k++) { if (home) d.wp.set(sym(), sym(.5), sym()).normalize().multiplyScalar(rnd(350, 700)).add(home); else d.wp.copy(me.pos).addScaledVector(me.fwd, R * rnd(.5, 1.5)).add(a.set(sym(), sym(.55), sym()).multiplyScalar(R * .8)); d.wp.y = clamp(d.wp.y, -560, this.lid + 40); const r = Math.hypot(d.wp.x, d.wp.z); if (r > (this.arena - 250)) { d.wp.x *= (this.arena - 250) / r; d.wp.z *= (this.arena - 250) / r; } if (this.gapAt(d.wp, null) > 60) break; }
    }
    if (d.st === 'roam' && L < 330 && front < 0) sp *= 1.14; d.chased = !d.pal && this.missiles.some((m) => m.on && m.tg === d && m.p.distanceToSquared(d.pos) < 90000); if (L > (T.from || 900) + 250 && P === me) sp *= 1.7;
    c.subVectors(d.wp, d.pos).normalize(); const wv = d.chased ? .8 : T.ace ? .4 : .22; c.addScaledVector(d.up, Math.sin(this.t * 1.5 + d.ph) * wv * .6).addScaledVector(b.crossVectors(d.fwd, d.up), Math.sin(this.t * 1.9 + d.ph * 2) * wv).normalize(); this.steer(d, c, sp, T.turn * (d.brk > 0 ? 2.1 : d.chased && this.D.evade ? 1.25 : 1), dt); this.pose2(d, dt);
  },
  // Turns towards a direction, leans into the turn, and keeps clear of hulls and rocks.
  steer(d, want, sp, turn, dt) {
    if (d.pos.y > this.lid + 60 && want.y > -.3) { want.y = -.3; want.normalize(); }
    if ((d.avT -= dt) <= 0) { d.avT = rnd(.09, .15); d.av.set(0, 0, 0); for (const s of [.3, .8, 1.5]) { a.copy(d.pos).addScaledVector(d.fwd, sp * s); const need = 26 + s * 26, g = this.gapAt(a, n); if (g < need) d.av.addScaledVector(n, (1 - Math.max(-.5, g / need)) * (2.4 - s * .9)); } }
    const dodge = d.av.lengthSq() > .001; w.copy(want); if (dodge) w.addScaledVector(d.av, 1.6).normalize(); let dot = clamp(d.fwd.dot(w), -1, 1); if (dot < -.97) { w.addScaledVector(d.up, .4).normalize(); dot = clamp(d.fwd.dot(w), -1, 1); } const ang = Math.acos(dot), max = turn * (dodge ? 1.8 : 1) * dt; a.copy(w).addScaledVector(d.fwd, -dot); if (ang > 1e-4) d.fwd.lerp(w, Math.min(1, max / ang)).normalize();
    n.copy(Y).multiplyScalar(.55).addScaledVector(a, 1.5); n.addScaledVector(d.fwd, -n.dot(d.fwd)); if (n.lengthSq() > .01) d.up.lerp(n.normalize(), 1 - Math.exp(-4 * dt)).normalize(); d.sp = damp(d.sp || sp, sp, 1.6, dt); d.vel.copy(d.fwd).multiplyScalar(d.sp); d.pos.addScaledVector(d.vel, dt); const g = this.gapAt(d.pos, n); if (g < 7) d.pos.addScaledVector(n, 7 - g);
  },
  pose2(d, dt) { face(d.obj.quaternion, d.fwd, d.up); if (d.jolt || d.torn) { d.jolt = damp(d.jolt || 0, 0, 2.4, dt); d.obj.quaternion.multiply(q1.setFromAxisAngle(Z, d.jolt * 1.6 + Math.sin(this.t * 9 + d.ph) * .05 * (d.torn || 0))); } d.obj.position.copy(d.pos); animate(d.obj, .7 + (d.sp > d.T.v * 1.3 ? .5 : 0), 0, dt, this.t + d.ph); this.fx.feed(d.rib, a.copy(d.pos).addScaledVector(d.fwd, -5), dt, .8); },
  // ---- things that stay put: sentry guns track and fire, mines drift after you
  site(d, dt, quiet) {
    const p = this.p, u = d.obj.userData; if (u.spin) d.obj.rotateZ(u.spin * dt); b.subVectors(p.pos, d.pos); const L = b.length();
    if (d.type === 'mine') { if (u.blink) u.blink.visible = Math.sin(this.t * (L < 300 ? 26 : 7) + d.ph) > -.2; if (quiet) return; if (L < 230) d.vel.addScaledVector(b, dt * 1.5 * (1 - L / 240)); d.vel.multiplyScalar(1 - Math.min(1, dt)); d.pos.addScaledVector(d.vel, dt); d.obj.position.copy(d.pos); if (L < 26) { d.gone = true; this.foes.splice(this.foes.indexOf(d), 1); this.retire(d); this.fx.boom(d.pos, 1.4); play('boom'); this.hurt(24, false, d.pos); } return; }
    if (!d.T.gun || quiet || d.jam > 0) return; if (L < d.T.guns * 1.3) { q1.copy(d.obj.quaternion).invert(); n.copy(b).normalize().applyQuaternion(q1); const t = u.top; if (t) t.quaternion.slerp(face(w4, n, Y), 1 - Math.exp(-4 * dt)); } if (d.gun <= 0 && L < d.T.guns && p.hid <= 0 && this.sees(d.pos, p.pos, 20)) this.volley(d, d.T.gun, L, COL.dom, 2.4, 1);
  },
  volley(d, [v, rounds, dmg], L, col, wait, size, from = d.pos) { const p = this.p, D = this.D; d.burst = d.burst > 0 ? d.burst - 1 : rounds; d.gun = d.burst ? .16 : wait * rnd(.8, 1.3) / D.fire; c.copy(p.pos).addScaledVector(p.vel, L / v * Math.min(1.02, .8 + (D.aim - 1) * .2)).sub(from).normalize(); const s = (d.part ? .085 : .04) / D.aim; c.x += sym(s); c.y += sym(s); c.z += sym(s); c.normalize(); this.bullets.push({ p: from.clone().addScaledVector(c, 14 * size), v: c.clone().multiplyScalar(v), sp: v, life: Math.min(3.2, 1500 / v), w: size, len: 20 + size * 8, col, lamp: 60 + size * 18, foe: true, dmg, src: from }); this.fx.light(from, 40 * size, col, 1.6, .08); this.heard(size > 2 ? 'heavy' : d.type === 'sentry' ? 'sentry' : col === COL.clan ? 'clangun' : 'turret', from, size > 2 ? 1 : .8, 1500); },
  // ---- shuttles run along a thread of light, there and round again. They hurry when you are close behind, and shoot back.
  runRail(d, dt, quiet) {
    const R = d.rail, p = this.p, u = d.obj.userData; if (!d.on) { d.on = true; R.n++; } d.sp = damp(d.sp, d.T.v * (d.dist < 520 ? 1.16 : d.dist > 1500 ? .82 : 1) * (d.jam > 0 ? .3 : 1), 1.2, dt); d.s = (d.s || 0) + d.sp * dt; R.at(d.s, d.pos, d.fwd); d.vel.copy(d.fwd).multiplyScalar(d.sp); face(d.obj.quaternion, d.fwd, Y); d.obj.rotateZ(Math.sin(this.t * 1.3 + d.ph) * .16); d.obj.position.copy(d.pos); if (u.reel) u.reel.rotation.z += dt * 9; this.fx.feed(d.rib, a.copy(d.pos).addScaledVector(d.fwd, -34), dt, .8);
    if (Math.random() < dt * 26) this.fx.p(d.pos.x - d.fwd.x * 34 + sym(4), d.pos.y + sym(4), d.pos.z - d.fwd.z * 34 + sym(4), sym(14), sym(14), sym(14), .6, 3.4, 1, 1.5, .5, .7, .7, 2); b.subVectors(p.pos, d.pos); const L = b.length(); if (!quiet && d.gun <= 0 && L < d.T.guns && p.hid <= 0 && d.jam <= 0 && this.sees(d.pos, p.pos, 20)) this.volley(d, d.T.gun, L, COL.dom, 3, 1.1);
  },
  // ---- torpedoes for the Hearth
  torpedo(d, dt) { const G = this.G; if (!G?.home) return; c.subVectors(G.home, d.pos); const L = c.length(); c.divideScalar(L); const sp = d.T.v + this.level * 3; d.fwd.lerp(c, Math.min(1, dt * .8)).normalize(); d.vel.copy(d.fwd).multiplyScalar(sp); d.vel.y += Math.sin(this.t * 1.1 + d.ph) * 14; d.pos.addScaledVector(d.vel, dt); const g = this.gapAt(d.pos, n); if (g < 30 && L > 420) d.pos.addScaledVector(n, dt * 90); d.obj.position.copy(d.pos); face(d.obj.quaternion, d.fwd, Y); this.fx.feed(d.rib, d.pos, dt); this.fx.light(d.pos, 80, COL.dom, 1.4, .05); d.home = L; },
  // ---- the courier runs for its life, and jumps when the clock runs out
  runAway(d, dt, k = 1) { const p = this.p; if (d.wt <= 0 || d.wp.distanceToSquared(d.pos) < 30000) { d.wt = 3.2; for (let k = 0; k < 14; k++) { a.subVectors(d.pos, p.pos).setY(0).normalize(); d.wp.copy(d.pos).addScaledVector(a, 700).add(b.set(sym(700), sym(260), sym(700))); const r = Math.hypot(d.wp.x, d.wp.z); if (r > (this.arena - 250) * .86) { b.set(-d.wp.z, 0, d.wp.x).normalize(); if (b.dot(d.fwd) < 0) b.negate(); d.wp.multiplyScalar((this.arena - 250) * .72 / r).addScaledVector(b, 700); } d.wp.y = clamp(d.wp.y, -420, 520); if (this.gapAt(d.wp, null) > 80) break; } } c.subVectors(d.wp, d.pos).normalize(); if (k < 1) c.addScaledVector(d.up, Math.sin(this.t * 2.3 + d.ph) * .34).addScaledVector(b.crossVectors(d.fwd, d.up), Math.sin(this.t * 3.1 + d.ph) * .3).normalize(); this.steer(d, c, d.T.v * k * (d.dist < 700 ? 1.14 : d.dist > 1600 ? .86 : 1), d.T.turn, dt); this.pose2(d, dt); },
  // Badly hurt: most pilots break off and run, trailing fire, for as long as their nerve lasts. Aces never do.
  scare(d, ally) { const T = d.T; if (d.ran || d.part || !T.turn || T.ace || T.big || T.flee || d.extra || d.pal || d.turned > 0 || d.hp > d.max * .34) return; d.ran = true; if (Math.random() < .25) return; d.run = this.t + rnd(4.5, 7); d.wt = 0; d.st = 'roam'; d.stT = 7; d.brk = .7; if (!ally) this.call('smoking', d); },

  // ---------------------------------------------------------------- the battle around you: friendly squadrons against their fighters, and big ships trading fire
  crowd() { this.crowdT = 0; this.crowdN = this.quality ? 4 : 3; if (this.mission.twist?.id === 'alone') this.crowdN = 2; for (let i = 0; i < this.crowdN; i++) this.stray(i % 2 === 0, true); },
  stray(pal, open) {
    const p = this.p, clan = this.mission.stages[Math.max(0, this.si)]?.foes?.some((t) => TYPES[t].of === 'clan'), type = pal ? any(['ourA', 'ourB']) : clan ? 'locust' : this.mission.great ? 'halo' : 'shrike'; const at = V(); if (open) at.copy(p.pos).addScaledVector(p.fwd, rnd(500, 1300)).addScaledVector(p.rt, (Math.random() < .5 ? -1 : 1) * rnd(260, 700)).add(a.set(0, sym(300), 0)); else this.entry(1500, at); if (this.gapAt(at, null) < 50) return; const d = this.add(type, (x) => { x.pos.copy(at); x.fwd.set(sym(), sym(.3), sym()).normalize(); }, { pal, extra: !pal, must: false }); if (!pal) d.hp = d.max *= .8; else d.hp = d.max = 80; return d;
  },
  backdrop(dt) {
    if (this.mode === 'play' && !this.result && (this.crowdT -= dt) <= 0) { this.crowdT = 4; const P = this.pals.length, E = this.foes.filter((d) => d.extra).length; if (P < this.crowdN / 2) this.stray(true); else if (E < this.crowdN / 2) this.stray(false); }
    // Big ships far apart shell each other. The bolts are real light, the damage is not.
    const L = this.duels ||= []; for (const D of L) { if (D.a.dead || D.b.dead || D.a.dying || D.b.dying || D.a.arr || D.b.arr) continue; if ((D.t -= dt) > 0) continue; D.n = D.n > 0 ? D.n - 1 : 3 + ((Math.random() * 4) | 0); D.t = D.n ? .13 : rnd(.8, 2.6); const [A, B] = D.n % 9 && D.way ? [D.a, D.b] : [D.b, D.a]; if (!D.n) D.way = Math.random() < .5; const g = any(A.guns.filter((x) => !x.dead)) || A.parts[0]; if (!g) continue; a.copy(g.wp).addScaledVector(b.copy(g.ln).applyQuaternion(A.quat), 12); w.set(sym(B.r * .5), sym(B.r * .12), sym(B.r * .5)).applyQuaternion(B.quat).add(B.pos); c.subVectors(w, a); const l = c.length(), v = 950; c.divideScalar(l); if (this.bullets.length > 220) continue; const col = A.side === 'ally' ? OURS : A.side === 'raider' ? HEAVYC : HEAVY; this.bullets.push({ p: a.clone(), v: c.clone().multiplyScalar(v), sp: v, life: (l - B.r * .2) / v, w: 3.2, len: 60, col, lamp: 190, fin: 3.4, on: B }); this.fx.light(a, 160, col, 2.4, .12); const D2 = a.distanceTo(this.p.pos); if (D2 < 3400) this.heard('heavy', a, D.n === 3 ? .7 : .42, 3600); }
  },

  // ---------------------------------------------------------------- turrets on big ships
  turrets(dt) {
    const p = this.p, quiet = this.dead || this.result || p.hid > 0, D = this.D; for (const S of this.caps) {
      if (S.dead || S.dying || S.arr || S.old || S.friend || S.far) continue; const L0 = S.pos.distanceTo(p.pos) - S.r; if (L0 > 1700) continue; S.aimT = (S.aimT || 0) - dt; const turn = S.aimT <= 0; if (turn) S.aimT = .08; q1.copy(S.quat).invert(); S.open_ ||= { t: 0 }; S.open_.t -= dt; let best = null, bs = 1e9;
      for (const g of S.guns) { if (g.dead) continue; const f = g.foe; if (f) { f.jam = Math.max(0, (f.jam || 0) - dt); f.gun -= dt; f.hurt = Math.max(0, f.hurt - dt * 5); if (f.jam > 0) { if (Math.random() < dt * 14) this.fx.spark(g.wp, 1, COL.clan, 30, .3); continue; } } b.subVectors(p.pos, g.wp); const L = b.length(); if (turn) { c.copy(b).divideScalar(L).applyQuaternion(q1); g.aim.lerp(c, L < 1700 ? .16 : .04).normalize(); } if (!f || quiet) continue; if (f.burst > 0 && f.gun <= 0 && L < 1700) { this.fireGun(S, g, f, L); continue; } const R = REACH[g.type]; if (L > R || f.gun > 0 || S.open_.t > 0) continue; n.copy(g.ln).applyQuaternion(S.quat); if (n.dot(b) / L < .03) continue; const s = L / R + rnd(.7); if (s < bs) { bs = s; best = g; } }
      if (turn) S.turnGuns(); if (best && this.sees(best.wp, p.pos, 20)) { S.open_.t = (S.kind === 'carrier' ? 1.7 : S.kind === 'titan' ? 2.3 : S.bare ? 2.6 : S.kind === 'crown' ? 2.3 : S.r > 400 ? 1.3 : S.r > 150 ? 1.6 : 2.5) / D.fire * rnd(.7, 1.4) * (S.t < 6 ? 2 : 1); this.fireGun(S, best, best.foe, best.wp.distanceTo(p.pos)); } else if (best) S.open_.t = .12;
    }
  },
  fireGun(S, g, f, L) {
    const col = S.side === 'raider' ? COL.clan : COL.dom, big = S.side === 'raider' ? HEAVYC : HEAVY; a.copy(g.wp).addScaledVector(n.copy(g.ln).applyQuaternion(S.quat), 5); if (g.type === 'light') this.volley(f, [560, 3, 3.4], L, col, 2.6, 1.1, w2.copy(a).clone()); else if (g.type === 'heavy') this.volley(f, [470, 1, 10], L, big, 4.4, 2.6, w2.copy(a).clone());
    else if (g.type === 'battery') this.volley(f, [400, 3, 6], L, big, 8, 4.2, w2.copy(a).clone());
    else if (g.type === 'flak') { f.gun = 1.5 / this.D.fire * rnd(.8, 1.3); const p = this.p, r = 58 / this.D.aim; c.copy(p.pos).addScaledVector(p.vel, .28).add(w.set(sym(r), sym(r), sym(r))); const l = c.distanceTo(a); this.bullets.push({ p: a.clone(), v: w.subVectors(c, a).normalize().multiplyScalar(1500).clone(), sp: 1500, life: l / 1500, w: .7, len: 40, col: FLAK, lamp: 40, fin: 1.6, burst: 1 }); this.later(l / 1500, () => { this.fx.boom(c2(c), .4); play('flak', .5); if (c2(c).distanceTo(this.p.pos) < 40) this.hurt(4, false, c2(c)); }, c.clone()); }
    else if (g.type === 'launcher') { if (this.airb >= this.D.foes || this.t < this.foeGap || L < 260) { f.gun = 1; return; } const hide = this.M.hide / this.J.stealth; f.gun = 15 * hide / this.D.fire; this.airb++; this.foeGap = this.t + 2.4 * hide; this.launch('foe', this.p, a, w.copy(n).multiplyScalar(150), L > 900 ? FAR : FOEM); this.incoming = true; this.onEvent('warn'); this.call('missile', f); }
  },
  later(t, f, at) { (this.soon ||= []).push({ t, f, at }); held = at; },

  // ---------------------------------------------------------------- your squadron
  slot(f, o) { const p = this.p, [x, y, z] = SLOTS[f.i], k = this.order === 'form' ? .72 : 1; return o.copy(p.pos).addScaledVector(p.rt, x * k).addScaledVector(p.up, y).addScaledVector(p.fwd, -z); },
  wing(dt) {
    const p = this.p, O = this.order, W = this.M.wing; this.allies.forEach((f, i) => {
      let t = null, bs = 1e9; f.msl -= dt; f.gun -= dt; if (!this.result && O !== 'form') { if (O === 'attack') t = this.target; else for (const d of this.foes) { if (d.type === 'reactor' || d.type === 'mine' || d.turned > 0) continue; const mates = this.allies.reduce((s, o) => s + (o !== f && o.tg === d), 0), at = O === 'cover' ? p.pos : f.pos, s = d.pos.distanceTo(at) + (d === f.tg ? -220 : 0) + mates * 420 + (O === 'cover' && d.st === 'hunt' ? -500 : 0) + (O === 'split' ? (d === this.target ? 350 : 0) + (f.name === 'Kettle' ? (solid(d) ? -300 : 200) : solid(d) ? 400 : 0) : 0); if (s < bs && s < (O === 'cover' ? 1000 : 2000)) { bs = s; t = d; } } }
      f.tg = t; let sp = 178, near = 0; if (t) { const g = solid(t); w3.copy(t.pos).addScaledVector(t.vel, .5); if (t.part) w3.addScaledVector(t.out(a), 60); near = t.pos.distanceTo(f.pos); if (near < (g ? 240 : 120)) { if (!(f.away > 0)) f.side = V(sym(), sym(.7), sym()).normalize().multiplyScalar(420); f.away = 2.3; } if ((f.away = (f.away || 0) - dt) > 0) w3.copy(f.pos).addScaledVector(f.fwd, 260).add(f.side || a.set(0, 200, 0)); sp = near > 700 ? 285 : 188; }
      else { this.slot(f, w3); const L = w3.distanceTo(f.pos); sp = clamp(p.speed + L * .6 - 10, 60, 460); w3.addScaledVector(p.vel, clamp(L / 200, .5, 1.2)); }
      this.steer(f, c.subVectors(w3, f.pos).normalize(), sp, 1.75, dt); if (!t && f.pos.distanceTo(p.pos) < 160) f.up.lerp(p.up, 1 - Math.exp(-3 * dt)); face(f.obj.quaternion, f.fwd, f.up); f.obj.position.copy(f.pos); animate(f.obj, clamp(sp / 230, .5, 1.35), sp > 240 ? 1 : 0, dt, this.t + i);
      if (t && !(f.away > 0)) { c.subVectors(t.pos, f.pos).normalize(); const on = f.fwd.dot(c); if (near < 560 && f.gun <= 0 && on > .93) { f.burst = f.burst > 0 ? f.burst - 1 : 8; f.gun = f.burst ? .11 : 2.1; const G = f.obj.userData.guns[f.burst % f.obj.userData.guns.length]; w.fromArray(G).applyQuaternion(f.obj.quaternion).add(f.pos); this.bullets.push({ p: w.clone(), v: c.clone().multiplyScalar(950), sp: 950, life: near / 950, w: .8, len: 26, col: COL.ours, lamp: 60, fin: .7 }); if (O === 'attack' || !t.must || t.hp > t.max * .15) this.damage(t, 1.5 * W, true); }
        if (f.msl <= 0 && near < 1300 && near > 180 && on > .8 && this.sees(f.pos, t.pos, t.T.r + 26)) { f.msl = (O === 'attack' ? 7 : 10) * rnd(.85, 1.25); this.launch('ally', t, f.pos, f.vel, { ...STD, dmg: 50 * W }); } }
    });
    for (let i = (this.soon || []).length - 1; i >= 0; i--) { const s = this.soon[i]; if ((s.t -= dt) <= 0) { this.soon.splice(i, 1); held = s.at; s.f(); } }
  },
};
let held = null; const c2 = () => held;
const REACH = { battery: 1600, light: 1050, heavy: 1700, flak: 560, launcher: 1500 }, w2 = V(), w3 = V(), w4 = Q(), solid = (d) => !!(d.part || d.T.site || d.T.big);
export { solid };
