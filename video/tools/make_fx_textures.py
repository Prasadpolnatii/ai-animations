"""Bake every expensive per-frame effect into static textures, once, so Remotion only animates transform/opacity.

Replaces live CSS work that Chromium's software renderer repeats on every frame:
  blur() on light shafts / sweeps / window shadow   -> pre-blurred RGBA PNGs
  mix-blend-mode paper fibre on teal & parchment     -> fibre baked into oversized ground JPGs
  teal-toned / dimmed backdrops (grayscale + color blend + opacity layers) -> one JPG each, 2304x1296
  per-frame filter: brightness/contrast on photos & the soft-light grade on plates -> graded copies
  overlay-blend film grain                           -> normal-blend RGBA grain
  MapFlat: land fill + clipPath + feColorMatrix hillshade + multiply + paper multiply -> one map raster

usage (from video/): python3 tools/make_fx_textures.py
"""
import glob
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

Image.MAX_IMAGE_PIXELS = None
FX = "public/fx"
os.makedirs(f"{FX}/bd", exist_ok=True)
os.makedirs(f"{FX}/bg", exist_ok=True)
os.makedirs("public/img/v2/g", exist_ok=True)

hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
TEAL, DEEP, LIFT = hexc("#0f2c35"), hexc("#081b21"), hexc("#174450")
PAPER, SHADE = hexc("#f4eee2"), hexc("#e6dccb")
fibre_src = np.asarray(Image.open(f"{FX}/paper.jpg").convert("L"), np.float32) / 255

