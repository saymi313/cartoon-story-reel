# The engine: files, APIs and rules

A project (`D:/Messi Reel/<slug>/`, made by `scripts/new_project.sh`) is one HTML page rendered frame by frame:

| File | What | Changes per topic? |
|---|---|---|
| `index.html` | 1080x1920 stage, the import map, the caption box (Montserrat 900, 66 px, 11 px dark stroke, centre y 1350) | no |
| `src/main.js` | renderer and post: ink outlines from depth and normals, depth of field, bloom, grade per mode, 6-frame dissolves, paper texture, grain, vignette, hard-switch captions, `window.renderAt(t)` | rarely (add a grade mode) |
| `src/toon.js` | materials, painted textures, the character kit, props | add characters and props |
| `src/world.js` | the set: one connected world, sky, lights, `setMode()` | yes, a new set per topic |
| `src/shots.js` | the shot list: per shot `t0, t1, mode, apply(world, t, u) -> Cam` | yes |
| `src/timing.js` | `DURATION`, the caption chunks per line, `retime(words)` | yes (lines and chunks) |
| `sfx.py` | the synthesised sound bed (numpy + scipy, no samples) | yes (events at shot times) |
| `render.mjs` | Playwright + the installed Chrome, frames piped to ffmpeg. `node render.mjs stills 0.5,3,7 dir` or `video out.mp4 30`; `PAGE=test.html` renders a test page | no |
| `build.sh` | word times, sfx, render, mix (the voice ducks the bed, -14 LUFS) | no |

Determinism: everything is a function of `t`. No `Math.random()` without `rng(seed)`, no clock.

## toon.js (the character kit)

```js
GLOW_LAYER = 1, INK = '#1a1730', rng(seed), toonMat(color, {map, emissive, emissiveIntensity, side, transparent, opacity})
TEX = { dirt, mud, brick, wood, weave, plaster, field }      // painted CanvasTextures with ink lines and grain
makeChar(kind) -> { group, head, setExpr(name), pose(p), handR, sit?(), parts }
  people are flat cartoon cards (src/cards.js, drawn by src/cardtoon.js): 'ali' (blue kameez), 'elder' (white pagri, beard,
  brown waistcoat), 'ammi' (green kameez, maroon dupatta), 'dadi' (lavender kameez, white dupatta, glasses), 'bhai' (kid, orange
  kameez), 'villagerA' (yellow kameez, topi), 'villagerB' (purple kameez, moustache). Spirits ('churail') stay 3D.
  Set globalThis.CARD_STYLE = false before buildWorld for the old 3D sphere-head people.
  expressions: neutral happy stern scared terrified grin worried blank sleep smile_evil relieved yawn cry (cards also: laugh dazed)
makeLantern() -> { group, light, setLit(k) }, makeCharpai(), makeFootprints(n, {backward, spacing, size, from, to, color, opacity}),
makeGlow(color, size, opacity), makeBeam(color, rTop, rBottom, height, opacity)
```
**New topics need new kinds.** Add an outfit to `OUTFITS` in `cards.js` (jacket, pants, boots, skin, hat: hair | cap | topi | pagri |
dupatta | tophat | fedora | bonnet | shako, plus kameez length, vest, drape, beard, moustache, glasses, build adult | stout | kid).
The card look: bean head (h/w about 0.94), adults 3.5 head-heights, stick limbs about 0.055 of the head width, plum ink, flat colour
with a painted crescent shade, deadpan faces, no blush, no eye highlights. A new garment or hat is a drawing case in `cardtoon.js`.
Cards turn to the camera on their own (yaw only, side view while walking across the frame), are lit by the scene, stand on a
contact shadow, lie down in a bed for `pose({ lie: 1 })` (lean: expr "sleep"), and sit on the chair or bed at their spot.

## world.js and shots.js

```js
buildWorld(scene) -> { chars: {...}, <props>, setMode(mode, k), hideAll() }   // modes: e.g. 'day', 'night', 'red', 'morning'
SHOTS = [ { name, t0, t1, mode, apply(world, t, u) -> { pos, target, fov, roll, focus, aperture, grade? } } ]
```
- One connected world: the camera travels through it (down a lane, through a door, up a building). Build it from code only.
- `apply` calls `hideAll()` first and sets everything it uses, every frame (two shots render on one frame during a dissolve, in any order),
  and accepts t from `t0 - 0.1` to `t1 + 0.1`.
- The camera always moves: use `glide(u) = 0.35*smoothstep(u) + 0.65*u` (never eases to a stop), dutch roll 2–6 degrees, faces filling the frame
  in close-ups, foreground blur only on a foreground object (aperture 0.5–1.1 there, 0.3–0.6 elsewhere).
- Things with no outline (glows, beams, stars, decals, smoke) go on `GLOW_LAYER`.
- Lights inside a prop blow the prop out: draw lamp bodies with `MeshBasicMaterial` (flat), let the light fall on the world.
- Hide what crosses the lens (wires, poles, branches) in the shots where it does (see `treeWires` in the example).
- Grade per mode lives in `GRADES` in `main.js` (`lift`, `gain`, `sat`, `bloom`): keep blacks at true black and colour saturated.

## Timing

With a Kokoro read, plan shot times straight from `audio/vo.lines.json` and `audio/vo.words.json`: a shot change on the first word of the
phrase it illustrates, a dissolve ±0.1 s around it. `DURATION` = the reel's length (the read plus about 0.3 s).
If a shot plan was written before the voice existed, `audio/warp.json` (`anchors: [[story, real], ...]`) maps plan time onto voice time;
`main.js` and `sfx.py` both follow it (see `examples/ulte-pair/warp.json`).
