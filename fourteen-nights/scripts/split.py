"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 60

GitHub's computers are not equally fast (up to two and a half times), and nobody can choose them. With about three pieces for each
of the 20 that may work at once, the fast ones simply take more of them.
"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# how long one picture of each scene takes, measured: only the proportions matter
EFFORT = dict(hook=2.8, change=4.7, sardis=2.7, croesus=3.3, river=3.0, coins=1.5, strike=2.0, more=2.1, oracle=2.1, toss=1.3, answer=1.3, attack=2.5, empire=2.2, own=2.4, gates=2.5, cliff=2.8,
              nobody=2.8, drop=3.7, down=4.2, picked=6.5, back=4.4, watch=6.6, path=4.6, fell=3.8, later=2.9, same=2.9, mistake=3.4, letter=2.9, book=2.3, wake=1.8, thief=3.7, read=4.5, dig=4.4, found=4.5,
              whose=1.7, like=2.1, eyes=5.5, remember=6.4)

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1]

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
