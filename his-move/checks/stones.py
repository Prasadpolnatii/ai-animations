# Is every title stone there? Compares the finished pictures with the words layer drawn on its own, half size:
#   npx remotion render src/index.ts Words REF --sequence --image-format=png --scale=0.5 --muted
#   python checks/stones.py REF PIECE.mp4 ...        # a piece is named after its first picture (00470.mp4); a whole film starts at 0
import cv2, glob, os, re, subprocess, sys, numpy as np
W, H = 540, 960; ref = sorted(glob.glob(sys.argv[1] + "/element-*.png")); broken = 0
for name in sys.argv[2:]:
    m = re.fullmatch(r"(\d{5})\.mp4", os.path.basename(name)); f = int(m[1]) if m else 0
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-threads", "2", "-i", name, "-an", "-vf", f"scale={W}:{H}:flags=area,format=bgr24", "-f", "rawvideo", "-"], stdout=subprocess.PIPE); bad = []; worst = first = f; most = 0
    while len(b := p.stdout.read(W * H * 3)) == W * H * 3:
        r = cv2.imread(ref[f], -1).astype(np.int16); solid = r[..., 3] >= 250                                      # only where the words cover the picture completely
        off = ((np.abs(np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.int16) - r[..., :3]).max(2) > 70) & solid).astype(np.uint8)
        n = int(cv2.erode(off, np.ones((5, 5), np.uint8)).sum()); (worst, most) = (f, n) if n > most else (worst, most)      # the edges of letters always differ a little: only real holes count
        if n > 25: bad.append(f)
        f += 1
    broken += bool(bad); print(os.path.basename(name), f - first, "pictures |", "stones missing in " + str(bad[:20]) if bad else "all stones there", f"| largest hole {most} points, picture {worst}", flush=True)
sys.exit(1 if broken else 0)
