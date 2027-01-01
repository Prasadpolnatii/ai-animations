"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 60

GitHub's computers are not equally fast (up to two and a half times), and nobody can choose them. With about three pieces for each
of the 20 that may work at once, the fast ones simply take more of them.
"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# how long one picture of each scene takes, measured: only the proportions matter
EFFORT = dict(hook=6.5, gol=6.5, hit=7, notd=5.4, this1=6, most=6.5, six=6.5, span=7.5, three=8, lost=2.6, gone=1.7, nobody=1.7, then=1.9, y47=2, less=1.9, another=5.5, throws=5, into=5.5, something=5.5, breaks=7, scrolls=3, older=2.5, hunt=1.9, eleven=1.9, texts=2.4, cave4=3.7, thousands=3.7, onone=4, stands=5, notsix=5.1, four=6.7, changed=2, test=2.4, copying=2.4, differ=1.6, tiny=2, letter=2.2, spelling=2.2, aword=2.2, same=1.6, and2=8, threeor=8.4, every=3.8, boy=5.5, stone2=6, loose=5.9, falls=4.8, down=5, smaller=5.5, god=1.6, informative=1.3, again=3)

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1] + .35        # .35: what every picture costs, however simple it is

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
