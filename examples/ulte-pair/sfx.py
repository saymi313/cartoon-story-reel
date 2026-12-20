"""Sound bed for "Ulte Pair" (15 s). Synthesised from scratch with numpy + scipy, no samples.
Writes audio/sfx.wav: 48 kHz stereo 16-bit, 15.0 s, peak -6 dBFS, 1-4 kHz speech band carved down.
Run: "$REEL_PY" sfx.py   (deterministic, fixed seeds)
"""
import os

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, sosfiltfilt

SR = 48000
DUR = 15.0
N = int(SR * DUR)
t = np.arange(N) / SR
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio", "sfx.wav")

BOUNDARIES = [2.00, 3.35, 5.80, 7.95, 9.00, 10.55, 12.00]
STING_T = 10.55
FLICKER_T0, FLICKER_T1 = 10.85, 11.40
MORNING_T = 12.00
HIT_T = 14.30

# story time -> real time, so every event lands on the voiceover (see audio/warp.json); identity without a voiceover
import json
_WP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'audio', 'warp.json')
_A = json.load(open(_WP))['anchors'] if os.path.exists(_WP) and os.path.exists(os.path.join(os.path.dirname(_WP), 'vo.words.json')) else [[0, 0], [15, 15]]
def W(x):
    return float(np.interp(x, [a for a, b in _A], [b for a, b in _A]))


def rng(seed):
    return np.random.default_rng(seed)


def bp(x, lo, hi, order=4):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)


def lp(x, f, order=4):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x, axis=0)


def hp(x, f, order=4):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)


def smoothstep(a, b, x):
    u = np.clip((x - a) / (b - a), 0.0, 1.0)
    return u * u * (3 - 2 * u)


def env(points):
    ts, gs = zip(*points)
    return np.interp(t, [W(x) for x in ts], gs)


def place(dst, sig, start, gain=1.0, pan=0.0):
    """Add mono sig into stereo dst at start seconds, equal-power pan -1..+1."""
    i0 = int(round(W(start) * SR))
    if i0 >= N:
        return
    if i0 < 0:
        sig, i0 = sig[-i0:], 0
    sig = sig[: N - i0]
    a = (pan + 1) * np.pi / 4
    dst[i0 : i0 + len(sig), 0] += sig * gain * np.cos(a)
    dst[i0 : i0 + len(sig), 1] += sig * gain * np.sin(a)


def tone(f, tt):
    return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(f, tt.shape)) / SR)


def drone():
    """Low drone with slow beating, a creeping minor-second rub toward the reveal, and filtered rumble."""
    r = rng(1)
    out = np.zeros((N, 2))
    lfo = 0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t)
    for ch, det in ((0, -0.18), (1, 0.21)):
        f = 49.0 + det + 0.6 * np.sin(2 * np.pi * 0.07 * t + ch)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = 0.55 * np.sin(ph) + 0.22 * np.sin(2 * ph + 0.3) + 0.12 * np.sin(3 * ph)
        f2 = 77.8 + 0.4 * np.sin(2 * np.pi * 0.05 * t + 1.3) + 3.0 * smoothstep(7.5, 10.5, t)
        x += 0.18 * tone(f2, t) * (0.3 + 0.7 * smoothstep(5.0, 10.5, t))
        x += lp(r.standard_normal(N), 140) * 0.9 * (0.5 + 0.5 * lfo)
        out[:, ch] = x
    e = env([(0, 0), (0.25, 0.75), (5.8, 0.85), (9.0, 1.0), (10.55, 1.15), (11.3, 0.9),
             (11.45, 0.06), (12.0, 0.05), (12.6, 0.22), (14.2, 0.2), (15, 0.15)])
    return out * e[:, None] * 0.30


