# The Antikythera Mechanism — a 50-second history short, built entirely from code

A vertical (9:16) cinematic short in the "true history as a mini-movie" style:
globe → map → 3D reveal, one-phrase captions with a gold keyword, serif titles.
There is no video footage, image or audio file. Every frame and every sound
comes from **C++** (compiled to WebAssembly and to a native audio synth) and
**Three.js**.

**Story:** In 1900, sponge divers sheltering from a storm off the Greek island
of Antikythera found an ancient shipwreck. Among the statues was a corroded
lump of bronze. CT scans (2005) revealed about 30 hand-cut gears inside: a
2,000-year-old machine that tracked the Sun and Moon and used a 223-month
Saros spiral to predict eclipses. It is the oldest known analog computer.

| t (s) | shot | what you see |
|---|---|---|
| 0–5.5 | Hook | macro of bronze gears turning (C++ gear meshes) |
| 5.5–10.5 | Globe | Earth turns to Greece, "1900" |
| 10.5–15 | Map | Peloponnese, Kythera, **Antikythera**, Crete |
| 15–21.5 | Wreck | 45 m down: amphorae, hull ribs, statues "like bodies", the lump |
| 21.5–28.5 | X-ray | Fragment A; a CT scan line reveals the gear train inside |
| 28.5–35 | Mechanism | exploded gears assemble, crank turns, front dial: Sun, Moon, phase ball |
| 35–39.5 | Saros dial | the 223-month eclipse spiral with Η/Σ glyphs |
| 39.5–44.5 | Eclipse | the predicted eclipse over a Greek temple, totality and corona |
| 44.5–50 | Outro | "The oldest known analog computer" |

## What the C++ does

`cpp/world.cpp` is compiled with plain `clang --target=wasm32 -ffreestanding -nostdlib`
(no Emscripten, no libc; its own math in `fmath.hpp`, noise in `noise.hpp`):

- **Gears:** extruded meshes with *triangular* hand-cut teeth (as on the real
  mechanism), four spokes, and square arbor holes. Small random errors are added
  to the teeth.
- **Gear train:** 23 gears. Centres come from meshing distances. The code sets
  tooth ratios and tooth phasing so the teeth interlock while the train turns.
- **Astronomy:** Sun and Moon longitudes from the Metonic ratios (254 sidereal /
  235 synodic months in 19 years). The Moon's variable speed comes from the
  **pin-and-slot** formula, which peaks at 6.3°, close to the real lunar anomaly.
  It also builds a 223-month **Saros** eclipse table from node distance at each
  syzygy.
- **Fragment A:** a corroded lump with the great wheel's spokes embossed in its face.
- **Wreck:** seabed heightfield, amphora lathe profile, and placements for the
  cargo, ribs and statues.
- **Maps:** an anti-aliased scanline rasteriser draws the Natural Earth
  coastlines, then adds distance fields for shallow water and hillshaded relief.
- **Textures:** wood, bronze with patina, and marble.

`cpp/audio.cpp` renders the whole soundtrack natively to a WAV file: a modal
drone, a **Karplus–Strong** plucked lyre, and clockwork ticks. Each tick fires
when four teeth of the great wheel pass, computed with the same
`drive_angle()` that turns the gears on screen (`cpp/timeline.hpp`). It also
synthesises the muffled underwater bed and bubbles, a CT-scanner hum and bell,
and a formant "choir" that swells into totality.

`cpp/timeline.hpp` is the single source of truth for shot times and the drive
curve. The C++ audio and the browser (via wasm exports) both read it, so picture
and sound cannot drift apart.

## Build & run

Requirements: Node 18+, clang/clang++ with the wasm32 target and `wasm-ld`
(LLVM ≥ 15), ffmpeg (only for MP4 export), Playwright + Chromium (only for MP4 export).

```bash
npm install
npm run build        # C++ -> public/world.wasm + public/soundtrack.wav, C++ tests, geo data, vite build
npm run preview      # open the printed URL, press ▶ PLAY (Space = pause, ←/→ = seek 5 s)
npm run render       # out/antikythera.mp4 (720×1280, 30 fps) — add `-- --w 1080` for 1080×1920
npm run stills -- 2.5,24.8,42.4   # single frames as PNG
```

`build.sh` also builds and runs `cpp/world_test.cpp` natively. It checks the
freestanding math against libm, gear centre distances and ratios, the drive
integration, the pin-and-slot range and the eclipse table.

## Layout

```
cpp/        timeline.hpp · world.cpp (→ wasm) · audio.cpp (→ wav) · world_test.cpp · fmath/noise
src/        main.js (shot compositor, playback, capture API) · overlay.js (captions/titles/labels)
src/shots/  mechanism · globe · map · wreck · xray · eclipse
scripts/    prep-geo.mjs (Natural Earth → binary rings) · render.mjs (Playwright → ffmpeg)
```

Coastlines: Natural Earth (public domain) via `world-atlas`. Fonts: Playfair
Display, Barlow Condensed and Inter (SIL OFL) via Fontsource.
