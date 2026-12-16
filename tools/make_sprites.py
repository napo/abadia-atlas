#!/usr/bin/env python3
"""Cut the character reference sheets into transparent sprite views and write src/visitor-sprites.js.

Inputs  (assets/characters/reference/, made by the maintainer with Meta MuSE, see assets/characters/README.md):
  guglielmo-sheet.png          front | side | back on one sheet
  adso-front.png adso-side.png adso-back.png
Output  src/visitor-sprites.js: `const visitorSpriteData={william:{h:..,views:{front,side,back}},adso:{..}}`, each view a WebP data URI
        cropped to its figure, feet on the bottom edge, all views of a character at the same pixel scale.
Side views face LEFT in the source images; the renderer mirrors them when the figure walks to the right.
Run: python3 tools/make_sprites.py   (needs Pillow, numpy, scipy)
"""
import base64, io, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

root = Path(__file__).resolve().parent.parent
ref = root / 'assets/characters/reference'
HEIGHT = 560          # pixels of the tallest view of a character
BG = 222              # a pixel whose darkest channel is above this and connected to the border is background

def cut(path):
    """RGBA image of the figure: background removed (flood from the border), edge anti-aliased and de-fringed."""
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    minc = im.min(axis=2)
    cand = minc > BG
    lab, n = ndimage.label(cand)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    fg = ~bg
    # soft contact shadows on the floor: light, nearly grey pixels in the lowest part of the figures
    rows = np.where(fg.any(axis=1))[0]
    low = np.zeros_like(fg); low[int(rows[-1] - 0.09 * (rows[-1] - rows[0])):] = True
    grey = (im.max(axis=2) - minc) < 34
    fg = fg & ~(low & grey & (minc > 150))
    fg = ndimage.binary_opening(fg, iterations=2)
    # keep only the large blobs (drops specks of shadow)
    lab, n = ndimage.label(fg)
    sizes = ndimage.sum(fg, lab, range(1, n + 1))
    keep = [i + 1 for i, s in enumerate(sizes) if s > 2000]
    fg = np.isin(lab, keep)
    # fill only small holes (specks inside the figure); the white gaps between arms and body stay transparent
    holes = ndimage.binary_fill_holes(fg) & ~fg
    hl, hn = ndimage.label(holes)
    hs = ndimage.sum(holes, hl, range(1, hn + 1))
    fg = fg | np.isin(hl, [i + 1 for i, v in enumerate(hs) if v < 120])
    # soft edge: 2px band around the cut where alpha follows how far the pixel is from white
    inner = ndimage.binary_erosion(fg, iterations=2)
    band = fg & ~inner
    alpha = np.where(inner, 255.0, 0.0)
    soft = np.clip((250.0 - minc) / (250.0 - 175.0), 0, 1) * 255.0
    alpha = np.where(band, soft, alpha)
    outer = ndimage.binary_dilation(fg, iterations=1) & ~fg
    alpha = np.where(outer, np.clip((248.0 - minc) / 60.0, 0, 1) * 110.0, alpha)
    a = alpha / 255.0
    # de-fringe: remove the white that bled into the edge pixels
    rgb = np.where(a[..., None] > 0.02, (im - (1 - a[..., None]) * 255.0) / np.maximum(a[..., None], 0.02), im)
    rgb = np.clip(rgb, 0, 255)
    out = np.dstack([rgb, alpha]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

def bbox(img):
    return img.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()

def split(img, parts=3):
    """Cut a sheet into its figures at the emptiest column near each third (the hems of neighbouring figures can almost touch)."""
    a = (np.asarray(img.getchannel('A')) > 24).sum(axis=0).astype(float)
    a = ndimage.uniform_filter1d(a, 9)
    W = len(a)
    cuts = [0]
    for k in range(1, parts):
        lo, hi = int(W * (k / parts - 0.09)), int(W * (k / parts + 0.09))
        cuts.append(lo + int(np.argmin(a[lo:hi])))
    cuts.append(W)
    return [img.crop((cuts[i], 0, cuts[i + 1], img.height)) for i in range(parts)]

def pack(views, who, h_px=HEIGHT):
    """Same scale for all views of a character; feet on the bottom edge; encoded as WebP data URIs."""
    boxes = [bbox(v) for v in views.values()]
    top = min(b[1] for b in boxes); bottom = max(b[3] for b in boxes)
    scale = h_px / (bottom - top)
    out = {}
    for name, v in views.items():
        b = bbox(v)
        crop = v.crop((b[0], top, b[2], bottom))
        # the shoes of every view end on the same line: align each view's own bottom to the common bottom
        shift = bottom - b[3]
        canvas = Image.new('RGBA', (crop.width, bottom - top), (0, 0, 0, 0))
        canvas.paste(crop.crop((0, 0, crop.width, crop.height - shift)), (0, shift))
        w, h = max(1, round(canvas.width * scale)), h_px
        canvas = canvas.resize((w, h), Image.LANCZOS)
        buf = io.BytesIO(); canvas.save(buf, 'WEBP', quality=84, method=6)
        out[name] = {'w': w, 'h': h, 'uri': 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()}
        canvas.save(root / f'work/sprites/{who}-{name}.png')
    return out

def main():
    (root / 'work/sprites').mkdir(parents=True, exist_ok=True)
    data = {}
    front, side, back = split(cut(ref / 'guglielmo-sheet.png'))
    data['william'] = pack({'front': front, 'side': side, 'back': back}, 'william')
    data['adso'] = pack({'front': cut(ref / 'adso-front.png'), 'side': cut(ref / 'adso-side.png'), 'back': cut(ref / 'adso-back.png')}, 'adso')
    src = ('// GENERATED by tools/make_sprites.py from assets/characters/reference/ (do not edit). Illustrated visitor sprites:\n'
           '// WebP data URIs, one per view; the side view faces left and is mirrored by the renderer.\n'
           'const visitorSpriteData=' + json.dumps(data, separators=(',', ':')) + ';\n')
    (root / 'src/visitor-sprites.js').write_text(src)
    for k, v in data.items():
        print(k, {n: (x['w'], x['h'], len(x['uri']) // 1024) for n, x in v.items()})
    print('src/visitor-sprites.js', len(src) // 1024, 'KiB')

if __name__ == "__main__":
    main()