def crickets():
    """Pulsed 4.4-5.1 kHz chirps from four bugs across the stereo field; thin out in S4/S5, stop dead at the sting."""
    r = rng(2)
    out = np.zeros((N, 2))
    d = 0.018
    tt = np.arange(int(d * SR)) / SR
    for f0, pan, period, off in ((4600, -0.7, 0.62, 0.0), (5100, 0.6, 0.48, 0.21), (4380, 0.15, 0.81, 0.4), (4850, -0.2, 0.55, 0.13)):
        tc = off
        while tc < STING_T:
            for k in range(int(r.integers(3, 5))):
                pulse = np.sin(2 * np.pi * (f0 + r.uniform(-30, 30)) * tt) * np.sin(np.pi * tt / d) ** 2
                place(out, pulse, tc + k * 0.034, gain=r.uniform(0.6, 1.0), pan=pan)
            tc += period * r.uniform(0.85, 1.15)
    e = env([(0, 0), (0.3, 1), (7.9, 1), (9.0, 0.55), (10.4, 0.35), (10.55, 0), (15, 0)])
    return out * e[:, None] * 0.05


def whoosh(length, seed):
    """Swept band-passed noise (150-900 Hz) plus a little air (5-9 kHz), peaking at the middle."""
    r = rng(100 + seed)
    n = int(length * SR)
    x = r.standard_normal(n)
    out = np.zeros(n)
    blocks = 14
    for b in range(blocks):
        a0, a1 = b * n // blocks, (b + 1) * n // blocks
        fc = 180 + 700 * np.sin(np.pi * b / (blocks - 1))
        out[a0:a1] = bp(x, fc * 0.6, fc * 1.6, order=2)[a0:a1]
    out += bp(x, 5000, 9000, order=2) * 0.25
    u = np.arange(n) / n
    shape = np.where(u < 0.5, (u / 0.5) ** 2, np.exp(-(u - 0.5) / 0.5 * 4.5))
    return out * shape


def whooshes():
    out = np.zeros((N, 2))
    for i, b in enumerate(BOUNDARIES):
        w = whoosh(0.7, i)
        g = 0.3 if b in (STING_T, MORNING_T) else 0.42
        s = 1 if i % 2 == 0 else -1
        place(out, w[: len(w) // 2], b - 0.35, gain=g, pan=-0.6 * s)
        place(out, w[len(w) // 2 :], b, gain=g, pan=0.6 * s)
    return out


def heartbeat():
    """Lub-dub from 7.3 s, 72 -> 120 bpm and swelling through S4 (7.95-9.0), then falling away into S5."""
    out = np.zeros((N, 2))

    def thump(f0):
        tt = np.arange(int(0.16 * SR)) / SR
        f = f0 * (1 + 0.8 * np.exp(-tt * 40))
        return tone(f, tt) * np.exp(-tt * 26) * (1 - np.exp(-tt * 900))

    tb = 7.30
    while tb < 10.5:
        u = np.clip((tb - 7.3) / 1.7, 0, 1)
        g = 0.18 + 0.82 * u ** 1.4 if tb <= 9.0 else max(0.0, 1 - (tb - 9.0) / 1.4) * 0.6
        place(out, thump(56), tb, gain=g)
        place(out, thump(48) * 0.7, tb + 0.17, gain=g)
        tb += 60.0 / (72 + 48 * u)
    return lp(out, 220) * 0.75


def sting():
    """Head-turn sting: high detuned cluster, inharmonic metal, a noise slash, a low cluster and a sub drop."""
    r = rng(5)
    out = np.zeros((N, 2))
    n = int(1.6 * SR)
    tt = np.arange(n) / SR
    att = 1 - np.exp(-tt * 300)
    hi = sum(tone(f * (1 + 0.004 * np.sin(2 * np.pi * 6.3 * tt + f)), tt) for f in (4700, 4980, 5270, 6650))
    hi = hi * att * np.exp(-tt * 2.2) * 0.22
    lo = sum(np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(4 * np.pi * f * tt) for f in (110, 116.5, 155.6, 164.8))
    lo = lp(lo, 700) * att * np.exp(-tt * 1.8) * 0.16
    metal = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * k) for f, k in ((5457, 5), (7240, 7), (9310, 9))) * 0.06
    slash = hp(r.standard_normal(n), 4500) * np.exp(-tt * 18) * 0.55
    sub = tone(70 * np.exp(-tt * 1.4) + 30, tt) * np.exp(-tt * 3.0) * (1 - np.exp(-tt * 500)) * 0.85
    place(out, hi + lo + metal + slash + sub, STING_T, pan=-0.15)
    place(out, hi + metal + slash * 0.8, STING_T + 0.004, gain=0.8, pan=0.7)
    return out * env([(0, 1), (11.3, 1), (11.45, 0.08), (12.0, 0), (15, 0)])[:, None]


def flicker():
    """Lantern dying 10.85-11.4: chimney crackles, a fluttering flame, and a last pop as it goes out."""
    r = rng(6)
    out = np.zeros((N, 2))
    tc = FLICKER_T0
    while tc < FLICKER_T1:
        n = int(r.uniform(0.004, 0.02) * SR)
        tt = np.arange(n) / SR
        place(out, hp(r.standard_normal(n), 2500) * np.exp(-tt * r.uniform(250, 600)), tc,
              gain=r.uniform(0.25, 0.7), pan=r.uniform(-0.3, 0.3))
        tc += r.uniform(0.015, 0.08)
    fl = lp(r.standard_normal(N), 90) * env([(0, 0), (10.7, 0), (10.9, 1), (11.3, 1), (11.4, 0), (15, 0)])
    flut = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 9.5 * t + 3 * np.sin(2 * np.pi * 2.1 * t)))
    out += (fl * flut * 1.6)[:, None]
    tt = np.arange(int(0.06 * SR)) / SR
    place(out, (lp(r.standard_normal(len(tt)), 1200) * 0.6 + np.sin(2 * np.pi * 90 * tt)) * np.exp(-tt * 60), 11.38, gain=0.55)
    return out * 0.6


