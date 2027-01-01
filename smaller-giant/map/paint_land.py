"""Turns today's satellite picture into the land as David could have seen it: towns, fields, roads, quarries and salt works are taken out and
filled from the open country round them; the overexposed colours of the desert get their natural tone back; the Dead Sea stands at -400 m,
thirty metres higher than now.

    python map/paint_land.py CACHE_DIR assets/land [vale way wide far]
"""
import pathlib, sys
import cv2, numpy as np
from build_land import AREAS, where                           # noqa: the same areas
NX, NZ = 73.15, -8.62                                          # Mount Nebo, kilometres east and south of the valley: rain, river and lakes are described from there

CACHE, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); cv2.setNumThreads(4)
DEAD, GALILEE, HULA = -400.0, -209.0, 70.0
RIVER = np.array([(-16.6, -3), (-16.9, -7), (-17.0, -12), (-17.3, -17), (-17.9, -22), (-18.3, -26), (-17.6, -31), (-17.4, -36), (-16.4, -44), (-15.6, -52), (-15.2, -60), (-15.6, -68), (-15.4, -76), (-14.8, -84), (-14.2, -92), (-13.6, -100)], np.float32)[::-1]        # the lower Jordan, kilometres east and south of Nebo (its green belt is a kilometre wide)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4).astype(np.float32)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055).astype(np.float32)
hexa = lambda h: np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], np.float32) / 255


def fill(a, good, least=.02):
    """Missing places are filled from what lies round them, from fine to coarse (push and pull)."""
    A, W = [a * good[..., None]], [good.astype(np.float32)]
    while min(W[-1].shape) > 6: A.append(cv2.resize(A[-1], None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)); W.append(cv2.resize(W[-1], None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA))
    low = A[-1] / np.maximum(W[-1], 1e-6)[..., None]
    for x, w in zip(A[-2::-1], W[-2::-1]): low = cv2.resize(low, w.shape[::-1], interpolation=cv2.INTER_CUBIC); k = np.clip(w / least, 0, 1)[..., None]; low = (x / np.maximum(w, 1e-6)[..., None]) * k + low * (1 - k)
    return low


def noise(shape, cells, seed):
    """Smooth random hills, -1..1, `cells` points apart."""
    r = np.random.default_rng(seed); g = r.normal(size=(int(shape[0] / cells) + 4, int(shape[1] / cells) + 4)).astype(np.float32); big = cv2.resize(g, None, fx=cells, fy=cells, interpolation=cv2.INTER_CUBIC); return np.clip(big[: shape[0], : shape[1]] / 1.8, -1, 1)


