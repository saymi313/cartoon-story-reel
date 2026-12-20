# Build contract: "Ulte Pair" (Pakistani churail folk tale), 15 s, 1080x1920, 30 fps

Read `STYLE.md` first. (This is the real contract used for the example build.) Everything is plain ES modules loaded by `index.html` through an import map:
`"three"` -> `node_modules/three/build/three.module.js` (r187), `"three/addons/"` -> `node_modules/three/examples/jsm/`.
Rendering must be **deterministic**: no `Math.random()` without a seed, no `Date`/`performance.now()`. Everything is a
function of the time `t` in seconds. Use `rng(seed)` from `src/toon.js`.

## Who owns what (touch only your own files)

| File | Owner |
|---|---|
| `src/toon.js` (materials, textures, characters, props) | Agent B (characters and props) |
| `src/world.js` (village set, sky, lights, modes) and `src/shots.js` (shot list and cameras) | Agent C (set and camera) |
| `SCRIPT.md`, `src/timing.js` (captions), `sfx.py` (sound design) | Agent A (script and sound) |
| `index.html`, `src/main.js`, `render.mjs`, post-processing (ink outlines, DOF, grade, dissolves, grain, captions) | Lead (me) |

**The ink outlines are drawn by the lead's post pass** (edges from depth plus normals). Do NOT add inverted-hull outlines.
Thin black geometry for stick limbs is still wanted. Inner lines painted *into textures* (brick joints, face features) are wanted.

Objects that must not get outlines and must not hide things in the normal pass (glows, light beams, stars, footprint decals,
smoke) go on **layer 1**: `obj.layers.set(GLOW_LAYER)`. Everything else stays on layer 0.

## World scale and layout (metres, +y up)

- A dirt village lane runs along the z axis, from the village at z = +12 to the peepal tree at **(0, 0, -14)**.
- Mud walls line the lane at x = ±3 from z = +11 to z = -5, height 2.3. Houses with flat roofs sit behind them, some with warm-lit small windows.
- An elder's courtyard sits on the right side near **(2.2, 0, 9)**: a wall with a wooden door and a hanging lamp behind him.
- A **charpai** at (-1.6, 0, 7.5) with the **lantern** on it (top of the charpai at y ≈ 0.55).
- The **peepal tree** has a massive twisted trunk, a wide dark canopy at y = 4 to 8, hanging aerial roots, and a round brick **chabutra**
  (platform, radius 2.2, height 0.45) around the trunk. Behind it are open fields, distant tree silhouettes and a big moon low in the sky at -z.
- Characters are about 2.4 m tall with the head centre at y ≈ 2.2 (scale is cartoon, not real).

## src/toon.js API (Agent B implements; Agent C codes against it)

```js
export const GLOW_LAYER = 1;
export const INK = '#1a1730';
export function rng(seed) -> () => number in [0,1)              // mulberry32
export function toonMat(color, opts = {}) -> THREE.Material     // MeshToonMaterial, soft gradient map; opts: map, emissive, emissiveIntensity, side, transparent, opacity
export const TEX = { dirt, mud, brick, wood, weave, plaster, field } // THREE.CanvasTexture each (sRGB, repeat wrapping); painted look with drawn ink lines and grain
export function makeChar(kind) -> Char
//   kind: 'ali' (protagonist: white face, black hair, blue kameez, ID-less), 'elder' (white beard, white turban/pagri, brown waistcoat over white kameez),
//         'churail' (pale grey-white face, very long black hair to the waist, white/off-white dupatta-dress, BACKWARD bare feet),
//         'villagerA' (yellow kameez, topi cap), 'villagerB' (purple kameez, cream face, moustache)
// Char = {
//   group: THREE.Group,          // origin at ground between the feet, facing +z
//   head: THREE.Object3D,        // rotate head.rotation.y for head turns (the churail can turn 180 degrees)
//   setExpr(name),               // 'neutral' | 'happy' | 'stern' | 'scared' | 'terrified' | 'grin' (churail evil grin: red eyes, teeth) | 'worried' | 'blank'
//   pose(p),                     // p = { walk: phase (radians, 0 = standing), lantern: 0..1 (right arm holds lantern up, 0 = hanging low), wag: phase (finger wag, elder),
//                                //       lean: radians forward, armsUp: 0..1 (shocked hands), lookDown: 0..1 }
//   handR: THREE.Object3D,       // world-attachable right hand (the lantern parents here)
// }
export function makeLantern() -> { group, light /* THREE.PointLight, warm #ffae4a */, setLit(k /* 0..1, can flicker */) }
//   a hurricane lamp ("lalten"): red-painted metal base and top, glass chimney with a glowing flame, a wire cage and a hoop handle. About 0.45 m tall. Glow sprite on GLOW_LAYER.
export function makeCharpai() -> THREE.Group         // woven rope bed, 2 x 1 m, legs, top at y = 0.55
export function makeFootprints(n, opts) -> THREE.Group // a trail of bare footprints on the ground (decals on GLOW_LAYER), opts: { backward: true, spacing, from: [x,z], to: [x,z] }
//   backward = the toes point AWAY from the direction of travel (the churail's mark). They must read instantly from 3 m up.
export function makeGlow(color, size, opacity) -> THREE.Sprite (additive, GLOW_LAYER)
export function makeBeam(color, radiusTop, radiusBottom, height, opacity) -> THREE.Mesh // soft volumetric light cone, additive, GLOW_LAYER
```

