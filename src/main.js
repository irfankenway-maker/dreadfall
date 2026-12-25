import './style.css';
import * as THREE from 'three';
import { look as lit, LOOKS } from './looks.js';
import { PLACES, placeName } from './space.js';
import { FX } from './fx.js';
import { Post } from './post.js';
import { shine, settle, wipe } from './light.js';
import { Game } from './game.js';
import { Hud } from './hud.js';
import { Title } from './title.js';
import { Cockpit } from './cockpit.js';
import { GREAT, act, greatBy } from './battles.js';
import { SHIPS, WEAPONS, CANNONS, SKILLS, LEVELS, ORDERS, BOONS, FAMILIES, SET, owned, SHOP, SLOTS, PARTS, MARKS, TOPMARK, partText, fitted, fit, gain, findPart, shopMax, shopCost, draw, mods, save, persist, mode, setFree, resetSave, coat, factory } from './data.js';
import { THREATS, arm, rules, said, need, pays, purse, top, marks, strength } from './threat.js';
import { MISSIONS, PRIZES, TWISTS, sortie, finale, kinds, KINDS, RUN_LEN, routes } from './campaign.js';
import { PATTERNS, SCHEMES, SWATCHES, FINISH, COATS, WORDS, same, thumb } from './paint.js';
import { initInput, readInput, releaseAll, input, settings, saveSettings, auto, gunKey } from './input.js';
import { pace, due, step, probe, told, Sharp, Chip, RATES, given, aboutRate } from './pace.js';
import * as audio from './audio.js';
import { makeRadio } from './radio.js';
import { update, initUpdate, setAuto, look, notice } from './update.js';
import { pad, desktop, initPad, pollPad, setMode, layout, ACTIONS, nameOf, keysOf, keyName, bind, listen, holding, resetLayout, setSticks } from './pad.js';

const $ = (id) => document.getElementById(id), debug = new URLSearchParams(location.search).has('debug'), num = (x) => Math.round(x).toLocaleString('en');
await Promise.all(['400 20px Head', '600 20px Text', '700 20px Text'].map((f) => document.fonts.load(f))).catch(() => {});
const breathe = () => new Promise((r) => setTimeout(r, 40)); await breathe();

const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.localClippingEnabled = true;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(56, 2, 1, 16000); scene.add(cam);
const post = new Post(renderer), fx = new FX(scene), game = new Game(scene, fx, cam, renderer), hud = new Hud($('hud')), seat = new Cockpit(), title = new Title(cam); game.lamp = shine;
const phone = !desktop && matchMedia('(pointer:coarse)').matches; game.quality = phone ? 1 : 2;

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let box = null, W, H;
// How sharp and how smooth: one ladder, from everything on down to what an old phone can manage. The loop below climbs up and down it.
const LADDER = [[1, 4, 5], [.88, 4, 5], [.8, 2, 5], [.7, 2, 4], [.6, 0, 4], [.5, 0, 4]]; const sharp = new Sharp(phone ? 1 : 0, LADDER.length); let gpu = new Chip(renderer.getContext()); renderer.domElement.addEventListener('webglcontextrestored', () => (gpu = new Chip(renderer.getContext()))); pace.soft = /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent); const full = () => Math.min(devicePixelRatio || 1, phone ? 2 : 1.75);
let dpr = full();
function resize() {
  const [s, msaa, lv] = LADDER[sharp.rung]; dpr = full() * s; post.set(msaa, lv); W = innerWidth; H = innerHeight; const k = dpr / (devicePixelRatio || 1); if (box) renderer.setDrawingBufferSize((box[0] * k + .01) / dpr, (box[1] * k + .01) / dpr, dpr); else { renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); }
  cam.aspect = W / H; cam.updateProjectionMatrix(); hud.size(W, H, box); hud.key = ''; const h = 2 * 60 * Math.tan(THREE.MathUtils.degToRad(24)); title.size(h * cam.aspect, h);
}
addEventListener('resize', resize); resize();
// Exact screen pixels, so a zoomed window is not a pixel short and soft.
if (desktop) new ResizeObserver((e) => { const b = e[0].devicePixelContentBoxSize?.[0]; if (b && Math.abs(b.inlineSize - innerWidth * devicePixelRatio) < 4) { box = [b.inlineSize, b.blockSize]; resize(); } }).observe($('gl'), { box: 'device-pixel-content-box' });

// Is something between the camera and the sun? Steps along the ray by the distance to the nearest hull or rock.
const ray = new THREE.Vector3(), blocked = (o, d) => { let s = 20; for (let i = 0; i < 22 && s < 1800; i++) { const g = game.gapAt(ray.copy(o).addScaledVector(d, s), null); if (g < 1) return true; s += Math.max(g, 9); } return false; }; let flare = 0;
function render(dt = .016) {
  cam.updateMatrixWorld(); game.space?.update(dt, cam, game.p.vel, game.p.pos); settle(cam); const u = post.last.uniforms;
  if (game.space) { game.space.sunSeen(cam, blocked, u.sun.value); flare += (u.sun.value.z - flare) * Math.min(1, dt * 9); u.sun.value.z = flare; u.sunC.value.copy(game.space.sunC); }
  u.expo.value = 1.05 * settings.bright; gpu.begin(); post.begin(); renderer.render(scene, cam); if (seat.on) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(seat.scene, seat.cam); renderer.autoClear = true; } post.end(); gpu.end(); wipe();
}

