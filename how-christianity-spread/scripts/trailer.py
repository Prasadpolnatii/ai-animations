#!/usr/bin/env python3
"""The 60-second 9:16 trailer (Shorts / Reels) cut from the film's 1080p master.

Twelve narration lines at their natural speed over the film sped up (1x to 3x), three fast-forward
montages (7x to 10x, frame-blended), then an end card. This script:
  1. cuts the narration snippets from public/audio/vo (edges found by level, 25 ms fades),
  2. builds public/trailer/base.mp4: each segment 1080x1920, the film cropped 1440x1000 above its
     timeline bar and laid in the middle (1080x750) over a blurred, darkened copy of itself,
  3. writes src/trailer.json (segments, captions, years, sound effects) for src/Trailer.tsx.
  python3 scripts/trailer.py   (then: npx remotion render Trailer ...)
"""
import json
import os
import subprocess
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MASTER = os.path.join(ROOT, "out/ete-1920x1080.mp4")
OUT = os.path.join(ROOT, "public/trailer")
FPS = 30
VO_LEAD = 0.12  # the voice starts this long after its segment's cut
TAIL = 0.35  # held after the last word before the next cut

narr = json.load(open(os.path.join(ROOT, "src/narration.json")))

# the film's line starts (src/timeline.ts: the takes end to end, plus PAD)
CARD = 2.6
PAD = dict(S1=0.8, S2=0.4, S3=CARD + 0.9, S4=0.4, S6=0.6, S7=4.4, S8=CARD + 0.9, S13=1.8, S15=CARD + 0.9, S19=CARD + 0.9, S20=0.6,
           S26=CARD + 3.2 + 2.0, S30=3.6, S33=CARD + 1.6, S37=1.0, S38=1.6)
ids = list(narr)
a0 = narr[ids[0]]["at"]
pad = 0.0
LS = {}
for i in ids:
    pad += PAD.get(i, 0)
    LS[i] = round((narr[i]["at"] - a0 + pad) * FPS) / FPS


def mmss(s):
    m, x = s.split(":")
    return int(m) * 60 + float(x)


# ---- the cut ----
# vo: (line, first word, last word, caption words); the caption has one token per Whisper word
# (Whisper heard "in two" as "into", and split "2.3"). src: where the picture starts on the film
# (None: in sync with the line), rate: its speed. focus: the crop's centre on the 1920 px frame.
SEGMENTS = [
    dict(vo=("S1", 0, 4, "A man executed by Rome."), rate=1, focus=960, year="AD 30"),
    dict(vo=("S1", 5, 12, "A small group of followers in one city."), rate=1, focus=960, year="AD 30"),
    dict(vo=("S1", 19, 26, "Today, 2.3 _ billion people call themselves Christians."), rate=1, focus=740, year="TODAY"),
    dict(vo=("S2", 0, 14, "So how did a faith from one city reach almost every country in the world?"), rate=1.5, focus=960, year="AD 30"),
    dict(burst=(mmss("1:34.4"), mmss("1:52.0")), dur=2.4, focus=900, year=("AD 46", "AD 60"), fx="flight-1"),
    dict(vo=("S8", 0, 6, "Being a Christian could cost your life."), src=mmss("2:16.6"), rate=1.6, focus=760, year="AD 64"),
    dict(vo=("S11", 0, 7, "Then, in Rome, everything turned in two years."), src=mmss("3:00.4"), rate=2, focus=900, year="AD 312"),
    dict(vo=("S19", "Christianity", "Sweden.", "Christianity had reached China nearly two centuries before the first missionary reached Sweden."), src=mmss("5:09.0"), rate=2.8, focus=960, year="AD 781"),
    dict(burst=(mmss("6:03.6"), mmss("6:23.0")), dur=2.4, focus=960, year=("966", "1000"), fx="flight-2"),
    dict(vo=("S23", 0, 5, "Then, the church itself broke in two."), src=mmss("6:31.08") - 1.85, rate=1, focus=760, year="1054", hold=1.0, hit=("boom-1", 1.85)),
    dict(vo=("S25", 0, 3, "And then, the unthinkable."), src=mmss("6:50.0"), rate=3, focus=960, year="1453", hit=("boom-2", 0.95)),
    dict(vo=("S28", 0, 7, "In the Americas, the cross came with conquest."), src=mmss("7:51.0"), rate=3, focus=760, year="1521"),
    dict(vo=("S35", 0, 13, "But the most surprising story? In Korea, the faith arrived without missionaries at all."), src=mmss("10:01.1"), rate=2, focus=760, year="1784"),
    dict(burst=(mmss("9:34.9"), mmss("10:00.0")), dur=2.6, focus=1000, year=("1793", "1855"), fx="flight-3"),
    dict(vo=("S38", 0, 8, "From one city to almost every country on earth."), rate=1, focus=960, year="TODAY", hold=0.5),
    dict(end=True, src=mmss("10:58.0"), dur=170 / FPS, focus=960),
]

# ---- narration snippets ----
def load(line):
    with wave.open(os.path.join(ROOT, f"public/audio/vo/{line}.wav")) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    return sr, x


def rms_db(x, sr, a, b):
    seg = x[max(0, int(a * sr)) : max(int(a * sr) + 1, int(b * sr))]
    return 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)


