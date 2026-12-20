"""python faces.py <sheet.png> <characters dir> name1 name2 ...   (one name per row, top to bottom)
Expression sheet on magenta: columns neutral, happy, angry, shocked, crying. The characters must already exist
(lineup.py); their heads are replaced and the face then follows "expr". Row labels are ignored."""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

sheet, out, names = sys.argv[1], Path(sys.argv[2]), sys.argv[3:]
COLS = ['neutral', 'happy', 'angry', 'shocked', 'crying']
im = Image.open(sheet).convert('RGB'); im = im.resize((2000, round(im.height * 2000 / im.width)), Image.LANCZOS)
a = np.asarray(im).astype(float)
alpha = 1 - np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - 60) / 150, 0, 1)
edge = (alpha > 0) & (alpha < 1); k = alpha[edge][:, None]
a[edge] = np.clip((a[edge] - (1 - k) * np.array([255, 0, 255])) / np.maximum(k, .05), 0, 255)
rgba = np.dstack([a, alpha * 255]).astype(np.uint8)
lab, n = nd.label(nd.binary_dilation(alpha > .45, iterations=2))
min_h = .5 * im.height / len(names)                      # labels and stray drops are much smaller than a head
heads = [(i, s) for i, s in enumerate(nd.find_objects(lab), 1) if s[0].stop - s[0].start > min_h]
if len(heads) != 5 * len(names): sys.exit(f'faces.py: found {len(heads)} heads, expected {5 * len(names)}')
heads.sort(key=lambda h: h[1][0].start + h[1][0].stop)
for row, name in enumerate(names):
    cut = []
    for i, s in sorted(heads[row * 5:row * 5 + 5], key=lambda h: h[1][1].start):
        c = rgba[s].copy(); c[~nd.binary_dilation(lab[s] == i)] = 0
        cut.append(Image.fromarray(c))
    W, H = max(c.width for c in cut), max(c.height for c in cut)     # one canvas, hair tops aligned
    d = out / name; rig = json.loads((d / 'rig.json').read_text())
    old = Image.open(d / 'head_front.png').size
    for expr, c in zip(COLS, cut):
        face = Image.new('RGBA', (W, H)); face.paste(c, ((W - c.width) // 2, 0)); face.save(d / f'x_{expr}.png')
        if expr == 'neutral':
            for v in ('front', 'three', 'side', 'back'): face.save(d / f'head_{v}.png')
            nh = c.height
    # the mouth is where the teeth of the happy face are
    h = np.asarray(Image.open(d / 'x_happy.png')).astype(int)
    white = (h[..., :3].min(2) > 215) & (h[..., 3] > 200)
    yy, xx = np.mgrid[:H, :W]
    white &= (yy > .55 * nh) & (yy < .93 * nh) & (abs(xx - W / 2) < .24 * W)
    wl, wn = nd.label(nd.binary_dilation(white, iterations=2))
    if not wn: sys.exit(f'faces.py: no teeth found on {name} happy')
    ys, xs = np.where(wl == np.bincount(wl.ravel())[1:].argmax() + 1)
    rig['mouth'] = {'x': round(float(xs.min() + xs.max()) / 2, 1), 'y': round(float(ys.min() + ys.max()) / 2, 1), 'w': round(float(xs.max() - xs.min()) * .85, 1)}
    rig['exprs'] = COLS
    rig['geo']['headH'] = round(rig['geo']['headW'] * H / W, 3)
    (d / 'rig.json').write_text(json.dumps(rig))
    print('ok', name)
