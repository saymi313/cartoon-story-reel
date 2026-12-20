---
name: cartoon-story-reel
description: >-
  Suggest topics for, or turn any topic into a finished ~1-minute vertical storytelling reel (1080x1920, 30 fps) in a cartoon-3D explainer style, built entirely in three.js code, with a Kokoro voiceover, word-synced 1-2 word captions, synthesised sound design, and a mandatory critique agent that scores the render against the reference. Has a football mode (real player cartoon faces with emotions, club crests, flags, stadium sets): ask whether it is a football reel and read references/football.md. Handles English and Hinglish (Roman captions, Devanagari for the Hindi voice). Use when the user gives a topic, story, fact, folk tale, history or "what if" and wants a reel, short, storytelling video or "video on X", e.g. "make a reel on the Mughal treasure", "1 min story about Bermuda triangle", "Hinglish horror reel on Pichal Peri".
---

# Cartoon story reel

The user gives a topic, and you hand back a finished reel. The user does **not** record a voiceover: you make it with Kokoro.
The look, the script shape and the pacing follow the style studied in `references/style.md`.
The engine was proven on "Ulte Pair" (`examples/ulte-pair/`, see `docs/contact_sheet.jpg`).

Default length is **about 60 s** (the reference is 60.5 s). Use the user's length if they give one.
Videos live in `$REEL_HOME/<slug>/` (default `~/reels`). Python is `$REEL_PY` (default `~/.reel-kit/venv`). Never build them inside a code repository, and never commit or push them.

## Lean mode is the default
**Read only `references/lean.md` and follow it** (one `reel.json` per reel, cheap on tokens). It starts by asking the user to **select the
language and narrator voice**. Everything below is "full mode": use it only when the user asks for custom sets, new characters or the critique agent.
Before writing anything, ask one selectable question set: language, narrator, characters and mode (`references/lean.md`).

Day or night is always decided from the script, never asked (see `references/lean.md`).

## The look: clean 3D, flat cartoon people, 2K
- **Output is 2K vertical: 1440x2560.** `render.mjs video` renders at `SCALE=1.3333` by default (stills stay 1080x1920 for speed;
  `SCALE=1.3333 node render.mjs stills ...` checks 2K). Pages are laid out at 1080x1920, and every pixel-sized post value (ink width,
  blur, bloom reach) is multiplied by the scale, so the look is the same at any size. Captions and the headline are HTML and scale with it.
- **People are flat cartoon cards** (`src/cards.js`, drawn by `src/cardtoon.js`): camera-facing, lit by the scene, standing on a contact
  shadow, with bean heads, plum ink and deadpan faces. `makeChar(kind)` returns a card for people; spirits (churail and custom creatures)
  stay 3D. `globalThis.CARD_STYLE = false` brings back the old 3D sphere heads.
- **Clean picture:** thin near-black world ink (3.6 px at 1080), no paper texture, no film grain, light vignette, bloom only on real
  highlights, no crushed blacks, saturation near natural. Night is a bright, readable blue with warm practical lights: the mood comes
  from colour and light, never from darkness.
- **Captions stay** (the clean-3D style this look comes from has none): one or two words, white Montserrat 900, hard switches on the word.
- `check.py` also fails a reel that is not 1440x2560, and finds black or white frames, frozen holds of 12+ frames and one-frame pops.

## 0. Read first
`references/style.md` (the look), `references/script-formula.md` (the hook and the beats), `references/engine-api.md` (the code),
`references/kokoro.md` (the voice), `references/sound.md` (better effects: use Earshot if it is installed, otherwise the built-in synth; do not install it without asking), `references/critique.md` (the review). Look at the pictures in `docs/` (the target look) with your own eyes before designing anything.

Before running any command below, resolve Python in that shell:
```bash
KIT="${REEL_KIT:-$HOME/.reel-kit}"; REEL_PY="${REEL_PY:-$KIT/venv/bin/python}"; [ -x "$REEL_PY" ] || REEL_PY="$KIT/venv/Scripts/python.exe"
```

## 1. Language and project
- **English** topic or request → an English script, English captions, an English Kokoro voice.
- **Hinglish/Urdu** request (or the user asks for Hinglish) → a Roman Hinglish script and captions, plus a Devanagari copy for Kokoro's Hindi voice.
  If unsure, follow the language the user wrote the topic in.
- Run `bash <skill>/scripts/new_project.sh <slug>`. It copies the engine and node_modules.
- If `${REEL_KIT:-~/.reel-kit}/kokoro/kokoro-v1.0.onnx` is missing and `KOKORO_DIR` is not set, Kokoro is not installed: tell the user it is a one-time download of about 340 MB, then run `bash <skill>/setup.sh`. If it is already there, do not install it again.

