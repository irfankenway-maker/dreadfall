// Pictures of any screen. Usage: node scripts/shot.mjs <name> <WxH> <js that returns when ready> [frames] [--pad]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const out = process.env.OUT || 'shots', URL_ = process.env.URL || 'http://localhost:5199', b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const jobs = []; for (let i = 2; i < process.argv.length; i += 4) jobs.push(process.argv.slice(i, i + 4));
await Promise.all(jobs.map(async ([name, size, js, frames]) => {
  const [w, h] = size.split('x').map(Number), errs = [], p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: +process.env.DPR || 1, hasTouch: w < 1000, isMobile: w < 1000 }); p.on('pageerror', (e) => errs.push(e.message + (e.stack || '').slice(0, 300))); p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text())) && errs.push(m.text().slice(0, 300)));
  try {
    await p.goto(URL_ + '/?debug'); await p.waitForFunction('window.sa', null, { timeout: 70000 }); await p.addScriptTag({ path: 'scripts/bot.js' });
    const r = await p.evaluate(`(async()=>{ const step=(n,dt=1/30)=>{for(let i=0;i<n;i++)sa.tick(dt)}, wait=(t)=>new Promise(r=>setTimeout(r,t)); ${js}; for(let i=0;i<${+frames || 2};i++){sa.tick(1/60);sa.render(1/60);} return window.out ?? null; })()`); if (r !== null) console.log(name, JSON.stringify(r));
    await p.waitForTimeout(900); await p.evaluate('sa.render(1/60)'); await p.screenshot({ path: `${out}/${name}.png` });
  } catch (e) { errs.push('FAIL ' + e.message.slice(0, 500)); } console.log(name, errs.length ? [...new Set(errs)] : 'ok'); await p.close();
})); await b.close();
