# Does every picture move on? Finds films in which neighbouring pictures come in pairs (a film that really runs at half its speed),
# and single pictures that jump out of the row.      python checks/steps.py FILM
import subprocess, sys, numpy as np
W, H = 180, 320
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-an", "-vf", f"scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout, np.uint8).reshape(-1, W * H).astype(np.float32)
d = np.abs(np.diff(x, axis=0)).mean(1); n = len(d) // 2 * 2; pairs = d[:n].reshape(-1, 2); block = 15; bad = []
for b in range(0, len(pairs) - block, block):                       # half a second... fifteen pairs at a time
    p = pairs[b : b + block]; lo, hi = np.sort(np.median(p, 0)); (bad.append((b * 2 / 30, lo, hi)) if hi > 1.2 and lo < 0.35 * hi else None)
jump = [i + 1 for i in range(2, len(d) - 2) if d[i] > 25 and d[i + 1] > 25 and d[i] > 3 * max(d[i - 1], d[i + 2]) and np.abs(x[i + 2] - x[i]).mean() < 0.6 * d[i]]
print(len(x), "pictures | places where they come in pairs:", [f"{t:.1f} s" for t, *_ in bad][:12], "| single pictures that jump out:", [f"{j / 30:.2f} s" for j in jump][:12])
sys.exit(1 if bad or jump else 0)
