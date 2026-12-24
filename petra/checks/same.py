# Every frame of one film against every frame of another (both shrunk), then their sound, sample by sample.
#   python checks/same.py NEW APPROVED [seconds]
import sys, subprocess, numpy as np
new, old = sys.argv[1:3]; lim = ["-t", sys.argv[3]] if len(sys.argv) > 3 else []
W, H = 270, 480
def film(p):
    return subprocess.Popen(["ffmpeg","-v","error","-i",p,*lim,"-an","-vf",f"scale={W}:{H}:flags=area,format=rgb24","-f","rawvideo","-"],stdout=subprocess.PIPE,bufsize=W*H*3*4)
a, b = film(new), film(old); n = 0; res = []; prev = None
while True:
    x, y = a.stdout.read(W*H*3), b.stdout.read(W*H*3)
    if len(x) < W*H*3 or len(y) < W*H*3:
        print("frames:", n, "| both films end together:", len(x) == len(y) == 0); break
    x = np.frombuffer(x, np.uint8).reshape(H, W, 3).astype(np.int16); y = np.frombuffer(y, np.uint8).reshape(H, W, 3).astype(np.int16)
    d = np.abs(x - y)
    # a missing or wrong word is a big difference in a small place: the worst 30x30 tile shows it
    t = d.mean(2)[:480, :270].reshape(16, 30, 9, 30).mean((1, 3))
    res.append((n, d.mean(), t.max(), np.abs(x.mean((0, 1)) - y.mean((0, 1))).max())); n += 1
r = np.array(res)
print("average difference: %.2f of 255 | worst frame %.2f (frame %d)" % (r[:, 1].mean(), r[:, 1].max(), r[r[:, 1].argmax(), 0]))
print("worst spot in any frame: %.1f (frame %d, %.2f s)" % (r[:, 2].max(), r[r[:, 2].argmax(), 0], r[r[:, 2].argmax(), 0] / 30))
print("largest colour shift: %.2f (frame %d)" % (r[:, 3].max(), r[r[:, 3].argmax(), 0]))
print("ten worst spots:", [(int(i), round(float(v), 1)) for i, _, v, _ in sorted(res, key=lambda q: -q[2])[:10]])
def sound(p):
    return np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",p,*lim,"-vn","-f","s16le","-ac","2","-ar","48000","-"],capture_output=True).stdout, np.int16).astype(np.int32)
p, q = sound(new), sound(old); m = min(len(p), len(q))
print("sound:", len(p) // 2, "and", len(q) // 2, "samples | largest difference:", int(np.abs(p[:m] - q[:m]).max()), "of 32768")
