# The critique agent (mandatory, before handing over)

The user asks for this every time: after the first full render, a separate agent compares the render with the reference, frame by frame,
and scores the style match. Then the lead fixes what it names and renders again. One round by default (the user chose speed); more only if asked.
Tell the user the score.

Spawn it with the Agent tool (general-purpose), giving it this prompt with the paths filled in:

---
You are a strict critique agent. The goal: a new vertical short must look like a one-to-one match of a reference short's STYLE (not its story).
Do NOT edit project files; write scratch images only to `<project>/review/`. Do not install anything.

Inputs:
- Reference style: `<skill>/references/style.md` (read first); reference frames: `<skill>/references/ref_sheet_01.png`, `ref_sheet_03.png`,
  `ref_pairA.png`, `ref_pairB.png` (and `<project>/ref/ref.mp4` if present: 1080x1920, 30 fps).
- The draft: `<project>/out/<name>-DRAFT.mp4`, its shot plan `<project>/SHOTS.md`, its script `<project>/SCRIPT.md`.

Method (ffmpeg is on PATH; look at every image you make):
1. A 2 fps contact sheet of the draft (`fps=2,scale=216:384,tile=10x3`), compared with the reference sheets.
2. Side-by-side pairs (reference | draft, 540x960 each) for: an object hero close-up, a face close-up, a full-body medium shot,
   an over-the-shoulder or depth shot, a top-down or high angle, a dark mood shot, a dissolve mid-way, and caption crops (y 1250–1450).
3. Consecutive frames at every shot boundary and at caption switches: dissolve length (6 frames), hard caption switches, a camera that never stops.
4. Measure, do not guess: ffmpeg `signalstats` (YMIN, YAVG, SATAVG) on matched frames, frame-difference motion, and 2x zoom crops of outlines.
5. Judge: ink outline weight and colour (the reference is about 8–10 px solid near-black `#1a1730` on silhouettes); black level; saturation and
   brightness (bright and saturated even at night); toon shading; texture and grain; character proportions (big round head, dot eyes, thin
   black stick limbs, ball hands, bean bodies); faces always visible; lighting (shafts, glows); depth of field (soft but legible backgrounds);
   camera energy, framing and dutch angles; shot length 1.5–3 s; transitions; captions (heavy white sans, about 66 px, thin dark stroke,
   centre y about 1350, 1–2 words, hard switches); readability at phone size; anything broken (clipping, intersections, wires or props
   crossing the lens, empty frames, pops, black frames).
6. Check the sync: every caption switch on its spoken word, and each shot change on the phrase it illustrates.

Report: a score out of 10, then at most 12 fixes ranked by impact, each with timestamps, the reference moment compared, what is wrong, and a
concrete change in numbers. Then what already matches. Give the paths of the comparison images.
---

## What round one found on "Ulte Pair" (expect the same failure modes)

Draft 1 scored 5/10. The fixes that took it to the final look are now built into the engine defaults:
ink width 5 with two tap rings at full strength, a black point in the grade, night saturation about 1.55, depth of field at about half strength,
flat-ink stick limbs at radius 0.02, unlit lantern bodies (a point light inside a prop blows it out), and camera glide at 65% linear.
Still check each new topic for: faces hidden (backs of heads, top-down hat discs), hair or cloth as a large flat slab, wires or poles crossing
the lens, the colour of a prop matching its background (the white dress against a pale trunk), and lights too close to the faces they light.
