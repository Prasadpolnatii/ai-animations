# The Dead Sea Scrolls — a 62-second narrated Bible history short, built from code

A vertical (9:16) biblical-archaeology short in the channel's style
(@calledtoserve_18): narrated in the channel's voice, NASA Blue Marble maps,
2–4 word captions with the keyword in gold, the handle under the captions,
serif scripture references. Every frame and every sound is produced by
**C++** (WebAssembly geometry and physics, plus a native audio synth and mixer),
**Three.js**, and a local open-source TTS model for the voice.

**Story:** In 1947 a Bedouin shepherd threw a stone into a cave near the Dead
Sea and heard pottery shatter. Inside were clay jars holding scrolls. One was
the Great Isaiah Scroll: all 66 chapters, about 7.3 m long, roughly 1,000
years older than any copy known before, and nearly identical in text. In 1954
four scrolls were offered in a newspaper ad, and Israel bought them for
$250,000. Today they are in the Shrine of the Book in Jerusalem.

| t (s) | shot | narration (the hook) |
|---|---|---|
| 0–2.6 | A shepherd hurls a stone into a cliff-side opening; the camera chases it into the dark | "Imagine throwing a stone into a dark cave…" |
| 2.6–7.2 | Hard cut: a jar explodes in slow motion inside the cave | "…and hearing something shatter." |
| 7.2–10.3 | Blue Marble globe turns to the Dead Sea, "1947" | "This happened in 1947, near the Dead Sea." |
| 10.3–14.3 | Blue Marble map: from the eastern Mediterranean down to **Qumran** | "…searching for a lost goat, at a place called Qumran." |
| 14.3–18.7 | Aerial: the cliffs, the caves, the ruins | "…a cave no one had entered for almost 2,000 years." |
| 18.7–26.3 | Inside Cave 1: jars, shards, a lid lifts, a scroll rises in a sunbeam | "And inside the jars… **scrolls**." |
| 26.3–31.9 | The Great Isaiah Scroll unrolls (real consonantal Hebrew of Isaiah) | "All sixty-six chapters…" |
| 31.9–37.2 | Fly back 1,000 years along a golden timeline | "But how old was it?" |
| 37.2–46.9 | Isaiah 40:8 lights up; quote card (KJV) | "The grass withereth, the flower fadeth…" |
| 46.9–54.4 | June 1, 1954: the classified ad, circled in red | "…for two hundred and fifty thousand dollars." |
| 54.4–62.4 | The Shrine of the Book at dusk | "…the word still stands." / "What should we uncover next?" |

## What the C++ does

`cpp/world.cpp` is compiled with plain `clang --target=wasm32 -ffreestanding -nostdlib`
(no Emscripten, no libc):

- **Judean desert:** a stepped limestone escarpment with ledges and erosion
  runnels, an eroded marl terrace with gullies, the Wadi Qumran canyon, the
  Dead Sea shore, alternating rock beds, and cave placement on steep faces.
  It also lays out the walls and tower of the Qumran settlement.
- **Hook cliff:** a close-up limestone face with irregular beds, cracks and a
  cave mouth carved as a funnel into the rock.
- **Cave interior** plus Qumran-style cylindrical **scroll jars** and lids
  (lathe profiles).
- **Shattering jar:** the jar surface is cut into 54 thick, curved shards along
  jagged seams that share nodes, so the shards fit together. A rigid-body
  simulation then throws them from the impact point, with gravity, floor
  bounces, friction, tumbling and contact that uses each shard's real extent.
- **The scroll:** a parchment strip that lies flat and winds onto an
  Archimedean spiral. Winding conserves its length (π(R² − r₀²) = (L − u)·b),
  so the roll shrinks correctly as it unrolls. Parchment texture includes
  stains, fibres, worn edges and holes.
- The Shrine of the Book's **lid-shaped dome**, a newspaper sheet with a fold
  and lifted corner, the **coastline rasteriser** (with the Dead Sea added as
  an even-odd lake ring), and textures (linen, limestone, basalt, plaza stone).

