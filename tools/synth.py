"""The futuristic half of the score: synthesisers written in numpy. Everything is added round a circle, so a loop joins itself exactly."""
import numpy as np
SR = 48000; rng = np.random.default_rng(7)
def hz(p): return 440 * 2 ** ((p - 69) / 12)
class Synth:
    def __init__(s, bpm, beats, loop=True, tail=0):
        s.b = 60 / bpm * SR; s.L = int(round(beats * s.b)); s.N = s.L + int(tail * SR); s.loop = loop; s.bus = {k: np.zeros((s.N, 2)) for k in ('bass', 'arp', 'pad', 'lead', 'hit')}; s.duck = np.ones(s.N); s.memo = {}
    def put(s, bus, t, w, pan=.5, v=1.):   # t in beats
        i = int(t * s.b) % s.N; st = np.stack([w * np.cos(pan * np.pi / 2), w * np.sin(pan * np.pi / 2)], 1) * v * 1.414 if w.ndim == 1 else w * v
        while len(st): n = min(len(st), s.N - i); s.bus[bus][i:i + n] += st[:n]; st = st[n:]; i = 0
        # what runs past the end comes back at the start, as it does in a loop
    def saw(s, f, d, c0, c1, k, harm=36, sq=False):   # a saw (or square) through a filter that falls from c0 to c1 Hz
        key = (round(f, 2), round(d, 4), round(c0, -1), round(c1, -1), k, sq)
        if key in s.memo: return s.memo[key]
        t = np.arange(int(d * SR)) / SR; cut = c1 + (c0 - c1) * np.exp(-t / k); w = np.zeros_like(t)
        for h in range(1, harm + 1, 2 if sq else 1):
            if h * f > 15000: break
            w += np.sin(2 * np.pi * h * f * t + h * .7) / h / (1 + (h * f / cut) ** 3)
        s.memo[key] = w; return w
    def env(s, w, a, r):
        w = w.copy(); a = min(len(w) // 2, int(a * SR)); r = min(len(w) // 2, int(r * SR)); w[:a] *= np.linspace(0, 1, a); w[len(w) - r:] *= np.linspace(1, 0, r) ** 2; return w
    def bass(s, t, d, p, v=1., bright=900):
        w = s.saw(hz(p), d * s.b / SR, bright, 140, .07, 30) + .5 * s.saw(hz(p) * 1.006, d * s.b / SR, bright, 140, .07, 30); sub = np.sin(2 * np.pi * hz(p) * np.arange(len(w)) / SR); s.put('bass', t, np.tanh(s.env(w * .9 + sub * .7, .003, .03) * 1.5), .5, .2 * v)
    def pluck(s, t, p, v=1., bright=2600, pan=.5):
        w = s.saw(hz(p), .42, bright, 260, .06, 24) + .6 * s.saw(hz(p) * 1.005, .42, bright, 260, .06, 24, True); s.put('arp', t, s.env(w * np.exp(-np.arange(len(w)) / SR / .13), .002, .05), pan, .11 * v)
    def pad(s, t, d, ps, v=1., b0=500, b1=1800):
        n = int(d * s.b); x = np.arange(n) / SR; cut = b0 + (b1 - b0) * np.linspace(0, 1, n)
        for i, p in enumerate(ps):
            for det, pan in ((.9955, .1), (1.0007, .5), (1.0052, .9)):
                f = hz(p) * det; w = sum(np.sin(2 * np.pi * h * f * x + h * h * det * 9) / h / (1 + (h * f / cut) ** 2) for h in range(1, 16) if h * f < 12000); s.put('pad', t, s.env(w, .09, .12), pan, .03 * v)
    def lead(s, t, d, p, v=1., slide=None):   # the singing one: a slow vibrato that opens up, sliding in from the last note
        n = int(d * s.b + .12 * SR); x = np.arange(n) / SR; f = hz(p) * (1 + .0065 * np.sin(2 * np.pi * 5.6 * x) * np.clip((x - .16) * 4, 0, 1))
        if slide: f = f + (hz(slide) - hz(p)) * np.exp(-x / .028)
        ph = 2 * np.pi * np.cumsum(f) / SR; w = np.sin(ph) + .42 * np.sin(2 * ph + .4) + .2 * np.sin(3 * ph) + .1 * np.sin(4 * ph + 1) + .3 * np.sin(ph * 1.004); s.put('lead', t, s.env(w, .025, .14), .5, .085 * v)
    def boom(s, t, v=1., f0=120, f1=38, d=.9):
        x = np.arange(int(d * SR)) / SR; ph = 2 * np.pi * (f1 * x + (f0 - f1) * .05 * (1 - np.exp(-x / .05))); w = np.sin(ph) * np.exp(-x / (d * .28)); w += rng.standard_normal(len(x)) * np.exp(-x / .006) * .3; s.put('hit', t, s.env(np.tanh(w * 1.6), .001, .1), .5, .34 * v)
    def kick(s, t, v=1.):
        s.boom(t, v, 190, 47, .32); i = int(t * s.b) % s.N; n = int(.24 * SR); d = 1 - .55 * v * np.exp(-np.arange(n) / SR / .08); m = min(n, s.N - i); s.duck[i:i + m] *= d[:m]
    def tick(s, t, v=1., pan=.5, d=.03):
        x = np.arange(int(.12 * SR)) / SR; w = np.diff(rng.standard_normal(len(x) + 2), 2) * np.exp(-x / d); s.put('hit', t, w, pan, .03 * v)
    def clap(s, t, v=1.):
        x = np.arange(int(.3 * SR)) / SR; w = np.diff(rng.standard_normal(len(x) + 1)) * (np.exp(-x / .055) + .6 * np.exp(-((x - .012) / .004) ** 2)) + np.sin(2 * np.pi * 190 * x) * np.exp(-x / .05) * .8; s.put('hit', t, w, .5, .12 * v)
    def rise(s, t, d, v=1.):   # wind that swells into the next part
        n = int(d * s.b); u = np.linspace(0, 1, n); z = rng.standard_normal((n, 2)); y = np.zeros_like(z); a = .02 + .5 * u ** 2; q = np.zeros(2)
        for i in range(0, n, 32):
            seg = z[i:i + 32]; k = a[i]; e = (1 - k) ** np.arange(len(seg), -1, -1)
            for c in (0, 1): f = np.convolve(seg[:, c] * k, (1 - k) ** np.arange(len(seg)))[:len(seg)] + q[c] * e[::-1][1:]; y[i:i + 32, c] = f; q[c] = f[-1]
        ph = np.cumsum(110 * 2 ** (u * 3)) / SR * 2 * np.pi; y += (np.sin(ph) * .12 * u)[:, None]; s.put('hit', t, y * (u ** 2.2)[:, None], v=.3 * v)
    def blip(s, t, p, v=1., pan=.5): x = np.arange(int(.09 * SR)) / SR; s.put('arp', t, np.sin(2 * np.pi * hz(p) * x) * np.exp(-x / .022), pan, .1 * v)
    def mix(s, gains=None):
        g = dict(bass=1, arp=1, pad=1, lead=1, hit=1); g.update(gains or {}); d3 = int(s.b * .75); arp = s.bus['arp'].copy(); e = s.bus['arp']
        for k in range(1, 5): e = np.roll(e[:, ::-1], d3, 0) * .46; arp += e            # echoes that bounce from side to side
        n = int(2.6 * SR); x = np.arange(n) / SR; ir = rng.standard_normal((n, 2)) * np.exp(-x / .55)[:, None]; ir[:int(.018 * SR)] = 0; ir = np.cumsum(ir, 0) * .12 + ir; ir -= ir.mean(0); ir /= np.sqrt((ir ** 2).sum(0))
        wet = arp * .5 * g['arp'] + s.bus['pad'] * .5 * g['pad'] + s.bus['lead'] * .7 * g['lead'] + s.bus['hit'] * .16 * g['hit']; pad = np.zeros((s.N, 2)); m = min(n, s.N); pad[:m] = ir[:m]
        rev = np.fft.irfft(np.fft.rfft(wet, axis=0) * np.fft.rfft(pad, axis=0), s.N, axis=0) * .42
        return (s.bus['bass'] * g['bass'] + arp * g['arp'] + s.bus['pad'] * g['pad']) * s.duck[:, None] + s.bus['lead'] * g['lead'] + s.bus['hit'] * g['hit'] + rev * (.4 + .6 * s.duck[:, None])
