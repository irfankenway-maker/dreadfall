// Renders the app icons from the game's own ship. Usage: node scripts/icons.mjs
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 512, height: 512 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:5199/?debug'); await p.waitForFunction('window.sa', null, { timeout: 70000 });
await p.evaluate(() => { for (let i = 0; i < 30; i++) sa.tick(1 / 30); document.querySelectorAll('body > *:not(#gl)').forEach((e) => (e.style.display = 'none')); });
for (const [n, k] of [['icon-512', 1.12], ['icon-maskable', 1.42]]) {
  await p.evaluate((k) => { const { game: g, cam, THREE: T } = sa, S = g.ship, o = new T.Vector3(); S.getWorldPosition(o); const f = g.p.fwd.clone(), r = g.p.rt.clone(), u = g.p.up.clone(); sa.wipe(); sa.title.show(false); g.caps.forEach((c) => (c.g.visible = false));
    // three-quarter view from the front left and a little above, tilted so the ship climbs to the top right corner
    cam.position.copy(o).addScaledVector(f, 24 * k).addScaledVector(r, -15 * k).addScaledVector(u, 13 * k); cam.up.copy(u).addScaledVector(r, -.42).normalize(); cam.fov = 34; cam.aspect = 1; cam.lookAt(o.addScaledVector(f, -1)); cam.updateProjectionMatrix(); sa.render(1 / 60); }, k);
  await p.waitForTimeout(200); await p.screenshot({ path: `public/${n}.png` });
}
await b.close();
