"""Automatic checks on the finished reel, plus ONE contact sheet (one frame per shot) to look at."""
import json, re, subprocess, sys
video = sys.argv[1]
tl = json.load(open("src/timeline.json", encoding="utf8"))
run = lambda *a: subprocess.run(a, capture_output=True, text=True, errors="replace")
problems = []
dur = float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video).stdout)
if abs(dur - tl["duration"]) > 0.2: problems.append(f"duration {dur:.2f}, expected {tl['duration']}")
out = run("ffmpeg", "-hide_banner", "-i", video, "-vf", "fps=2,signalstats,metadata=print:key=lavfi.signalstats.YAVG", "-an", "-f", "null", "-").stderr
for i, y in enumerate(float(v) for v in re.findall(r"YAVG=([\d.]+)", out)):
    if y < 16: problems.append(f"{i / 2:.1f}s very dark (YAVG {y:.0f})")
    if y > 205: problems.append(f"{i / 2:.1f}s blown out (YAVG {y:.0f})")
loud = re.findall(r"I:\s+(-?[\d.]+) LUFS", run("ffmpeg", "-hide_banner", "-i", video, "-vn", "-af", "ebur128", "-f", "null", "-").stderr)
if loud and abs(float(loud[-1]) + 14) > 2: problems.append(f"loudness {loud[-1]} LUFS")
# 2K output and frame-by-frame faults (from the clean-3D skill's QA): black or white frames, frozen holds, single-frame pops
wh = run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", video).stdout.strip()
if wh != "1440,2560": problems.append(f"picture is {wh}, expected 1440x2560 (2K)")
try:
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", "scale=90:160:flags=area", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
    F = np.frombuffer(raw, np.uint8).reshape(-1, 160, 90).astype(np.float32) / 255
    mean = F.mean(axis=(1, 2)); d = np.abs(np.diff(F, axis=0)).mean(axis=(1, 2))
    cuts = {round(sh["t0"] * 30) for sh in tl["shots"]}
    near = lambda f: any(abs(f - c) <= 4 for c in cuts)
    for f in np.where(mean < 0.04)[0][:3]: problems.append(f"frame {f} ({f / 30:.2f}s) is black")
    for f in np.where(mean > 0.96)[0][:3]: problems.append(f"frame {f} ({f / 30:.2f}s) is white")
    run_len = 0
    for f, x in enumerate(d):
        run_len = run_len + 1 if x < 0.0015 else 0
        if run_len == 12: problems.append(f"{(f - 11) / 30:.2f}s frozen for 12+ frames: every hold needs a creeping push-in")
    for f in range(1, len(d) - 1):
        if d[f] > 0.12 and d[f - 1] < 0.03 and d[f + 1] > 0.12 and not near(f + 1): problems.append(f"{(f + 1) / 30:.2f}s one-frame pop")
except ImportError:
    pass
for s in tl["shots"]:
    if s["t1"] - s["t0"] > 4: problems.append(f"{s['name']} holds {s['t1'] - s['t0']:.1f}s: add a shot")
n = len(tl["shots"]); cols = 7
frames = [int((s["t0"] + 0.65 * (s["t1"] - s["t0"])) * 30) for s in tl["shots"]]
sel = "+".join(f"eq(n\\,{f})" for f in frames)
run("ffmpeg", "-y", "-v", "error", "-i", video, "-vf", f"select='{sel}',scale=216:384,tile={cols}x{-(-n // cols)}", "-frames:v", "1", "out/sheet.jpg")
print("CHECK PASSED" if not problems else "CHECK:\n  " + "\n  ".join(problems[:15]))
print(f"contact sheet (frames in shot order): out/sheet.jpg, {n} shots")
