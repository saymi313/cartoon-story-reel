# The engine: files, APIs and rules

A project (`~/reels/<slug>/`, made by `scripts/new_project.sh`) is one HTML page rendered frame by frame:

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
makeChar(kind) -> { group, head, setExpr(name), pose(p), handR }
  kinds so far: 'ali' (young man, blue kameez), 'elder' (white pagri, beard, waistcoat), 'churail' (long hair, white dress, backward feet),
                'villagerA' (yellow kameez, topi), 'villagerB' (purple kameez, moustache)
  expressions: neutral happy stern scared terrified grin worried blank
  pose: { walk (phase), lantern (0..1 right arm up), wag (finger wag phase), lean, armsUp, lookDown }
makeLantern() -> { group, light, setLit(k) }, makeCharpai(), makeFootprints(n, {backward, spacing, size, from, to, color, opacity}),
makeGlow(color, size, opacity), makeBeam(color, rTop, rBottom, height, opacity)
```
**New topics need new kinds.** Add them in `makeChar` the same way: a big head (radius about 0.5, centre about y 2.2), the face painted on a canvas
mapped to a sphere segment in front of the head (bold 19 px ink features), a hair cap with drawn strands and a sheen band, a capsule body in
clothing colour with one detail (a tie, a badge, a waistcoat), stick limbs at `LIMB_R = 0.02` in flat ink, ball hands, chunky shoes.
Office workers, soldiers, kings, scientists, footballers, animals with the same head-and-stick logic: all fit.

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
`main.js` and `sfx.py` both follow it.
