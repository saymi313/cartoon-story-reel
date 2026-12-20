"""python logos.py <sheet.png> <logos dir> [--flags] name1 ... name9   (3x3 sheet on magenta, reading order)
Cuts crest-<name>.png, and with --flags also flag-<name>.png from the right side of each cell.
Name labels under the pictures are ignored.
With --items (objects without labels) it writes item-<name>.png."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

args = sys.argv[1:]; flags = '--flags' in args
if flags: args.remove('--flags')
items = '--items' in args
if items: args.remove('--items')
sheet, out, names = args[0], Path(args[1]), args[2:]
out.mkdir(parents=True, exist_ok=True)
im = Image.open(sheet).convert('RGB'); W = 1536; im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
a = np.asarray(im).astype(float)
alpha = 1 - np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1] - 60) / 150, 0, 1)
edge = (alpha > 0) & (alpha < 1); k = alpha[edge][:, None]
a[edge] = np.clip((a[edge] - (1 - k) * np.array([255, 0, 255])) / np.maximum(k, .05), 0, 255)
rgba = np.dstack([a, alpha * 255]).astype(np.uint8)
u = W / 1024
for i, name in enumerate(names):
    r, c = divmod(i, 3)
    y0, y1 = [(0, 341), (341, 683), (683, 1024)][r] if items else [(0, 325), (352, 664), (693, 981)][r]  # the rows between the labels
    cell = rgba[int(y0 * u):int(y1 * u), int(c * W / 3):int((c + 1) * W / 3)]
    lab, n = nd.label(cell[..., 3] > 110)
    parts = [(j + 1, s) for j, s in enumerate(nd.find_objects(lab)) if (lab[s] == j + 1).sum() > 60]
    side = lambda s: flags and s[1].start > .625 * cell.shape[1]
    for kind, want in (('item' if items else 'crest', False), ('flag', True)):
        ids = [j for j, s in parts if side(s) == want]
        if not ids: continue
        m = nd.binary_dilation(np.isin(lab, ids), iterations=2)
        ys, xs = np.where(m); cut = cell.copy(); cut[~m] = 0
        Image.fromarray(cut[ys.min():ys.max() + 1, xs.min():xs.max() + 1]).save(out / f'{kind}-{name}.png')
