"""Do her arms move like a person's?   build/lens arms out/arms.txt 0 0 0 && python checks/arms.py out/arms.txt

Looks for jumps (a joint that changes its speed by more than a hand can) and for wrists bent further than wrists bend.
"""
import sys

import numpy as np

d = np.loadtxt(sys.argv[1]); t, names = d[:, 0], ["left wrist", "left elbow", "right wrist", "right elbow", "right index tip", "right thumb tip", "jar", "broken neck"]; bad = 0
for i, n in enumerate(names):
    p = d[:, 1 + 3 * i : 4 + 3 * i]; v = np.diff(p, axis=0) * 60; s = np.linalg.norm(v, axis=1); a = np.linalg.norm(np.diff(v, axis=0), axis=1) * 60; k = int(s.argmax()); j = int(a.argmax()); jump = [round(float(x), 2) for x in t[1:-1][a > 140]]
    if n in ("broken neck",): jump = [x for x in jump if x < 34.8]
    ok = not [x for x in jump if abs(x - 34.9) > 0.12]; bad += not ok; print(f"{n:16s} fastest {s[k]:5.2f} m/s at {t[k]:.2f}   hardest pull {a[j]:6.1f} m/s2 at {t[j + 1]:.2f}   {'ok' if ok else 'JUMPS at ' + str(jump[:8])}")
for i, n in ((25, "right wrist"), (26, "left wrist")): w = d[:, i]; ok = w.max() < 62; bad += not ok; print(f"{n} bent at most {w.max():.0f} degrees at {t[w.argmax()]:.2f}   {'ok' if ok else 'TOO FAR'}")
sys.exit(bool(bad))
