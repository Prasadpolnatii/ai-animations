"""Rule 1: pre-normalise SFX assets before they go on a timeline.

Every clip is brought to -20 LUFS integrated (short clips are measured with silence padding, which the gate ignores),
continuous beds are band-limited with pedalboard (high-pass 120 Hz, low-pass 6 kHz) so they never fight the voice,
and the result is limited to -1 dBFS sample peak. Writes public/sfx/lufs20/<name>.wav (48 kHz stereo) and
public/sfx/lufs20/meta.json {name: {peak_ms, dur_ms, role, lufs_in, gain_db}}, which src/lib/sfxMix.ts reads.

Usage (from video/):
  /home/user/tools/tts-venv/bin/python tools/sfx_prenorm.py flood-surge pin-drop-tick ...   # by name
  /home/user/tools/tts-venv/bin/python tools/sfx_prenorm.py --all                           # every source clip
  options: --role bed|whoosh|hit (force a role for the names given)
Sources are searched in public/sfx/elevenlabs/*.mp3, then public/sfx/**/<name>.(wav|mp3).
"""
import argparse
import glob
import json
import os
import re
import subprocess
import sys

import numpy as np
import pyloudnorm as pyln
from pedalboard import HighpassFilter, Limiter, LowpassFilter, Pedalboard

SR = 48000
TARGET = -20.0
OUT = "public/sfx/lufs20"
W = lambda words: re.compile(r"(^|-)(" + words + r")(-|$)")  # whole hyphen-separated words: "seal" is not "sea"
BED_RE = W(r"river|spring|stream|water|flood|surge|sea|shore|waves?|rain|storm|wind|fire|flame|sword|torch|crowd|choir|drone|ambien\w*|bed|hum|crackle|desert")
HIT_RE = W(r"impact|boom|hit|stamp|pop|click|tick|chime|thud|slam|knock|clap|seal|crash|shutter")
WHOOSH_RE = W(r"whoosh|swoosh|swish|comet|streak|flyby|riser|sweep|wings|flutter|transition|rise")


def role_of(name, dur_ms):  # keep in step with sfxRole() in src/lib/sfxMix.ts
    if BED_RE.search(name):
        return "bed"
    if HIT_RE.search(name):
        return "hit"
    if WHOOSH_RE.search(name):
        return "whoosh"
    return "hit" if dur_ms < 800 else "whoosh"


def find(name):
    for p in [f"public/sfx/elevenlabs/{name}.mp3", *glob.glob(f"public/sfx/**/{name}.wav", recursive=True), *glob.glob(f"public/sfx/**/{name}.mp3", recursive=True)]:
        if os.path.exists(p) and not p.startswith(OUT):
            return p
    return None


def decode(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def lufs(x):
    pad = np.zeros((max(0, int(0.5 * SR) - len(x)) + int(0.4 * SR), 2), np.float32)  # >= one 400 ms block
    v = pyln.Meter(SR).integrated_loudness(np.vstack([x, pad]).astype(np.float64))
    return v if np.isfinite(v) else -70.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("names", nargs="*")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--role", choices=["bed", "whoosh", "hit"])
    a = ap.parse_args()
    names = a.names or ([os.path.basename(p)[:-4] for p in sorted(glob.glob("public/sfx/elevenlabs/*.mp3"))] if a.all else [])
    if not names:
        ap.print_help()
        return 2
    os.makedirs(OUT, exist_ok=True)
    mpath = os.path.join(OUT, "meta.json")
    meta = json.load(open(mpath)) if os.path.exists(mpath) else {}
    import soundfile as sf

    for n in names:
        src = find(n)
        if not src:
            print(f"  ! {n}: no source file", file=sys.stderr)
            continue
        x = decode(src)
        dur_ms = round(len(x) / SR * 1000)
        role = a.role or meta.get(n, {}).get("role_forced") or role_of(n, dur_ms)
        if role == "bed":
            x = Pedalboard([HighpassFilter(120), LowpassFilter(6000)])(x.T, SR).T.astype(np.float32)
        before = lufs(x)
        g = TARGET - before
        y = x * 10 ** (g / 20)
        for _ in range(3):  # limiting a hot transient can pull loudness down: re-gain toward the target
            y = Limiter(threshold_db=-1.0, release_ms=50)(y.T.astype(np.float32), SR).T
            off = TARGET - lufs(y)
            if abs(off) < 0.2:
                break
            y = y * 10 ** (off / 20)
        y = np.clip(y, -0.891, 0.891)
        env = np.convolve(np.abs(y).mean(axis=1), np.ones(SR // 100) / (SR // 100), "same")
        sf.write(os.path.join(OUT, f"{n}.wav"), y, SR, subtype="PCM_16")
        meta[n] = {"peak_ms": round(int(np.argmax(env)) / SR * 1000), "dur_ms": dur_ms, "role": role,
                   "lufs_in": round(before, 1), "lufs": round(lufs(y), 1), "gain_db": round(g, 1), "src": src}
        if a.role:
            meta[n]["role_forced"] = a.role
        print(f"  {n:22s} {role:6s} {before:6.1f} -> {meta[n]['lufs']:6.1f} LUFS  ({dur_ms} ms, peak at {meta[n]['peak_ms']} ms)")
    json.dump(meta, open(mpath, "w"), indent=1, sort_keys=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