def edges(line, i0, i1):
    sr, x = load(line)
    words = narr[line]["words"]
    if isinstance(i0, str):
        i0 = [w for w, _ in words].index(i0)
    if isinstance(i1, str):
        i1 = [w for w, _ in words].index(i1)
    t0 = max(0.0, words[i0][1])
    nxt = words[i1 + 1][1] if i1 + 1 < len(words) else len(x) / sr
    win = 0.01
    # start: the first 10 ms above -45 dBFS from 0.25 s before the word
    s = max(0.0, t0 - 0.25)
    while s < t0 + 0.3 and rms_db(x, sr, s, s + win) < -45:
        s += win
    start = max(0.0, s - 0.04)
    # end: the last 10 ms above -45 dBFS before the next word
    e = nxt - 0.02
    while e > words[i1][1] and rms_db(x, sr, e - win, e) < -45:
        e -= win
    end = min(nxt - 0.02, e + 0.08)
    return i0, i1, start, end


os.makedirs(OUT, exist_ok=True)
plan = []
t = 0.0
sfx = []
for k, s in enumerate(SEGMENTS):
    seg = dict(k=k, focus=s["focus"])
    if "vo" in s:
        line, a, b, cap = s["vo"]
        i0, i1, v0, v1 = edges(line, a, b)
        vo_len = v1 - v0
        dur = VO_LEAD + vo_len + TAIL + s.get("hold", 0)
        voname = f"vo-{k:02d}.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{v0:.3f}", "-t", f"{vo_len:.3f}", "-i", os.path.join(ROOT, f"public/audio/vo/{line}.wav"),
                        "-af", f"afade=t=in:d=0.025,afade=t=out:st={vo_len - 0.025:.3f}:d=0.025", os.path.join(OUT, voname)], check=True)
        tokens = cap.split(" ")
        words = narr[line]["words"][i0 : i1 + 1]
        assert len(tokens) == len(words), (line, tokens, [w for w, _ in words])
        caps = [dict(w=tok.replace(" ", " "), t=round(VO_LEAD + max(0.0, wt - v0), 3)) for tok, (_, wt) in zip(tokens, words) if tok != "_"]
        src = s.get("src", LS[line] + v0 - VO_LEAD * s["rate"])
        seg.update(kind="vo", line=line, vo=voname, vo_at=VO_LEAD, vo_len=round(vo_len, 3), caps=caps, src=src, rate=s["rate"], year=s["year"])
        if "hit" in s:
            sfx.append(dict(file=s["hit"][0], at=round(t + s["hit"][1], 3), vol=0.55))
    elif "burst" in s:
        a, b = s["burst"]
        dur = s["dur"]
        seg.update(kind="burst", src=a, rate=(b - a) / dur, year=s["year"])
        sfx.append(dict(file=s["fx"], at=round(max(0, t - 0.15), 3), vol=0.5))
    else:
        dur = s["dur"]
        seg.update(kind="end", src=s["src"], rate=1)
        sfx.append(dict(file="finale-hit", at=round(t, 3), vol=0.6))
    n = round(dur * FPS)
    seg.update(start=round(t * FPS), frames=n)
    plan.append(seg)
    t += n / FPS

TOTAL = sum(p["frames"] for p in plan)
print(f"total {TOTAL} frames = {TOTAL / FPS:.2f} s")
for p in plan:
    print(f"  {p['k']:2d} {p['kind']:5s} @{p['start'] / FPS:6.2f}s  {p['frames'] / FPS:5.2f}s  src {int(p['src'] // 60)}:{p['src'] % 60:05.2f} x{p['rate']:.2f}  {p.get('year', '')}")

# ---- the picture: one 1080x1920 clip per segment, then joined ----
parts = []
for p in plan:
    n = p["frames"]
    rate = p["rate"]
    src_len = n / FPS * rate + 0.5
    fx = min(max(p["focus"] - 720, 0), 1920 - 1440)
    blend = f"tmix=frames={min(4, int(rate))}," if rate >= 3 else ""
    vf = (
        f"[0:v]setpts=(PTS-STARTPTS)/{rate:.4f},{blend}fps={FPS},tpad=stop_mode=clone:stop_duration=2,trim=end_frame={n},setsar=1,split[a][b];"
        f"[a]scale=-2:1920,crop=1080:1920,boxblur=40:3,eq=brightness=-0.16:saturation=0.85[bg];"
        f"[b]crop=1440:1000:{fx}:0,scale=1080:750:flags=lanczos[fg];"
        f"[bg][fg]overlay=0:560,format=yuv420p[v]"
    )
    out = os.path.join(OUT, f"part-{p['k']:02d}.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{p['src']:.3f}", "-t", f"{src_len:.3f}", "-i", MASTER, "-filter_complex", vf, "-map", "[v]",
                    "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-an", out], check=True)
    parts.append(out)
with open(os.path.join(OUT, "parts.txt"), "w") as f:
    f.writelines(f"file '{x}'\n" for x in parts)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", os.path.join(OUT, "parts.txt"), "-c", "copy", os.path.join(OUT, "base.mp4")], check=True)
for x in parts:
    os.remove(x)
os.remove(os.path.join(OUT, "parts.txt"))

json.dump(dict(total=TOTAL, segments=plan, sfx=sfx), open(os.path.join(ROOT, "src/trailer.json"), "w"), indent=1)
print("wrote public/trailer/base.mp4 and src/trailer.json")
