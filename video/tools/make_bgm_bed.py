"""Build the film's music bed from the 12 bespoke tracks in audio/bgm/: in order, never looped, 3 s equal-power
crossfades, each track loudness-matched, crossfades placed on chapter turns (inside the 3 s picture-only pause)
wherever the track lengths allow it.

The bed is laid out once in FILM time (opening + batch 1 + batch 2 + batch 3 back to back, exactly as they will be
stitched) and then sliced per batch, so the review copies hear exactly what the final master will. The old proof
keeps its own two-track bed.

Writes audio/bgm/beds/{proof,b0,b1,b2,b3}.wav (48 kHz stereo float, exact batch length), film.wav (the whole
film) and cue_sheet.md (every track's in/out in film and batch time).

usage (from video/): python3 tools/make_bgm_bed.py
"""
import json
import os
import subprocess
import tempfile

import numpy as np
import pyloudnorm as pyln
import soundfile as sf

SR = 48000
XF = 3.0
SRC = "../audio/bgm"
OUT = "../audio/bgm/beds"
os.makedirs(OUT, exist_ok=True)
meter = pyln.Meter(SR)

def load(name):
    tmp = tempfile.NamedTemporaryFile(suffix=".wav", delete=False).name
    # -map 0:a: the WAVs carry cover art as a video stream
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{SRC}/{name}.wav", "-map", "0:a:0", "-ac", "2", "-ar", str(SR), "-c:a", "pcm_f32le", tmp], check=True)
    x, _ = sf.read(tmp, dtype="float64")
    os.remove(tmp)
    return x * 10 ** ((-20.0 - meter.integrated_loudness(x)) / 20)  # every track to -20 LUFS before the bed level is set

BATCHES = ("b0", "b1", "b2", "b3")
cut = {k: json.load(open(f"src/v2/cuts/{k}.json")) for k in BATCHES}
off, acc = {}, 0.0
for k in BATCHES:
    off[k] = acc
    acc += round(cut[k]["duration"] * 30) / 30  # whole frames, exactly as the video sections are stitched
FILM = acc
turn = lambda b, i: off[b] + cut[b]["pauses"][i][0]  # chapter turn = start of its picture-only pause

T = {n: load(n) for n in [
    "Phrygian Desert Drone", "Ancient Discovery Underscore",
    "Shadowy Ancient Tension", "Underground Preparation", "Brooding Duduk and Ostinato",
    "Cold Dawn Investigation", "Ancient Blessing Uncovered", "Bittersweet Near East Cello",
    "Return from Exile", "Qumran Scrolls Wonder", "First Century Gravity", "Timeless Prestige Finale"]}
D = {n: len(x) / SR for n, x in T.items()}

# ── the schedule: (track, film start, film end); a track enters at its start (3 s fade-in) and the one before it
#    fades out across the same 3 s, so every transition is a 3 s crossfade.
S = []
# Opening: the Phrygian drone from the first frame of the cold open; Ancient Discovery enters on the Ch. 1 turn
# (its picture-only pause) and carries on into the first ~20 s of Ch. 2.
ad0 = turn("b0", 1)
S.append(("Phrygian Desert Drone", 0.0, ad0 + XF, 0.0))
# Ch. 2–5: three tracks are 20 s shorter than the batch, so they run back to back and end exactly on the Ch. 6
# turn; Ancient Discovery (already playing through Ch. 1) carries the first 20 s of Ch. 2.
end = turn("b2", 0)
chain = []
for n in ["Brooding Duduk and Ostinato", "Underground Preparation", "Shadowy Ancient Tension"]:
    chain.append((n, end - D[n], end))
    end = end - D[n] + XF
