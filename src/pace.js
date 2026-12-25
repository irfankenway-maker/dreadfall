// When to draw, how far the game moves on for each frame, and how sharp the picture can be. All three have to agree with the frame rate limit,
// the one in Settings and the one the Steam Deck itself puts on a game.
export const RATES = [30, 45, 60, 90, 120], SPEEDS = [30, 40, 45, 48, 50, 55, 60, 65, 70, 72, 75, 80, 85, 90, 100, 120, 144, 165, 240];
// screen: how often the browser says the screen refreshes. out: how often frames really get through, where a limiter outside the game holds them below that, else 0.
// every: the time between two frames, or 0 where every call is drawn because nothing is faster than the limit anyway. soft: see step().
export const pace = { limit: 120, screen: 60, out: 0, every: 0, soft: false };
const near = (ms, k) => { const f = 1000 / ms, s = SPEEDS.reduce((a, r) => (Math.abs(r - f) < Math.abs(a - f) ? r : a)); return Math.abs(s - f) < f * k ? s : 0; };

// ---- When. The browser calls once per refresh; due() says whether to draw on this one. A limit only ever draws every second, third... refresh, so that
// every frame stays on the screen for the same time: 60 on a 90 Hz screen would be one refresh, two refreshes, one, two, and that is seen as stutter.
// First everything is drawn for a moment, to see how fast it goes: the Deck's limiter may let 60 through while the browser still calls 90 times. `base` is what is then divided.
let last = 0, next = 0, gaps = [], known = false, less = 0, n = 0, sum = 0, all = 0, took = 0, first = 0, miss = 0, base = 0, free = 0, since = 0, again = 3e4, quick = false, idle = false;
const SLACK = 1.1, fresh = () => { n = sum = all = took = first = miss = less = 0; };
export const share = (rate, limit = pace.limit) => Math.max(1, Math.ceil(rate / (limit * SLACK)));   // one frame per so many refreshes; a rate just over the limit is let through whole
const fits = (rate) => { const k = rate / pace.limit; return share(rate) < 2 || Math.abs(k / Math.round(k) - 1) < .02; };   // can a rate that something else imposes be divided evenly?
export function probe() { pace.every = 0; quick = false; again = 3e4; fresh(); }   // look again at how fast it goes: on a new screen, with another limit, back in the window
function hold(rate, t, went) { base = rate; free = went; pace.out = rate === pace.screen ? 0 : rate; pace.every = share(rate) * 1000 / rate; settle(pace.every); quick = false; since = t; next = t + pace.every; fresh(); return true; }
function look() { pace.every = 0; quick = true; fresh(); settle(1000 / free); return true; }   // a quarter of a second at full rate: has a limiter outside been switched on or off?
export function due(t, still = false) {
  const gap = t - last; last = t; if (gap > 2 && gap < 100) gaps.push(gap);
  // The true refresh is what the shorter gaps have in common. The longer ones are frames that took too long.
  if (gaps.length >= 40) {
    const s = gaps.sort((a, b) => a - b), m = s[4], l = s.filter((x) => Math.abs(x - m) < m * .2), g = l.reduce((a, b) => a + b, 0) / l.length; pace.screen = near(g, .04) || 1000 / g; gaps = []; known = true;
    if (pace.every && !pace.out && !still) { if (share(pace.screen) > 1) { less = 0; if (Math.abs(pace.screen / base - 1) > .03) hold(pace.screen, t, pace.screen); } else if (s[1] < g * .7) less = 0; else if (++less > 2) probe(); }   // slower for good, not only a few late frames
  }
  if (still) { idle = true; return true; }   // behind the pause menu nothing is drawn, so nothing can be learned from how fast that goes
  if (idle) { idle = false; again = 3e4; if (pace.every && pace.soft) return look(); fresh(); return true; }
  if (pace.every) { if (pace.soft && t - since > again) return look(); if (t + Math.min(500 / pace.screen, pace.every * .3) < next) return false; next = t + pace.every; return true; }
  if (gap < 45) { n++; sum += gap; } if (n < 24 || !known) return true; const went = n * 1000 / sum;
  if (quick) { quick = false; if (Math.abs(went / free - 1) < .05) { again = Math.min(again * 2, 24e4); return hold(base, t, free); } }
  if (share(went) < 2) { if (n >= 90) { pace.out = went < pace.screen * .97 && near(1000 / went, .012) || 0; fresh(); } return true; }   // no faster than the limit
  const own = pace.screen; if (!pace.soft || went > own * .96) return hold(own, t, went); if (n < 90) return true;
  // Slower than the browser calls, yet faster than the limit. A device that is a little slow wavers; a limiter outside does not. Its rate is halved if that comes out even, else it simply counts.
  if (all && Math.abs(went / first - 1) > .025) { if (miss++) return hold(own, t, own); all = took = 0; } if (!all) first = went; all += n; took += sum; n = sum = 0; if (all < 360) return true;
  const r = near(took / all, .005); if (!r) return hold(own, t, own); if (fits(r)) return hold(r, t, r); fresh(); pace.out = r; return true;
}

