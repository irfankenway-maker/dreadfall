// When to draw, how far the game moves on for each frame, and how sharp the picture can be. All three have to agree with the frame rate limit,
// the one in Settings and the one the Steam Deck itself puts on a game.
export const RATES = [30, 45, 60, 90, 120], SPEEDS = [30, 40, 45, 48, 50, 55, 60, 65, 70, 72, 75, 80, 85, 90, 100, 120, 144, 165, 240];
// screen: how often the browser believes the screen refreshes. panel: how often it really does, where somebody can tell (deck/screen.cjs asks the Steam Deck), else 0.
// sure: false while that is still being found out.
// out: how often frames really get through, where a limiter outside the game holds them below that, else 0. every: the time between two frames, or 0 where every call is drawn. soft: see step().
export const pace = { limit: 120, screen: 60, panel: 0, out: 0, every: 0, soft: false, sure: true };
const near = (ms, k) => { const f = 1000 / ms, s = SPEEDS.reduce((a, r) => (Math.abs(r - f) < Math.abs(a - f) ? r : a)); return Math.abs(s - f) < f * k ? s : 0; };

// ---- When. The browser calls once per refresh; due() says whether to draw on this one. A limit only ever draws every second, third... refresh, so that
// every frame stays on the screen for the same time: 60 on a 90 Hz screen would be one refresh, two refreshes, one, two, and that is seen as stutter.
// The Steam Deck's limiter turns an OLED screen of 90 down to 60 without telling the browser, which goes on calling 90 times a second. Drawn on every call, finished frames
// then wait in a row for the screen, and the controls feel late. Drawn on every second call, 45 frames are uneven on a screen of 60. So there each frame has its own
// moment, 60 a second, and is drawn on the call nearest to it: the row stays short.
// Where the Deck does not tell, everything is drawn for a moment, to see how many frames get through. `base` is the rate that the limit then divides.
const SLACK = 1.1, FAST = .9995, own = (rate) => Math.abs(rate / pace.screen - 1) < .03, real = () => (pace.soft && pace.panel ? pace.panel / Math.ceil(pace.panel / (pace.screen * 1.03)) : pace.screen);   // no more than the browser can call, but always evenly on the screen
export const share = (rate, limit = pace.limit) => { const k = Math.max(1, Math.ceil(rate / (limit * SLACK))); return k > 1 && rate / k < 28 ? k - 1 : k; };   // one frame per so many refreshes; a rate just over the limit is let through whole, and it never gets as slow as 22 or 24
const whole = (x, by) => Math.abs(x - Math.round(x)) < by;
// Can a rate that something else imposes be divided? Only if it is far enough above the limit (60 stays 60 with a limit of 45, not 30), and if the longer time is a whole number of
// the browser's own calls too: nothing waits in the row then to hide the difference.
const fits = (rate) => { const k = rate / pace.limit, n = share(rate); return n < 2 || (k > 1.7 || whole(k, .03)) && whole(n * pace.screen / rate, .05); };
let last = 0, next = 0, base = 0, free = 0, idle = false, gaps = [], known = false, less = 0;       // the clock
let hush = 0, calls = [], skip = 0, n = 0, sum = 0, all = 0, took = 0, first = 0, miss = 0;          // finding out
let quick = false, since = 0, again = 3e4, late = [], drawn = [], dry = -1e9, asked = -1e9, calm = 0, low = 0, trim = FAST, fill = 0, more = 0, left = 0;   // checking later
const fresh = () => { n = sum = all = took = first = miss = less = 0; };
export function probe() { pace.every = 0; pace.sure = !pace.soft; hush = pace.soft && !(known && pace.panel) ? 24 : 0; calls = []; quick = false; again = 3e4; calm = 0; late = []; skip = 0; fresh(); }   // look again at how fast it goes: on a new screen, with another limit, back in the window
// The Deck says how often its screen refreshes now, and what its limiter is set to. The second number can be an old one, so a change of it only means: look again.
// `trim` is how much the clock is held back, and begins a hair fast: a row that slowly fills can be noticed and shortened, one that runs dry cannot. For the same reason it always creeps back there, so that one wrong guess does not stay.
let heard = ''; export function told(hz, limit = 0) { const s = hz + ' ' + limit; if (s === heard) return; heard = s; pace.panel = hz > 20 && hz < 400 ? hz : 0; pace.out = 0; trim = FAST; probe(); }
globalThis.addEventListener?.('deck-screen', (e) => told(e.detail.hz, e.detail.limit));   // from deck/main.cjs
const keeps = (t) => { while (drawn.length && t - drawn[0] > 1200) drawn.shift(); const k = drawn.length > 1200 / pace.every - 3; if (k) low = 0; else if (!low) low = t; return k; };   // do as many frames get through as planned? `low`: since when not
function drain(t) { dry = fill = t; more = t; left = 2; }   // a full row is three long: leave out one picture now and one a little later. There are others waiting, so the screen still shows a new one every time
function hold(rate, t, went = rate, full = true) { const was = base; base = rate; free = went; pace.out = own(rate) ? 0 : rate; pace.every = (own(rate) || fits(rate) ? share(rate) : 1) * 1000 / rate; settle(pace.every); quick = false; pace.sure = true; since = fill = t; next = t + pace.every; late = []; drawn = []; left = low = 0; calm = t - asked < 12e3 && Math.abs(rate / was - 1) < .01 ? t + 6e4 : 0; if (full && !own(rate)) drain(t + 60); fresh(); return true; }
function open(fast) { pace.every = 0; if (!fast) pace.sure = false; quick = fast; skip = 6; late = []; fresh(); settle(1000 / free); return true; }   // draw everything for a moment. The first calls only fill the row, so they do not count
export function due(t, still = false) {
  const gap = t - last; last = t; if (gap > 2 && gap < 100) gaps.push(gap);
  // First, where a limiter may be at work: a few calls without drawing. Nothing holds them back, so they show how often the browser really calls.
  if (still) { idle = true; low = 0; drawn.length = 0; if (hush && pace.soft) hush = 24; }
  if (hush && !still) { hush--; if (gap < 100) calls.push(gap); const l = calls.slice(-7), a = Math.min(...l), b = Math.max(...l); if (hush && (l.length < 7 || calls.length < 9 || b > a * 1.5)) return false; hush = 0; const g = l.sort((x, y) => x - y)[3] || 1000 / 60; pace.screen = near(g, .06) || 1000 / g; known = true; gaps = []; skip = 6; idle = false; }
  // The browser's rate is what the shorter gaps have in common. The longer ones are frames that took too long, or that a limiter held back.
  if (gaps.length >= 40) {
    const s = gaps.sort((a, b) => a - b), m = s[4], l = s.filter((x) => Math.abs(x - m) < m * .2), g = l.reduce((a, b) => a + b, 0) / l.length, f = near(g, .04) || 1000 / g; gaps = [];
    if (!pace.soft || !known || still || f > pace.screen * 1.03) { pace.screen = f; known = true; }
    if (pace.every && !still && (own(base) || !pace.soft)) { if (share(pace.screen) > 1) { less = 0; if (!own(base)) hold(real(), t); } else if (s[1] < g * .7) less = 0; else if (++less > 2) probe(); }   // slower for good, not only a few late frames
  }
  if (still) return true;   // behind the pause menu nothing is drawn, so nothing can be learned from how many frames get through
  if (idle) { idle = false; again = 3e4; if (pace.every && pace.soft && !pace.panel) return open(true); if (!pace.every) { fresh(); skip = 6; } next = t + pace.every; return true; }
  const tick = 1000 / pace.screen, top = real(); if (gap < 100) trim = Math.max(FAST, trim - gap * 3e-9);
  if (pace.every) {
    if (pace.soft && t - since > again && (!pace.panel || pace.out && pace.out !== top)) return open(true);
    // Calls that come a little late again and again although all frames get through: they wait in a row after all, and leaving two out shortens it. `trim` learns from how long it took to fill.
    // If the row is full again at once, or fewer frames get through than planned, the screen takes fewer than it says, or the device is slow: find out which, at most once a minute.
    if (pace.soft) {
      let doubt = !keeps(t) && t - low > 2500; if (gap > tick * 1.6 && gap < tick * 2.5) late.push(t); while (late.length && t - late[0] > 1200) late.shift();
      if (!low && late.length > 3 && t > calm) {
        late = []; if (t - dry > 3000) { if (t - fill > 1e4) trim = Math.min(1.002, trim + Math.min(.0006, pace.every * 1.6 / (t - fill))); drain(t); } else { calm = t + 3e4; doubt = true; }
      }
      if (doubt && t - asked > 6e4) { asked = t; return open(false); }
    }
    if (left && t > more) { left--; more = t + 900; next = Math.max(next, t - tick) + pace.every; }
    if (own(base)) { if (t + Math.min(tick / 2, pace.every * .3) < next) return false; next = t + pace.every; drawn.push(t); return true; }
    if (t + tick / 2 < next) return false; next += pace.every * (share(base) > 1 ? 1 : trim); if (next < t) next = t + pace.every; drawn.push(t); return true;
  }
  if (pace.soft && pace.panel && !own(top) && !quick && t - asked > 1e4) return hold(top, t, top, false);   // the Deck has told: nothing to find out
  if (skip) { skip--; return true; } if (gap < 70) { n++; sum += gap; } if (n < 24 || !known) return true; const went = n * 1000 / sum; if (pace.soft && !pace.panel && !quick && n < 60) return true;   // a row fills up slowly where the limiter is only a little below
  if (quick) { quick = false; if (Math.abs(went / free - 1) < .05) { again = Math.min(again * 2, pace.out ? 6e4 : 24e4); return hold(base, t, free); } }
  if (!pace.soft || went > top * .96) { if (share(went) > 1 || !own(top)) return hold(top, t); if (n >= 90) { pace.sure = true; pace.out = 0; fresh(); } return true; }
  // Slower than the screen. A device that is a little slow wavers; a limiter outside does not. Its rate is divided if that comes out even, else it simply counts.
  if (n < 60) return true; const stay = () => { pace.sure = true; if (!own(top) || share(went) > 1) return hold(top, t); pace.out = 0; fresh(); return true; };
  if (first && Math.abs(went / first - 1) > .03) { if (miss++) return stay(); first = 0; }
  if (!first) { first = went; all = took = n = sum = 0; return true; } all += n; took += sum; n = sum = 0; if (all < (pace.panel ? 60 : 180)) return true;   // the first part is only there to compare with: the row was still filling
  const f = all * 1000 / took, k = Math.round(top / f), r = pace.panel ? (k > 1 && Math.abs(top / k / f - 1) < .015 ? top / k : 0) : near(1000 / f, .006); return r ? hold(r, t) : stay();
}

