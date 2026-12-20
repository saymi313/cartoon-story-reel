"""python lineup.py <sheet.png> <characters dir> name1 name2 ...   (names in reading order)
Imports several whole front-view characters standing on magenta. Front view only: head, torso and shoes are cut out,
the drawn face is cleared (expressions come from characters/hero), hands are hero's, limbs are drawn in code."""
import sys, json, shutil
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from torso import fix as torso_fix

args = sys.argv[1:]
# --keepface N: keep the drawn face (likenesses); N = height of the mouth above the feet, in sheet pixels
keep = 0
if '--keepface' in args:
    i = args.index('--keepface'); keep = float(args[i + 1]); del args[i:i + 2]
# --sleeves N: the outfits have thick jacket sleeves (about 2N sheet pixels wide) that must come off the body
arm = 0
if '--sleeves' in args:
    i = args.index('--sleeves'); arm = int(args[i + 1]); del args[i:i + 2]
sheet, out, names = args[0], Path(args[1]), args[2:]
UP = 3
im0 = Image.open(sheet).convert('RGB'); im0 = im0.resize((im0.width * UP, im0.height * UP), Image.LANCZOS)
a = np.asarray(im0).astype(float)
m = np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - 60) / 150, 0, 1); alpha = 1 - m
edge = (alpha > 0) & (alpha < 1); k = alpha[edge][:, None]
a[edge] = np.clip((a[edge] - (1 - k) * np.array([255, 0, 255])) / np.maximum(k, .05), 0, 255)
rgba = np.dstack([a, alpha * 255]).astype(np.uint8)

lab, n = nd.label(nd.binary_dilation(alpha > .45, iterations=UP * 2))
figs = [sl for i, sl in enumerate(nd.find_objects(lab), 1) if (sl[0].stop - sl[0].start) > 120 * UP]
if len(figs) != len(names): sys.exit(f'lineup.py: found {len(figs)} characters but {len(names)} names')
figs.sort(key=lambda s: (round(s[0].stop / (im0.height / 6)), s[1].start))   # rows by the feet, then left to right
PX = 2.6 / max(s[0].stop - s[0].start - 4 * UP for s in figs)                 # one scale, so a child stays small
hero = out / 'hero'
disk = lambda r: (np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r)

def crop(img, mask):
    ys, xs = np.where(mask)
    c = img.copy(); c[~nd.binary_dilation(mask, iterations=2)] = 0
    return Image.fromarray(c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]), (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)

