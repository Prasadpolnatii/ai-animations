# Your artwork → `public/cast/`

Drop transparent PNGs into `public/cast/` with the names below and re-render. Nothing else to change:
each file replaces the built-in drawing automatically, and anything you haven't supplied keeps the built-in one.

Check every slot in one image:

```bash
npx remotion still CastSheet out/cast-sheet.png   # green label = your PNG, orange = built-in
```

## Rules for every file

* **PNG with a transparent background**, trimmed close to the artwork (no big empty margins).
* **Characters:** full body, **feet on the bottom edge**, centred left-right, facing the viewer or slightly
  **to the right** (the code mirrors them when they need to face left).
* Size: about **2× the largest size on screen** (column "min width"), so they stay sharp.
* Same style, line weight and lighting across the set. A mix of your art and the built-in chibis will look
  inconsistent, so swap a whole scene's cast at once.

## Characters

Lookup order: `<name>_<mood>.png` → `<name>.png` → built-in. One `<name>.png` alone is enough to start; add
moods later.

| File(s) | Who / where | Moods used in the reel | min width |
|---|---|---|---|
| `jonah_<mood>.png` | Jonah, everywhere (ship, thrown, spat out, walking, preaching, close-up) | `neutral` `happy` `worried` `sad` `shout` `angry` | **1200 px** (close-up) |
| `sailor_<mood>.png` | sailor on the ship (left) | `neutral` `worried` `shout` | 300 px |
| `sailor2_<mood>.png` | second sailor (right); falls back to `sailor_*` | `neutral` `worried` | 300 px |
| `soldier.png` | Assyrian soldiers (hook) | `angry` (optional `soldier_angry.png`) | 300 px |
| `king_<mood>.png` | King of Nineveh | `worried` `sad` `happy` | 500 px |
| `citizen1…6_<mood>.png` | six townspeople; each falls back to `citizen_<mood>.png` / `citizen.png` | `worried` `sad` `happy` | 350 px |

Moods: `neutral`, `happy`, `worried`, `sad`, `angry`, `shout` (mouth open, yelling).

## Props

| File(s) | Notes | min width |
|---|---|---|
| `ship_back.png` + `ship_front.png` | Two layers so the crew stands **in** the boat: `ship_back` = mast and sail, `ship_front` = hull. Same canvas size for both, **5 : 4** (e.g. 1200 × 960), keel on the bottom edge, deck at about 30 % of the height from the bottom. Bow points **left**. A single `ship.png` works too, but then the crew stands in front of it. | 1200 px |
| `fish_closed.png` + `fish_open.png` | The great fish, **facing left**, mouth at the **left-middle**, same canvas for both, about **20 : 13** (e.g. 1400 × 910). Open = mouth wide (swallowing / spitting). | 1400 px |
| `city.png` | Nineveh (walls and gate). About **5 : 3**, base on the bottom edge. The gold "spared" glow is added in code. | 1000 px |
| `ticket.png` | Ticket paper with its printed text, **520 : 230** (e.g. 1040 × 460). The red "TARSHISH" stamp animates on top. | 1040 px |

## Not replaceable by PNG (they're map or text graphics)

Map, borders, pins, routes, captions, title slams, verse badges, speech bubbles, storm, rain, light rays,
steam, wake, ripples and cloud wipes are generated in code. Ask if you want any of these restyled.
