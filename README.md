# Dreadfall

A starfighter game for phones, computers and the Steam Deck. Fly with the Lantern Fleet, take giant warships apart piece by piece, and build your ship from what is left of them.

- Ten story missions, and Seven Jumps, a run of random battles in random space
- Eight ships, five laser types, eleven special weapons, thirty ship parts
- Lasers, explosions and engines light up everything around them

## Work on it

```
npm install
npm run dev
```

`npm run build` writes the finished game to `dist`. `node scripts/smoke.mjs` clicks through that build (serve it first with `npx vite preview --port 4199`), and `node scripts/fly.mjs 2 .7` lets an autopilot fly the missions (against `npx vite --port 5199`). `tools/music.py` renders the music with FluidSynth and a General MIDI soundfont.
