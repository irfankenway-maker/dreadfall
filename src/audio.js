// Sound effects are synthesised. The orchestra is a set of short Opus files made by tools/music.py.
import { far, near } from './battlebed.js';
import { draw, voiceOf, foeVoice, SHIP_VOICES, FOE_VOICES } from './pew.js';
let ac, master, under_, sfx, mus, dip, bed = null, noise, twang, hall, eng = null, want = null; const bufs = new Map();
export const prefs = { sound: true, music: true, fx: 1, song: 1 };
export let track = null;
const now = () => ac.currentTime;

export function startAudio() {
  if (ac) { resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC();
  // The battle has a compressor of its own, so that small sounds stay audible under big ones. The music steps back a little for the loudest blasts, and a limiter at the end keeps it all clean.
  master = ac.createDynamicsCompressor(); Object.entries({ threshold: -4, knee: 3, ratio: 20, attack: .002, release: .12 }).forEach(([k, v]) => { master[k].value = v; }); const end = ac.createGain(); end.gain.value = .86; master.connect(end).connect(ac.destination); const sum = ac.createGain(); sum.gain.value = 1.25; under_ = ac.createBiquadFilter(); under_.type = 'lowpass'; under_.frequency.value = 21000; under_.Q.value = .6; sum.connect(under_).connect(master);
  const glue = ac.createDynamicsCompressor(); Object.entries({ threshold: -15, knee: 10, ratio: 2.2, attack: .008, release: .2 }).forEach(([k, v]) => { glue[k].value = v; }); sfx = ac.createGain(); mus = ac.createGain(); dip = ac.createGain(); voice(sfx, glue); glue.connect(sum); mus.connect(dip).connect(sum); applyPrefs();
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // Lasers ring through a short metal echo, explosions through a long dark one.
  twang = ac.createGain(); const dl = ac.createDelay(.1), fb = ac.createGain(), hp = ac.createBiquadFilter(); dl.delayTime.value = .0092; fb.gain.value = .58; hp.type = 'highpass'; hp.frequency.value = 420; twang.connect(sfx); twang.connect(dl); dl.connect(fb).connect(dl); dl.connect(hp).connect(sfx);
  hall = ac.createGain(); const cv = ac.createConvolver(), ir = ac.createBuffer(2, ac.sampleRate * 2.2, ac.sampleRate), wet = ac.createGain(); for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); let y = 0; for (let i = 0; i < x.length; i++) { const k = i / x.length; y += ((Math.random() * 2 - 1) - y) * (.5 - k * .42); x[i] = y * (1 - k) ** 2.6; } } cv.buffer = ir; wet.gain.value = .5; hall.connect(sfx); hall.connect(cv).connect(wet).connect(sfx);
  const n = ac.createBufferSource(); n.buffer = noise; n.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; f.Q.value = 1.2;
  const g = ac.createGain(); g.gain.value = 0; const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 70; const og = ac.createGain(); og.gain.value = .12; const w = ac.createOscillator(); w.frequency.value = 900; const wg = ac.createGain(); wg.gain.value = .018;
  n.connect(f); o.connect(og).connect(f); f.connect(g); w.connect(wg).connect(g); g.connect(sfx); n.start(); o.start(); w.start();
  eng = { f, g, o, w }; if (want) music(want);
}
// A phone's speaker plays almost nothing below 400 Hz, and that is where an explosion lives. So the deep part is also sent through a soft
// overdrive that adds its overtones: the ear hears those and fills in the bass by itself. The deepest rumble goes down a little, the bite of the lasers up.
function voice(from, to) {
  const f = (type, freq, gain, q) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = freq; if (gain) b.gain.value = gain; if (q) b.Q.value = q; return b; }, cut = f('highpass', 34, 0, .7), low = f('lowshelf', 130, -4), bite = f('peaking', 2300, 5, .7);
  from.connect(cut).connect(low).connect(bite).connect(to); const pick = f('lowpass', 260, 0, .6), hot = ac.createWaveShaper(), top = f('highpass', 330, 0, .7), soft = f('lowpass', 2600, 0, .5), g = ac.createGain(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 5; c[i] = Math.tanh(x + .35 * x * x / (1 + Math.abs(x))); } hot.curve = c; hot.oversample = '2x'; g.gain.value = .5; from.connect(pick).connect(hot).connect(top).connect(soft).connect(g).connect(to);
}
const MUS = .5, SFX = 1.3;
export function applyPrefs() { if (ac) { sfx.gain.value = prefs.sound ? SFX * prefs.fx : 0; mus.gain.value = prefs.music ? MUS * prefs.song : 0; } }
let held = false;
export function suspend() { held = true; ac?.suspend(); track?.el?.pause(); }
// Under water: everything above a few hundred hertz goes away. 0 = dry, 1 = deep down.
export function muffle(k) { if (!under_) return; under_.frequency.cancelScheduledValues(ac.currentTime); under_.frequency.setTargetAtTime(21000 * (420 / 21000) ** k, ac.currentTime, k ? .12 : .3); }
export function resume() { held = false; ac?.resume(); track?.el?.play().catch(() => {}); }
export function engine(on, boost, load, speed) { if (!eng) return; const t = now(); eng.g.gain.setTargetAtTime(on ? .17 + boost * .2 : 0, t, .15); eng.f.frequency.setTargetAtTime(170 + speed * 1.1 + boost * 560 + load * 150, t, .2); eng.o.frequency.setTargetAtTime(48 + speed * .14 + boost * 26, t, .2); eng.w.frequency.setTargetAtTime(500 + speed * 2.4 + boost * 400, t, .25); }

