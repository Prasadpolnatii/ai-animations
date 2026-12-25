"""Cut the film into pieces that take about equally long to draw, for as many computers.    python3 scripts/split.py 20"""
import json, pathlib, sys

S = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text()); M, FPS, N = S["marks"], S["fps"], round(S["duration"] * S["fps"])
# measured seconds for one picture of each scene at 1080x1920 on four cores; plus the words and the video, about the same everywhere
EFFORT = dict(march=7, map=4.6, ram=4.6, next=4.2, king=6.2, spring=6, glass=4.5, voice=10.5, flood=10.5, fill=8.1, ring=4.3, pray=5.8, night=4.5, morning=6, home=3.8, prism=4.3, today=8.4, pool=7.1, end=4.2); WORDS = 0.6

def effort(frame):
    return max((M[k], v) for k, v in EFFORT.items() if M[k] <= frame / FPS + 1e-4)[1] + WORDS

pieces = int(sys.argv[1]); cost = [effort(f) for f in range(N)]; share = sum(cost) / pieces; cuts, run = [0], 0.0
for f, c in enumerate(cost):
    run += c
    if run >= share * len(cuts) and len(cuts) < pieces: cuts.append(f + 1)
print(json.dumps([{"n": f"{i:02d}", "from": a, "to": b - 1} for i, (a, b) in enumerate(zip(cuts, cuts[1:] + [N]))]))
