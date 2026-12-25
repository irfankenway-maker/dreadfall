// New versions: finds one, says so on the main menu with a button that applies it, and gives a small sign while flying.
// The web version compares itself with /version.json. The Steam Deck version hears from its window, which has already downloaded the new file.
// With "Update by itself" off, nothing changes until the button is pressed: the Deck file is only downloaded then, and the web version
// keeps opening the copy it has (its name is written down in the cache `rednova-pin`, which sw.js reads).
import { settings } from './input.js';
const V = __VERSION__, $ = (id) => document.getElementById(id), newer = (a, b) => { const x = String(a).split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
export const update = { version: V, next: null, ready: false, held: false };
let last = -1e9, shown = 0, desk = false, flying = () => false;
function paint() {
  const n = update.next, h = update.held, r = update.ready; $('fresh').hidden = !n; if (!n) return; $('freshT').textContent = r ? `Version ${n} is ready` : h ? `Version ${n} is out` : `Version ${n} is downloading`; $('freshB').hidden = !r && !h; $('freshB').textContent = h ? 'Download it' : desk ? 'Restart and update' : 'Update now';
  $('pauseBtn').classList.toggle('new', r && settings.selfup); $('freshP').hidden = !r; $('freshP').textContent = `Version ${n} is ready. Update from the main menu.`; if (r && flying()) notice();
}
// the sign while flying: a few seconds, then only the dot on the pause button stays
export function notice(text) { if (!text) { if (!update.ready || !settings.selfup) return; text = `Update ${update.next} ready`; } const e = $('news'); clearTimeout(shown); e.textContent = text; e.className = 'on'; shown = setTimeout(() => (e.className = ''), 7000 + text.length * 40); }
function found(v, ready, held = false) { if (!v && !update.ready) { update.next = null; update.held = false; return paint(); } if (!newer(v, V) || update.next === v && update.ready === ready && update.held === held) return; update.next = v; update.ready = ready; update.held = held; paint(); }
// Web: keep to the copy that is running now, or let go of it. The old copy is thrown away by sw.js once a newer page has arrived.
const PIN = 'rednova-pin'; let was = null;
async function pin(on) {
  if (desk || !globalThis.caches || on === was) return; try {
    const P = await caches.open(PIN), kept = await (await P.match('/pin'))?.text(); if (!on) { if (kept) { await P.put('/old', new Response(kept)); await P.delete('/pin'); } was = on; return; }
    const src = document.querySelector('script[type=module][src]')?.src; if (!src) return; for (const k of await caches.keys()) if (k !== PIN && k.startsWith('rednova-') && await (await caches.open(k)).match(src)) { await P.delete('/old'); await P.put('/pin', new Response(k)); was = on; return; }
  } catch { /* private window: nothing is kept there anyway */ }
}
export function setAuto() { if (desk) window.deck?.auto?.(settings.selfup); else pin(!settings.selfup); if (update.next) paint(); }
export async function look() {
  if (desk || document.hidden || performance.now() - last < 60000) return; last = performance.now(); pin(!settings.selfup);
  try { const r = await fetch('/version.json', { cache: 'no-store' }); if (r.ok) found((await r.json()).version, true); } catch { /* offline: try again later */ }
}
export function initUpdate({ desktop, inFlight, before }) {
  desk = desktop; flying = inFlight;
  addEventListener('deck-found', (e) => found(e.detail, false)); addEventListener('deck-update', (e) => found(e.detail, true)); addEventListener('deck-held', (e) => found(e.detail, false, true)); if (desk) window.deck?.auto?.(settings.selfup); else navigator.serviceWorker?.addEventListener('controllerchange', () => pin(!settings.selfup));
  $('freshB').onclick = async () => { if ($('freshB').disabled) return; if (update.held) { update.held = false; paint(); return window.deck?.get?.(); } before(); $('freshB').disabled = true; $('freshB').textContent = 'Updating'; if (desk) return window.deck?.restart(); try { await fetch('/version.json', { cache: 'no-store' }); } catch { $('freshB').disabled = false; return void ($('freshB').textContent = 'No connection, try again'); } await pin(false); navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {}).finally(() => location.reload()); };
  if (!desk) { setTimeout(look, 2500); setInterval(look, 6e5); addEventListener('visibilitychange', look); }
}
