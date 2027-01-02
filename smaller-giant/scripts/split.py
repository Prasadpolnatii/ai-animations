"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 60

GitHub's computers are not equally fast (up to two and a half times), and nobody can choose them. With about three pieces for each
of the 20 that may work at once, the fast ones simply take more of them.
"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# how long one picture of each scene takes, measured: only the proportions matter
EFFORT = dict(hook=5.8, gol=5.1, hit=7, notd=7.3, this1=6.9, most=6.7, six=6.1, span=8, three=9.1, lost=3.7, gone=1.6, nobody=1.7, then=2, y47=2.3, less=2.3, another=4.1, throws=5.2, into=7.2, something=5.4, breaks=8.5, scrolls=3.9, older=1.8, hunt=2.7, eleven=2.1, texts=3, cave4=2.7, thousands=2.2, onone=2.3, stands=2.8, notsix=3.2, four=4.8, changed=1.8, test=2.1, copying=2.2, differ=1.5, tiny=2, letter=2.3, spelling=2.4, aword=2.5, same=2.6, and2=8.5, threeor=10.4, every=4.6, boy=7, stone2=6.4, loose=6.4, falls=5.1, down=5.8, smaller=6.9, god=1.2, informative=1.3, again=2.7)

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1] + .35        # .35: what every picture costs, however simple it is

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