const load = (url) => { if (!bufs.has(url)) bufs.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).catch(() => { bufs.delete(url); return null; })); return bufs.get(url); };
// A song of several minutes would take over 100 MB decoded, so it plays from its compressed file instead.
const SONGS = new Set([]), songs = new Map();
const song = (name) => { if (!songs.has(name)) songs.set(name, fetch(`/audio/${name}.ogg`).then((r) => { if (!r.ok) throw new Error(name); return r.blob(); }).then((b) => URL.createObjectURL(b)).catch(() => { songs.delete(name); return null; })); return songs.get(name); };
function stream(url, loop, out) {
  const el = new Audio(url), n = ac.createMediaElementSource(el); el.loop = loop; n.connect(out); if (!held) el.play().catch(() => {});
  return { el, stop: () => setTimeout(() => { el.pause(); n.disconnect(); el.removeAttribute('src'); el.load(); }, 2000) };
}
// ---- music: crossfades between tracks; loops are cut to join up exactly
export async function music(name, loop = true) {
  want = name; if (!ac) return; if (track?.name === name) return; const old = track; track = { name };
  if (old?.g) { old.g.gain.setTargetAtTime(0, now(), .35); old.s.stop(now() + 2); }
  if (!name) return; const me = track, long = SONGS.has(name), b = await (long ? song(name) : load(`/audio/${name}.ogg`)); if (!b || track !== me) return;
  const g = ac.createGain(); g.gain.setValueAtTime(0, now()); g.gain.linearRampToValueAtTime(1, now() + (loop ? .5 : .02)); g.connect(mus); me.g = g;
  if (long) { me.s = stream(b, loop, g); me.el = me.s.el; return; }
  const s = ac.createBufferSource(); s.buffer = b; s.loop = loop; s.connect(g); s.start(); me.s = s;
}
export const prepare = () => { if (ac) for (const n of ['flight', 'boss', 'great']) SONGS.has(n) ? song(n) : load(`/audio/${n}.ogg`); };
function nz(t, dur, type, f0, f1, vol, q = 1, out = sfx) {
  const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + .02);
}
function tone(t, dur, type, f0, f1, vol, out = sfx) {
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
}
// ---- radio static: the click of someone's microphone, a burst of hiss and crackle, then the channel settles. No two are the same.
export function radio(foe, len) {
  if (!ac || ac.state !== 'running' || !prefs.sound) return; const r = (a, b) => a + Math.random() * (b - a), t = now() + .005, v = foe ? .2 : .17, body = r(foe ? 1100 : 1500, foe ? 1900 : 2700), dur = r(.09, .26), kind = (Math.random() * 5) | 0;
  tone(t, r(.012, .03), 'square', r(700, 1500), r(260, 600), .035); nz(t, dur, 'bandpass', body, body * r(.55, 1.5), v, r(.6, 1.6)); nz(t, dur * r(.4, .9), 'highpass', r(3200, 5200), r(2600, 6000), v * .32);
  for (let i = 0, n = 2 + ((Math.random() * (foe ? 8 : 5)) | 0); i < n; i++) nz(t + r(.02, dur + .16), r(.008, .035), 'bandpass', r(900, 4200), r(700, 3000), v * r(.3, .95), r(1, 5));   // crackle
  if (kind === 0) nz(t + dur + r(.03, .09), r(.05, .13), 'bandpass', body * r(.7, 1.4), body, v * .7, 1.1);               // the channel opens twice
  if (kind === 1) tone(t + r(0, .04), r(.05, .1), 'sine', r(1500, 2300), r(900, 2600), .028);                              // a chirp
  if (kind === 2) { const w = r(300, 1200); tone(t, dur + .1, 'triangle', w, w * r(1.4, 2.6), .022); }                     // tuning in
  if (foe && kind > 2) nz(t, dur + .12, 'bandpass', r(380, 700), r(300, 900), .16, 6);                                      // theirs is a worse radio
  nz(t + dur * .6, Math.min(1.6, .25 + len * .02), 'bandpass', r(1700, 2600), r(1500, 2400), .013, .8);                    // faint hiss under the line
}
const R = (a, b) => a + Math.random() * (b - a);
const bank = {
  bolt: (t, v) => { nz(t, .55, 'bandpass', 1300, 150, .55 * v, .8); tone(t, .45, 'sine', 210, 48, .4 * v); tone(t, .3, 'sawtooth', 900, 160, .05 * v, twang); }, launch: (t) => { nz(t, .16, 'bandpass', 900, 300, .6, 1.2, hall); tone(t, .22, 'sine', 90, 40, .7); tone(t + .1, 1.7, 'sawtooth', 46, 520, .07, hall); tone(t + .1, 1.7, 'sine', 60, 300, .22); nz(t + .1, 1.8, 'bandpass', 240, 3600, .42, .8); }, zip: (t, v) => { tone(t, .13, 'sawtooth', R(1500, 2300), 340, .07 * v, twang); nz(t, .1, 'bandpass', 3200, 900, .16 * v, 2); }, howl: (t, v) => { const k = R(.85, 1.2); for (const [f, x] of [[430, .15], [437, .13], [655, .08]]) { const o = ac.createOscillator(), g = ac.createGain(), b = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * k * 1.18, t); o.frequency.exponentialRampToValueAtTime(f * k * .62, t + 1.1); b.type = 'bandpass'; b.Q.value = 2.4; b.frequency.setValueAtTime(1500, t); b.frequency.exponentialRampToValueAtTime(500, t + 1.1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(x * v * 1.6, t + .28); g.gain.exponentialRampToValueAtTime(.0008, t + 1.15); o.connect(b).connect(g).connect(sfx); o.start(t); o.stop(t + 1.2); } nz(t, .9, 'bandpass', 1500, 400, .2 * v, 1.4); },
  hit: (t) => { tone(t, .05, 'triangle', 1500, 900, .13); nz(t, .06, 'bandpass', 3200, 1000, .15, 1.5); tone(t, .1, 'sine', 210, 70, .26); nz(t + .01, .12, 'bandpass', 900, 300, .1, 1.2); },
  thump: (t, v) => { tone(t, .085, 'sine', 132, 46, .2 * v); nz(t, .03, 'lowpass', 900, 260, .1 * v); }, tear: (t, v) => { nz(t, .34, 'bandpass', 1500, 260, .5 * v, 1.6); tone(t, .3, 'sawtooth', 310, 62, .1 * v, twang); tone(t, .26, 'sine', 150, 40, .4 * v); nz(t + .05, .22, 'highpass', 4200, 2200, .12 * v); },  shield2: (t, v) => { tone(t, .16, 'sine', 620, 1240, .12 * v); tone(t, .2, 'triangle', 1870, 900, .05 * v, twang); },
  shield: (t) => { tone(t, .3, 'sine', 300, 760, .2); tone(t, .24, 'sawtooth', 1400, 500, .045, twang); nz(t, .2, 'bandpass', 2400, 700, .14, 2); }, break: (t) => { tone(t, .55, 'sawtooth', 980, 70, .14, twang); nz(t, .5, 'highpass', 5200, 1500, .22); tone(t, .5, 'sine', 210, 50, .4); }, charged: (t) => { tone(t, .3, 'sine', 420, 1260, .12); tone(t + .1, .3, 'triangle', 840, 1680, .07); },
  shieldfall: (t) => { tone(t, 1.7, 'sawtooth', 620, 36, .16, hall); tone(t, 1.5, 'sine', 1600, 90, .15, hall); nz(t, 1.3, 'bandpass', 4200, 240, .4, .9, hall); }, overheat: (t) => { tone(t, .12, 'square', 520, 500, .11); tone(t + .15, .2, 'square', 390, 370, .11); nz(t, .7, 'highpass', 3200, 6200, .12); },
  grind: (t, v) => { nz(t, 1.3, 'lowpass', 260, 120, .8 * v, 1.4, hall); tone(t, 1.2, 'sawtooth', 38, 31, .16 * v); for (let i = 0; i < 6; i++) nz(t + i * .19 + R(0, .05), .07, 'bandpass', R(900, 2200), R(400, 800), .2 * v, 3); },
  icebreak: (t, v) => { nz(t, .09, 'highpass', 5200, 2200, .7 * v, 1); nz(t + .03, .9, 'bandpass', 2600, 300, .7 * v, 1.2, hall); for (let i = 0; i < 9; i++) { const k = t + .05 + R(0, .9) * i / 9, f = R(1400, 4200); tone(k, R(.12, .4), 'triangle', f, f * .72, .07 * v, hall); } tone(t, 1.1, 'sine', 110, 26, .8 * v); },
  groan: (t, v) => { [46, 69, 92.5].forEach((f, i) => tone(t + i * .16, 2.6, 'sawtooth', f * 1.25, f * .62, .12 * v, hall)); nz(t, 2.6, 'bandpass', 300, 90, .5 * v, 2.4, hall); },
  crack: (t, v) => { nz(t, .06, 'highpass', 4600, 2600, .6 * v, 1); const f = R(900, 1500); tone(t, .5, 'triangle', f, f * .5, .16 * v, hall); tone(t + .03, .35, 'sine', 210, 60, .4 * v); nz(t + .05, .4, 'bandpass', 3000, 900, .3 * v, 2, hall); },
  whale: (t, v) => { const f = R(150, 210); tone(t, 1.5, 'sine', f, f * 1.9, .3 * v, hall); tone(t + 1.3, 1.6, 'sine', f * 1.9, f * 1.25, .28 * v, hall); tone(t + .1, 2.7, 'triangle', f * 2, f * 2.52, .05 * v, hall); tone(t + .5, 2.4, 'sine', f * 3, f * 3.8, .035 * v, hall); },
  blow: (t, v) => { nz(t, 1.6, 'bandpass', 1500, 500, .8 * v, .8, hall); nz(t, .5, 'highpass', 3600, 1500, .35 * v); tone(t, .7, 'sine', 120, 52, .5 * v); },
  zap: (t, v) => { nz(t, .16, 'bandpass', 5200, 1500, .4 * v, 2.2); tone(t, .14, 'sawtooth', 1900, 320, .1 * v, twang); for (let i = 0; i < 4; i++) nz(t + R(.02, .2), .02, 'highpass', 5000, 3500, .24 * v, 1); },
  snap: (t, v) => { [523, 784, 1175].forEach((f, i) => { tone(t + i * .025, .9, 'triangle', f * 1.02, f * .6, .15 * v, hall); }); nz(t, .07, 'highpass', 3600, 1500, .5 * v); tone(t, .4, 'sine', 180, 50, .4 * v); },
  creak: (t, v) => { for (let i = 0; i < 3; i++) tone(t + i * .13, .28, 'sawtooth', R(70, 110), R(130, 210), .1 * v, hall); nz(t, .5, 'bandpass', 420, 180, .4 * v, 3, hall); },
  boom: (t, v) => { nz(t, 1.1, 'lowpass', 1500, 60, .9 * v, 1, hall); tone(t, .7, 'sine', 125, 28, .8 * v); nz(t, .12, 'highpass', 2500, 900, .3 * v); }, boom2: (t, v) => { nz(t, 2, 'lowpass', 1100, 45, 1.1 * v, 1, hall); tone(t, 1.3, 'sine', 95, 22, 1 * v); nz(t, .2, 'highpass', 2200, 700, .34 * v); nz(t + .16, .7, 'lowpass', 900, 90, .6 * v); }, flak: (t, v) => { nz(t, .25, 'bandpass', 900, 200, .5 * v, .8); tone(t, .14, 'sine', 170, 60, .3 * v); },
  doom: (t) => { tone(t, 2.4, 'sawtooth', 52, 170, .14, hall); tone(t, 2.4, 'sine', 40, 120, .4); nz(t, 2.2, 'bandpass', 160, 900, .3, 1.2, hall); }, shipdown: (t) => { tone(t, .5, 'sine', 900, 30, .3); tone(t + .1, 3.4, 'sine', 74, 17, 1.2); nz(t + .06, 3.8, 'lowpass', 1500, 32, 1.5, 1, hall); nz(t + .06, .5, 'highpass', 1800, 500, .5); nz(t + .8, 2.6, 'bandpass', 260, 90, .7, .7, hall); },
  missile: (t, v) => { nz(t, .9, 'bandpass', 500, 2800, .5 * v, 1.4); tone(t, .5, 'sawtooth', 190, 520, .11 * v); }, rocket: (t) => { nz(t, .32, 'bandpass', 900, 3000, .26, 1.1); tone(t, .1, 'sawtooth', 190, 70, .12); }, split: (t) => { for (let i = 0; i < 4; i++) nz(t + i * .045, .3, 'bandpass', 900, 3200, .2, 1.4); },
  beam: (t) => { for (const [f, v] of [[96, .16], [193, .1], [1480, .035]]) tone(t, 2.6, 'sawtooth', f, f * 1.12, v); nz(t, 2.5, 'highpass', 4200, 5200, .1); }, rail: (t) => { tone(t, .16, 'sawtooth', 2600, 180, .16, twang); nz(t, .1, 'highpass', 6000, 2000, .4); tone(t + .02, .5, 'sine', 150, 30, .7); nz(t + .03, 1.3, 'bandpass', 2200, 240, .3, .8, hall); }, drones: (t) => { for (let i = 0; i < 3; i++) tone(t + i * .09, .22, 'square', 300 + i * 90, 700 + i * 130, .06, twang); },
  ion: (t) => { tone(t, .9, 'sawtooth', 2400, 60, .15, twang); nz(t, .8, 'bandpass', 3800, 300, .4, 1, hall); tone(t, .8, 'sine', 180, 36, .5); }, hole: (t) => { tone(t, .5, 'sine', 90, 420, .36); tone(t, .4, 'sawtooth', 340, 60, .09, twang); }, hole2: (t) => { tone(t, 3.6, 'sine', 34, 92, .55, hall); tone(t, 3.4, 'triangle', 220, 50, .1, hall); nz(t, 3.4, 'bandpass', 240, 1100, .2, 2); },
  flare: (t) => { for (let i = 0; i < 6; i++) { nz(t + i * .09, .2, 'bandpass', 2400, 700, .28, .9); tone(t + i * .09, .07, 'triangle', 240, 90, .2); } }, skill: (t) => { tone(t, .45, 'sine', 280, 1120, .17); tone(t + .05, .4, 'sawtooth', 560, 2240, .05, twang); tone(t, .4, 'sine', 90, 180, .3); },
  jumpin: (t, v) => { tone(t, .5, 'sine', 2600, 60, .2, hall); nz(t, .34, 'bandpass', 300, 5200, .4, .9); nz(t + .3, 2, 'lowpass', 1300, 40, 1.1, 1, hall); tone(t + .3, 1.6, 'sine', 80, 20, 1); }, jump: (t) => { tone(t, 1.5, 'sawtooth', 60, 900, .1, hall); tone(t, 1.5, 'sine', 110, 1900, .16, hall); nz(t, 1.6, 'bandpass', 260, 5200, .3, .8); nz(t + 1.5, 1.6, 'lowpass', 2200, 40, 1.1, 1, hall); tone(t + 1.5, 1, 'sine', 120, 24, .9); },
  alarm: (t) => { for (let i = 0; i < 3; i++) { tone(t + i * .3, .13, 'square', 620, 620, .08); tone(t + i * .3 + .14, .13, 'square', 470, 470, .08); } }, tick: (t) => tone(t, .045, 'square', 1150, 1150, .07), lock: (t) => { tone(t, .09, 'square', 1650, 1650, .1); tone(t + .1, .16, 'square', 2200, 2200, .1); }, warn: (t) => { tone(t, .1, 'sawtooth', 880, 880, .12); tone(t + .12, .1, 'sawtooth', 660, 660, .12); },
  hurt: (t) => { nz(t, .25, 'lowpass', 900, 120, .7); tone(t, .2, 'square', 140, 50, .25); }, scrape: (t) => { nz(t, .5, 'bandpass', 1900, 500, .5, 2.4); tone(t, .3, 'sawtooth', 240, 60, .16); }, whoosh: (t) => { nz(t, .8, 'bandpass', 420, 1500, .34, .9); tone(t, .5, 'sine', 90, 48, .22); },
  fit: (t) => { for (let i = 0; i < 4; i++) { nz(t + i * .05, .03, 'bandpass', 3400, 2600, .3, 3); tone(t + i * .05, .03, 'square', 240, 200, .07); } nz(t + .24, .16, 'lowpass', 1400, 200, .6); tone(t + .24, .2, 'sine', 180, 60, .5); tone(t + .3, .4, 'sine', 520, 1040, .12); },
  part: (t) => { nz(t, .5, 'bandpass', 700, 5200, .16, 1.6); [392, 587, 784, 988, 1175, 1568].forEach((f, i) => { tone(t + .1 + i * .055, .7, 'triangle', f, f, .1, hall); tone(t + .1 + i * .055, .3, 'sine', f * 2, f * 2, .05, hall); }); tone(t + .1, .6, 'sine', 98, 98, .3); },
  star: (t) => [784, 988, 1175].forEach((f, i) => tone(t + i * .07, .22, 'triangle', f, f, .16)), buy: (t) => [523, 784, 1047].forEach((f, i) => tone(t + i * .06, .25, 'triangle', f, f, .18)), no: (t) => tone(t, .15, 'triangle', 220, 160, .2), spray: (t) => { nz(t, .55, 'highpass', 5200, 2600, .16, .7); nz(t + .02, .12, 'bandpass', 2600, 4200, .12, 2); }, tap: (t) => { tone(t, .05, 'triangle', 760, 520, .13); tone(t + .02, .05, 'sine', 1500, 1300, .04); },
};
const BIG = { boom2: .62, shipdown: .45, doom: .7, icebreak: .6, jumpin: .75, rail: .8, launch: .75 };
export function play(name, vol = 1) { if (!(ac && ac.state === 'running' && prefs.sound)) return; const t = now(); bank[name]?.(t, vol); const k = BIG[name]; if (k && vol > .45) { dip.gain.cancelScheduledValues(t); dip.gain.setTargetAtTime(k, t, .03); dip.gain.setTargetAtTime(1, t + .5, .5); } }
// ---- the war around you (see battlebed.js). k = how much of it there is, 0 to 1. Both loops are drawn once, in the background.
export function warm() { if (!ac || bed) return; bed = {}; const put = (id, make) => make().then((b) => { const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 9000; g.gain.value = 0; s.connect(f).connect(g).connect(sfx); s.start(); bed[id] = { g, f }; }).catch(() => {}); put('far', far).then(() => put('near', near)); }
export function war(k, hush = false) { if (!bed || !ac) return; const t = now(), slow = hush ? .12 : .9; bed.far?.g.gain.setTargetAtTime(k ? .08 + k * .22 : 0, t, slow); bed.near?.g.gain.setTargetAtTime(k * k * .3, t, slow); bed.near?.f.frequency.setTargetAtTime(1500 + 9000 * k, t, slow); }
// ---- lasers. Each voice is drawn once (see pew.js), a few takes of it, and then only played back.
const shots = new Map(), queue = []; let busy = 0, mine = null, live = 0, barrel = 0;
const takes = (key, V, steps) => { let S = shots.get(key); if (!S) shots.set(key, S = { V, steps, b: [], last: -1 }); return S; };
const ours = (ship, laser) => takes(`${ship}/${laser}`, voiceOf(ship, laser), SHIP_VOICES[ship]?.step || [1]), theirs = (type) => takes(type, foeVoice(type), [1, .95, 1.045]);
function take(S, i) { if (!S.b[i]) { const x = draw(S.V, ac.sampleRate, S.steps[i]), b = ac.createBuffer(1, x.length, ac.sampleRate); b.copyToChannel(x, 0); S.b[i] = b; } return S.b[i]; }
const work = () => { const j = queue.shift(); if (!j) { busy = 0; return; } take(...j); busy = setTimeout(work, 12); };
// Draws the voices a flight will need a little at a time, so the first shot never makes the picture stumble.
export function arm(ship, laser) { if (!ac) return; for (const S of [ours(ship, laser), ...Object.keys(FOE_VOICES).map(theirs)]) S.steps.forEach((_, i) => { if (!S.b[i]) queue.push([S, i]); }); if (!busy) busy = setTimeout(work, 60); }
function fire(b, t, vol, pan, rate, dull, out = sfx) {
  const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; let e = s; if (dull) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .4; f.frequency.value = dull; e = s.connect(f); } e.connect(g); if (p) { p.pan.value = pan; g.connect(p).connect(out); } else g.connect(out); s.start(t); return { s, g };
}
const ready = () => ac && ac.state === 'running' && prefs.sound;
// Your own guns: the barrels take turns, left and right, and each shot cuts the last one short, so it stays "pew, pew" and never becomes a buzz.
export function shoot(ship, laser, side = 0, vol = 1, t = 0) {
  if (!ready()) return; t ||= now(); const S = ours(ship, laser), i = barrel++ % S.steps.length; if (mine) mine.g.gain.setTargetAtTime(0, t, .028); mine = fire(take(S, i), t, .58 * vol, side * .28, R(.985, 1.015));
}
// Someone else's guns: from the side they are on, duller and softer the further away.
export function shot(type, vol, pan = 0, far = 0, rate = 1) {
  if (!ready() || vol < .03 || live > 11) return; const S = theirs(type), t = now(); if (t - S.last < .04) return; S.last = t; const { s } = fire(take(S, (Math.random() * S.steps.length) | 0), t, .62 * vol, Math.max(-.85, Math.min(.85, pan)), rate * R(.97, 1.03), far > 60 ? 900 + 15000 * Math.exp(-far / (type === 'heavy' ? 900 : 330)) : 0, type === 'heavy' ? hall : sfx); live++; s.onended = () => live--;
}
// Three shots for the hangar, so you hear what you are looking at.
export function sample(ship, laser, gap) { if (!ready()) return; const n = gap > .3 ? 2 : 4, t = now() + .09; barrel = 0; for (let i = 0; i < n; i++) shoot(ship, laser, i % 2 ? 1 : -1, .85, t + i * Math.max(.13, gap)); }
export const nowPlaying = () => ({ name: track?.name, long: !!track?.el, at: track?.el?.currentTime, secs: track?.el?.duration, playing: track?.el ? !track.el.paused : !!track?.s });
