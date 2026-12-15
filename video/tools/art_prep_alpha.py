"""Prep art that already has a real transparent background (no cut-out model needed): the Shipwreck set.

For each source in assets/cast_src/:
  1. drop stray specks: alpha components far smaller than the subject (e.g. a generator's sparkle watermark in a
     corner) are cleared, so trimming hugs the subject,
  2. trim to the subject (+ a few px),
  3. characters: rescale so a STANDING adult is 1000 px tall (same rule as cast_prep.py; FACTOR = standing height
     / height as drawn, < 1 when a raised arm or crest sticks up, > 1 when crouching),
     props: fit within PROP_MAX px,
     scenes (opaque pictures): crop a thin border (edge artefacts, corner watermark) and fit to SCENE_MAX px.
Writes public/cast/<name>.png and updates src/cast-manifest.json ({name: [w, h]}).

Usage (any python with numpy, scipy, pillow):  python tools/art_prep_alpha.py <video_dir> [name ...]
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

root = Path(sys.argv[1])
SRC, OUT = root / "assets/cast_src", root / "public/cast"
STANDING, PROP_MAX, SCENE_MAX = 1000, 1400, 1400

# name: standing-height factor (characters)
CHARACTERS = {
    "paul_neutral": 1.0, "paul_happy": 1.0, "paul_sad": 1.01, "paul_shout": 0.93, "paul_worried": 1.05,
    "captain_neutral": 1.0, "captain_happy": 1.0, "captain_worried": 1.1,
    "centurion_neutral": 0.95, "centurion_worried": 1.0,  # crest / staff above the head
    "smith": 1.0,
    # Christmas-on-January-7 reel
    "caesar_julius_neutral": 1.0, "caesar_julius_proud": 0.94,  # raised hand above the head
    "gregory_neutral": 1.0, "gregory_tear": 0.97,
    "orthodox_priest": 0.97,  # tall kamilavka hat
    "ethiopian_priest": 0.8,  # ceremonial umbrella well above the head
    # Thomas reel (th_*)
    "th_thomas_doubt": 1.0, "th_thomas_travel": 1.0, "th_thomas_calm": 1.0,
    # letters reel (pl_*)
    "pl_phoebe": 1.0, "pl_tychicus": 1.0, "pl_epaphroditus": 1.0, "pl_paul_dictating": 1.0,
}
PROPS = ["anchor", "bible", "caesar", "calendar", "cargo_amphora", "cargo_crate", "cargo_sack", "grain_ship",
         "islanders", "notebook", "ship_back", "ship_wreck", "skiff", "stars", "sun",
         "calendar_blank_red", "calendar_blank_blue", "calendar_blank_brown", "calendar_pages", "hourglass", "leap_scroll",
         "orthodox_church",
         # Thomas reel (th_*)
         "th_gospel_scroll", "th_pepper_sack", "th_ivory_tusks", "th_cloth_bolts", "th_muziris_port", "th_nasrani_cross",
         "th_san_thome", "th_tomb", "th_st_peters", "th_santiago", "th_roman_ship", "th_papyrus",
         # letters reel (pl_*)
         "pl_letter_sealed", "pl_letter_open", "pl_paul_writing", "pl_imperial_courier", "pl_merchant_ship",
         "pl_house_church", "pl_scribe_copying", "pl_bible_glow",
         # apostles reel (ap_*): the scene cut-outs (the 12 portraits stay square, untrimmed, for the medallions)
         "ap_john_old", "ap_twelve_group", "ap_world_believers"]
SCENES: list[str] = ["cover_christmas7", "th_cover_thomas", "pl_cover_letters", "ap_cover"]  # full scene pictures (opaque)


def clean_alpha(rgba: np.ndarray) -> np.ndarray:
    a = rgba[..., 3]
    lab, n = ndimage.label(a > 16)
    if n <= 1:
        return rgba
    sizes = ndimage.sum(np.ones_like(a), lab, range(1, n + 1))
    big = sizes.max()
    drop = [i + 1 for i, s in enumerate(sizes) if s < big * 0.004]
    if drop:
        rgba = rgba.copy()
        rgba[np.isin(lab, drop), 3] = 0
    return rgba


def trim(rgba: np.ndarray, pad=6) -> np.ndarray:
    ys, xs = np.where(rgba[..., 3] > 16)
    y0, y1 = max(0, ys.min() - pad), min(rgba.shape[0], ys.max() + pad + 1)
    x0, x1 = max(0, xs.min() - pad), min(rgba.shape[1], xs.max() + pad + 1)
    return rgba[y0:y1, x0:x1]


mpath = root / "src/cast-manifest.json"
manifest = json.load(open(mpath)) if mpath.exists() else {}
names = sys.argv[2:] or [*CHARACTERS, *PROPS, *SCENES]
OUT.mkdir(parents=True, exist_ok=True)
for name in names:
    im = Image.open(SRC / f"{name}.png").convert("RGBA")
    if name in SCENES:
        w, h = im.size
        m = int(min(w, h) * 0.03)
        im = im.crop((m, m, w - m, h - m))
        im.thumbnail((SCENE_MAX, SCENE_MAX), Image.LANCZOS)
        out = im.convert("RGB")
        out.save(OUT / f"{name}.jpg", quality=92)
        manifest[name] = list(out.size)
        print(f"{name:20} scene {out.size}")
        continue
    rgba = trim(clean_alpha(np.array(im)))
    out = Image.fromarray(rgba)
    if name in CHARACTERS:
        s = STANDING * CHARACTERS[name] / out.height
        out = out.resize((round(out.width * s), round(out.height * s)), Image.LANCZOS)
    else:
        out.thumbnail((PROP_MAX, PROP_MAX), Image.LANCZOS)
    out.save(OUT / f"{name}.png", optimize=True)
    manifest[name] = list(out.size)
    print(f"{name:20} {out.size}")
json.dump(dict(sorted(manifest.items())), open(mpath, "w"), indent=1)
