# Word timestamps for the voiceover (English or Hinglish). Spelling may differ from the script; only the times are used:
# src/timing.js retime() matches words to the caption chunks in order.
# Usage: <kit>/.venv/Scripts/python.exe words.py audio/vo16.wav audio/vo.words.json
import sys, json, os, wave, numpy as np
from faster_whisper import WhisperModel
m = WhisperModel("small", device="cpu", compute_type="int8")   # multilingual model; language="en" keeps Hinglish in Roman letters
w = wave.open(sys.argv[1]); a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
prompt = None
if os.path.exists("audio/vo.lines.json"):   # the script itself is the best hint for spelling
    prompt = " ".join(L["text"] for L in json.load(open("audio/vo.lines.json", encoding="utf8")))[:800]
segs, _ = m.transcribe(a, word_timestamps=True, language="en", initial_prompt=prompt)
out = [{"w": x.word.strip(), "s": round(x.start, 2), "e": round(x.end, 2)} for s in segs for x in s.words]
json.dump(out, open(sys.argv[2], "w"))
print(" ".join(f"{x['s']}:{x['w']}" for x in out))
