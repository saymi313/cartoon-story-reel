# Reel library: characters, acting, props, sets

Everything is deterministic: a function of the values you pass (mainly `t`). Visual sheets: `test-b.html`
(`PAGE=test-b.html node render.mjs stills 0,1,2,3,4,5 stills/b`: cast, faces, gestures, feet, hair and lying, motion).

## Basics (`src/toon.js`)
```js
const c = makeChar('ali'); scene.add(c.group);   // faces +z; head centre ~2.2 m
c.setExpr('worried');
c.pose({ t, walk, gesture: 'point', g: 1 });      // call every frame; anything left out goes back to rest
```
`c.head.rotation.y` turns the head (`pose` never touches y). `c.parts` = torso, skull, armL, armR, legL, legR, root.
`c.handR` holds props upright. `c.expr` and `c.kind` are readable.

## Characters: `makeChar(kind)`
| kind | who | default face |
|---|---|---|
| `ali` | young man in blue kameez, side-parted hair; the viewer's stand-in | neutral |
| `elder` | Baba: white pagri, beard, brown waistcoat; has the wagging finger | stern |
| `ammi` | mother: green kameez, maroon dupatta over her hair, bare feet; can `grin` | neutral |
| `churail` | long white dress, long blue-black hair, long nails, backward bare feet | blank |
| `villagerA` | yellow kameez, embroidered topi | worried |
| `villagerB` | purple kameez, moustache | worried |
| `dadi` | grandmother: lavender kameez, white dupatta, round glasses | neutral |
| `bhai` | little brother: orange kameez, kid-sized | neutral |

People are flat cartoon cards (`cards.js`): bean heads, plum ink, crescent shading, deadpan faces, lit by the scene. `globalThis.CARD_STYLE = false` brings back the 3D sphere heads. The churail stays 3D.

## Expressions: `c.setExpr(name)` (all kinds)
| name | use it for |
|---|---|
| `neutral` | calm, listening |
| `happy` | closed ^ ^ eyes and a smile |
| `stern` | a warning or a telling-off |
| `worried` | something is off |
| `scared` | wide eyes, wobbly mouth, sweat drop |
| `terrified` | the big scream face |
| `blank` | dead stare |
| `sleep` | closed eyes, small round mouth |
| `relieved` | closed eyes, open sigh-smile, one sweat drop |
| `smile_evil` | friendly but wrong: unblinking eyes, far too wide smile |
| `grin` | the reveal: rectangle of teeth; glowing red eyes on `churail` and `ammi` |

## Acting: `c.pose({...})`
| key | range | effect |
|---|---|---|
| `t` | seconds | automatic blinking, breathing, idle sway, talking flap, gesture cycles. Without it the figure is still |
| `talk` | 0..1 | speaking mouth (flaps when `t` is given); not on `grin` |
| `bounce` | 0..1 | squash and stretch; drive with a pulse `sin(PI * k)` for dip, hop, dip, rest |
| `headTilt` | radians | head to one side |
| `headNod` | radians, + = down | nod |
| `walk` | phase in radians | walk cycle; 0 = standing |
| `lean` | radians, + = forward | torso lean |
| `lookDown` | 0..1 | head down |
| `armsUp` | 0..1 | startled arms |
| `lantern` | 0..1 | right arm carries a lamp, low to raised |
| `wag` (+ `wagAmt`) | phase | finger wag (`elder`; `wagAll: true` for others) |
| `tilt` | radians | older name for head tilt, adds to `headTilt` |
| `sleep` | 0..1 | arms in, slow deep breathing. Rotate `group` to lie down and `setExpr('sleep')` |

`blink` is skipped on `happy`, `sleep`, `relieved`, `smile_evil`, `grin`.

## Gestures: `pose({ gesture, g })` (`g` 0..1 eases the arm along an arc; default 1)
| gesture | use it for |
|---|---|
| `point` | right arm and finger out to the side and forward; turn `group` to aim it |
| `beckon` | "come here": right hand curls inward repeatedly (needs `t`) |
| `hands_mouth` | both hands to the face: crying, shock, a gasp |
| `shrug` | palms out, shoulders up, head tilted |
| `knock` | right fist knocks; with `t` it hits every 0.5 s (at x.0 and x.5), without `t` it follows `g` |

## Backward feet: `c.setBackwardFeet(bool)` (`ammi`, `churail`)
Defaults: churail `true`, ammi `false`. Backward feet point back with the toes splayed outward, so they read from the
front, side and 3/4. It reads best from the front-side at ankle height.

## Props (`src/toon.js`)
| call | use |
|---|---|
| `makeLantern()` | hurricane lamp with light and glow; `.hang(char)`, `.setLit(k)`, `.group` |
| `makeCharpai()` | woven rope bed, 2 x 1 m, top at 0.55 |
| `makeFootprints(n, { from, to, backward })` | bare-foot prints along a path, forward or backward |
| `makeGlow(color, size, opacity)` | additive halo sprite |
| `makeBeam(color, rTop, rBottom, height, opacity)` | soft light cone, `userData.setOpacity(k)` |
| `toonMat(color, opts)`, `TEX.{dirt,mud,brick,wood,weave,plaster,field}` | toon material and painted textures |
| `rng(seed)`, `INK`, `GLOW_LAYER` | seeded random, ink colour, no-outline layer |

## Set pieces (`src/world.js`)
| call | use |
|---|---|
| `buildWorld(scene)` | village lane and peepal tree; returns `chars`, `setMode(mode, k)`, `hideAll()`, props |
| `buildRoom()` | night interior: bolt door, moon window, quilt bed, pots, clock, lamp, lights |
| `makeHouseDoor()` | lane-side house door with a warm bulb |
| `makeBoltDoor()` | interior door; `setOpen`, `setBolt`, `setShake` |
| `makeMoonWindow()` | barred window; `setShadow(k, x)` passes a silhouette |
| `makeQuiltBed()` | charpai, quilt and backward feet at the foot end; `sit(k)` |
| `makeBareFoot(side, skin)` | a single loose foot |
| `makeClayPots()`, `makeWallClock()` | dressing; clock has `setTime(t)` |
| `makeDriftLeaves(n)` | falling leaves, `update(t)` |
| `makeVeil(color)` | dupatta hood for a face in shadow; add to `parts.skull` |

Modes: `night`, `red`, `room`, `room_red`, `morning`.
