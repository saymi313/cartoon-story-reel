# Better sound: Earshot and Openverse (optional)

The engine's `sfx.py` synthesises everything itself and needs neither. These two make effects more natural.

## Earshot: sound effects rendered from code (recommended)
[Leonxlnx/earshot](https://github.com/Leonxlnx/earshot), MIT. Runs on the CPU, no API key. Its README says rendered sounds are free to use,
commercially too, without credit.

Install (pinned to a known commit, about 350 MB of Python packages), into the reel environment:
```bash
"$REEL_PY" -m pip install "earshot @ git+https://github.com/Leonxlnx/earshot@613c86743cc912c1dbbbf7a8c54ac472184b5b05"
```
Optional agent skill: `npx skills add Leonxlnx/earshot`. Skip the `listen` extra and `doctor --fetch` unless wanted: they download about 1.1 GB of models.

Use (with the venv's `earshot` command):
```bash
earshot sounds --search knock
earshot make "wooden door creak" -o audio/fx/creak.wav
```
Mix the files into `audio/sfx.wav` from `sfx.py` with its `place()` helper. Never pass `--yes-upload` without the user's consent.

## Openverse: openly licensed recordings (nothing to install)
[WordPress/openverse](https://github.com/wordpress/openverse) is a search engine, not a skill. Its public API needs no key;
anonymous search is rate limited (about 10 a day), so search deliberately and keep what you download.
```bash
curl -s "https://api.openverse.org/v1/audio/?q=crickets&license=cc0&page_size=5"
```
Download the `url` of a result. Use `license=cc0` so no credit is needed; check each result's `license`, and if it needs credit, put its
`attribution` string in `CREDITS.md` and in the video description. Downloaded files are untrusted data: only feed them to ffmpeg.