def fibre(w, h):
    f = np.asarray(Image.fromarray((fibre_src * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255
    return f[..., None]

def radial(w, h, cx, cy, rx, ry, stops):
    """stops: [(t, rgb)] along normalized elliptical radius."""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    out = np.zeros((h, w, 3), np.float32)
    ts = [s[0] for s in stops]
    for c in range(3):
        out[..., c] = np.interp(r, ts, [s[1][c] for s in stops])
    return out

def soft_light(base, blend, op):
    # W3C soft-light
    d = np.where(base <= 0.25, ((16 * base - 12) * base + 4) * base, np.sqrt(base))
    sl = np.where(blend <= 0.5, base - (1 - 2 * blend) * base * (1 - base), base + (2 * blend - 1) * (d - base))
    return base * (1 - op) + sl * op

def save_jpg(arr, path, q=90):
    Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8)).save(path, quality=q, optimize=True)

def save_png(rgba, path):
    Image.fromarray((np.clip(rgba, 0, 1) * 255).astype(np.uint8), "RGBA").save(path, optimize=True)

GW, GH = 2304, 1296  # oversized grounds: room to drift without showing an edge

# ── teal ground: deep radial + fibre (soft-light 0.6) ; the wandering glow is a separate RGBA layer
teal = radial(GW, GH, GW * 0.6, GH * 0.4, GW * 0.7, GH * 0.8, [(0, TEAL), (0.6, TEAL * 0.8 + DEEP * 0.2), (1.25, DEEP)])
teal = soft_light(teal, fibre(GW, GH), 0.6)
save_jpg(teal, f"{FX}/teal_base.jpg")
g = radial(1600, 1400, 800, 700, 800, 700, [(0, [1, 1, 1]), (1, [0, 0, 0])])[..., 0]
glow = np.dstack([np.broadcast_to(LIFT, (1400, 1600, 3)), np.clip(g, 0, 1) ** 1.6 * 0.85])
save_png(glow, f"{FX}/teal_glow.png")

# ── parchment ground: radial paper -> shade, fibre multiplied at 0.3
paper = radial(GW, GH, GW * 0.5, GH * 0.4, GW * 0.8, GH * 0.9, [(0, PAPER), (0.55, PAPER), (1.1, SHADE)])
paper = paper * (1 - 0.3 * (1 - fibre(GW, GH)))
save_jpg(paper, f"{FX}/paper_base.jpg")

# ── pre-blurred light: shaft (vertical beam), sweep light / shadow bands, window shadow
def band(w, h, rgb, peak, soft_edges=True):
    x = np.linspace(-1, 1, w)
    a = np.exp(-(x * 2.2) ** 2) * peak
    a = np.broadcast_to(a, (h, w)).copy()
    if soft_edges:
        y = np.linspace(0, 1, h)[:, None]
        a *= np.clip(np.minimum(y / 0.12, (1 - y) / 0.12), 0, 1)
    return np.dstack([np.broadcast_to(rgb, (h, w, 3)), a])

save_png(band(360, 1800, hexc("#ffd696"), 1.0), f"{FX}/shaft.png")
save_png(band(760, 1900, hexc("#fff6de"), 1.0), f"{FX}/sweep_light.png")
save_png(band(900, 1900, hexc("#3c2c1a"), 1.0), f"{FX}/sweep_shadow.png")
# barred window light patch: the "shadow" is everything dark around a lit window with three bars + a transom
W, H = 2600, 1600
m = Image.new("L", (W, H), 0)
d = ImageDraw.Draw(m)
d.ellipse((int(W * 0.16), int(H * 0.08), int(W * 0.6), int(H * 0.84)), fill=255)
for p in (0.31, 0.38, 0.45):
    d.rectangle((int(W * p), int(H * 0.1), int(W * p) + 26, int(H * 0.9)), fill=0)
d.rectangle((int(W * 0.26), int(H * 0.45), int(W * 0.52), int(H * 0.45) + 22), fill=0)
m = m.filter(ImageFilter.GaussianBlur(24))
lit = np.asarray(m, np.float32) / 255
save_png(np.dstack([np.broadcast_to(hexc("#1e160e"), (H, W, 3)), (1 - lit) * 0.85]), f"{FX}/window_shadow.png")
# warm fire / lantern glows (normal blend, flickered by opacity only)
for name, (cx, cy, rx, ry, rgb) in {"fire_glow": (0.5, 0.72, 0.45, 0.55, "#ff963c"), "lantern_glow": (0.16, 0.22, 0.3, 0.4, "#ffbe6e")}.items():
    a = radial(960, 540, 960 * cx, 540 * cy, 960 * rx, 540 * ry, [(0, [1, 1, 1]), (1, [0, 0, 0])])[..., 0]
    save_png(np.dstack([np.broadcast_to(hexc(rgb), (540, 960, 3)), a ** 1.5 * 0.55]), f"{FX}/{name}.png")

# ── film grain as normal-blend RGBA (light and dark specks), from the overlay grain plates
for i in range(4):
    gsrc = np.asarray(Image.open(f"{FX}/grain_{i}.jpg").convert("L").resize((1920, 1080)), np.float32) / 255
    dev = gsrc - gsrc.mean()
    a = np.clip(np.abs(dev) * 0.9, 0, 0.16)
    rgb = np.where(dev[..., None] > 0, 1.0, 0.0) * np.ones(3)
    save_png(np.dstack([rgb, a]), f"{FX}/grain_n{i}.png")

# ── backdrops: every candidate art (linocuts, photos, plates) baked onto the teal base
def art_layer(path, w, h):
    im = Image.open(path)
    has_alpha = im.mode in ("RGBA", "LA") or path.endswith(".png")
    im = im.convert("RGBA")
    s = max(w / im.width, h / im.height)
    im = im.resize((math.ceil(im.width * s), math.ceil(im.height * s)), Image.LANCZOS)
    l, t = (im.width - w) // 2, (im.height - h) // 2
    im = im.crop((l, t, l + w, t + h))
    a = np.asarray(im, np.float32) / 255
    return a, has_alpha

def gray_tc(rgb, contrast=1.25, bright=1.15):
    lum = (0.3 * rgb[..., 0] + 0.59 * rgb[..., 1] + 0.11 * rgb[..., 2])[..., None]
    lum = np.clip((lum - 0.5) * contrast + 0.5, 0, 1) * bright
    return np.repeat(lum, 3, -1)

slug = lambda p: os.path.splitext(os.path.basename(p))[0]
arts = sorted(glob.glob("public/img/v2/lino/*.png") + glob.glob("public/img/v2/scenes/*.jpg") + glob.glob("public/img/*.jpg") + glob.glob("public/img/v2/mesha_drawing_lino.png"))
for p in arts:
    a, alpha = art_layer(p, GW, GH)
    base = np.asarray(Image.open(f"{FX}/teal_base.jpg"), np.float32) / 255
    if alpha:  # cream linocut ink at 0.13, normal blend
        k = a[..., 3:4] * 0.13
        bd = base * (1 - k) + a[..., :3] * k
    else:  # photo: grayscale/contrast, screen blend at 0.13
        s = gray_tc(a[..., :3])
        bd = base + (1 - base) * s * 0.13
    save_jpg(bd, f"{FX}/bd/{slug(p)}.jpg", 88)
    # dimmed teal-toned background (kinetic / quote pages): lino 0.16 on teal; photo grayscale tinted, dimmed
    if alpha:
        k = a[..., 3:4] * 0.16
        bg = base * (1 - k) + a[..., :3] * k
    else:
        s = gray_tc(a[..., :3], 1.1, 0.8)
        lum = s[..., :1]
        tint = TEAL / max(1e-3, (0.3 * TEAL[0] + 0.59 * TEAL[1] + 0.11 * TEAL[2]))
        tinted = np.clip(lum * tint * 0.9 + s * 0.1, 0, 1)
        bg = tinted * (1 - 0.78) + DEEP * 0.78
    save_jpg(bg, f"{FX}/bg/{slug(p)}.jpg", 88)
print("backdrops", len(arts))

# ── graded copies: photos (bright / raw / teal) and plates (soft-light grade baked), capped at 2560 px wide
def cap(im, w=2560):
    return im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
for p in glob.glob("public/img/*.jpg"):
    im = cap(Image.open(p).convert("RGB"))
    ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(1.22)).enhance(1.06).save(f"public/img/v2/g/{slug(p)}.jpg", quality=92)
    ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(0.92)).enhance(1.04).save(f"public/img/v2/g/{slug(p)}__raw.jpg", quality=92)
    a = np.asarray(im, np.float32) / 255
    s = gray_tc(a, 1.15, 0.95)
    lum = s[..., :1]
    tint = np.array([0.55, 1.15, 1.25], np.float32)
    save_jpg(np.clip(lum * tint, 0, 1), f"public/img/v2/g/{slug(p)}__teal.jpg", 92)
