"""Makes the grids of map/build_map.py small enough to travel: heights as 16-bit pictures (metres = value / 4 - 6100), colours a little smaller.

    python map/pack.py CACHE_DIR assets/geo
"""
import pathlib, struct, sys
import cv2, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
CACHE, D = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
for f in D.glob("*.hgt"):
    b = f.read_bytes(); w, h = struct.unpack("II", b[:8]); a = np.frombuffer(b[8:], np.int16).reshape(h, w).astype(np.float32) / 4
    if f.stem in ("malta", "crete", "tunisia", "region", "wide"): a = np.where(a < 0, np.round(a / 4) * 4, np.round(a * 2) / 2)
    cv2.imwrite(str(D / f"{f.stem}-hgt.png"), np.round((a + 6100) * 4).clip(0, 65535).astype(np.uint16), [cv2.IMWRITE_PNG_COMPRESSION, 9]); f.unlink()
for n, q, w in (("region-col", 88, 0), ("wide-col", 86, 0), ("region-cloud", 86, 0), ("wide-cloud", 84, 4000), ("malta-col", 90, 0), ("tunisia-col", 88, 0), ("dougga-col", 88, 0), ("crete-col", 90, 0)):
    p = D / f"{n}.jpg"; im = Image.open(p); im.load()
    if w and im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(p, quality=q, subsampling=0 if "cloud" in n else 2)
a = np.asarray(Image.open(CACHE / "globe-clear.jpg").convert("RGB")); Image.fromarray(a).resize((4096, 2048), Image.LANCZOS).save(D / "globe-col.jpg", quality=86); a = Image.open(CACHE / "globe-day.jpg").convert("RGB").resize((4096, 2048), Image.LANCZOS); a.save(D / "globe-day.jpg", quality=84)
