# Progress

## Plan
1. [x] One still of the city from above
2. [x] One still for each shot, restyled after seeing the original Jakarta film (style and energy, not its shots)
3. [ ] Low-resolution preview of all 20 seconds: waiting for feedback
4. [ ] Final render, only after the preview is approved
5. [ ] Sound (not part of the 20-second brief)

## Shots (one continuous move)
- 0-4 s: out of the clouds. A burning ring runs out from the landmark and builds 16,104 buildings.
- 4-10 s: dive to Fifth Avenue, 4.4 m above the road, north against the traffic, then up the facade.
- 10-15 s: hold at 1,000 m. A cyan radar ring sweeps the area. Cyan is used nowhere else.
- 15-20 s: the grid goes dark towards the landmark. One window on the 64th floor stays on. Map credit.

## Where things are
- `src/film/timeline.ts`: every timed event (ring, scan, blackout, clouds, glitches, shutter).
- `src/film/camera.ts`: camera keys. `npm run check-path` tests 2,401 moments against all building volumes.
- `src/scene/Pipeline.tsx`: motion blur (several moments per frame, smeared along the camera path), mirror, bloom, grade.
- `src/scene/Street.tsx`, `scripts/street-kit.mjs`: signs, awnings, lamps, signals, people, steam.
- `src/scene/Subject.tsx`: the room behind the last window. The person is made of simple shapes, not a real person.
- `scripts/render.mjs`: chunked render that can be resumed.

## Settings and fixes worth keeping
- 2,339 core buildings, 97% with a measured height. The rest are estimated from the building id.
- Some towers map only their upper setbacks as parts, so the outline becomes the base (Empire State Building).
- A building sinks by its tallest part plus 16 m before the ring arrives, or its top floats in the dark.
- Windows use an exact box filter plus coarser cells far away, which stops flicker.
- The shutter is shorter on the street (0.35 instead of 0.85 of a frame), so signs and people stay readable.
- Several tabs in one browser crash without a graphics card. Separate browsers do not.
- The 3D renders at the output size, so `--scale` really makes previews faster.
- Overpass servers are often busy. The script rotates through them; just run it again.
