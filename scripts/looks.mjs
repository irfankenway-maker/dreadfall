// A sheet of pictures to judge colour and light: the same scene in many places. Usage: node scripts/looks.mjs out.jpg [seed:place:sky ...]
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [out, ...list] = process.argv.slice(2), all = list.length ? list : ['11:belt:teal', '4:orbit:ember', '23:rings:gold', '31:yard:dusk', '45:wrecks:azure', '58:cloud:violet', '63:moons:pale', '71:open:crimson', '86:forge:rose', '97:orbit:jade', '12:open:void', '5:cluster:azure'], dir = fs.mkdtempSync('/tmp/looks-'); let i = 0; const t0 = Date.now();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all([0, 1].map(async () => {
  const p = await b.newPage({ viewport: { width: 560, height: 262 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 700))); await p.goto('http://localhost:5199/lab.html'); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  await p.evaluate(async () => {
    const { THREE: T, sc, cam } = lab, V = T.Vector3, F = await import('/src/props.js'), put = (o, x, y, z, yaw = 0, pitch = 0, roll = 0) => { o.position.set(x, y, z); o.rotation.set(pitch, yaw, roll, 'YXZ'); sc.add(o); return o; }, fx = new lab.FX(sc);
    const cap = new lab.Capital('dreadnought'), fr = new lab.Capital('frigate'); put(cap.g, 260, 40, -1050, 1.95, 0, .06); put(fr.g, -330, -60, -760, -.9, 0, -.05); put(lab.makeShip('lodestar'), 1, -3.4, -26, .1, .06, -.32); put(F.makeOurs('lodestar'), -26, 4, -70, .1, 0, -.4); put(F.makeFoe('shrike', {}), 13, 7, -62, 2.6, .1, .5); put(F.makeFoe('talon', {}), -9, 9, -100, 2.9, 0, -.4);
    const shot = (a, z, col, w, len) => { const p = new V(...a), v = new V(...z).sub(p).normalize(); return { p, v: v.multiplyScalar(600), sp: 600, life: 1, w, len, col: new T.Color(...col), lamp: 90 }; }, R = [3.4, .32, .18], G = [.35, 3.4, .5], B = [.4, 1.2, 4];
    lab.post.set(0, 4); window.go = () => { fx.clear(); const bolts = [shot([4, -1, -60], [90, 20, -700], R, 1.1, 30), shot([-3, -1, -90], [90, 20, -700], R, 1.1, 30), shot([40, 14, -180], [0, 0, 0], G, 2, 46), shot([-60, 10, -260], [10, 0, 0], G, 2, 46), shot([-28, 6, -120], [-200, 0, -700], B, 1.1, 30), shot([90, 30, -420], [0, -10, 0], G, 2, 46)]; fx.boom(new V(60, 22, -300), 2.2); fx.boom(new V(-300, -40, -720), 5); for (let k = 0; k < 9; k++) fx.update(.03, cam, bolts, []); lab.wipe(); fx.update(.001, cam, bolts, []); };
  });
  while (i < all.length) { const n = i++, [seed, place, sky] = all[n].split(':'); await p.evaluate(([seed, place, sky]) => { lab.space(+seed, place, { sky, front: -1.9 }); go(); lab.draw(); go(); lab.draw(); }, [seed, place, sky]); await p.screenshot({ path: `${dir}/${String(n).padStart(2, '0')}.png` }); console.log(all[n], ((Date.now() - t0) / 1000).toFixed(0)); }
})); await b.close(); execFileSync('python3', ['-c', `import glob;from PIL import Image
F=sorted(glob.glob('${dir}/*.png'));W=3;s=Image.new('RGB',(W*560,-(-len(F)//W)*262))
for i,f in enumerate(F): s.paste(Image.open(f).convert('RGB'),(i%W*560,i//W*262))
s.save('${out}',quality=88)`]); fs.rmSync(dir, { recursive: true });
