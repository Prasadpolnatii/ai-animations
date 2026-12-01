# Handoff: "Before He Was Two: Jesus' First 1,000 km" (continue here)

Channel **Called to Serve** (@CalledtoServe_18 YouTube + Instagram): Christian history on a satellite map.
Repo `prasadpolnatii/ai-animations`, work branch **`ccr-becfc49e-6levas`** (was `ccr-408ad146-5lse4x`) (commit + push there; no PRs
unless asked). Project folder: `before-he-was-two/`. Also read the repo-root `HANDOFF.md` and the
`calledtoserve-style` skill for the channel's house rules.

## Status (Dec 1 2026)

- **Preview 4** (`out/bhwt-preview4-540x960.mp4`) applies the user's preview-3 notes:
  - 0:50–0:59 (Temple, b05) was narration over a static map (9 km is ~30 px at the max zoom):
    now a painted 2D shot `src/shots/Temple.tsx` — the family walks the road up to Herod's Temple,
    "The Temple" pin, two turtledoves fly in on "two birds", the lamb they couldn't afford appears
    as a dashed outline on "lamb". Wings SFX (earshot `wings/flap` → `public/audio/sfx/wings.wav`).
  - 1:14–1:23 (Herodium, b08): the user's Veo clip `Herodium_fortress_at_night` replaces the 3D
    shot (`HerodiumFlow` in Flow.tsx, muted like every Flow clip, strong top scrim because the moon
    sits under the card, "The Herodium" pin below the fortress). Retimed by `scripts/prep-flow.py`.
  - 1:33–1:45 ("Herod was furious", b10): painted night shot `src/shots/Order.tsx` — the Herodium
    flares red (drum hit, earshot `bass_drum/orchestral` → `sfx/drum.wav`), torches march down the
    road, a red dashed ring = "Bethlehem and all its vicinity", one window glows gold on "But Joseph
    had been warned", their lantern leaves on "They left that night" with a coral dashed trail (the
    Egypt route colour). No violence shown; the town's lights go out only after the family is gone.
  - Shared 2D stage helpers: `src/shots/stage.tsx` (2400×1920 scene units, 9:16 and 16:9 slices).
  - Word marks for b05, b08, b10 added to `src/narration.json` (Whisper small).
- Waiting for the user's notes on preview 4. The 3D Herodium (`Herodium.tsx`) is kept but unused.
- Work branch in this session: `ccr-becfc49e-6levas` (holds all of `ccr-408ad146-5lse4x` plus this).

## Next steps (in order, each only after the user approves the previous)

1. Apply any notes on preview 4, re-render the 9:16 half-res preview, send.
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
