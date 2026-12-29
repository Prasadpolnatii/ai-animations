"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 60

GitHub's computers are not equally fast (up to two and a half times), and nobody can choose them. With about three pieces for each
of the 20 that may work at once, the fast ones simply take more of them.
"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# how long one picture of each scene takes, measured: only the proportions matter
EFFORT = dict(hook=13, photo=11.5, ship=9.6, here=7.6, nights=8.3, bible=4.4, sailor=4.8, maths=4.2, people=9.2, paul=7.0, wind=13, name=10.7, nowhere=10.6, mistake=11, tunisia=12, stone=6.0, compass=6.0, dark=9.0,
              cargo=9.5, hope=7.5, desk=5.2, far=6.5, answer=14, thirteen=14, hour=14, minutes=14.5, land=14.9, fourteenth=15.3, felt=13.0, depth=12.0, twenty=7.0, fifteen=6.5, malta=7.0, anchors=6.5, pray=13.0, dawn=9.0,
              broke=9.2, survived=11, all=14.0, host=13.5, strange=13.8, marble=5.0, wind2=7.5, time2=9.0, depth2=8.0, title2=5.5, check=12.6, writer=8.0, they=6.0, we=6.4, wrote=5.6, informative=9.5)

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1]

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
