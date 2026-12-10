"""Frame-level visual + 10ms audio analysis for reference reels.

Usage: python3 -I analyze.py <video.mp4> <wav16k> <out_dir>
Writes <name>.json (metrics) and <name>_shots.jpg / <name>_hook.jpg contact sheets.
"""
import json
import os
import sys

import cv2
import librosa
import numpy as np

vid, wav, out = sys.argv[1], sys.argv[2], sys.argv[3]
name = os.path.splitext(os.path.basename(vid))[0]

# ---------------- VISUAL (every frame) ----------------
cap = cv2.VideoCapture(vid)
fps = cap.get(cv2.CAP_PROP_FPS) or 30
prev_hist = prev_small = None
rows = []  # per frame
frames_small = []
i = 0
while True:
    ok, fr = cap.read()
    if not ok:
        break
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV)
    hist = cv2.calcHist([hsv], [0, 1], None, [32, 16], [0, 180, 0, 256])
    cv2.normalize(hist, hist)
    small = cv2.resize(cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY), (72, 128)).astype(np.float32)
    hd = 0.0 if prev_hist is None else cv2.compareHist(prev_hist, hist, cv2.HISTCMP_BHATTACHARYYA)
    motion = 0.0 if prev_small is None else float(np.mean(np.abs(small - prev_small)))
    # zoom/scale cue: change in edge density centre vs border
    edges = cv2.Canny(cv2.resize(fr, (180, 320)), 80, 160)
    rows.append(dict(
        f=i, ms=round(i * 1000 / fps),
        luma=float(hsv[..., 2].mean()), sat=float(hsv[..., 1].mean()),
        hdiff=float(hd), motion=motion,
        edge=float(edges.mean() / 255),
        # text-ish: high-contrast edges in lower-centre caption band
        cap_band=float(edges[150:260, 20:160].mean() / 255),
    ))
    frames_small.append(cv2.resize(fr, (144, 256)))
    prev_hist, prev_small = hist, small
    i += 1
cap.release()
n = len(rows)
dur = n / fps

hd = np.array([r["hdiff"] for r in rows])
mo = np.array([r["motion"] for r in rows])
# adaptive cut threshold: hard cut = histogram jump well above local median
cuts = [0]
for k in range(1, n):
    lo, hi = max(0, k - 15), min(n, k + 15)
    local = np.median(hd[lo:hi])
    if (hd[k] > 0.35 and hd[k] > local * 3) or (hd[k] > 0.22 and mo[k] > 25 and hd[k] > local * 4):
        if k - cuts[-1] >= 4:  # ignore <133ms flicker double-hits
            cuts.append(k)
shots = []
for a, b in zip(cuts, cuts[1:] + [n]):
    seg = rows[a:b]
    mid = frames_small[(a + b) // 2]
    px = mid.reshape(-1, 3).astype(np.float32)
    _, lab, cen = cv2.kmeans(px, 3, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 10, 1.0), 2, cv2.KMEANS_PP_CENTERS)
    cnt = np.bincount(lab.flatten(), minlength=3)
    pal = ["#%02x%02x%02x" % tuple(int(c) for c in cen[j][::-1]) for j in np.argsort(-cnt)]
    shots.append(dict(
        start_ms=round(a * 1000 / fps), end_ms=round(b * 1000 / fps),
        dur_ms=round((b - a) * 1000 / fps),
        motion=round(float(np.mean([r["motion"] for r in seg])), 2),
        luma=round(float(np.mean([r["luma"] for r in seg])), 1),
        sat=round(float(np.mean([r["sat"] for r in seg])), 1),
        palette=pal,
    ))

# ---------------- AUDIO (10 ms hop) ----------------
y, sr = librosa.load(wav, sr=16000, mono=True)
hop = 160  # 10 ms
rms = librosa.feature.rms(y=y, hop_length=hop)[0]
rms_db = librosa.amplitude_to_db(rms, ref=np.max)
onset_env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
onsets = librosa.onset.onset_detect(onset_envelope=onset_env, sr=sr, hop_length=hop, units="time")
tempo, beats = librosa.beat.beat_track(onset_envelope=onset_env, sr=sr, hop_length=hop, units="time")
tempo = float(np.atleast_1d(tempo)[0])
cent = librosa.feature.spectral_centroid(y=y, sr=sr, hop_length=hop)[0]
flat = librosa.feature.spectral_flatness(y=y, hop_length=hop)[0]
# silence gaps >= 250ms (dramatic pauses)
silent = rms_db < -40
gaps, s = [], None
for k, v in enumerate(silent):
    if v and s is None:
        s = k
    if (not v or k == len(silent) - 1) and s is not None:
        if (k - s) * 10 >= 250:
            gaps.append([s * 10, k * 10])
        s = None
