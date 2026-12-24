# Red Nova

A starfighter game for phones, computers and the Steam Deck. Fly with the Lantern Fleet, take giant warships apart piece by piece, and build your ship from what is left of them.

- Ten story missions, and Seven Jumps, a run of random battles in random space
- Nine ships, five laser types, eleven special weapons, thirty-eight ship parts
- Great Battles: long battles in five acts, playable from the start. The Siege of Ovandis (a fleet battle), the Sunmill (a canyon of star fire and a very large wheel), the Long Tide (a sea that goes out, giant sliding shells, a tow cable full of lightning, and the wave that comes back), the Night Loom (a ship that weaves darkness round a planet, fought from the outside in) and the Singing Ice (a frozen sea, machines that fall through it when you melt the ice in front of them, and what sings underneath)
- Five threat levels for every mission you have won, each harder and with better parts
- Lasers, explosions and engines light up everything around them

## Work on it

```
npm install
npm run dev
```

`npm run build` writes the finished game to `dist`. `node scripts/smoke.mjs` clicks through that build (serve it first with `npx vite preview --port 4199`), and `node scripts/fly.mjs 2 .7` lets an autopilot fly the missions (against `npx vite --port 5199`). `tools/music.py` renders the music with FluidSynth and a General MIDI soundfont. `node scripts/looks.mjs out.jpg` puts the same scene in many skies on one sheet, to judge colour and light.

The Steam Deck version lives in `deck`. Raise the version in `package.json` and `deck/package.json` and push: the workflow builds it, tests it and publishes it.
