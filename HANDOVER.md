# Handover: calledtoserve "story on a map" reels

Branch: `ccr-ea10570e-h3pm7g` (push only here). Owner's channel: **calledtoserve** (Instagram Bible-story reels).
The owner is a React engineer. Keep chat replies short and practical.

## Rules from the owner
* **Don't spend ElevenLabs or image-generation credits** unless the owner explicitly asks. Everything so far
  uses free/local tools: Kokoro TTS, synthesized music/SFX, NASA/Natural Earth public-domain data, and a local
  BiRefNet cut-out model.
* The owner makes the 3D character art in ChatGPT and hands it over; we prep it and wire it in.
* Show stills or a contact sheet before a full re-render, then send the final MP4 (SendUserFile) and say how
  long the render took.

## What exists
* `analysis/`: breakdown of 16 reference reels (timelines, transcripts, playbook in `analysis/README.md`).
* `video/`: Remotion 4 project (React, 1080×1920, 30 fps). Episode `JonahReel` (59.5 s). See `video/README.md`.
  * `src/jonah/JonahReel.tsx`: every graphic keyed to word timestamps via `F('word', nth, offsetMs)`.
  * `src/components/`:
    * `MapLayer`: graded satellite, with `parchment` mode.
    * `MapOverlays`: `Region` (real borders, 3D lift, glow), `Pin`, `Route`, `Counter`.
    * `Text`: slams, captions with outline and scrim, verse badges, `Watermark`.
    * `Effects`: storm, wake, ripples, `CloudWipe`.
    * `Characters`: cast and props, with PNG slots.
  * Map pipeline:
    * `tools/geo.py`: Natural Earth 10m → `src/jonah/geo.json`.
    * `tools/grade.py`: bakes `public/{world,region}{,_parch}.jpg` from `assets/*_src.jpg`.
  * Audio:
    * `public/jonah/vo.wav`: Kokoro voice.
    * `tools/audio.py`: SFX and music.
    * The storm is ducked under the sailors' dialogue.
  * Latest render: `video/renders/jonah-reel.mp4`, 1080×1920, 30 fps, −14.5 LUFS, with the owner's 3D cast.
* Parchment (old map) look only at about 0:07–0:09 and 0:41–0:48. Full-colour satellite everywhere else.

## 3D cast: done (rendered 2026-12-05)
* All 20 character PNGs + props (`ship_front` hull, `fish_closed`/`fish_open`, `city`, `ticket`) are in
  `public/cast/`; originals in `video/assets/cast_src/`. CastSheet is all green.
