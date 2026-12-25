// When to draw, how far the game moves on for each frame, and how sharp the picture can be. All three have to agree with the frame rate limit,
// the one in Settings and the one the Steam Deck itself puts on a game.
export const RATES = [30, 45, 60, 90, 120], SPEEDS = [40, 45, 48, 50, 60, 72, 75, 80, 90, 100, 120, 144, 165, 240];
export const pace = { limit: 120, screen: 60, every: 0, soft: false };
const near = (ms, k) => { const f = 1000 / ms, s = SPEEDS.reduce((a, r) => (Math.abs(r - f) < Math.abs(a - f) ? r : a)); return Math.abs(s - f) < f * k ? s : 0; };

// ---- When. The browser calls once per refresh; due() says whether to draw on this one. A limit only ever draws every second, third... refresh, so that
// every frame stays on the screen for the same time: 60 on a 90 Hz screen would be one refresh, two refreshes, one, two, and that is seen as stutter.
// pace.every = 0: every call is drawn, because the screen, the device or a limiter outside the game is no faster than the limit. Otherwise the time between two frames.
let last = 0, next = 0, gaps = [], mean = 0, seen = 0, known = false, odd = false, less = 0;
export function probe() { pace.every = 0; mean = 0; seen = less = 0; }   // look again at how fast it really goes: after a pause, on a new screen, with another limit
export const share = (screen, limit = pace.limit) => Math.max(1, Math.ceil(screen / limit - .05));   // one frame per so many refreshes
export function due(t) {
  const gap = t - last; last = t; if (gap > 2 && gap < 100) { gaps.push(gap); seen++; mean += (gap - mean) * Math.max(.05, 1 / seen); }
  // The true refresh is what the shorter gaps have in common. The longer ones are frames that took too long.
  if (gaps.length >= 40) { const s = gaps.sort((a, b) => a - b), m = s[8], l = s.filter((x) => Math.abs(x - m) < m * .2), g = l.reduce((a, b) => a + b, 0) / l.length; pace.screen = near(g, .04) || 1000 / g; gaps = []; known = true; if (pace.every && !odd) { if (pace.screen > pace.limit * 1.04) { less = 0; pace.every = share(pace.screen) * 1000 / pace.screen; } else if (s[1] < g * .7) less = 0; else if (++less > 2) probe(); } }   // a screen that got slower, not only a few frames that did
  if (!pace.every) {
    if (seen < 24 || !known || mean * pace.limit > 943) return true;   // not faster than the limit
    // Drawn freely, a limiter outside may still hold it at a rate that does not go into the browser's own: then that rate is the one the screen shows.
    const own = pace.screen, out = near(mean, .015); odd = !!out && out <= 60 && out < own * .97 && Math.abs(own / out - Math.round(own / out)) > .04; const base = odd ? out : own; pace.every = share(base) * 1000 / base; next = t + pace.every; return true;
  }
  if (t + Math.min(500 / pace.screen, pace.every * .3) < next) return false; next = t + pace.every; return true;
}

// ---- How far. Under the Steam Deck's limiter frames reach the screen evenly, but the browser calls in ticks of a clock of its own: 11, 22, 11, 22 ms for frames that
// are all shown for 16.7. Moving the game by those numbers makes it stutter. So there (`soft`) each step is the usual time between frames, and what is left over
// is paid back a little at a time, so that the game keeps to the real time. On other screens the browser's clock is the screen's, and is used as it is.
let usual = 0, owed = 0;
export function step(ms) {
  if (!pace.soft || !usual || ms > 120 || ms > usual * 3.2) { usual = Math.min(ms, 50); owed = 0; return Math.min(ms, 50); }
  usual += (Math.min(ms, usual * 2.2) - usual) * .07; const s = Math.max(usual * .6, Math.min(usual * 1.4, usual + owed * .09)); owed += ms - s; return Math.min(s, 50);
}

// ---- How sharp. One rung lower on the ladder when frames take too long, one higher when there is time again. If less work does not make it any faster, then the graphics
// chip was not the reason but a limiter: it goes back to exactly where it was and takes that speed as the goal from then on.
export const aim = () => pace.every || Math.max(1000 / 60, 1000 / pace.limit);
export class Sharp {
  constructor(rung, rungs) { this.rung = rung; this.end = rungs - 1; this.wait = 600; this.hold = this.rest = 0; this.reset(); }
  reset() { this.sum = this.n = this.cap = this.was = this.rest = 0; if (this.from >= 0) this.rung = this.from; this.from = -1; }
  // ms: since the last frame. gpu: how long the graphics chip worked on one, 0 if that is not known.
  feed(ms, gpu = 0, goal = aim()) {
    this.hold--; this.rest--; if (ms > 200) return this.rung; this.sum += ms; if (++this.n < (this.from >= 0 ? 45 : 90)) return this.rung;
    const avg = this.sum / this.n; this.sum = this.n = 0; if (this.cap && avg < this.cap * .92) this.cap = 0;
    if (this.from >= 0) { if (avg < this.was * .94) { this.wait *= 2 ** (this.rung - this.from - 1); this.hold = this.wait; this.from = -1; } else if (this.rung < this.end && this.rung - this.from < 3) return ++this.rung; else { this.rest = 1500; this.cap = this.was; this.rung = this.from; this.from = -1; return this.rung; } }
    if (avg > Math.max(goal + 2.3, this.cap * 1.12)) { if (gpu && gpu < goal * .8) this.cap = avg; else if (this.rung < this.end && (this.rest < 0 || avg > this.cap * 1.35)) { this.from = this.rung++; this.was = avg; this.wait *= 2; this.hold = this.wait; } }
    else if (this.rung > 0 && this.hold < 0 && avg < Math.max(goal, this.cap) + .9 && !(gpu > goal * .8)) { this.rung--; this.hold = this.wait; }
    return this.rung;
  }
}
// How long the graphics chip needs for a frame, asked now and then, where the browser can tell.
export class Chip {
  constructor(gl) { this.gl = gl; this.x = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.ms = 0; this.k = 0; this.q = null; }
  begin() { if (!this.x || this.q || ++this.k % 12) return; this.q = this.gl.createQuery(); this.gl.beginQuery(this.x.TIME_ELAPSED_EXT, this.q); this.on = true; }
  end() {
    const g = this.gl; if (this.on) { g.endQuery(this.x.TIME_ELAPSED_EXT); this.on = false; return; } if (!this.q || !g.getQueryParameter(this.q, g.QUERY_RESULT_AVAILABLE)) return;
    if (!g.getParameter(this.x.GPU_DISJOINT_EXT)) { const m = g.getQueryParameter(this.q, g.QUERY_RESULT) / 1e6; if (m > 0 && m < 200) this.ms += (m - this.ms) * (this.ms ? .2 : 1); } g.deleteQuery(this.q); this.q = null;
  }
}

// ---- What it means for the player, under the setting.
export const given = () => Math.round(pace.screen / share(pace.screen));
export function aboutRate(deck) {
  const s = Math.round(pace.screen), n = pace.limit, got = given(); if (n > s) return `This screen shows ${s} a second right now, so you get ${s}.`;
  if (got < n * .97) return `This screen refreshes ${s} times a second. ${n} would be uneven on it, so you get a steady ${got}.${deck ? ` For ${n}, choose 120 here and set the Deck's own limit to ${n}.` : ''}`;
  return n <= 45 ? 'Saves battery and keeps the device cooler.' : 'Frames a second. Lower saves battery.';
}
