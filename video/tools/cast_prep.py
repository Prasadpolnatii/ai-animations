"""Turn raw generated character art (assets/cast_src/*.png) into clean, consistently scaled cut-outs.

For every source image:
  1. flatten it (some come with a baked glow in the alpha, some with a fake painted checkerboard),
  2. cut the figure out with BiRefNet (rembg; open model, runs locally, free),
  3. trim to the figure, soften the cut edge on half-body crops,
  4. rescale so that a STANDING adult is 1000 px tall in every file. Generators fill the frame whatever
     the pose, so each file has a factor: how tall the person would be standing / height of the figure
     as drawn (kneeling ≈ 1.35, crouching ≈ 1.15, waist-up crop ≈ 1.8).

Writes public/cast/<name>.png and src/cast-manifest.json ({name: [w, h]}, props too); the reel sizes cut-outs from it.

Props (PROPS below) get the same cut-out but no standing-height scaling: they are trimmed and fitted to
PROP_MAX px wide. Pairs that crossfade (fish_closed / fish_open) are NOT trimmed, so both keep the same canvas
and line up exactly.

Usage (venv with `rembg[cpu]` and opencv):  python cast_prep.py <video_dir> [name ...]
BiRefNet peaks at ~9 GB RAM per image and does not release it, so run one name per process:
  for n in $(python cast_prep.py . --list); do python cast_prep.py . $n; done
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove

root = Path(sys.argv[1])
SRC, OUT = root / "assets/cast_src", root / "public/cast"
STANDING = 1000

# name: (source file, crop box x0,y0,x1,y1 or None, standing-height factor, half-body crop?)
ITEMS = {
    "jonah_neutral": ("jonah_neutral", None, 1.0, False),
    "jonah_happy": ("jonah_happy", None, 1.0, False),
    "jonah_worried": ("jonah_worried", None, 1.0, False),
    "jonah_sad": ("jonah_sad", None, 1.02, False),
    "jonah_angry": ("jonah_angry", None, 1.02, False),
    "jonah_shout": ("jonah_shout", None, 0.96, False),  # raised hand is above the head
    "sailor_neutral": ("sailor_neutral", None, 1.0, False),
    "sailor_worried": ("sailor_worried", None, 1.12, False),  # crouching
    "sailor_shout": ("sailor_shout", None, 1.06, False),  # wide stance
    "sailor2_neutral": ("sailor2_neutral", None, 1.0, False),
    "sailor2_worried": ("sailor2_worried", None, 1.14, False),  # crouching
    "soldier": ("soldier", None, 0.97, False),  # spear tip above the helmet
    "king_worried": ("king_worried_sad", (0, 0, 760, 1024), 1.38, False),  # seated on the throne
    "king_sad": ("king_worried_sad", (760, 0, 1536, 1024), 1.38, False),  # kneeling in sackcloth
    "king_happy": ("king_happy", None, 1.6, True),  # cut at the thighs
    "citizen1_worried": ("citizen1_worried", None, 1.8, True),  # waist-up
    "citizen1_sad": ("citizen1_sad", None, 1.8, True),
    "citizen1_happy": ("citizen1_happy", None, 1.8, True),
    "citizen2_worried": ("citizen2_worried", None, 1.0, False),
    "citizen2_sad": ("citizen2_sad", None, 1.35, False),  # kneeling
    # ---- Christmas reel (BethlehemReel) ----
    "augustus_neutral": ("augustus_pair", (0, 0, 768, 1024), 1.0, False),  # pointing
    "augustus_happy": ("augustus_pair", (768, 0, 1536, 1024), 1.0, False),  # smug, hands behind back
    "advisor_neutral": ("advisor_neutral", None, 1.0, False),
    "joseph_neutral": ("joseph_neutral", None, 1.0, False),
    "joseph_worried": ("joseph_pair", (0, 0, 768, 1024), 1.08, False),  # walking, bent forward
    "joseph_happy": ("joseph_pair", (768, 0, 1536, 1024), 1.4, False),  # kneeling on one knee
    "mary_neutral": ("mary_pair", (0, 0, 740, 1024), 1.075, False),  # pregnant; Mary ~7 % shorter than Joseph
    "mary_worried": ("mary_pair", (740, 0, 1536, 1024), 1.16, False),  # walking, bent, hand on her back
    "mary_happy": ("mary_happy", None, 1.5, False),  # kneeling, hands together
    "micah_neutral": ("micah_neutral", None, 1.0, False),
    # ---- Herod Short ----
    "herod_neutral": ("herod_neutral", None, 1.0, False),
    "herod_worried": ("herod_worried", None, 1.04, False),  # leaning back
    "herod_angry": ("herod_angry", None, 1.06, False),  # leaning forward, pointing
}

# name: (source file, mode, crop box[, sky sample boxes]). Modes: "trim" = cut out and trim; "canvas" = cut out,
# keep the canvas; "frame" = a full scene, not one object: crop inside its ragged edge and round the corners;
# "alpha" = the source already has a clean transparent background: keep its alpha (tightened past the glow fringe);
# "scene" = crop, remove the sky (GrabCut seeded from sky sample boxes, in crop coordinates) and fade the
# left/right/bottom edges so the scene sits on the map. BiRefNet can't do a whole scene: it keeps one object.
PROPS = {
    "ship_front": ("ship_hull", "trim", None),  # hull only (no mast/sail layer yet), bow left
    "fish_closed": ("fish_closed", "canvas", None),  # same canvas as fish_open
    "fish_open": ("fish_open", "canvas", None),
    "city": ("city", "scene", (140, 70, 1540, 860), [(560, 0, 730, 95), (1080, 0, 1400, 50), (60, 0, 190, 40), (1330, 80, 1400, 135)]),
    "ticket": ("ticket", "trim", None),
    # ---- Christmas reel ----
    "manger": ("manger_coin", "trim", (0, 0, 790, 1024)),
    "coin": ("coin_decree", "trim", (0, 0, 728, 1024)),
    "decree": ("coin_decree", "trim", (712, 0, 1536, 1024)),
    "bethlehem": ("bethlehem", "trim", None),
    "roman_road": ("roman_road", "alpha", None),
    "bread": ("bread", "trim", None),
    # walk cycle (Joseph + Mary walking right, 5 frames): cut on their own canvases, then tools/walk_align.py
    # registers them on one feet line and writes public/cast/walk_1..5.png
    "walkraw_1": ("walk_strip", "canvas", (0, 0, 425, 724)),
    "walkraw_2": ("walk_strip", "canvas", (425, 0, 845, 724)),
    "walkraw_3": ("walk_strip", "canvas", (845, 0, 1276, 724)),
    "walkraw_4": ("walk_strip", "canvas", (1276, 0, 1703, 724)),
    "walkraw_5": ("walk_strip", "canvas", (1703, 0, 2172, 724)),
    # escape to Egypt walk cycle (Mary carrying the baby); frames touch, split at the emptiest columns
    "walkegraw_1": ("walk_egypt_strip", "canvas", (0, 0, 391, 724)),
    "walkegraw_2": ("walk_egypt_strip", "canvas", (391, 0, 835, 724)),
    "walkegraw_3": ("walk_egypt_strip", "canvas", (835, 0, 1291, 724)),
    "walkegraw_4": ("walk_egypt_strip", "canvas", (1291, 0, 1735, 724)),
    "walkegraw_5": ("walk_egypt_strip", "canvas", (1735, 0, 2172, 724)),
    "herodium": ("herodium", "alpha", None),  # BiRefNet drops the hill; the source alpha is a clean silhouette
    "magi": ("magi", "trim", None),
    "pig": ("pig", "trim", None),  # painted checkerboard background: BiRefNet removes it  # BiRefNet keeps the flag/milestone and drops the road itself
}
PROP_MAX = 1400


def remove_sky(bgr, sky_boxes):
    """Alpha 0..1 with the sky removed: sky colours sampled from `sky_boxes`, seeds for GrabCut, then only the
    background connected to the top edge is dropped (sky seen through the gate stays)."""
    h, w = bgr.shape[:2]
    lab = cv2.cvtColor(cv2.GaussianBlur(bgr, (0, 0), 1.5), cv2.COLOR_BGR2LAB).astype(np.float32)
    samples = np.concatenate([lab[y0:y1, x0:x1].reshape(-1, 3) for x0, y0, x1, y1 in sky_boxes])
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1)
    _, _, centres = cv2.kmeans(samples, 8, None, crit, 3, cv2.KMEANS_PP_CENTERS)
    dist = np.min(np.linalg.norm(lab[:, :, None, :] - centres[None, None], axis=3), axis=2)
    L = lab[..., 0]
    mu = cv2.blur(L, (7, 7))
    texture = np.sqrt(np.maximum(cv2.blur(L * L, (7, 7)) - mu * mu, 0))

    def from_top(m):
        _, lbl = cv2.connectedComponents(m.astype(np.uint8), connectivity=4)
        return np.isin(lbl, list(set(np.unique(lbl[0])) - {0}))

    mask = np.full((h, w), cv2.GC_PR_FGD, np.uint8)
    mask[from_top((dist < 16) & (texture < 9))] = cv2.GC_PR_BGD
    mask[from_top((dist < 9) & (texture < 5))] = cv2.GC_BGD
    for x0, y0, x1, y1 in sky_boxes:
        mask[y0:y1, x0:x1] = cv2.GC_BGD
    mask[int(0.38 * h):] = cv2.GC_FGD  # everything below the wall tops is city
    cv2.grabCut(bgr, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    sky = from_top((mask == cv2.GC_BGD) | (mask == cv2.GC_PR_BGD))
    alpha = cv2.GaussianBlur((~sky).astype(np.float32), (0, 0), 0.8)  # soft 1-px edge
    return alpha


if sys.argv[2:3] == ["--list"]:
    print(" ".join([*ITEMS, *PROPS]))
    sys.exit()
names = sys.argv[2:] or [*ITEMS, *PROPS]
session = new_session("birefnet-general")
OUT.mkdir(parents=True, exist_ok=True)
mpath = root / "src/cast-manifest.json"
manifest = json.load(open(mpath)) if mpath.exists() else {}
for name in names:
    prop = name in PROPS
    src, box, factor, half = (PROPS[name][0], PROPS[name][2], 1.0, False) if prop else ITEMS[name]
    mode = PROPS[name][1] if prop else None
    im = cv2.imread(str(SRC / f"{src}.png"), cv2.IMREAD_UNCHANGED)
    if box:
        x0, y0, x1, y1 = box
        im = im[y0:y1, x0:x1]
    if im.shape[2] == 4:  # flatten baked glow onto black (as the generator showed it)
        a = im[..., 3:4].astype(np.float32) / 255
        rgb = (im[..., :3].astype(np.float32) * a).astype(np.uint8)
    else:
        rgb = im[..., :3]
    if mode == "scene":
        rgb = im[..., :3].copy()
        alpha = remove_sky(rgb, PROPS[name][3])
        h, w = alpha.shape
        fade = lambda n, k: np.clip(np.arange(n) / (k * n), 0, 1) ** 1.5  # noqa: E731
        alpha *= np.minimum(fade(w, 0.05), fade(w, 0.05)[::-1])[None, :] * fade(h, 0.12)[::-1][:, None]
        scale = min(1.0, PROP_MAX / w)
        rgba = cv2.resize(np.dstack([rgb, (alpha * 255).astype(np.uint8)]), (round(w * scale), round(h * scale)), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(OUT / f"{name}.png"), rgba)
        manifest[name] = [rgba.shape[1], rgba.shape[0]]
        print(f"{name:18s} {rgba.shape[1]}x{rgba.shape[0]}")
        continue
    if mode == "frame":
        rgb = im[..., :3]  # the scene's own alpha is a noisy vignette: ignore it
        h, w = rgb.shape[:2]
        r = round(0.06 * h)
        mask = np.zeros((h * 4, w * 4), np.uint8)  # 4× supersampled rounded rectangle
        cv2.rectangle(mask, (4 * r, 0), (4 * (w - r), 4 * h), 255, -1)
        cv2.rectangle(mask, (0, 4 * r), (4 * w, 4 * (h - r)), 255, -1)
        for cx, cy in [(r, r), (w - r, r), (r, h - r), (w - r, h - r)]:
            cv2.circle(mask, (4 * cx, 4 * cy), 4 * r, 255, -1)
        mask = cv2.resize(mask, (w, h), interpolation=cv2.INTER_AREA)
        scale = min(1.0, PROP_MAX / w)
        rgba = cv2.resize(np.dstack([rgb, mask]), (round(w * scale), round(h * scale)), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(OUT / f"{name}.png"), rgba)
        manifest[name] = [rgba.shape[1], rgba.shape[0]]
        print(f"{name:18s} {rgba.shape[1]}x{rgba.shape[0]}")
        continue
    if mode == "alpha":
        a = im[..., 3].astype(np.float32) / 255
        a = np.clip((a - 0.75) / 0.2, 0, 1)  # the glow fringe is semi-transparent: keep only the solid art
        a = cv2.GaussianBlur(cv2.erode(a, np.ones((5, 5), np.uint8)), (0, 0), 0.8)
        cut = np.dstack([cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2RGB), (a * 255).astype(np.uint8)])
        rgb = im[..., :3]
    else:
        cut = None
    if cut is None:
        cut = np.array(remove(Image.fromarray(cv2.cvtColor(rgb, cv2.COLOR_BGR2RGB)), session=session, post_process_mask=True))
    alpha = cut[..., 3].astype(np.float32) / 255
    # tighten the matte by ~1 px so no checkerboard/glow fringe survives, keep it soft
    alpha = cv2.GaussianBlur(cv2.erode(alpha, np.ones((3, 3), np.uint8)), (0, 0), 0.7)
    alpha[alpha < 0.04] = 0
    ys, xs = np.where(alpha > 0.1)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    if mode == "canvas":
        y0, y1, x0, x1 = 0, alpha.shape[0], 0, alpha.shape[1]
    rgb, alpha = rgb[y0:y1, x0:x1], alpha[y0:y1, x0:x1]
    h = y1 - y0
    if half:  # fade out the bottom of waist-up crops instead of a hard cut
        ramp = np.clip((h - np.arange(h)) / (0.14 * h), 0, 1) ** 1.5
        alpha = alpha * ramp[:, None]
    scale = min(1.0, PROP_MAX / (x1 - x0)) if prop else STANDING / (h * factor)
    size = (max(1, round((x1 - x0) * scale)), max(1, round(h * scale)))
    rgba = np.dstack([rgb, (alpha * 255).astype(np.uint8)])
    rgba = cv2.resize(rgba, size, interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
    cv2.imwrite(str(OUT / f"{name}.png"), rgba)
    manifest[name] = list(size)
    print(f"{name:18s} {size[0]}x{size[1]}")

json.dump(dict(sorted(manifest.items())), open(mpath, "w"), indent=1)
