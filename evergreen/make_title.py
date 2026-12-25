"""Rasterise the title card to an 8-bit coverage map that the renderer composites in linear light (so it glows)."""
import sys
from PIL import Image, ImageDraw, ImageFont
W, H = 1920, 1080
CX = 512  # sits in the open sky, opposite the moon
def tracked(d, y, text, font, track, cx):
    w = sum(d.textlength(c, font=font) for c in text) + track * (len(text) - 1)
    x = cx - w / 2
    for c in text:
        d.text((x, y), c, font=font, fill=255, anchor="ls"); x += d.textlength(c, font=font) + track
    return w
def main(main_font, sub_font, out, scale=1, title="EVERGREEN", sub="the village that grew on a tree"):
    k = int(scale); im = Image.new("L", (W * k, H * k), 0); d = ImageDraw.Draw(im)   # scale 2 draws the card at 4K
    w = tracked(d, 262 * k, title, ImageFont.truetype(main_font, 90 * k), 24 * k, CX * k)
    tracked(d, 318 * k, sub, ImageFont.truetype(sub_font, 37 * k), 3 * k, CX * k)
    open(out, "wb").write(im.tobytes()); im.save(out + ".png"); print("title width", round(w))
main(*sys.argv[1:])
