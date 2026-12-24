// The paint shop: ready-made schemes, a colour chart, and little pictures of each.
import { PATTERNS, FINISHES } from './ships.js';
import { factory } from './data.js';
export { PATTERNS };
const S = (name, main, second, accent, pattern = 'Stripe', finish = 'satin') => ({ name, main, second, accent, pattern, finish });
export const SCHEMES = [
  S('Lantern gold', '#e9b04a', '#3a3f4c', '#f6ead0', 'Chevron'), S('Night watch', '#1c2230', '#3b4660', '#ffb648', 'Splinter', 'matt'), S('First snow', '#eef1f5', '#aeb9c9', '#4a8fe0', 'Stripe', 'gloss'), S('Blood moon', '#7a1220', '#1c1418', '#ff8a4a', 'Fade'), S('Sea glass', '#3fb5a4', '#0f3a44', '#e8fff0', 'Half and half', 'gloss'), S('Hornet', '#f2c21a', '#17181c', '#f2f2f2', 'Tiger'),
  S('Race day', '#f4f4f2', '#d62a2a', '#1c1f28', 'Checker', 'gloss'), S('Violet hour', '#5a3a9a', '#1c1438', '#ffb0e0', 'Fade', 'metal'), S('Chrome', '#cfd5de', '#8f98a6', '#5ab4ff', 'Plain', 'metal'), S('Clan rust', '#8a4a2a', '#3a2a24', '#7ad0c0', 'Splinter', 'matt'), S('Deep green', '#2f5a3a', '#16281e', '#e0c85a', 'Splinter', 'matt'), S('Koi', '#f6f1e8', '#f0642a', '#1c1c22', 'Splinter', 'gloss'), S('Midnight blue', '#1a2f6a', '#0c142e', '#ffd86a', 'Stripe', 'metal'), S('Rose', '#e88aa8', '#7a2a4a', '#fff0f4', 'Chevron'),
];
export const SWATCHES = ['#f4f4f2', '#c9ced6', '#8f959f', '#5a606b', '#33373f', '#17181c', '#e9dcc0', '#8a6a4a', '#d62a2a', '#7a1220', '#f0642a', '#f2a81a', '#f2dc3a', '#a8c83a', '#4aa84a', '#1f5a34', '#3fd0b0', '#0f6a78', '#5ac8ff', '#2f7fe0', '#1a3f9a', '#141c4a', '#8a6af0', '#5a2a9a', '#e05ad0', '#8a1f6a', '#ff9ac0', '#e0405a', '#c46a2a', '#4a2a1c', '#6a7a3a', '#c8f0e0'];
export const FINISH = { matt: 'Matt', satin: 'Satin', gloss: 'Gloss', metal: 'Metal', worn: 'Worn' }, COATS = ['main', 'second', 'accent'], WORDS = ['Main', 'Second', 'Accent'];
export const same = (a, b) => ['main', 'second', 'accent', 'pattern', 'finish'].every((k) => String(a[k]).toLowerCase() === String(b[k]).toLowerCase());
export const plain = (id) => ({ ...factory(id) });
export const okFinish = (f) => (FINISHES[f] ? f : 'satin');
const wing = (x) => { x.beginPath(); x.moveTo(52, 6); x.lineTo(60, 34); x.lineTo(98, 66); x.lineTo(98, 78); x.lineTo(62, 74); x.lineTo(66, 96); x.lineTo(38, 96); x.lineTo(42, 74); x.lineTo(6, 78); x.lineTo(6, 66); x.lineTo(44, 34); x.closePath(); };
// A small ship seen from above, wearing the coat.
export function thumb(cv, o) {
  const x = cv.getContext('2d'), R = (h) => { x.fillStyle = h; }; x.clearRect(0, 0, 104, 104); x.save(); wing(x); x.clip(); R(o.main); x.fillRect(0, 0, 104, 104); R(o.second); const p = o.pattern;
  if (p === 'Stripe') x.fillRect(46, 0, 12, 104); if (p === 'Chevron') for (let y = -40; y < 110; y += 30) { x.beginPath(); x.moveTo(0, y + 40); x.lineTo(52, y); x.lineTo(104, y + 40); x.lineTo(104, y + 54); x.lineTo(52, y + 14); x.lineTo(0, y + 54); x.fill(); } if (p === 'Splinter') for (const q of [[0, 0, 60, 30, 20, 70], [104, 20, 60, 60, 104, 90], [30, 104, 60, 66, 76, 104]]) { x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(q[2], q[3]); x.lineTo(q[4], q[5]); x.fill(); }
  if (p === 'Checker') for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 13, j * 13, 13, 13); if (p === 'Tiger') for (let y = 4; y < 104; y += 15) { x.beginPath(); x.moveTo(0, y); x.quadraticCurveTo(30, y + 14, 52, y + 2); x.quadraticCurveTo(80, y + 14, 104, y); x.lineTo(104, y + 6); x.quadraticCurveTo(76, y + 20, 52, y + 8); x.quadraticCurveTo(26, y + 20, 0, y + 6); x.fill(); } if (p === 'Fade') { const g = x.createLinearGradient(0, 14, 0, 96); g.addColorStop(0, o.main); g.addColorStop(1, o.second); x.fillStyle = g; x.fillRect(0, 0, 104, 104); } if (p === 'Half and half') x.fillRect(52, 0, 52, 104);
  R(o.accent); x.fillRect(0, 64, 18, 18); x.fillRect(86, 64, 18, 18); x.fillRect(38, 88, 28, 10); R('#0d1424'); x.beginPath(); x.ellipse(52, 40, 5.5, 12, 0, 0, 7); x.fill(); const G = x.createLinearGradient(0, 0, 104, 104), s = { matt: 0, satin: .2, gloss: .5, metal: .7 }[o.finish] || 0; G.addColorStop(.2, `rgba(255,255,255,${s})`); G.addColorStop(.45, 'rgba(255,255,255,0)'); G.addColorStop(1, 'rgba(0,0,10,.38)'); x.fillStyle = G; x.fillRect(0, 0, 104, 104); x.restore();
}
