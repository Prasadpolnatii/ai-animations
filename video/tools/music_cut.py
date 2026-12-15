"""Cut a music track into a bed that follows the story: sections of the track joined with equal-power crossfades
centred on spoken cue words, so a section change always lands on its beat even when the voice-over changes.

Usage: python tools/music_cut.py <track> <words.json> <out.wav> <total_ms> <plan>
  plan: comma-separated "TRACK_START_S@CUE", CUE = "start" or WORD[#N][+/-MS]
  e.g.  "0@start,95@Well-500,151@And#6-300"
        → track 0:00 from the start; track 1:35 from 0.5 s before "Well"; track 2:31 from 0.3 s before the 6th "And".
Optional 6th arg, stop-downs: comma-separated "CUE:MS" — the bed drops to silence (30 ms fade) for MS ms ending at
CUE, then comes back with a 60 ms fade, so a twist word lands dry (e.g. "Then-80:450,But#2-60:400").
Each section plays from its track start until the next crossfade (XFADE s, centred on the cue); the last one runs
to total_ms and fades out over FADE_OUT s. Writes 48 kHz stereo 16-bit WAV.
"""
import json
import re
import subprocess
import sys

import numpy as np

SR, XFADE, FADE_OUT = 48000, 1.5, 2.0
track_path, words_path, out_path, total_ms, plan = sys.argv[1:6]
gaps = sys.argv[6] if len(sys.argv) > 6 else ""
total = int(total_ms) / 1000

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", track_path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                     capture_output=True, check=True).stdout
track = np.frombuffer(raw, np.float32).reshape(-1, 2)
words = json.load(open(words_path))
norm = lambda x: re.sub(r"[^a-z0-9']", "", x.lower())  # noqa: E731 (same as src/lib/timing.ts)


def cue_s(cue: str) -> float:
    if cue == "start":
        return 0.0
    m = re.fullmatch(r"([^#+-]+)(?:#(\d+))?([+-]\d+)?", cue)
    word, nth, off = m.group(1), int(m.group(2) or 1), int(m.group(3) or 0)
    hits = [w for w in words if norm(w["w"]) == norm(word)]
    if len(hits) < nth:
        sys.exit(f'cue "{word}" #{nth} not in transcript')
    return (hits[nth - 1]["s"] + off) / 1000


sections = [(float(t), cue_s(c)) for t, c in (p.split("@") for p in plan.split(","))]
n = int(round(total * SR))
out = np.zeros((n, 2), np.float32)
h = XFADE / 2
for i, (t0, at) in enumerate(sections):
    start = 0.0 if i == 0 else at - h  # reel time this section starts sounding
    end = total if i == len(sections) - 1 else sections[i + 1][1] + h
    seg_t0 = t0 - (at - start)  # track time at `start` (cue `at` sits at track time t0)
    a, b = int(round(start * SR)), min(n, int(round(end * SR)))
    src0 = int(round(seg_t0 * SR))
    seg = track[src0: src0 + (b - a)].copy()
    if len(seg) < b - a:
        sys.exit(f"section {i} runs past the end of the track")
    g = np.ones(b - a, np.float32)
    k = int(XFADE * SR)
    if i > 0:  # fade in (equal power)
        g[:k] *= np.sin(np.linspace(0, np.pi / 2, k))
    if i < len(sections) - 1:  # fade out (equal power)
        g[-k:] *= np.cos(np.linspace(0, np.pi / 2, k))
    out[a:b] += seg * g[:, None]
    print(f"section {i}: reel {start:6.2f}-{end:6.2f}s  <- track {seg_t0 // 60:.0f}:{seg_t0 % 60:05.2f}"
          f"-{(seg_t0 + end - start) // 60:.0f}:{(seg_t0 + end - start) % 60:05.2f}")
for g in filter(None, gaps.split(",")):
    cue, ms = g.rsplit(":", 1)
    t1 = cue_s(cue)
    a, b = int(round((t1 - int(ms) / 1000) * SR)), int(round(t1 * SR))
    fi, fo = int(0.03 * SR), int(0.06 * SR)
    env = np.ones(n, np.float32)
    env[a - fi:a] = np.cos(np.linspace(0, np.pi / 2, fi)) ** 2
    env[a:b] = 0
    env[b:b + fo] = np.sin(np.linspace(0, np.pi / 2, fo)) ** 2
    out *= env[:, None]
    print(f"stop-down {t1 - int(ms) / 1000:6.2f}-{t1:6.2f}s before {cue}")
k = int(FADE_OUT * SR)
out[-k:] *= np.linspace(1, 0, k)[:, None] ** 2
import soundfile as sf  # noqa: E402

sf.write(out_path, out, SR, subtype="PCM_16")
print(f"wrote {out_path} ({total:.2f}s)")
