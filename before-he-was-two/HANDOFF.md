# Handoff: "Before He Was Two: Jesus' First 1,000 km" (continue here)

Channel **Called to Serve** (@CalledtoServe_18 YouTube + Instagram): Christian history on a satellite map.
Repo `prasadpolnatii/ai-animations`, work branch **`ccr-becfc49e-6levas`** (was `ccr-408ad146-5lse4x`) (commit + push there; no PRs
unless asked). Project folder: `before-he-was-two/`. Also read the repo-root `HANDOFF.md` and the
`calledtoserve-style` skill for the channel's house rules.

## Status (Dec 2 2026)

- **Preview 4 approved with tweaks; finals rendered** (see "Finals" below). Changes since preview 3:
  - 0:50 Temple (b05): the user's Veo clip `Travelers_approaching_limestone…` (`TempleFlow`,
    `public/flow/temple.mp4`), muted, 1.07× crop, mark painted out, standard top scrim, 0.85× speed
    baked in by `scripts/prep-flow.py` (FIXED; last frame holds into the dip). Wing flaps
    (`sfx/wings.wav`) land as the doves cross the upper facade. The painted Temple was removed.
  - 1:14 Herodium (b08): the user's Veo clip (`HerodiumFlow`), muted, mark painted out, strong scrim,
    "The Herodium" pin.
  - 1:33 Herod's order (b10): painted night shot `src/shots/Order.tsx` (red flare + drum, torches,
    red "vicinity" ring, the warned window, the family's lantern leaving; no violence shown).
  - Ancient-region pop-up lift (`LiftedRegion` in Globe.tsx, schedule `REGION_LIFTS` in timeline.ts):
    Galilee/Judea/Egypt on "every step", Galilee→Samaria→Judea as the walker crosses them, Judea
    (0.8) on "passed by Judea", Galilee warm-gold as the return line reaches Nazareth. The return
    journey is 236 frames so the line lands on the word "Nazareth".
  - Cover: `ThumbnailGlobe` ("Before He was two. / About 1,000 km.", MATTHEW 2 · LUKE 2), globe with
    `borders={false} overlays={false}`. PUBLISH.md written.
- Work branch in this session: `ccr-becfc49e-6levas` (holds all of `ccr-408ad146-5lse4x` plus this).

## Finals (commands)

```
npx remotion render BeforeHeWasTwo out/final-raw.mp4 --codec=h264 --crf=14 --color-space=bt709 --concurrency=4 --gl=angle
TP=-1.8 LIMIT=0.75 bash scripts/master.sh out/final-raw.mp4 out/bhwt-1080x1920.mp4    # -15.0 LUFS, <= -1.4 dBTP
BITRATE=18M bash scripts/upscale-4k.sh out/bhwt-1080x1920.mp4 out/bhwt-4k-2160x3840.mp4 # < 400 MiB
npx remotion still ThumbnailGlobe out/thumbnail-4k-globe.png --scale=2 && ffmpeg -i out/thumbnail-4k-globe.png -q:v 3 out/thumbnail-4k-globe-youtube.jpg
```

## Next steps (in order, each only after the user approves the previous)

