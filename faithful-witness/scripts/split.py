"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 60

GitHub's computers are not equally fast (up to two and a half times), and nobody can choose them. With about three pieces for each
of the 20 that may work at once, the fast ones simply take more of them.
"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# measured seconds for one picture of each scene on four cores: only the proportions matter
EFFORT = dict(dust=1.0, fall=0.9, lake=2.2, disc=0.6, turn=0.6, lights=0.7, sand=1.4, moon=1.4, sea=1.4, canyon=1.8, hail=2.4, stop=2.8, night=1.5, glory=1.8, garden=2.0, sleep=2.4, torches=1.6, noon=0.8, dark=0.9, align=0.5, ring=0.5, tomb=1.8, roll=2.0, steps=2.0, dawn=0.5, world=0.6, look=0.9)
EFFORT["print"] = 1.1

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1]

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
