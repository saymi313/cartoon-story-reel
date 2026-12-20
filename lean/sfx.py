"""Lean reel sound: a music bed that follows each shot's mood, plus effects from src/timeline.json. Synthesised, no samples."""
import json, os
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt, sosfiltfilt

TL = json.load(open("src/timeline.json", encoding="utf8"))
SR = 48000
DUR = float(TL["duration"])
N = int(SR * DUR)
t = np.arange(N) / SR

def rng(seed):
    return np.random.default_rng(seed)


def filt(x, f, kind, order=2):
    return sosfilt(butter(order, f, btype=kind, fs=SR, output="sos"), x, axis=0)


def times(d):
    return np.arange(int(d * SR)) / SR


def env(points):
    ts, gs = zip(*points)
    return np.interp(t, ts, gs)


def tone(f, tt):
    return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, tt.shape)) / SR)


def place(dst, sig, start, gain=1.0, pan=0.0):
    """Add mono sig into stereo dst at start seconds, equal-power pan -1..+1."""
    i0 = int(round(start * SR))
    if i0 >= N:
        return
    sig = sig[: N - i0]
    a = (pan + 1) * np.pi / 4
    dst[i0: i0 + len(sig), 0] += sig * gain * np.cos(a)
    dst[i0: i0 + len(sig), 1] += sig * gain * np.sin(a)


def freq(m):
    return 440.0 * 2 ** ((m - 69) / 12)


# ---------- instruments (midi note numbers) ----------

def pluck(m, d=1.4):
    """Sitar/harp-like pluck: decaying harmonics, higher ones dying faster."""
    tt = times(d)
    f = freq(m)
    x = sum(np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * tt) * np.exp(-tt * (2.2 + 1.6 * k)) / k ** 1.1
            for k in range(1, 8))
    return x * (1 - np.exp(-tt * 700)) * np.clip((d - tt) / 0.05, 0, 1)


def bell(m, d=2.2):
    """Music box: the eerie hook voice."""
    tt = times(d)
    f = freq(m)
    x = sum(np.sin(2 * np.pi * f * r * tt) * np.exp(-tt * k) * a
            for r, a, k in ((1, 1, 2.0), (1.004, 0.5, 2.0), (2.76, 0.28, 5), (5.4, 0.08, 9)))
    return x * (1 - np.exp(-tt * 900)) * np.clip((d - tt) / 0.1, 0, 1)


def flute(m, d):
    """Breathy lead with delayed vibrato."""
    tt = times(d)
    f = freq(m) * (1 + 0.006 * np.sin(2 * np.pi * 5.3 * tt) * np.clip(tt / 0.4, 0, 1))
    x = tone(f, tt) + 0.22 * tone(2 * f, tt) + 0.08 * tone(3 * f, tt)
    return x * np.clip(tt / 0.09, 0, 1) * np.clip((d - tt) / 0.18, 0, 1)


def pad(notes, d, att=0.6):
    tt = times(d)
    x = sum(np.sin(2 * np.pi * freq(m) * det * tt + m) + 0.3 * np.sin(4 * np.pi * freq(m) * det * tt)
            for m in notes for det in (0.997, 1.003))
    return x / (2 * len(notes)) * np.clip(tt / att, 0, 1) * np.clip((d - tt) / 0.5, 0, 1)


def bass(m, d=0.5):
    tt = times(d)
    f = freq(m)
    x = np.tanh(1.8 * (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(4 * np.pi * f * tt)))
    return x * (1 - np.exp(-tt * 400)) * np.exp(-tt * 3.5) * np.clip((d - tt) / 0.04, 0, 1)


def drum(f0=52, d=0.4, k=12, bend=1.6):
    tt = times(d)
    return tone(f0 * (1 + bend * np.exp(-tt * 35)), tt) * np.exp(-tt * k) * (1 - np.exp(-tt * 900))


def noise_hit(seed, d, k, lo, hi):
    tt = times(d)
    return filt(rng(seed).standard_normal(len(tt)), [lo, hi], "bandpass") * np.exp(-tt * k) * (1 - np.exp(-tt * 1500))


def reverb(x, seconds=1.6, wet=0.22):
    r = rng(50)
    tt = times(seconds)
    out = x.copy()
    for ch in (0, 1):
        ir = filt(r.standard_normal(len(tt)), 4000, "low") * np.exp(-tt * 3.8)
        ir[: int(0.02 * SR)] = 0
        ir /= np.sqrt(np.sum(ir ** 2))
        out[:, ch] += wet * fftconvolve(x[:, ch], ir)[: len(x)]
    return out


# ---------- music ----------
# mood: (bpm, root midi note, scale steps, melody voice, drum pattern, pad gain, level)
MOODS = {
    "calm": (80, 62, [0, 3, 5, 7, 10], pluck, "", 0.20, 0.8), "wonder": (92, 60, [0, 2, 4, 7, 9], bell, "", 0.22, 0.8),
    "sad": (70, 57, [0, 2, 3, 7, 8], flute, "", 0.25, 0.8), "tension": (96, 50, [0, 1, 5, 6, 7], bell, "pulse", 0.30, 0.9),
    "chase": (156, 50, [0, 3, 5, 6, 7], pluck, "drive", 0.15, 1.1), "dread": (64, 45, [0, 1, 3, 6, 8], bell, "pulse", 0.35, 1.0),
    "triumph": (112, 60, [0, 4, 5, 7, 11], pluck, "drive", 0.25, 1.0),
}
MOTIF = [0, 2, 1, 3, 0, 4, 2, 1]


