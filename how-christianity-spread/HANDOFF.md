# Handoff: "To the Ends of the Earth: How Christianity Spread Across the World" (16:9)

Channel **Called to Serve**. Repo `prasadpolnatii/ai-animations`, branch `ccr-becfc49e-6levas`.
Read `BLUEPRINT.md` (approved plan, scene by scene) and `SCRIPT.md` (approved narration with sources).

## Status (Dec 2 2026)

- The 4 ElevenLabs takes are in `audio/takes/` (A–D, 11:55 of speech), split into the 44 scene lines
  (`public/audio/vo/S1.wav`… and `src/narration.json` with every word's time).
- Film length on the recorded timing: **12:37**.
- **Built: Cold Open + Chapter I (S1–S7).** Preview sent: `out/ete-ch1-preview-960x540.mp4` (0:00–1:55,
  narration + SFX, no music yet). Waiting for the user's notes, and for the 4 Google Flow Music cues.
- Next: Chapter II (S8–S14: Nero/Perpetua, Dura-Europos, Armenia, Milan, the Nicaea showpiece, Ezana's
  coin, Theodosius), with hero cards Perpetua's diary, Dura-Europos, Nicaea and Ezana's coin.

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
