"""Composes the score of Red Nova: a space-opera orchestra (MIDI, played by FluidSynth with the FluidR3 soundfont, MIT licence) and synthesisers (synth.py).
Usage: python tools/music.py SOUNDFONT.sf2 [menu flight boss great win lose]"""
import os, subprocess, sys, random
import mido, numpy as np
from synth import Synth, SR
SF = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '../public/audio'); T = 480; random.seed(4)
# name: (program, channel, pan, volume)
INS = dict(vln=(48, 0, 40, 92), vln2=(49, 1, 78, 84), vc=(42, 2, 84, 104), cb=(43, 3, 90, 108), horn=(60, 4, 44, 118), tpt=(56, 5, 78, 88), tbn=(57, 6, 84, 106), choir=(52, 7, 64, 92), timp=(47, 8, 60, 118), harp=(46, 10, 34, 84), trem=(44, 11, 64, 82), brass=(61, 12, 70, 98), bell=(9, 13, 50, 82), picc=(72, 14, 74, 84), taiko=(116, 15, 64, 122))
ORCH = 1.; MIX = dict(bass=1, arp=1, pad=1, lead=1, hit=1)
N = {n: i for i, n in enumerate(['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])}
def m(s): return N[s[:-1]] + 12 * (int(s[-1]) + 1)
class Score:
    def __init__(s, bpm): s.bpm = bpm; s.ev = []
    def n(s, ins, t, d, p, v=90):
        ch = INS[ins][1]; j = random.randint(0, 9); p = m(p) if isinstance(p, str) else p; v = max(1, min(127, int(v + random.randint(-6, 6))))
        s.ev += [(int(t * T) + j, 1, ch, p, v), (int((t + d) * T) - 6 + j, 0, ch, p, 0)]
    def drum(s, t, p, v): s.ev += [(int(t * T), 1, 9, p, v), (int(t * T) + 200, 0, 9, p, 0)]
    def render(s, name, beats, loop=True, rate='72k', syn=None, orch=1., gains=None):
        ev = list(s.ev)
        if loop: ev += [(a + int(beats * T), *r) for a, *r in s.ev]
        mf = mido.MidiFile(ticks_per_beat=T); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm)))
        for p, c, pan, vol in INS.values():
            tr.append(mido.Message('program_change', channel=c, program=p)); tr.append(mido.Message('control_change', channel=c, control=10, value=pan)); tr.append(mido.Message('control_change', channel=c, control=7, value=vol)); tr.append(mido.Message('control_change', channel=c, control=91, value=70))
        tr.append(mido.Message('program_change', channel=9, program=48)); last = 0
        for a, on, c, p, v in sorted(ev, key=lambda e: (e[0], e[1])): tr.append(mido.Message('note_on' if on else 'note_off', channel=c, note=p, velocity=v, time=a - last)); last = a
        mf.save('/tmp/s.mid'); L = beats * 60 / s.bpm
        subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.55', '-r', '48000', '-o', 'synth.reverb.room-size=0.82', '-o', 'synth.reverb.level=0.75', '-o', 'synth.reverb.width=1.0', '-F', '/tmp/s.wav', SF, '/tmp/s.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', '/tmp/s.wav', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], check=True, capture_output=True).stdout; x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)
        # a loop is cut from the second pass, so its start already carries the reverb of its end; the synthesisers go round a circle of the same length
        n = int(round(L * SR)); x = x[n:2 * n] if loop else x[:n + 3 * SR]; o = x * orch; y = syn.mix(gains) if syn else np.zeros_like(o); m = min(len(o), len(y)); mix = o[:m] + y[:m]; rms = lambda a: 20 * np.log10(np.sqrt((a ** 2).mean()) + 1e-9)
        if '-v' in sys.argv: [print(f'  part {i}: orchestra {rms(p):.1f} dB, synths {rms(q):.1f} dB') for i, (p, q) in enumerate(zip(np.array_split(o[:m], 8), np.array_split(y[:m], 8)))]
        mix = np.concatenate([mix, mix]) if loop else mix; mix *= .5 / max(1e-9, np.abs(mix).max())
        cut = ['-ss', f'{L:.5f}', '-t', f'{L:.5f}'] if loop else ['-t', f'{L + 3:.3f}']
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-af', 'highpass=f=30,acompressor=threshold=-18dB:ratio=2.2:attack=25:release=220:makeup=3,volume=1dB,alimiter=limit=0.89:level=false' + ('' if loop else f',afade=t=out:st={L + 1:.2f}:d=2'), '-c:a', 'pcm_s16le', '/tmp/m.wav'], input=mix.astype(np.float32).tobytes(), check=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/m.wav', *cut, '-c:a', 'libopus', '-b:a', rate, f'{OUT}/{name}.ogg'], check=True); print(name, round(L, 1), 's')

