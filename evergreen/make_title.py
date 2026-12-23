"""Rasterise the title card to an 8-bit coverage map that the renderer composites in linear light (so it glows)."""
import sys
from PIL import Image, ImageDraw, ImageFont
W, H = 1920, 1080
CX = 512  # sits in the open sky, opposite the moon
def tracked(d, y, text, font, track):
    w = sum(d.textlength(c, font=font) for c in text) + track * (len(text) - 1)
    x = CX - w / 2
    for c in text:
        d.text((x, y), c, font=font, fill=255, anchor="ls"); x += d.textlength(c, font=font) + track
    return w
def main(main_font, sub_font, out, title="EVERGREEN", sub="the village that grew on a tree"):
    im = Image.new("L", (W, H), 0); d = ImageDraw.Draw(im)
    w = tracked(d, 262, title, ImageFont.truetype(main_font, 90), 24)
    tracked(d, 318, sub, ImageFont.truetype(sub_font, 37), 3)
    open(out, "wb").write(im.tobytes()); im.save(out + ".png"); print("title width", round(w))
main(*sys.argv[1:])
