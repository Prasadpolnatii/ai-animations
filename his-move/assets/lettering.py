"""Everything written in the picture, as distance fields, so that every edge stays sharp from any distance.

    python assets/lettering.py OUT_DIR

glyphs.png   the 27 Hebrew letters (with the 5 final forms), 9 x 3 cells          book.u8   the Book of Esther, one letter a byte (1-27)
grid.png     the four words of Esther 5:4 as a 4 x 4 board: R distance, G 255 in the column of first letters
word-X.png   names that stand on the board
The text is the consonants of the Masoretic text. Fonts: Frank Ruhl Libre and Montserrat (SIL OFL).
"""
import io, json, pathlib, sys
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt

HERE, OUT = pathlib.Path(__file__).resolve().parent, pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
LETTERS = "אבגדהוזחטיךכלםמןנסעףפץצקרשת"; WORDS = ["יבוא", "המלך", "והמן", "היום"]          # let come | the king | and Haman | today

def font(name, size, weight):
    if name.endswith("woff2"): f = TTFont(HERE / "fonts" / name); f.flavor = None; b = io.BytesIO(); f.save(b); b.seek(0)
    else: b = io.BytesIO((HERE / "fonts" / name).read_bytes())
    t = ImageFont.truetype(b, size); t.set_variation_by_axes([weight]); return t

def field(big, scale, reach):
    """big: 0/1 picture at `scale` times the final size -> 8-bit distance, 128 on the edge, `reach` final pixels to either end."""
    d = (distance_transform_edt(big) - distance_transform_edt(1 - big)) / scale; h, w = d.shape; d = d[: h // scale * scale, : w // scale * scale].reshape(h // scale, scale, w // scale, scale).mean((1, 3)); return np.clip(128 + d / reach * 127, 0, 255).astype(np.uint8)

def main():
    C, Q = 128, 4; f = font("FrankRuhlLibre.ttf", int(C * Q * .88), 700); sheet = Image.new("L", (9 * C * Q, 3 * C * Q)); d = ImageDraw.Draw(sheet)
    for n, ch in enumerate(LETTERS): b = f.getbbox(ch, anchor="ls"); d.text((n % 9 * C * Q + C * Q / 2 - (b[0] + b[2]) / 2, (n // 9 * C + C * .735) * Q), ch, font=f, fill=255, anchor="ls")
    Image.fromarray(field((np.asarray(sheet) > 127).astype(np.uint8), Q, 10)).save(OUT / "glyphs.png")
    text = "".join(ch for c in json.loads((HERE / "esther.json").read_text())["chapters"] for v in c for ch in v if ch in LETTERS); np.array([LETTERS.index(ch) + 1 for ch in text], np.uint8).tofile(OUT / "book.u8")
    # the king's book, two pages of 14 lines, the right one is read first: the text of Esther up to 6:2, so that the last word on the page is the name Mordecai
    C = json.loads((HERE / "esther.json").read_text())["chapters"]; words = [w for c, v in ((4, 11), (4, 12), (4, 13), (5, 0)) for w in C[c][v].split()] + C[5][1].split(); words = words[: len(words) - C[5][1].split()[::-1].index("מרדכי")]
    lines, line = [], ""                                 # filled from the last word backwards, at most 12 places to a line
    for w in reversed(words):
        if line and len(w) + 1 + len(line) > 12: lines.insert(0, line); line = w
        else: line = (w + " " + line) if line else w
        if len(lines) == 28: break
    page = np.zeros((14, 28), np.uint8)
    for n, line in enumerate(lines[-28:]):
        for c, ch in enumerate(line): page[n % 14, (1 if n < 14 else 15) + c] = 0 if ch == " " else LETTERS.index(ch) + 1
    page.tofile(OUT / "page.u8")
    P, Q = 24, 3; cell = 18 * P * Q; f = font("FrankRuhlLibre.ttf", int(cell * 1.17), 800); img = Image.new("L", (4 * cell, 4 * cell)); d = ImageDraw.Draw(img)
    for r, w in enumerate(WORDS):
        for c, ch in enumerate(w):                               # the first letter of a word stands on the right
            b = f.getbbox(ch, anchor="ls"); x = (3 - c + .5) * cell - (b[0] + b[2]) / 2; d.text((x, (r + .5) * cell + cell * .315), ch, font=f, fill=255, anchor="ls")
    g = field((np.asarray(img) > 127).astype(np.uint8), Q, 2 * P); first = np.zeros_like(g); first[:, 3 * 18 * P:] = 255; Image.fromarray(np.stack([g, first, g * 0], -1)).save(OUT / "grid.png"); Image.fromarray(np.asarray(img.resize((864, 864)))).save(OUT / "grid-view.png")
    f = font("montserrat-latin-wght-normal.woff2", 640, 800)
    for w in ("INDIA", "ETHIOPIA", "PERSIA", "SUSA"):
        b = f.getbbox(w, anchor="ls"); W, H = b[2] - b[0] + 160, 640; im = Image.new("L", (W, H)); ImageDraw.Draw(im).text((80 - b[0], 544), w, font=f, fill=255, anchor="ls"); Image.fromarray(field((np.asarray(im) > 127).astype(np.uint8), 4, 14)).save(OUT / f"word-{w}.png")
    print(len(text), "letters", {p.name: Image.open(p).size for p in sorted(OUT.glob("*.png"))})

main()
