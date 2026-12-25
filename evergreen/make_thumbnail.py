"""Mirror the key art and letter it in the film's typeface.
make_thumbnail.py KEY.ppm CINZEL_800 CINZEL_900 OUT.jpg ["THIS IS" "CODE"]"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H, S = 1920, 1080, 2          # picture size, supersampling of the letters
X0, X1 = 84, 1030                # the words live in the open sky, left of the tree

def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
def layer(im): return np.asarray(im).astype(np.float32)[..., None] / 255
def soft(im, r): return layer(im.filter(ImageFilter.GaussianBlur(r)))

def words(text, path, track, x0, x1, base):
    """Largest size at which text spans x0..x1, drawn on the baseline; track is letter spacing in ems."""
    width = lambda k: sum(ImageFont.truetype(path, k).getlength(c) for c in text) + track * k * (len(text) - 1)
    size = max(k for k in range(20, 700) if width(k) <= x1 - x0); f = ImageFont.truetype(path, size * S)
    im = Image.new("L", (W * S, H * S), 0); d = ImageDraw.Draw(im); x = x0 * S
    for c in text:
        d.text((x, base * S), c, font=f, fill=255, anchor="ls"); x += d.textlength(c, font=f) + track * size * S
    return im.resize((W, H), Image.LANCZOS), size

def ramp(base, size, *cols):
    t = np.clip((np.arange(H, dtype=np.float32)[:, None] - base + 0.7 * size) / (0.7 * size), 0, 1); a, b, c = map(rgb, cols)
    return np.where(t < 0.5, a + (b - a) * t * 2, b + (c - b) * (t * 2 - 1))[:, None, :]

def main(key, bold, black, out, first="THIS IS", second="CODE"):
    a = np.asarray(Image.open(key).convert("RGB").transpose(Image.FLIP_LEFT_RIGHT)).astype(np.float32)
    big, s2 = words(second, black, 0.012, X0 - 6, X1, 500); small, s1 = words(first, bold, 0.125, X0 + 2, X1 - 8, 218)
    both = Image.fromarray(np.maximum(np.asarray(big), np.asarray(small))); drop = Image.new("L", (W, H), 0); drop.paste(both, (0, 9))
    a = a * (1 - 0.50 * np.clip(soft(both, 70) * 1.6, 0, 1)) * (1 - 0.62 * np.clip(soft(drop, 9) * 1.3, 0, 1))   # calmer sky, soft shadow
    a = 255 - (255 - a) * (1 - np.clip(soft(both, 46) * 0.50 + soft(both, 15) * 0.42, 0, 1) * rgb("FF9A2E") / 255)  # warm glow
    a = a * (1 - layer(big)) + ramp(500, s2, "FFFBEA", "FFE39A", "FFB43C") * layer(big)
    a = a * (1 - layer(small)) + ramp(218, s1, "FFFFFF", "FFF6E0", "FFEFC9") * layer(small)
    Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8)).save(out, quality=93, subsampling=0, optimize=True)

main(*sys.argv[1:])
