"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 60

GitHub's computers are not equally fast (up to two and a half times), and nobody can choose them. With about three pieces for each
of the 20 that may work at once, the fast ones simply take more of them.
"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# how long one picture of each scene takes, measured: only the proportions matter
EFFORT = dict(hook=10.1, drones=5.5, dive=4.5, wrong=3.4, moses=5.9, nebo=6.3, look=8.3, west=4.6, list=3.4, map=4.1, flight=4.5, gilead=4, manasseh=4.4, zoar=4, could=5.1, curve=4, yes=3.6, tenth=4.2, verse=4.7, saw=5, showed=5.2, whole=6, god=8.5, eyes=18.5, cross=6, dies=4.6, river=5.2, once=4.5, later=4, wake=8.4, beside=5.6, two=7.8, where=4.2, tabor=3.9, right=4.2, atlast=4.7, informative=4, next=3.5, closer=5)

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1]

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
