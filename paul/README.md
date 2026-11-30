# Paul: One Man. 14,000 km. (Part 3)

YouTube Shorts / Instagram Reels, 1080×1920, ~2:43. Remotion 4 + Three.js, built on the Jonah engine.
Script and beat sheet: `SCRIPT.md`.

## Build

```bash
npm ci
export REMOTION_BROWSER_EXECUTABLE=/opt/pw-browsers/chromium_headless_shell   # cloud sessions
# narration: split the ElevenLabs take into its 16 lines (word timings from Whisper), then level
whisper take.wav --model small --language en --word_timestamps True --output_format json
~/.audio-venv/bin/python audio/split_vo.py take.wav take.json && ~/.audio-venv/bin/python audio/level_vo.py
# half-res preview, then the final, each mastered to -15 LUFS / -1.5 dBTP
npx remotion render Paul out/preview-raw.mp4 --scale=0.5 && bash scripts/master.sh out/preview-raw.mp4 out/paul-PREVIEW.mp4
npx remotion render Paul out/raw.mp4 --codec=h264 --crf=17 && bash scripts/master.sh out/raw.mp4 out/paul.mp4
# several stills with one bundle
node scripts/stills.mjs Paul 0.5 out/check 300 1300 3330
```

### 16:9 (YouTube) from the same project

`REMOTION_FORMAT=wide` switches the layout: globe right of centre, cards in a left column, header
band across the top, each view framed a little wider, the 3D lens narrowed to match.

```bash
REMOTION_FORMAT=wide npx remotion render Paul out/wide-preview-raw.mp4 --scale=0.5
REMOTION_FORMAT=wide npx remotion render Paul out/wide-raw.mp4 --codec=h264 --crf=14 --color-space=bt709
bash scripts/master.sh out/wide-raw.mp4 out/paul-wide-1080p.mp4
BITRATE=18M bash scripts/upscale-4k.sh out/paul-wide-1080p.mp4 out/paul-wide-4k.mp4   # Lanczos to 3840x2160; 18M keeps it under 400 MiB
REMOTION_FORMAT=wide npx remotion still ThumbnailWide out/thumbnail-16x9.png
```

## How it fits together

| What | Where |
| --- | --- |
| Beats: cards, camera, routes (colour-coded by journey), places, scars | `src/data.ts` |
| Timing: every line keeps its place in the one take; `PAD` adds breaths | `src/timeline.ts`, `src/narration.json` |
| Paul's position, the ship, storm, Damascus light, earthquake, Malta fire | `src/story.ts`, `src/components/StoryOverlays.tsx` |
| Header (KM TRAVELLED + SCARS row), cards | `src/components/Hud.tsx` |
| 3D storm: the Alexandrian grain ship (swan-neck stern, weathered sail, artemon, undergirding cables) | `src/storm/Ship.tsx`, `src/StormTest.tsx` |
| 3D wreck off Malta: bow stuck on the bar, stern broken by the surf, rocks, dawn | `src/WreckTest.tsx` |
| Music, ducking, crossfade, sound effects | `src/components/Soundtrack.tsx` |

Music: two Google Flow Music tracks supplied by the channel, `public/audio/music/`. "Reverent D
Minor Underscore" runs from 0:00 (−13 dB under the voice) to a 2.5 s crossfade on "Next stop: Rome";
"Storm and Resolution" is placed so its swell (track 2:19) lands on "Rome, at last" and its
violin-and-guitar resolution (2:32) on "One man" (`SWELL_AT`). Sound effects: earshot.

## Sources and honesty

Acts 7–28; 2 Corinthians 11:24–25. Distances are straight legs between the towns Acts names,
measured on the map: 14,090 km (real roads and sea lanes were longer, so "over 14,000"). Where Acts
names only a region (Galatia and Phrygia, 18:23; Macedonia and Greece, 20:1–3) the route visits the
known churches. The drift from Crete to Malta is dashed (no track is given). The SCARS row shows
Paul's own totals; Malta makes "at least" four shipwrecks (2 Corinthians was written before it).
The Ephesus theatre's ~25,000 is its estimated capacity, not a crowd count. His death in Rome is
tradition, labelled as such.

## Credits

Satellite imagery: NASA Blue Marble Next Generation (public domain). Borders: Natural Earth.
Flags: flag-icons (MIT). Narration: ElevenLabs. Music: Google Flow Music. Sound effects: earshot.
