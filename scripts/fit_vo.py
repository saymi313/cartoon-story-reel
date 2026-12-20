"""Fit a supplied voiceover (any TTS or your own recording) to a target length without touching the words:
shortens every pause to a breath, keeps longer beats where asked, then speeds up (pitch kept) only if still too long.
Usage: python fit_vo.py in.(mp3|wav) target_seconds [--beat 7,9]   (1-based pause numbers to keep at 0.3 s, e.g. before twists)
Writes audio/vo.wav. Prints the pauses it found so you can pick beats.
"""
import subprocess, sys, re
import numpy as np
from scipy.io import wavfile

src, target = sys.argv[1], float(sys.argv[2])
beats = set(int(b) for b in sys.argv[sys.argv.index("--beat") + 1].split(",")) if "--beat" in sys.argv else set()
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-ac", "1", "-ar", "48000", "audio/_raw48.wav"], check=True)
log = subprocess.run(["ffmpeg", "-i", "audio/_raw48.wav", "-af", "silencedetect=noise=-38dB:d=0.18", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
st = [float(v) for v in re.findall(r"silence_start: ([0-9.]+)", log)]
en = [float(v) for v in re.findall(r"silence_end: ([0-9.]+)", log)]
SR, x = wavfile.read("audio/_raw48.wav"); x = x.astype(np.float32) / 32768
sil = [(a, b) for a, b in zip(st, en) if a > 0.05 and b < len(x) / SR - 0.05]
for n, (a, b) in enumerate(sil, 1): print(f"pause {n}: {a:.2f}-{b:.2f} ({b - a:.2f} s)")
def seg(a, b):
    s = x[int(a * SR):int(b * SR)].copy(); f = int(0.006 * SR)
    if len(s) > 2 * f: s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f)
    return s
out, pos = [], 0.0
for n, (a, b) in enumerate(sil, 1):
    g = 0.30 if n in beats else 0.10
    kt, kh = min(0.05, (b - a) / 3), min(0.03, (b - a) / 3)
    out += [seg(pos, a + kt), np.zeros(int(max(0, g - kt - kh) * SR), np.float32)]
    pos = b - kh
out.append(seg(pos, len(x) / SR))
y = np.concatenate(out); L = len(y) / SR
wavfile.write("audio/_tight.wav", SR, (np.clip(y, -1, 1) * 32767).astype(np.int16))
tempo = max(1.0, L / (target - 0.15))
print(f"tight {L:.2f} s -> tempo {tempo:.3f}" + ("  (over 1.10: consider a longer video or trimming words)" if tempo > 1.10 else ""))
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", "audio/_tight.wav", "-af", f"atempo={tempo:.4f}", "-ar", "48000", "audio/vo.wav"], check=True)