# loudness curve per 500ms for the energy arc
seg = 50
arc = [round(float(np.mean(rms_db[j:j + seg])), 1) for j in range(0, len(rms_db), seg)]
# big audio hits (impacts / whooshes): onset strength peaks > 3 sd
thr = onset_env.mean() + 3 * onset_env.std()
hits = [round(k * 10) for k in range(1, len(onset_env) - 1)
        if onset_env[k] > thr and onset_env[k] >= onset_env[k - 1] and onset_env[k] >= onset_env[k + 1]]

# ---------------- CUT/BEAT SYNC ----------------
cut_ms = np.array([sh["start_ms"] for sh in shots[1:]])
def near(ref_ms, tol):
    if len(cut_ms) == 0 or len(ref_ms) == 0:
        return 0.0
    ref = np.array(ref_ms)
    return float(np.mean([np.min(np.abs(ref - c)) <= tol for c in cut_ms]))
sync = dict(
    cuts_on_onset_70ms=round(near(onsets * 1000, 70), 2),
    cuts_on_beat_70ms=round(near(beats * 1000, 70), 2),
    cuts_on_hit_100ms=round(near(hits, 100), 2),
)

d_ms = [sh["dur_ms"] for sh in shots]
first3 = [sh for sh in shots if sh["start_ms"] < 3000]
result = dict(
    name=name, duration_s=round(dur, 2), fps=fps, frames=n,
    shots_count=len(shots),
    cuts_per_min=round((len(shots) - 1) / dur * 60, 1),
    shot_ms=dict(median=int(np.median(d_ms)), mean=int(np.mean(d_ms)), min=int(min(d_ms)), max=int(max(d_ms))),
    cuts_first_3s=len(first3) - 1,
    first_cut_ms=shots[1]["start_ms"] if len(shots) > 1 else None,
    visual=dict(
        luma_mean=round(float(np.mean([r["luma"] for r in rows])), 1),
        sat_mean=round(float(np.mean([r["sat"] for r in rows])), 1),
        motion_mean=round(float(mo.mean()), 2),
        motion_first3s=round(float(mo[: int(3 * fps)].mean()), 2),
        caption_band_mean=round(float(np.mean([r["cap_band"] for r in rows])), 3),
    ),
    audio=dict(
        tempo_bpm=round(tempo, 1), onsets=len(onsets), onsets_per_s=round(len(onsets) / dur, 2),
        hits_ms=hits, silence_gaps_ms=gaps,
        centroid_hz=int(np.mean(cent)), flatness=round(float(np.mean(flat)), 4),
        loudness_arc_db_per_500ms=arc,
        loud_first3s_db=round(float(np.mean(rms_db[:300])), 1),
    ),
    sync=sync,
    shots=shots,
)
with open(os.path.join(out, name + ".json"), "w") as fh:
    json.dump(result, fh, indent=1)

# ---------------- CONTACT SHEETS ----------------
def sheet(imgs, labels, cols, path):
    if not imgs:
        return
    h, w = imgs[0].shape[:2]
    rws = (len(imgs) + cols - 1) // cols
    canvas = np.zeros((rws * (h + 18), cols * w, 3), np.uint8)
    for k, (im, lb) in enumerate(zip(imgs, labels)):
        r, c = divmod(k, cols)
        canvas[r * (h + 18) + 18: r * (h + 18) + 18 + h, c * w: c * w + w] = im
        cv2.putText(canvas, lb, (c * w + 3, r * (h + 18) + 13), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 255, 255), 1)
    cv2.imwrite(path, canvas, [cv2.IMWRITE_JPEG_QUALITY, 80])

# one frame per shot (shot start + 3 frames to skip transition blur), capped at 40
sel = shots[:40]
sheet([frames_small[min(n - 1, int(sh["start_ms"] * fps / 1000) + 3)] for sh in sel],
      [f'{sh["start_ms"]/1000:.2f}s' for sh in sel], 10, os.path.join(out, name + "_shots.jpg"))
# hook: first 3s every 250ms
idx = [int(t * fps / 1000) for t in range(0, 3000, 250) if int(t * fps / 1000) < n]
sheet([frames_small[k] for k in idx], [f"{k*1000/fps/1000:.2f}s" for k in idx], 12, os.path.join(out, name + "_hook.jpg"))
print(name, len(shots), "shots", round(dur, 1), "s", sync)