1. (done) 9:16 finals, cover, PUBLISH.md. Next, only if the user asks:
2. 16:9 half-res preview (`REMOTION_FORMAT=wide`) — the Flow clips are 9:16, so in 16:9 they stand
   in a centred column over a blurred copy. Suggest the user make 16:9 Veo versions for the YouTube
   flagship (I already pushed back on this once; offer, don't insist).
3. Finals: 9:16 1080×1920; 16:9 1920×1080, then 4K via `scripts/upscale-4k.sh` (Lanczos, H.264,
   `BITRATE=18M`, file must stay < ~380 MiB to send). Master every render with `scripts/master.sh`.
4. Covers (9:16 + 16:9, "BEFORE HE WAS TWO." / "ABOUT 1,000 KM.", pill "MATTHEW 2 · LUKE 2";
   `ThumbnailWide`/`ThumbnailGlobe` in Root.tsx still hold Paul content — redo), PUBLISH.md (title,
   description, tags; suggest ticking YouTube's "altered or synthetic content" box for the Veo clips).
5. Telugu track: natural, warm, flowing documentary Telugu (respectful ఆయన, full sentences), user
   records in ElevenLabs v4; place with an adapted `paul/audio/place_vo_te.py`; render audio only
   with `REMOTION_LANG=te` for YouTube multi-language audio.

## User's standing rules

- Always a half-res preview (540×960, full audio) before any final, unless they explicitly skip it.
- Hooks every 10–15 s; one tag/card at a time; no text-on-text overlaps.
- Narration never sped past 1.05×; 30 ms fades; whispers lifted.
- Master −15 LUFS, true peak ≤ −1.5 dBTP (they accept anything below −1.0; current −1.3).
- `@CalledtoServe` watermark bottom right. No modern country flags or borders.
- Honesty on screen: scripture vs tradition, "probably", "measured on our map".
- "If my view is not good pushback me" — push back when warranted.
- Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` +
  `Claude-Session: https://claude.ai/code/session_012C66eoZS53PZtLJiZiwSej`

## How it's built

- Remotion 4.0.547 + Three.js. Browser: `export REMOTION_BROWSER_EXECUTABLE=/opt/pw-browsers/chromium_headless_shell`.
- Preview: `npx remotion render BeforeHeWasTwo out/x-raw.mp4 --scale=0.5 --concurrency=4 --gl=angle --log=error`
  (~13–15 min), then `bash scripts/master.sh out/x-raw.mp4 out/x.mp4`.
- Stills: `node scripts/stills.mjs <CompId> 0.5 <dir> <frames...>` (film frames; map frame = film − 309).
- Timeline is narration-driven: `src/narration.json` (line starts + word marks), `src/timeline.ts`
  (PAD breaths, beats, camera Hermite keys, SHOTS = beats with `shot`), `src/data.ts` (stops, BEATS,
  REGIONS, Magi options). Total 4882 frames (162.7 s). Counter: 112 → 131 → 520 → 993 km.

### Shots (`src/shots/index.tsx`)
- Own 3D (Three.js kit `src/three/kit.tsx`): `star` (intro), `caravan`, `herodium`.
- Google Flow assets (`src/shots/Flow.tsx`, files in `public/flow/`): `dusk` (Man walking with donkey),
  `house` (still image, Ken Burns, sparkle inpainted; labels "Guest room · full" with a y-guard so it
  fades before 26% of frame, "The manger"), `shepherds` (light burst retimed onto "Then the sky blazed"),
  `gifts` (tracked Gold / Frankincense / Myrrh labels), `flight` (letterboxed source: `box={[152,1618]}`),
  `pyramids`. All muted, ≥1.07× scale (crops the Veo mark). Shepherds + pyramids have a top scrim.
  Clips were retimed to 30 fps with `scripts/prep-flow.py <uploads dir>` (motion-interpolated, CRF 18).
  Old low-poly versions remain in Dusk.tsx etc. (unused).

### Map (`src/components/Globe.tsx`, `SatelliteGlobe.tsx`)
- 3D tilt: `src/tilt.ts` — a homography after the d3 orthographic projection (pivot GLOBE_CX/CY,
  distance 1800, pitch 40°, yaw drift), inverted per pixel in the shader (with LOD + blue haze); vector
  layers go through `tiltProjection`. Windows: road, temple, herod, home (home holds into the outro).
- Stem pins for places (`layoutPins`), distance rulers (`src/components/Rulers.tsx`: 112 km;
  520 km SO FAR; 993 km IN ALL; ~1,700 km BY TRADITION, dashed).
- Regions: `scripts/build-regions.mjs` → `src/regions.json` (Herodian borders along the Jordan/shores,
  clipped to Natural Earth 10 m coast, lakes cut out; Egypt = Delta + Nile valley) and
  `src/shores.json` (coast + lakes + Jordan for the cyan shoreline glow).
  Lakes and the Jordan are traced from the texture: `scripts/build-water.py` → `src/water.json`.
- Relief: `scripts/build-relief.py C1.tif` bakes a hillshade (NASA GEBCO elevation tile C1, 120 px/deg:
  `https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/topography/gebco_08_rev_elev_C1_grey_geo.tif`)
  into `public/textures/earth-levant-240-relief.jpg` and `earth-europe-mena-relief.jpg`.
- Intro hook card has no box (text with shadow only).

### Sound (`src/components/Soundtrack.tsx`)
- Narration: `public/audio/vo/*.wav` (18 lines, `audio/split_vo.py`).
- Music: `public/audio/music/star-of-bethlehem.wav` → 2.5 s equal-power crossfade on Herod's order into
  `flight-sunrise.wav`, whose swell (112.0 s) lands on the pyramids sunrise; ducked −13 / −11 dB under
  voice, −4 dB more under the whispers (b10, b11).
- Shot ambience beds (earshot, `public/audio/amb/`): wind, crickets, campfire, dawn birds, sheep, owl;
  light-swell + gong on the shepherds' blaze.

## Environment notes

- Tools present: Whisper (`~/.shorts-skill/bin/whisper`), `~/.audio-venv/bin/python`, earshot
  (`~/earshot/.venv/bin/earshot`), ffmpeg, OpenCV in `~/.shorts-skill`. eoimages.gsfc.nasa.gov hangs;
  use assets.science.nasa.gov.
- claude-mem 17.1.3 was installed in this (ephemeral) container at the user's request, provider = their
  Claude plan, cloud sync off; it won't persist to new containers.
