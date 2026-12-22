"""Owner's Google Flow close-ups -> graded 1920x804 inserts for the film.  Usage: inserts.py CLIPDIR LOOKDIR OUTDIR [name ...]
Each insert: source clip, scene, start inside the scene (s), clip in-point (s), length (s; None = to the end of the scene), crop keys (clip time, left, top, width).
LOOKDIR holds one graded film still per insert (look-<name>.png); the clip takes part of its colour balance so the cut does not jump."""
import sys, os, json, subprocess, numpy as np, cv2
here = os.path.dirname(os.path.abspath(__file__)); T = {s['id']: s for s in json.load(open(here + '/timeline.json'))['scenes']}; FPS = 24; W, H = 1920, 804
INS = {
    'teachers': ('10_boy', 6.80, 1.45, None, [(0, 0, 18, 1280), (10, 0, 6, 1280)]),
    'widow': ('20_widow', 2.60, .50, 4.90, [(.5, 318, 150, 962), (1.0, 318, 146, 962), (2.0, 312, 122, 962), (2.6, 300, 73, 962), (3.0, 285, 50, 962), (3.6, 262, 42, 962), (5.6, 240, 40, 962)]),
    'washed': ('26_washed', 2.40, .30, None, [(0, 0, 22, 1280), (3, 0, 0, 1280), (10, 0, 0, 1280)]),
    'bread': ('28_room', 3.45, .10, 5.30, [(0, 0, 18, 1280), (10, 0, 18, 1280)]),
}
def smooth(keys, t):
    k = np.array(keys, float); f = lambda x: np.array([np.interp(x, k[:, 0], k[:, i]) for i in (1, 2, 3)])
    return np.mean([f(t + d) for d in np.linspace(-.3, .3, 9)], 0)   # soft corners
def main(cd, ld, od, names):
    os.makedirs(od, exist_ok=True); plan = []
    for n in names:
        sc, a, tin, ln, keys = INS[n]; s = T[sc]; f0 = s['s'] + round(a * FPS); nf = (s['e'] - f0) if ln is None else round(ln * FPS); nf = min(nf, s['e'] - f0)
        cap = cv2.VideoCapture(f'{cd}/{n}.mp4'); assert abs(cap.get(5) - FPS) < .01; F = []
        while True:
            ok, im = cap.read()
            if not ok: break
            F.append(im)
        i0 = round(tin * FPS); assert i0 + nf <= len(F), (n, i0 + nf, len(F))
        look = cv2.imread(f'{ld}/look-{n}.png'); L = cv2.cvtColor(look, cv2.COLOR_BGR2LAB).astype('f4').reshape(-1, 3); src = cv2.cvtColor(F[i0 + nf // 2], cv2.COLOR_BGR2LAB).astype('f4').reshape(-1, 3)
        dm = (L.mean(0) - src.mean(0)) * (.30, .45, .45); ks = 1 + (L.std(0) / src.std(0) - 1) * (.25, .2, .2)
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-threads', '1', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', f'{od}/{n}.mp4'], stdin=subprocess.PIPE)
        rng = np.random.default_rng(7); m = src.mean(0)
        for j in range(nf):
            x, y, w = smooth(keys, (i0 + j) / FPS); k = W / w
            im = cv2.warpAffine(F[i0 + j], np.array([[k, 0, -x * k], [0, k, -y * k]], 'f4'), (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
            im = cv2.addWeighted(im, 1.35, cv2.GaussianBlur(im, (0, 0), 1.7), -.35, 0)
            lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype('f4'); lab = (lab - m) * ks + m + dm; im = cv2.cvtColor(np.clip(lab, 0, 255).astype('u1'), cv2.COLOR_LAB2BGR).astype('f4')
            s4 = cv2.resize(im, (W // 4, H // 4), interpolation=cv2.INTER_AREA); hot = np.clip(s4 - 165, 0, 90); im += cv2.resize(cv2.GaussianBlur(hot, (0, 0), 9), (W, H)) * .35       # the film's soft bloom
            im += cv2.GaussianBlur(rng.normal(0, 5.2, (H, W)).astype('f4'), (0, 0), .7)[..., None] * (1 - .5 * im.mean(-1, keepdims=True) / 255)                                          # and grain
            p.stdin.write(np.clip(im, 0, 255).astype('u1').tobytes())
        p.stdin.close(); assert p.wait() == 0; plan.append((n, f0, nf)); print(n, 'film', f'{f0 / 24:.2f}-{(f0 + nf) / 24:.2f}', 'frames', nf)
    with open(od + '/inserts.txt', 'w') as f: f.writelines(f'{n} {a} {c}\n' for n, a, c in plan)
if __name__ == '__main__': main(*sys.argv[1:4], sys.argv[4:] or ['teachers', 'widow', 'washed'])