## 2. Script (`SCRIPT.md` + `script.json`)
- Follow "Script style" in `references/lean.md` (The Trial, Impossible Fact or the horror shape): 25-35 s, about 3 words a second,
  a headline of 6 words or fewer on frame one, a close-up face on line 1, a picture change every 1.5-2 s. It replaces the older
  60 s formula in `references/script-formula.md`, which is only for a longer reel the user asks for.
- **Hook lab first:** 5 first lines, use the strongest.
- Facts must be true: for real-world topics, search and keep `FACTS.md`. Tell folk tales as tales.
- Write `script.json` for `tts_kokoro.py` (each line's `text`, plus `tts` in Devanagari for Hinglish, a `gap`, the voice and the speed).
- Show the user the script in chat; it is short. Do not wait for approval unless they asked to review it first.

## 3. Voice (Kokoro)
`"$REEL_PY" <skill>/scripts/tts_kokoro.py script.json` writes `audio/vo.wav` and `audio/vo.lines.json`.
Then make word times: `ffmpeg -i audio/vo.wav -ac 1 -ar 16000 -c:a pcm_s16le audio/vo16.wav` and
`"$REEL_PY" words.py audio/vo16.wav audio/vo.words.json`.
Aim for a read about 0.3 s shorter than the reel. Fix the length with `speed`, not by cutting words. If a word sounds wrong, respell or swap it and re-run.
If the user *does* send a voice file, use `scripts/fit_vo.py` instead (see `references/kokoro.md`).

## 4. Shot plan (`SHOTS.md`)
- One connected world. Plan 20–28 shots for 60 s (1.5–3 s each), every shot change on the first word of its phrase (times from `vo.words.json`).
- Mix the reference's shot types:
  - a hero-object close-up opener
  - faces filling the frame (shock: wide eyes, a sweat drop; a grin with a teeth grid)
  - full-body medium shots
  - an over-the-shoulder shot with a blurred foreground
  - a high angle or top-down
  - a lateral track
  - a push through a door or window
  - a mood shot with light shafts
- The last shot frames the same object as the first, so the reel loops.
- Write the shot table with t0/t1, the line, the picture, the mode and the camera move, and the API contract from `references/engine-api.md`.

## 5. Build (split it across agents when the user wants speed)
To save time, With `SHOTS.md` and the contract written, spawn three background agents that touch only their own files:
- **A, sound:** `sfx.py`. Synthesised only: a bed per mode, whooshes on shot changes, hits on twists, a sting, ambience. Ducked to sit under the voice.
- **B, characters and props:** `src/toon.js`. Add the new kinds, expressions and props, keeping the API and the house proportions.
- **C, set and camera:** `src/world.js` and `src/shots.js`.

The lead (you) writes `src/timing.js`, the caption chunks from the script (1–2 words, punctuation kept), and owns `main.js`, integration and the critique.
Each agent tests with its own `test-*.html` and `PAGE=test-x.html node render.mjs stills ...`.
If an agent stops early (for example on a usage limit), its files are saved: check them and finish integrating yourself rather than starting over.
Start from `examples/ulte-pair/src/*` as the worked pattern.

## 6. Check, render, critique, fix
1. Stills of every shot: `node render.mjs stills <one t per shot> stills/lead`, tiled into a contact sheet with ffmpeg. Look at it and fix the obvious things first:
   - faces visible
   - nothing crossing the lens
   - nothing blown out
   - captions readable
2. `bash build.sh draft` → `out/<slug>-DRAFT.mp4` (about 0.15–0.2 s per frame, so 60 s takes about 5 min; run it in the background).
3. **Critique agent, always:** spawn it with the prompt in `references/critique.md`. It scores the style match out of 10 and lists ranked fixes.
   Verify its key claims yourself (for example its outline zoom), apply the fixes, re-render, and critique again until the score is at least 8/10 (two rounds unless asked).
   Report each round's score to the user.
4. Check the sync on frames from the final file at 4–6 key words: each caption on its word, each shot change on its phrase.
5. `bash build.sh` → `out/<slug>.mp4`. Check its duration, and loudness about -14 LUFS (`ffmpeg -af ebur128`).

## 7. Hand over
Send the video with SendUserFile (display render). In a few lines:
- what the story is
- the voice used
- the critique scores
- anything approximate

Write `NOTES.md` in the project folder: what was built, the voice and speed, the critique rounds and scores, and how to rebuild.

## Football sub-skill

For football topics (players, matches, transfers, coaches, presidents) also follow `references/football.md`.
