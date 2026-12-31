"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 60

GitHub's computers are not equally fast (up to two and a half times), and nobody can choose them. With about three pieces for each
of the 20 that may work at once, the fast ones simply take more of them.
"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# how long one picture of each scene takes, measured: only the proportions matter
EFFORT = dict(hook=4.1, threw=4.1, lands=4.5, oldest=7.4, nobody=6.1, stop=5.4, first=6.3, jars=7.3, empty=8, this1=10, inside=4.2, copy=6.7, pen=3.4, missing=3, gap=2.5, squeeze=2.5, name=2.5, dots=2.9, awe=2, rome=2.4, closes=5.3, dark=5, turns=3.6, falls=4, caliphs=4, crusaders=4, sultans=3.5, rule=2.6, gone=3, stays=4.1, until=8.4, now=8.7, scared=6.6, runs=10.3, treasure=6.4, leather=5, worthless=4.2, shoemaker=4.3, seven=2.1, paper=2.1, misc=2.2, four=3, dollars=3.3, older=1.6, same=1.4, line=2.3, beside=2.1, grass=1.8, flower=1.8, word=1.9, forever=1.9, informative=2, empires=4.9, came=4.4, stone=5, again=3.1)

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1] + .35        # .35: what every picture costs, however simple it is

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
