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
for s in tl["shots"]:
    if s["t1"] - s["t0"] > 4: problems.append(f"{s['name']} holds {s['t1'] - s['t0']:.1f}s: add a shot")
n = len(tl["shots"]); cols = 7
frames = [int((s["t0"] + 0.65 * (s["t1"] - s["t0"])) * 30) for s in tl["shots"]]
sel = "+".join(f"eq(n\\,{f})" for f in frames)
run("ffmpeg", "-y", "-v", "error", "-i", video, "-vf", f"select='{sel}',scale=216:384,tile={cols}x{-(-n // cols)}", "-frames:v", "1", "out/sheet.jpg")
print("CHECK PASSED" if not problems else "CHECK:\n  " + "\n  ".join(problems[:15]))
print(f"contact sheet (frames in shot order): out/sheet.jpg, {n} shots")
