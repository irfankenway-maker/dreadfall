// What is drawn over the battle: the sight, target markers and the map.
import * as THREE from 'three';
import { blueprint } from './capital.js';
const v = new THREE.Vector3(), f = new THREE.Vector3(), iq = new THREE.Quaternion(), TAU = Math.PI * 2;
const LIGHT = '#f4efe4', FOE = '#ff4b4b', MARK = '#ffd95a', PALE = '#ffe3d2', TASK = '#ff9a3c', DARK = '#0b1020', OURS = '#7fc4ff', INK = 'rgba(8,12,26,.6)', FONT = '"Barlow Condensed",sans-serif', F19 = `700 18px ${FONT}`;

// The shape of a big ship seen from above, for the map: how wide it is at each step along its length.
const shapes = {}; function shape(kind) { if (shapes[kind]) return shapes[kind]; const N = 14, b = blueprint(kind), W = new Array(N + 1).fill(0); let z0 = 1e9, z1 = -1e9; for (const g of b.geo) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const z = p.getZ(i); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } } for (const g of b.geo) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.round((p.getZ(i) - z0) / (z1 - z0) * N); W[k] = Math.max(W[k], Math.abs(p.getX(i))); } } const l = []; for (let i = 0; i <= N; i++) l.push([W[i], z0 + (z1 - z0) * i / N]); for (let i = N; i >= 0; i--) l.push([-W[i], z0 + (z1 - z0) * i / N]); return (shapes[kind] = l); }