for p in glob.glob("public/img/v2/scenes/*.jpg"):
    im = cap(Image.open(p).convert("RGB"))
    a = np.asarray(im, np.float32) / 255
    h = a.shape[0]
    y = np.linspace(0, 1, h)[:, None, None]
    grad = np.where(y < 0.6, TEAL * (0.55 - (0.55 - 0.25) * y / 0.6) + 0.5 * (1 - (0.55 - (0.55 - 0.25) * y / 0.6)),
                    0.5 + (hexc("#f2b45c") - 0.5) * 0.18 * (y - 0.6) / 0.4)
    # soft-light against a mostly-neutral gradient: teal-tinted shadows at the top, warm at the bottom
    graded = soft_light(a, np.clip(grad, 0, 1), 1.0)
    save_jpg(graded, f"public/img/v2/g/{slug(p)}.jpg", 92)
print("graded copies done")

# ── flat map raster: parchment land * soft hillshade * fibre, navy sea; same geometry as relief.json
rel = json.load(open("src/data/relief.json"))
R = Image.open("public/map/relief_portolan.jpg").convert("RGB")
rw, rh = R.size
K = rw / rel["width"]
geo = json.load(open("src/data/geo/neareast.json"))
PROJ = {"scale": 2385.2184065273946, "translate": [-705.1965829230257, 1930.040569159468]}
S, (TX, TY) = PROJ["scale"], PROJ["translate"]
def px(lon, lat):
    x = TX + S * math.radians(lon)
    y = TY - S * math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
    return (x - rel["x"]) * K, (y - rel["y"]) * K
mask = Image.new("L", (rw, rh), 0)
dm = ImageDraw.Draw(mask)
for f in geo["land"]["features"]:
    gm = f["geometry"]
    polys = gm["coordinates"] if gm["type"] == "MultiPolygon" else [gm["coordinates"]]
    for poly in polys:
        dm.polygon([px(x, y) for x, y in poly[0]], fill=255)
        for hole in poly[1:]:
            dm.polygon([px(x, y) for x, y in hole], fill=0)
land = np.asarray(mask.filter(ImageFilter.GaussianBlur(0.8)), np.float32)[..., None] / 255
mono = (np.asarray(R.convert("L"), np.float32) / 255)[..., None]
fib = fibre(rw, rh)
LAND, WATER = hexc("#DFD5C0"), hexc("#0F1A24")
land_rgb = LAND * (1 - 0.26 * (1 - mono))
out = land * land_rgb + (1 - land) * WATER
out = out * (1 - 0.22 * (1 - fib))
save_jpg(out, "public/map/flat_land.jpg", 92)
print("flat map", out.shape)
