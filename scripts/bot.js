// Autopilot for the tests: one stick, the missile button, the throttle, the ship's trick and the occasional order, like a player.
window.bot = (skill = 1) => {
  const g = sa.game, I = sa.input, p = g.p, T = sa.THREE; if (g.mode !== 'play' || g.dead) return; bot.n = (bot.n || 0) + 1; if (bot.n % 30 === 0) { bot.ex = (Math.random() - .5) * .5 * (1 - skill); bot.ey = (Math.random() - .5) * .4 * (1 - skill); }
  let t = g.target; const want = (d) => d.must || d.prey; if (bot.n % 20 === 0 && (!t || !want(t))) { const l = g.foes.filter((d) => want(d) && d.dist < 3400).sort((a, b) => g.rank(a) - g.rank(b)); if (l[0]) { g.aim(l[0], true); t = l[0]; } }
  if (t?.T.path || t?.type === 'pod') { const l = g.foes.filter((d) => d.type === t.type).sort((a, b) => a.dist - b.dist)[0]; if (l && l !== t && l.dist < t.dist * .7 && bot.n % 30 === 0) g.aim(t = l, true); }
  const aim = new T.Vector3(), v = new T.Vector3(); let boost = false, brake = false; const big = t && (t.part || t.T.site);
  if (t) {
    const near = t.part ? (t.type === 'reactor' && t.ship.kind === 'station' ? 90 : 190) : t.T.site ? 160 : 110; aim.copy(t.pos).addScaledVector(t.vel, Math.min(1, t.dist / g.C.speed));
    if (t.part && t.dist > 420) { t.out(v); aim.addScaledVector(v, Math.min(420, t.dist * .45)); }
    // The carrier's insides: line up with the front door, then straight through and out at the back.
    const inside = t.part && t.ship.kind === 'carrier' && (t.type === 'hangar' || t.type === 'reactor'); if (inside) { const S = t.ship; v.set(0, 0, -1).applyQuaternion(S.quat); const r = p.pos.clone().sub(S.pos), z = r.dot(v), off = r.addScaledVector(v, -z).length(); if (bot.lane && (z < -330 || off > 170 && z < 340)) bot.lane = false; if (!bot.lane && z > 330 && off < 50 + (z - 330) * .35) bot.lane = true; if (bot.lane) { aim.copy(z > 60 && t.dist > 40 && t.ang < .5 ? t.pos : S.pos); if (z < 90 || !(t.dist > 40 && t.ang < .5)) aim.copy(S.pos).addScaledVector(v, z - 260); } else { aim.copy(S.pos).addScaledVector(v, 620); if (z < 300 && off < 260) aim.copy(p.pos).addScaledVector(r.normalize(), 300).addScaledVector(v, 200); } bot.away = 0; boost = !bot.lane && t.dist > 500; brake = bot.lane && z > 0; }
    if (!inside && (t.dist < near || t.type === 'node' && t.ang > .9 && t.dist < 420) && !(bot.away > 0)) { bot.away = big ? 150 : 90; if (t.part) t.out(v); else v.set(Math.random() - .5, .4, Math.random() - .5); bot.to = p.fwd.clone().addScaledVector(v, 1.1).normalize(); } if (!inside && (bot.away = (bot.away || 0) - 1) > 0) { aim.copy(p.pos).addScaledVector(bot.to, 400); boost = true; }
    if (!inside) boost = boost || t.dist > 800 && t.ang < .7; if (!inside) brake = t.ang > 1 && t.dist < 600 && skill > .5;
  } else if (g.land) aim.copy(p.pos).addScaledVector(p.fwd, 300); else aim.set(0, 60, -300);
  // A wheel: come in from the front, wait for the ring to turn green, fire, fly round again.
  if (g.G?.goal === 'shot' && g.G.pin) { const G = g.G, P = G.pin; v.copy(P.pos).addScaledVector(P.n, P.wheel.s < 1 ? 430 : 950); v.y = Math.max(20, v.y - 60); if (bot.sh !== 'in' && p.pos.distanceTo(v) < 240 || bot.sh === undefined && G.ready) bot.sh = 'in'; if (bot.sh === 'in' && G.d < 380 * P.wheel.s + 150) bot.sh = 'out'; if (bot.sh === 'in') { aim.copy(P.pos); boost = false; brake = G.d < 700; if (G.go && Math.random() < .05 + .3 * skill) I.missile = true; } else { aim.copy(v); boost = true; brake = false; } }
  if (g.way) { aim.copy(g.way); const G = g.rings[g.ringI], D = p.pos.distanceTo(g.way); if (G && D > 60) aim.addScaledVector(G.dir, -Math.min(500, D * .5)); if (D < 120 && G) aim.copy(g.way).addScaledVector(G.dir, 160); boost = g.G.time > 0 || g.G.lead !== undefined; brake = false; }
  if (g.inc && skill > .25 && g.near < 700) { aim.copy(p.pos).addScaledVector(p.rt, 400).addScaledVector(p.up, 80); brake = false; }
  if (g.fall && !g.result || g.caps.some((s) => s.dying && !s.dead && s.pos.distanceTo(p.pos) < s.r)) { aim.copy(p.pos).addScaledVector(p.fwd, 400); boost = true; }
  v.copy(aim).sub(p.pos).normalize().applyQuaternion(p.q.clone().invert()); const yaw = Math.atan2(v.x, -v.z), pit = Math.atan2(v.y, Math.hypot(v.x, v.z)), c = (x) => Math.max(-1, Math.min(1, x));
  I.x = c(yaw * 2.4 + (bot.ex || 0)); I.y = c(pit * 2.6 + (bot.ey || 0)); I.fire = false; I.boost = boost; I.brake = brake; I.thr = I.brk = 1;
  if (g.inc && g.flareWait <= 0 && g.near < 500 && Math.random() < .03 + .07 * skill) I.flare = true; if (g.locked && Math.random() < .02 + .06 * skill) I.missile = true;
  if (g.skillT <= 0 && t && Math.random() < .01 + .03 * skill) { const k = g.J.skill; if (k === 'repair' ? g.hull < g.hullMax * .6 : k === 'ghost' ? g.sh <= 0 : k === 'burst' ? g.inc : t.dist < 800 && t.ang < .3) I.skill = true; }
  const W = g.W, K = W.kind, eager = Math.random() < .02 + .05 * skill; if (!g.ready || !eager) return;
  if (K === 'rail') { if (g.aimed) I.special = true; } else if (K === 'drone') { if (t && t.dist < 700) I.special = true; } else if (K === 'rocket' || K === 'laser' || K === 'hole') { if (t && t.ang < .1 && t.dist < (K === 'laser' ? 1000 : 750)) I.special = true; }
  else if (g.marks.length && (g.marks.length >= g.seek.length || g.marks.length >= 2 && Math.random() < .2)) I.special = true;
};
