"""Undo a fixed semi-transparent white overlay (the corner sparkle) by
estimating its per-pixel alpha from flat-background frames, then inverting
I = a*W + (1-a)*B  ->  B = (I - a*W) / (1 - a).

usage: python -I unwm.py estimate <out_alpha.npy> <clip.mp4>...
       python -I unwm.py apply <alpha.npy> <in.mp4> <out.mp4>
"""
import subprocess, sys
import numpy as np

W_, H_ = 1280, 720
X0, Y0, S = 1100, 540, 120          # region holding the mark
RING = 10                            # border ring used to model the background
WHITE = 255.0


def frames(path):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         stdout=subprocess.PIPE)
    n = W_ * H_ * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(H_, W_, 3)
    p.wait()


def plane_bg(reg):
    """Fit a plane per channel to the border ring; return (bg, residual std)."""
    yy, xx = np.mgrid[0:S, 0:S]
    m = np.zeros((S, S), bool)
    m[:RING] = m[-RING:] = True
    m[:, :RING] = m[:, -RING:] = True
    A = np.stack([xx[m], yy[m], np.ones(m.sum())], 1)
    bg = np.empty_like(reg, dtype=np.float64)
    res = 0.0
    for c in range(3):
        v = reg[..., c][m].astype(np.float64)
        coef, *_ = np.linalg.lstsq(A, v, rcond=None)
        res = max(res, np.std(v - A @ coef))
        bg[..., c] = coef[0] * xx + coef[1] * yy + coef[2]
    return bg, res


def estimate(out, clips):
    samples = []
    for clip in clips:
        for i, f in enumerate(frames(clip)):
            if i % 4:
                continue
            reg = f[Y0:Y0 + S, X0:X0 + S].astype(np.float64)
            bg, res = plane_bg(reg)
            if res > 25 or bg.mean() > 190:  # need flat, not-too-bright background
                continue
            a = (reg - bg) / np.maximum(WHITE - bg, 1)
            samples.append(a.mean(2))
    print("flat samples:", len(samples))
    alpha = np.clip(np.median(np.stack(samples), 0), 0, 0.95)
    alpha[alpha < 0.02] = 0
    np.save(out, alpha)
    from PIL import Image
    Image.fromarray((alpha / max(alpha.max(), 1e-6) * 255).astype(np.uint8)).resize((480, 480)).save(out + ".png")
    print("alpha max %.3f, pixels>0.05: %d" % (alpha.max(), (alpha > 0.05).sum()))


def apply(alpha_path, src, dst):
    a = np.load(alpha_path)[..., None]
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W_}x{H_}",
                            "-r", "24", "-i", "-", "-c:v", "libx264", "-crf", "14", "-preset", "slow",
                            "-pix_fmt", "yuv420p", dst], stdin=subprocess.PIPE)
    for f in frames(src):
        f = f.copy()
        reg = f[Y0:Y0 + S, X0:X0 + S].astype(np.float64)
        b = (reg - a * WHITE) / (1 - a)
        f[Y0:Y0 + S, X0:X0 + S] = np.clip(np.round(b), 0, 255).astype(np.uint8)
        enc.stdin.write(f.tobytes())
    enc.stdin.close()
    enc.wait()


if __name__ == "__main__":
    if sys.argv[1] == "estimate":
        estimate(sys.argv[2], sys.argv[3:])
    else:
        apply(sys.argv[2], sys.argv[3], sys.argv[4])
