"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 60

GitHub's computers are not equally fast (up to two and a half times), and nobody can choose them. With about three pieces for each
of the 20 that may work at once, the fast ones simply take more of them.
"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# measured seconds for one picture of each scene on four cores: only the proportions matter
EFFORT = dict(dust=0.9, fall=0.8, lake=1.0, disc=0.8, turn=0.8, lights=1.1, glint=1.9, sand=1.5, moon=1.2, sea=1.6, canyon=2.3, hail=1.5, stop=1.7, night=1.2, glory=1.4, garden=1.6, sleep=1.6, torches=1.2, noon=0.8, dark=0.7, align=0.4, ring=0.5, tomb=2.0, roll=1.9, steps=1.8, dawn=0.5, world=0.8, look=0.8)
EFFORT["print"] = 1.0

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1]

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
