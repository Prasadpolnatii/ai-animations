# Concept D: "CHRISTIANITY · AD 30 → TODAY" (Remotion)

A 1280×720 composition with a portrait, a lit map of the Roman Mediterranean, Judaea highlighted and the first routes of the spread.
The last frame is the thumbnail. The whole 7 s timeline is a short reveal you can use as a Short, a community post or an end-screen.

| Command | Output |
|---|---|
| `npm run dev` | Remotion Studio. Edit the headline, dates and place label live in the props panel. |
| `npm run still` | `../output/christianity-ad30-today-2560x1440.png` (frame 209 at 2×) |
| `npm run video` | `../output/christianity-ad30-today-reveal.mp4` (7 s, 30 fps) |
| `npm run assets` | Rebuilds `public/basemap.jpg` and `public/portrait.png` |

How it is built:
- `scripts/basemap.py` pre-renders the map raster in the same orthographic projection as `src/geo.ts`:
  - colour from NASA Blue Marble, relief from the elevation map, and a crisp land mask from the Natural Earth 1:10m land rings (`scripts/land-rings.mjs`)
  - graded deep navy and bronze, with warm light around Judaea
- `scripts/portrait_alpha.py` cuts the portrait (`../art/jesus-portrait.png`) out of its near-black background.
- `src/geo.ts` covers the projection, the coastlines, the outline of Judaea and Galilee around AD 30 (approximate, not a modern border) and the route corridors:
  - Jerusalem to Antioch, Asia Minor, Corinth and Rome
  - Gaza to Alexandria, Cyrene and Carthage
  - Damascus to Edessa and Nisibis
  - Iconium to Nicaea and Constantinople
- `src/ConceptD.tsx` is the composition:
  - the map zooms out from Judaea and the highlight pulses in
  - routes draw with `evolvePath` (`@remotion/paths`), led by a travelling head; each city node springs in when the head reaches it
  - the portrait slides in, the headline box wipes in, and the arrow draws.
