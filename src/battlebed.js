// The sound of the war around you. Two long loops, drawn once when a flight begins: a far one (rumble, deep blasts, broadsides) and a near one
// (crossfire, flak, engines going past). They have different lengths, so together they never repeat in a way you would notice.
// They only play back after that, so they cost next to nothing in the battle.
import { draw, foeVoice } from './pew.js';
const R = (a, b) => a + Math.random() * (b - a), any = (l) => l[(Math.random() * l.length) | 0];

// Every sound is put down twice, one loop apart, and the second loop is kept: whatever rings past the end is already there at the start.
async function loop(rate, secs, fill, wet = .5) {
  const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext, x = new AC(2, Math.round(rate * secs * 2), rate), noise = x.createBuffer(1, rate * 2, rate), d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const dry = x.createGain(), room = x.createConvolver(), send = x.createGain(), ir = x.createBuffer(2, Math.round(rate * 2.6), rate); for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); let y = 0; for (let i = 0; i < b.length; i++) { const k = i / b.length; y += (Math.random() * 2 - 1 - y) * (.55 - k * .45); b[i] = y * (1 - k) ** 2.4; } } room.buffer = ir; send.gain.value = wet; dry.connect(x.destination); send.connect(room).connect(x.destination);
  const out = (t, pan, to, g) => { const p = x.createStereoPanner ? x.createStereoPanner() : x.createGain(); if (p.pan) { p.pan.setValueAtTime(pan, t); if (to !== undefined) p.pan.linearRampToValueAtTime(to, t + 1.2); } g.connect(p); p.connect(dry); p.connect(send); }, both = (t, f) => { f(t); f(t + secs); };
  const K = {
    x, secs,
    nz: (t, dur, type, f0, f1, vol, q, pan = 0, to) => both(t, (t) => { const s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0006, t + dur); s.connect(f).connect(g); out(t, pan, to, g); s.start(t, Math.random()); s.stop(t + dur + .02); }),
    swell: (t, dur, f0, f1, vol, q, pan, to) => both(t, (t) => { const s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0006, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .42); g.gain.exponentialRampToValueAtTime(.0006, t + dur); s.connect(f).connect(g); out(t, pan, to, g); s.start(t, Math.random()); s.stop(t + dur + .02); }),
    tone: (t, dur, wave, f0, f1, vol, pan = 0, at = .008) => both(t, (t) => { const o = x.createOscillator(), g = x.createGain(); o.type = wave; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0006, t + dur); o.connect(g); out(t, pan, undefined, g); o.start(t); o.stop(t + dur + .02); }),
    shot: (b, t, vol, pan, dull, speed) => both(t, (t) => { const s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = b; s.playbackRate.value = speed; f.type = 'lowpass'; f.frequency.value = dull; f.Q.value = .4; g.gain.value = vol; s.connect(f).connect(g); out(t, pan, undefined, g); s.start(t); }),
    // a rumble that never stops and breathes in time with the loop
    bed: (f0, vol, turns) => { const s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(), l = x.createOscillator(), lg = x.createGain(), n = x.createBuffer(2, Math.round(rate * secs), rate); for (let c = 0; c < 2; c++) { const b = n.getChannelData(c); let y = 0; for (let i = 0; i < b.length; i++) { y = y * .985 + (Math.random() * 2 - 1) * .05; b[i] = y; } const m = Math.round(rate * .5); for (let i = 0; i < m; i++) { const k = i / m, j = b.length - m + i; b[j] = b[j] * Math.sqrt(1 - k) + b[i] * Math.sqrt(k) * (i === m - 1 ? 1 : 1); } } s.buffer = n; s.loop = true; s.loopStart = .5; s.loopEnd = secs; f.type = 'lowpass'; f.frequency.value = f0; f.Q.value = .8; l.frequency.value = turns / secs; lg.gain.value = vol * .35; g.gain.value = vol; l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(dry); s.start(0, .5); l.start(); },
    voice: (id) => { const v = draw(foeVoice(id), rate, 1), b = x.createBuffer(1, v.length, rate); b.copyToChannel(v, 0); return b; },
  };
  fill(K); const r = await x.startRendering(), n = Math.round(rate * secs), o = x.createBuffer(2, n, rate); for (let c = 0; c < 2; c++) o.copyToChannel(r.getChannelData(c).subarray(n, n * 2), c); return o;
}