CH = {'Dm': ('D', 'F', 'A'), 'Bb': ('Bb', 'D', 'F'), 'F': ('F', 'A', 'C'), 'C': ('C', 'E', 'G'), 'Gm': ('G', 'Bb', 'D'), 'A': ('A', 'Db', 'E'), 'D': ('D', 'Gb', 'A'), 'G': ('G', 'B', 'D'), 'Eb': ('Eb', 'G', 'Bb'), 'Cm': ('C', 'Eb', 'G'), 'Ab': ('Ab', 'C', 'Eb'), 'Fm': ('F', 'Ab', 'C'), 'Db': ('Db', 'F', 'Ab'), 'Bm': ('B', 'D', 'Gb'), 'Em': ('E', 'G', 'B'), 'E': ('E', 'Ab', 'B'), 'Gbm': ('Gb', 'A', 'Db'), 'Gb': ('Gb', 'Bb', 'Db'), 'B': ('B', 'Eb', 'Gb'), 'Am': ('A', 'C', 'E')}
def tri(c, lo):   # chord tones upwards from a floor note
    r = [N[x] for x in CH[c]]; return sorted(p for p in range(lo, lo + 24) if p % 12 in r)
def low(c, o=2): p = N[CH[c][0]] + 12 * (o + 1); return p if p <= m(f'Ab{o}') else p - 12
def line(s, ins, t, txt, v=100, oct=0, legato=1.0):
    for w in txt.split():
        p, d = w.split(':'); d = float(d)
        if p != '-':
            for i in ins: s.n(i, t, d * legato, m(p) + 12 * oct, v)
        t += d

# The lantern theme: it climbs in steps, looks back once, and settles.
THEME = 'Gb4:2 A4:1 B4:1 D5:3 Db5:1 B4:2 G4:1 A4:1 Gb4:4 E4:2 Gb4:1 G4:1 B4:3 A4:1 G4:1 Gb4:1 E4:1 D4:1 E4:4'; TCH = ['D', 'Bm', 'G', 'D', 'Em', 'G', 'Em', 'A']
RISE = 'B4:2 D5:2 Db5:3 A4:1 D5:2 E5:1 Gb5:1 E5:4 D5:2 B4:2 G5:3 Gb5:1 E5:2 Db5:2 D5:4'; RCH = ['G', 'A', 'Bm', 'E', 'G', 'Em', 'A', 'D']
DARK = 'Gb4:3 G4:1 Gb4:2 D4:2 B4:3 A4:1 Gb4:4 G4:2 A4:1 B4:1 D5:3 B4:1 Db5:2 Bb4:2 B4:4'; DCH = ['Bm', 'Bm', 'G', 'Gbm', 'G', 'Em', 'Gb', 'Bm']
FLY = 'B4:1 Db5:1 D5:2 Gb5:3 E5:1 D5:1 Db5:1 B4:2 A4:4 G4:1 A4:1 B4:2 E5:3 D5:1 Db5:2 D5:1 E5:1 Gb5:4'; FCH = ['Bm', 'D', 'G', 'A', 'Em', 'G', 'A', 'Bm']

