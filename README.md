# cartoon-story-reel: AI storytelling reel generator for Claude Code

**Turn any topic into an animated vertical video for YouTube Shorts, Instagram Reels or TikTok.** A free, open-source
[Claude Code](https://claude.com/claude-code) skill that writes the script, makes the voiceover with Kokoro text-to-speech,
animates cartoon-3D scenes in three.js, adds word-synced captions and exports a 1080x1920 MP4. English and Hinglish.

Made for faceless channels and storytelling content: horror stories, folk tales, history, facts and "what if" explainers.
No video-generation model, no stock footage and no paid API for the video or voice.

<p align="center"><img src="docs/demo.gif" width="270" alt="15-second demo reel"></p>

## New: lean mode, several reels per session

The default now. One reel is one small `reel.json` file that picks from 14 ready-made sets, 6 characters, camera moves and music moods,
so no new code is written per topic and far fewer tokens are used. Before it starts, you **select the language and narrator voice** from a list.

- Claude can suggest 5 topics, then render the ones you pick one after another
- Punch-in cuts, impact hits, flashes, weather effects and a mood-based music bed
- Automatic checks and one contact sheet per reel
- Works as a skill in Claude Code, and installs into Antigravity

![lean mode contact sheet](docs/lean_sheet.jpg)

## What to type

Start a new chat in Claude Code or Antigravity, then use any of these:

```text
Use the cartoon-story-reel skill: suggest 5 topics, then make the ones I pick.
```
```text
Use the cartoon-story-reel skill: make a 1 minute horror reel on Pichal Peri.
```
```text
Use the cartoon-story-reel skill: make reels on the Bermuda Triangle, the Titanic and black holes, one after another.
```
```text
Use the cartoon-story-reel skill in full mode: custom sets and the critique agent, topic: the lost city of Mohenjo-daro.
```

## Rules the skill follows

You don't have to type these. They are built in.

**Before it starts**
- With no topic, it suggests 5 (horror and folk, history and mystery, facts and what-ifs, motivation) and you pick.
- One question, answered by selecting, once per batch: **language** (English or Hinglish), **narrator** (Male 1, Male 2, Female 1, Female 2),
  **characters** (pre-built library, simple built-in, or your own sheet) and **mode** (lean or full).
- **Day or night** is decided from the script, never asked.

**Script**
- 210-225 words for 60 seconds, sentences of about 13 words joined with "and, so, then, but", speaking to "you".
- Order: an impossible rule with a twist, "imagine...", someone speaks, your reaction, small bad signs, you give in, a time jump and shock,
  then "you see..." with the real reason, and a closing line that turns the opening around.
- 5 hooks are considered and the best one is used. The real reason is held back until about second 50.
- Facts must be true; folk tales are told as tales.

**Picture and sound**
- Something happens in every sentence: a lift opens, a car flies, a man sits down. Shots that stay still are flagged.
- 30-38 shots a minute, 1-2 word captions on the spoken words, music that follows the mood, effects on reveals.

**Modes**
- **Lean (default):** one `reel.json` per reel, ready-made sets and characters, automatic checks and one contact sheet. Uses the fewest tokens.
- **Full (only if you ask):** new sets and characters for the topic plus a critique agent. Better looking, far more tokens.

**Output**
- Each reel is saved in `~/reels/<name>/out/`. The skill does not upload or publish your videos.

## Football reels

A football sub-skill ([references/football.md](references/football.md)) with 45 player, coach and president caricatures,
36 club and national crests, 18 flags, 8 painted sets, 9 football props, 20 faces with five emotions, and
fact-checking rules. The agent asks whether it is a football reel, and the build rejects one that leaves the named
players or clubs off screen. Try:

> Use the cartoon-story-reel skill: make a reel on why Messi left Barcelona for PSG.

## Your own characters

Before each reel the skill asks you to pick **built-in characters**, a **saved character**, or a **new one**.

A new character comes from a sheet you make with an image model such as Gemini: the prompts are in
[`references/characters.md`](references/characters.md). The skill cuts the sheet into parts and animates it as a 2D puppet
(walk, point, sit, talk, expressions). 37 are included (`hero` plus 36 front-view ones): `astronaut`, `athlete`, `boss`, `bride`, `businesswoman`, `child`, `coworker`, `detective`, `doctor`, `elder`, `explorer`, `farmer`, `fisherman`, `fortuneteller`, `ghost`, `gravedigger`, `hero`, `holyman`, `kid`, `king`, `manager`, `masked`, `mother`, `narrator`, `police`, `professor`, `queen`, `redhead`, `robot`, `sailor`, `scientist`, `soldier`, `stranger`, `villagegirl`, `watchman`, `widow`, `woman`.
Here is `hero`:

<img src="characters/hero/body.png" alt="The included character, hero" width="240">

Custom characters work in lean mode. Movement is simple, and each character only turns to the views drawn on its sheet.


- Writes the script with a hook, escalation, twist and looping ending, in **English or Hinglish**
- Speaks it with the **Kokoro** voice model, on your own machine
- Builds cartoon-3D characters and sets, with ink outlines, depth of field and 6-frame dissolves
- Puts 1–2 word captions on the spoken words
- Synthesises the sound design from scratch
- Runs a **critique agent** that scores the render and lists fixes before you get it

## Frames

| Opener | Medium shot | Close-up |
|---|---|---|
| ![](docs/frame_1.jpg) | ![](docs/frame_2.jpg) | ![](docs/frame_3.jpg) |

| Reveal | High angle |
|---|---|
| <img src="docs/frame_4.jpg" width="300"> | <img src="docs/frame_5.jpg" width="300"> |

The whole 15 s demo, two frames a second:

![contact sheet](docs/contact_sheet.jpg)

## Requirements

| Tool | Windows | macOS |
|---|---|---|
| Python 3.10 to 3.13 | `winget install Python.Python.3.13` | `brew install python@3.13` |
| Node 20+ | `winget install OpenJS.NodeJS.LTS` | `brew install node` |
| ffmpeg | `winget install Gyan.FFmpeg` | `brew install ffmpeg` |
| Google Chrome | installed normally | installed normally |

On Windows, run the commands below in Git Bash. Without Chrome, run `npx playwright install chromium`.

## Install

**1. Add the skill**

```bash
git clone https://github.com/saymi313/cartoon-story-reel ~/.claude/skills/cartoon-story-reel
```

**Using Google Antigravity instead?** Clone into its skills folder, then run `setup.sh` from there:

```bash
git clone https://github.com/saymi313/cartoon-story-reel ~/.gemini/config/skills/cartoon-story-reel
bash ~/.gemini/config/skills/cartoon-story-reel/setup.sh
```

Then ask it to "make a reel about ...". The path comes from Antigravity's docs; this skill has not yet been tried inside Antigravity.

**2. Install Kokoro and the Python packages** (one time)

```bash
bash ~/.claude/skills/cartoon-story-reel/setup.sh
```

This creates `~/.reel-kit`, installs `kokoro-onnx`, `faster-whisper`, `numpy`, `scipy` and `soundfile` there, and downloads the
Kokoro model and voices (about 340 MB) from the [kokoro-onnx releases](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0).
The first caption timing run also downloads a Whisper model (about 500 MB). Each new reel runs `npm i` for `three`, `playwright` and a font.

**3. Set the Python path**: add the line `setup.sh` prints at the end to `~/.bashrc` or `~/.zshrc`:

```bash
export REEL_PY="$HOME/.reel-kit/venv/bin/python"          # macOS, Linux
export REEL_PY="$HOME/.reel-kit/venv/Scripts/python.exe"  # Windows (Git Bash)
```

Already have Kokoro? Set `KOKORO_DIR` to the folder holding `kokoro-v1.0.onnx` and `voices-v1.0.bin`.

## Better sound effects (optional)

The skill synthesises its own sound. For smoother, more natural effects, add these before making a reel:

**Earshot** ([repo](https://github.com/Leonxlnx/earshot), MIT): generates sound effects on your machine, no API key.

```bash
"$REEL_PY" -m pip install "earshot @ git+https://github.com/Leonxlnx/earshot@613c86743cc912c1dbbbf7a8c54ac472184b5b05"
npx skills add Leonxlnx/earshot   # optional: its own agent skill
```

**Openverse** ([repo](https://github.com/wordpress/openverse)): nothing to install. The skill can search its public API for CC0 recordings.

Details and licences: [references/sound.md](references/sound.md).

## Use

In Claude Code:

```
/cartoon-story-reel a 1 minute reel about the Bermuda Triangle
/cartoon-story-reel Hinglish horror reel on Pichal Peri
```

Reels are built in `~/reels/<name>` (change with `REEL_HOME`). The default length is about 60 s.

## Voices

| Language | Voices |
|---|---|
| English | `am_michael`, `am_onyx`, `bm_george`, `af_heart` |
| Hinglish | `hm_omega`, `hm_psi`, `hf_alpha`, `hf_beta` |

Hinglish captions are in Roman letters; the voice reads a Devanagari copy so words are pronounced properly.
To use your own recording instead, the skill fits it to length with `scripts/fit_vo.py`.

## Layout

```
SKILL.md          the workflow Claude follows
setup.sh          Kokoro and Python packages
lean/             one-file reels: compiler, sets, sound, checks
engine/           renderer, ink and depth-of-field pass, captions, character kit
scripts/          new project, voice generation, voice fitting
references/       style, script formula, engine API, voices, critique prompt
examples/         "Ulte Pair", the 15 s Hinglish demo above
```

## Status

Full 60 s reels have been rendered on Windows in both modes. macOS, Linux and Antigravity are untested.

Built on [three.js](https://threejs.org), [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx),
[faster-whisper](https://github.com/SYSTRAN/faster-whisper), [Playwright](https://playwright.dev) and ffmpeg.

## FAQ

**How do I make a faceless Shorts or Reels video with Claude Code?** Install the skill, then type `/cartoon-story-reel` followed by your topic.

**Do I need to record a voiceover?** No. Kokoro text-to-speech runs on your computer. You can also supply your own recording.

**Do I need a video AI or a GPU?** No video model is used. Every frame is drawn with three.js code, and Kokoro runs on the CPU. A GPU makes rendering faster.

**Is it free?** The skill is MIT licensed. Claude Code itself needs a Claude plan or API access.

**Which languages does it support?** English and Hinglish (Hindi/Urdu written in Roman letters).

## License

[MIT](LICENSE) for the code.

Club and federation crests in `logos/` are trademarks of their owners, and the `characters/fb-*` drawings depict real people.
The MIT licence grants no rights to those marks or likenesses. This project is not affiliated with or endorsed by any of them.
