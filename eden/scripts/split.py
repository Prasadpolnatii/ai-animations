"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 20"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# measured seconds for one finished 1080p picture of each scene on four cores (4K keeps about the same proportions)
EFFORT = dict(phone=11.4, rivers=9.7, karun=8.3, gone=6.8, space=5.1, dune=4.8, gold=6.4, mine=11.2, meet=7.2, sea=5.6, garden=27, gate=15, sword=18.6, page=6, open=10.5, way=8, end=10.4)

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1]

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
