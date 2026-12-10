# ChatGPT prompts: Paul for the Shipwreck reel ("Why Malta celebrates a shipwreck")

Paul is the only new character. Everyone else (sailors, the ship hull) is already in `public/cast/`.
Until `paul_*.png` exists, the reel uses the built-in SVG stand-in.

Make all moods in **one ChatGPT conversation**: create the first image, then ask for each mood with
"same character" in that chat, so the face, outfit and colours stay identical.

**Paste this style block first** (the same block the Jonah cast used, but set in the 1st century AD):

> **STYLE:** Stylized 3D animated feature-film character render, soft rounded shapes, clay-like
> subsurface skin, soft studio lighting from the upper left, gentle rim light, rich but natural colours.
> Roman Eastern Mediterranean, 1st century AD, historically plausible clothing. Full body, standing,
> centred, whole figure visible with the feet touching the bottom of the image, no ground, no shadow,
> no text, no frame. **Transparent background (PNG with alpha).** Portrait 1024×1536.

## Paul: `paul_<mood>.png`

> The apostle Paul, about 60, a short, wiry Jewish man with warm olive skin, a balding head with a
> fringe of grey-brown hair, a full greying beard and intense, kind eyes. He wears a plain rust-red
> wool travelling cloak over an undyed linen tunic, a leather belt and worn sandals. Light iron shackles
> on his wrists, with a short loose chain (he is a prisoner on his way to Rome). Facing the viewer,
> turned slightly to his left (the viewer's right). Expression: **neutral, calm.**

Then, in the same chat, one image each: *"Same character, same outfit, same camera and lighting; only
change the expression and pose to:"*

| file | expression and pose | used at |
|---|---|---|
| `paul_neutral.png` | the first image | "the apostle Paul is a prisoner" (Caesarea), and on deck after "Not one of you will die" |
| `paul_shout.png` | urgent warning, one arm raised, pointing, mouth open | "This voyage will end in disaster!" (Crete) |
| `paul_sad.png` | arms lowered, head shaking, disappointed | "Nobody listens." |
| `paul_worried.png` | gripping his cloak against the wind, braced, eyes up at the sky | the storm, on deck |

Save each as a PNG with a transparent background, put them in `video/public/cast/`, then run
`tools/cast_prep.py` (see `HANDOVER.md`) so the cut-outs share the cast's 1000 px standing scale.
