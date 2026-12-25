"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 20"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# measured seconds for one finished 4K picture of each scene on a GitHub computer (1080p keeps about the same proportions)
EFFORT = dict(march=11.5, map=6.5, ram=7, next=8, king=9, spring=8.5, glass=6.7, voice=15, flood=12.5, fill=10, ring=7, pray=11, night=7, morning=11.5, home=9.5, prism=8.5, today=10.5, pool=11.7, end=6.5)

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1]

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