// ---------------------------------------------------------------- screens
const SCREENS = ['menu', 'map', 'brief', 'great', 'hangar', 'paint', 'run', 'draft', 'pause', 'setup', 'wipe', 'keys', 'end', 'play'], FLYING = ['play', 'pause', 'setup', 'keys'], halted = () => (state === 'pause' || state === 'setup' || state === 'keys') && !settingsOnly;   // a flight stands still behind its pause menu
const nextUp = () => Math.min(save.stage, MISSIONS.length - 1);
let gb = null, front = 0, gThreat = 0;   // the Great Battle being fought, and the one on the page
let state = 'menu', pick = nextUp(), backTo = 'menu', settingsOnly = false, ended = false, sayT = 0, coach = 0, war = false, sel = 0, fromPaint = false, downed = new Set();
let threat = 0; const beaten = (i = pick) => save.threat?.[MISSIONS[i].id] || 0, openTo = (i = pick) => (mode.free || !save.rank[MISSIONS[i].id] ? 0 : Math.min(THREATS, beaten(i) + 1)), jumpsTo = () => (mode.free ? 0 : Math.min(THREATS, save.jumps || (save.wars ? 1 : 0)));
const mission = () => (gb ? arm(act(gb.id, gb.act), gb.threat || 0) : war ? arm(save.run.routes[sel], save.run.threat || 0) : arm(MISSIONS[pick], threat));
function setState(s) {
  state = s; for (const k of SCREENS) $(k).hidden = k !== s; title.show(s === 'menu'); if (s === 'hangar' && !fromPaint || s === 'brief' || s === 'great') game.reveal = 0; game.show = s === 'hangar' || s === 'brief' || s === 'great' ? 1 : s === 'paint' ? 2 : 0; document.body.classList.toggle('manual', !auto()); document.body.classList.toggle('gas', settings.speed === 'throttle'); $('fire').hidden = auto(); $('sGun').checked = auto(); closeOrders(); if (s !== 'play') { hud.clear(); releaseAll(); } paintLegend();
  $('purse1').textContent = $('purse2').textContent = `${num(save.credits)} credits`; $('purse1').hidden = !save.flown || mode.free; $('purse2').hidden = mode.free;
}
// Building a new place takes a moment on a phone, so the picture jumps to light speed meanwhile.
const keyFor = (m) => [m.place, m.seed, m.sky, game.quality].join();
async function cover(fn, m) { const b = $('boot'), first = !game.space, need = first || game.placeKey !== keyFor(m); if (need && !first) { b.className = 'pre'; void b.offsetWidth; b.className = ''; audio.play('jump'); await new Promise((r) => setTimeout(r, 420)); } fn(); if (need) { renderer.compile(scene, cam); if (debug) tick(.016); render(); await breathe(); } probe(); b.className = 'off'; }
async function goMenu(s = 'menu') { war = false; gb = null; const m = MISSIONS[s === 'menu' ? nextUp() : pick]; await cover(() => { game.loadPlace(m); game.menu(save.ship, save.weapon); setState(s); paintMenu(); }, m); audio.music('menu'); look(); }
function paintMenu() {
  paintLevel(); const all = save.stage >= MISSIONS.length, m = MISSIONS[nextUp()]; $('freeBtn').textContent = mode.free ? 'Leave Free Play' : 'Free Play'; document.body.classList.toggle('free', mode.free); $('go').textContent = mode.free ? 'Fly' : all ? 'Fly again' : save.stage ? 'Continue' : 'Launch';
  $('war').textContent = save.run ? 'Resume run' : 'Seven Jumps'; $('pitch').textContent = mode.free ? 'Free Play: every ship, weapon, part and mission is open, and nothing can bring you down.' : all ? 'The lanterns are lit, Spark. Seven Jumps is waiting.' : save.stage ? `Mission ${save.stage + 1}: ${m.title}` : 'The Dominion is putting out the suns. You are Spark, the newest pilot in the Lantern Fleet.';
}
async function immerse() {
  if (desktop) return;
  try { if (!document.fullscreenElement && matchMedia('(pointer:coarse)').matches) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch {}
  try { await screen.orientation.lock('landscape'); } catch {}
  try { immerse.wake = await navigator.wakeLock.request('screen'); } catch {}
}
const STAR = '<path d="M12 2l3 6.600 7 .8-5.200 4.800 1.500 7L12 17.600 5.700 21.200l1.500-7L2 9.400l7-.8z"/>', star = (f) => `<svg class="${f ? 'f' : ''}" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`;
// A mission card shows its own nebula and its own planet.
const WORLDS = { terra: ['#8fd0ff', '#1f5a8a'], gas: ['#ffd8a8', '#a8603a'], rock: ['#c9c2b8', '#5a544e'], ice: ['#f0faff', '#6a9ac8'], lava: ['#ff9a5a', '#3a1a14'], desert: ['#ffd49a', '#a0602a'], city: ['#ffe0a8', '#3a4458'], toxic: ['#e0ff9a', '#4a6a24'] }, PLANET = { belt: 'desert', orbit: 'terra', rings: 'gas', yard: 'city', wrecks: 'rock', cloud: 'ice', moons: 'rock', open: 'terra', forge: 'lava', hole: 'lava', cluster: 'ice' };
const card = (m) => { const SKIES = lit().skies, S = SKIES[m.sky || Object.keys(SKIES)[m.seed % 11]], p = WORLDS[m.planet || PLANET[m.place]] || WORLDS.gas, r = (n, a, b) => a + ((m.seed * 7919 * n) % 1000) / 1000 * (b - a); return `--g:radial-gradient(120% 130% at ${r(3, 10, 60) | 0}% ${r(5, 20, 90) | 0}%,color-mix(in srgb,${S[2]} 85%,#000),color-mix(in srgb,${S[1]} 70%,#000) 42%,${S[0]} 90%);--p1:${p[0]};--p2:${p[1]};--ps:${r(7, 46, 92) | 0}px;--pr:${r(11, -14, 14) | 0}px;--pt:${r(13, -14, 12) | 0}px`; };
// The missions lie along one lane through space, out along the top and back along the bottom.
const STOPS = [[7, 25], [28, 13], [50, 24], [72, 12], [93, 25], [93, 72], [71, 60], [50, 72], [29, 60], [7, 72]];
const lane = (n) => { let d = `M${STOPS[0]}`; for (let i = 0; i < n; i++) { const [a, b, c, e] = [STOPS[Math.max(0, i - 1)], STOPS[i], STOPS[i + 1], STOPS[Math.min(9, i + 2)]], q = (p, l, r, s) => [p[0] + (r[0] - l[0]) * s, p[1] + (r[1] - l[1]) * s].map((v) => v.toFixed(1)); d += `C${q(b, a, c, .17)} ${q(c, b, e, -.17)} ${c}`; } return d; };
function openMap() {
  $('lane').innerHTML = `<path d="${lane(9)}"/><path class="flown" d="${lane(Math.min(9, save.stage))}"/>`;
  $('list').innerHTML = MISSIONS.map((m, i) => `<li style="--x:${STOPS[i][0]};--y:${STOPS[i][1]}"><button data-i="${i}" class="${i === save.stage ? 'next' : ''}" style="--n:${i};${card(m)}" ${i > save.stage ? 'disabled' : ''} aria-label="Mission ${i + 1}, ${m.title}, ${i > save.stage ? 'locked' : `${save.rank[m.id] || 0} of 3 stars${beaten(i) ? `, threat ${beaten(i)} beaten` : ''}`}"><i>${i + 1}</i><b>${m.title}</b><span>${i > save.stage ? '' : [1, 2, 3].map((k) => star(k <= (save.rank[m.id] || 0))).join('')}</span>${beaten(i) ? `<em>${pic('threat')}${beaten(i)}</em>` : ''}</button></li>`).join('');
  setState('map');
}
$('list').onclick = (e) => { const b = e.target.closest('button'); if (b && !b.disabled) { audio.play('tap'); openBrief(+b.dataset.i); } };
const kit = () => `${SHIPS[save.ship].name} with ${CANNONS[save.cannon].nick.toLowerCase()} and ${WEAPONS[save.weapon].nick.toLowerCase().replace(/s$/, '')}s`;
async function openBrief(i) {
  war = false; gb = null; pick = i; const m = MISSIONS[i]; await cover(() => { game.loadPlace(m); game.menu(save.ship, save.weapon); setState('brief'); }, m); audio.music('menu'); audio.prepare(); paintLevel();
  $('briefW').textContent = placeName(m.seed, m.place); $('briefT').textContent = m.title; const mine = strength(save.ship), o = openTo(i); if (asked !== i) { asked = i; threat = 0; for (let n = 1; n <= o; n++) if (need(n) <= mine + 12) threat = n; } threat = Math.min(threat, o); paintThreat();
}
// The threat keys on the briefing: the rules it adds, what it leaves behind, and whether your ship is up to it.
let asked = -1; const keysOf5 = (open, at) => `<span>Threat</span>` + Array.from({ length: THREATS + 1 }, (_, n) => `<button data-n="${n}" class="${n === at ? 'sel' : ''}" aria-pressed="${n === at}" ${n > open ? 'disabled' : ''} aria-label="${n ? `Threat ${n}` : 'No threat'}">${n || 'None'}</button>`).join('');
const gets = (n) => `Pays ${pays(n)} times as much`, fitFor = (n) => { const a = strength(save.ship), b = need(n); return [`Ship power ${a}. Threat ${n} is built for ${b}.`, a >= b ? 'good' : a >= b - 20 ? '' : 'low']; };
function paintThreat() {
  const m = MISSIONS[pick], o = openTo(), n = threat; $('brief').classList.toggle('hard', !!n); $('threat').hidden = !o; $('threat').innerHTML = keysOf5(o, n); $('briefP').textContent = n ? said(rules(m, n)) : m.brief;
  $('briefG').innerHTML = n ? `<span>Win: choose 1 of 3 ship parts, up to ${MARKS[top(n)]}</span><span>${gets(n)}</span>${beaten() < n ? `<span>First win: ${num(purse(n))} credits</span>` : ''}` : save.best[m.id] || !m.gift ? '' : `<span>First win: ${PARTS[m.gift].name}, a ship part</span>`;
  const [t, c] = n ? fitFor(n) : [kit(), '']; $('briefL').textContent = t; $('briefL').className = c;
}
$('threat').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; threat = +b.dataset.n; audio.play('tap'); paintThreat(); if (pad.on) $('threat').querySelector('.sel').focus(); };
// ---- hangar
let view = { kind: 'ship', id: 'lodestar' }; const SETS = { ship: SHIPS, can: CANNONS, wep: WEAPONS, shop: SHOP, part: SLOTS }, OWN = { ship: 'ships', can: 'cannons', wep: 'weapons' }, CUR = { ship: 'ship', can: 'cannon', wep: 'weapon' };
function openHangar(from, tab) { backTo = from; view = { kind: tab || 'ship', id: tab === 'part' ? 'engine' : save.ship }; if (tab !== 'part') shown = save.ship; else shown = save.ship; setState('hangar'); paintHangar(); }
let shown = 'lodestar', fresh = new Set();   // the ship you are looking at, and parts found since you last looked
const inSlot = (s) => Object.keys(PARTS).filter((k) => PARTS[k].slot === s), mk = (n) => `<span class="mk">${MARKS[n]}${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
function paintHangar() {
  const K = view.kind; $('hangar').dataset.k = K; for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.tab === K); const F = fitted(shown), rack = $('rack'), key = K + (K === 'part' ? shown : ''), note = (id, x) => (K === 'shop' ? `${save.shop[id] || 0} of ${shopMax(id)}` : save[CUR[K]] === id ? 'in use' : save[OWN[K]].includes(id) ? '' : num(x.cost));
  const was = rack.dataset.key === key ? rack.scrollTop : 0; rack.dataset.key = key; rack.dataset.k = K; rack.className = 'rack'; rack.innerHTML = Object.entries(SETS[K]).map(([id, x]) => K === 'part' ? `<button data-k="part" data-id="${id}" class="${view.id === id ? 'sel' : ''}${inSlot(id).some((p) => fresh.has(p)) ? ' can' : ''}">${x.name}<i>${F[id] ? MARKS[save.parts[F[id]]] : ''}</i><small class="${F[id] && PARTS[F[id]].rare ? 'r' : ''}">${F[id] ? PARTS[F[id]].name : x.std}</small></button>` : `<button data-k="${K}" data-id="${id}" class="${view.id === id ? 'sel' : ''}">${x.name}<small>${note(id, x)}</small></button>`).join(''); rack.scrollTop = was; rack.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
  if (K === 'ship') shown = view.id; if (game.kind !== shown) { game.menu(shown, save.weapon); game.show = 1; game.reveal = .25; } $('spec').dataset.k = K; if (K === 'part') return paintBits();
  const x = SETS[K][view.id], lv = save.shop[view.id] || 0, own = K === 'shop' ? false : save[OWN[K]].includes(view.id), cur = K === 'shop' ? lv >= shopMax(view.id) : save[CUR[K]] === view.id, cost = K === 'shop' ? shopCost(view.id) : x.cost;
  if ($('hangT').textContent !== x.name) { for (const id of ['hangT', 'hangP', 'traits']) { const el = $(id); el.className = ''; void el.offsetWidth; el.className = 'swap'; } $('hangT').textContent = x.name; $('hangP').innerHTML = `${x.nick ? `<b>${x.nick}${x.far ? `. ${x.far}` : ''}</b>` : ''}<span>${x.about}</span>${K === 'ship' ? `<em> ${SKILLS[x.skill].name}: ${SKILLS[x.skill].about[0].toLowerCase()}${SKILLS[x.skill].about.slice(1)}</em>` : ''}`; $('traits').innerHTML = ['pros', 'cons'].flatMap((k) => (x[k] || []).map((t) => `<li class="${k}">${t}</li>`)).join(''); }
  const M = K === 'ship' ? mods(null, view.id) : null, dps = K === 'can' ? x.dmg * (x.pellets || 1) / x.gap : 0;
  const bars = K === 'ship' ? [['Speed', x.speed * M.top, .74, 1.34], ['Turn', x.turn * M.turn, .8, 1.5], ['Hull', x.hull * M.hull, 40, 240], ['Shield', x.shield * M.shield, 0, 170], ['Lasers', x.gun * M.gun, .6, 2.2], ['Seekers', x.msl, 20, 60]] : K === 'can' ? [['Hull damage', dps * x.hull, 10, 108], ['Shield damage', dps * x.shield, 10, 116], ['Range', x.reach, 200, 1350], ['Bolt speed', x.speed, 400, 2150]] : K === 'wep' ? [['Damage', x.kind === 'laser' ? x.dmg * 2 : x.kind === 'rocket' ? x.dmg * 6 : x.kind === 'drone' ? 170 : x.kind === 'hole' ? 260 : x.split ? 300 : x.dmg, 40, 380], ['Targets', x.kind === 'hole' ? 5 : x.split ? 5 : x.splash > 150 ? 4 : x.kind === 'rail' ? 3 : x.n > 6 ? 2 : x.n, 0, 5], ['Range', x.range, 500, 3200], ['Shots', x.sp * x.slots ** .3, .3, 4]] : [['Level', lv, 0, shopMax(view.id)]];
  const B = $('bars'), bk = K + bars.length; if (B.dataset.k !== bk) { B.dataset.k = bk; B.innerHTML = bars.map(([n]) => `<dt>${n}</dt><dd><i style="transform:scaleX(0)"></i></dd>`).join(''); void B.offsetWidth; } bars.forEach(([, v, a, b], i) => (B.querySelectorAll('i')[i].style.transform = `scaleX(${Math.max(K === 'shop' || !v ? 0 : .05, Math.min(1, (v - a) / (b - a))).toFixed(2)})`));
  $('hangNext').textContent = K === 'shop' ? x.step + (view.id === 'start' || view.id === 'life' ? '' : ' per level') : '';
  const t = $('take'), short = cost - save.credits; t.disabled = cur || (!own && short > 0); $('toPaint').hidden = K !== 'ship'; t.textContent = cur ? (K === 'shop' ? 'Fully upgraded' : 'In use') : own ? `Use ${x.name}` : short > 0 ? `${num(short)} more needed` : `Buy for ${num(cost)}`;
  $('purse2').innerHTML = `<b>Power ${strength(shown)}</b>${num(save.credits)} credits`;
}
// ---- ship parts: six places on every ship, and what you found for each of them
function paintBits(snap) {
  const s = view.id, cur = fitted(shown)[s], have = inSlot(s).filter((k) => save.parts[k]), none = inSlot(s).filter((k) => !save.parts[k]); $('hangT').textContent = SLOTS[s].name; $('purse2').innerHTML = `<b>Power ${strength(shown)}</b>`; const at = $('bits').scrollTop;
  $('bits').innerHTML = `<button data-p="" class="${cur ? '' : 'on'}${snap === '' ? ' snap' : ''}" style="--n:0"><b>${SLOTS[s].std}</b><span class="mk"></span><p>Nothing gained, nothing lost.</p></button>` + have.map((k, i) => { const P = PARTS[k], t = partText(k, save.parts[k]); return `<button data-p="${k}" class="${cur === k ? 'on' : ''}${P.proto ? ' proto' : P.rare ? ' rare' : ''}${snap === k ? ' snap' : ''}" style="--n:${i + 1}"><b>${P.name}</b>${mk(save.parts[k])}${t.up.map((x) => `<p class="pros">${x}</p>`).join('')}${t.down.map((x) => `<p class="cons">${x}</p>`).join('')}</button>`; }).join('') + none.map((k, i) => `<button disabled style="--n:${have.length + i + 1}"><b>${PARTS[k].name}</b><p>Not found yet. Comes from ${PARTS[k].from}.</p></button>`).join('');
  $('bits').scrollTop = at; for (const k of have) fresh.delete(k);
}
$('bits').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const id = b.dataset.p || null, was = fitted(shown)[view.id]; if (was === id) return audio.play('tap'); fit(shown, view.id, id); game.dress(shown); game.ship.userData.mat.userData.u.hot.value = .5; fx.spark(game.p.pos, 26, SPARKS, 60, .7); fx.light(game.p.pos, 90, SPARKS, 2.4, .6); audio.play(id ? 'fit' : 'tap'); paintHangar(); paintBits(id || ''); if (pad.on) $('bits').querySelector('.on')?.focus({ preventScroll: true }); };
const SPARKS = new THREE.Color(3, 1.7, .6);
$('racks').onclick = (e) => { const b = e.target.closest('button'); if (b?.dataset.tab) { const k = b.dataset.tab; view = { kind: k, id: k === 'shop' ? 'hull' : k === 'part' ? 'engine' : save[CUR[k]] }; if (k !== 'part' && k !== 'ship') shown = save.ship; } else if (b?.dataset.k) view = { kind: b.dataset.k, id: b.dataset.id }; else return; $('bits').scrollTop = 0; audio.play('tap'); paintHangar(); hear(); };
// The ship or laser you look at in the hangar says its pew.
const hear = () => { const K = view.kind; if (K !== 'ship' && K !== 'can') return; const c = K === 'can' ? view.id : save.cannon; audio.sample(K === 'ship' ? view.id : save.ship, c, CANNONS[c].gap); };
$('take').onclick = () => { const K = view.kind; if (K === 'shop') { const c = shopCost(view.id); if (save.credits < c || (save.shop[view.id] || 0) >= shopMax(view.id)) return; save.credits -= c; save.shop[view.id] = (save.shop[view.id] || 0) + 1; audio.play('buy'); persist(); return paintHangar(); } const list = save[OWN[K]], x = SETS[K][view.id]; if (!list.includes(view.id)) { if (save.credits < x.cost) return; save.credits -= x.cost; list.push(view.id); audio.play('buy'); } else audio.play('tap'); save[CUR[K]] = view.id; persist(); paintHangar(); };

// ---- paint shop. Every change shows on the ship at once and is kept for that ship.
const HSL = {}, tmpC = new THREE.Color(); let shop = { tab: 's', part: 0, mix: false }, own = null;
const wearAll = () => { for (const id in SHIPS) { game.wear(id); game.dress(id); } };
function wear(x) { own = x; if (same(x, factory(view.id))) delete save.paint[view.id]; else save.paint[view.id] = x; game.wear(view.id); paintShop(); }
function openPaint() { own = { ...coat(view.id) }; shop = { tab: 's', part: 0, mix: false }; game.turn = -.75; game.tilt = .42; game.spun = 0; setState('paint'); buildPics(); buildMix(); paintShop(); }
const schemes = () => [{ name: 'Factory paint', ...factory(view.id) }, ...SCHEMES];
function buildPics() {
  const list = shop.tab === 's' ? schemes().map((x, i) => [i, x.name]) : PATTERNS.map((p) => [p, p]); $('pics').className = shop.tab; $('pics').innerHTML = list.map(([k, n], i) => `<button data-k="${k}" style="--n:${i}" aria-label="${n}"><canvas width="104" height="104"></canvas><span>${n}</span></button>`).join('');
  for (const b of $('ptabs').children) b.classList.toggle('on', b.dataset.tab === shop.tab); drawPics();
}
function drawPics() { const all = schemes(); for (const b of $('pics').children) thumb(b.firstChild, shop.tab === 's' ? all[b.dataset.k] : { ...own, pattern: b.dataset.k }); }
function buildMix() { $('parts').innerHTML = WORDS.map((n, i) => `<button data-i="${i}"><i></i>${n}</button>`).join(''); $('inks').innerHTML = SWATCHES.map((h) => `<button data-k="${h}" style="--c:${h}" aria-label="Colour ${h}"></button>`).join(''); $('fins').innerHTML = Object.entries(FINISH).map(([k, f]) => `<button data-k="${k}">${f}</button>`).join(''); }
function paintShop() {
  const all = schemes(), hit = all.findIndex((x) => same(x, own)), name = hit >= 0 ? all[hit].name : `My ${SHIPS[view.id].name}`, c = own[COATS[shop.part]]; if ($('paintT').textContent !== name) { const t = $('paintT'); t.className = ''; void t.offsetWidth; t.textContent = name; t.className = 'swap'; }
  for (const b of $('pics').children) b.classList.toggle('sel', shop.tab === 's' ? +b.dataset.k === hit : b.dataset.k === own.pattern); [...$('parts').children].forEach((b, i) => { b.classList.toggle('sel', i === shop.part); b.firstChild.style.background = own[COATS[i]]; }); for (const b of $('inks').children) b.classList.toggle('sel', b.dataset.k === c.toLowerCase()); for (const b of $('fins').children) b.classList.toggle('sel', b.dataset.k === own.finish);
  $('inks').hidden = shop.mix; $('blend').hidden = !shop.mix; $('blendBtn').textContent = shop.mix ? 'Colour chart' : 'Mix my own';
  if (shop.mix) { tmpC.set(c).getHSL(HSL, THREE.SRGBColorSpace); if (document.activeElement?.type !== 'range') { if (HSL.s > .02) $('bH').value = HSL.h * 360; $('bS').value = HSL.s * 100; $('bL').value = HSL.l * 100; } $('blend').style.setProperty('--h', `hsl(${$('bH').value} 90% 55%)`); $('blend').style.setProperty('--c', c); }
}
const dye = (h) => wear({ ...own, [COATS[shop.part]]: h });
$('ptabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; shop.tab = b.dataset.tab; audio.play('tap'); buildPics(); paintShop(); };
$('pics').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; audio.play('spray'); if (shop.tab === 's') { const { name, ...c } = schemes()[b.dataset.k]; wear(c); } else wear({ ...own, pattern: b.dataset.k }); };
$('parts').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; shop.part = +b.dataset.i; audio.play('tap'); paintShop(); };
$('inks').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; audio.play('spray'); dye(b.dataset.k); if (shop.tab === 'p') drawPics(); };
$('fins').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; audio.play('tap'); wear({ ...own, finish: b.dataset.k }); };
$('blendBtn').onclick = () => { shop.mix = !shop.mix; $('blendBtn').setAttribute('aria-pressed', shop.mix); audio.play('tap'); paintShop(); };
const hexOf = (h, s, l) => '#' + tmpC.setHSL(((h % 1) + 1) % 1, s, l, THREE.SRGBColorSpace).getHexString(THREE.SRGBColorSpace);
for (const k of ['bH', 'bS', 'bL']) $(k).oninput = () => { dye(hexOf($('bH').value / 360, $('bS').value / 100, $('bL').value / 100)); if (shop.tab === 'p') drawPics(); };
$('luck').onclick = () => {   // a new coat whose colours belong together
  const r = Math.random, h = r(), k = PATTERNS.filter((p) => p !== 'Plain' && p !== own.pattern), s = .25 + r() * .6, dark = r() < .5, off = [.04, -.06, .5, .33][(r() * 4) | 0]; audio.play('spray');
  wear({ pattern: k[(r() * k.length) | 0], finish: ['matt', 'satin', 'gloss', 'metal'][(r() * 4) | 0], main: hexOf(h, s, dark ? .32 : .62), second: hexOf(h + off, s * .9, dark ? .14 : .28), accent: hexOf(h + .5, .85, .58) }); if (shop.tab === 'p') drawPics();
};
const leavePaint = () => { persist(); fromPaint = true; setState('hangar'); fromPaint = false; paintHangar(); };
$('paintDone').onclick = () => { audio.play('tap'); leavePaint(); }; $('toPaint').onclick = () => { audio.play('tap'); openPaint(); };
{ let id = null, x0 = 0, y0 = 0; const t = $('turn'); t.onpointerdown = (e) => { id = e.pointerId; t.setPointerCapture(id); x0 = e.clientX; y0 = e.clientY; }; t.onpointermove = (e) => { if (e.pointerId !== id) return; spin((e.clientX - x0) * -.011, (e.clientY - y0) * .008); x0 = e.clientX; y0 = e.clientY; }; t.onpointerup = t.onpointercancel = () => (id = null); }
function spin(a, b) { game.turn += a; game.tilt = Math.max(-1.1, Math.min(1.25, game.tilt + b)); game.spun = 4; }

// ---- Seven Jumps: random battles, an upgrade after each, one life
let jump = 0; $('runTh').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; jump = +b.dataset.n; audio.play('tap'); openRun(); if (pad.on) $('runTh').querySelector('.sel').focus(); };
function newRun() { save.run = { threat: Math.min(jump, jumpsTo()), step: 0, boons: {}, hull: 1, lives: save.shop.life || 0, kills: 0, routes: routes(0), draft: null, picks: save.shop.start || 0, rolls: 2 }; if (save.run.picks) save.run.draft = draw({}); persist(); }
function openRun() {
  gb = null;   const r = save.run; if (r?.draft) return openDraft(); war = !!r; sel = 0; setState('run'); $('runGo').textContent = r ? 'Jump' : 'Start the run'; $('runQuit').hidden = !r; $('routes').hidden = $('track').hidden = !r; $('kit').hidden = !r; const o = jumpsTo(), n = r ? r.threat || 0 : (jump = Math.min(jump, o)); $('runTh').hidden = !!r || !o; $('runTh').innerHTML = keysOf5(o, n) + (n ? `<p class="${fitFor(n)[1]}">${fitFor(n)[0]} ${gets(n)}, and a won run lets you choose a part up to ${MARKS[top(n)]}.</p>` : '<p>The run as it always was.</p>'); $('runT').textContent = r && n ? `Seven Jumps, threat ${n}` : 'Seven Jumps';
  $('runP').textContent = r ? (r.step === RUN_LEN - 1 ? 'The last jump. Something very big is waiting.' : 'Choose where to jump next.') : `Seven battles, different every time. Pick an upgrade after each one. Get shot down and the run is over, but your credits, ships and parts stay.${save.wars ? ` Runs won: ${save.wars}.` : save.far ? ` Best so far: jump ${save.far}.` : ''}`; if (r) paintRun();
}
function paintRun() {
  const r = save.run; $('track').innerHTML = Array.from({ length: RUN_LEN }, (_, i) => `<li class="${i < r.step ? 'done' : i === r.step ? 'now' : ''}"></li>`).join('');
  $('routes').innerHTML = r.routes.map((m, i) => `<li style="--n:${i}"><button data-i="${i}" class="${i === sel ? 'sel' : ''}" style="${card(m)}"><b>${m.title}</b><p>${m.brief}</p><small>${placeName(m.seed, m.place)}, ${PLACES[m.place].name.toLowerCase()}${m.pay > 1 && m.prize !== 'cash' ? `. Pays ${m.pay} times as much` : ''}</small>${m.twist ? `<i>${m.twist.text}<u>${PRIZES[m.prize]}</u></i>` : ''}</button></li>`).join('');
  $('kit').innerHTML = `<span class="hp">Hull ${Math.round(r.hull * 100)}%${r.lives ? ', second chance ready' : ''}</span>` + sets(r.boons) + Object.entries(r.boons).filter(([k]) => BOONS[k].of === 'deal').map(([k]) => `<span class="fam deal">${pic('deal')}<u>${BOONS[k].name}</u></span>`).join('');
}
$('routes').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; sel = +b.dataset.i; audio.play('tap'); for (const x of $('routes').querySelectorAll('button')) x.classList.toggle('sel', x === b); };
// The six families as small pictures, and how far along you are in each: three upgrades switch on its bonus.
const PIC = { miss: 'M20.5 3.5c-4 .2-6.900 1.700-9.200 4.400L6.400 13.500l4.100 4.100 5.600-4.900c2.700-2.300 4.200-5.200 4.400-9.200zM5.500 14.500 3 21l6.500-2.500z', guns: 'M3 8h11v3H3zM3 13h11v3H3zM16 6l5 6-5 6z', fly: 'M12 2.500 22 20l-10-4.500L2 20z', hull: 'M12 2.500 20 5.500v6c0 5-3.300 8.300-8 10-4.700-1.700-8-5-8-10v-6z', trick: 'M12 2.500l1.800 5.700L19.500 6l-2.600 5 5.100 2.500-5.600 1.300.6 5.700L12 17l-5 3.500.6-5.700L2 13.500 7.100 11 4.500 6l5.700 2.200z', team: 'M12 2.500 15 9l-3-1.500L9 9zM5.500 11l3 6.500-3-1.500-3 1.500zM18.500 11l3 6.500-3-1.500-3 1.500z', threat: 'M12 2 14.800 8.200 21.500 5.500 18.500 12 21.500 18.500 14.800 15.800 12 22 9.200 15.800 2.500 18.500 5.500 12 2.500 5.500 9.200 8.200z', deal: 'M12 2.500 22.500 21h-21zM10.800 9.500l.4 6h1.600l.4-6zM11 17v2h2v-2z' };
const pic = (f) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${PIC[f]}"/></svg>`, pips = (n, add = 0) => `<i class="pips" aria-hidden="true">${Array.from({ length: SET }, (_, i) => `<b class="${i < n ? 'on' : i < n + add ? 'add' : ''}"></b>`).join('')}</i>`;
const sets = (have) => Object.entries(FAMILIES).map(([f, x]) => [f, x, owned(have, f)]).filter(([f, , n]) => n && f !== 'deal').map(([f, x, n]) => `<span class="fam ${f}${n >= SET ? ' full' : ''}" title="${x.bonus}">${pic(f)}<u>${x.name}</u><s>${n}</s>${pips(n)}</span>`).join('');
function openDraft() {
  const r = save.run; war = true; $('reroll').hidden = false; setState('draft'); $('draftT').textContent = r.picks ? `${r.step ? 'Reward' : 'Head start'}: choose ${r.picks > 1 ? `${r.picks} upgrades` : r.step ? 'one more' : 'an upgrade'}` : r.rare ? 'Reward: a rare upgrade' : 'Choose an upgrade'; paintDraft();
}
function paintDraft(r = gb || save.run) {
  $('sets').innerHTML = sets(r.boons) || `<span class="tip">Three from one family switch on its bonus.</span>`; $('reroll').textContent = r.rolls ? `New cards (${r.rolls} left)` : 'No new cards left'; $('reroll').disabled = !r.rolls;
  $('cards').innerHTML = r.draft.map((k, i) => { const x = BOONS[k], F = FAMILIES[x.of], n = r.boons[k] || 0, c = owned(r.boons, x.of), deal = x.of === 'deal'; return `<li style="--n:${i}"><button data-k="${k}" class="${x.of}${x.rare ? ' rare' : ''}"><small class="of">${pic(x.of)}${F.name}${x.rare ? ', rare' : ''}</small><b>${x.name}</b><p>${x.about}</p>${deal ? `<p class="con">${x.con}</p>` : `<small class="set">${pips(c, 1)}${c === SET - 1 ? `<em>${F.bonus}</em>` : n ? `You have ${n} of ${x.max}` : c >= SET ? 'Bonus is on' : ''}</small>`}</button></li>`; }).join('');
}
$('reroll').onclick = () => { const r = gb || save.run; if (!r?.draft || !r.rolls) return; r.rolls--; r.draft = draw(r.boons, 3, r.draft, r.rare); audio.play('spray'); persist(); paintDraft(); if (pad.on) $('cards').querySelector('button').focus(); };
// ---- salvage: a won threat leaves three parts, and you keep one
function wreckage(n, trophy) {
  const T = top(n), l = [], take = (pass) => { const ok = (P, m, k) => m < T && !l.includes(k) && (n >= 3 || !P.proto) && pass(P); if (Object.keys(PARTS).some((k) => ok(PARTS[k], save.parts[k] || 0, k))) l.push(findPart(.15 + n * .1, downed, ok)); };
  if (trophy) take((P) => P.proto); while (l.length < 3) { const was = l.length; take(() => true); if (l.length === was) break; } return l.length ? { n, l } : null;
}
let after = null; function openSalvage(then) {
  after = then; const { n, l } = save.salvage; setState('draft'); $('draftT').textContent = 'Choose a part to keep'; $('reroll').hidden = true; $('sets').innerHTML = `<span class="tip">From the wrecks of threat ${n}. ${marks(n) > 1 ? `Every part goes up ${marks(n)} Marks at once.` : 'Higher threats leave better ones.'}</span>`;
  $('cards').innerHTML = l.map((k, i) => { const P = PARTS[k], had = save.parts[k] || 0, m = Math.min(top(n), had + marks(n)), t = partText(k, m); return `<li style="--n:${i}"><button data-k="${k}" class="${P.proto ? 'proto rare' : P.rare ? 'rare' : 'fly'}"><small class="of">${SLOTS[P.slot].name}${P.proto ? ', prototype' : P.rare ? ', rare' : ''}</small><b>${P.name}</b><div>${t.up.map((x) => `<p class="pros">${x}</p>`).join('')}${t.down.map((x) => `<p class="cons">${x}</p>`).join('')}</div><small class="set">${mk(m)}<em>${had ? `Yours is ${MARKS[had]}` : 'New'}</em></small></button></li>`; }).join('');
}
function keep(k) { const { n } = save.salvage; save.salvage = null; const f = gain(k, top(n), marks(n)); audio.play('buy'); after(f); }
$('cards').onclick = (e) => { const b = e.target.closest('button'), r = gb || save.run; if (b && save.salvage) return keep(b.dataset.k); if (!b || !r?.draft) return; const k = b.dataset.k, f = BOONS[k].of; r.boons[k] = (r.boons[k] || 0) + 1; if (k === 'plate') r.hull = Math.min(1, r.hull + .3); audio.play('buy'); if (f !== 'deal' && owned(r.boons, f) === SET) audio.play('star'); if (r.picks) r.picks--; r.draft = r.picks ? draw(r.boons) : null; persist(); if (gb) return takeOff(); openRun(); };
$('war').onclick = () => { asked = -1; audio.startAudio(); audio.play('tap'); immerse(); openRun(); };
$('runGo').onclick = () => { audio.play('tap'); if (!save.run) { newRun(); openRun(); } else { war = true; takeOff(); } };
$('runHangar').onclick = () => { audio.play('tap'); openHangar('run'); };
let sure = 0; $('runQuit').onclick = () => { if (performance.now() > sure) { sure = performance.now() + 3000; $('runQuit').textContent = 'Tap again to give up'; setTimeout(() => ($('runQuit').textContent = 'Give up this run'), 3000); return; } sure = 0; $('runQuit').textContent = 'Give up this run'; save.run = null; persist(); openRun(); };

