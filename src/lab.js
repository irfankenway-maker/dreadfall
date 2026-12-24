import { arm, strength } from './threat.js';
import * as THREE from 'three';
import { Space, PLACES } from './space.js';
import { makeShip, animate } from './ships.js';
import { Capital } from './capital.js';
import { Post } from './post.js';
import { settle, wipe, shine } from './light.js';
const Q = new URLSearchParams(location.search), r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); document.body.append(r.domElement); document.body.style.margin = 0; r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true;
const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, 1, 16000), post = new Post(r); let sp;
window.lab = { THREE, sc, cam, post, r, Capital, makeShip, animate, shine, wipe,
  space(seed, place, o = {}) { sp?.dispose(); sp = new Space(sc, r, seed, { place, quality: 1, keep: [[0, 0, 0, 120]], ...o }); return sp; },
  draw(dt = .016) { cam.updateMatrixWorld(); sp?.update(dt, cam, new THREE.Vector3(0, 0, -200), new THREE.Vector3()); settle(cam); if (sp) { sp.sunSeen(cam, null, post.last.uniforms.sun.value); post.last.uniforms.sunC.value.copy(sp.sunC); } post.begin(); r.render(sc, cam); post.end(); wipe(); } };
window.ready = 1;
import { FX } from './fx.js'; import { Capital as CC, blueprint } from './capital.js'; Object.assign(lab, { FX, blueprint });
import { act, GREAT } from './battles.js'; import { Game } from './game.js'; import { input, settings } from './input.js'; import { MISSIONS, sortie, finale, KINDS } from './campaign.js'; import * as data from './data.js';
lab.sim = () => { if (lab.g) return lab.g; lab.fx = new FX(sc); const g = (lab.g = new Game(sc, lab.fx, cam, r)); g.quality = 1; g.lamp = shine; lab.log = []; g.onEvent = (n, x, y) => lab.log.push([+g.t.toFixed(1), n, typeof x === 'string' ? x : x?.text || x?.name || (Array.isArray(x) ? 'lines' : '')].join(' ')); window.sa = { act, GREAT, game: g, input, settings, THREE, fx: lab.fx, cam, save: data.save, MISSIONS, sortie, finale, KINDS, data, arm, strength }; return g; };
lab.sim(); lab.fly = (m, ship = 'lodestar', wep = 'quad', can = 'pulse', run) => { const g = lab.sim(); g.start(m, m.loan || ship, wep, can, run); return g; };
lab.tick = (n, skill = 1, dt = 1 / 60, fx = true) => { const g = lab.g; for (let i = 0; i < n; i++) { if (skill >= 0) bot(skill); g.step(dt); cam.updateMatrixWorld(); lab.fx.update(dt, cam, g.bullets, g.beams); if (i < n - 1) wipe(); } };
lab.shot = () => { const g = lab.g; cam.updateMatrixWorld(); g.space.update(.016, cam, g.p.vel, g.p.pos); settle(cam); const u = post.last.uniforms; g.space.sunSeen(cam, null, u.sun.value); u.sunC.value.copy(g.space.sunC); post.begin(); r.render(sc, cam); post.end(); wipe(); };
import * as GL_ from './gleaner.js'; lab.G = GL_;
import * as W_ from './wave.js'; lab.W = W_;
import * as L_ from './loom.js'; lab.L = L_; import * as M_ from './mill.js'; lab.M = M_; import * as P_ from './props.js'; lab.P = P_;
import * as I_ from './ice.js'; lab.I = I_;
import * as MA_ from './mangle.js'; lab.MA = MA_;
import * as AR_ from './army.js'; lab.AR = AR_;
import * as WH_ from './whale.js'; lab.WH = WH_;
import * as UN_ from './under.js'; lab.UN = UN_;
