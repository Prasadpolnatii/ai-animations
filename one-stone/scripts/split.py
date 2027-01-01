"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 60

GitHub's computers are not equally fast (up to two and a half times), and nobody can choose them. With about three pieces for each
of the 20 that may work at once, the fast ones simply take more of them.
"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# how long one picture of each scene takes, measured: only the proportions matter
EFFORT = dict(hook=4.7, threw=4, lands=5, oldest=8, nobody=7.1, stop=6.6, first=7.1, jars=8.3, empty=9.1, this1=10.1, inside=4.4, copy=7.2, pen=3.2, missing=3, gap=2.2, squeeze=2.9, name=3.3, dots=3.1, awe=2.6, rome=2.4, closes=5.6, dark=5.2, turns=3.6, falls=4, caliphs=3.5, crusaders=3.3, sultans=3.7, rule=4.2, gone=4.1, stays=4.2, until=9.5, now=9.2, scared=5.8, runs=6.6, treasure=6.1, leather=4.9, worthless=3.5, shoemaker=4.1, seven=3.8, paper=2.4, misc=2.9, four=3.3, dollars=3.7, older=1.4, same=1.6, line=2.3, beside=2.1, grass=2, flower=2.1, word=1.9, forever=1.6, informative=1.5, empires=5.1, came=4.6, stone=5, again=4.2)

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1] + .35        # .35: what every picture costs, however simple it is

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
