# Lean mode (the default): one reel = one `reel.json`. No new code, no agents, no critique agent.

## Token budget: keep it small
Do not read engine sources, `style.md` or other references. Do not spawn agents. Look at exactly one image per reel (`out/sheet.jpg`).
This file has everything.

## First: ask language and narrator (every time, before writing anything)
Ask with **selectable options**, never a typed question: in Claude Code use the `AskUserQuestion` tool; in Antigravity or another agent use its
choice/question tool. Only if there is no such tool, show a numbered list. Ask both together, once per batch; skip one the user already stated.
1. **Language:** English / Hinglish.
2. **Narrator:** Male 1 / Male 2 / Female 1 / Female 2, then map to the voice:

| | Male 1 | Male 2 | Female 1 | Female 2 |
|---|---|---|---|---|
| English | am_onyx | am_michael | af_heart | af_bella |
| Hinglish | hm_omega | hm_psi | hf_alpha | hf_beta |

## Flow
1. If no topic was given, **suggest 5 topics** (one line each: topic and its hook; mix horror/folk, history/mystery, facts/what-if, motivation) and ask which to build.
2. With the chosen language and voice (set `lang` and `voice`), for each chosen topic: `bash <skill>/lean/new.sh <slug>`, write `<project>/reel.json`, keep sources in `FACTS.md` for factual topics.
3. Write all the reel files first, then render in one go: `bash <skill>/lean/batch.sh <project1> <project2> ...` (run in the background; about 5-6 min per reel; keep the computer awake).
4. Each build prints CHECK PASSED or a short list, and makes `out/sheet.jpg` (one frame per shot). Look once; fix `reel.json` only if something is wrong; re-run `reel.sh`.
5. Hand over `out/<slug>.mp4`.

## Script rules
- **Hook:** think of 5, use the best (curiosity, clear in 2 s, pictureable, payoff). The last line lands on the same picture as the first, so it loops.
- About 140-160 words for 60 s. Short sentences. A **second hook near 25 s** ("but that is not the problem"), with `redflash` or `impact`.
- Something changes every 1-1.5 s: 24-30 shots, so most lines have two. Put `impact`/`shake`/`silence`/`riser` on reveals.
- Facts must be true; folk tales are told as tales.

## reel.json
```json
{ "title": "...", "lang": "hinglish", "voice": "hm_omega", "speed": 1.05,
  "lines": [ { "text": "Roman caption words", "tts": "देवनागरी (Hinglish only)", "gap": 0.2,
    "shots": [ { "set": "city", "mode": "night", "cam": "wide", "mood": "calm", "on": "ali",
                 "actors": [ { "who": "ali", "expr": "happy", "do": ["walk"], "face": "halfright", "x": 0, "z": 0 } ],
                 "props": [ { "p": "sign", "text": "8 MIN", "s": 1, "x": 0, "z": 0 } ], "fx": ["shake"], "sfx": ["riser"], "atmos": "snow", "shaft": true },
               { "w": "word-it-cuts-on", "cam": "close" } ] } ] }
```
The first shot of a line starts with the line; later shots need `w`. `set`, `mode`, `cam`, `mood` carry over from the previous shot; `actors` and `props` do not.
English: `"lang": "en"`, a voice such as `am_onyx`, no `tts`.

| Field | Values |
|---|---|
| set | village, tree (peepal), room (night house), city, street, office, classroom, palace, fort, desert, mountains, sea, space, graveyard |
| mode | night, day, red, warm (room) |
| cam | close, medium, wide, low, high, feet, side, orbit, push, over, prop. `on` = the actor or prop it frames |
| who | ali (young man), elder, churail, ammi (mother), villagerA, villagerB |
| expr | neutral happy stern scared terrified grin worried blank sleep smile_evil relieved |
| do | walk run talk point beckon hands_mouth shrug knock react armsUp lookDown lantern turn backfeet (use with cam feet/side and face right) |
| face | cam right left away halfright halfleft |
| props | sign (with text) chest coins crown globe book desk phone clock pillar rock grave crate tree map |
| fx / sfx | impact shake flash redflash / riser silence knock door heartbeat stab |
| mood (music) | calm tension chase sad wonder dread triumph |
| atmos | dust fireflies rain snow embers |

Two actors: give them `x` -0.7 and 0.7. A prop and an actor together: separate them in `x`.
A worked example: `lean/examples/sun.reel.json`.
