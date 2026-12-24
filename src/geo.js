// Shapes built from vertices in code. Forward is -Z, up is +Y.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const merge = mergeGeometries;
export const rng = (s) => { s = (s * 2654435761) >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const clamp = (x, l, h) => Math.max(l, Math.min(h, x)), damp = (x, t, k, dt) => x + (t - x) * (1 - Math.exp(-k * dt)), wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x)), any = (l) => l[(Math.random() * l.length) | 0];

// Colours that the paint shop (or the ship shader) fills in: main, second, accent paint, ribbed solar panels, canopy glass, bare metal.
export const MARK = { main: 1, second: 2, accent: 3, solar: 4, glass: 5, metal: 6 }, BASE = { solar: '#15181f', glass: '#0a0f18', metal: '#8b8f98' };
export const colorize = (g, hex) => {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const m = MARK[hex] || 0, c = new THREE.Color(m ? BASE[hex] || '#ffffff' : hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('mark', new THREE.BufferAttribute(new Float32Array(n).fill(m), 1)); g.computeVertexNormals(); return g;
};
export const geom = (tris) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat(2)), 3)); return g; };

// Skin a tube through sections: { z, y, w, h, x? }, sides = polygon count.
export function loft(secs, hex, sides = 8, x0 = 0, turn = .5) {
  const ring = (s) => Array.from({ length: sides }, (_, i) => { const a = ((i + turn) / sides) * Math.PI * 2; return [x0 + (s.x || 0) + Math.cos(a) * s.w, (s.y || 0) + Math.sin(a) * s.h, s.z]; });
  const R = secs.map(ring), t = [];
  for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < sides; i++) { const a = R[k][i], b = R[k][(i + 1) % sides], c = R[k + 1][(i + 1) % sides], d = R[k + 1][i]; t.push([a, d, b], [b, d, c]); }
  const f = R[0], l = R[R.length - 1]; for (let i = 1; i < sides - 1; i++) { t.push([f[0], f[i], f[i + 1]]); t.push([l[0], l[i + 1], l[i]]); }
  return colorize(geom(t), hex);
}
// A tapered blade from a root edge to a tip edge. L and T = leading and trailing points.
export function blade(rootL, rootT, tipL, tipT, thick, hex, n = [0, 1, 0], end = .3) {
  const mid = (a, b, k, o) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k + n[i] * o);
  const rU = mid(rootL, rootT, .4, thick), rD = mid(rootL, rootT, .4, -thick), tU = mid(tipL, tipT, .4, thick * end), tD = mid(tipL, tipT, .4, -thick * end), quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
  return colorize(geom([...quad(rootL, rU, tU, tipL), ...quad(rU, rootT, tipT, tU), ...quad(rootL, tipL, tD, rD), ...quad(rD, tD, tipT, rootT), [tipL, tU, tipT], [tipL, tipT, tD]]), hex);
}
// A flat panel with square edges: any convex outline (points in 3D on one plane), pushed out both ways along its normal.
export function panel(pts, thick, hex) {
  const v = pts.map((p) => new THREE.Vector3(...p)), n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize().multiplyScalar(thick), A = v.map((p) => p.clone().add(n).toArray()), B = v.map((p) => p.clone().sub(n).toArray()), t = [];
  for (let i = 1; i < v.length - 1; i++) t.push([A[0], A[i], A[i + 1]], [B[0], B[i + 1], B[i]]); for (let i = 0; i < v.length; i++) { const j = (i + 1) % v.length; t.push([A[i], B[i], B[j]], [A[i], B[j], A[j]]); }
  return colorize(geom(t), hex);
}
export const mirror = (g) => {
  const m = g.clone(), p = m.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i));
  for (const a of Object.values(m.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const u = a.getComponent(i + 1, k); a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, u); }
  m.computeVertexNormals(); return m;
};
export const both = (g) => [g, mirror(g)];
export const box = (x, y, z, w, h, d, hex) => colorize(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
export const tube = (x, y, z0, z1, r0, r1, hex, sides = 8) => loft([{ z: z0, y, w: r0, h: r0 }, { z: z1, y, w: r1, h: r1 }], hex, sides, x);
export const ball = (x, y, z, r, hex, d = 1) => colorize(new THREE.IcosahedronGeometry(r, d).translate(x, y, z), hex);
export const ringOf = (r, t, z, hex, seg = 16) => colorize(new THREE.TorusGeometry(r, t, 5, seg).translate(0, 0, z), hex);

// ---- big hulls: convex blocks between two cross-sections. The same numbers give the mesh, its texture coordinates and the planes used for collisions.
// sec(z, half width top, y top, half width middle, y middle, half width bottom, y bottom, x offset)
export const sec = (z, wt, yt, wm, ym, wb, yb, x = 0) => ({ z, p: [[x - wt, yt], [x + wt, yt], [x + wm, ym], [x + wb, yb], [x - wb, yb], [x - wm, ym]] });
export const trap = (z, wt, yt, wb, yb, x = 0) => ({ z, p: [[x - wt, yt], [x + wt, yt], [x + wb, yb], [x - wb, yb]] });
export const rect = (z, w, y0, y1, x = 0) => ({ z, p: [[x - w, y1], [x + w, y1], [x + w, y0], [x - w, y0]] });
const lerpSec = (a, b, z) => { const k = (z - a.z) / (b.z - a.z); return { z, p: a.p.map((q, i) => [q[0] + (b.p[i][0] - q[0]) * k, q[1] + (b.p[i][1] - q[1]) * k]) }; };
export const TILE = 72;   // how many units one tile of the hull texture covers
function prism(a, b, hex, tris, cols, caps = [1, 1]) {
  const n = a.p.length, A = a.p.map((q) => [q[0], q[1], a.z]), B = b.p.map((q) => [q[0], q[1], b.z]), put = (...t) => { for (const x of t) { tris.push(x); cols.push(hex); } };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; put([A[i], B[i], A[j]], [A[j], B[i], B[j]]); }
  for (let i = 1; i < n - 1; i++) { if (caps[0]) put([A[0], A[i], A[i + 1]]); if (caps[1]) put([B[0], B[i + 1], B[i]]); }
}
// Planes of a convex block, as [nx, ny, nz, d, ...] with every point inside having n.p < d.
function planes(a, b) {
  const pts = [...a.p.map((q) => new THREE.Vector3(q[0], q[1], a.z)), ...b.p.map((q) => new THREE.Vector3(q[0], q[1], b.z))], mid = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(pts.length), n = a.p.length, out = [], add = (p, q, r) => {
    const N = q.clone().sub(p).cross(r.clone().sub(p)); if (N.lengthSq() < 1e-4) return; N.normalize(); let d = N.dot(p); if (N.dot(mid) > d) { N.negate(); d = -d; } out.push(N.x, N.y, N.z, d); };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; add(pts[i], pts[j], pts[n + i]); add(pts[j], pts[n + j], pts[n + i]); } add(pts[0], pts[1], pts[2]); add(pts[n], pts[n + 1], pts[n + 2]); return new Float32Array(out);
}
// Collects blocks and decoration for one ship, then hands out a front half, a back half and the collision planes.
export class Hull {
  constructor(cut = 0) { this.cut = cut; this.t = [[], []]; this.c = [[], []]; this.solids = []; }
  block(a, b, hex, solid = true, caps) {
    if (a.z > b.z) [a, b] = [b, a]; const put = (h, x, y, k) => prism(x, y, hex, this.t[h], this.c[h], k);
    if (b.z <= this.cut) put(0, a, b, caps); else if (a.z >= this.cut) put(1, a, b, caps); else { const m = lerpSec(a, b, this.cut); put(0, a, m, [1, 1]); put(1, m, b, [1, 1]); }
    if (solid) this.solids.push(planes(a, b)); return this;
  }
  box(x, y, z, w, h, d, hex, solid = false) { return this.block(rect(z - d / 2, w / 2, y - h / 2, y + h / 2, x), rect(z + d / 2, w / 2, y - h / 2, y + h / 2, x), hex, solid); }
  pair(a, b, hex, solid = true) { const m = (s) => ({ z: s.z, p: s.p.map(([x, y]) => [-x, y]).reverse() }); this.block(a, b, hex, solid); this.block(m(a), m(b), hex, solid); return this; }
  raw(g) { const p = g.attributes.position, c = g.attributes.color, k = new THREE.Color(); for (let i = 0; i < p.count; i += 3) { const T = [0, 1, 2].map((j) => [p.getX(i + j), p.getY(i + j), p.getZ(i + j)]), h = (T[0][2] + T[1][2] + T[2][2]) / 3 < this.cut ? 0 : 1; this.t[h].push(T); this.c[h].push('#' + k.setRGB(c.getX(i), c.getY(i), c.getZ(i)).getHexString()); } return this; }
  // Small boxes scattered over a four-cornered patch of hull: what makes a big ship look big.
  greeble(A, B, C, D, n, size, hexes, r, up) {
    const v = (p) => new THREE.Vector3(...p), a = v(A), b = v(B), c = v(C), d = v(D), N = b.clone().sub(a).cross(d.clone().sub(a)).normalize(); if (up && N.dot(v(up)) < 0) N.negate(); const U = b.clone().sub(a).normalize(), W = N.clone().cross(U).normalize(), P = new THREE.Vector3(), Q = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const s = .04 + r() * .92, t = .03 + r() * .94; P.lerpVectors(a, b, s); Q.lerpVectors(d, c, s); P.lerp(Q, t); const k = size * (.35 + r() ** 2 * 1.3), w = k * (.5 + r()), l = k * (.5 + r() * 1.8), h = k * (.15 + r() * .5), hex = hexes[(r() * hexes.length) | 0];
      const at = (x, y, z) => [0, 1, 2].map((j) => P.getComponent(j) + U.getComponent(j) * x + W.getComponent(j) * z + N.getComponent(j) * y), e = [at(-w, -.5, -l), at(w, -.5, -l), at(w, -.5, l), at(-w, -.5, l)], g = [at(-w, h, -l), at(w, h, -l), at(w, h, l), at(-w, h, l)], H = P.z < this.cut ? 0 : 1, T = this.t[H], K = this.c[H];
      const quad = (p, q, u, o) => { const m = new THREE.Vector3(...q).sub(new THREE.Vector3(...p)).cross(new THREE.Vector3(...u).sub(new THREE.Vector3(...p))), out = new THREE.Vector3(...p).add(new THREE.Vector3(...u)).multiplyScalar(.5).sub(P); if (m.dot(out) < 0) T.push([p, u, q], [p, o, u]); else T.push([p, q, u], [p, u, o]); K.push(hex, hex); };
      quad(g[0], g[1], g[2], g[3]); for (let j = 0; j < 4; j++) quad(e[j], e[(j + 1) % 4], g[(j + 1) % 4], g[j]);
    } return this;
  }
  geometry(h) {
    const g = geom(this.t[h]), n = this.t[h].length * 3, col = new Float32Array(n * 3), uv = new Float32Array(n * 2), k = new THREE.Color(), p = g.attributes.position; g.computeVertexNormals(); const N = g.attributes.normal;
    for (let i = 0; i < n; i++) { if (i % 3 === 0) k.set(this.c[h][i / 3]); col.set([k.r, k.g, k.b], i * 3); const x = Math.abs(N.getX(i)), y = Math.abs(N.getY(i)), z = Math.abs(N.getZ(i)), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); const [u, v] = y >= x && y >= z ? [X, Z] : x >= z ? [Z, Y] : [X, Y]; uv[i * 2] = u / TILE; uv[i * 2 + 1] = v / TILE; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  }
}
// Distance to a convex block: below 0 inside, never more than the true distance outside.
export function convex(P, x, y, z) { let m = -1e9; for (let i = 0; i < P.length; i += 4) { const d = P[i] * x + P[i + 1] * y + P[i + 2] * z - P[i + 3]; if (d > m) m = d; } return m; }
