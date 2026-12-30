"""Finds the bed of the Jordan between the Sea of Galilee and the Dead Sea: the lowest, greenest line of the valley, row by row, joined into one smooth course.

    python map/river.py CACHE_DIR assets/land        # assets/land/river.bin: points every 40 m, metres east and south of Nebo
"""
import pathlib, sys
import cv2, numpy as np

CACHE, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
ROUGH = np.array([(-16.6, -3), (-16.9, -7), (-17.0, -12), (-17.3, -17), (-17.9, -22), (-18.3, -26), (-17.6, -31), (-17.4, -36), (-16.4, -44), (-15.6, -52), (-15.2, -60), (-15.6, -68), (-15.4, -76), (-14.8, -84), (-14.2, -92), (-13.6, -100)])[::-1]
STEP = 20.0


def layer(name, x0, z0, sc, sh):
    c = np.load(CACHE / f"{name}-cover.npy"); raw = np.load(CACHE / f"{name}-raw.npy", mmap_mode="r"); dark = 1 - np.asarray(raw).max(-1).astype(np.float32) / 255; e = np.load(CACHE / f"{name}-dem.npy"); return (np.isin(c, (10, 80, 90)).astype(np.float32) * .6 + dark, e, x0, z0, sc, sh)


def main():
    near, valley = layer("near", -50000, -26000, 10, 30), layer("valley", -42000, -112000, 20, 50); zs = np.arange(-101000, -1500, STEP); half = 1500; off = np.arange(-half, half + 1, STEP); cost = np.zeros((len(zs), len(off)), np.float32); mid = np.interp(zs, ROUGH[:, 1] * 1000, ROUGH[:, 0] * 1000)
    for i, z in enumerate(zs):
        g, e, x0, z0, sc, sh = near if z > -25500 else valley; x = mid[i] + off; j = int((z - z0) / sc); row = cv2.blur(g[max(0, j - 2): j + 3], (max(3, int(60 / sc) | 1), 5)).mean(0); green = np.interp(x, x0 + (np.arange(g.shape[1]) + .5) * sc, row); h = np.interp(x, x0 + (np.arange(e.shape[1]) + .5) * sh, e[min(e.shape[0] - 1, int((z - z0) / sh))]); cost[i] = (h - h.min()) / 14 - 1.9 * green
    # the cheapest way from north to south; it may wind, but not jump
    best, back = cost[0].copy(), np.zeros(cost.shape, np.int16); reach = 2
    for i in range(1, len(zs)):
        opts = np.stack([np.pad(best, reach, constant_values=1e9)[k: k + len(best)] + .16 * abs(k - reach) for k in range(2 * reach + 1)]); p = opts.argmin(0); back[i] = p - reach; best = opts.min(0) + cost[i]
    j = int(best.argmin()); way = np.zeros(len(zs), int)
    for i in range(len(zs) - 1, -1, -1): way[i] = j; j = int(np.clip(j + back[i][j], 0, len(off) - 1))
    x = mid + off[way]; k = np.exp(-.5 * (np.arange(-9, 10) / 3.) ** 2); k /= k.sum(); x = np.convolve(np.pad(x, 9, "edge"), k, "valid")
    # the river winds much more than one can see from space
    s = zs / 1000; x = x + 70 * np.sin(s * 5.1 + 1.3 * np.sin(s * 1.7)) + 34 * np.sin(s * 13.7 + 2 * np.sin(s * 3.1)); P = np.column_stack([x, zs])[::2].astype(np.float32); (OUT / "river.bin").write_bytes(P.tobytes()); print(len(P), "points,", P[0], P[-1])
    im = cv2.imread(str(OUT / "near-col.jpg")); q = P[P[:, 1] > -25500]; cv2.polylines(im, [np.column_stack([(q[:, 0] + 50000) / 10, (q[:, 1] + 26000) / 10]).astype(np.int32)], False, (200, 90, 30), 5); cv2.imwrite(str(CACHE / "river-look.jpg"), im[200:2700, 2700:4000][::2, ::2])


main()
