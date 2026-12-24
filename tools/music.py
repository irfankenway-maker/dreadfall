"""Composes the score of Dreadfall as MIDI and renders it with FluidSynth and the FluidR3 soundfont (MIT licence).
Usage: python tools/music.py SOUNDFONT.sf2"""
import os, subprocess, sys, random
import mido
SF = sys.argv[1]; OUT = os.path.join(os.path.dirname(__file__), '../public/audio'); T = 480; random.seed(4)
# name: (program, channel, pan, volume)
INS = dict(vln=(48, 0, 40, 92), vln2=(49, 1, 78, 84), vc=(42, 2, 84, 104), cb=(43, 3, 90, 108), horn=(60, 4, 44, 118), tpt=(56, 5, 78, 88), tbn=(57, 6, 84, 106), choir=(52, 7, 64, 92), timp=(47, 8, 60, 118), harp=(46, 10, 34, 84), trem=(44, 11, 64, 82), brass=(61, 12, 70, 98), bell=(9, 13, 50, 82), sbass=(38, 14, 64, 96), taiko=(116, 15, 64, 122))
N = {n: i for i, n in enumerate(['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])}
def m(s): return N[s[:-1]] + 12 * (int(s[-1]) + 1)
class Score:
    def __init__(s, bpm): s.bpm = bpm; s.ev = []
    def n(s, ins, t, d, p, v=90):
        ch = INS[ins][1]; j = random.randint(0, 9); p = m(p) if isinstance(p, str) else p; v = max(1, min(127, int(v + random.randint(-6, 6))))
        s.ev += [(int(t * T) + j, 1, ch, p, v), (int((t + d) * T) - 6 + j, 0, ch, p, 0)]
    def drum(s, t, p, v): s.ev += [(int(t * T), 1, 9, p, v), (int(t * T) + 200, 0, 9, p, 0)]
    def render(s, name, beats, loop=True, rate='72k'):
        ev = list(s.ev)
        if loop: ev += [(a + int(beats * T), *r) for a, *r in s.ev]
        mf = mido.MidiFile(ticks_per_beat=T); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm)))
        for p, c, pan, vol in INS.values():
            tr.append(mido.Message('program_change', channel=c, program=p)); tr.append(mido.Message('control_change', channel=c, control=10, value=pan)); tr.append(mido.Message('control_change', channel=c, control=7, value=vol)); tr.append(mido.Message('control_change', channel=c, control=91, value=70))
        tr.append(mido.Message('program_change', channel=9, program=48)); last = 0
        for a, on, c, p, v in sorted(ev, key=lambda e: (e[0], e[1])): tr.append(mido.Message('note_on' if on else 'note_off', channel=c, note=p, velocity=v, time=a - last)); last = a
        mf.save('/tmp/s.mid'); L = beats * 60 / s.bpm
        subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.55', '-r', '48000', '-o', 'synth.reverb.room-size=0.82', '-o', 'synth.reverb.level=0.75', '-o', 'synth.reverb.width=1.0', '-F', '/tmp/s.wav', SF, '/tmp/s.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        # a loop is cut from the second pass, so its start already carries the reverb of its end
        cut = ['-ss', f'{L:.5f}', '-t', f'{L:.5f}'] if loop else ['-t', f'{L + 3:.3f}']
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '/tmp/s.wav', *cut, '-af', 'highpass=f=32,acompressor=threshold=-16dB:ratio=2.2:attack=25:release=220:makeup=2,volume=-2dB,alimiter=limit=0.89:level=false' + ('' if loop else f',afade=t=out:st={L + 1:.2f}:d=2'), '-c:a', 'libopus', '-b:a', rate, f'{OUT}/{name}.ogg'], check=True); print(name, round(L, 1), 's')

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
    s = Score(72); bars = TCH + RCH
    for b, c in enumerate(bars):
        t = b * 4; full = b >= 8; q = tri(c, m('A3'))
        for p in q[:4]: s.n('vln', t, 4.1, p, 52 + 20 * full); s.n('choir', t, 4.1, p - 12 * (b < 4), 50 + 20 * full)
        s.n('cb', t, 4, low(c, 1), 82); s.n('vc', t, 4, low(c), 76); h = tri(c, m('D5'))
        for i in range(8): s.n('bell' if i % 2 else 'harp', t + i * .5, 1.6, h[[0, 3, 1, 4, 2, 5, 1, 3][i] % len(h)], 50 if i % 2 else 60)
        if full: s.n('timp', t, 1.5, low(c), 80); [s.n('tbn', t, 3.9, p, 60) for p in tri(c, m('F3'))[:3]]
    line(s, ['horn'], 0, THEME, 86); line(s, ['horn', 'vln2'], 32, RISE, 94); line(s, ['tpt'], 32, RISE, 54); s.drum(32, 49, 86)
    s.render('menu', len(bars) * 4)