def birds():
    """Sparse morning birds from 12.0: down-sweep chirps, two-note whistles and trills, high and quiet."""
    r = rng(7)
    out = np.zeros((N, 2))
    tb = MORNING_T + 0.25
    while tb < DUR - 0.2:
        kind, pan = r.integers(0, 3), r.uniform(-0.8, 0.8)
        if kind == 0:
            for k in range(int(r.integers(2, 5))):
                d = r.uniform(0.05, 0.09)
                tt = np.arange(int(d * SR)) / SR
                x = tone(r.uniform(5200, 6600) - 1800 * tt / d, tt) * np.sin(np.pi * tt / d) ** 2
                place(out, x, tb + k * (d + 0.035), gain=r.uniform(0.5, 0.9), pan=pan)
        elif kind == 1:
            for k, f0 in enumerate((r.uniform(3600, 4200), r.uniform(4400, 5000))):
                tt = np.arange(int(0.14 * SR)) / SR
                x = tone(f0 + 120 * np.sin(2 * np.pi * 30 * tt), tt) * np.sin(np.pi * tt / 0.14) ** 1.5
                place(out, x, tb + k * 0.17, gain=0.5, pan=pan)
        else:
            tt = np.arange(int(0.35 * SR)) / SR
            x = tone(6000 + 500 * np.sin(2 * np.pi * 22 * tt), tt) * np.sin(np.pi * tt / 0.35) * (0.5 + 0.5 * np.sin(2 * np.pi * 22 * tt))
            place(out, x, tb, gain=0.35, pan=pan)
        tb += r.uniform(0.35, 0.8)
    return out * env([(0, 0), (12.0, 0), (12.5, 1), (14.1, 1), (14.3, 0.45), (15, 0.35)])[:, None] * 0.05