## src/world.js and src/shots.js API (Agent C)

```js
// world.js
export function buildWorld(scene) -> World
// World = { chars: { ali, elder, churail, villagerA, villagerB }, lantern, lanternDropped /* a second lantern lying on its side, unlit, for the morning */,
//           footprints, setMode(mode, k = 1), hideAll() /* hides chars & per-shot props */ }
// modes: 'night' (deep indigo/blue ambient, purple-pink horizon glow, cold moonlight, warm lantern pockets, light fog),
//        'red' (the reveal: ambient dims, red-tinted rim light, lantern flickering low),
//        'morning' (pale warm sunrise, soft blue shadows, long yellow sun shafts, no lantern).
// shots.js
export const SHOTS = [ { name, t0, t1, mode, apply(world, t, u) -> Cam } ]   // t = global seconds, u = 0..1 progress in the shot
// Cam = { pos: [x,y,z], target: [x,y,z], fov, roll /* radians */, focus /* metres from camera to the in-focus point */, aperture /* 0 = sharp, 1 = strong */ }
```

`apply` must set every character and prop it uses every frame (call `world.hideAll()` first), because shots can be rendered
in any order and two shots render on the same frame during a dissolve (the lead calls `apply` for shot A, renders, then shot B, renders).
Shots overlap by nothing: the lead dissolves 0.1 s either side of each boundary, so `apply` must also accept `t` from `t0 - 0.1` to `t1 + 0.1` (u can go a little outside 0..1).

## Shot list (times are fixed; captions are timed to these windows)

| # | t0 to t1 | VO line | Picture |
|---|---|---|---|
| S1 | 0.00 to 2.00 | "Pakistan ke gaon mein raat ko..." | Low close push past the lit lantern on the charpai (lantern sharp, then focus racks to the far end of the lane, where a tiny white figure stands under the peepal tree in moonlight). night |
| S1b | 2.00 to 3.35 | "...koi aurat roye, toh madad mat karna." | The elder in a close medium shot in front of his courtyard door, stern, wagging his finger at camera. Slow push-in, slight dutch. night |
| S2 | 3.35 to 5.80 | "Socho, tum lalten le kar ghar ja rahe ho." | A side tracking shot: Ali walks down the lane (toward -z) holding the lantern up, mud wall behind him, moon peeking over the roofs. night |
| S3 | 5.80 to 7.95 | "Peepal ke neeche, woh tumhara naam leti hai." | Over Ali's shoulder (Ali blurred in the foreground left), pushing toward the tree: the churail stands in front of the chabutra, back to camera, long hair, a moonbeam on her. Her backward feet's toes point at camera (a hidden clue). night |
| S4 | 7.95 to 9.00 | "Tum rukte ho." | A frontal close-up of Ali stopping, terrified face (wide eyes, sweat drop), the lantern lighting him from below. night |
| S5 | 9.00 to 10.55 | "Lalten neeche jaati hai... aur uske pair..." | The camera tilts down from her back to the ground in a warm lantern pool: the BACKWARD feet (heels toward the tree, toes toward camera). night going to red |
| S5b | 10.55 to 12.00 | "...ulte hain." | Her head turns 180 degrees to face camera while the body stays still: an evil grin, red eyes. The lantern flickers and dies. red |
| S6 | 12.00 to 15.00 | "Subah, gaon ko sirf tumhare qadmon ke nishaan milte hain. Ulte." | Morning, top-down and slowly rotating/descending over the lane by the tree: the dropped lantern on its side, a trail of BACKWARD footprints leading to the tree, villagerA and villagerB at the frame edge staring down, worried. The last 0.6 s pushes into the dropped lantern (a loop back to the opening). morning |