// ---------------------------------------------------------------- the Great Battles page
const gOpen = (id) => (mode.free || !save.rank[id] ? 0 : Math.min(THREATS, (save.threat?.[id] || 0) + 1)), gRun = (id = GREAT[front].id) => (save.great?.id === id ? save.great : save.held?.[id] || null);   // a battle left half way waits in save.held while another is fought
async function openGreat(i = front) {
  const same = state === 'great'; war = false; gb = null; front = i; const G = GREAT[i], r = gRun(), m = act(G.id, r?.act || 0); if (!same || true) await cover(() => { game.loadPlace(m); game.menu(save.ship, save.weapon); setState('great'); }, m); audio.music('menu'); audio.prepare(); gThreat = r ? r.threat || 0 : Math.min(gThreat, gOpen(G.id)); paintGreat();
}
function paintGreat() {
  const G = GREAT[front], r = gRun(), o = gOpen(G.id), n = r ? r.threat || 0 : gThreat, P = PARTS[G.gift];
  $('fronts').innerHTML = GREAT.map((g, i) => { const k = save.rank[g.id] || 0, x = gRun(g.id); return `<li style="--n:${i};--c1:${g.col[0]};--c2:${g.col[1]};--c3:${g.col[2]}"><button data-i="${i}" class="${i === front ? 'sel' : ''}" aria-pressed="${i === front}"><b>${g.name}</b><small>${x ? `Act ${x.act + 1} of ${g.acts.length}` : k ? `Won${save.threat?.[g.id] ? `, threat ${save.threat[g.id]}` : ''}` : g.long}</small></button></li>`; }).join('');
  $('gW').textContent = G.where; $('gT').textContent = G.name; $('gP').textContent = n ? said(rules({ ...act(G.id, 0), stages: G.acts.flatMap((a) => a.stages) }, n)) : G.brief;
  $('gActs').innerHTML = G.acts.map((a, i) => `<li class="${r && i < r.act ? 'done' : i === (r?.act || 0) ? 'now' : ''}">${a.title}</li>`).join('');
  $('gG').innerHTML = mode.free ? '' : n ? `<span>Win: choose 1 of 3 ship parts, up to ${MARKS[top(n)]}</span><span>${gets(n)}</span>` : save.best[G.id] ? '' : `<span>First win: ${P.name}, a part found nowhere else${save.ships.includes('stormcrow') ? '' : ', and the Stormcrow'}</span>`;
  $('gTh').hidden = !o || !!r; $('gTh').innerHTML = keysOf5(o, n); $('gLv').hidden = !!r; const [t, c] = n ? fitFor(n) : [(G.acts[r?.act || 0].loan ? `A borrowed skimmer, then your ${kit()}` : kit()) + (r ? `. Checkpoint reached: act ${r.act + 1}` : ''), '']; $('gL').textContent = t; $('gL').className = c; $('gGo').textContent = r ? 'Carry on' : 'Fight'; $('gNew').hidden = !r; $('great').classList.toggle('hard', !!n); paintLevel(); if (r) $('gLv').hidden = true;
}
$('toGreat').onclick = () => { audio.startAudio(); audio.play('tap'); immerse(); const i = GREAT.findIndex((g) => g.id === save.great?.id); openGreat(i < 0 ? front : i); };
$('fronts').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; audio.play('tap'); openGreat(+b.dataset.i); };
$('gTh').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; gThreat = +b.dataset.n; audio.play('tap'); paintGreat(); if (pad.on) $('gTh').querySelector('.sel').focus(); };
$('gHangar').onclick = () => { audio.play('tap'); openHangar('great'); };
$('gNew').onclick = () => { audio.play('tap'); const id = GREAT[front].id; if (save.great?.id === id) save.great = null; if (save.held) delete save.held[id]; persist(); openGreat(); };
$('gGo').onclick = () => { audio.startAudio(); const G = GREAT[front]; gb = gRun(); if (save.great && save.great !== gb) (save.held ||= {})[save.great.id] = save.great; if (gb) { if (save.held) delete save.held[G.id]; save.great = gb; persist(); } else { gb = save.great = { id: G.id, great: true, act: 0, threat: gThreat, boons: {}, hull: 1, lives: save.shop.life || 0, score: 0, kills: 0, falls: 0, rolls: 2, draft: null }; persist(); } if (gb.draft) { audio.play('tap'); openCheckpoint(); } else takeOff(); };
// Between two acts: the battle is saved, the ship is patched, and you choose one upgrade.
function openCheckpoint() { const G = greatBy(gb.id); setState('draft'); $('reroll').hidden = false; $('draftT').textContent = `Act ${gb.act + 1} of ${G.acts.length}: ${G.acts[gb.act].title}`; paintDraft(gb); }
function checkpoint(n) { gb.act = n; gb.at = 0; gb.score = game.score + (gb.score || 0); gb.kills = (gb.kills || 0) + game.kills; gb.hull = Math.max(.6, Math.min(1, game.hull / game.hullMax + .35)); gb.draft = draw(gb.boons, 3, [], n === greatBy(gb.id).acts.length - 1); persist(); openCheckpoint(); }
function finishGreat() {
  ended = true; const G = greatBy(gb.id), win = game.result === 'win', m = mission(), n = gb.threat || 0, had = save.best[G.id], before = save.credits, fresh1 = win && n > (save.threat?.[G.id] || 0), record = win && game.score > (had || 0); let part = null, ship = false; const credits = game.credits + (win ? 600 : 0);
  save.credits += credits; save.flown = true; if (!win) { gb.falls++; gb.hull = Math.max(gb.hull, .85); }
  if (win) { save.best[G.id] = Math.max(had || 0, game.score); save.rank[G.id] = Math.max(save.rank[G.id] || 0, game.stars); if (fresh1) { (save.threat ||= {})[G.id] = n; save.credits += purse(n); } gained = n; if (!mode.free) { if (!save.ships.includes('stormcrow')) { save.ships.push('stormcrow'); ship = true; } if (n) { save.salvage = wreckage(n, game.trophy); if (save.salvage) save.salvage.l[0] = (save.parts[G.gift] || 0) < top(n) ? G.gift : save.salvage.l[0]; } if (!save.salvage) part = gain(G.gift, top(n), 1 + (n >= 3)); } save.great = null; } persist();
  const own = (game.result === 'down' ? '' : game.G?.fail?.[1] || m.fail?.[1]) || (game.result === 'fail' ? 'Your squadron can cover you: give them the order.' : game.result === 'down' ? 'Break missiles with decoys, and let your shield fill before you go back in.' : 'Speed up between targets, and order your squadron to attack yours.');
  $('endT').textContent = win ? 'Battle won' : game.result === 'fail' ? game.G?.fail?.[0] || m.fail?.[0] || 'The ship is lost' : game.result === 'down' ? (game.crashed ? 'You crashed' : 'Shot down') : 'Out of time';
  $('endP').textContent = win ? (ship ? 'The Stormcrow is yours. It waits in the hangar.' : fresh1 && n < THREATS ? `Threat ${n} beaten. Threat ${n + 1} is open.` : !had && !mode.free ? 'Threat 1 is open here: tougher enemies, better parts.' : record ? 'New best score.' : '') : `You are back at the checkpoint: act ${gb.act + 1}, ${G.acts[gb.act].title}. ${own}`;
  $('stars').hidden = !win; $('stars').innerHTML = [['Win the battle', win], ['Keep half of your hull', win && game.hull >= game.hullMax * .5], ['Never fall back to a checkpoint', win && !gb.falls]].map(([t, f], i) => `<li style="--n:${i}">${star(f)}${t}</li>`).join('');
  const row = (a, b, c = '') => `<dt class="${c}">${a}</dt><dd class="${c}">${b}</dd>`; $('tally').innerHTML = row('Destroyed', (gb.kills || 0) + game.kills) + row('Score', num(game.score), 'tot') + row('Credits', `+${num(credits + (fresh1 ? purse(n) : 0))}`, 'cr'); [...$('tally').children].forEach((e, i) => e.style.setProperty('--n', i >> 1)); countUp(document.querySelector('#tally dd.tot'), game.score, ''); countUp(document.querySelector('#tally dd.cr'), credits + (fresh1 ? purse(n) : 0), '+');
  if (win) for (let i = 0; i < game.stars; i++) setTimeout(() => state === 'end' && audio.play('star'), 700 + i * 380); showPart(part); Object.assign($('retry').dataset, { next: '', run: '', brief: '', great: win ? 1 : '' }); $('retry').textContent = save.salvage ? 'Choose a part' : win ? 'Great Battles' : 'Try again'; $('endHangar').textContent = part && !part.scrap ? 'Fit the part' : 'Hangar'; $('end').classList.toggle('won', win); $('end').classList.toggle('owed', !!save.salvage); if (win) gb = null; setState('end');
}