for name, sl in zip(names, figs):
    fig = rgba[sl].copy(); solid = fig[..., 3] > 110
    H = solid.shape[0]; bottom = np.where(solid.any(1))[0].max(); top = np.where(solid.any(1))[0].min(); total = bottom - top
    # limb thickness differs from sheet to sheet, so measure the legs first
    runs = []
    for row in solid[int(top + .86 * total):int(top + .91 * total)]:
        lr, c = nd.label(row)
        runs += [int(x.stop - x.start) for (x,) in nd.find_objects(lr) if x.stop - x.start < 16 * UP]
    r = max(int(3.6 * UP), int(np.median(runs) * .5) + UP) if runs else int(3.6 * UP)
    thick = nd.binary_opening(solid, structure=disk(r))                       # arms and legs vanish
    width = thick.sum(1)
    lo, hi = int(top + .40 * total), int(top + .66 * total)
    neck = lo + int(np.argmin(width[lo:hi]))
    lum = fig[..., :3].astype(float).mean(2)

    # ---- head, and where its eyes are
    head_mask = solid.copy(); head_mask[neck + UP * 3:] = False
    lb, _ = nd.label(head_mask); head_mask = lb == np.bincount(lb.ravel())[1:].argmax() + 1
    head, (hx0, hy0, hx1, hy1) = crop(fig, head_mask)
    head = np.array(head); hh, hw = head.shape[:2]
    skin_zone = (head[..., 3] > 200) & (head[..., :3].astype(float).mean(2) > 95)
    grey = head[..., :3].astype(float).mean(2)
    dark = (head[..., 3] > 110) & (grey < min(150, np.median(grey[skin_zone]) - 55))
    yy, xx = np.mgrid[:hh, :hw]
    face = ((xx - hw / 2) / (hw * .33)) ** 2 + ((yy - hh * .63) / (hh * .27)) ** 2 < 1
    dl, dn = nd.label(dark)
    info = []
    for i, sl_ in enumerate(nd.find_objects(dl), 1):
        ys, xs = sl_
        info.append((i, (xs.start + xs.stop) / 2, (ys.start + ys.stop) / 2, xs.stop - xs.start, ys.stop - ys.start))
    # find the eyes first; everything else on the face is measured from them
    dots = [(cx, cy) for i, cx, cy, bw, bh in info
            if .5 < bw / max(1, bh) < 1.8 and .035 * hw < bw < .2 * hw and .25 * hh < cy < .8 * hh and abs(cx - hw / 2) < .32 * hw]
    pairs = [(p, q) for p in dots for q in dots if .18 * hw < q[0] - p[0] < .5 * hw and abs(p[1] - q[1]) < .04 * hh]
    if pairs:
        p, q = min(pairs, key=lambda pq: abs((pq[0][0] + pq[1][0]) / 2 - hw / 2) + abs(pq[0][1] - .55 * hh) / 4)
        ex, ey, sep = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, q[0] - p[0]
    else:
        ex, ey, sep = hw / 2, hh * .6, hw * .3
    remove = np.zeros_like(dark)
    for i, cx, cy, bw, bh in info:
        if abs(cx - ex) < .95 * sep and -.65 * sep < cy - ey < 1.0 * sep and bw <= .24 * hw and bh <= .2 * hh:   # hair, glasses, moustache stay
            remove |= nd.binary_fill_holes(dl == i)
    remove = nd.binary_dilation(remove, iterations=UP * 2) & (head[..., 3] > 200)
    # fill each cleared spot with the skin around it
    idx = nd.distance_transform_edt(~(skin_zone & ~nd.binary_dilation(remove, iterations=UP)), return_distances=False, return_indices=True)
    filled = head[tuple(idx)]
    soft = np.stack([nd.gaussian_filter(filled[..., c].astype(float), UP * 3) for c in range(3)], -1)
    if not keep: head[remove, :3] = soft[remove].astype(np.uint8)

    d = out / name; d.mkdir(parents=True, exist_ok=True)
    head_im = Image.fromarray(head)
    for v in ('front', 'three', 'side', 'back'): head_im.save(d / f'head_{v}.png')

    # ---- torso and shoes
    low = thick.copy(); low[:neck - UP * 6] = False; low[int(bottom - .085 * total):] = False
    slim = nd.binary_opening(low, structure=disk((arm or 8) * UP))             # sleeves go too, the body stays
    low = low & nd.binary_dilation(slim, structure=disk((5 if arm else 3) * UP))
    lb, ln = nd.label(low)
    torso_mask = lb == np.bincount(lb.ravel())[1:].argmax() + 1
    torso, (tx0, ty0, tx1, ty1) = crop(fig, torso_mask)
    for v in ('front', 'three', 'side'): torso.save(d / f'torso_{v}.png')
    feet = solid.copy(); feet[:int(bottom - .06 * total)] = False
    lb, ln = nd.label(feet)
    shoes = sorted(np.argsort(np.bincount(lb.ravel())[1:])[::-1][:2] + 1, key=lambda i: np.where(lb == i)[1].mean())
    for side, i in zip(('l', 'r'), shoes): crop(fig, lb == i)[0].save(d / f'shoe_{side}.png')

    for f in hero.glob('*.png'):
        if f.stem.startswith(('hand_', 'talk_')) or f.stem.endswith(('_eyes', '_mouth')): shutil.copy(f, d / f.name)
    rig = json.loads((hero / 'rig.json').read_text())
    rig['frontOnly'] = True
    rig['face'] = {'x': round(float(ex), 1), 'y': round(float(ey), 1), 'sep': round(float(sep), 1)}
    rig['geo'] = {'headW': round(hw * PX, 3), 'headH': round(hh * PX, 3), 'torsoW': round((tx1 - tx0) * PX, 3), 'torsoH': round((ty1 - ty0) * PX, 3),
                  'hip': round(float(bottom - ty1) * PX, 3), 'neck': round(float(bottom - neck) * PX, 3)}
    if keep:
        cols = np.where(solid[int(bottom - .06 * total):].any(0))[0]
        rig['keepFace'] = True
        rig['mouth'] = {'x': round(float((cols.min() + cols.max()) / 2 - hx0), 1), 'y': round(float(bottom - keep * UP - hy0), 1), 'w': 36 * UP}
    (d / 'rig.json').write_text(json.dumps(rig))
    if keep: torso_fix(d, .42 if arm else .65)   # no chin or beard left on the shirt
    print(f"ok {name}: eyes {'found' if pairs else 'GUESSED'}, {rig['geo']}")