def pad():
    """Soft airy morning pad from 12.0 (D minor, low-passed) with breathy high air; dips at the final hit."""
    r = rng(8)
    out = np.zeros((N, 2))
    for ch in (0, 1):
        x = np.zeros(N)
        for i, f in enumerate((73.4, 110.0, 146.8, 174.6, 220.0)):
            ph = 2 * np.pi * f * (1 + (0.0025 if ch else -0.0025) * (1 + i % 2)) * t + i
            x += (np.sin(ph) + 0.25 * np.sin(2 * ph)) / (1 + 0.3 * i)
        out[:, ch] = lp(x, 900) * 0.22 + bp(r.standard_normal(N), 5000, 11000, order=2) * 0.125
    return out * env([(0, 0), (11.95, 0), (13.0, 0.9), (14.2, 1.0), (14.3, 0.55), (15, 0.45)])[:, None] * 0.55


def final_hit():
    """Low hit on the last 'Ulte.' at 14.3: pitch-dropping sub boom, felt thump, dark tail."""
    r = rng(9)
    out = np.zeros((N, 2))
    tt = np.arange(int((DUR - HIT_T) * SR)) / SR
    boom = tone(34 + 60 * np.exp(-tt * 9), tt) * np.exp(-tt * 2.2) * (1 - np.exp(-tt * 700))
    thump = lp(r.standard_normal(len(tt)), 300) * np.exp(-tt * 28) * 0.8
    tail = lp(r.standard_normal(len(tt)), 120) * np.exp(-tt * 3.5) * 0.4
    place(out, boom + thump + tail, HIT_T)
    return out * 1.25


def main():
    mix = sum(f() for f in (drone, crickets, whooshes, heartbeat, sting, flicker, birds, pad, final_hit))
    # near-silence between the flame dying and the morning cut
    mix *= (1 - 0.92 * smoothstep(W(11.36), W(11.46), t) * (1 - smoothstep(W(11.9), W(12.02), t)))[:, None]
    # carve the speech band (zero-phase 1-4 kHz band subtracted, about -10 dB there), remove sub-sonic junk
    mix = mix - 0.68 * sosfiltfilt(butter(2, [1000, 4000], btype="band", fs=SR, output="sos"), mix, axis=0)
    mix = sosfiltfilt(butter(2, 25, btype="high", fs=SR, output="sos"), mix, axis=0)
    mix *= np.clip(np.minimum(t / 0.015, (DUR - t) / 0.04), 0, 1)[:, None]
    mix *= 10 ** (-6 / 20) / np.max(np.abs(mix))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    wavfile.write(OUT, SR, (np.clip(mix, -1, 1) * 32767).astype(np.int16))

    sr, data = wavfile.read(OUT)
    x = data.astype(np.float64) / 32767
    spec = np.abs(np.fft.rfft(x.mean(axis=1))) ** 2
    fr = np.fft.rfftfreq(len(x), 1 / sr)
    band = lambda a, b: 100 * spec[(fr >= a) & (fr < b)].sum() / spec.sum()
    db = lambda s: 20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-9)
    print(f"wrote {OUT}")
    print(f"  {sr} Hz, {x.shape[1]} ch, {len(x)} samples = {len(x) / sr:.3f} s")
    print(f"  peak {20 * np.log10(np.max(np.abs(x))):.2f} dBFS, rms {db(x):.2f} dBFS")
    print(f"  energy: <250 Hz {band(0, 250):.1f}%, 250-1k {band(250, 1000):.1f}%, 1-4k {band(1000, 4000):.1f}%, >4k {band(4000, sr / 2):.1f}%")
    print("  rms per second: " + " ".join(f"{s}:{db(x[s * sr:(s + 1) * sr]):.0f}" for s in range(15)))
    print(f"  11.5-11.9 s rms {db(x[int(11.5 * sr):int(11.9 * sr)]):.1f} dBFS")


if __name__ == "__main__":
    main()