// ---- How far. Under the Steam Deck's limiter frames reach the screen evenly, but the browser calls in ticks of a clock of its own: 11, 22, 11, 22 ms for frames that
// are all shown for 16.7. Moving the game by those numbers makes it stutter. So there (`soft`) each step is the usual time between frames, and what is left over
// is paid back a little at a time, so that the game keeps to the real time. On other screens the browser's clock is the screen's, and is used as it is.
let usual = 0, owed = 0, long = 0;
export function settle(ms) { usual = ms; owed = 0; }
export function step(ms) {
  const real = Math.min(ms, 50); if (!pace.soft || !usual) { settle(real); return real; }
  if (ms > 120 || ms > usual * 2.4) { owed = 0; if (++long > 3) usual = real; return real; } long = 0;   // one frame that hung says nothing about the next ones
  usual += (ms - usual) * (pace.every ? .03 : .07); const s = Math.max(usual * .6, Math.min(usual * 1.4, usual + owed * .09)); owed += ms - s; return Math.min(s, 50);
}

// ---- How sharp. One rung lower on the ladder when frames take too long, one higher when there is time again. If less work does not make it any faster, then the graphics
// chip was not the reason but a limiter: it goes back to exactly where it was and takes that speed as the goal from then on.
export const aim = () => pace.every || Math.max(1000 / 60, 1000 / pace.limit);
export class Sharp {
  constructor(rung, rungs) { this.rung = rung; this.end = rungs - 1; this.all = []; this.reset(); }
  reset() { this.all.length = this.cap = this.was = this.rest = this.hold = 0; this.wait = 600; this.age = 9999; this.bad = -1; if (this.from >= 0) this.rung = this.from; this.from = -1; }
  next() { return this.rung - 1 <= this.bad ? this.wait : 600; }   // frames until it tries one sharper: longer each time for the one that was too much (`bad`), short for all others
  // ms: since the last frame. gpu: how long the graphics chip worked on one, 0 if that is not known.
  feed(ms, gpu = 0, goal = aim()) {
    if (!pace.sure) { this.all.length = 0; return this.rung; }
    if (goal !== this.goal) { this.goal = goal; this.all.length = 0; } this.hold--; this.rest--; if (++this.age > 900 && this.from < 0 && this.bad >= this.rung) { this.bad = this.rung - 1; this.wait = Math.max(600, this.wait / 4); } if (ms > 200) return this.rung; this.all.push(ms); if (this.all.length < (this.from >= 0 ? 45 : 90)) return this.rung;
    const a = this.all.sort((x, y) => x - y), k = Math.floor(a.length * .97); let avg = 0; for (let i = 0; i < k; i++) avg += a[i] / k; a.length = 0;   // a few that hung are not the picture's fault
    if (this.cap && avg < this.cap * .92) this.cap = 0; const top = Math.max(goal, this.cap);
    if (this.from >= 0) { if (avg < this.was * .94 || avg < goal * 1.015) { this.hold = this.next(); this.from = -1; } else if (this.rung < this.end && this.rung - this.from < 3) return ++this.rung; else { this.rest = 1500; this.cap = this.was; this.rung = this.from; this.from = -1; return this.rung; } }
    if (avg > Math.max(goal * 1.02, this.cap * 1.12)) { if (pace.soft && gpu && gpu < goal * .8) this.cap = avg; else if (this.rung < this.end && (this.rest < 0 || avg > this.cap * 1.35)) { if (this.age < 900) { this.wait = Math.min(14400, Math.max(600, this.wait) * 2); this.bad = this.rung; } this.from = this.rung++; this.was = avg; this.hold = this.next(); } }
    else if (this.rung > 0 && this.hold < 0 && avg < top * 1.015 && !(gpu > top * .92)) { this.rung--; this.age = 0; this.hold = this.next(); }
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
export const given = () => { const r = pace.out || real(); return Math.round(pace.out && !fits(r) ? r : r / share(r)); };
export const aboutRate = (deck) => about(deck) + (deck ? ` Screen now: ${Math.round(pace.panel || pace.screen)} Hz, ${pace.panel ? 'read from the Deck' : 'as measured'}.` : '');
function about(deck) {
  const s = Math.round(pace.panel || pace.screen), r = Math.round(pace.out || real()), n = pace.limit, got = given();
  if (n > r * SLACK) return `You get ${r} now, the most this screen${deck ? " or the Deck's own limit" : ''} allows.`;
  if (got > n * SLACK) return pace.out ? `The ${deck ? "Deck's own" : 'outside'} limit is at ${r}, so you get a steady ${got}. ${n} would be uneven with it.` : `${n} would be uneven on this ${s} Hz screen, so you get a steady ${got}.`;
  if (got < n * .9) return pace.out && deck ? `The Deck's own limit is at ${r}. ${n} would be uneven with it, so you get a steady ${got}.` : `${n} would be uneven on this ${s} Hz screen, so you get a steady ${got}.${deck && n > 30 ? ` For ${n}, set the Deck's own frame limit to ${n} too.` : ''}`;
  return n <= 45 ? 'Saves battery and keeps the device cooler.' : 'Frames a second. Lower saves battery.';
}
