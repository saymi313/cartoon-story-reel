"""python torso.py <characters/name> ...   Rebuilds the torso of a kept-face character: the cut from a line-up keeps the
chin or beard on top of the shirt. The top is redrawn as a clean rounded shoulder line in the kit's own colours."""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

def fix(d, at=.65):   # at: how far down the chin reaches (suits with a short chin: .42, to keep collar and tie)
    d = Path(d)
    rig = json.loads((d / 'rig.json').read_text())
    if rig.get('cleanTorso'): return
    a = np.array(Image.open(d / 'torso_front.png').convert('RGBA'))
    H, W = a.shape[:2]
    solid = a[..., 3] > 128
    y45, y65, top = int(min(at, .45) * H), int(at * H), int(.08 * H)
    xs = np.where(solid[y45])[0]; cx, hw = (xs.min() + xs.max()) / 2, (xs.max() - xs.min()) / 2
    yy, xx = np.mgrid[:H, :W]
    k = np.clip((y45 - yy) / (y45 - top), 0, 1)
    dome = (yy >= top) & (yy < y45) & (np.abs(xx - cx) <= hw * (.55 + .45 * np.sqrt(1 - k ** 2)))
    mask = dome | (solid & (yy >= y45))
    line = max(3, int(.04 * H))
    inner = nd.binary_erosion(mask, iterations=line)
    cols = np.where(inner[y65])[0]
    out = a.copy()
    upper = yy < y65
    out[upper & inner] = a[y65, np.clip(xx[upper & inner], cols.min() + line, cols.max() - line)]
    out[upper & mask & ~inner] = (30, 19, 32, 255)
    out[upper & ~mask] = 0
    for v in ('front', 'three', 'side'): Image.fromarray(out).save(d / f'torso_{v}.png')
    rig['cleanTorso'] = True
    (d / 'rig.json').write_text(json.dumps(rig))

if __name__ == '__main__':
    args = sys.argv[1:]; at = .65
    if args[:1] == ['--at']: at = float(args[1]); args = args[2:]
    for p in args: fix(p, at)
