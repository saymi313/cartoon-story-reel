# Style bible: cartoon-3D explainer short

Studied frame by frame from a 60 s viral explainer short (1080x1920, 30 fps). The pictures in `docs/` show the target look as rebuilt by this engine.

## Script and hook formula

- **Hook (first 3 s):** a short paradox, then a turn that promises something worse.
  For example: a rule about a place that sounds good, then "but" and something far worse.
  Pattern: `[surprising rule about a place]` + `but [something worse]`.
- **Second person, present tense, from line 2:** "Imagine you are walking home..."
  The viewer is the main character, and every line is something "you" see.
- **Concrete objects in short lists:** "no light and no people. Just a ticking clock and an open door".
  Every noun is something the camera can land on.
- **Escalation through small signs:** "At first it seems fine. Then..." Three small wrong details in a row.
- **Twist on a time marker:** "Then one morning, it is gone." Then a list of evidence (a lantern on its side, footprints on the ground).
- **"You see," explanation plus a closing line that ties back to the hook** and lands on the same image as the opening, so the video loops.
- Pace: about 2.7 words per second, with no pauses between lines. Sentences of 3 to 12 words.

## Picture

- **One connected 3D world.** The camera travels through it (down a corridor, through a door, out a window, up a building).
  No hard cuts at all: every shot change is a **6-frame (0.2 s) cross-dissolve**, and both shots keep moving through it.
- **Shots last 1.5 to 3 s.** The camera is *always moving*: slow push-ins, lateral tracks, slight dutch angle (2 to 6 degrees),
  occasional top-down and low angles, close-ups of faces that fill the frame. Wide-ish lens (fov 45 to 60 degrees).
- **Strong depth of field:** foreground props are visibly blurred (a lantern, a shoulder) and the background is soft.
- **Cel/toon 3D:** soft 2 to 4 tone shading with smooth gradients. **Every edge and silhouette has a dark ink outline**
  (deep navy-black `#1a1730`, about 4 to 6 px at 1080 wide), including the inner box edges of desks and walls.
- **Textures:** hand-painted flat colours with fine grain, speckle dust, and drawn ink lines inside the texture
  (brick joints, tile grid, wood grain). Saturated palette: royal blue, mint/green brick, warm orange wood, yellow light.
- **Light:** big soft **volumetric shafts** (yellow sun bars across walls), warm lamp glows with bloom haze,
  cold blue ambient. The grade shifts with the mood: warm and bright for the good part, cold deep blue/indigo
  for the dark ending (the night building has a purple-pink dusk horizon).
- **Characters:** stick-figure cartoon people. A big round head (about 45% of body height), with a flat white or cream face,
  small black dot eyes (or ^ ^ closed happy eyes), and simple line mouths. Grins are rectangles with a teeth grid.
  Shock is shown with wide eyes, raised brows and a sweat drop. Hair is a solid cap with a few drawn strands.
  The body is a rounded bean/capsule in clothing colours, with a tie or ID badge as a detail. Arms and legs are **thin black stick lines**,
  with black ball hands and chunky shoes. They act through head tilts, leans and props.
- **Film texture:** soft vignette, light grain, slight bloom, and a faint paper/scratch overlay.

## Captions

- **One or two words at a time**, white, heavy geometric sans (Montserrat 900 here; the reference looks like Poppins/Montserrat ExtraBold),
  about 66 px at 1080 wide, with a thin dark stroke (about 4 px) and a soft drop shadow.
- Centred horizontally; text centre at **y = 1350 px** (70% down the frame).
- **Hard switch:** no pop, fade or scale. A word stays up until the next one replaces it, so a caption is always on screen.

## Sound

- The voice-over runs the whole way, with a light music bed under it, small sfx on actions (whoosh on moves, clicks), and silence used for the twist.
