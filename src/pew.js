// Laser voices. A "pew" is what a long steel wire does when it is struck: the high notes arrive first and the low ones
// trail behind, so one click becomes a very fast fall. On top of that sits the word itself: a hard "p", a mouth that
// closes from "ee" to "oo", and a short metal echo. Every ship says it in its own way.
// Plain maths, no Web Audio, so it can be drawn once per voice and played back for almost nothing.
//   hi, lo   where the fall starts and ends (Hz)      t0    how fast it falls (s)       d     how long it rings (s)
//   wave     0 round, 1 bright, 2 hollow, 3 thin      fm    metal in the tone [ratio, depth]
//   mouth    the "ee" to "oo" filter [from, to, ring] p     loudness of the "p"          body  thump under it [Hz, amount]
//   echo     metal echo [s, amount]                   dirt  drive                        two   second voice [pitch, delay, amount]
//   wob      wobble [Hz, depth]                       up    a tiny rise before the fall
const BASE = { hi: 3200, lo: 210, t0: .03, d: .19, wave: 1, fm: null, mouth: [4600, 700, .62], p: .5, body: [150, .24], echo: [.0092, .42], dirt: 1.4, two: null, wob: null, up: 0, vol: 1 };

// The guns of each ship you can fly. `step` is the tune its barrels play one after the other.
export const SHIP_VOICES = {
  lodestar: { step: [1, .93, 1.05, .97] },                                                                                                                   // the classic: clean, bright, sure of itself
  quill: { hi: 4700, lo: 420, t0: .021, d: .13, wave: 3, mouth: [6400, 1500, .5], body: [230, .14], p: .4, echo: [.0055, .36], step: [1, 1.13] },              // light and quick, more "pyew"
  anvil: { hi: 1900, lo: 95, t0: .042, d: .23, wave: 2, mouth: [2700, 420, .7], body: [82, .5], p: .7, echo: [.0165, .4], dirt: 2, step: [1, .82] },          // an old bomber: "pow, pew"
  halberd: { hi: 2700, lo: 85, t0: .036, d: .26, fm: [.5, .7], mouth: [3800, 460, .72], body: [68, .6], dirt: 3, two: [.5, .012, .7], echo: [.021, .42], step: [1, .94, .89] },   // big guns, two at once
  heron: { hi: 2500, lo: 300, t0: .05, d: .24, wave: 0, fm: [2, .8], mouth: [3400, 900, .55], wob: [31, .05], body: [140, .3], echo: [.0125, .5], step: [1, 1.06] },               // round and warm, a little wobble
  stormcrow: { hi: 2200, lo: 150, t0: .04, d: .25, wave: 2, mouth: [3100, 560, .66], body: [96, .46], p: .62, dirt: 1.6, two: [1.5, .034, .42], echo: [.0145, .46], step: [1, .944, 1.06, .89] },   // deep double beat: "pa-pow, pa-pow"
  mirador: { hi: 5600, lo: 640, t0: .038, d: .27, wave: 0, fm: [3.01, 1.1], mouth: [8200, 2100, .3], body: [260, .1], p: .28, echo: [.0071, .62], dirt: 1, step: [1, 1.122, 1.26] },    // polished chrome: it rings
  sickle: { hi: 3500, lo: 250, t0: .032, d: .18, wave: 3, mouth: [5000, 900, .5], body: [140, .34], p: .55, dirt: 1.4, echo: [.0098, .38], step: [1.19, 1, .84] },                                // snappy, three falling notes: "pew, pew, pow"
  firebrand: { hi: 2950, lo: 175, t0: .027, d: .17, wave: 1, mouth: [4100, 620, .7], body: [118, .42], p: .72, dirt: 2.5, echo: [.0108, .36], step: [1, .89, 1.12, .84] },                              // hoarse and quick: "prow, prow"
  longjaw: { hi: 1750, lo: 70, t0: .046, d: .32, wave: 2, fm: [.5, .5], mouth: [2600, 380, .7], body: [58, .75], p: .8, dirt: 2.4, two: [.5, .018, .75], echo: [.024, .46], step: [1, .89] },          // two cannons with a long barrel: "pwoww"
  martlet: { hi: 5000, lo: 520, t0: .025, d: .15, wave: 0, fm: [1.5, .6], mouth: [6900, 1700, .5], body: [225, .14], p: .38, echo: [.0061, .4], step: [1, 1.122, 1.335, 1.122] },                     // it chirps: "pyip, pyip"
  skimmer: { hi: 3000, lo: 520, t0: .045, d: .2, wave: 0, fm: [1.5, .5], mouth: [3600, 1300, .6], body: [210, .3], p: .36, wob: [22, .06], echo: [.0088, .5], step: [1, 1.189, 1.06] },                                // a boat with a borrowed gun: round and wet, "pwip, pwip"
  turncoat: { hi: 4100, lo: 330, t0: .058, d: .24, wave: 0, mouth: [5600, 1500, .5], body: [180, .16], p: .42, echo: [.0113, .42], dirt: 1.3, step: [1, 1.09] },                            // a long, smooth "peeew"
};
// The laser you fit changes the word, the ship keeps its accent.
export const LASER_VOICES = {
  pulse: {},
  ion: { k: [1.12, 1.9, 1.25, 1.1], set: { wave: 0, wob: [74, .16] }, fm: 1.7, two: [1.5, .03, .4], body: .5 },          // "pyoo" with a crackle of current
  plasma: { k: [.56, .5, 1.6, 1.55], set: {}, body: 2.1, dirt: 1.5, two: [.75, .02, .55], mouth: .66, vol: 1.12 },       // "pwoom"
  scatter: { k: [1.05, 1.2, .8, .8], burst: [[1, 0, 1], [1.22, .017, .8], [.84, .034, .85]], p: 1.5, vol: .8 },          // "p-p-pew"
  needle: { k: [1.75, 1.5, 1.5, 2], set: { echo: [.0068, .74] }, two: [2.01, .004, .35], p: 1.6, body: 1.4, vol: 1.12 }, // "tsyeeew"
};
// Everyone else. Same recipe, never the same sound as yours.
export const FOE_VOICES = {
  shrike: { hi: 2600, lo: 330, t0: .05, d: .2, wave: 1, fm: [2, .5], mouth: [4300, 1300, .64], body: [190, .14], dirt: 1.7, echo: [.0078, .44] },                                      // ball fighter: a hollow "pyow"
  talon: { hi: 4000, lo: 480, t0: .03, d: .15, wave: 3, fm: [2, .4], mouth: [5800, 1700, .6], body: [240, .1], dirt: 1.6, echo: [.0067, .42] },                                       // interceptor: sharper, faster
  mauler: { hi: 1500, lo: 105, t0: .055, d: .3, wave: 2, fm: [1, .5], mouth: [2300, 460, .7], body: [74, .5], dirt: 2, echo: [.0148, .44] },                                         // bomber: "bwow"
  warden: { hi: 3100, lo: 230, t0: .042, d: .23, wave: 1, fm: [2, .5], mouth: [4800, 950, .62], body: [130, .35], dirt: 1.7, two: [.749, .03, .65], echo: [.0104, .44] },             // elite: two notes, a fourth apart
  brute: { hi: 2100, lo: 140, t0: .03, d: .2, wave: 2, fm: [.5, .7], mouth: [2900, 740, .68], body: [105, .4], p: .8, dirt: 2.2, echo: [.0128, .4] },                                 // clan raider: rough, home made
  locust: { hi: 5200, lo: 900, t0: .02, d: .1, wave: 0, fm: [2, .5], mouth: [6800, 2600, .5], body: [300, .05], p: .35, dirt: 1.4, echo: [.0053, .38] },                              // small and nasty: "tyew"
  vesper: { hi: 4300, lo: 150, t0: .05, d: .3, wave: 1, fm: [2, .5], mouth: [6400, 760, .62], body: [90, .35], dirt: 1.8, two: [.667, .036, .75], echo: [.0119, .5] },
  rake: { hi: 3700, lo: 190, t0: .028, d: .21, wave: 2, fm: [2, .5], mouth: [4900, 760, .64], body: [110, .35], dirt: 2, two: [1.26, .034, .75], echo: [.0109, .44] },
  hunter: { hi: 3300, lo: 120, t0: .026, d: .25, wave: 3, fm: [.5, .6], mouth: [5200, 560, .66], body: [80, .5], p: .9, dirt: 2, two: [.5, .04, .85], echo: [.0136, .46] },
  sentry: { hi: 1750, lo: 260, t0: .038, d: .2, wave: 2, mouth: [2600, 1000, .7], body: [150, .3], dirt: 1.7, echo: [.019, .46] },
  turret: { hi: 1650, lo: 150, t0: .046, d: .28, wave: 1, fm: [1, .5], mouth: [2700, 600, .68], body: [92, .45], p: .7, dirt: 1.9, echo: [.0235, .44] },
  clangun: { hi: 1450, lo: 190, t0: .03, d: .23, wave: 2, fm: [.5, .7], mouth: [2300, 720, .7], body: [100, .45], p: .85, dirt: 2.2, echo: [.0172, .44] },                             // clan turret: a junkyard cannon
  heavy: { hi: 1050, lo: 48, t0: .085, d: .62, wave: 1, fm: [.5, 2], mouth: [1900, 230, .74], body: [46, 1.5], p: .9, dirt: 3, two: [.66, .02, .6], echo: [.034, .5], vol: 1.25 },
  ourA: { lo: 260, d: .17, body: [170, .2] }, ourB: { hi: 4500, lo: 460, t0: .021, d: .12, wave: 3, mouth: [6200, 1600, .5], body: [230, .1], echo: [.0055, .36] },
  halo: { hi: 3000, lo: 260, t0: .03, d: .17, wave: 1, mouth: [4200, 900, .6], body: [150, .2], p: .5, echo: [.0084, .34] },
  thorn: { hi: 4200, lo: 420, t0: .02, d: .12, wave: 3, mouth: [6000, 1500, .5], body: [220, .12], p: .42, echo: [.006, .34] },
  manta: { hi: 1900, lo: 120, t0: .05, d: .28, wave: 2, mouth: [2600, 480, .7], body: [84, .5], p: .7, echo: [.015, .4], two: [.75, .02, .4] },
  gunner: { hi: 2600, lo: 340, t0: .02, d: .12, wave: 2, mouth: [3600, 1100, .6], body: [160, .3], p: .7, echo: [.0125, .36] },
  drone: { hi: 6100, lo: 1200, t0: .017, d: .09, wave: 0, fm: [2, .8], mouth: [8000, 3000, .4], body: [300, .03], p: .25, dirt: 1, echo: [.0031, .46] },
};

