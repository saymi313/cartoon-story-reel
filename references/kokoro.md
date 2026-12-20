# Voiceover with Kokoro

The user does not supply a voiceover: make it with Kokoro (82M, open weights, CPU), via `kokoro-onnx`.
Install it once with `bash <skill>/setup.sh` (about 340 MB of model files into `~/.reel-kit/kokoro/`).
Python is `$REEL_PY` (default `~/.reel-kit/venv`). If you already have the model elsewhere, set `KOKORO_DIR` instead of downloading again.

## Voices (narrator picks)

| Language | Voice | Character |
|---|---|---|
| English | `am_onyx` | deep, calm US male, a good default for documentary and horror |
| English | `am_michael` | warm US male, explainer energy (closest to the reference's narrator) |
| English | `bm_george` / `bm_fable` | British male storyteller |
| English | `af_heart` / `af_bella` | US female, warm |
| Hinglish | `hm_omega` | Hindi male, a good default |
| Hinglish | `hm_psi` | Hindi male, lighter |
| Hinglish | `hf_alpha` / `hf_beta` | Hindi female |

The reference narrator is a quick, dry, conversational male: use `am_michael` at speed 1.05–1.1 for English explainers, `am_onyx` at 0.95–1.0 for
horror, and `hm_omega` at 1.0–1.05 for Hinglish. Render one test line in two voices and listen before the full read, if the user is around.

## Hinglish

`lang: "hinglish"` uses espeak's Hindi phonemes, which read **Devanagari**. For every line, write `text` (Roman, for the captions) and `tts`
(the same words in Devanagari; English loanwords may stay in Latin letters). Example:
`{ "text": "Socho, tum aag liye ghar ja rahe ho.", "tts": "सोचो, तुम आग लिए घर जा रहे हो।", "gap": 0.1 }`.
Spell for the ear: छोटे vowels and matras as spoken in Pakistani/Indian speech; use ।, commas and "..." to shape pauses.

## Pacing

- `gap` after each line: 0.08–0.12 s normally, 0.25–0.4 s before a twist or the final punchline.
- The total read should come out about 0.3 s shorter than the reel (60 s reel: aim for 58.5–59.7 s). Adjust `speed` (0.9–1.15) and re-run;
  do not cut words to fit.
- Then the picture is planned around `audio/vo.lines.json` (the real time of every line) and `audio/vo.words.json` (every word).

## If the user does supply a voice

Use it instead: `"$REEL_PY" <skill>/scripts/fit_vo.py <file> <target seconds> --beat <pause numbers>` shortens pauses and speeds up only if needed
(a 20 s read fitted into 15 s needed only 3%). Captions follow its words through `retime()`.
