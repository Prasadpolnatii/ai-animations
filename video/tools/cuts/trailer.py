"""Vertical trailer (1080x1920, Shorts / Reels): eight narration lines from the film, each over the real photo or
reconstruction plate it is about, word-by-word captions, one music track, and an end card.

usage (from video/): python3 tools/cuts/trailer.py   -> src/v2/cuts/trailer.json (picture + audio cut)
"""
import json
import re

W = json.load(open("../audio/master/words.json"))
W = W["words"] if isinstance(W, dict) else W
GAP, LEAD, END = 0.32, 0.35, 5.0

# (master in, master out, [(from-word-index-in-line, visual)], caption keywords shown in red)
LINES = [
    (14.00, 21.30, [(0, ("plate", "S01_night_fire", "50% 50%")), (3, ("plate", "S02_water_crack", "45% 50%")), (10, ("photo", "mesha_detail", "40% 50%"))], {"cracks", "shatters"}),
    (48.80, 56.75, [(0, ("photo", "mesha_full", "50% 30%")), (10, ("photo", "mesha_detail", "60% 45%"))], {"enemy", "king"}),
    (82.05, 88.30, [(0, ("photo", "lachish_relief_a", "35% 50%")), (4, ("plate", "S25_babylon_march", "40% 50%")), (9, ("plate", "S42_crosses_jerusalem", "62% 50%"))], {"invaded", "deported", "executed"}),
    (446.15, 449.35, [(0, ("photo", "teldan_stele", "50% 45%"))], {"david"}),
    (803.40, 805.30, [(0, ("plate", "S19_jerusalem_caged", "50% 50%"))], {"cage"}),
    (1553.30, 1557.70, [(0, ("photo", "pilate", "58% 40%"))], {"pilatus", "judaea"}),
    (1229.35, 1231.80, [(0, ("photo", "jehoiachin", "68% 50%"))], {"grocery", "receipts"}),
    (115.80, 123.05, [(0, ("photo", "heel", "50% 45%")), (9, ("plate", "S43_givat_hamivtar_1968", "45% 50%"))], {"heel", "bone", "roman", "nail"}),
]
DISPLAY = {"1869": "1869", "beit": "Beit", "david": "David", "israel's": "Israel's", "israel": "Israel", "judaea": "Judaea", "judah's": "Judah's",
           "pontius": "Pontius", "pilatus": "Pilatus", "roman": "Roman", "it's": "it's", "isn't": "isn't"}

segments, shots, words, t = [], [], [], LEAD
for m0, m1, vis, hot in LINES:
    lw = [w for w in W if m0 <= w["t0"] < m1]
    segments.append({"master": [m0, m1], "at": round(t, 3)})
    for k, (wi, v) in enumerate(vis):
        start = t if k == 0 else t + (lw[wi]["t0"] - m0) - 0.15
        shots.append({"t": round(start, 3), "kind": v[0], "id": v[1], "pos": v[2]})
    for w in lw:
        txt = DISPLAY.get(w["w"], w["w"])
        words.append({"t0": round(t + w["t0"] - m0, 3), "t1": round(t + min(w["t1"], m1) - m0, 3), "w": txt, "hot": w["w"] in hot})
    t += (m1 - m0) + GAP
end_at = round(t - GAP + 0.25, 3)
shots.append({"t": end_at, "kind": "end"})
dur = round(end_at + END, 3)
for i, s in enumerate(shots):
    s["end"] = shots[i + 1]["t"] if i + 1 < len(shots) else dur

# caption groups: 2-4 words, break after punctuation-ish pauses (> 0.28 s) or 4 words
groups, cur = [], []
for i, w in enumerate(words):
    cur.append(w)
    nxt = words[i + 1] if i + 1 < len(words) else None
    if not nxt or len(cur) >= 4 or nxt["t0"] - w["t1"] > 0.3:
        groups.append({"t0": cur[0]["t0"], "t1": (nxt["t0"] if nxt and nxt["t0"] - cur[-1]["t1"] < 0.6 else cur[-1]["t1"] + 0.3), "words": cur})
        cur = []

# fold one-word groups into the group before when they follow straight on
merged = []
for g in groups:
    if merged and len(g["words"]) == 1 and len(merged[-1]["words"]) <= 3 and g["t0"] - merged[-1]["words"][-1]["t1"] < 0.3:
        merged[-1]["words"] += g["words"]; merged[-1]["t1"] = g["t1"]
    else:
        merged.append(g)
groups = merged

sfx = [[0.05, "boom", -10], [shots[2]["t"], "tx_stone", -14], [end_at + 0.05, "boom", -9], [end_at + 0.3, "tx_air", -15, 2.2],
       [round(end_at + 64 / 30, 3), "click", -9]]  # Trailer.tsx CLICK_F
cut = {"id": "trailer", "fps": 30, "width": 1080, "height": 1920, "duration": dur, "segments": segments, "pauses": [[end_at, dur]],
       "shots": shots, "captions": groups, "sfx": sfx, "music": [], "end": {"at": end_at}}
json.dump(cut, open("src/v2/cuts/trailer.json", "w"), indent=1, ensure_ascii=False)
print(f"trailer: {dur:.1f} s, {len(shots)} shots, {len(groups)} caption groups")
