// Threat levels: every mission you have won can be flown again harder, up to five times over. Each one has tougher enemies and its own rules, and leaves better parts behind.
import { PARTS, SHOP, fitted, save } from './data.js';
export const THREATS = 5;
// Per threat: what is multiplied onto the difficulty you fly at, and what is added to it. own = how much harder the freighter and the Hearth are hit, need = the ship power it is built for.
const UP = [null,
  { hp: 1.25, part: 1.15, hurt: 1.12, fire: 1.05, aim: 1.03, own: 1, pay: 1.4, time: 1.05, need: 120 },
  { hp: 1.5, part: 1.35, hurt: 1.24, fire: 1.1, aim: 1.06, own: 1.04, pay: 1.8, time: 1.1, need: 140 },
  { hp: 1.8, part: 1.6, hurt: 1.3, fire: 1.12, aim: 1.09, hunt: 1, foes: 1, own: 1.08, pay: 2.3, time: 1.16, need: 165 },
  { hp: 2, part: 1.75, hurt: 1.36, fire: 1.15, aim: 1.1, hunt: 1, foes: 1, own: 1.12, pay: 2.9, time: 1.28, need: 200 },
  { hp: 2.2, part: 1.9, hurt: 1.42, fire: 1.18, aim: 1.12, hunt: 1, foes: 1, own: 1.16, pay: 3.6, time: 1.45, need: 240 }];
export const harder = (D, n = 0) => { const U = UP[n]; if (!U || D.free) return D; const o = { ...D, own: D.hurt * U.own, elite: .22 + n * .06 }; for (const k of ['hp', 'part', 'hurt', 'fire', 'aim', 'pay', 'time']) o[k] = D[k] * U[k]; for (const k of ['hunt', 'foes']) o[k] = D[k] + (U[k] || 0); return o; };
export const need = (n) => UP[n]?.need || 0, pays = (n) => UP[n]?.pay || 1, purse = (n) => n * 600;
// The best Mark a threat can leave, and how many Marks a part goes up at once.
export const top = (n) => (n >= 4 ? 5 : n >= 2 ? 4 : 3), marks = (n) => 1 + (n >= 3) + (n >= 5);

export const RULES = {
  elite: { name: 'elite pilots' }, hunter: { name: 'a bounty hunter' }, pair: { name: 'two bounty hunters' },
  mines: { name: 'a minefield' }, storm: { name: 'an ion storm that slows your shield' }, hot: { name: 'hot dust that overheats your lasers' }, light: { name: 'only half your missiles' } };
export function rules(m, n) {
  if (!n) return []; const l = ['elite'], big = m.stages.some((s) => s.ships?.some((k) => k !== 'corvette') || s.goal === 'raid'), pool = ['mines', 'storm', 'hot', 'light'].filter((k) => !(k === 'light' && big) && !(k === 'mines' && (m.twist?.id === 'mines' || m.stages.some((s) => s.goal === 'raid')))), at = (m.seed || 1) + n;
  if (n >= 2) l.push(pool[at % pool.length]); if (n >= 4) l.push(pool[(at + 1) % pool.length]); if (n >= 3) l.push(n >= 5 ? 'pair' : 'hunter'); return l;
}
export const arm = (m, n) => (n ? { ...m, threat: n, rules: rules(m, n) } : m);
export const said = (l) => { const s = new Intl.ListFormat('en').format(l.map((k) => RULES[k].name)); return s[0].toUpperCase() + s.slice(1) + '.'; };
// One number for how strong a ship is: its parts and your permanent upgrades. The threats say what they are built for.
export const strength = (ship) => Math.round(100 + Object.values(fitted(ship)).reduce((a, id) => a + (id ? save.parts[id] * 4 + (PARTS[id].proto ? 6 : PARTS[id].rare ? 3 : 0) : 0), 0) + ['hull', 'shield', 'gun', 'dmg', 'wing'].reduce((a, k) => a + Math.min(SHOP[k].max || 5, save.shop[k] || 0) * 2.5, 0));
