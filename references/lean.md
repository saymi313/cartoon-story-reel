# Lean mode (the default): one reel = one `reel.json`. No new code, no agents, no critique agent.

## Football? Decide this first
If the topic involves a player, club, national team, match, coach or president, it is a football reel:
**read [football.md](football.md) before writing anything**, set `"football": true` in reel.json, and use the real
faces, crests, flags, football sets and `expr` on every shot. The build rejects a football reel that uses the
generic characters or leaves a named player or club off screen. For any other topic set `"football": false`.

## Token budget: keep it small
Do not read engine sources, `style.md` or other references (except `football.md` for football reels). Do not spawn agents. Look at exactly one image per reel (`out/sheet.jpg`).
This file has everything.

## First: one opening question (every time, before writing anything)
Ask with **selectable options**, never a typed question: in Claude Code use the `AskUserQuestion` tool (all four in one call); in Antigravity
or another agent use its choice/question tool. Only if there is no such tool, show a numbered list. Ask once per batch; skip what the user already stated.
1. **Language:** English / Hinglish.
2. **Narrator:** Male 1 / Male 2 / Female 1 / Female 2, then map to the voice:

| | Male 1 | Male 2 | Female 1 | Female 2 |
|---|---|---|---|---|
| English | am_onyx | am_michael | af_heart | af_bella |
| Hinglish | hm_omega | hm_psi | hf_alpha | hf_beta |

3. **Is this a football reel? / Characters:** Football (real player faces, crests and emotions) / Not football: pre-built library / Not football: simple built-in / New ones from my own sheet. Put Football first when the topic is about football. See `references/characters.md`.
   With pre-built, pick the characters that fit the story yourself and say which.
4. **Mode:** Lean (recommended: about 5-6 reels per session) / Full (custom sets and a critique agent; far more tokens).
   Full mode uses characters written for that reel, so if the user picks Full with library or sheet characters, say they need Lean.

## Flow
1. If no topic was given, **suggest 5 topics** (one line each: topic and its hook; mix horror/folk, history/mystery, facts/what-if, motivation) and ask which to build.
2. With the chosen language and voice (set `lang` and `voice`), for each chosen topic: `bash <skill>/lean/new.sh <slug>`, write `<project>/reel.json`, keep sources in `FACTS.md` for factual topics.
3. Write all the reel files first, then render in one go: `bash <skill>/lean/batch.sh <project1> <project2> ...` (run in the background; about 5-6 min per reel; keep the computer awake).
4. Each build prints CHECK PASSED or a short list, and makes `out/sheet.jpg` (one frame per shot). Look once; fix `reel.json` only if something is wrong; re-run `reel.sh`.
5. Hand over `out/<slug>.mp4`.

## Script style (the default for every reel)
**Pace:** 210-225 words for 60 s, about 3.7 words a second. Hinglish at `"speed": 1.3` is about that pace (measured 3.0 words a second at 1.2 and 3.7 at 1.35); start English at 1.3 and check the length.
Keep `gap` at 0.06, and 0.25 only before the big shock. **Sentences:** about 13 words, flowing with "and / so / then / but" (aur, toh, phir, lekin).
Address the viewer as "you" (tum) throughout, about one time every 3 seconds.

| Time (60 s) | Beat | What it does |
|---|---|---|
| 0-4 | Impossible rule + twist | "You can't X", then "but someone found something worse / stranger" |
| 4-15 | Imagine (Socho) | Put the viewer in one scene full of things to draw: a room, a clock, a second person and what they are doing |
| 14-17 | Someone speaks | An absurd instruction or promise, in quotes |
| 17-21 | Your reaction | The viewer thinks it is great |
| 22-32 | Small bad signs | "Then..." and three or four quick details, each worse |
| 33-43 | You give in | A side character makes it look fine, and you relax. That character is the viewer's future |
| 43-49 | Time jump + shock | "Then one Monday...": the side character is gone, shown by three pieces of evidence |
| 49-57 | "You see..." | Only now the real reason. Never explain it earlier |
| 57-60 | Closing line | Turns the opening idea into a punchline |