export class Hud {
  constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); }
  size(w, h, box) { const d = Math.min(devicePixelRatio || 1, 2), k = d / (devicePixelRatio || 1); this.w = w; this.h = h; this.cv.width = box ? Math.round(box[0] * k) : w * d; this.cv.height = box ? Math.round(box[1] * k) : h * d; this.x.setTransform(d, 0, 0, d, 0, 0); this.box = null; }
  clear() { this.x.clearRect(0, 0, this.w, this.h); }
  proj(p, cam) { v.copy(p).project(cam); f.copy(p).applyMatrix4(cam.matrixWorldInverse); return { x: (v.x * .5 + .5) * this.w, y: (-v.y * .5 + .5) * this.h, back: f.z > 0 }; }
  draw(g, cam) {
    const c = this.x, { w, h } = this, t = g.t; this.clear(); if (g.dead) return; this.touch = !document.body.classList.contains('pad'); c.lineCap = 'round'; c.lineJoin = 'round'; c.textAlign = 'center';
    const stroke = (col, lw) => { c.strokeStyle = INK; c.lineWidth = lw + 2; c.stroke(); c.strokeStyle = col; c.lineWidth = lw; c.stroke(); }, p = g.p, T = g.target, hot = g.locked, col = hot ? FOE : MARK;
    // the sight, with the heat of the lasers in an arc beside it
    const s = this.proj(v.copy(p.fwd).multiplyScalar(520).add(p.pos).clone(), cam); this.sight = s;
    if (!g.result && !s.back) {
      c.beginPath(); for (const a of [0, 1, 2, 3]) { const x = Math.cos(a * TAU / 4 + TAU / 8), y = Math.sin(a * TAU / 4 + TAU / 8), k = g.firing ? 2 : 0; c.moveTo(s.x + x * (6 + k), s.y + y * (6 + k)); c.lineTo(s.x + x * (11 + k), s.y + y * (11 + k)); } stroke(LIGHT, 1.6);
      c.beginPath(); c.arc(s.x, s.y, 1.4, 0, TAU); c.fillStyle = g.aimed ? FOE : LIGHT; c.fill(); if (g.aimed) { c.beginPath(); c.arc(s.x, s.y, 15, 0, TAU); stroke(FOE, 2); }
      if (g.hitT > 0) { const r = 7 + 7 * (1 - g.hitT / .16); c.beginPath(); for (const a of [-1, 1]) for (const b of [-1, 1]) { c.moveTo(s.x + a * r, s.y + b * r); c.lineTo(s.x + a * (r + 5), s.y + b * (r + 5)); } stroke('#ffd08a', 2.4); }
      const H = g.heat; if (H > .04) { const a0 = TAU * .36, a1 = TAU * .64; c.lineCap = 'butt'; c.globalAlpha = .35; c.beginPath(); c.arc(s.x, s.y, 24, a0, a1); stroke(LIGHT, 3); c.globalAlpha = g.over ? .5 + .5 * Math.sin(t * 20) : 1; c.beginPath(); c.arc(s.x, s.y, 24, a1 - (a1 - a0) * H, a1); c.strokeStyle = g.over || H > .85 ? FOE : H > .6 ? TASK : MARK; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1; c.lineCap = 'round'; }
    }
    // Every enemy gets a thin pale box, mission targets an orange pointer. The one you are aiming at is the only one in yellow, then red once locked.
    const seen = (q) => !q.back && q.x > 10 && q.x < w - 10 && q.y > 8 && q.y < h - 8, tip = (x, y, k, fill) => { c.beginPath(); c.moveTo(x - k, y - k * 1.1); c.lineTo(x + k, y - k * 1.1); c.lineTo(x, y); c.closePath(); c.fillStyle = fill; c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke(); c.fill(); };
    let arrows = 0; for (const d of g.foes) {
      if (d === T || d.turned > 0 || !d.must && d.dist > (d.gunner ? 1100 : 2400)) continue; const q = this.proj(d.pos, cam);
      if (d.gunner && !d.must) { if (seen(q)) { const r = Math.max(2.4, Math.min(7, 2600 / d.dist)); c.globalAlpha = d.dist > 700 ? .4 : .75; c.beginPath(); c.moveTo(q.x, q.y - r); c.lineTo(q.x + r, q.y); c.lineTo(q.x, q.y + r); c.lineTo(q.x - r, q.y); c.closePath(); stroke(PALE, 1.1); c.globalAlpha = 1; } continue; }
      if (seen(q)) { const r = Math.max(6, Math.min(d.part ? 26 : 36, d.T.r * 340 / d.dist)); c.globalAlpha = d.must ? .95 : d.dist > 1700 ? .4 : .65; c.beginPath(); c.rect(q.x - r, q.y - r, r * 2, r * 2); stroke(d.must ? TASK : PALE, d.must ? 1.5 : 1.1); c.globalAlpha = 1; if (d.must) tip(q.x, q.y - r - 5, 5.5, TASK); }
      else if ((d.must && d.dist < 2600 || d.dist < 520) && arrows++ < 7) this.edge(q, d.must ? TASK : PALE, 5);
    }
    if (T && !(T.turned > 0)) {
      const q = this.proj(T.pos, cam), name = `${T.T.name}  ${(T.dist * 3 / 1000).toFixed(1)} km`, e = (1 - Math.min(1, g.aimT / .32)) ** 3, hp = (T.hp + (T.sh || 0)) / (T.max + (T.shm || 0)), cover = T.sh > 0 ? T.sh / T.shm : 0;
      if (seen(q)) {
        const r = Math.max(14, Math.min(44, T.T.r * 380 / T.dist)) + e * 90 + (hot ? Math.sin(t * 14) * 1.5 : 0), k = Math.max(7, r * .45); c.globalAlpha = 1 - e * .7; c.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = q.x + i * r, y = q.y + j * r; c.moveTo(x, y - j * k); c.lineTo(x, y); c.lineTo(x - i * k, y); } stroke(col, 3);
        const up = q.y > h - r - 60, y = up ? q.y - r - 34 : q.y + r + 7; if (!up) tip(q.x, q.y - r - 8 - Math.abs(Math.sin(t * 4)) * 5, 9, col); this.plate(q.x, y, hot ? `Lock  ${name}` : name, col, hot, hp, cover); c.globalAlpha = 1;
        // where to point the lasers so that the bolts meet the target
        if (T.dist < g.C.reach * g.M.reach && !T.part && !T.T.site && !g.result) { const l = this.proj(f.copy(T.pos).addScaledVector(T.vel, T.dist / g.C.speed).clone(), cam); if (!l.back && Math.hypot(l.x - q.x, l.y - q.y) > 5) { c.beginPath(); c.arc(l.x, l.y, 5, 0, TAU); stroke(g.C.tint, 1.8); } }
      } else { const [x, y] = this.edge(q, col, 15 + Math.sin(t * 7) * 2); this.plate(x, y + 24, name, col, hot, hp, cover); }
      if (g.lock > 0 && !hot && g.msl > 0 && !s.back && !q.back) { const k = g.lock * g.lock * (3 - 2 * g.lock), x = s.x + (q.x - s.x) * k, y = s.y + (q.y - s.y) * k, R = 9; c.beginPath(); c.moveTo(x, y - R); c.lineTo(x + R, y); c.lineTo(x, y + R); c.lineTo(x - R, y); c.closePath(); stroke(MARK, 2); }
    }
    if (!g.result) for (const d of g.seek || []) { const q = this.proj(d.pos, cam); if (q.back) continue; const k = d.sl || 0, on = k >= 1; c.beginPath(); c.arc(q.x, q.y, 7, -TAU / 4, -TAU / 4 + TAU * Math.max(.04, k)); stroke(on ? FOE : LIGHT, 2); if (on) { c.beginPath(); c.arc(q.x, q.y, 2.2, 0, TAU); c.fillStyle = FOE; c.fill(); } }
    for (const a of g.allies) { const q = this.proj(a.pos, cam), D = a.pos.distanceTo(p.pos); if (q.back || D > 1300 || D < 60) continue; c.beginPath(); c.moveTo(q.x - 5, q.y - 17); c.lineTo(q.x + 5, q.y - 17); c.lineTo(q.x, q.y - 11); c.closePath(); stroke(OURS, 1.4); }
    c.textAlign = 'center'; if (g.friend?.hp > 0 && !g.friend.gone) { const F = g.friend, q = this.proj(F.pos, cam), hurt = g.t - (F.hit || -9) < 1.4, k = hurt && Math.sin(t * 14) > 0 ? '#fff' : OURS, D = F.pos.distanceTo(p.pos); if (seen(q)) this.plate(q.x, q.y - Math.max(12, Math.min(60, 9000 / D)) - 34, `Marigold  ${(D * 3 / 1000).toFixed(1)} km`, k, false, F.hp / F.max); else { const [x, y] = this.edge(q, k, 11); this.plate(x, y + 18, 'Marigold', k, false, F.hp / F.max); } }
    if (g.inc && !g.result) { const q = this.proj(g.inc.p, cam); if (Math.sin(t * 22) > -.3) this.edge(q, '#ff2f45', 14); } if (!g.result) this.radar(g);
  }
  // a solid slanted plate with the health of the target along its foot, and its shield above that in blue
  plate(x, y, text, col, hot, hp, cover = 0) {
    const c = this.x; c.font = F19; const W = c.measureText(text).width / 2 + 11, m = this.box, low = !this.touch && y + 34 > this.h - 146, by = m && y + 34 > m.y && y < m.y + m.s, side = this.touch && y > this.h * .3 ? 190 : low ? 236 : 0; x = Math.max((by ? m.x + m.s : 0) + W + 8, Math.min(this.w - side - W - 8, x)); c.beginPath(); c.moveTo(x - W + 7, y); c.lineTo(x + W, y); c.lineTo(x + W, y + 15); c.lineTo(x + W - 7, y + 22); c.lineTo(x - W, y + 22); c.lineTo(x - W, y + 7); c.closePath(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.fillStyle = col; c.fill();
    c.textAlign = 'center'; c.fillStyle = hot ? '#fff' : DARK; c.fillText(text, x, y + 17); if (hp < 1 || cover) { c.fillStyle = DARK; c.fillRect(x - W, y + 25, W * 2, 5); c.fillStyle = col; c.fillRect(x - W + 1, y + 26, (W * 2 - 2) * Math.max(0, hp), 3); if (cover) { c.fillStyle = '#5ab4ff'; c.fillRect(x - W + 1, y + 26, (W * 2 - 2) * cover, 3); } }
  }
  edge(q, col, s) {
    const c = this.x, cx = this.w / 2, cy = this.h / 2; let dx = q.x - cx, dy = q.y - cy; if (q.back) { dx = -dx; dy = -dy; if (Math.abs(dx) + Math.abs(dy) < 60) dy = 60; } const a = Math.atan2(dy, dx), x = cx + Math.cos(a) * this.w * (this.touch ? .22 : .27), y = cy + Math.sin(a) * this.h * .35;
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * .7, -s); c.lineTo(-s * .2, 0); c.lineTo(-s * .7, s); c.closePath(); c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.fill(); c.restore(); return [x, y];
  }
  place() { const key = document.body.className + this.w + 'x' + this.h; if (key === this.key && this.box) return this.box; const r = document.getElementById('mapBox').getBoundingClientRect(); if (!r.width) return null; this.key = key; return (this.box = { x: r.left, y: r.top, s: r.width }); }
  // The map lies in the plane of your own wings: ahead is up, and a small stalk says how far something is above or below you.
  radar(g) {
    const m = this.place(); if (!m) return; const c = this.x, S = m.s, u = Math.max(1, S / 118), p = g.p, ox = m.x + S / 2, oy = m.y + S * .62, z = this.zoom = (this.zoom || 1100) + (Math.max(1100, Math.min(2500, (g.target?.dist || 0) * 1.2)) - (this.zoom || 1100)) * .03, K = S * .62 / z, hot = !!g.inc, blink = Math.sin(g.t * 16) > -.2; iq.copy(p.q).invert();
    const cut = 9 * u, path = () => { c.beginPath(); c.moveTo(m.x + cut, m.y); c.lineTo(m.x + S, m.y); c.lineTo(m.x + S, m.y + S - cut); c.lineTo(m.x + S - cut, m.y + S); c.lineTo(m.x, m.y + S); c.lineTo(m.x, m.y + cut); c.closePath(); };
    c.save(); path(); c.fillStyle = this.touch ? 'rgba(8,13,30,.6)' : 'rgba(8,13,30,.74)'; c.fill(); c.strokeStyle = hot && blink ? FOE : 'rgba(160,190,230,.5)'; c.lineWidth = hot ? 2.5 : 1.3; c.stroke(); c.clip();
    c.strokeStyle = 'rgba(150,190,240,.16)'; c.lineWidth = 1; for (const r of [400, 800, 1200, 1800]) { c.beginPath(); c.arc(ox, oy, r * K, 0, TAU); c.stroke(); } const sw = (g.t * .9) % TAU; c.beginPath(); c.moveTo(ox, oy); c.arc(ox, oy, S, sw - .5, sw); c.closePath(); c.fillStyle = 'rgba(140,190,255,.055)'; c.fill();
    const at = (o) => { v.subVectors(o, p.pos).applyQuaternion(iq); return [v.x * K, v.z * K, v.y]; }, turn = (d) => { v.copy(d).applyQuaternion(iq); return Math.atan2(v.x, -v.z); }, pin = 6 * u, put = (o) => { const [a, b, h] = at(o), x = ox + a, y = oy + b, X = Math.max(m.x + pin, Math.min(m.x + S - pin, x)), Y = Math.max(m.y + pin, Math.min(m.y + S - pin, y)); return [X, Y, X !== x || Y !== y ? .72 : 1, h]; };
    const rim = Math.hypot(p.pos.x, p.pos.z); if (rim > 1300) { c.strokeStyle = 'rgba(255,120,90,.4)'; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, [x, y] = at(f.set(Math.cos(a) * 2600, p.pos.y, Math.sin(a) * 2600)); i ? c.lineTo(ox + x, oy + y) : c.moveTo(ox + x, oy + y); } c.stroke(); }
    // big ships, as their own shape
    for (const s of g.caps) { if (s.arr || s.dead) continue; const mine = s.friend; c.beginPath(); if (s.kind === 'station') { const [x, y] = at(s.pos); c.arc(ox + x, oy + y, s.r * .8 * K, 0, TAU); } else shape(s.kind).forEach(([x, zz], i) => { f.set(x, 0, zz).applyQuaternion(s.quat).add(s.pos); const [a, b] = at(f); i ? c.lineTo(ox + a, oy + b) : c.moveTo(ox + a, oy + b); }); c.closePath(); c.fillStyle = mine ? 'rgba(110,180,255,.26)' : s.far ? 'rgba(255,150,130,.2)' : 'rgba(255,120,100,.34)'; c.fill(); c.strokeStyle = mine ? 'rgba(127,196,255,.7)' : 'rgba(255,150,130,.75)'; c.lineWidth = 1; c.stroke(); }
    for (const s of g.blocks) { c.beginPath(); const [x, y] = at(s.pos); c.arc(ox + x, oy + y, s.r * .4 * K, 0, TAU); c.fillStyle = 'rgba(190,200,215,.2)'; c.fill(); }
    c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox - S * .4, m.y); c.lineTo(ox + S * .4, m.y); c.closePath(); c.fillStyle = 'rgba(244,239,228,.05)'; c.fill();
    const arrow = (x, y, a, r, fill, edge) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -r * 1.25); c.lineTo(r * .92, r); c.lineTo(0, r * .5); c.lineTo(-r * .92, r); c.closePath(); if (edge) { c.strokeStyle = edge; c.lineWidth = 3.5; c.stroke(); } c.fillStyle = fill; c.fill(); c.restore(); }, square = (x, y, r, fill, edge) => { if (edge) { c.fillStyle = edge; c.fillRect(x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4); } c.fillStyle = fill; c.fillRect(x - r, y - r, r * 2, r * 2); };
    const foe = (d, fill, k, edge) => { const [x, y, e, H] = put(d.pos), l = Math.max(-11, Math.min(11, -H * K * .8)) * u; if (Math.abs(l) > 3 && !d.gunner) { c.strokeStyle = fill; c.globalAlpha = .6; c.lineWidth = 1.2 * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + l); c.stroke(); c.globalAlpha = 1; } if (d.T.site || d.part) square(x, y, (d.gunner ? 1.7 : 3.2) * u * k * e, fill, edge); else arrow(x, y, turn(d.vel), (d.T.big ? 6.6 : 4.8) * u * k * e, fill, edge); };
    for (const a of g.pals) { const [x, y, e] = put(a.pos); if (e === 1) arrow(x, y, turn(a.vel), 2.8 * u, 'rgba(127,196,255,.6)'); } for (const a of g.allies) { const [x, y, e] = put(a.pos); arrow(x, y, turn(a.vel), 4 * u * e, OURS); } if (g.friend?.hp > 0) { const [x, y] = put(g.friend.pos); arrow(x, y, turn(g.friend.vel), 7 * u, OURS, LIGHT); } if (g.G?.home) { const [x, y] = put(g.G.home); c.strokeStyle = OURS; c.lineWidth = 2 * u; c.beginPath(); c.arc(x, y, 5 * u, 0, TAU); c.stroke(); }
    for (const d of g.foes) if (d !== g.target && !(d.turned > 0) && (!d.gunner || d.dist < 1200)) foe(d, d.must ? TASK : d.gunner ? 'rgba(255,190,170,.7)' : PALE, 1); if (g.target) foe(g.target, g.locked ? FOE : MARK, 1.25, DARK);
    for (const q of g.missiles) { if (!q.on) continue; const [a, b] = at(q.p), x = ox + a, y = oy + b; if ((x < m.x || x > m.x + S || y < m.y || y > m.y + S) && (!q.foe || q.lost)) continue; const bad = q.foe && !q.lost, [X, Y] = put(q.p), A = turn(q.v), l = (q.foe ? 11 : 8) * u, k = bad ? (blink ? '#ff2f45' : '#ffd0c8') : q.foe ? '#b98a93' : q.who === 'ally' ? '#a9cdff' : '#fff'; c.save(); c.translate(X, Y); c.rotate(A); c.strokeStyle = k; c.globalAlpha = .55; c.lineWidth = 1.4 * u; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, l); c.stroke(); c.globalAlpha = 1; c.beginPath(); c.moveTo(0, -4 * u); c.lineTo(2 * u, 1.5 * u); c.lineTo(-2 * u, 1.5 * u); c.closePath(); c.fillStyle = k; c.fill(); c.restore(); }
    arrow(ox, oy, 0, 5.6 * u, LIGHT, DARK); c.restore();
  }
}