S.append(("Ancient Discovery Underscore", ad0, chain[-1][1] + XF, 0.0))  # (name, start, end, offset into track)
assert ad0 + D["Ancient Discovery Underscore"] >= chain[-1][1] + XF, "Ancient Discovery runs out before Shadowy enters"
S += [(n, a, b, 0.0) for n, a, b in reversed(chain)]
# Ch. 6–9: Cold Dawn on the Ch. 6 turn, Ancient Blessing on the Ch. 7 turn, then the cello to its natural end,
# which lands on the Ch. 10 turn.
cd0, ab0 = turn("b2", 0), turn("b2", 1)
S.append(("Cold Dawn Investigation", cd0, ab0 + XF, 0.0))
S.append(("Ancient Blessing Uncovered", ab0, ab0 + D["Ancient Blessing Uncovered"], 0.0))
c0 = ab0 + D["Ancient Blessing Uncovered"] - XF
S.append(("Bittersweet Near East Cello", c0, min(c0 + D["Bittersweet Near East Cello"], turn("b3", 0) + XF), 0.0))
# Ch. 10–Outro: Return from Exile on the Ch. 10 turn; the Finale is end-aligned so its own ending closes the film
# (it carries the last ~3 min); First Century Gravity and Qumran chain back from it.
fin0 = FILM - D["Timeless Prestige Finale"]
g0 = fin0 + XF - D["First Century Gravity"]
q0 = g0 + XF - D["Qumran Scrolls Wonder"]
S.append(("Return from Exile", turn("b3", 0), q0 + XF, 0.0))
S.append(("Qumran Scrolls Wonder", q0, g0 + XF, 0.0))
S.append(("First Century Gravity", g0, fin0 + XF, 0.0))
S.append(("Timeless Prestige Finale", fin0, FILM, 0.0))

# ── render the film bed
F0 = 0.0
n_all = int(round((FILM - F0) * SR))
bed = np.zeros((n_all, 2))
xf = int(XF * SR)
up = np.sin(np.linspace(0, np.pi / 2, xf))[:, None]
for i, (n, a, b, o) in enumerate(S):
    x = T[n][int(round(o * SR)):]
    seg = x[: int(round((b - a) * SR))].copy()
    if i > 0 and o == 0.0:
        seg[:xf] *= up
    if i < len(S) - 1 and b < a + D[n] - o - 0.01:  # cut short by the next track: fade out across the crossfade
        seg[-xf:] *= up[::-1]
    j = int(round((a - F0) * SR))
    bed[j:j + len(seg)] += seg[: n_all - j]
sf.write(f"{OUT}/film.wav", bed.astype(np.float32), SR, subtype="FLOAT")

for k in BATCHES:
    a = int(round((off[k] - F0) * SR))
    n = int(round(cut[k]["duration"] * 30) / 30 * SR)
    sf.write(f"{OUT}/{k}.wav", bed[a:a + n].astype(np.float32), SR, subtype="FLOAT")

# ── proof: cold open on the Phrygian drone, Ancient Discovery from the Ch. 1 turn (its pause)
P = json.load(open("src/v2/proofCut.json"))
pn = int(P["duration"] * SR)
pt = P["segments"][1]["at"] - 3.0
pb = np.zeros((pn, 2))
ph = T["Phrygian Desert Drone"][: int((pt + XF) * SR)].copy()
ph[-xf:] *= up[::-1]
pb[: len(ph)] += ph
ad = T["Ancient Discovery Underscore"][: pn - int(pt * SR)].copy()
ad[:xf] *= up
pb[int(pt * SR):int(pt * SR) + len(ad)] += ad
sf.write(f"{OUT}/proof.wav", pb.astype(np.float32), SR, subtype="FLOAT")

# ── cue sheet
def where(t):
    for k in reversed(BATCHES):
        if t >= off[k] - 1e-6:
            return f"{k} {t - off[k]:7.2f}"
mmss = lambda t: f"{int(t // 60):02d}:{t % 60:05.2f}"
lines = ["# Music bed cue sheet", "", f"Film time starts at the first frame of the cold open. 3 s equal-power crossfades; every track normalised to -20 LUFS before the bed level is set (−18.5 LU re voice after ducking, in the mix).", "",
         "| # | Track | length | in (film) | in (batch) | out (film) | used | note |", "|---|---|---|---|---|---|---|---|"]
for i, (n, a, b, o) in enumerate(S):
    used = b - a
    note = "starts " + (f"{o:.1f} s in" if o else "at top") + ("; natural end" if b >= a + D[n] - o - 0.01 else f"; fades out {D[n] - o - used:.1f} s before its end")
    lines.append(f"| {i + 1} | {n} | {D[n]:.2f} s | {mmss(max(a, F0))} | {where(a)} | {mmss(b)} | {used:.1f} s | {note} |")
lines += ["", "Picture-only pauses (film): " + ", ".join(f"{k}#{j}: {mmss(turn(k, j))}" for k in BATCHES for j in range(len(cut[k]["pauses"]))),
          "", "Proof bed: Phrygian Desert Drone from 0:00, crossfade into Ancient Discovery Underscore on the Ch. 1 turn " + f"({pt:.1f} s)."]
open(f"{OUT}/cue_sheet.md", "w").write("\n".join(lines) + "\n")
print("\n".join(lines))
print(json.dumps({"film_s": round(FILM, 3), "tracks": {n: round(d, 3) for n, d in D.items()}}))