`cpp/audio.cpp` renders the soundtrack natively. It has a drone in D Hijaz,
an **oud** made with Karplus–Strong string synthesis plus a body resonance, a
frame drum, and a breathy ney flute. The sound effects are desert wind, the
stone's whoosh, a slow-motion pottery crash in a long cave reverb, a scraping
lid, rustling parchment, a choir under Isaiah 40:8, and typewriter keys with a
bell. It also reads the narration, follows its envelope, and ducks the music
under the voice.

## Narration: the channel voice

`narration/build_narration.py` speaks `narration/script.json` with
**Chatterbox TTS 0.1.7** (open source, MIT). It uses Chatterbox's built-in
default voice with no reference clip, `exaggeration 0.55` and `cfg 0.35`, the
same settings as the channel's *Thomas (India)* video. The model runs locally
on CPU, and Chatterbox adds its inaudible Perth watermark to the audio.

The builder works in four steps:

1. Every take is transcribed with Whisper (`faster-whisper base.en`). A take is
   kept only if its wording matches the script; otherwise the line is
   re-spoken with another seed. The voice settings never change between takes.
2. Whisper's word timestamps are aligned to the script, so every 2–4 word
   caption appears exactly when the words are spoken.
3. The edit is derived from the voice: shot boundaries and cues (the jar
   crash, "scrolls", the verse, the circled ad) are written to
   `cpp/timeline.gen.hpp` for the C++ picture and music, and to
   `src/captions.gen.js` for the overlay.
4. The output files are committed (`public/narration.wav`,
   `narration/timing.json`, and the two generated files), so the film rebuilds
   without running the TTS.

## Maps

`scripts/prep_imagery.py` builds the map textures from two sources:

- **NASA Blue Marble Next Generation** (topography + bathymetry, July 2004):
  the 5400×2700 world image for the globe, and tile C1 (21600², 240 px/°) for
  the eastern-Mediterranean map and a sharper Judea inset.
- **Natural Earth** `SR_HR` shaded relief, multiplied over the land so
  mountains read clearly.

Natural Earth vectors are also used for the coastline rasteriser.

## Build & run

Requirements: Node 18+, clang/clang++ with the wasm32 target and `wasm-ld`,
ffmpeg and Playwright + Chromium (only for MP4 export).

```bash
npm install
npm run imagery      # (once) NASA Blue Marble + Natural Earth -> public/geo/*.jpg   [Python: pillow, numpy]
npm run narration    # (optional) re-speak the script -> narration.wav + timeline [Python: chatterbox-tts==0.1.7, faster-whisper]
npm run build        # C++ -> wasm + soundtrack.wav (with narration), C++ tests, geo data, vite build
npm run preview      # open the URL, press ▶ PLAY (Space = pause, ←/→ = seek 5 s)
npm run render       # out/dead-sea-scrolls.mp4 (720×1280, 30 fps); `-- --w 1080` for 1080×1920
npm run stills -- 2.9,24.6,44.6
```

`build.sh` also runs `cpp/world_test.cpp`. It checks the terrain profile and
cave placement, that the shards form the intact jar at t = 0 and settle on the
floor, and that the scroll strip keeps its length while winding.

## Sources

Discovery: [Israel Antiquities Authority, Leon Levy DSS Digital Library](https://www.deadseascrolls.org.il/learn-about-the-scrolls/discovery-and-publication)
· Great Isaiah Scroll: [1QIsaᵃ](https://en.wikipedia.org/wiki/Isaiah_Scroll)
· 1954 advertisement: [The Gospel Coalition](https://www.thegospelcoalition.org/article/dead-sea-scrolls-75-years/), [Center for Online Judaic Studies](https://cojs.org/discovery_and_acquisition/).
Bible quote: Isaiah 40:8, King James Version (public domain). Hebrew text:
consonantal Masoretic text of Isaiah. Coastlines: Natural Earth (public domain). Fonts:
Playfair Display, Barlow Condensed, Inter, Frank Ruhl Libre (SIL OFL).
