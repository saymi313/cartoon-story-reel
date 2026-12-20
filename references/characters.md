# Characters: built-in or the user's own

## The library
The opening question (`references/lean.md`) offers these:
- **Pre-built from the library** (folders in `<skill>/characters/`): astronaut, athlete, boss, bride, businesswoman, child, coworker, detective, doctor, elder, explorer, farmer, fisherman, fortuneteller, ghost, gravedigger, hero, holyman, kid, king, manager, masked, mother, narrator, police, professor, queen, redhead, robot, sailor, scientist, soldier, stranger, villagegirl, watchman, widow, woman.
- **Simple built-in** (drawn by code): ali, elder, ammi, dadi, bhai, villagerA, villagerB as flat cartoon cards (cards.js), churail in 3D.
- **New ones from the user's sheet**: give the prompts below, wait for the images, import them.

## Using a saved character
In `reel.json`, map a built-in role to a folder name, then use the role as usual:
`"cast": { "ali": "hero", "elder": "boss" }`
Works in lean mode only.

## Importing a new one
Save the images as `<skill>/characters/<name>/body.png`, `parts.png`, `faces.png` (`faces.png` may be copied from
`characters/hero/`; the style is the same). Then run, with the same Python that reel.sh uses:
`python <skill>/lean/character.py <skill>/characters/<name>`
Look at the cut parts before rendering. If it reports missing parts, ask for that sheet again.

## Importing several whole characters from one image
If the image shows complete front-view characters in a grid on magenta (no separate parts):
`python <skill>/lean/lineup.py <image> <skill>/characters name1 name2 ...` (names in reading order).
They face the camera only, use `hero`'s faces and hands, and look softer in close-ups because each figure is small.

## Prompts for Gemini (one chat per character, in order)

### 1. Full body (body.png, keep as the reference)
```text
Draw an ORIGINAL cartoon character for 2D cut-out animation. Do not copy any existing character.
STYLE: clean vector cartoon, crisp edges, "stick figure with a solid head and body", not 3D, not anime.
Total height about 3 heads. Very large almost perfect circle head, clearly wider than the torso, warm off-white #F4EFE6,
no nose, no ears, no neck. Hair is one solid cap shape with 3-4 thin lighter streaks, ending above the chin.
Two small solid dark dot eyes set wide apart, short thick eyebrows, small simple mouth.
Torso: short plump rounded capsule in one flat clothing colour. Arms and legs: thin solid dark lines of equal thickness.
Hands: small dark round mitts. Shoes: rounded dark brown ovals.
Outline: very thick even dark plum #1E1320. Shading: one soft cel shadow lower right, one thin highlight upper left.
CHARACTER: <one line from the list below>
OUTPUT: one full body, front view, standing straight, arms slightly away, legs apart, neutral face, centred,
plain solid magenta background #FF00FF, no ground shadow, no text, largest resolution.
```

### 2. Parts (parts.png)
```text
Same character, same style, colours, proportions and line thickness. Separate cut-out parts in rows with wide gaps,
nothing touching, magenta background #FF00FF, no text:
Row 1: four heads with hair and accessories but NO face: front, three-quarter looking right, side looking right, back
Row 2: three torsos: front, three-quarter, side
Row 3: straight upper arms, forearms, thighs, shins as plain lines
Row 4: five hands: relaxed, pointing right, fist, open palm, holding
Row 5: two shoes
```

### 3. Faces (faces.png, optional)
```text
Same style. Only face features (eyebrows, eyes, mouth), no head, in a grid with wide gaps, magenta background #FF00FF, no text.
Row 1: neutral, happy (eyes closed as upward arcs), wide grin with a grid of teeth
Row 2: smug half-closed eyes, shocked (big white eyes, tiny pupils), scared
Row 3: sad, angry, crying
Row 4: five talking mouths: closed, half open, wide open, "O", "E"
```

## CHARACTER lines (change only this line)
- Office worker: chestnut side-parted hair, teal torso with a thin gold trim, relaxed and cheeky.
- Boss: slicked-back silver-grey hair, navy suit torso, white collar, red striped tie, confident.
- Coworker: black hair with a straight fringe, light blue shirt torso, ID card on a lanyard, thin round glasses.
- Village elder: white turban, short white beard, cream kurta torso with a brown waistcoat, kind.
- Young woman: short black bob above the chin, coral kurta torso with a small white dupatta, bright.
- Mother: hair in a low bun under a soft green dupatta, mustard kameez torso, warm and worried.
- Child: messy black hair with one tuft, red t-shirt torso with a yellow stripe, curious.
- Police officer: khaki cap, khaki uniform torso with a black belt and badge, thick moustache.
- Scientist: wild grey hair, round glasses, white lab coat torso, excited.
- Mysterious stranger: black hood, dark charcoal coat torso, half in shadow, calm.