def menu():
    s = Score(72); bars = TCH + RCH; y = Synth(72, len(bars) * 4)
    for b, c in enumerate(bars):
        t = b * 4; full = b >= 8; q = tri(c, m('A3'))
        for p in q[:4]: s.n('vln', t, 4.1, p, 52 + 20 * full); s.n('choir', t, 4.1, p - 12 * (b < 4), 50 + 20 * full)
        s.n('cb', t, 4, low(c, 1), 82); s.n('vc', t, 4, low(c), 76); h = tri(c, m('D5'))
        for i in range(8): s.n('bell' if i % 2 else 'harp', t + i * .5, 1.6, h[[0, 3, 1, 4, 2, 5, 1, 3][i] % len(h)], 50 if i % 2 else 60)
        y.pad(t, 4.1, q[:4], 1.2 + .3 * full, 350, 1100 + 500 * full); y.bass(t, 3.9, low(c, 1) + 12, .5, 260)
        for i in range(16): y.pluck(t + i * .25, h[(0, 2, 1, 3)[i % 4] % len(h)], (.55 if i % 4 == 0 else .32) * (1 if full else .7), 900 + 130 * b, .15 + .7 * (i % 4) / 3)
        if b % 2: y.blip(t + 3.5, h[1] + 12, .4, .8)
        if full: s.n('timp', t, 1.5, low(c), 80); [s.n('tbn', t, 3.9, p, 60) for p in tri(c, m('F3'))[:3]]
    line(s, ['horn'], 0, THEME, 86); line(s, ['horn', 'vln2'], 32, RISE, 94); line(s, ['tpt'], 32, RISE, 54); sing(s, y, 32, RISE, .5); y.rise(28, 4, .5); y.boom(32, .7, 120, 30, 2); s.drum(32, 49, 86)
    s.render('menu', len(bars) * 4, True, '72k', y, ORCH, MIX)

def up(txt, k): return ' '.join(w if w[0] == '-' else (lambda p, d: f'{[*N][(N[p[:-1]] + k) % 12]}{int(p[-1]) + (N[p[:-1]] + k) // 12}:{d}')(*w.split(':')) for w in txt.split())
def ch(l, k): return [[*N][(N[c.rstrip("m")] + k) % 12] + ('m' if c.endswith('m') else '') for c in l]
CH.update({k + 'm': tuple([*N][(N[k] + i) % 12] for i in (0, 3, 7)) for k in N}); CH.update({k: tuple([*N][(N[k] + i) % 12] for i in (0, 4, 7)) for k in N})

# Battle. The flyer's tune sets off by step, throws itself up a sixth and lands wide; the enemy's circles a tritone in the low brass; wonder is for the view.
HERO = 'D4:1.5 E4:.5 F4:1 A4:1 D5:3 C5:.5 Bb4:.5 A4:2 C5:1.5 F4:.5 G4:4 Bb4:1.5 C5:.5 D5:1 G5:1 F5:1.5 Eb5:.5 G5:2 E5:2 Db5:1 A4:1 E5:4'; HCH = ['Dm', 'Bb', 'F', 'C', 'Gm', 'Eb', 'A', 'A']
FOE = 'D3:1 D3:.5 Eb3:.5 D3:1 Ab3:1 A3:3 F3:1 G3:1 G3:.5 Ab3:.5 G3:1 Db4:1 D4:4 Bb3:1.5 A3:.5 Bb3:1 F4:1 Eb4:3 Bb3:1 G3:1 Bb3:1 Eb4:1 G4:1 A4:2 E4:2'; OCH = ['Dm', 'Dm', 'Eb', 'Dm', 'Bb', 'Ebm', 'Eb', 'A']
VIEW = 'A4:2 Gb5:2 E5:3 B4:1 D5:1.5 B4:.5 G5:2 Db5:4 F5:2 D5:1 Bb4:1 E5:2 G5:2 Gb5:3 E5:.5 D5:.5 A5:4'; VCH = ['D', 'E', 'G', 'A', 'Bb', 'C', 'D', 'D']
def sing(s, y, t, txt, v=1., oct=0):
    last = None
    for w in txt.split(): p, d = w.split(':'); d = float(d); y.lead(t, d, m(p) + 12 * oct, v, last); last = m(p) + 12 * oct; t += d
