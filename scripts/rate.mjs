// The real game under a frame rate limit: is every frame on the screen equally long, does the ship move evenly from one to the next, does the picture stay sharp?
// The screen, the browser's clock and a limiter outside the game are played here; the drawing itself is left out. Usage: npx vite --port 5199 & node scripts/rate.mjs [part of a name]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const url = process.env.URL || 'http://localhost:5199', only = process.argv[2], old = !!process.env.OLD, ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n.padEnd(44), x); if (!v) process.exitCode = 1; };
// panel: what the screen does. app: what the browser believes it does. ext: a limiter outside lets one frame through per so many refreshes. cost: ms of work per frame. want: frames a second.
const CASES = [
  ['Deck 90 Hz, game at 60', { panel: 90, limit: 60, cost: 8, want: 45 }], ['Deck 90 Hz, game at 45', { panel: 90, limit: 45, cost: 8, want: 45 }], ['Deck 90 Hz, game at 30', { panel: 90, limit: 30, cost: 8, want: 30 }], ['Deck 90 Hz, no limit', { panel: 90, limit: 120, cost: 8, want: 90 }],
  ['Deck 60 Hz, game at 60', { panel: 60, limit: 60, cost: 10, want: 60 }], ['Deck 60 Hz, game at 45', { panel: 60, limit: 45, cost: 10, want: 30 }],
  ['Deck limiter 60', { panel: 60, app: 90, limit: 120, cost: 8, want: 60 }], ['Deck limiter 60, game at 60', { panel: 60, app: 90, limit: 60, cost: 8, want: 60 }], ['Deck limiter 45', { panel: 90, ext: 2, limit: 120, cost: 8, want: 45 }], ['Deck limiter 40', { panel: 40, app: 60, limit: 120, cost: 8, want: 40 }], ['Deck limiter 30', { panel: 60, ext: 2, limit: 60, cost: 10, want: 30 }],
  ['Phone 120 Hz, game at 60', { panel: 120, limit: 60, cost: 6, want: 60, phone: 1 }], ['Phone 120 Hz, game at 90', { panel: 120, limit: 90, cost: 7, want: 60, phone: 1 }], ['Phone 120 Hz, game at 45', { panel: 120, limit: 45, cost: 7, want: 40, phone: 1 }], ['Phone 120 Hz, no limit', { panel: 120, limit: 120, cost: 7, want: 120, phone: 1 }],
  ['Slow device gets less sharp', { panel: 60, limit: 60, cost: 24, want: 60, slow: 1 }],
].filter((c) => !only || new RegExp(only).test(c[0]));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all([0, 1].map(async (phone) => {
  const list = CASES.filter((c) => !!c[1].phone === !!phone); if (!list.length) return;
  const ctx = await b.newContext(phone ? { viewport: { width: 832, height: 384 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile' } : { viewport: { width: 640, height: 400 } }), p = await ctx.newPage(); p.on('pageerror', (e) => ok('no errors', false, e.message));
  await p.goto(url + '/?debug'); await p.waitForFunction('window.sa', null, { timeout: 70000 }); await p.evaluate(() => sa.fly(0)); await p.waitForFunction("sa.state === 'play'", null, { timeout: 60000 });
  if (!old) ok(phone ? 'a phone keeps the browser\'s clock' : 'on Linux the steps are smoothed', (await p.evaluate(() => sa.pace.soft)) === !phone);
  await p.evaluate(() => {
    const real = requestAnimationFrame; let wait = null; window.requestAnimationFrame = (f) => ((wait = f), 1); window.bot = Object.assign(() => {}, { off: false });
    sa.renderer.render = () => {}; for (const k of ['begin', 'end']) sa.post[k] = () => {}; sa.auto = true; const g = sa.game; g.hurt = g.win = g.lose = () => {}; let clock = 1000; const cost = [1, .82, .7, .56, .42, .32]; let got = null; sa.loop((t, dt) => { got = dt; });
    window.play = (o) => {
      const { pace, sharp } = sa, first = sharp ? sharp.rung : 0, believed = 1000 / (o.app || o.panel), panel = 1000 / o.panel, hold = panel * (o.ext || 1); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, wob = () => (rnd() + rnd() + rnd() - 1.5) / 2.5;
      pace.limit = o.limit; sa.probe?.(); if (sharp) { sharp.reset(); sharp.wait = 600; } clock += 5000; const t0 = clock, queue = [], out = []; let busy = 0, next = 0, i = 0; const rungs = [first];
      while (clock < t0 + 32000) {
        clock = t0 + ++i * believed; const now = clock + wob(); while (queue.length && queue[0] <= now) queue.shift(); if (now < busy || queue.length >= 2) continue;
        if (i % 400 === 0) g.place(0, 600, 0, 0, 0); g.result = null; g.endT = 0; const was = g.p.pos.clone(); got = null; wait(now); if (got === null) continue;
        const c = o.cost * cost[sharp ? sharp.rung : 0] / cost[first] * (1 + .15 * wob()); busy = now + c; next = Math.max(next + hold - 1e-6, Math.ceil((now + c) / panel - 1e-6) * panel); queue.push(next); out.push([next, g.p.pos.distanceTo(was) / g.p.speed, got * 1000]); if (sharp && sharp.rung !== rungs.at(-1)) rungs.push(sharp.rung);
      }
      const late = out.filter((x) => x[0] > t0 + 17000), gaps = [], v = [], err = []; for (let k = 0; k + 1 < late.length; k++) { const d = late[k + 1][0] - late[k][0]; gaps.push(d); v.push(late[k + 1][1] / d); err.push(late[k + 1][2] - d); }
      const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, sd = (a, m = mean(a)) => Math.sqrt(mean(a.map((x) => (x - m) ** 2))); return { fps: 1000 / mean(gaps), uneven: sd(gaps), jump: Math.sqrt(mean(err.map((x) => x * x))), shake: sd(v) / mean(v) * 100, rungs, wide: sa.renderer.domElement.width };
    };
  });
  for (const [n, o] of list) { const r = await p.evaluate((o) => play(o), o), end = r.rungs.at(-1); ok(n, Math.abs(r.fps - o.want) < 1.5 && r.uneven < 1 && r.jump < 1.2 && (o.slow ? end > r.rungs[0] : end <= r.rungs[0]), `${r.fps.toFixed(1)} a second, uneven ${r.uneven.toFixed(1)} ms, steps off by ${r.jump.toFixed(1)} ms, ship's speed shakes ${r.shake.toFixed(1)}%, sharpness ${r.rungs.join('>')} (${r.wide} px)`); }
  await ctx.close();
}));
await b.close();
