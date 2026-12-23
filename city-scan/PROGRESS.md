# Progress

## Plan (each step waits for feedback)
1. [x] One still of the city from above: `--frame=118`
2. [ ] One still for each shot
3. [ ] Low-resolution preview of all 20 seconds
4. [ ] Final render, after the preview is approved

## Built
- `scripts/fetch-map.mjs`: OpenStreetMap download in small cached tiles. Never runs during renders.
- `scripts/build-city.mjs`: buildings (with `building:part` shapes), roofs, roads, lane lines, crosswalks, lamps.
  Also writes building volumes to `city.json` for the camera collision check in step 2.
- `src/scene`: shaders for buildings, wet ground, sky and clouds, traffic, rain; own bloom, grain and vignette.
- `src/film`: camera, timeline, overlay.

## Shots
- 0-4 s drop through clouds, buildings rise: camera keys done
- 4-10 s down Fifth Avenue at street level: to do (needs car bodies, lamp posts, steam)
- 10-15 s pull up, radar ring from the landmark: to do (cyan is reserved for this)
- 15-20 s push in, all windows off except one, map credit: to do

## Settings and fixes worth keeping
- 2,339 core buildings, 97% with a measured height. The rest are estimated from the building id.
- Some towers map only their upper setbacks as parts, so the outline becomes the base (Empire State Building).
- Windows use an exact box filter plus coarser cells far away, which stops flicker.
- Ground is drawn first in painter's order without depth, which stops z-fighting.
- Bloom drops invalid pixels, so one bad value cannot blacken a frame.
- The 3D renders at the output size, so `--scale=0.3334` gives fast previews.
- Overpass servers are often busy. The script rotates through them; just run it again.
