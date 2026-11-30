---
name: calledtoserve-style
description: The Called to Serve channel's house style for its Bible-on-the-map videos (Shorts, Reels, 16:9 YouTube) and covers - look, motion, type, colour, audio, honesty rules and delivery. Use whenever making or changing a Called to Serve video, cover, lower third, logo sting or any animation for the channel, together with motion-design (timing and easing), the Remotion skills, text-to-lottie or GSAP.
---

# Called to Serve: house style

Christian history on a satellite globe. Calm, documentary, cinematic: the story and the map lead,
nothing decorative competes with them. Engines: Remotion + Three.js projects in this repo
(`paul/` is the latest and most complete; copy it to start a new story). Read `HANDOFF.md` first.

## Motion (apply motion-design with these channel constants)

- **Personality: Premium / cinematic.** No bounce on maps, routes or text, except the one small
  pop of a place dot or a lifted country (overshoot ≤ 10%).
- **Signature curves** (Remotion `Easing.bezier`):
  - camera and on-screen moves: `(0.65, 0, 0.35, 1)`; the camera is one continuous Hermite curve
    through each beat's framing (`src/timeline.ts`), never a cut on the map
  - cards and text in: `(0.16, 1, 0.3, 1)` over ~14 frames, rising 40 px; out faster (~9 frames)
  - routes: `(0.45, 0, 0.25, 1)`; walked legs advance a dash at a time and pause at each town,
    sea legs glide
- **Durations at 30 fps:** card in 14 f, card out 9 f, label 8 f, place dot pop 10 f, country lift
  14 f. Hooks or cliffhangers every 10–15 s.
- **One tag or card at a time**, fully out before the next comes in. No text on text.
- **Three layers** (motion-design): primary = route/camera; secondary = labels, lifted country,
  KM counter; ambient = lantern flicker, clouds, rain, satellite light. Keep ambient subtle.

## Look

- Satellite globe (NASA Blue Marble) running to the bottom edge, no dark band. A light veil under
  a compact translucent header. Max globe radius 5600 px (texture limit).
- Watermark `@CalledtoServe` bottom right, soft shadow, no band.
- Flags at about a quarter strength (routes must read over them); one country lifts per arrival
  at most, only where it matters.
- Labels: Oswald 600 caps on navy pills (`#0b1026`) with a thin gold edge.
- 3D inserts (storm, wreck): built in code, grain on, vignette, dips to white or black in and out.

## Type and colour

- Fonts (in each project's `public/fonts`): **Oswald** (display, HUD, cards), **Inter** (body),
  **Montserrat 900** (covers only).
- Colours: gold `#ffc93c` (UI accent, titles), hook gold `#F5C736` (covers, CTA pill), navy
  `#0b0d17` / `#0b1026` (backgrounds, pills), white text with a dark shadow. Journeys:
  ivory `#f3ead2`, gold `#ffc93c`, cyan `#5ad1ff`, coral `#ff8a6e`, violet `#c7a6ff`.
- Restraint (as in text-to-lottie's design-taste): no extra cards, borders, glows or dividers
  unless they do a job.

## Covers

Black background, one clean whole-Earth globe with a blue rim, a two-line Montserrat hook (white
line, gold line), a small scripture pill, the vertical "calledtoserve" mark. 9:16 covers keep
everything inside the middle 3:4 band (Instagram grid); 16:9 puts the hook left, globe right.
Export 4K JPG under 2 MB. Template: `paul/src/ThumbnailGlobe.tsx`.

## Audio

- Narration: ElevenLabs v4 takes split by Whisper word timings, 30 ms fades on every cut, whispers
  lifted, never sped up past 1.05× (`audio/split_vo.py`, `audio/level_vo.py`).
- Music under the voice −12 to −14 dB; sound effects from earshot.
- Master −15 LUFS, true peak ≤ −1.5 dBTP (`scripts/master.sh`).

## Honesty on screen

Scripture vs tradition labelled; "probably", "at least", "the text doesn't say" where true;
distances measured on our map and said how; capacities are not crowd counts.

## Workflow and delivery

- Script first (ElevenLabs tags, numbers spelled out, no ellipses), then build.
- Always a half-res preview before any final; the final only on the user's "render".
- 16:9 from the same project: `REMOTION_FORMAT=wide`; 4K by Lanczos upscale (`scripts/upscale-4k.sh`).
- Files sent to the user must stay under ~380 MiB (the send limit was 400 MiB).

## Which vendored skill for what

| Need | Skill |
| --- | --- |
| Timing, easing, choreography of any move | `motion-design`, with the constants above |
| Remotion code, captions, maps, render | `remotion-*` |
| 3D shots | `threejs-*` |
| Lower thirds, logo sting, CTA or icon animation as a Lottie | `text-to-lottie` (player in `lottie-studio/`), then `@remotion/lottie` |
| HTML/GSAP videos (HyperFrames) | `hyperframes*`, `gsap-core`, `gsap-timeline`, `gsap-plugins` (DrawSVG, MotionPath for routes) |
| Sound effects, checking a mix | `earshot`, `real-sound` |
