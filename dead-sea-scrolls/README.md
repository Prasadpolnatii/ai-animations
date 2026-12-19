# The Dead Sea Scrolls — a 58-second Bible history short, built entirely from code

A vertical (9:16) biblical-archaeology short in the "true story as a mini-movie"
style, written for retention: a hook every few seconds, gold-keyword captions,
serif titles, a mid-video twist and a closing question. There is no stock
footage, image or audio file. Every frame and every sound comes from **C++**
(WebAssembly geometry and physics, plus a native audio synthesiser) and
**Three.js**.

**Story:** In 1947 a Bedouin shepherd threw a stone into a cave near the Dead
Sea and heard pottery shatter. Inside were clay jars holding scrolls. One was
the Great Isaiah Scroll: all 66 chapters, about 7.3 m long, roughly 1,000
years older than any copy known before, and nearly identical in text. In 1954
four scrolls were offered in a newspaper ad, and Israel bought them for
$250,000. Today they are in the Shrine of the Book in Jerusalem.

| t (s) | shot | hook |
|---|---|---|
| 0–2.7 | A shepherd hurls a stone into a cliff-side opening; the camera chases it into the dark | "A shepherd threw a stone…" |
| 2.7–6 | Hard cut: a jar explodes in slow motion inside the cave | "…and heard something shatter" |
| 6–10.5 | Earth turns to the Dead Sea, "1947" | |
| 10.5–15 | Map: Jerusalem, Jericho, **Qumran**, the Dead Sea | "…looking for a lost goat" |
| 15–21 | Aerial: the cliffs, the caves, the ruins of Qumran | "Cave 1" |
| 21–27.5 | Inside Cave 1: jars, shards, a lid lifts, a scroll rises in a sunbeam | "SCROLLS" |
| 27.5–34 | The Great Isaiah Scroll unrolls (real consonantal Hebrew of Isaiah) | "all 66 chapters" |
| 34–40.5 | Fly back 1,000 years along a golden timeline | "But here's the crazy part…" |
| 40.5–47 | Isaiah 40:8 lights up on the parchment, quote card (KJV) | "nearly identical" |
| 47–52 | June 1, 1954: the classified ad, circled in red | "$250,000" |
| 52–58 | The Shrine of the Book at dusk | "What should we uncover next?" |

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
bell. Cue times come from `cpp/timeline.hpp`, which the browser reads too.

## Build & run

Requirements: Node 18+, clang/clang++ with the wasm32 target and `wasm-ld`,
ffmpeg and Playwright + Chromium (only for MP4 export).

```bash
npm install
npm run build        # C++ -> wasm + soundtrack.wav, C++ tests, geo data, vite build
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
