# Cuts the name of the game out of shots/logo-*.png and puts it on the Steam pictures. Run after scripts/steam.mjs.
from PIL import Image, ImageFilter
import numpy as np
load = lambda n: np.asarray(Image.open(f'shots/logo-{n}.png').convert('RGB')).astype(float) / 255
b, w, e = load('black'), load('white'), load('empty')
a = np.clip(1 - (w - b).min(2) / np.maximum(e.min(2), .2), 0, 1); a = np.maximum(a, b.max(2) * .9); a = np.clip((a - .05) / .95, 0, 1)   # the faint end of the glow would show as a box
rgb = np.clip(b * 1.14 / np.maximum(a, .02)[..., None], 0, 1)
im = Image.fromarray((np.dstack([rgb, a]) * 255).astype('uint8'), 'RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 2 else 0).getbbox()); im.save('deck/art/logo.png', optimize=True); print('logo', im.size)
def stamp(name, left, top, width):
    p = Image.open(f'deck/art/{name}.png').convert('RGBA'); W, H = p.size; k = im.resize((int(W * width), int(W * width * im.height / im.width)), Image.LANCZOS); at = (int(W * left), int(H * top))
    s = Image.new('RGBA', p.size); s.paste((4, 6, 14, 190), at, k.getchannel('A')); p.alpha_composite(s.filter(ImageFilter.GaussianBlur(W * .02))); p.alpha_composite(k, at); p.convert('RGB').save(f'deck/art/{name}.png', optimize=True)
stamp('capsule', .2, .04, .6); stamp('wide-capsule', .045, .08, .3)
h = Image.open('deck/art/hero.png').convert('RGB'); w = int(h.height * 1664 / 768); h.crop((h.width - w - 80, 0, h.width - 80, h.height)).resize((1664, 768), Image.LANCZOS).save('public/shot-1.jpg', quality=86)   # the picture that an app store or the install prompt shows