export const far = () => loop(24000, 17, (K) => {
  K.bed(130, .55, 3); const H = K.voice('heavy'), T = K.voice('turret');
  for (let i = 0; i < 21; i++) { const t = (i + R(.05, .9)) * 17 / 21, v = R(.16, .5), p = R(-.85, .85), k = R(.7, 1.3); K.nz(t, R(1.2, 2.6), 'lowpass', 620 * k, 42, v, .8, p); K.tone(t, R(.7, 1.5), 'sine', 92 * k, 24, v * 1.1, p * .5); if (v > .36) K.nz(t + .03, .35, 'bandpass', 900 * k, 240, v * .35, .8, p); }   // ships that take a hit
  for (let i = 0; i < 9; i++) { const t = (i + R(0, .7)) * 17 / 9, p = R(-.8, .8), n = 3 + ((Math.random() * 4) | 0), s = R(.13, .2), v = R(.14, .27), d = R(520, 1100), q = R(.86, 1.1); for (let j = 0; j < n; j++) K.shot(H, t + j * s, v * R(.8, 1), p, d, q); }   // broadsides
  for (let i = 0; i < 12; i++) { const t = (i + R(0, .8)) * 17 / 12, p = R(-.9, .9), n = 2 + ((Math.random() * 5) | 0), v = R(.05, .13); for (let j = 0; j < n; j++) K.shot(T, t + j * .15, v, p, R(700, 1500), R(.9, 1.1)); }
}, .8);

export const near = () => loop(32000, 13, (K) => {
  const V = ['turret', 'sentry', 'halo', 'thorn', 'ourA', 'ourB', 'warden', 'clangun'].map(K.voice);
  for (let i = 0; i < 34; i++) { const t = (i + R(0, .95)) * 13 / 34, p = R(-.95, .95), b = any(V), n = 2 + ((Math.random() * 4) | 0), s = R(.085, .16), v = R(.07, .24), d = R(1400, 6500), q = R(.86, 1.16); for (let j = 0; j < n; j++) K.shot(b, t + j * s, v * R(.75, 1), p, d, q * R(.985, 1.015)); }   // everybody is shooting at somebody
  for (let i = 0; i < 22; i++) { const t = (i + R(0, .9)) * 13 / 22, p = R(-.9, .9), v = R(.1, .3); K.nz(t, R(.18, .5), 'bandpass', R(700, 1500), 180, v, .8, p); K.tone(t, .2, 'sine', R(140, 200), 48, v * .8, p); if (Math.random() < .5) K.nz(t + R(.02, .1), .05, 'highpass', 3600, 2200, v * .5, .7, p); }   // flak
  for (let i = 0; i < 6; i++) { const t = (i + R(0, .7)) * 13 / 6, s = Math.random() < .5 ? 1 : -1, k = R(.8, 1.3); K.swell(t, R(1, 1.7), 1500 * k, 330 * k, R(.16, .3), 1.8, -s * .9, s * .9); K.swell(t + .05, 1.3, 520 * k, 130 * k, .24, 1.1, -s * .9, s * .9); }   // engines that go past
  for (let i = 0; i < 5; i++) { const t = (i + R(0, .8)) * 13 / 5, p = R(-.8, .8); K.swell(t, R(.8, 1.4), 600, 2600, R(.07, .13), 1.4, p, p * .2); K.nz(t + 1.2, 1.3, 'lowpass', 1300, 60, .34, .9, p * .2); K.tone(t + 1.2, .8, 'sine', 120, 28, .36, p * .2); }   // a missile, and what it hits
}, .34);
