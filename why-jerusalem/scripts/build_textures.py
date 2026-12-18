"""Procedural textures: paper stock, film grain frames, dust/scratch frames."""
import pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "public/tex"
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(3)
W, H = 1920, 1080


def blur_noise(w, h, s):
    n = (rng.random((h // s + 2, w // s + 2)) * 255).astype(np.uint8)
    im = Image.fromarray(n).resize((w, h), Image.BICUBIC)
    return np.asarray(im).astype(np.float64) / 255


# Paper: low-frequency blotches + mid noise + fibres. Neutral ~ mid-grey so it
# can be used with mix-blend-mode: multiply / overlay over anything.
base = 0.5 * blur_noise(W, H, 240) + 0.3 * blur_noise(W, H, 60) + 0.2 * blur_noise(W, H, 8)
fib = Image.new("L", (W, H), 0)
d = ImageDraw.Draw(fib)
for _ in range(2600):
    x, y = rng.uniform(0, W), rng.uniform(0, H)
    a = rng.uniform(0, np.pi)
    L = rng.uniform(6, 40)
    d.line([(x, y), (x + np.cos(a) * L, y + np.sin(a) * L)], fill=int(rng.uniform(40, 120)), width=1)
fib = np.asarray(fib.filter(ImageFilter.GaussianBlur(0.6))).astype(np.float64) / 255
paper = np.clip(0.86 + (base - 0.5) * 0.16 - fib * 0.10, 0, 1)
warm = np.stack([paper * 245, paper * 236, paper * 214], axis=2)
Image.fromarray(np.clip(warm, 0, 255).astype(np.uint8)).save(OUT / "paper.jpg", quality=90)
grey = np.clip(0.5 + (base - 0.5) * 0.35 - fib * 0.18, 0, 1)
Image.fromarray((grey * 255).astype(np.uint8)).save(OUT / "paper_grey.jpg", quality=90)

# Film grain: 8 frames, half-res (scaled up 2x = organic clumpy grain).
for i in range(8):
    g = rng.normal(0.5, 0.18, (H // 2, W // 2))
    g = np.asarray(Image.fromarray((np.clip(g, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.5)))
    Image.fromarray(g).save(OUT / f"grain_{i}.png")

# Dust & scratches: transparent PNGs.
for i in range(6):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for _ in range(int(rng.integers(6, 18))):
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        r = rng.uniform(0.8, 3.2)
        c = int(rng.choice([20, 235]))
        d.ellipse([x - r, y - r, x + r, y + r * rng.uniform(0.6, 1.8)], fill=(c, c, c, int(rng.uniform(90, 200))))
    for _ in range(int(rng.integers(2, 6))):  # hairs
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        pts = [(x, y)]
        for _ in range(8):
            x += rng.uniform(-14, 14); y += rng.uniform(-14, 14); pts.append((x, y))
        d.line(pts, fill=(25, 25, 25, 150), width=1)
    if rng.random() < 0.6:  # vertical scratch
        x = rng.uniform(100, W - 100)
        d.line([(x, 0), (x + rng.uniform(-8, 8), H)], fill=(240, 240, 240, 70), width=1)
    im = im.filter(ImageFilter.GaussianBlur(0.4))
    im.save(OUT / f"dust_{i}.png")
print("textures ->", sorted(p.name for p in OUT.iterdir()))
