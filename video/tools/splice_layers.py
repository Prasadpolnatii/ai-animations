"""Assemble a video from a base render plus layers of re-rendered frame ranges, frame-exact, in ONE encode.

Later layers win where they overlap, so every output frame comes from the freshest render of it, and no frame is
more than one encode away from its first-generation source (no splice-of-a-splice generation loss).

usage (from video/): python3 tools/splice_layers.py BASE.mp4 OUT.mp4 [--crf 16] LAYER_DIR:RUNS.json [LAYER_DIR:RUNS.json ...]
  each LAYER_DIR holds seg_<a>_<b>.mp4 files (tools/render_ranges.mjs) for the runs listed in RUNS.json
"""
import json
import os
import subprocess
import sys

args = sys.argv[1:]
crf = "16"
if "--crf" in args:
    i = args.index("--crf")
    crf = args[i + 1]
    del args[i:i + 2]
base, out, layers = args[0], args[1], args[2:]

def nframes(p):
    return int(subprocess.check_output(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", p]).decode().strip().strip(","))

total = nframes(base)
src = [("base", None, 0)] * total  # per frame: (file, seg_start) ; painted by layers in order
owner = [None] * total
for layer in layers:
    d, rj = layer.split(":")
    for a, b in json.load(open(rj)):
        f = os.path.join(d, f"seg_{a}_{b}.mp4")
        assert os.path.exists(f), f
        for k in range(a, b + 1):
            owner[k] = (f, a)

# collapse into pieces: (file|None, first frame in file, count)
pieces = []
k = 0
while k < total:
    o = owner[k]
    j = k
    while j + 1 < total and owner[j + 1] == o:
        j += 1
    pieces.append((o[0] if o else base, (k - o[1]) if o else k, j - k + 1))
    k = j + 1

files = []
for f, _, _ in pieces:
    if f not in files:
        files.append(f)
inputs = []
for f in files:
    inputs += ["-i", f]
uses = {f: sum(1 for p in pieces if p[0] == f) for f in files}
filt, labels, cnt = [], [], {f: 0 for f in files}
for i, f in enumerate(files):
    filt.append(f"[{i}:v]split={uses[f]}" + "".join(f"[s{i}_{n}]" for n in range(uses[f])))
for n, (f, start, count) in enumerate(pieces):
    i = files.index(f)
    filt.append(f"[s{i}_{cnt[f]}]trim=start_frame={start}:end_frame={start + count},setpts=PTS-STARTPTS[p{n}]")
    cnt[f] += 1
    labels.append(f"[p{n}]")
filt.append("".join(labels) + f"concat=n={len(labels)}:v=1:a=0,format=yuv420p[v]")
fs = out + ".filter.txt"
open(fs, "w").write(";\n".join(filt))
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex_script", fs, "-map", "[v]", "-r", "30", "-c:v", "libx264", "-crf", crf, "-preset", "medium", "-pix_fmt", "yuv420p", out], check=True)
os.remove(fs)
n = nframes(out)
print(f"{len(pieces)} pieces from {len(files)} sources -> {out}: {n}/{total} frames", "OK" if n == total else "FRAME COUNT MISMATCH")
