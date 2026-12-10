"""Per-frame camera motion (zoom/pan/rotate) + overlay pop-in events.

Usage: python3 -I camera.py <video.mp4> <vis_json> <out_json>
Estimates a similarity transform between consecutive frames (ORB + RANSAC).
scale>1 = zoom in. Residual after compensation = new graphics appearing.
"""
import json
import sys

import cv2
import numpy as np

vid, vis_json, out = sys.argv[1:4]
cap = cv2.VideoCapture(vid)
fps = cap.get(cv2.CAP_PROP_FPS) or 30
orb = cv2.ORB_create(600)
bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
prev = pk = pd = None
per = []
while True:
    ok, fr = cap.read()
    if not ok:
        break
    g = cv2.cvtColor(cv2.resize(fr, (270, 480)), cv2.COLOR_BGR2GRAY)
    k, d = orb.detectAndCompute(g, None)
    s, tx, ty, rot, resid = 1.0, 0.0, 0.0, 0.0, 0.0
    if prev is not None and d is not None and pd is not None and len(k) > 20 and len(pk) > 20:
        m = bf.match(pd, d)
        if len(m) > 15:
            a = np.float32([pk[x.queryIdx].pt for x in m])
            b = np.float32([k[x.trainIdx].pt for x in m])
            M, inl = cv2.estimateAffinePartial2D(a, b, ransacReprojThreshold=2.0)
            if M is not None:
                s = float(np.hypot(M[0, 0], M[1, 0]))
                rot = float(np.degrees(np.arctan2(M[1, 0], M[0, 0])))
                tx, ty = float(M[0, 2]), float(M[1, 2])
                warped = cv2.warpAffine(prev, M, (270, 480))
                resid = float(np.mean(np.abs(warped.astype(np.int16) - g.astype(np.int16))[40:-40, 30:-30]))
    if prev is not None and resid == 0.0:
        resid = float(np.mean(np.abs(prev.astype(np.int16) - g.astype(np.int16))))
    per.append((s, tx, ty, rot, resid))
    prev, pk, pd = g, k, d
cap.release()
P = np.array(per)
n = len(P)
sc = P[:, 0]
# smooth 5 frames
ker = np.ones(5) / 5
lz = np.convolve(np.log(sc), ker, "same")  # log-zoom rate per frame
pan = np.convolve(np.hypot(P[:, 1], P[:, 2]), ker, "same")
res = P[:, 4]

def label(i):
    if abs(lz[i]) > 0.004:
        return "zoom_in" if lz[i] > 0 else "zoom_out"
    if pan[i] > 1.2:
        return "pan"
    return "hold"

labs = [label(i) for i in range(n)]
moves, st = [], 0
for i in range(1, n + 1):
    if i == n or labs[i] != labs[st]:
        if (i - st) >= 6 or not moves:  # >=200ms
            seg = slice(st, i)
            moves.append(dict(type=labs[st], start_ms=round(st * 1000 / fps), end_ms=round(i * 1000 / fps),
                              total_zoom=round(float(np.exp(np.sum(np.log(sc[seg])))), 2),
                              peak_zoom_rate_pct_per_frame=round(float(np.max(np.abs(lz[seg])) * 100), 2)))
        elif moves:
            moves[-1]["end_ms"] = round(i * 1000 / fps)
        st = i
# merge consecutive same-type
merged = []
for m in moves:
    if merged and merged[-1]["type"] == m["type"]:
        merged[-1]["end_ms"] = m["end_ms"]
        merged[-1]["total_zoom"] = round(merged[-1]["total_zoom"] * m["total_zoom"], 2)
    else:
        merged.append(m)
# pop-in events: residual spikes vs rolling median
events = []
for i in range(2, n):
    lo = max(0, i - 30)
    base = np.median(res[lo:i]) + 1e-3
    if res[i] > 8 and res[i] > base * 3.5 and (not events or i - events[-1]["f"] > 6):
        events.append(dict(f=i, ms=round(i * 1000 / fps), strength=round(float(res[i] / base), 1)))

tot = {t: 0 for t in ("zoom_in", "zoom_out", "pan", "hold")}
for m in merged:
    tot[m["type"]] += m["end_ms"] - m["start_ms"]
dur = n * 1000 / fps
v = json.load(open(vis_json))
hits = np.array(v["audio"]["hits_ms"] or [-99999])
ev_ms = np.array([e["ms"] for e in events]) if events else np.array([])
v["camera"] = dict(
    time_share={k: round(x / dur, 2) for k, x in tot.items()},
    moves_count=len(merged),
    moves_per_min=round(len(merged) / dur * 60000, 1),
    first_move=merged[0] if merged else None,
    hook_zoom_0_3s=round(float(np.exp(np.sum(np.log(sc[: int(3 * fps)])))), 2),
    moves=merged,
)
v["popins"] = dict(
    count=len(events), per_min=round(len(events) / dur * 60000, 1),
    on_audio_hit_100ms=round(float(np.mean([np.min(np.abs(hits - e)) <= 100 for e in ev_ms])), 2) if len(ev_ms) else 0,
    events=events,
)
json.dump(v, open(out, "w"), indent=1)
print(v["name"], v["camera"]["time_share"], "moves", len(merged), "popins", len(events), "hook_zoom", v["camera"]["hook_zoom_0_3s"])
