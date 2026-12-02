# Handoff: "To the Ends of the Earth: How Christianity Spread Across the World" (16:9)

Channel **Called to Serve**. Repo `prasadpolnatii/ai-animations`, branch `ccr-becfc49e-6levas`.
Read `BLUEPRINT.md` (approved plan, scene by scene) and `SCRIPT.md` (approved narration with sources).

## Status (Dec 2 2026, later)

- **Script v2 approved** (`SCRIPT.md`, 38 scenes, 69 hook moments; v1 kept as `SCRIPT-v1.md`, its takes in
  `audio/takes-v1/`). **Shot plan approved** (`SHOTS.md`: 12 cinematic shots, 9 Veo prompts for the user,
  3 built in 3D).
- v2 takes recorded (10:24 of speech) and split into S1–S38 (`public/audio/vo`, `src/narration.json`).
  Whisper artefacts checked ("country" in S28, "kingdom" in S24 are 0.04–0.16 s ghosts, not words).
- Chapter I re-cued to v2, with the cold-open teaser (the globe whips to Ireland, Rome, Xi'an and Kongo as
  each mystery is named). **BLUEPRINT.md still has v1 scene numbers: SHOTS.md + SCRIPT.md are current.**
- 3D ocean shots built (`src/sea/`: Jonah's sea with sunrise/night moods, `Caravel.tsx` with caravel and
  square rigs): compositions `Shot-Atlantic`, `Shot-Crossing`. Preview `out/ete-ocean-shots-960x540.mp4`.
- 10 Veo clips in `public/footage/` (review in SHOTS.md: 05 Nicaea and 09a Constantinople to regenerate).
- Score: 6 Google Flow Music cues (`public/audio/music/cue1..6.flac`, one per chapter; cue 1 also covers the
  cold open, cue 6 the outro, aligned so its ending lands on the last frame). `Score` in
  `components/Soundtrack.tsx`: 2.5 s equal-power crossfades at each chapter card, 13 dB under the voice
  (measured LUFS per cue), lifting 11 dB in the pauses.
- Cold open: a far Earth pushes in onto Jerusalem on "one city", then pulls back for "Today, 2.3 billion".
- Chapter I v3 preview sent (`out/ete-ch1-v3-preview-960x540.mp4`).
- Chapter II built (S8–S14) and previewed (`out/ete-ch2-preview-960x540.mp4`): Rome/Carthage, the Perpetua
  shot, the Dura-Europos and Ezana hero cards, Armenia and Aksum lifts, the empire red → ivory (313) → gold
  (380), Nicaea's ~280 converging lines, the 395 seam foreshadowed. No Nicaea Veo shot until 05 is
  regenerated. Next: Chapter III (S15–S18).

## Rules (the user's)

- Verified facts only: every on-screen claim tagged SCRIPTURE or HISTORY, with its source; no traditions.
- Half-res preview before any final; finals only on the user's go-ahead.
- Master −15 LUFS, true peak ≤ −1.5 dBTP (`TP=-1.9 LIMIT=0.75 bash scripts/master.sh in out`).
- Hero visuals are all built in Remotion (no Google Flow images). Hard chapters: symbolic icons only.
- The "est. Christians" line only from 1910 (Pew); before that it is hidden (S1 shows 2020).

## How it's built

- Remotion 4.0.547. Browser: `export REMOTION_BROWSER_EXECUTABLE=/opt/pw-browsers/chromium_headless_shell`.
- Narration: `~/.shorts-skill/bin/python -I audio/words.py audio/takes/{A,B,C,D}.wav` (faster-whisper,
  VAD on, no carry-over: it skipped words without), `~/.audio-venv/bin/python -I audio/gaps.py` (no
  untranscribed speech), `~/.audio-venv/bin/python -I audio/split_vo.py` (one hand-set cut: `CUT`).
- `src/timeline.ts`: line starts (`PAD` adds chapter cards and breaths), `cue(line, word)`, the camera
  (Hermite keys), chapters. `src/tilt.ts`: 3D tilt windows. `src/scenes.ts`: every event (camera keys,
  tilts, territories, lifts, routes, pins, dots, pulses, captions, hero cards, years, SFX).
- `src/components/MapLayer.tsx` (satellite globe + data layers, `LiftedRegion`), `Overlays.tsx` (HUD,
  captions with evidence chips, icons, chapter and scripture cards), `Heroes.tsx` (animated hero cards).
- Territories: `node scripts/build-regions.mjs` → `src/regions.json` (approximate, clipped to the coast).
  Paul's route: `src/paul-route.json`, exported from `paul/src/data.ts`.
- Preview of a range: `npx remotion render EndsOfTheEarth out/x-raw.mp4 --frames=0-3460 --scale=0.5 --concurrency=4 --gl=angle`
  (~3.5 min for 2 minutes). Stills: `node scripts/stills.mjs EndsOfTheEarth 0.5 <dir> <frames…>`.
- The sandbox blocks pewresearch.org, Wikipedia and Our World in Data; web facts were checked with the
  WebSearch tool. The user's Google Drive is connected through Composio (read access).