def run_up(s, t, c, top):   # strings and piccolo racing up into the bar line
    q = [p for p in range(top - 14, top) if p % 12 in {(N[CH[c][0]] + i) % 12 for i in ((0, 2, 3, 5, 7, 8, 10) if c.endswith('m') else (0, 2, 4, 6, 7, 9, 11))}][-8:]
    for i, p in enumerate(q): s.n('vln', t + i * 2 / 8, .24, p, 60 + i * 6); s.n('picc', t + i * 2 / 8, .24, p + 12, 44 + i * 6)
def fanfare(s, t, c, v=104):   # three quick ones and a long one, trumpets answered by horns
    q = tri(c, m('A4'))
    for i in range(3): [s.n('tpt', t + i / 3, .26, p, v - 8) for p in q[:2]]; [s.n('brass', t + i / 3, .26, p - 12, v - 14) for p in q[:3]]
    [s.n('tpt', t + 1, .9, p, v) for p in q[:3]]; [s.n('brass', t + 1, .9, p - 12, v - 6) for p in q[:3]]; s.drum(t + 1, 49, 74)

def battle(s, y, t0, chords, lv, mel=None, who=(), foe=False, wide=False, last=False):   # eight bars; lv 0 circling, 1 chase, 2 open space, 3 everything
    for b, c in enumerate(chords):
        t = t0 + b * 4; r = low(c); q = tri(c, m('A3')); hi = tri(c, m('A4')); u = b / 8
        # the machine: a pulsing bass and a running figure that opens up as the eight bars go by
        pat = (0, 0, 12, 0, 0, 12, 0, 7, 0, 0, 12, 0, 7, 0, 12, 10 if foe else 12)
        for i in range(16):
            if lv != 2 or i % 2 == 0: y.bass(t + i * .25, .22 if lv != 2 else .44, r + pat[i], 1. if i % 4 == 0 else .68, 420 + 1100 * (u if lv == 0 else .55 + .3 * (lv == 3)))
            y.pluck(t + i * .25, hi[(0, 2, 1, 3, 2, 4, 1, 3, 0, 2, 4, 3, 1, 4, 2, 3)[i] % len(hi)] + (12 if i % 8 == 5 else 0), (.9 if i % 4 == 0 else .55) * (.75 if lv == 3 else 1), 700 + 2600 * (u if lv == 0 else .6), .2 + .6 * (i % 4) / 3)
        y.pad(t, 4, q[:4], 1.25 if lv in (0, 2) else .8, 400 + 700 * u * (lv == 0), 1300 + 900 * (lv == 2))
        # drums, half orchestra and half machine
        if lv in (1, 3): [y.kick(t + x, .85) for x in range(4)]; [y.clap(t + x, .75) for x in (1, 3)]
        elif lv == 2: y.kick(t, .8); y.kick(t + 2.5, .6); y.clap(t + 2, .8)
        else: y.boom(t, .9); (y.boom(t + 2.5, .6) if b % 2 else 0)
        for i in range(16): y.tick(t + i * .25, (1.1 if i % 4 == 2 else .5) * (.6 if lv == 0 else 1), .3 + .4 * (i % 2))
        for x, v in ((0, 116), (1.5, 94), (2.25, 78), (3, 106)) if lv in (1, 3) else ((0, 108), (3, 84)): s.n('taiko', t + x, .5, 43, v); s.n('timp', t + x, .5, r, v - 12)
        if lv in (1, 3): [s.drum(t + x, 38, v) for x, v in ((0, 66), (.5, 40), (.67, 40), (.83, 44), (1, 78), (2, 60), (2.5, 42), (3, 80), (3.5, 46), (3.67, 46), (3.83, 52))]
        # strings saw away under the brass
        if lv != 2: [s.n('vc', t + i * .5, .26, r + 12 + (0, 0, 7, 0, 12, 0, 7, 0)[i], 110 if i in (0, 3, 6) else 78) for i in range(8)]
        else: [s.n('vc', t, 4, p, 84) for p in (r + 12, r + 19)]; [s.n('vln2', t, 4, p + 12, 74) for p in q[:4]]; [s.n('harp', t + i * .5, 1, hi[i % len(hi)] + 12 * (i > 4), 74) for i in range(8)]
        s.n('cb', t, 3.8, r - 12 if r > 38 else r, 88)
        if lv in (1, 3): [s.n('vln', t + i * .25, .2, q[(3, 2, 3, 1, 3, 2, 3, 1)[i % 8] % len(q)] + 12, 80 if i % 4 == 0 else 54) for i in range(16)]
        if lv in (1, 3): [s.n('tbn', t + x, d, p, 96) for x, d in ((0, .5), (1.5, .3), (2.25, .3), (3, .5)) for p in tri(c, m('A2'))[:3]]
        if lv >= 2: [s.n('choir', t, 4, p, 94) for p in q[:4]]
        if lv == 0: [s.n('trem', t, 4, p, 50 + b * 7) for p in q[:3]]; y.blip(t + 1.75, hi[2] + 24, .5, .2); y.blip(t + 3.25, hi[1] + 24, .4, .8)
        if b == 3 and lv in (1, 3) and not foe: fanfare(s, t + 2, c)
    if mel: line(s, who, t0, mel, 114); (sing(s, y, t0, mel, 1. if lv == 2 else .55, 0) if wide else 0)
    s.drum(t0, 49, 112); y.boom(t0, 1.1, 150, 32, 1.6); y.rise(t0 + 28, 4, .9 if not last else 1.1); run_up(s, t0 + 30, chords[-1], m('E6')); [s.drum(t0 + 30 + i * .25, 38, 42 + i * 9) for i in range(8)]; (fanfare(s, t0 + 28, chords[-1]) if lv in (1, 3) and not foe else 0)

