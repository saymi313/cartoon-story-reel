# cartoon-story-reel: AI storytelling reel generator for Claude Code and Google Antigravity

**Turn any topic into an animated vertical video for YouTube Shorts, Instagram Reels or TikTok.** A free, open-source agent
skill for [Claude Code](https://claude.com/claude-code) and [Google Antigravity](https://antigravity.google) that writes the script,
makes the voiceover with Kokoro text-to-speech, animates cartoon scenes in three.js, adds word-synced captions and exports a
1080x1920 MP4. English and Hinglish, with a dedicated **football** mode.

Made for faceless channels: horror stories, folk tales, history, facts, "what if" explainers and football stories.
No video-generation model, no stock footage and no paid API for the video or voice.

<p align="center"><img src="docs/demo.gif" width="270" alt="15-second demo reel"></p>

**Contents:** [What is in the skill](#what-is-in-the-skill) · [Install](#install) · [Prompts](#prompts-to-copy) ·
[How a reel is made](#how-a-reel-is-made) · [Football](#football-mode) · [Your own art](#your-own-characters-and-art) · [FAQ](#faq)

## Built to keep people watching

Reels default to 25-35 seconds with a headline on the first frame, a close-up face to open on and a picture change every 1.5-2 seconds. Scripts follow **The Trial** (accusation, evidence, facts, your verdict), **Impossible Fact**, or a horror shape that loops. See [references/lean.md](references/lean.md).

## What is in the skill

One skill, three ways of working:

| | When | What you get |
|---|---|---|
| **Lean mode** (default) | Most reels | One small `reel.json` per reel, ready-made sets and characters, automatic checks, one contact sheet. Uses the fewest tokens. |
| **Football mode** | Players, clubs, matches, transfers, coaches | Lean mode plus real player cartoons with emotions, crests, flags, painted football sets and fact rules |
| **Full mode** | Only if you ask | New sets and characters written for the topic, plus a critique agent that scores the render. Far more tokens. |

| Library | Contents |
|---|---|
| Sets | village, peepal tree, night house, city, street, office, classroom, palace, fort, desert, mountains, sea, space, graveyard, stadium |
| Painted football sets | lockerroom, pressroom, tunnel, boardroom, training, podium, pitch, fans |
| Story characters | 6 built-in (young man, elder, churail, mother, two villagers) and 37 cut-out characters (king, queen, detective, scientist, astronaut, ghost, soldier, robot and more) |
| Football characters | 47 players, coaches and presidents; 20 of them with five expressions |
| Football art | 36 club and national crests, 18 flags, 9 objects (boot, gloves, cards, contract, money bag, golden ball, two trophies, mic) |
| Props | sign, chest, coins, crown, globe, book, desk, phone, clock, car, house, building, lift, door, bed, button, box, bulb, money, ball, goal and more |
| Camera and effects | close, medium, wide, low, high, feet, side, orbit, push-in; impact, flash, shake; rain, snow, dust, embers, fireflies |
| Sound | Kokoro voice, mood music (calm, tension, chase, sad, wonder, dread, triumph) and synthesised effects |

![lean mode contact sheet](docs/lean_sheet.jpg)

## Install

### Requirements

| Tool | Windows | macOS |
|---|---|---|
| Python 3.10 to 3.13 | `winget install Python.Python.3.13` | `brew install python@3.13` |
| Node 20+ | `winget install OpenJS.NodeJS.LTS` | `brew install node` |
| ffmpeg | `winget install Gyan.FFmpeg` | `brew install ffmpeg` |
| Google Chrome | installed normally | installed normally |

On Windows, run the commands below in **Git Bash**. Without Chrome, run `npx playwright install chromium`.

### 1. Add the skill

**With npx** (Node 22.20 or newer; also how the skill is listed on [skills.sh](https://skills.sh)):

```bash
npx skills add saymi313/cartoon-story-reel -g -a claude-code    # Claude Code
npx skills add saymi313/cartoon-story-reel -g -a antigravity    # Google Antigravity
```

Then run `setup.sh` from the installed folder (the paths are shown below). To update: `npx skills update`.

**Or with git:**

**Claude Code**
```bash
git clone https://github.com/saymi313/cartoon-story-reel ~/.claude/skills/cartoon-story-reel
bash ~/.claude/skills/cartoon-story-reel/setup.sh
```

**Google Antigravity**
```bash
git clone https://github.com/saymi313/cartoon-story-reel ~/.gemini/config/skills/cartoon-story-reel
bash ~/.gemini/config/skills/cartoon-story-reel/setup.sh
```

Using both? Clone into each folder and run `setup.sh` once; the Python environment in `~/.reel-kit` is shared.

`setup.sh` installs `kokoro-onnx`, `faster-whisper`, `numpy`, `scipy`, `pillow` and `soundfile` into `~/.reel-kit` and downloads the
Kokoro model and voices (about 340 MB). The first caption run also downloads a Whisper model (about 500 MB).

### 2. Set the Python path

Add the line `setup.sh` prints at the end to `~/.bashrc` or `~/.zshrc`:

```bash
export REEL_PY="$HOME/.reel-kit/venv/bin/python"          # macOS, Linux
export REEL_PY="$HOME/.reel-kit/venv/Scripts/python.exe"  # Windows (Git Bash)
```

Already have Kokoro? Set `KOKORO_DIR` to the folder holding `kokoro-v1.0.onnx` and `voices-v1.0.bin`.

### 3. Start a new chat

Restart or open a new chat so the tool picks up the skill. **To update later:** `git pull` inside the skill folder, then start a new chat.

## Prompts to copy

In either tool start with `Use the cartoon-story-reel skill:`. In Claude Code you can also type `/cartoon-story-reel <topic>`.

**Get ideas**
```text
Use the cartoon-story-reel skill: suggest 5 topics, then make the ones I pick.
```

**Horror and folk tales**
```text
Use the cartoon-story-reel skill: make a 1 minute Hinglish horror reel on Pichal Peri.
```
```text
Use the cartoon-story-reel skill: make a Hinglish reel on a haunted lift in a Karachi office, scary ending.
```

**History and mystery**
```text
Use the cartoon-story-reel skill: make a reel on the lost city of Mohenjo-daro.
```
```text
Use the cartoon-story-reel skill: make a reel on what really happened in the Bermuda Triangle.
```

**Facts and "what if"**
```text
Use the cartoon-story-reel skill: make a reel on what happens if the Sun disappears.
```
```text
Use the cartoon-story-reel skill: make a reel on why you forget your dreams.
```

**Football**
```text
Use the cartoon-story-reel skill: this is a football reel. Why did Messi leave Barcelona for PSG?
```
```text
Use the cartoon-story-reel skill: football reel on how Maradona beat England in 1986.
```
```text
Use the cartoon-story-reel skill: football reel on Guardiola vs Mourinho, the rivalry that changed Spain.
```

**Several at once**
```text
Use the cartoon-story-reel skill: make reels on the Titanic, black holes and the Kohinoor diamond, one after another.
```

**Your own characters**
```text
Use the cartoon-story-reel skill: here is my character sheet, add it as "chacha" and use it in a reel about a greedy shopkeeper.
```

**Fix a finished reel**
```text
Look at out/sheet.jpg of my last reel. Fix any shot where a face, crest or prop is cut off, and change the shot every 2 seconds.
```

**Full mode**
```text
Use the cartoon-story-reel skill in full mode: custom sets and the critique agent, topic: the curse of Tutankhamun.
```

## How a reel is made

1. **You pick, by selecting:** language (English or Hinglish), narrator (Male 1, Male 2, Female 1, Female 2), football or not
   and which characters, lean or full mode.
2. The agent writes `reel.json`. For factual topics it checks the facts and keeps the sources in `FACTS.md`.
3. Kokoro speaks the lines, captions are timed to the words, three.js draws every frame, and ffmpeg joins it all.
4. The build runs its checks and makes a contact sheet, `out/sheet.jpg`. Your video is `~/reels/<name>/out/<name>.mp4`
   (change the folder with `REEL_HOME`). Nothing is uploaded or published.

### Rules the skill follows

**Script**
- 210-225 words for 60 seconds, sentences of about 13 words joined with "and, so, then, but", speaking to "you".
- An impossible rule with a twist, "imagine...", someone speaks, your reaction, small bad signs, you give in, a time jump and shock,
  then "you see..." with the real reason, and a closing line that turns the opening around.
- 5 hooks are considered and the best one is used. The real reason is held back until about second 50.
- Facts must be true; folk tales are told as tales.

**Picture and sound**
- Something happens in every sentence: a lift opens, a car flies, a man sits down. Still shots are flagged.
- 30-38 shots a minute, 1-2 word captions, music that follows the mood, effects on reveals.
- Day or night is decided from the script. Characters and objects are spaced so they do not pass through each other,
  and heads, crests and flags stay inside the portrait frame.

## Football mode

![football faces and sets](docs/football_sheet.jpg)

The agent asks whether it is a football reel, then follows [`references/football.md`](references/football.md). The build **rejects** a football reel that:

- uses the generic story characters instead of the real people,
- names a player, club or country and never shows the player, crest or flag,
- uses a non-football set, or leaves out the expression on a face that has them.

**Expressions** (`neutral`, `happy`, `angry`, `shocked`, `crying`): Messi, Ronaldo, Mbappé, Neymar, Haaland, Yamal, Maradona,
Zidane, Ronaldinho, Salah, Bellingham, Vinícius, Guardiola, Mourinho, Klopp, Flick, Raphinha, Pedri, Olise, Kane.
Other players talk, move and gesture with one face. Kits are the ones drawn, mostly national team shirts.

Scores, fees, dates and quotes are checked before they go into the script; rumours are called rumours.

## Your own characters and art

Make sheets with an image model such as Gemini (prompts in [`references/characters.md`](references/characters.md)), then ask the
agent to add them, or run these from the skill folder:

| Sheet | Command |
|---|---|
| Parts and faces of one character (saved as `parts.png` and `faces.png` in `characters/<name>/`) | `"$REEL_PY" lean/character.py characters/<name>` |
| Several front-view characters in a grid | `"$REEL_PY" lean/lineup.py <sheet> characters name1 name2 ...` (add `--keepface 148` to keep drawn faces) |
| Expression heads, one person per row | `"$REEL_PY" lean/faces.py <sheet> characters name1 name2 ...` |
| Crests, flags or objects, 3 x 3 | `"$REEL_PY" lean/logos.py <sheet> logos [--flags or --items] name1 ... name9` |

All sheets use a plain magenta background. Movement is simple, and a character only turns to the views drawn on its sheet.

## Sample frames

| Opener | Medium shot | Close-up |
|---|---|---|
| ![](docs/frame_1.jpg) | ![](docs/frame_2.jpg) | ![](docs/frame_3.jpg) |

| Reveal | High angle |
|---|---|
| <img src="docs/frame_4.jpg" width="300"> | <img src="docs/frame_5.jpg" width="300"> |

The whole 15 s demo, two frames a second:

![contact sheet](docs/contact_sheet.jpg)

## Better sound effects (optional)

The skill synthesises its own sound. For smoother, more natural effects, add these before making a reel:

**Earshot** ([repo](https://github.com/Leonxlnx/earshot), MIT): generates sound effects on your machine, no API key.

```bash
"$REEL_PY" -m pip install "earshot @ git+https://github.com/Leonxlnx/earshot@613c86743cc912c1dbbbf7a8c54ac472184b5b05"
npx skills add Leonxlnx/earshot   # optional: its own agent skill
```

**Openverse** ([repo](https://github.com/wordpress/openverse)): nothing to install. The skill can search its public API for CC0 recordings.

Details and licences: [references/sound.md](references/sound.md).

## Voices

| Language | Male 1 | Male 2 | Female 1 | Female 2 |
|---|---|---|---|---|
| English | `am_onyx` | `am_michael` | `af_heart` | `af_bella` |
| Hinglish | `hm_omega` | `hm_psi` | `hf_alpha` | `hf_beta` |

Hinglish captions are in Roman letters; the voice reads a Devanagari copy so words are pronounced properly.
To use your own recording instead (full mode), the skill fits it to length with `scripts/fit_vo.py`.

## Layout

```
SKILL.md          the workflow the agent follows
setup.sh          Kokoro and Python packages
lean/             one-file reels: compiler, football checks, sets, sound, sheet importers
characters/       cut-out characters      logos/   crests, flags, objects      backdrops/  painted sets
engine/           renderer, ink and depth-of-field pass, captions, character kit
scripts/          new project, voice generation, voice fitting
references/       lean and football rules, style, script formula, engine API, voices, critique prompt
examples/         "Ulte Pair", the 15 s Hinglish demo above
```

## Troubleshooting

| Problem | Fix |
|---|---|
| The agent ignores the skill or an update | `git pull` in the skill folder, then start a new chat |
| A football reel has generic faces | Say it is a football reel; make a **new** project so it gets the current engine |
| "no character" or "no logos/..." error | The name is not in the library; pick one that is, or add a sheet |
| Voice step fails | Check `REEL_PY` points to the Python that `setup.sh` printed |

## Status

Reels have been rendered on Windows from Claude Code and from Antigravity. macOS and Linux are untested.

Built on [three.js](https://threejs.org), [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx),
[faster-whisper](https://github.com/SYSTRAN/faster-whisper), [Playwright](https://playwright.dev) and ffmpeg.

## FAQ

**How do I make a faceless Shorts or Reels video with Claude Code or Antigravity?** Install the skill, then ask for a reel on your topic.

**Do I need to record a voiceover?** No. Kokoro text-to-speech runs on your computer.

**Do I need a video AI or a GPU?** No video model is used. Every frame is drawn with three.js code, and Kokoro runs on the CPU. A GPU makes rendering faster.

**Is it free?** The skill's code is MIT licensed. Claude Code and Antigravity have their own plans and limits.

**Which languages does it support?** English and Hinglish (Hindi/Urdu written in Roman letters).

## License

[MIT](LICENSE) for the code.

Club and federation crests in `logos/` are trademarks of their owners, and the `characters/fb-*` drawings depict real people.
The MIT licence grants no rights to those marks or likenesses. This project is not affiliated with or endorsed by any of them.
