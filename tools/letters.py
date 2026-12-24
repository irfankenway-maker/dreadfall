# Turns the letters of the title into outlines for src/letters.js, from the Federo typeface (SIL Open Font License).
# Usage: python3 tools/letters.py "RED NOVA"
import sys, json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
f = TTFont('node_modules/@fontsource/federo/files/federo-latin-400-normal.woff2'); gs = f.getGlyphSet(); cm = f.getBestCmap(); K = 10 / f['OS/2'].sCapHeight; out = {}
def area(p): return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2
for c in sorted(set(sys.argv[1].replace(' ', ''))):
    pen = DecomposingRecordingPen(gs); gs[cm[ord(c)]].draw(pen); lines, cur = [], []; N = 7
    for op, a in pen.value:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op == 'qCurveTo':
            pts = list(a)
            for i in range(len(pts) - 1):
                p0, p1 = cur[-1], pts[i]; p2 = pts[i + 1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2)
                cur += [tuple((1 - t) ** 2 * p0[j] + 2 * t * (1 - t) * p1[j] + t * t * p2[j] for j in (0, 1)) for t in [k / N for k in range(1, N + 1)]]
        elif op == 'curveTo': p0 = cur[-1]; cur += [tuple((1 - t) ** 3 * p0[j] + 3 * t * (1 - t) ** 2 * a[0][j] + 3 * t * t * (1 - t) * a[1][j] + t ** 3 * a[2][j] for j in (0, 1)) for t in [k / N for k in range(1, N + 1)]]
        elif op in ('closePath', 'endPath'):
            q = []
            for p in cur:
                if not q or abs(p[0] - q[-1][0]) + abs(p[1] - q[-1][1]) > 4: q.append(p)
            if abs(q[0][0] - q[-1][0]) + abs(q[0][1] - q[-1][1]) < 4: q.pop()
            lines.append(q)
    lines.sort(key=lambda p: -abs(area(p))); x0 = min(p[0] for l in lines for p in l)
    out[c] = [[round(v, 2) for p in l for v in ((p[0] - x0) * K, p[1] * K)] for l in lines]
open('src/letters.js', 'w').write('// Made by tools/letters.py from Federo: every letter of the title as an outline 10 high, then its holes.\nexport const LETTERS = {\n' + ''.join(f'  {c}: {json.dumps(l, separators=(",", ":"))},\n' for c, l in out.items()) + '};\n')
print({c: (len(l), [len(x) // 2 for x in l]) for c, l in out.items()})
