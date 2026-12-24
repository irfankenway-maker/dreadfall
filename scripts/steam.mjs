// Renders the four Steam library pictures from the game itself into deck/art. Usage: npx vite --port 5199 & node scripts/steam.mjs [names] && python3 tools/logo.py
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const T = Math.PI / 3, NOVA = { sky: 'crimson', nova: 1 }, ART = {
  capsule: { size: [600, 900], m: 8, look: NOVA, view: { yaw: -.2, pitch: .3, dist: 2.35, fov: 46, aim: [0, .1, 0], roll: .1, ship: [.1, -.66, 50, .12, .2, -.42], wing: [[-.62, -.12, 95, .1, .2, -.3], [.66, -.14, 120, .1, .2, -.35]], shots: 26, seed: 11 } },
  'wide-capsule': { size: [920, 430], m: 8, look: NOVA, view: { yaw: T * 4, pitch: .28, dist: 1.75, fov: 42, aim: [.05, .12, .2], roll: -.05, ship: [.56, -.42, 36, .5, .14, -.5], wing: [[.12, -.66, 95, .5, .2, -.4]], shots: 18, seed: 5 } },
  hero: { size: [1920, 620], dpr: 2, m: 8, look: NOVA, view: { yaw: T * 4.05, pitch: .26, dist: 1.8, fov: 32, aim: [0, 0, .1], roll: .03, ship: [.62, -.34, 46, .5, .12, -.5], wing: [[.36, -.66, 100, .5, .15, -.4], [.88, .34, 130, .5, .15, -.4]], shots: 34, seed: 23 } },
  logo: { size: [1000, 800], logo: true },
};
fs.mkdirSync('deck/art', { recursive: true }); fs.mkdirSync('shots', { recursive: true }); const only = process.argv[2]?.split(','), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), jobs = Object.entries(ART).filter(([n]) => !only || only.includes(n)); let j = 0;
await Promise.all([0, 1].map(async () => { while (j < jobs.length) {
  const [name, A] = jobs[j++], p = await b.newPage({ viewport: A.logo ? { width: A.size[0], height: A.size[1] } : { width: A.size[0] >> 2, height: A.size[1] >> 2 }, deviceScaleFactor: A.dpr || 1 }); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto('http://localhost:5199/?debug'); await p.waitForFunction('window.sa', null, { timeout: 70000 }); await p.addScriptTag({ path: 'scripts/stage.js' });
  if (!A.logo) { await p.evaluate(async ([m, look]) => { sa.settings.bright = 1.1; await stage.open(m, look); }, [A.m, A.look]); await p.setViewportSize({ width: A.size[0], height: A.size[1] }); await p.waitForTimeout(400); await p.evaluate((v) => stage.view(v), A.view); await p.waitForTimeout(150); await p.screenshot({ path: `deck/art/${name}.png` }); }
  else { await p.evaluate(() => { sa.settings.bright = .42; stage.title(); }); for (const [n, v, on] of [['black', 0, 1], ['white', 1, 1], ['empty', 1, 0]]) { await p.evaluate(([v, on]) => { sa.scene.background = new sa.THREE.Color(v, v, v); sa.title.g.visible = !!on; sa.render(1 / 60); }, [v, on]); await p.waitForTimeout(100); await p.screenshot({ path: `shots/logo-${n}.png` }); } }
  await p.close(); console.log(name);
} })); await b.close();