const huge = (m) => m.stages.some((s) => s.ships?.some((k) => ['dreadnought', 'titan', 'station', 'carrier'].includes(k)) || s.goal === 'ace' || s.on === 'crown' || s.boss);
function takeOff() {
  const m = mission(); audio.startAudio(); audio.play('tap'); immerse(); downed = new Set();
  return cover(() => { radio.reset(); setState('play'); for (const k in memo) delete memo[k]; $('banner').className = ''; paintView(); hud.size(W, H, box); hud.key = ''; const ride = m.loan || save.ship; game.start(m, ride, save.weapon, save.cannon, gb || (war ? save.run : null)); document.body.classList.toggle('solo', !game.allies.length); seat.warm(ride); $('missile').classList.toggle('cable', !!m.loan); $('missile').querySelector('em').textContent = m.loan ? 'Cable' : 'Seekers'; ended = false; $('rails').innerHTML = '<i></i>'.repeat(game.rails.length); $('say').className = ''; paintOrder(ORDERS.find((o) => o.id === game.order)); coach = 0; paintCoach(); audio.music(m.great && !m.land ? 'great' : huge(m) ? 'boss' : 'flight'); audio.prepare(); audio.warm(); audio.arm(ride, save.cannon); if (!save.flown && !m.loan) startCoach(); $('news').className = ''; notice(); setTimeout(tellRate, 6000); }, m);
}
function pause() { if (state === 'play' && !game.result) { settingsOnly = false; openPause(); audio.suspend(); } }
function openSetup(tab) { setState('setup'); paintLevel(); paintTab(tab); $('toKeys').hidden = !(desktop || pad.seen); $('toWipe').hidden = !settingsOnly; }
function openPause() { setState('pause'); const m = mission(); $('pauseP').textContent = gb ? `${greatBy(gb.id).name}, act ${gb.act + 1}: ${m.title}` : `${war ? 'Seven Jumps' : `Mission ${pick + 1}`}: ${m.title || m.name || ''}`.replace(/: $/, '') + (m.threat ? `, threat ${m.threat}` : ''); }
$('go').onclick = () => { audio.startAudio(); audio.play('tap'); immerse(); if (mode.free) return openMap(); openBrief(nextUp()); };
$('launch').onclick = $('again').onclick = takeOff;
$('retry').onclick = () => { if ($('retry').dataset.great && !save.salvage) { $('retry').dataset.great = ''; audio.play('tap'); return openGreat(); } if (gb && !save.salvage) return takeOff(); if (save.salvage) { audio.play('tap'); const run = $('retry').dataset.run; return openSalvage((f) => { showPart(f); $('end').classList.remove('owed'); $('retry').textContent = run ? 'New run' : gained < THREATS ? `Threat ${gained + 1}` : 'Fly again'; $('retry').dataset.brief = run ? '' : 1; $('endHangar').textContent = 'Fit the part'; setState('end'); }); } if (war || $('retry').dataset.run) { $('retry').dataset.run = ''; war = false; return openRun(); } if (save.salvage) return; if ($('retry').dataset.brief) { asked = -1; return openBrief(pick); } if ($('retry').dataset.next) openBrief(pick + 1); else takeOff(); };
$('pauseBtn').onclick = $('pauseBtn').onpointerup = pause;   // a tap right after a flick of the stick sends no click
$('toMap').onclick = () => { audio.startAudio(); audio.play('tap'); openMap(); };
$('toHangar').onclick = () => { audio.startAudio(); audio.play('tap'); openHangar('menu'); };
$('briefHangar').onclick = () => { audio.play('tap'); openHangar('brief'); };
$('endHangar').onclick = () => { audio.play('tap'); game.menu(save.ship, save.weapon); audio.music('menu'); openHangar('menu', $('found').hidden ? '' : 'part'); };
for (const b of document.querySelectorAll('.back')) b.onclick = () => { audio.play('tap'); if (state === 'keys') { hush(); openSetup(); } else if (state === 'wipe') openSetup(); else if (state === 'setup') settingsOnly ? setState('menu') : openPause(); else if (state === 'paint') leavePaint(); else if (state === 'hangar' && backTo === 'brief') openBrief(pick); else if (state === 'hangar' && backTo === 'run') openRun(); else if (state === 'hangar' && backTo === 'great') openGreat(); else goMenu(); };
$('opt').onclick = () => { audio.startAudio(); audio.play('tap'); settingsOnly = true; openSetup('fly'); };
$('toSet').onclick = () => { audio.play('tap'); openSetup('fly'); };
$('resume').onclick = () => { audio.resume(); setState('play'); immerse(); };
$('quit').onclick = $('home').onclick = () => { audio.resume(); audio.play('tap'); radio.clear(); goMenu(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); audio.suspend(); } else if (!halted()) audio.resume(); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && matchMedia('(pointer:coarse)').matches && !matchMedia('(display-mode: fullscreen)').matches) pause(); });
addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') state === 'pause' ? $('resume').click() : state === 'setup' ? $('setDone').click() : state === 'keys' ? $('keysDone').click() : state === 'wipe' ? $('wipeNo').click() : pause(); });
function toggleView() { if (game.result || game.dead) return; settings.cockpit = !settings.cockpit; saveSettings(); $('sCock').checked = settings.cockpit; paintView(); audio.play('tap'); }
const paintView = () => { $('viewBtn').classList.toggle('on', settings.cockpit); document.body.classList.toggle('seat', settings.cockpit); }; paintView();
$('viewBtn').onpointerdown = (e) => { e.preventDefault(); toggleView(); };
addEventListener('keydown', (e) => { if (e.code === 'KeyV' && !e.repeat && state === 'play') toggleView(); });
const skip = () => { if (state === 'play' && game.cine) game.cut(); }; addEventListener('pointerdown', skip, true); addEventListener('keydown', (e) => { if (!e.repeat && e.code !== 'Escape' && e.code !== 'KeyP') skip(); });
// Difficulty sits in Settings, on every briefing and on the Seven Jumps page.
const LVL = [...document.querySelectorAll('.lvl')]; for (const e of LVL) { e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'Difficulty'); e.insertAdjacentHTML('afterbegin', '<span>Difficulty</span>' + ['easy', 'normal', 'ace'].map((l) => `<button data-l="${l}">${LEVELS[l].name}</button>`).join('')); e.onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; settings.level = b.dataset.l; saveSettings(); audio.play('tap'); paintLevel(); }; }
const SPEED = { throttle: 'Hold to speed up or slow down. Let go and the ship carries its speed.', meter: 'Boost drains a meter that refills. Let go and the ship returns to cruise at once.' };
const paintLevel = (about) => {
  for (const e of LVL) { e.hidden = mode.free; for (const b of e.querySelectorAll('button')) { b.classList.toggle('sel', b.dataset.l === settings.level); b.setAttribute('aria-pressed', b.dataset.l === settings.level); } if (e.querySelector('p')) e.querySelector('p').textContent = LEVELS[settings.level].about; }
  for (const b of $('speed').querySelectorAll('button')) { b.classList.toggle('sel', b.dataset.s === settings.speed); b.setAttribute('aria-pressed', b.dataset.s === settings.speed); }
  for (const b of $('fps').querySelectorAll('button')) { b.classList.toggle('sel', +b.dataset.f === settings.fps); b.setAttribute('aria-pressed', +b.dataset.f === settings.fps); }
  paintAbout(about);
};
// Settings come in four short pages.
let tab = 'fly'; function paintTab(t = tab) { tab = t; $('setup').dataset.t = t; for (const b of $('stabs').children) { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-pressed', b.dataset.tab === t); } for (const e of document.querySelectorAll('#opts>[data-p]')) e.hidden = e.dataset.p !== t; paintAbout(); }
const paintAbout = (t) => { $('aboutP').textContent = t || (tab === 'fly' ? (mode.free ? SPEED[settings.speed] : LEVELS[settings.level].about + (state === 'setup' && !settingsOnly ? ' Starts with your next flight.' : '')) : tab === 'pic' ? (given() < pace.limit * .9 && pace.screen >= pace.limit ? aboutRate(desktop) : lit().about) : tab === 'upd' ? `${settings.selfup ? 'New versions install by themselves.' : 'The game stays as it is until you choose to update on the main menu.'} This is version ${update.version}.` : ''); };
$('stabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { audio.play('tap'); paintTab(b.dataset.tab); } };
// The three lights. Choosing one rebuilds the space around you in place, also in the middle of a battle.
if (!LOOKS[settings.light]) settings.light = 'glow'; $('light').insertAdjacentHTML('beforeend', Object.entries(LOOKS).map(([k, l]) => `<button data-v="${k}">${l.name}</button>`).join(''));
const paintLight = () => { for (const b of $('light').querySelectorAll('button')) { b.classList.toggle('sel', b.dataset.v === settings.light); b.setAttribute('aria-pressed', b.dataset.v === settings.light); } };
const wearLight = () => { const K = lit(); post.wear(K); fx.wear(K); }; paintLight();
$('light').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.dataset.v === settings.light) return; settings.light = b.dataset.v; saveSettings(); audio.play('tap'); paintLight(); paintAbout(lit().about); wearLight(); game.relook(); render(0); };
if (!RATES.includes(settings.fps)) settings.fps = 120; pace.limit = settings.fps; $('fps').insertAdjacentHTML('beforeend', RATES.map((n) => `<button data-f="${n}">${n}</button>`).join(''));
$('fps').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; pace.limit = settings.fps = +b.dataset.f; steady(); saveSettings(); audio.play('tap'); paintLevel(aboutRate(desktop)); };
$('speed').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; settings.speed = b.dataset.s; document.body.classList.toggle('gas', b.dataset.s === 'throttle'); saveSettings(); audio.play('tap'); paintLevel(SPEED[settings.speed]); }; paintLevel();