def flight():
    P = ((HCH, 0, None, ()), (HCH, 1, HERO, ('horn', 'brass')), (OCH, 1, FOE, ('tbn', 'horn')), (VCH, 2, VIEW, ('horn', 'vln')), (HCH, 3, HERO, ('horn', 'brass', 'tpt')), (ch(OCH, 3), 0, up(FOE, 3), ('tbn',)), (ch(HCH, 3), 3, up(HERO, 3), ('horn', 'brass', 'tpt')), (ch(VCH, 3), 2, up(VIEW, 3), ('horn', 'tpt')))
    s = Score(142); y = Synth(142, len(P) * 32); t = 0
    for c, lv, mel, who in P: battle(s, y, t, c, lv, mel, who, mel in (FOE, up(FOE, 3)), lv in (2, 3) and mel is not None, t == 224); t += 32
    s.render('flight', t, True, '88k', y, ORCH, MIX)

def boss():   # the great ships: slower footsteps, a limping bass, a choir that will not resolve
    s = Score(156); A = ['Cm', 'Cm', 'Db', 'Cm', 'Ab', 'Fm', 'Db', 'G']; B = ['Fm', 'Cm', 'Ab', 'Eb', 'Fm', 'D', 'G', 'G']; t0 = 0
    M1 = 'C4:2 G4:1.5 Gb4:.5 G4:3 Eb4:1 Ab4:1.5 G4:.5 F4:1 Db4:1 C4:4 Eb4:2 C5:2 Ab4:1.5 G4:.5 F4:2 F4:1 Ab4:1 Db5:2 B4:2 D5:2'; M2 = 'C5:2 Ab4:1 C5:1 Eb5:3 D5:1 C5:1.5 Bb4:.5 Ab4:1 C5:1 Bb4:4 F5:2 Eb5:1 C5:1 D5:1.5 Eb5:.5 Gb5:2 G5:2 D5:1 B4:1 G5:4'
    P = ((A, None, 0), (A, M1, 1), (B, M2, 3), (A, None, 2), (A, M1, 3), (B, M2, 3)); y = Synth(156, len(P) * 32)
    for k, (chords, mel, lv) in enumerate(P):
        for b, c in enumerate(chords):
            t = t0 + b * 4; r = low(c); q = tri(c, m('C4')); hi = tri(c, m('C5'))
            for i, p in enumerate((0, 0, 12, 0, 1, 0, 0, 12, 0, 0, 13, 12, 0, 0, 6, 7)): y.bass(t + i * .25, .23, r + p - (12 if r > 40 else 0), 1.1 if i in (0, 3, 6, 10, 12) else .6, 500 + 1300 * (b / 8 if lv == 0 else .6))
            if lv != 2: [y.pluck(t + i * .5, hi[(0, 1, 2, 1, 3, 2, 1, 2)[i] % len(hi)], .7, 1500 + 200 * b, .2 + .6 * (i % 2)) for i in range(8)]
            else: [y.pluck(t + i * .25, hi[(0, 2, 4, 2)[i % 4] % len(hi)] + 12 * (i // 4 % 2), .75, 900 + 330 * b, .15 + .7 * (i % 4) / 3) for i in range(16)]
            y.pad(t, 4, q[:3], 1.1, 300, 1500)
            for x, v in ((0, 1), (1.5, .8), (3, .9)): y.kick(t + x, v)
            y.clap(t + 2, .8 if lv else .4); [y.tick(t + i * .25, 1 if i % 4 == 2 else .45, .3 + .4 * (i % 2)) for i in range(16)]
            for i, p in enumerate((r, r, r + 12, r, r + 1, r, r + 12, r)): s.n('vc', t + i * .5, .3, p + 12, 112 if i % 3 == 0 else 82); (s.n('tbn', t + i * .5, .25, p + 12, 88) if i in (0, 3, 6) else 0)
            for x, v in ((0, 122), (.75, 88), (1.5, 108), (2.5, 92), (3, 116), (3.5, 96)): s.n('taiko', t + x, .5, 41, v)
            s.n('timp', t, .6, r, 112); s.n('timp', t + 3, .6, r, 100); s.n('cb', t, 3.8, r - 12 if r > 38 else r, 94)
            if lv: [s.n('choir', t + x, d, p, 112) for x, d in (((0, 1.4), (1.5, 1.4), (3, .9)) if lv > 1 else ((0, 3.9),)) for p in q[:4]]; [s.n('vln', t + i * .25, .2, q[(2, 1, 0, 1)[i % 4]] + 12, 82 if i % 4 == 0 else 56) for i in range(16)]
            else: [s.n('trem', t, 4, p, 58 + 5 * b) for p in q[:3]]
            if lv > 1: [s.drum(t + x, 38, 70) for x in (1, 1.67, 1.83, 2, 3, 3.5)]
            if lv == 3 and b in (3, 7): fanfare(s, t + 2, c, 110)
        if mel: line(s, ['brass', 'horn'], t0, mel, 116); line(s, ['tpt'] if lv > 1 else ['tbn'], t0, mel, 98, 0 if lv > 1 else -1); (sing(s, y, t0, mel, .6) if lv > 1 else 0)
        s.drum(t0, 49, 114); s.drum(t0 + 16, 49, 80); y.boom(t0, 1.2, 150, 30, 1.8); y.rise(t0 + 28, 4, 1); run_up(s, t0 + 30, 'Cm' if k % 2 else 'G', m('Eb6')); [s.drum(t0 + 30 + i * .25, 38, 44 + i * 9) for i in range(8)]; t0 += 32
    s.render('boss', t0, True, '80k', y, ORCH, MIX)

# The Great Battles: the whole orchestra and hardly a machine. A call that climbs over three bars and falls back, an answer in the major, a stalking march for the other side.
WAR = 'E4:1.5 E4:.5 G4:1 B4:1 A4:3 G4:.5 A4:.5 C5:1.5 B4:.5 G4:1 E4:1 Gb4:4 E4:1.5 E4:.5 G4:1 B4:1 D5:2 C5:1 B4:1 A4:1 C5:1 B4:1 G4:1 B4:4'; WCH = ['Em', 'Am', 'C', 'B', 'Em', 'G', 'Am', 'B']
ANS = 'B4:1.5 A4:.5 B4:1 D5:1 E5:3 D5:1 C5:1.5 B4:.5 A4:1 G4:1 A4:4 B4:1.5 A4:.5 B4:1 D5:1 G5:3 Gb5:1 E5:1 C5:1 A4:1 Gb5:1 G5:4'; ACH = ['G', 'C', 'Am', 'D', 'G', 'Em', 'Am', 'G']
MARCH = 'B2:.5 B2:.5 C3:2 B2:1 E3:1.5 Eb3:.5 C3:2 B2:.5 B2:.5 C3:2 E3:1 Gb3:3 F3:1 G3:1.5 Gb3:.5 E3:2 F3:1.5 E3:.5 C3:2 B2:1 C3:1 Eb3:1 Gb3:1 B3:4'; MCH = ['Em', 'C', 'Em', 'B', 'C', 'F', 'B', 'B']
CALM = 'E4:3 D4:1 B3:2 G4:2 Gb4:3 E4:1 D4:4 E4:2 G4:2 B4:3 A4:1 G4:2 E4:2 Gb4:4'; LCH = ['C', 'G', 'D', 'G', 'C', 'Em', 'Am', 'B']
def under(s, ins, t, txt, chords, v, oct=0):   # a second voice below the tune, on the nearest note of the chord
    b = 0
    for w in txt.split():
        p, d = w.split(':'); d = float(d); q = {N[x] for x in CH[chords[int(b // 4) % len(chords)]]}; k = next((i for i in range(3, 10) if (m(p) - i) % 12 in q), 4)
        if d >= .5: [s.n(i, t + b, d, m(p) - k + 12 * oct, v) for i in ins]
        b += d
def host(s, y, t0, chords, lv, mel=None, who=(), foe=False, high=None):   # eight bars; lv 0 gathering, 1 the attack, 2 a breath, 3 every ship at once
    for b, c in enumerate(chords):
        t = t0 + b * 4; r = low(c); q = tri(c, m('G3')); hi = tri(c, m('G4')); u = b / 8
        s.n('cb', t, 3.9, r - 12 if r > 38 else r, 92 + 10 * (lv == 3))
        if lv == 2:   # held strings, harp, one far drum
            [s.n('vln', t, 4.1, p + 12, 62) for p in q[:3]]; [s.n('vln2', t, 4.1, p, 66) for p in q[:4]]; s.n('vc', t, 4, r + 12, 78); [s.n('harp', t + i * .5, 1.4, hi[(0, 1, 2, 3, 4, 3, 2, 1)[i] % len(hi)], 66) for i in range(8)]; s.n('timp', t, 1, r, 58 + 4 * b)
            if b >= 4: [s.n('trem', t, 4, p + 12, 36 + 7 * b) for p in q[:2]]
            continue
        g = (0, 3, 6)   # threes against the beat: 3 + 3 + 2
        for i in range(8): a = i in g; s.n('vc', t + i * .5, .3, r + 12 + (0, 0, 12, 7, 0, 12, 0, 7)[i], (112 if a else 74) - 14 * (lv == 0)); s.n('vln2', t + i * .5, .28, q[(0, 1, 2, 1, 2, 1, 3, 2)[i] % len(q)], (96 if a else 62) - 14 * (lv == 0))
        if lv == 0: [s.n('trem', t, 4, p + 12, 42 + 7 * b) for p in q[:3]]; s.n('timp', t, .6, r, 84 + 4 * b); (s.n('timp', t + 1.5, .5, r, 70 + 4 * b) if b > 3 else 0); (s.n('horn', t, 3.8, r + 24, 58 + 6 * b) if b % 2 == 0 else 0); continue
        for x, d in ((0, .5), (1.5, .45), (3, .7)): [s.n('tbn', t + x, d, p, 98 + 8 * (lv == 3)) for p in tri(c, m('G2'))[:3]]; s.n('timp', t + x, .5, r, 100)
        [s.n('taiko', t + x, .5, 43, v) for x, v in (((0, 104), (1.5, 84), (3, 96)) if lv == 3 else ((0, 96), (3, 76)))]; [s.drum(t + x, 38, v) for x, v in ((0, 58), (1.5, 44), (1.75, 34), (2, 50), (3, 60), (3.5, 38), (3.75, 42))]
        if not foe: [s.n('vln', t + i * .25, .2, q[(3, 2, 3, 1, 3, 2, 3, 1)[i % 8] % len(q)] + 12, 84 if i % 6 == 0 else 52) for i in range(16)]
        else: [s.n('vln', t + x, .3, p + 12, 92) for x in (.5, 1, 2.5) for p in q[:2]]; s.n('tbn', t, 3.8, r + 1 if b % 4 == 2 else r, 74)
        if lv == 3: [s.n('brass', t, 3.8, p, 74) for p in q[:3]]; (fanfare(s, t + 2, c, 100) if b == 3 else 0); (s.drum(t, 49, 88) if b in (0, 4) else 0)
    if mel: line(s, who, t0, mel, 116); under(s, ['horn'] if lv != 2 else ['vln2'], t0, mel, chords, 92 if lv != 2 else 56)
    if high: line(s, ['vln', 'picc'], t0, high, 96, 1)
    s.drum(t0, 49, 104 if lv in (1, 3) else 46); y.boom(t0, .8 if lv != 2 else .4, 130, 32, 1.8)
    if lv != 2 or mel is ANS: run_up(s, t0 + 30, chords[-1], m('E6')); [s.drum(t0 + 30 + i * .25, 38, 34 + i * 8) for i in range(8)]
def great():
    P = ((WCH, 0, None, ()), (WCH, 1, WAR, ('horn', 'brass')), (WCH, 3, WAR, ('horn', 'tpt', 'brass')), (MCH, 1, MARCH, ('tbn', 'horn')), (ACH, 3, ANS, ('horn', 'tpt', 'brass')), (LCH, 2, CALM, ('horn',)), (ACH, 2, ANS, ('vln',)),
         (ch(WCH, 3), 0, None, ()), (ch(MCH, 3), 1, up(MARCH, 3), ('tbn', 'horn')), (ch(WCH, 3), 3, up(WAR, 3), ('horn', 'tpt', 'brass')), (ch(ACH, 3), 3, up(ANS, 3), ('horn', 'tpt', 'brass')), (WCH, 1, WAR, ('horn', 'tbn')))
    s = Score(148); y = Synth(148, len(P) * 32)
    for i, (c, lv, mel, who) in enumerate(P): host(s, y, i * 32, c, lv, mel, who, 'tbn' in who and i < 11, mel if i in (4, 10) else None)
    s.render('great', len(P) * 32, True, '88k', y, 1.1, dict(bass=0, arp=0, pad=0, lead=0, hit=.7))

def win():
    s = Score(100)
    for b, c in enumerate(['G', 'A', 'D', 'D']):
        for p in tri(c, m('D4'))[:4]: s.n('vln', b * 4, 4, p, 92); s.n('choir', b * 4, 4, p, 88); s.n('tbn', b * 4, 4, p - 12, 86)
        s.n('cb', b * 4, 4, low(c, 1), 104); s.n('timp', b * 4, 1, low(c), 110); [s.n('bell', b * 4 + i * .5, 1, tri(c, m('D5'))[i % 5], 66) for i in range(8)]
    line(s, ['horn', 'tpt', 'brass'], 0, 'B4:1 D5:1 G5:2 E5:1 Db5:1 A4:2 D5:1 Gb5:1 A5:2 Gb5:4', 106); s.drum(0, 49, 100); s.drum(8, 49, 116); s.render('win', 16, False)
def lose():
    s = Score(62)
    for b, c in enumerate(['Em', 'Bm']):
        for p in tri(c, m('G3'))[:4]: s.n('vln', b * 4, 4, p, 64); s.n('choir', b * 4, 4, p, 60)
        s.n('cb', b * 4, 4, low(c, 1), 88); s.n('timp', b * 4, 1, low(c), 66)
    line(s, ['horn'], 0, 'G4:2 Gb4:1 E4:1 D4:1 Db4:1 B3:2', 84); s.render('lose', 8, False)
if __name__ == '__main__':
    pick = [a for a in sys.argv[2:] if a[0] != '-']
    for f in (menu, flight, boss, great, win, lose):
        if not pick or f.__name__ in pick: f()
