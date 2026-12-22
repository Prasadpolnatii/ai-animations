# Where Jesus Walked: full source

This is the guide shipped with the standalone source zip, so its paths are relative to that package. In this repo the same files live under `video/`.

A 5:15, 1920x1080, 24 fps film (7,558 frames): globe opening, 47 Gospel scenes on a 3D map of the first-century land, closing verse.
Everything is code. No video files, no picture cut-outs. A WebGL2 page exposes `window.renderAtlas(frame)`, which draws any frame exactly the same every time. A script steps through the frames and pipes them to ffmpeg.

## Folder map

| Path | What it is |
|---|---|
| `walked/scenes.js` | **Start here.** Light presets, and one line per scene: region, light, camera move over the map (`m`) or city (`c`), camera keys around the 3D set (`n`), transition (`t`) |
| `walked/film.js` | Film logic: opening and close, map-to-set dives, transitions, titles, captions, labels, progress bar |
| `walked/engine.js` | WebGL setup, cameras, terrain height, drawing |
| `walked/shaders.js` | All GLSL: satellite terrain, glowing borders, water, sky, stone, cloth, leaves, fire, final colour |
| `walked/city.js` | Jerusalem city model |
| `walked/satellite.js` | Opening globe |
| `walked/cast.py` | Builds every 3D set: people, animals, buildings, props. Writes `geo/mesh.json` |
| `walked/regions.py` | First-century regions, borders and rivers. Writes `geo/regions.png` and `regions.json` |
| `walked/fetch_s2.py` | Downloads the satellite imagery again (only needed for a different area) |
| `walked/build.py` | Puts the web page together in `site/` |
| `walked/shot.mjs` | Test stills |
| `walked/render.mjs` | Full render in 120-frame chunks. Finished chunks are kept, so it can resume |
| `walked/join.py` | Joins the chunks into one silent film |
| `walked/timeline.json` | Final timing: scene start and end frames, word times |
| `walked/timeline.py` | Recreates the timing if the narration changes |
| `walked/cues.ts` | Every sound effect: when, how loud, which scene |
| `walked/stems.py`, `walked/music.py` | Build the voice, music and effects tracks |
| `tools/` | Effect levelling, cue sheet, mixing, audio audit, final MP4, narration and word timing |
| `inputs/` | First-edition data and model code this version builds on (terrain heights, rivers, places, base models, globe images, fonts) |
| `geo/` | Built models, regions and graded satellite images, ready to use |
| `audio/` | Narration, both music tracks, word timing |
| `public/sfx/` | Sound effects: `elevenlabs/` originals, `lufs20/` levelled versions used in the mix |
| `assets/walked/script.json` | Narration script |

## Setup

Needs Node 20+, Python 3.10+, and ffmpeg on the PATH.

```
npm install
npx playwright install chromium
python -m venv .venv
.venv/bin/pip install -r requirements.txt        # Windows: .venv\Scripts\pip
```

On Windows set `PYTHONUTF8=1`. Run every command from this folder, with the venv's Python.

## Build and render

```
python walked/build.py inputs geo audio site                      # makes site/
node walked/shot.mjs site stills "2:0.95,29:0.7,45:0.9"           # test stills, scene:progress (0 to 1)
node walked/render.mjs site chunks 0 999999 3                     # full film with 3 workers, resumable
python walked/join.py chunks film-silent.mp4
```

Set `GPU=1` before the node commands to use a graphics card. Without it Chromium renders in software: about 0.6 to 0.9 s per frame on 4 cores.
`GPU=1` has not been tested. Compare one still with and without it before a full render.

After changing `cast.py`, rebuild the models first. Name single sets to save time:

```
python walked/cast.py inputs/source geo/mesh.json lazarus,trial
```

After changing only the `.js` files, run `build.py` again. If you change a scene, delete the chunks that cover it (chunk names are first frame numbers).

## Sound

```
mkdir stems
node tools/cuesheet.mjs walked/cues.ts stems/cues.json
python walked/music.py audio/music-A-mirage-of-sands.flac audio/music-B-hope-dawning.flac audio/music-film.wav
python walked/stems.py stems audio/voice.flac audio/music-film.wav
python tools/mix_stems.py stems
python tools/audio_audit.py stems
python tools/mux_final.py film-silent.mp4 stems where-jesus-walked.mp4
```

`mux_final.py` runs the audit and refuses to write the film if it fails. Narration tools are optional: `pip install chatterbox-tts openai-whisper`.

## Camera keys

`n:[[t, eyeX,eyeY,eyeZ, lookX,lookY,lookZ, roll, zoom], ...]`. `t` runs 0 to 1 over the ground part of the scene. Sets are about 5 units wide, the ground is z 0.3 to 0.45, people are about 1 unit tall, and the front faces -y. Higher zoom is a longer lens.
`split` is the share of the scene spent in the air. `how`: `dive` one continuous fall from map to set, `cut` joined by a transition, `near` no map, `rise` set first and then up to the map.
Map moves (`m.k`) include plunge, slide, arc, chase, tilt, bank, plate, skim and leap. City moves (`c.k`) include valley, low, hop, crest and chase2.

## Rules to keep

1. Every scene shows its Scripture reference and how certain the place is. Verify facts before changing them.
2. Neighbouring scenes must not share the same camera move. After any change, check stills at the start, middle and end of the scene: no camera inside a wall, leaf or head, and no key person behind the caption (bottom third).
3. No satellite credit on screen (owner's choice). **The credit must stay in the video description**, see `PUBLISHING.md`. The imagery is CC BY 4.0.
4. Voice is the channel's male narrator. ElevenLabs is for effects only.
5. Sound levels below the -16 LUFS voice: hits -8 to -10 dB, whooshes -12 to -14, beds -16 to -20. No effect crosses a scene cut. Master at -14.5 LUFS, peak under -1 dBTP.
6. Show test stills before a full render.

## Known limits

- Borders are approximate for about AD 30. Buildings and people are an artistic reconstruction.
- `regions.py` rebuilds need the raw satellite mosaics from `fetch_s2.py` (about 100 MB, in the separate add-on zip `where-jesus-walked-satellite-raw.zip`). With `--regions` it rebuilds only the borders, using the images already in `geo/`.
- `inputs/source/` is first-edition code. Only `models.py`, `art.py`, `geometry.py` and `places.py` are used, as a library.