def main():
    for name in sys.argv[3:] or list(AREAS):
        x0, z0, w, d, sc, sh, _, _ = AREAS[name]; raw = np.load(CACHE / f"{name}-raw.npy"); H, W = raw.shape[:2]; cover = np.load(CACHE / f"{name}-cover.npy") if name != "far" else np.full((H, W), 60, np.uint8); dem = cv2.resize(np.load(CACHE / f"{name}-dem.npy"), (W, H), interpolation=cv2.INTER_CUBIC); X = x0 + (np.arange(W) + .5) * sc; Z = z0 + (np.arange(H) + .5) * sc
        grow = lambda m, metres: cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * max(1, round(metres / sc)) + 1,) * 2)) > 0
        town, field, water = cover == 50, cover == 40, cover == 80; made = grow(town, 60) | grow(field, 45) | grow(water, 70) | (cover == 0) | (raw.max(-1) < 8)
        if name == "far": made |= cv2.dilate((dem < 1).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        c = raw.astype(np.float32) / 255; g = ~made
        # the open country; scattered bright and dark specks (roads, quarries, single houses) go too
        soft = cv2.GaussianBlur(c, (0, 0), max(1.0, 60 / sc)); speck = np.abs(c - soft).max(-1) > .16; g &= ~speck
        f = fill(c, g, .30 if sc > 30 else .12); keep = cv2.GaussianBlur(g.astype(np.float32), (0, 0), max(.8, 25 / sc))[..., None]; c = c * keep + f * (1 - keep)
        # natural tones: a scale from dark scrub to pale marl, with a little of the true difference in colour
        L = (c * np.array([.30, .56, .14], np.float32)).sum(-1); t = np.clip((L - .20) / .74, 0, 1); knots = [0, .18, .36, .55, .74, .90, 1]; tones = np.array([hexa(h) for h in (0x47482F, 0x67603F, 0x8A7A55, 0xAE9669, 0xC9B183, 0xD8C39A, 0xE2D2AF)]); base = np.stack([np.interp(t, knots, tones[:, i]) for i in range(3)], -1).astype(np.float32)
        away = c / np.maximum(L, .05)[..., None] - np.stack([np.interp(t, [0, 1], q) for q in ((1.22, 1.04), (.93, 1.02), (.80, .84))], -1).astype(np.float32); out = base * (1 + np.clip(away * np.array([.22, .20, .22], np.float32), -.10, .10))
        # woods: today's trees where they grow by themselves, and more of them where rain falls (the west and the north, above the plain): these hills were wooded then
        km = 1000 / sc; near_fields = cv2.blur(field.astype(np.float32), (max(3, int(.9 * km)) | 1,) * 2); wild = (cover == 10) & ~grow(field, 30); del field, town, water, soft, speck
        X = (X / 1000 - NX).astype(np.float32)[None, :]; Z = (Z / 1000 - NZ).astype(np.float32)[:, None]; row = Z[:, 0]
        river = np.interp(row, RIVER[:, 1], RIVER[:, 0]).astype(np.float32)[:, None]; belt = np.clip(1.6 - np.abs(X - river), 0, 1) * ((Z > -100) & (Z < -2.5))
        planted = np.clip(near_fields / .10, 0, 1) * (dem < 0) * (1 - belt); trees = np.clip(cv2.GaussianBlur((wild * (1 - planted)).astype(np.float32), (0, 0), max(.8, 40 / sc)) * 1.1, 0, 1); del wild, planted, near_fields
        rain = np.clip((-X - 34 - .10 * np.minimum(0, Z + 60)) / 30, 0, 1) * np.clip((-Z + 45) / 60, 0, 1) + np.clip((-Z - 95) / 45, 0, 1) * np.clip((40 - X) / 40, 0, 1) * .9; rain = np.clip(rain + .75 * np.exp(-(((X - 4) / 9) ** 2 + ((Z + 62) / 26) ** 2)), 0, 1)
        n = noise(cover.shape, 2600 / sc, 1) * .55 + noise(cover.shape, 700 / sc, 2) * .45 + (noise(cover.shape, 190 / sc, 3) * .40 if sc < 80 else 0); wood = np.maximum(trees, np.clip(rain * (.35 + .65 * np.clip((dem - 120) / 250, 0, 1)) + .42 * n - .28, 0, 1) * .85)
        flat = np.clip(1.4 - np.hypot((X + 24.5) / 9.5, (Z - 82) / 21), 0, 1) * np.clip((-372 - dem) / 14, 0, 1); flat = np.minimum(1, flat * 3); out = out * (1 - flat[..., None]) + hexa(0xDCD0B6) * (.97 + .05 * n[..., None]) * flat[..., None]; wood *= 1 - flat; rain = rain * (1 - flat)        # the salt flat south of the Dead Sea, without canals and basins
        # Jericho, the city of palms: springs, and green round them; the acacia meadows on the other side
        for ox, oz, r, k in ((-26.9, -11.3, 2.0, .95), (-25.6, -10.4, 1.7, .8), (-7.0, -8.6, 2.1, .42), (-9.2, -10.4, 1.8, .36)): wood = np.maximum(wood, np.clip(1.25 - np.hypot(X - ox, (Z - oz) * 1.25) / r + .75 * n, 0, 1) * k)
        wood = np.clip(wood, 0, 1); grass = rain * np.clip(.80 + .35 * noise(cover.shape, 4200 / sc, 5), 0, 1); t = t[..., None]
        out = out * (1 - grass[..., None] * .55) + (hexa(0x8B8A55) * (.75 + .5 * t)) * grass[..., None] * .55; out = out * (1 - wood[..., None]) + hexa(0x4A5532) * (.85 + .35 * t) * wood[..., None]; del grass, rain, n, t
        col = np.clip(out, 0, 1)
        # water by height, only where it is joined to the lake
        def lake(level, box):
            m = (dem < level) & (X > box[0]) & (X < box[1]) & (Z > box[2]) & (Z < box[3]); m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), max(.8, 160 / sc)) > .5; k, l, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); return m if k < 2 else l == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        wet = np.zeros(cover.shape, bool)
        for level, box in ((DEAD, (-40, 2, -14, 95)), (GALILEE, (-24, 6, -130, -100)), (HULA, (-16, -4, -152, -139))):
            if x0 / 1000 - NX < box[1] and (x0 + w) / 1000 - NX > box[0] and z0 / 1000 - NZ < box[3] and (z0 + d) / 1000 - NZ > box[2]: wet |= lake(level, box)
        sea = ((cover == 80) | (cover == 0)) & ((X < -45) | ((Z < -118) & (X < -24))) & (dem < 3)
        if name == "far": sea = (dem < 1) & ~((X > -60) & (X < 30) & (Z > -140) & (Z < 160))
        # heights: the noise of the radar goes out of level ground; lakes and the sea get a bed, so that their shores are clean lines
        wet |= sea; hc = max(1, round(sh / sc)); e = np.load(CACHE / f"{name}-dem.npy"); g1 = cv2.GaussianBlur(e, (0, 0), 55 / sh) if sh < 90 else cv2.GaussianBlur(e, (0, 0), .7); gx, gz = np.gradient(g1, sh); slope = np.hypot(gx, gz); k = np.clip((slope - .03) / .09, 0, 1); e = g1 * (1 - k) + e * k
        small = cv2.resize(cv2.GaussianBlur(wet.astype(np.float32), (0, 0), max(.8, 90 / sc)), e.shape[::-1], interpolation=cv2.INTER_AREA); ex = cv2.resize(np.broadcast_to(X, wet.shape).astype(np.float32), e.shape[::-1], interpolation=cv2.INTER_AREA); ez = cv2.resize(np.broadcast_to(Z, wet.shape).astype(np.float32), e.shape[::-1], interpolation=cv2.INTER_AREA)
        level = np.where((ex < -45) | (name == "far"), 0., np.where((ez < -118) & (ex < -24), 0., np.where(ez < -135, HULA, np.where(ez < -98, GALILEE, DEAD)))).astype(np.float32); bed = level + (.5 - small) * 60; e = np.where(small > .5, np.minimum(bed, level - .5), np.where(small > .02, np.maximum(e, level + (.5 - small) * 9 + .3), e))
        cv2.imwrite(str(OUT / f"{name}-h.png"), np.round((e + 600) * 16).clip(0, 65535).astype(np.uint16), [cv2.IMWRITE_PNG_COMPRESSION, 9]); cv2.imwrite(str(OUT / f"{name}-wood.jpg"), cv2.resize((wood * 255).astype(np.uint8), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 86])
        cv2.imwrite(str(OUT / f"{name}-col.jpg"), (col[..., ::-1] * 255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88]); show = col.copy(); show[wet] = hexa(0x2C5A6B); k = max(1, round(max(H, W) / 1500)); cv2.imwrite(str(CACHE / f"{name}-show.jpg"), (show[::k, ::k, ::-1] * 255).astype(np.uint8)); print(name, col.shape, "heights", e.shape, float(e.min()), float(e.max()), "taken out: %.0f %%" % (100 * made.mean()), "wood %.0f %%" % (100 * wood.mean()), flush=True)


if __name__ == "__main__": main()
