// Small helpers shared by the flying parts of the game.
import * as THREE from 'three';
export { clamp, damp, wrap, any } from './geo.js';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
export const Y = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0), FRONT = new THREE.Vector3(0, 0, 1), FWD = new THREE.Vector3(0, 0, -1);
export const HDR = (r, g, b) => new THREE.Color(r, g, b), rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)), sym = (k = 1) => (Math.random() - .5) * 2 * k;
export const shuffle = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
const sd = V(), se = V();
export function segDist(p0, p1, q) { sd.subVectors(p1, p0); se.subVectors(q, p0); const t = Math.max(0, Math.min(1, se.dot(sd) / (sd.lengthSq() || 1))); return sd.multiplyScalar(t).sub(se).length(); }
const M = new THREE.Matrix4(), bx = V(), by = V(), bz = V();
// The rotation of something that flies along `dir` with its back towards `up`.
export function face(q, dir, up) { bz.copy(dir).negate(); bx.crossVectors(up, bz); if (bx.lengthSq() < 1e-5) bx.set(1, 0, 0).cross(bz); bx.normalize(); by.crossVectors(bz, bx); return q.setFromRotationMatrix(M.makeBasis(bx, by, bz)); }
