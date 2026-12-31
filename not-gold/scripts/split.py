"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 60

GitHub's computers are not equally fast (up to two and a half times), and nobody can choose them. With about three pieces for each
of the 20 that may work at once, the fast ones simply take more of them.
"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# how long one picture of each scene takes, measured: only the proportions matter
EFFORT = dict(hook=1.23, shines=1.44, stolen=1.08, signed=1.09, king=1.74, tonnes=1.81, hall=2.12, forest=1.38, died=1.61, fifth=1.22, army=1.16, chariots=1.52, shishak=1.28, shoshenq=1.11, wall=1.10, karnak=1.05, ropes=1.43, men=1.49, place=1.40, read=1.55, map=1.49, gibeon=0.95, bethshean=1.13, taanach=0.9, megiddo=0.95, stone=1.1, name=1.25, missing=0.8, prize=0.8, jerusalem=0.88, why=0.85, paid=1.4, took=1.6, even=2.07, still=1.25, gone=1.23, where=0.5, nobody=0.5, bracelet=0.64, inside=1.22, newking=0.85, made=0.89, bronze=0.7, walk=1.7, guards=1.9, away=1.03, same1=1.7, same2=2.12, nogold=1.12, began=1.1, strong=1.25, left=1.55, lost=1.93, people=1.65, heart=1.86, informative=2.12, again=1.3, look=1.41)

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1] + .27        # .27: what every picture costs, however simple it is

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