def sections():
    out = []
    for s in TL["shots"]:
        if out and out[-1][0] == s["mood"]:
            out[-1][2] = s["t1"]
        else:
            out.append([s["mood"], s["t0"], s["t1"]])
    return out


def main():
    mix = np.zeros((N, 2))
    for k, (mood, a, b) in enumerate(sections()):
        bpm, root, scale, voice, beat, padg, level = MOODS[mood]
        step = 60 / bpm
        for n, x in enumerate(np.arange(a, b, step)):
            note = root + 12 + scale[MOTIF[n % 8] % len(scale)]
            if beat != "drive" and n % 8 in (5, 7):
                continue
            place(mix, voice(note, min(1.6, step * 2)), x, 0.11 * level, 0.3 if n % 2 else -0.3)
            if n % 4 == 0:
                place(mix, bass(root - 12, step * 2), x, 0.2 * level)
            if beat == "pulse" and n % 2 == 0:
                place(mix, drum(48, 0.35, 11), x, 0.3 * level)
            if beat == "drive":
                place(mix, drum(60, 0.25, 14), x, 0.35 * level)
                place(mix, noise_hit(n, 0.08, 50, 3000, 9000), x + step / 2, 0.08 * level)
        place(mix, pad([root, root + scale[2], root + 7], b - a + 0.4), a, padg * level)
    prev = None
    for i, s in enumerate(TL["shots"]):
        x, cues = s["t0"], (s.get("sfx") or []) + (s.get("fx") or [])
        if i:
            big = s["set"] != prev["set"]
            place(mix, noise_hit(100 + i, 0.3, 14, 500, 5000), max(0, x - 0.12), 0.14 if big else 0.07)
        if "shake" in cues or "impact" in cues:
            place(mix, drum(45, 1.2, 4, 2.5), x, 0.8)
            place(mix, noise_hit(200 + i, 0.6, 7, 80, 2500), x, 0.35)
        if "flash" in cues or "redflash" in cues or "stab" in cues:
            for m in (74, 75, 80):
                place(mix, bell(m, 1.4), x, 0.16)
        if "riser" in cues:
            d = min(1.6, s["t1"] - x)
            r = tone(np.linspace(180, 1100, int(d * SR)), times(d)) * np.linspace(0, 1, int(d * SR)) ** 2
            place(mix, r, s["t1"] - d, 0.18)
        if "knock" in cues:
            for j in range(3):
                place(mix, drum(130, 0.18, 30, 0.8), x + 0.25 + 0.4 * j, 0.6)
        if "door" in cues:
            place(mix, drum(70, 0.7, 9), x + 0.1, 0.7)
            place(mix, noise_hit(300 + i, 0.25, 20, 900, 4000), x + 0.55, 0.3)
        if "heartbeat" in cues:
            for h in np.arange(x, s["t1"], 0.85):
                place(mix, drum(48, 0.3, 14), h, 0.55)
                place(mix, drum(44, 0.3, 16), h + 0.22, 0.4)
        if any("walk" in a.get("do", []) or "run" in a.get("do", []) for a in s["actors"]):
            run = any("run" in a.get("do", []) for a in s["actors"])
            for j, h in enumerate(np.arange(x + 0.05, s["t1"], 0.29 if run else 0.55)):
                place(mix, noise_hit(400 + j, 0.14, 30, 120, 1400), h, 0.22)
        if s.get("atmos") == "rain":
            place(mix, filt(rng(i).standard_normal(int((s["t1"] - x) * SR)), [800, 6000], "bandpass"), x, 0.05)
        for e in s["actors"] + s.get("props", []):
            m, at = e.get("move"), e.get("at", x + 0.15)
            if m in ("fly", "left", "right", "enter", "rise", "spin", "vanish"):
                place(mix, noise_hit(500 + i, 0.6, 5, 400, 5000), at, 0.22)
            if m in ("fall", "tip"):
                place(mix, drum(55, 0.6, 7, 2.0), at + 0.65, 0.7)
                place(mix, noise_hit(600 + i, 0.3, 15, 100, 2000), at + 0.65, 0.25)
            if m in ("pop", "grow", "open"):
                place(mix, bell(86, 0.5), at, 0.14)
                place(mix, noise_hit(700 + i, 0.12, 35, 600, 3000), at, 0.2)
        if "silence" in cues:
            mix[int(x * SR):int(min(DUR, x + 0.7) * SR)] *= 0.08
        prev = s
    mix = reverb(mix, 1.4, 0.18)
    mix = mix - 0.68 * sosfiltfilt(butter(2, [1000, 4000], btype="bandpass", fs=SR, output="sos"), mix, axis=0)
    mix = 0.9 * np.tanh(mix / 0.9)
    mix *= np.clip(np.minimum(t / 0.01, (DUR - t) / 0.3), 0, 1)[:, None]
    mix *= 10 ** (-6 / 20) / np.max(np.abs(mix))
    os.makedirs("audio", exist_ok=True)
    wavfile.write("audio/sfx.wav", SR, np.round(mix * 32767).astype(np.int16))
    print(f"sfx: {DUR:.2f} s, {len(sections())} music sections")


main()
