#!/bin/bash
# Review stills of JonahReel + a labelled contact sheet (4 per row) + the CastSheet.
# Usage: [COMP=BethlehemReel] FRAMES="label:frame label:frame ..." bash tools/stills.sh <outdir>   (COMP defaults to JonahReel)
set -e
cd "$(dirname "$0")/.."
OUT=${1:-out/stills}
mkdir -p "$OUT"
npx remotion still CastSheet "$OUT/cast-sheet.png" --browser-executable=/opt/pw-browsers/chromium --log=error
for lf in ${FRAMES:?set FRAMES=\"label:frame ...\"}; do
  l=${lf%%:*}; f=${lf##*:}
  npx remotion still "${COMP:-JonahReel}" "$OUT/f$(printf %04d "$f")-${l}.png" --frame="$f" --browser-executable=/opt/pw-browsers/chromium --log=error
done
python3 - "$OUT" <<'PY'
import sys, glob, os
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]
files = sorted(glob.glob(f"{out}/f*.png"))
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 30)
W, H, P = 540, 960, 8
rows = (len(files) + 3) // 4
sheet = Image.new("RGB", (4 * W + 5 * P, rows * H + (rows + 1) * P), "#16222e")
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB").resize((W, H))
    d = ImageDraw.Draw(im)
    name = os.path.basename(f)[:-4]
    fr = int(name[1:5])
    label = f"{name.split('-', 1)[1]}  {fr // 30 // 60}:{fr // 30 % 60:02d} (f{fr})"
    d.rectangle([0, 0, d.textlength(label, font=font) + 24, 46], fill=(0, 0, 0))
    d.text((12, 6), label, font=font, fill="white")
    sheet.paste(im, (P + (i % 4) * (W + P), P + (i // 4) * (H + P)))
sheet.save(f"{out}/contact-sheet.png")
PY
ls "$OUT"