// ---- controller layout: every action on any button, two buttons each
let waitT = 0; const HELP = () => 'Choose a slot, then press the button you want there. Menus always use A and B.';
const chip = (b) => (b === null ? '<i class="no">None</i>' : `<i>${nameOf(b)}</i>`), word = (k) => ACTIONS[k][0].split(',')[0];
function openKeys() { setState('keys'); $('keysP').textContent = HELP(); paintBinds(); }
const OTHER = { gas: 'Throttle', look: 'Looks around', keys: 'Four buttons' };
function paintBinds(...hot) {
  const row = (n, k, l, i) => `<div style="--n:${i}"><span>${n}</span>${l}</div>`;
  $('binds').innerHTML = Object.entries(ACTIONS).map(([k, [n]], i) => row(n, k, layout.keys[k].map((b, j) => `<button data-k="${k}" data-i="${j}" class="${hot.includes(k) ? 'new' : ''}" aria-label="${n}, ${j ? 'second' : 'first'} button: ${nameOf(b) || 'none'}">${chip(b)}</button>`).join(''), i)).join('')
    + row('Steer with', 'steer', `<button data-k="steer" class="wide"><i>${layout.steer === 'l' ? 'Left stick' : 'Right stick'}</i></button>`, 17) + row('Other stick', 'look', `<button data-k="look" class="wide"><i>${OTHER[layout.other]}</i></button>`, 18); paintKeys();
}
function hush() { listen(null); clearTimeout(waitT); }
$('binds').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; const { k, i } = b.dataset; hush(); audio.play('tap');
  if (k === 'steer' || k === 'look') { setSticks(k === 'steer' ? { steer: layout.steer === 'l' ? 'r' : 'l' } : { other: { gas: 'look', look: 'keys', keys: 'gas' }[layout.other] }); $('keysP').textContent = layout.other !== 'keys' ? HELP() : `The ${layout.steer === 'l' ? 'right' : 'left'} stick now works as four extra buttons.`; return paintBinds(k); }
  paintBinds(); const at = $('binds').querySelector(`[data-k=${k}][data-i="${i}"]`); at.classList.add('wait'); at.innerHTML = '<i>Press</i>'; at.focus({ preventScroll: true }); $('keysP').textContent = `Press the new button for: ${word(k)}. Wait to keep it as it is.`;
  const done = (t) => { hush(); $('keysP').textContent = t || HELP(); }; waitT = setTimeout(() => { done(); paintBinds(); }, 6000);
  listen((n) => { const r = bind(k, +i, n); audio.play(r ? 'buy' : 'no'); done(!r ? 'Pause always needs a button.' : r.lost ? `${word(r.k)} has no button now.` : r.k ? `${word(k)} and ${word(r.k)} traded buttons.` : `${word(k)} is on ${nameOf(n)}.`); paintBinds(k, r.k); }, !pad.on);
};
$('toKeys').onclick = () => { audio.play('tap'); openKeys(); };
$('keysReset').onclick = () => { hush(); resetLayout(); audio.play('buy'); $('keysP').textContent = 'Every button is back where it was.'; paintBinds(...Object.keys(ACTIONS)); };
const clearKey = (e) => { const { k, i } = e?.dataset || {}; if (!ACTIONS[k]) return; const r = bind(k, +i, null); audio.play(r ? 'tap' : 'no'); $('keysP').textContent = r ? keysOf(k).length ? HELP() : `${word(k)} has no button now.` : 'Pause always needs a button.'; paintBinds(k); };
function litKeys() { for (const b of $('binds').querySelectorAll('[data-i]')) b.classList.toggle('lit', holding(layout.keys[b.dataset.k][b.dataset.i])); }
// the prompts in flight follow the layout
const CROSS = { 12: 'u', 13: 'd', 14: 'l', 15: 'r' }, OWORD = { attack: 'Attack mine', split: 'Free fire', cover: 'Cover me', form: 'Form up' };
function paintKeys() {
  for (const [id, k] of [['missile', 'missile'], ['special', 'special'], ['flare', 'flare'], ['skill', 'skill'], ['target', 'next'], ['fire', 'fire'], ['thr', 'boost']]) $(id).dataset.b = keyName(k); document.querySelector('#opts em').textContent = keyName('view');
  const at = Object.keys(OWORD).map((k) => [k, keysOf(k).find((b) => CROSS[b])]), cross = at.every(([, b]) => b); $('dpad').classList.toggle('list', !cross);
  $('dpad').innerHTML = at.map(([k, b]) => `<b data-o="${k}" class="${cross ? CROSS[b] : ''}">${cross ? '' : `<i>${keyName(k) || 'None'}</i>`}${OWORD[k]}</b>`).join('') + (cross ? '<svg viewBox="0 0 60 60"><path d="M21 3h18v18h18v18H39v18H21V39H3V21h18z"/></svg>' : ''); for (const e of $('dpad').children) e.classList.toggle('sel', e.dataset.o === game.order);
}
// ---------------------------------------------------------------- radio: subtitles, see radio.js
const radio = makeRadio({ game, box: $('radio'), sound: audio.radio });
const applySet = () => { for (const k of ['sound', 'music', 'fx', 'song']) audio.prefs[k] = settings[k]; audio.applyPrefs(); if (radio.on !== settings.chat) { radio.on = settings.chat; radio.clear(); } };
for (const [id, k] of [['sSound', 'sound'], ['sMusic', 'music'], ['sChat', 'chat'], ['sBuzz', 'buzz'], ['sShake', 'shake'], ['sPull', 'pull'], ['sHelp', 'help'], ['sCock', 'cockpit']]) { $(id).checked = settings[k]; $(id).onchange = (e) => { settings[k] = e.target.checked; saveSettings(); applySet(); paintView(); }; }
$('sAuto').checked = settings.selfup; $('sAuto').onchange = (e) => { settings.selfup = e.target.checked; saveSettings(); audio.play('tap'); setAuto(); paintAbout(); };
$('sGun').checked = auto(); $('sGun').onchange = (e) => { settings[gunKey()] = e.target.checked; saveSettings(); document.body.classList.toggle('manual', !auto()); };
for (const [id, k] of [['sSens', 'sens'], ['sBright', 'bright'], ['sFx', 'fx'], ['sSong', 'song']]) { $(id).value = settings[k]; $(id).oninput = (e) => { settings[k] = +e.target.value; saveSettings(); if (k === 'bright' && halted()) render(0); if (k === 'fx' || k === 'song') { applySet(); if (k === 'fx') audio.play('boom', .5); } }; } applySet();