const TAU = Math.PI * 2, tri = (x) => 1 - 4 * Math.abs(x - Math.round(x));
const WAVE = [
  (x) => Math.sin(TAU * x) + .22 * Math.sin(TAU * 2 * x),
  (x) => { x -= Math.floor(x); return (1 - 2 * x) * .9; },
  (x) => Math.tanh(3.2 * Math.sin(TAU * x)) * .8,
  (x) => tri(x) * .7 + .45 * Math.sin(TAU * 3 * x),
];
// One voice into a buffer. `k` is the pitch of this barrel, `rnd` gives small differences between takes.
function strike(out, at, sr, V, k, amp, rnd) {
  const n = Math.min(out.length - at, Math.ceil(sr * V.d * 1.6)), osc = WAVE[V.wave], hi = V.hi * k * (1 + (rnd() - .5) * .05), lo = V.lo * k, dt = 1 / sr, over = 2; let ph = 0, fmPh = rnd(), low = 0, band = 0, bph = 0;
  for (let i = 0; i < n; i++) {
    const t = i * dt, f = lo + (hi - lo) / (1 + t / V.t0) ** 2, w = V.wob ? 1 + V.wob[1] * Math.sin(TAU * V.wob[0] * t) : 1, env = Math.min(1, t / .0012) * Math.exp(-t / (V.d * .3)) * Math.min(1, (n - i) / (sr * .008));
    // The mouth: a ringing low-pass that closes with the note, run twice per sample so it stays calm at the top.
    const m = V.mouth[1] * k ** .5 + (V.mouth[0] - V.mouth[1]) * Math.exp(-t / (V.t0 * 1.7)), g = 2 * Math.sin(Math.PI * Math.min(.22, m / (sr * over))), q = 1.25 - V.mouth[2] * 1.1; let s = 0;
    for (let j = 0; j < over; j++) { fmPh += f * (V.fm ? V.fm[0] : 1) * dt / over; ph += f * w * dt / over; const x = osc(ph + (V.fm ? V.fm[1] / TAU * Math.sin(TAU * fmPh) * Math.exp(-t / (V.d * .5)) : 0)); low += g * band; band += g * (x - low - q * band); s += low; }
    let y = Math.tanh(s / over * V.dirt) / Math.tanh(V.dirt) * env * .8;
    if (t < .02) y += (rnd() * 2 - 1) * V.p * Math.exp(-t / .0032) * .8;                               // "p"
    if (V.body[1]) { bph += V.body[0] * (1 + 2.6 * Math.exp(-t / .016)) * dt; y += Math.sin(TAU * bph) * V.body[1] * .5 * Math.min(1, t / .002) * Math.exp(-t / (V.d * .34)); }
    out[at + i] += y * amp;
  }
}
const merge = (own) => ({ ...BASE, ...own });
// What a ship sounds like with a certain laser in it.
export function voiceOf(ship, laser) {
  const V = merge(SHIP_VOICES[ship] || {}), L = LASER_VOICES[laser] || {}, k = L.k || [1, 1, 1, 1], S = L.set || {}; const o = { ...V, ...S, hi: V.hi * k[0], lo: V.lo * k[1], t0: V.t0 * k[2], d: V.d * k[3] };
  if (L.fm) o.fm = V.fm ? [V.fm[0], V.fm[1] * L.fm] : [2, .7 * L.fm]; if (S.wave === 0 && V.wave) o.wave = V.wave === 1 ? 0 : V.wave; if (L.two) o.two = V.two ? [V.two[0], V.two[1], Math.min(.9, V.two[2] * 1.2)] : L.two; if (L.body) o.body = [V.body[0] * (laser === 'plasma' ? .75 : 1), Math.min(1.6, V.body[1] * L.body)]; if (L.dirt) o.dirt = V.dirt * L.dirt; if (L.mouth) o.mouth = [V.mouth[0] * L.mouth, V.mouth[1] * L.mouth, V.mouth[2]]; if (L.p) o.p = V.p * L.p; if (L.vol) o.vol = V.vol * L.vol;
  if (laser === 'needle') o.mouth = [V.mouth[0] * 1.6, V.mouth[1] * 1.3, V.mouth[2]]; o.burst = L.burst; return o;
}
export const foeVoice = (type) => merge(FOE_VOICES[type] || FOE_VOICES.shrike);
// Draws one take. All voices come out equally loud to the ear, then `vol` sets them apart on purpose.
export function draw(V, sr, k = 1, rnd = Math.random) {
  const tail = V.echo[1] > .001 ? V.echo[0] * Math.min(9, Math.log(.02) / Math.log(V.echo[1])) : 0, len = Math.ceil(sr * (V.d * 1.6 + (V.burst ? .04 : 0) + (V.two ? V.two[1] : 0) + tail)), out = new Float32Array(len);
  for (const [p, at, a] of V.burst || [[1, 0, 1]]) { strike(out, Math.floor(at * sr), sr, V, k * p, a, rnd); if (V.two) strike(out, Math.floor((at + V.two[1]) * sr), sr, { ...V, p: 0, body: [0, 0] }, k * p * V.two[0], a * V.two[2], rnd); }
  // Metal echo, duller each time round.
  const D = Math.max(1, Math.round(V.echo[0] * sr)), fb = V.echo[1]; let lp = 0; if (fb) for (let i = D; i < len; i++) { lp += .62 * (out[i - D] - lp); out[i] += lp * fb; }
  // Loudness of the loudest 40 ms, with the lows counted less because small speakers and ears lose them.
  let hp = 0, prev = 0, e = 0, best = 1e-9, peak = 1e-9; const W = Math.round(.04 * sr), a = 1 - TAU * 250 / sr, h = new Float32Array(len); for (let i = 0; i < len; i++) { hp = a * (hp + out[i] - prev); prev = out[i]; h[i] = hp; e += hp * hp - (i >= W ? h[i - W] ** 2 : 0); if (e > best) best = e; if (Math.abs(out[i]) > peak) peak = Math.abs(out[i]); }
  const g = Math.min(.2 / Math.sqrt(best / W), 1.05 / peak) * V.vol; for (let i = 0; i < len; i++) { const x = out[i] * g * Math.min(1, (len - i) / (sr * .01)); out[i] = Math.abs(x) > .7 ? Math.sign(x) * (.7 + .28 * Math.tanh((Math.abs(x) - .7) / .28)) : x; }
  return out;
}