* `tools/cast_prep.py` (BiRefNet, **one name per process**, ~9 GB RAM each):
  ```bash
  python3 -m venv /tmp/bgenv && /tmp/bgenv/bin/pip install "rembg[cpu]" opencv-python-headless
  cd video && for n in $(/tmp/bgenv/bin/python tools/cast_prep.py . --list); do
    OMP_NUM_THREADS=4 /tmp/bgenv/bin/python tools/cast_prep.py . $n; done
  ```
  Characters are normalised to standing adult = 1000 px; props are trimmed (`trim`), keep a shared canvas
  (`canvas`, the fish pair), a cropped scene with rounded corners (`frame`), or a cropped scene with the sky
  removed by GrabCut and soft left/right/bottom edges (`scene`, the city; BiRefNet can't cut a whole scene).
  All sizes go to `src/cast-manifest.json`.
* Code (`src/components/Characters.tsx`):
  * Cut-outs are sized from the manifest: standing adult = `1.7 × width` px on screen.
  * `castPick`: mood → `<name>.png` → nearest other mood of the same person → SVG.
  * citizen3–6 reuse citizen1/2, mirrored (`CITIZEN_STANDIN` / `CITIZEN_FLIP`).
  * Chibi kneel tilt/squash is off when the PNG is used.
  * Bare hull (not 5:4): crew feet at 30 % of the hull height, behind the rail; with no `ship_back.png`
    a shaded SVG mast + square sail (`MastAndSail`) is drawn behind the crew.
  * PNG ticket: stamp moves below the printed title.
  * Close-up steam fades out right after "FURIOUS" (`Steam` `end`); hook NINEVEH pin label lifted 64 px
    (`Pin` `labelLift`) to clear the soldiers.
* **Next:** owner swaps in the final voice and music, then re-render and re-measure loudness.
* Render: `npx remotion render JonahReel out/jonah-reel.mp4 --browser-executable=/opt/pw-browsers/chromium --concurrency=4 --codec=h264 --crf=20`
  (5 min 18 s). Instagram encode: `libx264 -crf 23 -preset slow`, audio
  `volume=5.2dB,alimiter=limit=0.71:level=disabled`, AAC 192k, `+faststart` → −14.5 LUFS, −1.7 dBTP.
  **Keep `level=disabled`:** alimiter's default auto-level pushes it to −13 LUFS / +0.6 dBTP. Re-measure the
  gain with `ebur128` if the mix changes.
* Latest: `video/renders/jonah-reel.mp4`.

### Art still wanted from the owner
* `ship_back` (mast + sail, same canvas as the hull): the boat is a bare hull now.
* `citizen2_happy`; full-body `king_happy` and `citizen1_*` (currently waist/thigh crops, faded);
  `king_worried` and `king_sad` as separate images; optional `citizen3–6`; optional Nineveh on a plain
  background (now shown as a rounded scene card).

## Shipwreck reel "Why Malta celebrates a shipwreck" (Acts 27–28, rendered 2026-12-10)
* Composition `ShipwreckReel` (`video/src/shipwreck/`): `script.json` (with a `sources` block citing every verse),
  Chatterbox voice B (raw take in `assets/shipwreck-vo-chatterbox-raw.wav` → same EQ, −19 LUFS), Whisper word
  timings via the new `tools/words.py` (hand fix: "as" → "is" at 8.44 s). 60.0 s; the last frame equals the first.
* Island highlights (`regions.json`: Malta+Gozo, Crete, Cyprus, Cauda/Gavdos, Sicily) are real Natural Earth 10m
  coastlines, drawn as `Region variant="slab"`. Routes: Caesarea → Fair Havens (Acts 27:1-8), the ghost plan to
  Rome, the storm to Cauda, the 14-day drift to St Paul's Bay. The parchment look is only for the 1848 maths
  (James Smith: Cauda → Malta ≈ 476 miles at ≈ 36 miles a day ≈ 13 days; Acts 27:27 "the fourteenth night").
* Cast: the owner's ship hull and sailors; **Paul has no PNG yet** (SVG stand-in). Prompts:
  `video/CAST_PROMPTS_SHIPWRECK.md` → `public/cast/paul_{neutral,shout,sad,worried}.png`.
* Music: "Ancient Map and Sea Storm II", plan `24@start,95@hurricane-300,140@But#2-300,60@crazy-300,148@So-300`,
  MUSIC_VOL 0.104 (bed −15.7 LUFS). Storm bed ducked under speech as in the Jonah reel.
* Fonts now come from `@fontsource` (same families): Google Fonts was unreachable from this container.
* The satellite mosaic is ~114 px/° around Malta; NASA GIBS was blocked, so Malta close-ups stop at z ≈ 640
  (the gold slab covers the island, the upscaled sea stays clean).

## Herod Short "The king who was terrified of a baby" (rendered 2026-12-08)
* Composition `HerodReel` (`video/src/herod/`), script/prompts `video/HEROD_SCRIPT_AND_PROMPTS.md`, voice B,
  owner's art (herod_*, herodium from its own alpha, magi, pig, walk_egypt_1..5 mirrored to head SW).
* Music: "Regal Tension to Hushed Chord" plan `0@start,24@Even-200,123@sends-300,136@Herod#3-300`, MUSIC_VOL 0.1362.
* Render the whole reel with `--concurrency=1` (nearly every shot is tilted; 3 min 8 s), scan frames, master
  `volume=2.7dB` + the oversampled limiter → −14.5 LUFS, −1.8 dBTP. Final `video/renders/herod-reel.mp4`.

## Christmas reel "How Rome Accidentally Fulfilled a 700-Year Prophecy" (rendered 2026-12-06)
* Composition `BethlehemReel` (`video/src/bethlehem/`): script v3 in `script.json`, Chatterbox voice (AUGUSTUS
  pitch −2, ADVISOR +2). Whisper `words.json` hand-fixed: "Judas Clans" → "Judah's clans", capitals,
  question marks. 49.97 s; the last frame equals the first (loop).
* Owner's 3D cast and props in `public/cast/` (augustus_*, advisor, joseph_*, mary_*, micah, manger, coin,
  decree, bethlehem, bread, roman_road as the Rome stage). Props and stand-ins: `src/components/Nativity.tsx`.
  `HebrewWord` = one RTL-isolated string in Frank Ruhl Libre.