// ---- How far. Under the Steam Deck's limiter frames reach the screen evenly, but the browser calls in ticks of a clock of its own: 11, 22, 11, 22 ms for frames that
// are all shown for 16.7. Moving the game by those numbers makes it stutter. So there (`soft`) each step is the usual time between frames, and what is left over
// is paid back a little at a time, so that the game keeps to the real time. On other screens the browser's clock is the screen's, and is used as it is.
let usual = 0, owed = 0, long = 0;
export function settle(ms) { usual = ms; owed = 0; }
export function step(ms) {
  const real = Math.min(ms, 50); if (!pace.soft || !usual) { settle(real); return real; }
  if (ms > 120 || ms > usual * 2.4) { owed = 0; if (++long > 3) usual = real; return real; } long = 0;   // one frame that hung says nothing about the next ones
  usual += (ms - usual) * .07; const s = Math.max(usual * .6, Math.min(usual * 1.4, usual + owed * .09)); owed += ms - s; return Math.min(s, 50);
}

// ---- How sharp. One rung lower on the ladder when frames take too long, one higher when there is time again. If less work does not make it any faster, then the graphics
// chip was not the reason but a limiter: it goes back to exactly where it was and takes that speed as the goal from then on.
export const aim = () => pace.every || Math.max(1000 / 60, 1000 / pace.limit);
export class Sharp {
  constructor(rung, rungs) { this.rung = rung; this.end = rungs - 1; this.all = []; this.reset(); }
  reset() { this.all.length = this.cap = this.was = this.rest = this.hold = 0; this.wait = 600; this.age = 9999; this.up = false; if (this.from >= 0) this.rung = this.from; this.from = -1; }
  // ms: since the last frame. gpu: how long the graphics chip worked on one, 0 if that is not known.
  feed(ms, gpu = 0, goal = aim()) {
    if (goal !== this.goal) { this.goal = goal; this.all.length = 0; } this.hold--; this.rest--; this.age++; if (ms > 200) return this.rung; this.all.push(ms); if (this.all.length < (this.from >= 0 ? 45 : 90)) return this.rung;
    const a = this.all.sort((x, y) => x - y), k = Math.floor(a.length * .93); let avg = 0; for (let i = 0; i < k; i++) avg += a[i] / k; a.length = 0;   // a few that hung are not the picture's fault
    if (this.cap && avg < this.cap * .92) this.cap = 0; const top = Math.max(goal, this.cap);
    if (this.from >= 0) { if (avg < this.was * .94) { this.hold = this.wait; this.from = -1; } else if (this.rung < this.end && this.rung - this.from < 3) return ++this.rung; else { this.rest = 1500; this.cap = this.was; this.rung = this.from; this.from = -1; return this.rung; } }
    if (avg > Math.max(goal + 2.3, this.cap * 1.12)) { if (pace.soft && gpu && gpu < goal * .8) this.cap = avg; else if (this.rung < this.end && (this.rest < 0 || avg > this.cap * 1.35)) { this.from = this.rung++; this.was = avg; this.up = false; this.hold = this.wait = this.age < 900 ? Math.min(14400, this.wait * 2) : Math.min(1200, this.wait); } }
    else if (this.rung > 0 && this.hold < 0 && avg < top + .9 && !(gpu > top * .92)) { this.rung--; this.age = 0; if (this.up) this.wait = 600; this.up = true; this.hold = this.wait; }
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
export const given = () => { const r = pace.out || pace.screen; return Math.round(pace.out && !fits(r) ? r : r / share(r)); };
export function aboutRate(deck) {
  const s = Math.round(pace.screen), r = pace.out || s, n = pace.limit, got = given();
  if (n > r * SLACK) return `You get ${r} now, the most this screen${deck ? " or the Deck's own limit" : ''} allows.`;
  if (got > n * SLACK) return `The ${deck ? "Deck's own" : 'outside'} limit is at ${r}, so you get a steady ${r}. ${n} would be uneven with it.`;
  if (got < n * .9) return pace.out && deck ? `The Deck's own limit is at ${r}. ${n} would be uneven with it, so you get a steady ${got}.` : `${n} would be uneven on this ${s} Hz screen, so you get a steady ${got}.${deck && n > 30 ? ` For ${n}: choose 120 here, then set the Deck's frame limit to ${n}.` : ''}`;
  return n <= 45 ? 'Saves battery and keeps the device cooler.' : 'Frames a second. Lower saves battery.';
}
