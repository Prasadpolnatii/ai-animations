"""Splice re-rendered frame ranges (from tools/render_ranges.mjs) into a finished video, frame-exact, one encode.

usage (from video/): python3 tools/splice_ranges.py OLD.mp4 RUNS_JSON SEG_DIR OUT.mp4 [crf]
Untouched frames come from OLD.mp4, patched frames from SEG_DIR/seg_<a>_<b>.mp4. Video only (mux audio after).
"""
import json
import os
import subprocess
import sys

old, runs_path, seg_dir, out = sys.argv[1:5]
crf = sys.argv[5] if len(sys.argv) > 5 else "16"
runs = json.load(open(runs_path))
total = int(subprocess.check_output(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", old]).decode().strip().strip(","))

pieces = []  # ("old", a, b) or ("seg", path)
cur = 0
for a, b in runs:
    if a > cur:
        pieces.append(("old", cur, a - 1))
    pieces.append(("seg", os.path.join(seg_dir, f"seg_{a}_{b}.mp4"), b - a + 1))
    cur = b + 1
if cur < total:
    pieces.append(("old", cur, total - 1))

inputs = ["-i", old]
filt = []
labels = []
olds = [p for p in pieces if p[0] == "old"]
filt.append(f"[0:v]split={len(olds)}" + "".join(f"[o{i}]" for i in range(len(olds))))
oi = 0
for k, p in enumerate(pieces):
    if p[0] == "old":
        filt.append(f"[o{oi}]trim=start_frame={p[1]}:end_frame={p[2] + 1},setpts=PTS-STARTPTS[p{k}]")
        oi += 1
    else:
        inputs += ["-i", p[1]]
        idx = len(inputs) // 2 - 1
        filt.append(f"[{idx}:v]trim=end_frame={p[2]},setpts=PTS-STARTPTS[p{k}]")
    labels.append(f"[p{k}]")
filt.append("".join(labels) + f"concat=n={len(labels)}:v=1:a=0,format=yuv420p[v]")
fs = os.path.join(os.path.dirname(out) or ".", "splice_filter.txt")
open(fs, "w").write(";\n".join(filt))
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex_script", fs, "-map", "[v]", "-r", "30", "-c:v", "libx264", "-crf", crf, "-preset", "medium", "-pix_fmt", "yuv420p", out], check=True)
n = int(subprocess.check_output(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", out]).decode().strip().strip(","))
print(f"spliced {len(runs)} ranges into {total} frames -> {out}: {n} frames", "OK" if n == total else "FRAME COUNT MISMATCH")