def drive(s, t0, chords, lv, mel=None, who=('horn', 'brass'), oct2=False):   # eight bars of battle: lv 0 quiet, 1 rolling, 2 wide, 3 everything
    for b, c in enumerate(chords):
        t = t0 + b * 4; r = low(c); q = tri(c, m('B3')); o = [r + 12, r + 12, r + 24, r + 12, r + 12, r + 19, r + 24, r + 19]
        for i in range(8): a = i in (0, 3, 6); s.n('vc', t + i * .5, .28, o[i], 112 if a else 80); s.n('sbass', t + i * .5, .3, r, 104 if a else 78)
        s.n('cb', t, 3.8, r - 12 if r > 38 else r, 80)
        for i in range(16):
            if lv: s.n('vln', t + i * .25, .2, q[[0, 2, 1, 2, 3, 2, 1, 2][i % 8]] + 12 * (lv == 3), 86 if i % 6 == 0 else 58)
        for x, v in ((0, 118), (1.5, 98), (3, 108)) if lv else ((0, 104), (3, 80)): s.n('taiko', t + x, .5, 43, v); s.n('timp', t + x, .5, r, v - 10)
        if lv: [s.drum(t + x, 38, v) for x, v in ((1, 56), (2.5, 40), (2.75, 46), (3, 64))]
        if lv in (1, 3): [s.n('tbn', t + x, d, p, 94) for x, d in ((0, .6), (1.5, .4), (3, .6)) for p in tri(c, m('A2'))[:3]]
        if lv >= 2: [s.n('choir', t, 4, p, 96) for p in q[:4]]
        if lv == 2: [s.n('vln2', t, 4, p + 12, 62) for p in q[:3]]; [s.n('bell', t + i * .5, .8, q[[3, 2, 1, 2][i % 4]] + 24, 54) for i in range(8)]
        if not lv: [s.n('trem', t, 4, p, 48 + b * 7) for p in q[:3]]
    if mel: line(s, who, t0, mel, 112); (line(s, ['vln2', 'tpt'], t0, mel, 92, 0) if oct2 else 0)
    s.drum(t0, 49, 106); [s.drum(t0 + 30 + i * .25, 38, 40 + i * 9) for i in range(8)]

def up(txt, k): return ' '.join(w if w[0] == '-' else (lambda p, d: f'{[*N][(N[p[:-1]] + k) % 12]}{int(p[-1]) + (N[p[:-1]] + k) // 12}:{d}')(*w.split(':')) for w in txt.split())
def ch(l, k): return [[*N][(N[c.rstrip("m")] + k) % 12] + ('m' if c.endswith('m') else '') for c in l]

def flight():
    CH.update({k + 'm': tuple([*N][(N[k] + i) % 12] for i in (0, 3, 7)) for k in N}); CH.update({k: tuple([*N][(N[k] + i) % 12] for i in (0, 4, 7)) for k in N})
    s = Score(148); t = 0
    for c, lv, mel, who, o in ((DCH, 0, None, (), 0), (FCH, 1, FLY, ('horn', 'brass'), 0), (DCH, 1, DARK, ('tbn', 'horn'), 0), (RCH, 2, RISE, ('horn', 'vln2'), 0), (FCH, 3, FLY, ('horn', 'brass'), 1), (ch(DCH, 3), 0, up(DARK, 3), ('horn',), 0), (ch(FCH, 3), 3, up(FLY, 3), ('horn', 'tpt', 'brass'), 1), (ch(RCH, 3), 2, up(RISE, 3), ('horn', 'tpt'), 0)): drive(s, t, c, lv, mel, who, o); t += 32
    s.render('flight', t, True, '80k')

def boss():
    s = Score(160); A = ['Em', 'Em', 'F', 'Em', 'C', 'Am', 'F', 'B']; B = ['Am', 'Em', 'F', 'C', 'Am', 'Em', 'Gb', 'B']; t0 = 0
    M1 = 'E4:3 F4:1 E4:2 B4:2 C5:3 A4:1 B4:4 G5:2 E5:2 C5:3 A4:1 A4:2 C5:2 B4:4'; M2 = 'E5:2 C5:2 B4:3 G4:1 A4:2 C5:2 E5:4 F5:2 E5:2 G5:3 E5:1 Gb5:2 Bb5:2 Gb5:4'
    for chords, mel, lv in ((A, None, 0), (A, M1, 1), (B, M2, 2), (A, None, 1), (B, M2, 3), (A, M1, 3)):
        for b, c in enumerate(chords):
            t = t0 + b * 4; r = low(c); q = tri(c, m('C4'))
            for i, p in enumerate([r, r, r + 12, r, r + 1, r, r + 12, r]): s.n('vc', t + i * .5, .3, p + 12, 114 if i % 3 == 0 else 84); s.n('sbass', t + i * .5, .34, p, 108); (s.n('tbn', t + i * .5, .25, p + 12, 80) if i in (0, 3, 6) else 0)
            for x, v in ((0, 122), (.75, 88), (1.5, 108), (2.5, 92), (3, 116), (3.5, 96)): s.n('taiko', t + x, .5, 41, v)
            s.n('timp', t, .6, r, 112); s.n('timp', t + 3, .6, r, 100); s.n('cb', t, 3.8, r - 12 if r > 38 else r, 96)
            if lv: [s.n('choir', t, 3.9, p, 110) for p in q[:4]]; [s.n('vln', t + i * .25, .2, q[[2, 1, 0, 1][i % 4]] + 12, 84 if i % 4 == 0 else 58) for i in range(16)]
            else: [s.n('trem', t, 4, p, 58 + 5 * b) for p in q[:3]]
            if lv > 1: [s.drum(t + x, 38, 64) for x in (1, 3, 3.5)]
        if mel: line(s, ['brass', 'horn'], t0, mel, 116); line(s, ['tpt'] if lv > 1 else ['tbn'], t0, mel, 92, 0 if lv > 1 else -1)
        s.drum(t0, 49, 112); s.drum(t0 + 16, 49, 80); [s.drum(t0 + 30 + i * .25, 38, 44 + i * 9) for i in range(8)]; t0 += 32
    s.render('boss', t0)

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
    for f in (menu, flight, boss, win, lose): f()
