// The radio: decides who says what, and when. Lines are shown as subtitles, blue for friends and red for enemies, each with its own burst of static.
import { TALK, PRIO, REST, ODDS, ASHES, RAIDERS, NAMES, POOLS, OURS } from './chatter.js';
import { ENEMY, SHIPNAME } from './campaign.js';

const any = (l) => l[(Math.random() * l.length) | 0], mix = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
const flier = (d) => !d.part && !d.pal && !d.T.site && !d.T.path && !d.T.big && !d.T.ace, dom = (d) => flier(d) && d.T.of === 'dom', clan = (d) => flier(d) && d.T.of === 'clan', live = (d) => d && !d.gone;
const time = (s) => Math.max(1.7, 1.05 + s.length * .046), WING = { R: 'Vane', J: 'Moth', B: 'Kettle' };   // long enough to read while flying
const OPEN = new Set(['open', 'win', 'late', 'down', 'stage']), LATER = ['s6', 's7', 's8', 's9', 's10'];   // from the sixth mission Jessamy Rake flies with us

export function makeRadio({ game, box, sound }) {
  const used = new Map(), rest = new Map(), names = new WeakMap(); let ashes = mix(ASHES), raiders = mix(RAIDERS), given = 0, now = 0, quiet = 3; const [who, text] = box.children;
  // Enemy pilots get a call sign the first time they speak: Dominion pilots a word and a number, raiders whatever they like to be called.
  const sign = (d) => { if (!names.has(d)) names.set(d, d.T.of === 'clan' ? raiders[given++ % raiders.length] : `${ashes[(given >> 1) % ashes.length]} ${given++ % 2 + 1}`); return names.get(d); };
  const bigShip = () => { let best = null; for (const s of game.caps) if (s.side !== 'ally' && !s.friend && !s.far && !s.dead && !s.arr && (!best || s.r > best.r)) best = s; return best; };

  // Everyone who could speak right now. `about` is the one it is about: shot down, hit or attacking.
  function cast(about) {
    const c = { O: NAMES.O, C: NAMES.C, A: NAMES.A, H: POOLS.H, L: POOLS.L }, D = game.foes, W = game.allies.map((f) => f.name), hit = about?.T, id = game.mission?.id, ship = about?.ship || about?.cap || bigShip();
    for (const k in WING) if (W.includes(WING[k])) c[k] = WING[k]; const w = mix(W); if (w[0]) c.w = w[0]; if (w[1]) c.v = w[1];
    for (const [a, b, is] of [['E', 'F', dom], ['D', 'G', clan]]) { const F = mix(D.filter((d) => is(d) && d !== about)); if (hit && is(about)) { c[a] = sign(about); c.foe = hit.name; } else if (F[0]) { const d = F.shift(); c[a] = sign(d); c[a + 'o'] = d; } if (F[0]) { c[b] = sign(F[0]); c[b + 'o'] = F[0]; } }
    if (game.armada) { c.Y = mix(POOLS.Y); c.Z = POOLS.S; } if (ship) { c.ship = (SHIPNAME[ship.kind] || 'ship').toLowerCase(); if (ship.kind !== 'hulk') c.S = POOLS.S; } const has = (f) => hit && f(about) || D.some(f);
    if (has((d) => d.type === 'pod' || d.type === 'sentry')) c.K = POOLS.K; if (id === 'tide') { c.P = NAMES.P; c.U = NAMES.U; } if (id === 'loom') { c.N = NAMES.N; c.I = NAMES.I; } if (id === 'ice') { c.W = NAMES.W; c.V = NAMES.V; c.TB = NAMES.TB; } if (has((d) => d.type === 'courier')) c.X = NAMES.X; if (has((d) => d.type === 'vesper')) c.M = NAMES.M; if (LATER.includes(id) || has((d) => d.type === 'rake')) c.Q = NAMES.Q; if (game.friend?.hp > 0) c.T = NAMES.T; if (about?.side) c.side = about.side; return c;
  }
  // At the start and the end of a battle the enemy may not be on the screen, but is still on the radio.
  const anyone = () => ({ E: `${any(ashes)} 1`, F: `${any(ashes)} 3`, D: raiders[0], G: raiders[1], S: POOLS.S, K: POOLS.K, X: NAMES.X, M: NAMES.M, T: NAMES.T });
  // Pick a conversation nobody has heard lately, that the people out there can actually have.
  function pick(topic, about) {
    const all = TALK[topic]; if (!all) return null; const c = { ...(OPEN.has(topic.split('_')[0]) ? anyone() : null), ...cast(about) }, n = game.mine || 0, seen = used.get(topic) || used.set(topic, new Set()).get(topic);
    const ok = all.filter((x) => x.every(([w, s]) => c[w] && (!s.includes('{n}') || n > 2) && ['foe', 'E', 'F', 'D', 'G', 'w', 'ship', 'side'].every((k) => !s.includes(`{${k}}`) || c[k]))); if (!ok.length) return null;
    let fresh = ok.filter((x) => !seen.has(x)); if (!fresh.length) { for (const x of ok) seen.delete(x); fresh = ok; } const x = any(fresh); seen.add(x);
    const at = {}, jet = game.J.name; let last = null;
    return x.map(([w, s]) => { let name = c[w]; if (Array.isArray(name)) { if (last === w || !(w in at)) at[w] = w in at ? at[w] + 1 : (Math.random() * 2) | 0; name = name[at[w] % name.length]; } last = w; let t = s.replace(/\{(\w+)\}/g, (_, k) => k === 'jet' ? jet : k === 'n' ? n : c[k]); t = t[0].toUpperCase() + t.slice(1); return { name, foe: !OURS.has(w) || w === 'Q' && !LATER.includes(game.mission?.id), text: t, by: c[w + 'o'] || null }; });
  }

  const R = {
    q: [], t: 0, cur: null, on: true, log: null,
    clear() { R.q.length = 0; R.t = 0; R.cur = null; box.className = ''; },
    reset() { R.clear(); rest.clear(); ashes = mix(ASHES); raiders = mix(RAIDERS); given = 0; quiet = 3; },
    // the story: written lines, in order
    push(lines, first) { if (!lines?.length) return; if (first) R.clear(); add(lines.map(([name, s]) => ({ name, text: s, foe: ENEMY.has(name) && !(name === NAMES.Q && LATER.includes(game.mission?.id)) })), first ? 5 : 4); },
    // something happened: talk about it if there is anything to say and nobody has more important things to say
    chat(topic, about) {
      const key = topic.split('_')[0], p = PRIO[key] || 2; if (now < (rest.get(key) || 0) || Math.random() > (ODDS[key] ?? 1)) return false; if (busy() > p || busy() === p && R.q.length > 1) return false;
      const l = (key === 'win' && Math.random() < .3 ? null : pick(topic, about)) || (key !== topic ? pick(key, about) : null); if (!l) return false;
      rest.set(key, now + (REST[key] || 6)); add(l, p); return true;
    },
    step(dt) {
      now += dt; if (R.t > 0 && (R.t -= dt) > 0) return;
      while (R.q.length) { const l = R.q[0], late = l.p === 2 && now - l.at > 5 && l.head, gone = l.by && !live(l.by); if (!late && !gone) break; const id = l.id; R.q = R.q.filter((x) => x.id !== id); }
      const l = R.q.shift(); if (l) return show(l);
      if (R.cur) { R.cur = null; box.className = ''; quiet = 2.2 + Math.random() * 3.6; }
      if (game.coaching || game.result || game.dead || game.mode !== 'play' || game.incoming) return; if ((quiet -= dt) <= 0) { idle(); quiet = 2.5 + Math.random() * 3; }
    },
  };
  let ids = 0; const busy = () => Math.max(R.cur?.p || 0, ...R.q.map((x) => x.p));
  function add(l, p) {
    const b = busy(), id = ++ids; l.forEach((x, i) => { x.p = p; x.id = id; x.at = now; x.head = !i; });
    if (b && p > b) { R.q.length = 0; if (p >= 3) R.t = 0; else R.t = Math.min(R.t, .5); } R.q.push(...l);
  }
  function show(l) {
    R.cur = l; R.t = time(l.text); if (!R.on) return; R.log?.push(l); who.textContent = l.name; text.textContent = l.text; box.className = ''; void box.offsetWidth; box.className = l.foe ? 'on foe' : 'on'; sound(l.foe, l.text.length);
  }
  // Nothing going on: the squadron, the enemy and the ships around them talk among themselves.
  function idle() {
    const D = game.foes, g = game, L = [], put = (t, w, wait = 0) => { if (TALK[t] && now >= (rest.get('i:' + t) || 0)) L.push([t, w, wait]); }, nd = D.filter(dom).length, nc = D.filter(clan).length, S = bigShip(), gap = S ? g.gapAt(g.p.pos, null) : 99;
    if (g.allies.length) put('idle', 5); else put('alone', 4); if (nd > 1) put('foe', 5); if (nc > 1) put('foeclan', 6); if (nd + nc === 1 && D.length < 4) put('foesolo', 4, 25);
    if (D.some((d) => d.T.site)) put('foesite', 2.5, 20); if (S && S.kind !== 'hulk') put('foeship', 4, 8); if (D.some((d) => d.type === 'courier')) put('courier', 5); if (g.friend?.hp > 0) put('escort', 5);
    if (g.armada) put('fleet', g.mission.great ? 16 : 6); put('at_' + g.mission.place, 2.5, 45); put('ship_' + g.kind, 2, 50); if (g.p.speed > 230) put('fast', 1.6, 80); if (g.hull < g.hullMax * .45) put('hurt', 4, 35); if (g.mine > 5) put('many', 1.6, 60); if (S && gap < 14) put(S.kind === 'carrier' ? 'inside' : 'hug', 9, 30);
    if (D.some((d) => d.type === 'vesper')) put('vesper', 9); if (D.some((d) => d.type === 'rake')) put('rake', 10); if (S?.kind === 'titan') put('nightfall', 6); if (S?.kind === 'station') put('snuffer', 6);
    let k = Math.random() * L.reduce((n, x) => n + x[1], 0); for (const [t, w, wait] of L) if ((k -= w) <= 0) { const l = pick(t); if (l) { rest.set('i:' + t, now + wait); add(l, 1); } return; }
  }
  return R;
}