* Sharper Holy Land map: `public/levant*.jpg` (Blue Marble NG 240 px/°, 28–38 E / 25–35 N, from "Before He Was
  Two"), baked with `tools/grade.py … levant`, feathered in `MapLayer` from zoom 90.
* Music: owner's Flow track "Imperial Tension to Peace" (`assets/music_src/`), plan
  `24@start,61@Rome-300,116@No-300`, `MUSIC_VOL` 0.123×0.85, `VO_VOL` 0.85 (headroom: SFX on loud words had
  clipped).
* v2 (2026-12-06): Galilee/Samaria/Judea "slab" regions (`Region variant="slab"`), Joseph+Mary walk cycle
  (`cast/walk_1..5`, `tools/walk_align.py`), 3D camera (`Cam.tilt/bank`; `project()` in lib/camera and MapLayer
  share the perspective, the map is clipped to 4W×3H before tilting, tilt ≤ 40°), denser SFX, voice "B"
  (raw Chatterbox in `assets/bethlehem-vo-chatterbox-raw.wav` → `lowshelf=g=6:f=170:w=0.7,equalizer=f=3200:t=q:w=1:g=1.5`,
  matched to −19 LUFS).
  **Render caveat:** tilted frames glitch (tiled/corrupt) when rendered in parallel. Re-render frames 470–1000 with
  `--concurrency=1 --muted`, splice them in with ffmpeg trim/concat, then scan every frame for isolated jumps
  (the check is in this session's notes: neighbour-difference test) before mastering.
* Master v2: `volume=2.7dB`, same limiter → −14.5 LUFS, −1.8 dBTP.
* Master: `aresample=192000,volume=2.9dB,alimiter=limit=0.80:attack=1:release=60:level=disabled,aresample=48000`
  → −14.5 LUFS, −1.6 dBTP. Oversampling the limiter is what holds the true peak. Final:
  `video/renders/bethlehem-reel.mp4`.

## Jonah reel v3 audio (rendered 2026-12-05)
* Voice: Chatterbox built-in male voice (`chatterbox` block in `src/jonah/script.json`: narrator 0.55, the
  shouted lines 0.8 / cfg 0.3) → `public/jonah/vo.wav`. Whisper word timestamps go to `src/jonah/words.json`.
  The transcript matched the old one word for word, so all cues carried over. `DURATION_MS` = last word + 1.52 s
  (62.56 s).
* Music: owner's "Ancient Map and Sea Storm II" (`assets/music_src/`). `tools/music_cut.py` cuts it to
  `public/music/jonah-bed.wav`, with plan `0@start,95@Well-500,151@And#8-300` (oud → strings at the storm →
  piano at "And the whole city…") and 1.5 s equal-power crossfades. `MUSIC_VOL` 0.138 puts it 18 dB under the
  voice. Note: the mono voice plays at full level on both channels (−15.8 LUFS in the mix; the file reads
  −18.8).
* SFX: earshot kit + the older film's underwater set in `public/sfx/earshot/`. `PEAK_MS` aligns each file's
  loudest point to its cue. The storm bed (rain + wind + waves) is ducked ×0.316 (−10 dB) whenever a word is
  being spoken (`SPEAKING`). The synth `pop` / `tick` stay.
* Master: `volume=0.9dB,alimiter=limit=0.75:level=disabled` → −14.5 LUFS, −1.6 dBTP. Stills:
  `FRAMES="label:frame …" bash video/tools/stills.sh <dir>`.

## Audio tools (set up 2026-12-05)
* ACE-Step 1.5 music (`video/tools/music_ace.py`) and Chatterbox voice-over (`video/tools/tts_chatterbox.py`,
  drop-in for Kokoro's `tools/tts.py`). Engines, venvs and models live in `/home/user/tools/` (not in git):
  rebuild them with "Setup" in `video/README.md` → "Audio tools".
* CPU only here. Music: 60 s in ~2 min, ~12 GB RAM, so run one job at a time. Voice: ~8 s per second of speech.
* ACE-Step's own CLI, Gradio UI and API server clear `HTTPS_PROXY` on start-up, so use the wrapper.
* Remotion skills: `video/.claude/skills/` (14, incl. `remotion-maps`), `video/skills-lock.json`.

## Environment notes
* Chromium for Remotion: `--browser-executable=/opt/pw-browsers/chromium`.
* Natural Earth geojson from `raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/`.
* Google Drive and NASA hosts are blocked directly; the Composio tools reached them earlier.
* Large binaries (renders, cast originals) are committed; GitHub warns above 50 MB. Offer Git LFS if the owner wants.
