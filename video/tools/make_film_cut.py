"""Join the four section cuts into one film-length cut (src/v2/cuts/film.json) for the single-pass audio mix.

Each section is offset by its WHOLE-FRAME length (frames / 30), exactly as the video sections are stitched, so
every narration segment, pause and effect lands on the same frame as in its section. The picture is not built
from this file; it only drives tools/make_proof_audio.py (voice placement, ducking, pause lift, SFX).

usage (from video/): python3 tools/make_film_cut.py   -> prints the section offsets and the YouTube chapter list
"""
import json

SECTIONS = ["b0", "b1", "b2", "b3"]
FPS = 30
film = {"id": "film", "fps": FPS, "segments": [], "pauses": [], "sfx": [], "music": [], "sections": []}
off = 0.0
for k in SECTIONS:
    c = json.load(open(f"src/v2/cuts/{k}.json"))
    frames = round(c["duration"] * FPS)
    film["sections"].append({"id": k, "at": round(off, 4), "frames": frames})
    film["segments"] += [{"master": s["master"], "at": round(s["at"] + off, 4)} for s in c["segments"]]
    film["pauses"] += [[round(a + off, 4), round(b + off, 4)] for a, b in c["pauses"]]
    film["sfx"] += [[round(r[0] + off, 4)] + r[1:] for r in c["sfx"]]
    off += frames / FPS
# no texture twice in a row across the section joins either
POOL = ["tx_parchment", "tx_scroll", "tx_stone", "tx_air", "tx_wood", "tx_stylus", "tx_linen"]
prev = None
for r in film["sfx"]:
    if r[1] in POOL:
        if r[1] == prev:
            r[1] = POOL[(POOL.index(r[1]) + 3) % len(POOL)]
        prev = r[1]
film["duration"] = round(off, 4)
film["frames"] = sum(s["frames"] for s in film["sections"])
json.dump(film, open("src/v2/cuts/film.json", "w"), indent=1, ensure_ascii=False)
print(json.dumps({"sections": film["sections"], "duration_s": film["duration"], "frames": film["frames"]}))
