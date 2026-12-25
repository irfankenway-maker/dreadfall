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
// But two clocks never quite agree, and a busy moment leaves a row that nothing would ever shorten again: from then on everything is seen 50 ms late. Only a call that had to wait
// for the screen tells when the screen took a frame, and the browser dates such a call back to its own last beat, so `late` is needed: how long after its time it really came.
// Now and then, and after every busy moment, the row is filled on purpose for a tenth of a second (`sound`). That gives the screen's own clock, and the frames after it are
// timed to be ready just before the screen wants them. The screen goes on showing a new frame every time; only the first two times, while the length of the row is being found out, one frame stays for two turns.
// Where the Deck does not tell, everything is drawn for a moment, to see how many frames get through. `base` is the rate that the limit then divides.
const SLACK = 1.1, own = (rate) => Math.abs(rate / pace.screen - 1) < .03, real = () => (pace.soft && pace.panel ? pace.panel / Math.ceil(pace.panel / (pace.screen * 1.03)) : pace.screen);   // no more than the browser can call, but always evenly on the screen
export const share = (rate, limit = pace.limit) => { const k = Math.max(1, Math.ceil(rate / (limit * SLACK))); return k > 1 && rate / k < 28 ? k - 1 : k; };   // one frame per so many refreshes; a rate just over the limit is let through whole, and it never gets as slow as 22 or 24
const whole = (x, by) => Math.abs(x - Math.round(x)) < by;
// Can a rate that something else imposes be divided? Only if it is far enough above the limit (60 stays 60 with a limit of 45, not 30), and if the longer time is a whole number of
// the browser's own calls too: nothing waits in the row then to hide the difference.
const fits = (rate) => { const k = rate / pace.limit, n = share(rate); return n < 2 || (k > 1.7 || whole(k, .03)) && whole(n * pace.screen / rate, .05); };
let last = 0, next = 0, base = 0, free = 0, idle = false, gaps = [], known = false, less = 0;       // the clock
let hush = 0, calls = [], skip = 0, n = 0, sum = 0, all = 0, took = 0, first = 0, miss = 0;          // finding out
let quick = false, since = 0, again = 3e4, asked = -1e9, low = 0, drawn = [];   // checking later
let came = 0, was = 0, drew = false, full = 0, rough = 0, behind = 0, lag = 0, need = 9;   // came: when the last call really was there, was: the browser's time for it. full: how often the calls wait for the screen now. rough: when it was last too busy. need: ms of work for one frame
let beat = 0, off = 1, pop = 0, heard = 0, depth = 4, sound = 0, hits = [], mark = 0, tail = 0, ask = 0, dull = 0, vain = 0, lead = 0, left = 0, more = 0, rest = 3e3, spare = 5, peak = 0, wanted = 0, shown = 0, guess = 2, bumps = 0, bump = 0, roomy = false;   // the screen's clock and the row, see lock()
const fresh = () => { n = sum = all = took = first = miss = less = 0; };
export function probe() { pace.every = 0; pace.sure = !pace.soft; hush = pace.soft && !(known && pace.panel) ? 24 : 0; calls = []; quick = false; again = 3e4; skip = 0; fresh(); }   // look again at how fast it goes: on a new screen, with another limit, back in the window
// The Deck says how often its screen refreshes now, and what its limiter is set to. The second number can be an old one, so a change of it only means: look again.
let news = ''; export function told(hz, limit = 0) { const s = hz + ' ' + limit; if (s === news) return; news = s; const near = Math.abs(hz / pace.panel - 1) < .03; pace.panel = hz > 20 && hz < 400 ? hz : 0; pace.out = 0; beat = 0; if (!near) { depth = 4; guess = 2; spare = 5; } probe(); }
globalThis.addEventListener?.('deck-screen', (e) => told(e.detail.hz, e.detail.limit));   // from deck/main.cjs
const keeps = (t) => { while (drawn.length && t - drawn[0] > 1200) drawn.shift(); const k = drawn.length > 1200 / pace.every - 3; if (k) low = 0; else if (!low) low = t; return k; };   // do as many frames get through as planned? `low`: since when not
const doubt = (rate) => (pace.panel && Math.abs(rate / pace.panel - 1) < .01 ? .004 : .0015);   // the Deck tells whole numbers: 60 can be 59.8. A limiter that lets every second frame through is as exact as that, but can move by a turn
function hold(rate, t, went = rate) {
  if (!beat || Math.abs(rate / base - 1) > .003) { beat = 1000 / rate; pop = heard = 0; off = doubt(rate); }
  base = rate; free = went; pace.out = own(rate) ? 0 : rate; pace.every = (own(rate) || fits(rate) ? share(rate) : 1) * 1000 / rate; settle(pace.every); quick = false; pace.sure = true;
  since = ask = t; next = t + pace.every; drawn = []; low = full = rough = behind = lag = peak = sound = left = shown = 0; fresh(); return true;
}
// beat: how long the screen shows one frame, off: how wrong that can still be (a part of it), pop: a moment when it took one out of the row. heard: the one before, to compare with. mark: when the row was last filled, tail: when the last frame before that is on the screen (0: not known).
// depth: how many frames the row holds, guess: whether that still has to be found out.
const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1], after = (t) => pop + Math.ceil((t - pop) / beat) * beat;
const ahead = () => Math.min(beat * (depth - .1), need + 500 / pace.screen + 7 + spare + (roomy ? beat : 0));   // how long before the screen wants it a frame is best drawn: its own work, half a call because calls come when they come, and a little to spare; more if that has been too little, and one whole frame more (`roomy`) while the game keeps having small hitches, so that most of them are not seen. `spare` begins with 5: the browser and the Deck need some time for each frame too, which nothing here can measure, and it grows when frames come too late without a reason
export const room = (t) => (wanted ? wanted - t : 1e3);   // ms from now until the screen wants the frame that is being drawn
function lock() {
  const at = mid(hits.map((h, i) => h + (hits.length - 1 - i) * beat)), past = at - heard, k = Math.round(past / beat), miss = past - k * beat;
  if (heard && past * off < beat * .4) { if (Math.abs(miss) > Math.max(3, past * off * 1.5)) off = doubt(base); else if (past * off > 1.5 || past > 6e4) { beat += miss / k; off = Math.max(2e-5, 1.5 / past); } }
  heard = pop = at;
}
// Where the browser's beat is the screen's, whether frames wait only shows when the row is full, or when the chip has fallen behind for a moment. Then as many are left out, one by one.
function spill(c, ms, chip) {
  if (!left && c > more && c - rough > 120) { if (full > (peak ? .4 : .7) && !(chip > ms * .95)) { left = (guess > 1 ? 3 : depth) - 1; rest = c - more < 4e3 ? Math.min(rest * 2, 12e4) : 3e3; } else if (peak && !lag) left = peak > ms * .25 ? Math.min(2, Math.ceil(peak / ms)) : 0; if (!lag) peak = 0; }
  if (!left || c < more) return false; more = c + (--left ? 250 : rest); full = 0; drew = false; return true;
}
function open(fast) { pace.every = 0; if (!fast) pace.sure = false; quick = fast; skip = 11; drew = false; fresh(); settle(1000 / free); return true; }   // draw everything for a moment. The first calls only fill the row, so they do not count
// late: ms from the browser's time for this call until it really came. work: ms the game itself needed for the last frame, chips: what the graphics chip needed for those that got ready since, `chip` usually (0: not known).
export function due(t, still = false, late = 0, work = 0, chips = [], chip = 0) {
  const gap = t - last; last = t; if (gap > 2 && gap < 100) gaps.push(gap);
  // First, where a limiter may be at work: a few calls without drawing. Nothing holds them back, so they show how often the browser really calls.
  if (still) { idle = true; low = 0; drawn.length = 0; if (hush && pace.soft) hush = 24; }
  if (hush && !still) { hush--; if (gap < 100) calls.push(gap); const l = calls.slice(-7), a = Math.min(...l), b = Math.max(...l); if (hush && (l.length < 7 || calls.length < 9 || b > a * 1.5)) return false; hush = 0; const g = l.sort((x, y) => x - y)[3] || 1000 / 60; pace.screen = near(g, .06) || 1000 / g; known = true; gaps = []; skip = 6; idle = false; }
  // The browser's rate is what the shorter gaps have in common. The longer ones are frames that took too long, or that a limiter held back.
  if (gaps.length >= 40) {
    const s = gaps.sort((a, b) => a - b), m = s[4], l = s.filter((x) => Math.abs(x - m) < m * .2), g = l.reduce((a, b) => a + b, 0) / l.length, f = near(g, .04) || 1000 / g; gaps = [];
    const by = m * pace.screen / 1000; if (pace.soft && known && !still && pace.every && !own(base)) { less = by > 1.1 && !whole(by, .2) ? less + 1 : 0; if (less > 1) { known = false; probe(); } }   // late calls are still whole beats apart: if not, the browser itself has changed its rate
    if (!pace.soft || !known || still || f > pace.screen * 1.03) { pace.screen = f; known = true; }
    if (pace.every && !still && (own(base) || !pace.soft)) { if (share(pace.screen) > 1) { less = 0; if (!own(base)) hold(real(), t); } else if (s[1] < g * .7) less = 0; else if (++less > 2) probe(); }   // slower for good, not only a few late frames
  }
  wanted = 0; if (still) { drew = false; sound = 0; return true; }   // behind the pause menu nothing is drawn, so nothing can be learned from how many frames get through
  const c = t + Math.min(100, Math.max(0, late)), tick = 1000 / pace.screen, top = real();
  if (idle) { idle = false; again = 3e4; came = c; was = t; if (pace.every && pace.soft && !pace.panel) return open(true); if (!pace.every) { fresh(); skip = 6; } next = t + pace.every; return true; }
  const wait = drew ? c - Math.max(came + work, was + tick) : 0, held = wait > tick * .2; if (drew) full += (held - full) * .1; came = c; was = t;   // did this call wait for something that is not the game? Then the row was full
  const e = pace.every || tick; if (pace.soft && drew) { if (work > e * .9 || wait > e) { rough = c; if (wait > e) behind = c; if (work > tick * .97 && late > tick * .2) peak = Math.max(peak, e * .5); } }   // the browser calls again at once after a call that came late: that is one frame too many
  if (pace.soft) for (const [m, left] of chips) { lag = Math.max(0, Math.min(lag + m - e, e * 3)); if (lag < 1) lag = 0; peak = Math.max(peak, lag); if (lag > e * .3 || m + lag > left) { rough = behind = c; if (c - bump > 700) bumps++; bump = c; } }   // has the chip fallen behind, or was a frame ready too late?
  const yes = () => { drew = true; drawn.push(t); return true; }, no = () => (drew = false);
  if (pace.every && !pace.soft) { if (t + Math.min(tick / 2, pace.every * .3) < next) return false; next = t + pace.every; return true; }
  if (pace.every) {
    if (t - since > again && !pace.panel && (own(base) || share(base) > 1)) return open(true);   // where the row can be filled, it shows by itself when something outside has changed
    if (drew) { const w = work + (chip || 5); need += (w - need) * (w > need ? (t - since < 1e3 ? .6 : .2) : .01); }
    // Fewer frames get through than planned: the screen takes fewer than it says, or the device is slow. Find out which, at most once a minute.
    if (!keeps(t) && t - low > 2500 && t - asked > 6e4) { asked = t; return open(false); }
    if (own(base)) {
      if (share(base) < 2 && spill(c, pace.every, chip)) return false;
      if (t + Math.min(tick / 2, pace.every * .3) < next) return no(); next = t + pace.every; return yes();
    }
    if (pace.every > beat * 1.5) { if (t + tick / 2 < next) return no(); next += pace.every; if (next < t) next = t + pace.every; return yes(); }
    if (!sound && !(rough && c - rough < 400) && (c > ask || rough && c - mark > 2e3 || full > .7 && c - mark > 1500 * 2 ** vain)) {
      if (full > .7 && c - mark < 3500 * 2 ** vain) { vain = Math.min(vain + 1, 6); if (vain > 2 && t - asked > 6e4) { asked = t; return open(false); } } else vain = 0;   // full again and again: something is slower than it says, or the graphics are. Less often each time, for it costs a frame
      if (full > .7 && !rough) spare = Math.min(spare + 3, 14); hits = []; tail = behind || full > .7 || !(shown > c - beat) ? 0 : shown; pace.even = 1e3; mark = c; sound = 1; return yes();
    }
    if (sound) {
      if (held) hits.push(c); else hits = []; if (hits.length < 3) { if (++sound < 20) return yes(); sound = rough = full = 0; pace.even = 0; if (!pace.panel && !dull) { dull = 1; asked = t; return open(false); } ask = c + 3e4 * 2 ** Math.min(4, dull++); next = c + pace.every; return yes(); }   // nothing ever waits here, so there is no row
      // How many does the row hold? Too many assumed costs one frame that stays for two turns, and the next count is right; too few assumed is never noticed. So it begins with 4, and checks the first count with one more.
      lock(); const n = tail && !behind ? Math.max(2, Math.min(4, Math.round((tail - hits[0]) / beat) + sound - 1)) : 0; let one = 0;
      if (n && guess > 1) { depth = n; guess = n < 4 ? 1 : 0; one = guess; } else if (n && guess) { if (n > depth) { depth = n; spare = 3; } guess = 0; } else if (n > depth) depth = n; else if (n && n < depth) spare = Math.min(spare + 2, 14);   // fuller than it should have been: some frame came too late
      sound = dull = full = rough = behind = 0; pace.even = 1; mark = c; ask = c + Math.max(600, Math.min(9e4, beat * .3 / off)); lead = ahead(); next = pop + (depth + one) * beat - lead; return no();
    }
    if (c + tick / 2 < next) return no(); wanted = shown = next + lead; const d = Math.max(-.05, Math.min(.4, ahead() - lead)); lead += d; next += beat - d; spare = Math.max(0, spare - 4e-4); bumps *= 1 - pace.every / 3e4; roomy = bumps > (roomy ? 1.5 : 4);
    if (c + need + 1 > shown) { shown = after(c + need + 1); next = Math.max(c - tick, Math.min(c + beat, shown + beat - lead)); if (c - bump > 700) bumps++; bump = c; } return yes();   // a call that came too late: this frame is on the screen later, and the next one right after it
  }
  if (pace.soft && pace.panel && !own(top) && !quick && t - asked > 1e4) return hold(top, t);   // the Deck has told: nothing to find out
  if (pace.soft) { if (pace.sure && !first && !quick && own(top) && spill(c, tick, chip)) return false; drew = true; }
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
let usual = 0, owed = 0, long = 0, few = [];
export function settle(ms) { usual = ms; owed = 0; few = []; }
export function step(ms) {
  const real = Math.min(ms, 50); if (!pace.soft || !usual) { settle(real); return real; }
  if (pace.even) { pace.even--; if (ms < 120) { if (Math.abs(usual / pace.every - 1) > .2) settle(pace.every); owed += ms - usual; return usual; } }   // a row that is filled and shortened on purpose: on the screen these frames are as even as all others
  if (ms > 120 || ms > usual * 2.4) { owed = 0; if (++long > 3) usual = real; return real; } long = 0;   // one frame that hung says nothing about the next ones
  few.push(ms); if (few.length > 4) few.shift(); const plan = pace.every, now = plan && usual > plan * 1.2 && ms < plan * 1.4 && few.at(-2) < plan * 1.4 ? plan : few.length > 3 ? (few[0] + few[1] + few[2] + few[3]) / 4 : usual; if (now < usual * .8 || now > usual * 1.25) usual = now;   // much quicker or slower than before: follow at once, or the game would race or crawl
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
    if (this.from >= 0) { if (avg < this.was * .94 || avg < goal * 1.015 && !(pace.soft && gpu > goal)) { this.hold = this.next(); this.from = -1; } else if (this.rung < this.end && this.rung - this.from < 3) return ++this.rung; else { this.rest = 1500; this.cap = this.was; this.rung = this.from; this.from = -1; return this.rung; } }
    const over = pace.soft && gpu > goal * (avg > goal * 1.003 ? .985 : 1.003) && avg > this.cap * 1.12;   // only just too slow is seen too: at 17 ms one frame in sixty stays for two turns
    if (avg > Math.max(goal * 1.02, this.cap * 1.12) || over) { if (pace.soft && gpu && gpu < goal * .8) this.cap = avg; else if (this.rung < this.end && (this.rest < 0 || avg > this.cap * 1.35)) { if (this.age < 900) { this.wait = Math.min(14400, Math.max(600, this.wait) * 2); this.bad = this.rung; } this.from = this.rung++; this.was = avg; this.hold = this.next(); } }
    else if (this.rung > 0 && this.hold < 0 && avg < top * 1.015 && !(gpu > top * (pace.soft ? .78 : .92))) { this.rung--; this.age = 0; this.hold = this.next(); }
    return this.rung;
  }
}
// How long the graphics chip needs for a frame, asked now and then, where the browser can tell.
export class Chip {
  constructor(gl) { this.gl = gl; this.x = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.ms = 0; this.k = 0; this.row = []; this.news = []; this.on = null; }
  begin() { if (!this.x || this.on || this.row.length > (pace.soft ? 5 : 0) || !pace.soft && ++this.k % 12) return; this.on = this.gl.createQuery(); this.gl.beginQuery(this.x.TIME_ELAPSED_EXT, this.on); }
  end() {
    const g = this.gl; if (this.on) { g.endQuery(this.x.TIME_ELAPSED_EXT); this.row.push([this.on, room(performance.now())]); this.on = null; if (!pace.soft) return; }
    while (this.row.length && g.getQueryParameter(this.row[0][0], g.QUERY_RESULT_AVAILABLE)) {
      const [q, left] = this.row.shift(), m = g.getParameter(this.x.GPU_DISJOINT_EXT) ? 0 : g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; g.deleteQuery(q); if (m > 0 && m < 200) { this.ms += (m - this.ms) * (this.ms ? (pace.soft ? .03 : .2) : 1); this.news.push([m, left]); if (this.news.length > 12) this.news.shift(); }
    }
  }
  take() { const n = this.news; if (n.length) this.news = []; return n; }   // the times that came in since it was last asked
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
