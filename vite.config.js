import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
// Writes sw.js with the exact list of built files, so the installed app opens offline.
const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
const sw = () => ({
  name: 'sw', apply: 'build', generateBundle(_, bundle) {
    const files = Object.keys(bundle).filter((f) => !f.endsWith('.woff') && f !== 'index.html').map((f) => '/' + f).concat('/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'), sound = readdirSync('public/audio').filter((f) => f.endsWith('.ogg')).map((f) => `/audio/${f}`);
    const h = createHash('sha1'); for (const f of Object.values(bundle)) h.update(f.code ?? f.source ?? ''); for (const f of sound) h.update(readFileSync('public' + f)); const v = 'rednova-' + h.digest('hex').slice(0, 10);
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) });
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const C=${JSON.stringify(v)},F=${JSON.stringify(files)},S=${JSON.stringify(sound)};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.concat(S))).then(()=>self.skipWaiting())));
const P='rednova-pin',note=async n=>{if(!await caches.has(P))return'';const m=await(await caches.open(P)).match(n);return m?m.text():'';};
self.addEventListener('activate',e=>e.waitUntil(Promise.all([caches.keys(),note('/pin')]).then(([k,p])=>Promise.all(k.filter(n=>n!==C&&n!==P&&n!==p).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
const held=async()=>{const p=await note('/pin');return p&&await caches.has(p)?(await caches.open(p)).match('/',{ignoreVary:true}):null;},tidy=async()=>{const o=await note('/old');if(!o)return;await caches.delete(P);if(o!==C)await caches.delete(o);};
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
 if(r.mode==='navigate'){e.respondWith(held().catch(()=>null).then(h=>h||fetch(r).then(x=>{if(x.ok&&!x.redirected){const y=x.clone();caches.open(C).then(c=>c.put('/',y));tidy();}return x;})).catch(()=>caches.match('/',{ignoreVary:true})));return;}
 e.respondWith(caches.match(r,{ignoreVary:true}).then(m=>m||fetch(r)));});` });
  },
});
export default defineConfig({ define: { __VERSION__: JSON.stringify(version) }, build: { target: 'esnext', chunkSizeWarningLimit: 900 }, plugins: [sw()] });