Every phrase names something visible, so the picture changes with the words (30-38 shots in 60 s: give most lines two or three shots).

- **Hook:** think of 5 openings in the shape above, use the best.
- Put `impact` / `shake` / `silence` / `riser` on reveals. Facts must be true; folk tales are told as tales.

## Every shot needs something to happen (this matters most)
The reference never just shows a character standing. When the line says it, **show it**: the lift opens, the car flies, the box pops, the man sits.
Give most shots a `move` on a prop or actor, or an action in `do`, timed to its word with `"w"`. Name the thing the line names (a lift line needs the lift).
`compile.mjs` warns when more than a quarter of the shots are still.

```json
"props": [ { "p": "car", "x": 1.2, "move": "fly", "w": "ud" } ],
"actors": [ { "who": "ali", "do": ["sit"], "hold": "phone" }, { "who": "elder", "x": -1, "move": "enter" } ]
```
`move`: fly fall rise left right enter tip spin shake pop vanish grow open (open: lift, door, box lid, button press, bulb off).

## Day or night: decide it yourself from the script, never ask
Follow the story's clock: night for "raat / midnight / andhera", day for "subah / dopahar / dhoop", and keep it until the story moves on
(a time jump like "agli subah" changes it). With no time mentioned: horror and mystery are night, facts, history and motivation are day.
Set `mode` on the shot where the time changes. If you leave it out, the compiler reads the line for the same words.

## Characters in reel.json
`"cast": { "ali": "hero", "elder": "boss" }` draws those roles with library characters (`references/characters.md`).

Football topics: also read [football.md](football.md) (real players, coaches and presidents, stadium set, fact rules).

## reel.json
```json
{ "title": "...", "lang": "hinglish", "voice": "hm_omega", "speed": 1.3,
  "lines": [ { "text": "Roman caption words", "tts": "देवनागरी (Hinglish only)", "gap": 0.06,
    "shots": [ { "set": "city", "mode": "night", "cam": "wide", "mood": "calm", "on": "ali",
                 "actors": [ { "who": "ali", "expr": "happy", "do": ["walk"], "face": "halfright", "x": 0, "z": 0 } ],
                 "props": [ { "p": "sign", "text": "8 MIN", "s": 1, "x": 0, "z": 0 } ], "fx": ["shake"], "sfx": ["riser"], "atmos": "snow", "shaft": true },
               { "w": "word-it-cuts-on", "cam": "close" } ] } ] }
```
The first shot of a line starts with the line; later shots need `w`. `set`, `mode`, `cam`, `mood` carry over from the previous shot; `actors` and `props` do not.
English: `"lang": "en"`, a voice such as `am_onyx`, no `tts`.

| Field | Values |
|---|---|
| set | village, tree (peepal), room (night house), city, street, office, classroom, palace, fort, desert, mountains, sea, space, graveyard, stadium, lockerroom pressroom tunnel boardroom training podium pitch fans (football.md) |
| mode | night, day, red, warm (room) |
| cam | close, medium, wide, low, high, feet, side, orbit, push, over, prop. `on` = the actor or prop it frames |
| who | ali (young man), elder, churail, ammi (mother), villagerA, villagerB |
| expr | neutral happy stern scared terrified grin worried blank sleep smile_evil relieved |
| do | walk run talk point beckon hands_mouth shrug knock react armsUp lookDown lantern turn sit leanin backfeet (use with cam feet/side and face right); `hold`: any small prop |
| face | cam right left away halfright halfleft |
| props | sign (with text) chest coins crown globe book desk phone clock (text "11:45") pillar rock grave crate tree map car house building lift door bed button box bulb sun moon money chair football trophy goal crest flag item (football.md) |
| fx / sfx | impact shake flash redflash / riser silence knock door heartbeat stab |
| mood (music) | calm tension chase sad wonder dread triumph |
| atmos | dust fireflies rain snow embers |

Spacing is automatic: the engine moves actors and props apart so nothing passes through anything. `x` / `z` only say which side you want.
Put at most **3 things** (people and props together) in one shot; more will not fit a vertical frame.
A worked example: `lean/examples/sun.reel.json`.
