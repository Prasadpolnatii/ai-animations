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
  * Latest render: `video/renders/jonah-reel.mp4`, 1080×1920, 30 fps, −14.5 LUFS. It still uses the built-in
    SVG chibi cast.
* Parchment (old map) look only at about 0:07–0:09 and 0:41–0:48. Full-colour satellite everywhere else.

## Current task: swap in the owner's 3D cast (in progress)
* Slots: `src/components/Characters.tsx` looks for `public/cast/<name>_<mood>.png`, then `<name>.png`, and
  falls back to the SVG. Spec in `video/CAST.md`; ChatGPT prompts in `video/CAST_PROMPTS.md`.
  `CastSheet` composition = contact sheet (green = PNG in use).
* Originals: `video/assets/cast_src/` (19 files).
* `tools/cast_prep.py`:
  * Cuts each image out with BiRefNet, removing both the baked glow and the fake checkerboard.
  * Trims to the figure.
  * Scales every pose so a standing adult = 1000 px; the per-file factor handles kneeling, crouching and waist-up crops.
  * Writes `public/cast/*.png` and `src/cast-manifest.json`.
  * **Done: 4 of 20 (jonah neutral/happy/worried/sad). Remaining 16 not processed.**
* Run it (BiRefNet peaks around 9 GB RAM and doesn't free it: **one image per process**, or it gets OOM-killed):
  ```bash
  python3 -m venv /tmp/bgenv && /tmp/bgenv/bin/pip install "rembg[cpu]" opencv-python-headless
  cd video && for n in $(/tmp/bgenv/bin/python tools/cast_prep.py . --list); do
    OMP_NUM_THREADS=4 /tmp/bgenv/bin/python tools/cast_prep.py . $n; done
  ```
  (The script may still need the small edit that adds `--list` and per-name args. If it doesn't have them, add
  them: load and merge the existing manifest, process only the names given.)
* Still to do in code after prep:
  1. **Size cut-outs from `src/cast-manifest.json`** instead of `width`: a standing adult should be about
     `1.7 × width` px tall on screen (display scale `s = 1.7·width/1000`; image = `[w,h]·s`). That keeps every
     pose and character at one consistent scale.
  2. Citizen fallback: `citizen3–6` → reuse `citizen1/2` (flipped for variety). Missing moods → another mood of
     the same person rather than the SVG.
  3. Turn off the chibi "kneel" rotate/squash in the Nineveh scene when PNG citizens/king are in use (the
     sad PNGs already kneel).
  4. Render `CastSheet` and stills (Jonah on map ~f185, ship f820, fish f1000, Nineveh f1350, close-up f1520),
     check the close-up head against the "FURIOUS" slam, then full render + Instagram encode:
     `npx remotion render JonahReel out/jonah-reel.mp4 --browser-executable=/opt/pw-browsers/chromium --concurrency=4 --codec=h264 --crf=20`
     then ffmpeg `libx264 -crf 23 -preset slow`, audio gain to −14.5 LUFS with a −1.5 dBTP limiter
     (`volume=5.0dB,alimiter=limit=0.841`), `+faststart`. Verify with `ebur128`.

### Art feedback to give the owner (not yet sent)
* Still needed: `citizen2_happy`; more townspeople (citizen3–6, optional); **props**: `ship_back` + `ship_front`,
  `fish_closed` + `fish_open`, `city`, `ticket`.
* Should regenerate as **full body**: `king_happy` and `citizen1_*` are waist-up (prep fades the cut as a stopgap).
  `king_worried` + `king_sad` came as one image (prep splits it at x=760).
* No need to fix backgrounds: the glow and checkerboard are removed in prep.

## Environment notes
* Chromium for Remotion: `--browser-executable=/opt/pw-browsers/chromium`.
* Natural Earth geojson from `raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/`.
* Google Drive and NASA hosts are blocked directly; the Composio tools reached them earlier.
* Large binaries (renders, cast originals) are committed; GitHub warns above 50 MB. Offer Git LFS if the owner wants.