// ---- orders to the squadron: time slows down while the list is open
function closeOrders() { $('orders').hidden = true; $('orderBtn').classList.remove('on'); game.menuSlow = false; }
$('orderBtn').onpointerdown = (e) => { e.preventDefault(); if (!$('orders').hidden) return closeOrders(); audio.play('tap'); $('orders').innerHTML = ORDERS.map((o, i) => `<button data-o="${o.id}" class="${game.order === o.id ? 'sel' : ''}" style="animation-delay:${i * 30}ms">${o.name}</button>`).join(''); $('orders').hidden = false; $('orderBtn').classList.add('on'); game.menuSlow = true; };
const squad = (o) => `Squadron: ${o.name.toLowerCase()}`;
let fade = 0; const show = () => { clearTimeout(fade); for (const id of ['wingT', 'dpad']) $(id).classList.add('on'); fade = setTimeout(() => { for (const id of ['wingT', 'dpad']) $(id).classList.remove('on'); }, 5000); };   // the squadron's orders show for a moment, then make way
const paintOrder = (o) => { show(); $('wingT').textContent = squad(o); for (const e of $('dpad').children) e.classList?.toggle('sel', e.dataset.o === o.id); };
const give = (id) => { closeOrders(); if (state === 'play' && !game.result && game.allies.length) game.setOrder(id); };
$('orders').onpointerdown = (e) => { e.preventDefault(); const b = e.target.closest('button'); if (b) give(b.dataset.o); };
addEventListener('keydown', (e) => { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (i >= 0 && state === 'play') give(ORDERS[i].id); });
let hush2 = 0;   // while a banner is up, small notes keep quiet
function say(text, cls = '', t = 1.6) { if (performance.now() < hush2) return; const s = $('say'); s.className = ''; void s.offsetWidth; s.textContent = text; s.className = `on ${cls}`; sayT = t; }
function banner(small, big, cls = '') { const b = $('banner'); b.className = ''; void b.offsetWidth; b.firstChild.textContent = small; b.lastChild.textContent = big; b.style.setProperty('--fit', Math.min(1, 25 / big.length).toFixed(2)); b.className = `on ${cls}`; hush2 = performance.now() + 2200; $('say').className = ''; }
const SHIPWORD = (s) => ({ dreadnought: 'Dreadnought', frigate: 'Frigate', corvette: 'Corvette', carrier: 'Carrier', titan: 'Nightfall', station: 'The Snuffer', hulk: 'Raider hulk' })[s?.kind] || '';
game.onEvent = (k, d, now) => {
  if (k === 'radio') radio.push(d, now);
  if (k === 'chat') radio.chat(d, now);
  if (k === 'wave') banner(d.of > 1 ? `Stage ${d.n} of ${d.of}` : 'Your orders', d.text);
  if (k === 'phase' && d.text) { banner(SHIPWORD(d.ship), d.text, d.dying ? 'dying' : d.core ? 'core' : ''); }
  if (k === 'note' || k === 'nolock') say(d, '', 1.3);
  if (k === 'skill') say(d, '', 1.1);
  if (k === 'hit') say(now === 'shield down' ? 'Shield down' : 'Hit', '', .8);
  if (k === 'miss') say('Missed', '', .8);
  if (k === 'order') paintOrder(d);
  if (k === 'kill') { downed.add(d.name.replace('Elite ', '')); if (d.big) banner(`+${num(d.pts)}`, `${d.name} ${d.fate || 'destroyed'}`, 'core'); else say(`${d.name} destroyed +${num(d.pts)}${d.how ? `, ${d.how.toLowerCase()}` : ''}${d.combo > 1 ? ` (x${d.combo})` : ''}`, 'kill', 1.4); }
  if (k === 'act') { const G = greatBy(gb.id); if (game.mission.win) radio.push(game.mission.win, true); banner('Checkpoint', `Act ${d} of ${G.acts.length} won`, 'core'); audio.play('star'); }
  if (k === 'end') audio.music(d === 'win' ? 'win' : 'lose', false);
  if (k === 'film') { document.body.classList.toggle('cine', d); if (d) { closeOrders(); $('skip').textContent = pad.on ? 'Any button skips' : matchMedia('(pointer:coarse)').matches ? 'Tap to skip' : 'Any key skips'; } }
  if (k === 'half' && gb) { gb.at = game.run.at; persist(); say('Checkpoint saved', '', 2.2); }
};
function countUp(el, to, pre) { const t0 = performance.now() + 500, run = (t) => { if (!el.isConnected) return; const k = Math.min(1, Math.max(0, (t - t0) / 900)); el.textContent = pre + num(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(run); }; run(t0); }
// What a won battle leaves behind: a ship part. The story gives a certain one the first time, everything else is luck, and big ships always leave something.
let gained = 0;
function loot(m, first, last) {
  const n = m.threat || 0; if (n && !mode.free && (!war || last)) { save.salvage = wreckage(n, game.trophy); if (save.salvage) return null; save.credits += 1500 * n; return null; }
  if (mode.free) return null; if (first && m.gift) return gain(m.gift); if (m.stages.some((s) => s.goal === 'escort')) downed.add('Marigold');
  const sure = war && (m.prize === 'part' || last || m.stages.some((s) => s.goal === 'ship')); return sure || Math.random() < (war ? .5 : .45) ? gain(findPart(last && war ? 9 : huge(m) ? .3 : .08, downed, (P, m) => !P.proto || n >= 3), top(n), marks(n)) : null;
}
function showPart(f) {
  const e = $('found'); e.hidden = !f; if (!f) return; const P = PARTS[f.id], t = partText(f.id, f.mark), list = f.scrap ? '' : [...t.up.map((x) => `<p class="pros">${x}</p>`), ...t.down.map((x) => `<p class="cons">${x}</p>`)].join(''); e.className = P.rare ? 'rare' : ''; if (!f.scrap) fresh.add(f.id);
  e.innerHTML = `<small>${f.scrap ? `You have the best one, so it was sold for ${num(f.scrap)}` : f.fresh ? `Ship part found: ${SLOTS[P.slot].name.toLowerCase()}` : 'The same part again, so yours got better'}</small><b>${P.name}, ${MARKS[f.mark]}</b>${list}`; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; setTimeout(() => state === 'end' && audio.play('part'), 1200);
}
function finish() {
  if (gb && game.result === 'win' && gb.act < greatBy(gb.id).acts.length - 1) { ended = true; return checkpoint(gb.act + 1); } if (gb) return finishGreat();   ended = true; const r = game.result, win = r === 'win', m = mission(), run = war ? save.run : null, had = save.best[m.id], first = !run && win && pick === save.stage, record = !run && game.score > (had || 0), before = save.credits;
  save.credits += game.credits; save.flown = true; if (win && !run) { save.best[m.id] = Math.max(had || 0, game.score); save.rank[m.id] = Math.max(save.rank[m.id] || 0, game.stars); if (first) save.stage++; }
  const n = m.threat || 0, fresh1 = win && !run && n > beaten(), prize = fresh1 ? purse(n) : 0, opens = win && !run && !mode.free && (n ? fresh1 && n < THREATS : !had); if (fresh1) { (save.threat ||= {})[m.id] = n; save.credits += prize; } if (win) gained = n;
  const last = run ? run.step === RUN_LEN - 1 : pick === MISSIONS.length - 1; let over = false; const part = win ? loot(m, !run && !had, last) : null;
  if (run) { save.far = Math.max(save.far, run.step + 1); if (win && !last) { run.step++; run.hull = Math.min(1, game.hull / game.hullMax + .25); const z = m.prize; run.rare = z === 'rare'; run.picks = z === 'two' ? 2 : 0; if (z === 'fix') run.hull = 1; if (z === 'rolls') run.rolls += 2; run.draft = draw(run.boons, 3, [], run.rare); run.seen = [m.place, ...(run.seen || [])].slice(0, 3); run.done = [m.kind, ...(run.done || [])].slice(0, 4); run.routes = routes(run.step, run.seen, run.done); } else { over = true; if (win) { save.wars++; save.jumps = Math.max(save.jumps || 0, Math.min(THREATS, n + 1)); } save.run = null; } } persist();
  $('endT').textContent = win ? (last ? (run ? 'Seven for seven' : 'Lanterns lit') : run ? 'Battle won' : 'Mission complete') : m.fail && r !== 'down' ? m.fail[0] : r === 'fail' ? game.G?.goal === 'escort' ? 'The Marigold is gone' : 'The Hearth is gone' : r === 'time' ? 'Out of time' : game.crashed ? 'You crashed' : 'Shot down';
  const now = [[SHIPS, save.ships], [CANNONS, save.cannons], [WEAPONS, save.weapons]].flatMap(([set, l]) => Object.entries(set).filter(([id]) => !l.includes(id)).map(([, x]) => x)).filter((x) => x.cost <= save.credits && x.cost > before);
  const lost = m.fail && r !== 'down' ? m.fail[1] : r === 'fail' ? 'Shoot the ones that go for the big ship first, and order your squadron to cover.' : r === 'time' ? 'Speed up between targets, and order your squadron to attack yours.' : game.crashed ? settings.help ? 'Slow down before you dive at a big ship.' : 'Turn on Collision help in Settings, or slow down before you dive.' : 'Keep turning, break missiles with decoys, and let your shield fill before you go back in.';
  $('endP').textContent = now.length && !opens && !fresh1 && !(run && win && last) ? `You can now afford ${new Intl.ListFormat('en').format(now.slice(0, 3).map((x) => x.name.replaceAll('-', '\u2011')))} in the hangar.` : over && !win ? `The run ends at jump ${run.step + 1} of ${RUN_LEN}. ${lost}` : win ? (last && first ? 'The Dominion is finished. Now try Seven Jumps, a run that is different every time.' : run && !last ? 'Pick an upgrade, then choose where to jump next.' : run ? n < THREATS ? `Threat ${n + 1} is open for your next run.` : 'Nothing out there is harder than that.' : opens ? n ? `Threat ${n} beaten. Threat ${n + 1} is open.` : 'Threat 1 is open here: tougher enemies, better parts.' : fresh1 ? 'Threat 5 beaten. Nothing out there is harder.' : record ? 'New best score.' : '') : lost;
  const own2 = ['hold', 'escort'].includes(game.G?.goal); $('stars').hidden = !!run; $('stars').innerHTML = [['Finish the mission', win], ['Keep most of your hull', win && game.hull >= game.hullMax * .6], [`Leave ${Math.round(game.timeMax * .3)} seconds on the clock`, win && (own2 || game.time >= game.timeMax * .3)]].map(([t, f], i) => `<li style="--n:${i}">${star(f)}${t}</li>`).join('');
  const row = (a, b, c = '') => `<dt class="${c}">${a}</dt><dd class="${c}">${b}</dd>`;
  $('tally').innerHTML = row('Destroyed', game.kills) + (win ? row('Time bonus', `+${num(game.bonus.time)}`) + row('Hull bonus', `+${num(game.bonus.hull)}`) : '') + row('Score', num(game.score), 'tot') + row('Credits', `+${num(game.credits + prize)}`, 'cr');
  [...$('tally').children].forEach((e, i) => e.style.setProperty('--n', i >> 1)); countUp(document.querySelector('#tally dd.tot'), game.score, ''); countUp(document.querySelector('#tally dd.cr'), game.credits + prize, '+'); if (!run) for (let i = 0; i < game.stars && win; i++) setTimeout(() => state === 'end' && audio.play('star'), 700 + i * 380); showPart(part);
  const next = !run && win && !last; $('retry').textContent = run ? (over ? 'New run' : 'Choose an upgrade') : next ? 'Next mission' : 'Fly again'; $('retry').dataset.next = next ? 1 : ''; $('retry').dataset.run = run ? 1 : ''; $('retry').dataset.great = ''; $('endHangar').textContent = part && !part.scrap ? 'Fit the part' : 'Hangar'; $('end').classList.toggle('won', win); $('retry').dataset.brief = ''; $('end').classList.toggle('owed', !!save.salvage); if (save.salvage) $('retry').textContent = 'Choose a part'; else if (n && win && !run && n < THREATS) { $('retry').textContent = `Threat ${n + 1}`; $('retry').dataset.next = ''; $('retry').dataset.brief = 1; } setState('end');
}
// First flight only: one hint at a time, each cleared by doing it.
const P = (a, b) => (pad.on ? a : b), K = (k) => keyName(k) || 'its button', side = (o) => ((layout.steer === 'l') !== !!o ? 'left' : 'right'), gas = () => settings.speed === 'throttle';
const STEPS = [['l', () => P(`Turn with the ${side()} stick`, 'Drag sideways to turn'), () => Math.abs(input.x) > .5], ['l', () => settings.pull ? P('Pull back to climb, push forward to dive', 'Pull down to climb, push up to dive') : P('Push forward to climb, pull back to dive', 'Push up to climb, pull down to dive'), () => Math.abs(input.y) > .5],
  ['f', () => (auto() ? 'Aim at the circle ahead of an enemy. Your lasers fire by themselves when you are close to it' : `Aim at the circle ahead of an enemy and hold ${pad.on ? K('fire') : 'fire'}${pad.on ? `. ${K('zoom')} aims closer` : ''}`), () => game.heat > .15], ['f', () => P(`A yellow ring marks your target. Hold it in view until it turns red, then press ${K('missile')}`, 'A yellow ring marks your target. Hold it in view until it turns red, then launch'), () => game.missiles.some((m) => m.on && m.who === 'me')],
  ['b', () => gas() ? P(layout.other === 'gas' ? `Push the ${side(1)} stick up for more throttle, down for less. ${K('boost')} boosts` : `Hold ${K('up')} to speed up, ${K('brake')} to slow down`, 'Push up to speed up, down to slow down') : P(`Hold ${K('boost')} to boost, ${layout.other === 'gas' ? `the ${side(1)} stick down` : K('brake')} to brake`, 'Top half boosts, bottom half brakes'), () => input.boost || input.brake], ['b', () => P(`${layout.other === 'gas' ? `Hold the ${side(1)} stick down` : `Hold ${K('brake')}`} while you turn hard to swing the tail round`, 'Hold the brake while you turn hard to swing the tail round'), () => game.drift > .5],
  ['x', () => P(`Press ${K('skill')} for ${SKILLS[game.J.skill].name.toLowerCase()}, the trick of this ship`, `The blue bolt is the trick of this ship: ${SKILLS[game.J.skill].name.toLowerCase()}`), () => game.skillT > 0], ['x', () => P(`Press ${K('flare')} to drop decoys when a missile is on you`, 'Drop decoys when a missile is on you'), () => game.flareT > 0]];
function startCoach() { coach = 1; paintCoach(); }
function paintCoach() { const s = STEPS[coach - 1]; $('coach').innerHTML = s ? `<span class="${s[0]}">${s[1]()}</span>` : ''; if (!s) coach = 0; }

// ---------------------------------------------------------------- HUD values: write to the DOM only when they change
const memo = {}; const set = (k, v, fn) => { if (memo[k] !== v) { memo[k] = v; fn(v); } };
const hull = $('hull'), spRing = document.querySelector('#special .ring'), flRing = document.querySelector('#flare .ring'), skRing = document.querySelector('#skill .ring'), clock = (v) => `${(v / 60) | 0}:${String(v % 60).padStart(2, '0')}`;
function paintHud() {
  set('score', game.score, (v) => { $('score').textContent = num(v); if (v) $('score').animate([{ transform: 'scale(1.35)', color: '#ffb648' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); });
  const L = game.result ? null : game.left(); set('time', L?.clock !== undefined ? Math.max(0, Math.ceil(L.clock)) : game.D.free ? -1 : Math.ceil(game.time), (v) => { $('time').hidden = v < 0; $('time').textContent = clock(Math.max(0, v)); $('time').classList.toggle('low', L?.clock === undefined && v <= 20); });
  set('left', !L?.text ? '' : L.text + (L.of ? `  ${L.n} of ${L.of}` : L.left ? `, ${L.left} left` : ''), (v) => ($('left').textContent = v)); set('goalOn', L?.k !== undefined, (v) => ($('goal').hidden = !v)); if (L?.k !== undefined) { set('goalK', Math.round(L.k * 100) / 100, (v) => ($('goal').firstChild.style.transform = `scaleX(${v})`)); set('goalO', !!L.ours, (v) => $('goal').classList.toggle('ours', v)); } set('goalT', L?.k !== undefined && L.name || '', (v) => { $('goalT').hidden = !v; $('goalT').textContent = v; });
  set('steps', L?.step ?? -1, (v) => { $('steps').hidden = v < 0; if (v >= 0) $('steps').innerHTML = [0, 1, 2].map((i) => `<i class="${i < v ? 'on' : i === v ? 'now' : ''}"></i>`).join(''); });
  set('hull', Math.round(game.hull / game.hullMax * 100), (v) => { for (const e of hull.children) e.style.transform = `scaleX(${v / 100})`; hull.classList.toggle('low', v < 35); }); set('sh', game.shMax ? Math.round(game.sh / game.shMax * 100) : -1, (v) => { $('shield').className = v < 0 ? 'none' : v ? '' : 'out'; $('shield').firstChild.style.transform = `scaleX(${Math.max(0, v) / 100})`; });
  if (game.skims) set('msl', game.tow ? 'tow' : '', (v) => { $('mslN').textContent = ''; $('missile').classList.toggle('none', !v); }); else set('msl', game.D.free ? '∞' : game.msl, (v) => { $('mslN').textContent = v; $('missile').classList.toggle('none', !v); });
  game.rails.forEach((r, i) => set('rail' + i, Math.round(r * 20) / 20, (v) => $('rails').children[i]?.style.setProperty('--k', v)));
  set('spName', game.W.name, (v) => ($('spName').textContent = v)); set('sp', game.D.free ? '∞' : game.sp, (v) => { $('spN').textContent = v; $('special').style.opacity = v ? 1 : .45; }); set('spT', Math.round(game.spT * 50) * 2, (v) => (spRing.style.strokeDashoffset = 100 - v));
  set('fl', Math.ceil(game.flareWait), (v) => { $('flN').textContent = v || ''; $('flare').classList.toggle('off', v > 0); }); set('flT', Math.round((1 - game.flareWait / game.flareMax) * 50) * 2, (v) => (flRing.style.strokeDashoffset = 100 - v)); set('flHot', game.incoming && game.flareWait <= 0, (v) => $('flare').classList.toggle('hot', v));
  set('skName', game.K.name, (v) => ($('skName').textContent = v)); set('skOn', game.skillOn > 0, (v) => $('skill').classList.toggle('live', v)); set('sk', Math.ceil(game.skillT), (v) => { $('skN').textContent = v || ''; const e = $('skill'); e.classList.toggle('off', v > 0); e.classList.toggle('back', !v); }); set('skT', Math.round((1 - game.skillT / game.skillMax) * 50) * 2, (v) => (skRing.style.strokeDashoffset = 100 - v));
  set('lock', game.skims ? !!game.G?.go : game.locked && game.rails.some((r) => r >= 1), (v) => $('missile').classList.toggle('ready', v));
  set('boost', Math.round((settings.speed === 'throttle' && game.boost > .995 ? Math.min(1, game.boosting) - game.braking * 1.6 : game.boost) * 50) / 50, (v) => { $('fuel').style.transform = `scaleY(${Math.min(1, Math.abs(v))})`; $('fuel').classList.toggle('neg', v < 0); });
  set('blk', game.boostLock, (v) => $('thr').classList.toggle('empty', v));
  set('alarm', game.result ? '' : game.incoming ? 'Missile' : game.out > .02 ? 'Turn back' : game.over ? 'Lasers overheated' : game.help > .55 && settings.help ? 'Steering clear' : '', (v) => { if (v) $('alarm').textContent = v; $('alarm').className = v ? `on ${['Steering clear', 'Lasers overheated'].includes(v) ? 'soft' : ''}` : ''; });
}
function mood(dt) {   // the edges of the picture: red when hurt, and light that bends when you go very fast
  const u = post.last.uniforms, on = state === 'play'; u.fade.value = on ? Math.max(game.flash, game.hull < game.hullMax * .3 && !game.dead && !game.result ? .35 + .18 * Math.sin(game.t * 6) : 0) : 0; const w = on && !calm ? Math.max(0, game.boosting - .35) * (game.inside ? .25 : .6) : 0; u.warp.value += (w - u.warp.value) * Math.min(1, dt * 5);
}
initInput({ pad: $('pad'), stick: $('stick'), knob: $('knob'), fire: $('fire'), missile: $('missile'), special: $('special'), target: $('target'), thr: $('thr'), flare: $('flare'), skill: $('skill') });

// ---------------------------------------------------------------- controller
const cap = (k, t) => `<span><i>${k}</i>${t}</span>`, LEGEND = { menu: [['A', 'Select']], map: [['A', 'Select'], ['B', 'Back']], brief: [['A', 'Select'], ['B', 'Back']], great: [['A', 'Select'], ['B', 'Back']], hangar: [['A', 'Buy or use'], ['Y', 'Paint'], ['L1', ''], ['R1', 'Switch tab'], ['B', 'Back']], paint: [['A', 'Choose'], ['R', 'Turn the ship'], ['X', 'Surprise me'], ['L1', ''], ['R1', 'Switch tab'], ['B', 'Done']], run: [['A', 'Select'], ['B', 'Back']], draft: [['A', 'Choose']], wipe: [['A', 'Select'], ['B', 'Keep my progress']], keys: [['A', 'Change'], ['X', 'Clear'], ['Y', 'Reset to default'], ['B', 'Done']], pause: [['A', 'Select'], ['B', 'Resume']], setup: [['A', 'Change'], ['L1', ''], ['R1', 'Switch tab'], ['B', 'Done']], end: [['A', 'Select']] };
function paintLegend() { const l = LEGEND[state], none = desktop && !pad.seen && performance.now() > 3000; $('legend').hidden = !l || !(pad.on || none); $('legend').innerHTML = !l ? '' : pad.on && !none ? l.map(([k, t]) => cap(k, t)).join('') : none ? '<span>Press any button. If nothing happens, choose a Gamepad layout for Red Nova in Steam.</span>' : ''; }
initPad({ state: () => state, skip, pause, view: toggleView, order: give, tap: () => audio.play('tap'), wake: audio.startAudio, clearKey, changed: () => { hud.size(W, H, box); hud.key = ''; $('sGun').checked = $('fire').hidden = auto(); document.body.classList.toggle('manual', !auto()); paintLegend(); $('toKeys').hidden = !(desktop || pad.seen); if (coach) paintCoach(); } }); paintKeys();
initUpdate({ desktop, inFlight: () => state === 'play', before: () => { audio.play('buy'); persist(); } });
// Reset progress: a screen of its own that says what goes and what stays, with the safe answer first.
$('toWipe').onclick = () => {
  audio.play('tap'); const s = save, won = Object.keys(s.best).length, up = Object.values(s.shop).reduce((a, n) => a + n, 0), n = (k, one, many) => `${num(k)} ${k === 1 ? one : many}`;
  $('wipeP').textContent = mode.free ? 'This starts Free Play over. Your normal progress is not touched.' : 'This cannot be undone. You will lose:';
  $('wipeL').innerHTML = mode.free ? '' : [`${num(s.credits)} credits`, n(s.ships.filter((k) => SHIPS[k]?.cost).length, 'bought ship', 'bought ships'), n(s.weapons.length - 2 + s.cannons.length - 1, 'bought weapon', 'bought weapons'), n(Object.keys(s.parts).length, 'ship part', 'ship parts'), n(won, 'finished mission', 'finished missions'), n(up, 'permanent upgrade', 'permanent upgrades'), s.run ? 'your current run' : ''].filter((x) => x && !x.startsWith('0 ')).map((x, i) => `<li style="--n:${i}">${x}</li>`).join('') || '<li>nothing yet, this is a new game</li>';
  $('wipeK').textContent = 'Settings, controls and paint jobs stay.'; setState('wipe');
};
$('wipeYes').onclick = async () => { if (state !== 'wipe') return; audio.play('boom', .5); resetSave(); wearAll(); pick = 0; settingsOnly = false; await goMenu(); $('pitch').textContent = mode.free ? 'Free Play starts over.' : 'Your progress is erased. Welcome to your first day, Spark.'; };
$('freeBtn').onclick = () => { audio.startAudio(); audio.play('buy'); setFree(!mode.free); wearAll(); pick = nextUp(); goMenu(); };
if (desktop) { $('quitGame').hidden = false; $('quitGame').onclick = () => window.close(); addEventListener('blur', pause); setMode(true); setTimeout(paintLegend, 3200); }

// ---------------------------------------------------------------- loop
let drawn = null, busy = 0, last = performance.now(), boltT = 1; const BOLTS = [new THREE.Color(3, .28, .14), new THREE.Color(.25, 3, .35), new THREE.Color(.25, .85, 3.3)], bv = new THREE.Vector3(), bd = new THREE.Vector3();
// Said once: a limit that this screen cannot show evenly gives less than its number.
const tellRate = () => { if (state !== 'play' || settings.toldRate || !pace.sure || given() > pace.limit * .9 || pace.screen < pace.limit) return; settings.toldRate = true; saveSettings(); notice(`${pace.limit} would be uneven on this screen, so you get a steady ${given()}`); };
const steady = () => { probe(); const was = sharp.rung; sharp.reset(); if (sharp.rung !== was) { resize(); render(0); } }; addEventListener('focus', probe); document.addEventListener('visibilitychange', probe);
function tick(dt) {
  if (halted()) return; if (game.menuSlow) dt *= .3;
  if (!debug || !window.bot || window.bot.off) readInput(); game.hitT -= dt; game.killT -= dt; game.coaching = coach > 0; for (let i = 0, n = dt > .02 ? 2 : 1; i < n; i++) { if (i) wipe(); game.step(dt / n); } fx.update(game.freeze > 0 ? 0 : dt * game.slow, cam, game.bullets, game.beams); radio.step(dt); mood(dt); if (game.inside && FLYING.includes(state)) seat.update(game, cam, input, dt); else if (seat.on) seat.hide();
  if (state === 'paint') { if (pad.on && (pad.look.x || pad.look.y)) spin(pad.look.x * dt * 2.6, pad.look.y * dt * 1.6); if ((game.spun -= dt) < 0) game.turn += dt * .35; }
  if (state === 'menu') { title.update(dt, game.t, cam); if ((boltT -= dt) < 0) { boltT = .16 + (Math.random() < .3 ? 1.4 + Math.random() * 2 : 0); if (boltT > 1) { game.boltC = BOLTS[(Math.random() * 3) | 0]; game.boltS = Math.random() < .5 ? -1 : 1; game.boltY = Math.random() * 9 - 2; } const s = game.boltS || 1; cam.localToWorld(bv.set(s * 46, (game.boltY || 0) + Math.random() * 2, -26)); cam.localToWorld(bd.set(-s * (60 + Math.random() * 6), (game.boltY || 0) + 9, -190)).sub(bv).normalize(); game.shoot(bv, bd, 330, game.boltC || BOLTS[0], { life: 1.6, w: .7, len: 16, dmg: 0, me: true }); } }   // laser fire across the title, and the letters catch its light
  if (state === 'play') { paintHud(); cam.updateMatrixWorld(); hud.draw(game, cam); if (sayT > 0 && (sayT -= dt) <= 0) $('say').className = ''; $('coach').hidden = coach === STEPS.length && !game.incoming; if (coach && STEPS[coach - 1][2]()) { coach++; paintCoach(); } if (game.cine) ; else if (game.result && game.result !== 'win' && !ended && game.endT > 2.4) finish(); else if (game.result && !ended && game.endT > 4 && (!radio.on || !radio.q.length && radio.t < .3 || game.endT > (mission().kind ? 9 : 16))) finish(); }
  audio.war(state === 'play' && !game.dead ? game.war : 0); audio.engine(state === 'play' && !game.dead, Math.min(1, game.boosting), Math.min(1, Math.hypot(game.p.sx, game.p.sy)), game.p.speed);
}
function frame(t) {
  requestAnimationFrame(frame); const still = halted(); if (!due(t, still)) return; const from = performance.now(), ms = t - last; last = t; if (ms <= 0 || document.hidden) return;
  // Drop sharpness, never frame rate, if the device cannot keep up or gets hot. A frame rate limit does not count as that: see pace.js. Before the drawing, because a new size empties the picture.
  if (!still && (!debug || window.sa.auto)) { const was = sharp.rung; if (sharp.feed(ms, gpu.ms) !== was) resize(); } const dt = still ? Math.min(ms, 50) / 1000 : step(ms) / 1000;
  pollPad(dt); tick(dt); if (state === 'keys') litKeys(); if (!halted()) render(dt); drawn?.(t, dt);
  if (!still) { pace.last = performance.now() - from; busy += (pace.last - busy) * .1; pace.work = Math.max(busy, gpu.ms); }
}
await goMenu(); if (save.salvage) openSalvage((f) => { fresh.add(f.id); setState('menu'); paintMenu(); }); if (debug) window.sa = { hud, openGreat, checkpoint, gb: () => gb, act, GREAT, openSalvage, asDeck: () => { document.body.classList.add('desk', 'pad'); hud.size(W, H, box); hud.key = ''; }, persist, sortie, finale, kinds, KINDS, TWISTS, PRIZES, SHIPS, PARTS, draw, mods, pace, gain, fit, loop: (f) => { drawn = f; requestAnimationFrame(frame); }, layout, openKeys, audio, pad, pollPad, get state() { return state; }, mode, setFree: (v) => { setFree(v); wearAll(); return goMenu(); }, openPaint, game, input, settings, cam, renderer, scene, tick, render, post, seat, title, setState, takeOff, openRun, newRun, finish, setSel: (i) => { sel = i; war = true; }, ORDERS, BOONS, FAMILIES, SET, owned, routes, openBrief, openMap, openHangar, paintHangar, setView: (k, id) => { view = { kind: k, id }; paintHangar(); }, save, radio, update, look, notice, fx, THREE, MISSIONS, wipe, setRung: (r) => { sharp.rung = r; resize(); }, sharp, step, due, probe, told, aboutRate, tellRate, frame, fly: (i) => { war = false; pick = i; return takeOff(); } }; else requestAnimationFrame(frame);

// ---------------------------------------------------------------- install + offline
let ask = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; $('install').hidden = false; });
$('install').onclick = async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; $('install').hidden = true; };
addEventListener('appinstalled', () => ($('install').hidden = true));
if ('serviceWorker' in navigator && import.meta.env.PROD && !desktop) navigator.serviceWorker.register('/sw.js');
