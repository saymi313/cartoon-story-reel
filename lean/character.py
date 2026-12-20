"""python character.py <characters/name>   cuts parts.png + faces.png (magenta background) into cut-out parts.
parts.png rows: 4 blank heads (front, 3/4, side, back), 3 torsos, limbs (ignored), hands, 2 shoes.
faces.png rows: 3 rows of 3 expressions, then 5 talking mouths."""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

D = Path(sys.argv[1])

def key(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.clip((np.minimum(r, b) - g - 60) / 150, 0, 1)           # how magenta
    alpha = 1 - m
    rgb = a.copy()
    edge = (alpha > 0) & (alpha < 1)
    k = alpha[edge][:, None]
    rgb[edge] = np.clip((a[edge] - (1 - k) * np.array([255, 0, 255])) / np.maximum(k, .05), 0, 255)  # remove the fringe
    return np.dstack([rgb, alpha * 255]).astype(np.uint8)

def blobs(im):
    lab, n = ndimage.label(im[..., 3] > 110)
    out = []
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        ys, xs = sl
        if (lab[sl] == i).sum() < 40: continue
        out.append(dict(i=i, x0=xs.start, x1=xs.stop, y0=ys.start, y1=ys.stop))
    return lab, out

def save(im, lab, group, name, box=None):
    x0, y0, x1, y1 = box or (min(b['x0'] for b in group), min(b['y0'] for b in group), max(b['x1'] for b in group), max(b['y1'] for b in group))
    mask = ndimage.binary_dilation(np.isin(lab, [b['i'] for b in group]), iterations=2)
    crop = im.copy(); crop[~mask] = 0
    Image.fromarray(crop[max(0, y0 - 1):y1 + 1, max(0, x0 - 1):x1 + 1]).save(D / f'{name}.png')

def rows(bs, n):
    """split blobs into n horizontal rows at the n-1 widest empty bands"""
    bs = sorted(bs, key=lambda b: b['y0'])
    gaps, bottom = [], bs[0]['y1']
    for k, b in enumerate(bs[1:], 1):
        gaps.append((b['y0'] - bottom, k)); bottom = max(bottom, b['y1'])
    cuts = [0] + sorted(k for _, k in sorted(gaps, reverse=True)[:n - 1]) + [len(bs)]
    return [sorted(bs[a:b], key=lambda b: b['x0']) for a, b in zip(cuts, cuts[1:])]

def need(cond, what):
    if not cond: sys.exit(f'character.py: {what}. Re-generate the sheet with the prompt in references/characters.md')

# ---- parts
im = key(D / 'parts.png'); lab, bs = blobs(im)
bs = [b for b in bs if not (b['y1'] - b['y0'] > 3 * (b['x1'] - b['x0']))]   # drop the limb sticks (drawn in code)
W = im.shape[1]
big = sorted([b for b in bs if b['x1'] - b['x0'] > W * .09], key=lambda b: b['y0'])
need(len(big) >= 7, f'expected 4 heads and 3 torsos, found {len(big)} large shapes')
heads, torsos = sorted(big[:4], key=lambda b: b['x0']), sorted(big[4:7], key=lambda b: b['x0'])
low = [b for b in bs if b['y0'] > max(t['y1'] for t in torsos) and b['x1'] - b['x0'] > W * .02 and b['y1'] - b['y0'] > W * .015 and b['y1'] - b['y0'] < 2.2 * (b['x1'] - b['x0'])]
r = rows(low, 2); need(len(r) == 2 and len(r[0]) >= 4 and len(r[1]) >= 2, 'expected a row of hands above a row of 2 shoes')
for name, b in zip(['head_front', 'head_three', 'head_side', 'head_back'], heads): save(im, lab, [b], name)
for name, b in zip(['torso_front', 'torso_three', 'torso_side'], torsos): save(im, lab, [b], name)
for name, b in zip(['hand_relaxed', 'hand_point', 'hand_fist', 'hand_open', 'hand_hold'], r[0]): save(im, lab, [b], name)
if len(r[0]) < 5: save(im, lab, [r[0][0]], 'hand_hold')
save(im, lab, [r[1][0]], 'shoe_l'); save(im, lab, [r[1][-1]], 'shoe_r')

# ---- faces: each one is aligned by its eyebrows
im = key(D / 'faces.png'); lab, bs = blobs(im); W = im.shape[1]
bands = rows(bs, 4); need(len(bands) == 4, 'expected 4 rows on the face sheet')
faces, sep = {}, None
names = ['neutral', 'happy', 'grin', 'smug', 'shocked', 'scared', 'sad', 'angry', 'crying']
for row in range(3):
    for col in range(3):
        cell = [b for b in bands[row] if col * W / 3 <= (b['x0'] + b['x1']) / 2 < (col + 1) * W / 3]
        need(cell, f'face {names[row * 3 + col]} is missing')
        top = min(b['y0'] for b in cell); h = max(b['y1'] for b in cell) - top
        upper = sorted([b for b in cell if b['y0'] < top + .3 * h], key=lambda b: b['x0'] - b['x1'])[:2]
        need(len(upper) == 2, 'each face needs two eyebrows')
        cx = sum((b['x0'] + b['x1']) / 2 for b in upper) / 2
        sep = sep or abs((upper[0]['x0'] + upper[0]['x1']) - (upper[1]['x0'] + upper[1]['x1'])) / 2
        mouth = [b for b in cell if abs((b['x0'] + b['x1']) / 2 - cx) < .25 * sep and (b['y0'] + b['y1']) / 2 > top + .55 * sep]
        eyes = [b for b in cell if b not in mouth]
        for part, group in (('eyes', eyes), ('mouth', mouth)):
            if not group: continue
            n = f'{names[row * 3 + col]}_{part}'
            box = (min(b['x0'] for b in group), min(b['y0'] for b in group), max(b['x1'] for b in group), max(b['y1'] for b in group))
            save(im, lab, group, n, box)
            faces[n] = [round(box[0] - 1 - cx, 1), round(box[1] - 1 - top, 1)]   # offset from the brow anchor
mouths = []
for b in bands[3]:
    if mouths and b['x0'] - max(m['x1'] for m in mouths[-1]) < W * .03: mouths[-1].append(b)
    else: mouths.append([b])
need(len(mouths) >= 4, 'expected 5 talking mouths in the last row')
for k, g in enumerate(mouths[:5]): save(im, lab, g, f'talk_{k}')
(D / 'rig.json').write_text(json.dumps({'browSep': round(sep, 1), 'faces': faces, 'talk': len(mouths[:5])}))
print(f'ok: {D.name} -> {len(list(D.glob("*.png"))) - 3} parts')
