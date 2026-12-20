"""Voiceover with Kokoro (kokoro-onnx), one line at a time, so every line's start and end time is known exactly.

Usage (from the project folder):
  "$REEL_PY" <skill>/scripts/tts_kokoro.py script.json
script.json:
  { "lang": "en" | "hinglish",
    "voice": "am_onyx",            # see references/kokoro.md; Hinglish uses a Hindi voice (hm_omega / hm_psi / hf_alpha / hf_beta)
    "speed": 1.05,
    "lines": [ { "text": "Roman caption text", "tts": "text the model reads (Devanagari for Hinglish)", "gap": 0.12 }, ... ] }
  - "tts" defaults to "text". For Hinglish, "tts" MUST be the same words in Devanagari (Kokoro's Hindi voices read Devanagari;
    Roman Hinglish gets read with English phonemes). English words inside a Hinglish line stay in Latin letters.
  - "gap" is the silence after that line (default 0.10 s). Use 0.25 to 0.4 before a twist line.
Writes audio/vo.wav (48 kHz mono) and audio/vo.lines.json [{i, text, t0, t1}] with the real start and end of each line.
"""
import json, os, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

# model files are downloaded by setup.sh into ~/.reel-kit/kokoro (override with KOKORO_DIR)
MODELS = os.environ.get("KOKORO_DIR") or os.path.join(os.environ.get("REEL_KIT") or os.path.expanduser("~/.reel-kit"), "kokoro")
cfg = json.load(open(sys.argv[1], encoding="utf8"))
lang = {"en": "en-us", "en-gb": "en-gb", "hinglish": "hi", "hi": "hi"}[cfg.get("lang", "en")]
k = Kokoro(f"{MODELS}/kokoro-v1.0.onnx", f"{MODELS}/voices-v1.0.bin")
voice = cfg.get("voice") or ("hm_omega" if lang == "hi" else "am_onyx")
speed = float(cfg.get("speed", 1.0))
SR = 48000

def trim(x, sr, db=-42):
    """Cut leading/trailing silence, keeping 30 ms either side."""
    a = np.abs(x); thr = 10 ** (db / 20) * max(a.max(), 1e-6)
    idx = np.where(a > thr)[0]
    if not len(idx): return x
    pad = int(0.03 * sr)
    return x[max(0, idx[0] - pad): idx[-1] + pad]

def resample(x, sr0, sr1):
    if sr0 == sr1: return x
    n = int(round(len(x) * sr1 / sr0))
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)

out, lines, t = [], [], 0.0
for i, L in enumerate(cfg["lines"]):
    s, sr = k.create(L.get("tts") or L["text"], voice=L.get("voice", voice), speed=float(L.get("speed", speed)), lang=lang)
    s = resample(trim(np.asarray(s, np.float32), sr), sr, SR)
    f = int(0.008 * SR); s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f)
    lines.append({"i": i, "text": L["text"], "t0": round(t, 3), "t1": round(t + len(s) / SR, 3)})
    out.append(s); t += len(s) / SR
    g = float(L.get("gap", 0.10)); out.append(np.zeros(int(g * SR), np.float32)); t += g
y = np.concatenate(out)
y *= 0.89 / max(np.abs(y).max(), 1e-6)
os.makedirs("audio", exist_ok=True)
sf.write("audio/vo.wav", y, SR, subtype="PCM_16")
json.dump(lines, open("audio/vo.lines.json", "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(f"voice {voice} ({lang}), speed {speed}: {len(y) / SR:.2f} s, {len(lines)} lines")
for L in lines: print(f"  {L['t0']:6.2f}-{L['t1']:6.2f}  {L['text']}")
