# Why Jerusalem? — The Road to the Cross

A long-form (~30 min) documentary built as code with **Remotion (React)**, **Three.js** (3D terrain)
and a hand-made "paper atlas" look: torn-paper collage, marker routes, typewriter labels, film grain.

This folder currently holds the **cold-open style test** (~58 s).

```
npm i
npm run dev            # Remotion Studio: scrub, tweak, preview
npx remotion render ColdOpen out/coldopen.mp4 --gl=swangle --concurrency=4
```

> `--gl=swangle` = software WebGL (works on servers without a GPU). On your own machine with a GPU,
> `--gl=angle` renders the 3D terrain much faster.

## How it fits together

```
scripts/script.json        narration, one entry per line (s1…s8)
scripts/tts_kokoro.py      TEST voice (Kokoro, open-source TTS) -> public/vo/*.wav + segments.json
scripts/build_timeline.py  lays out the edit from narration durations -> src/data/timeline.json
scripts/build_audio.py     procedural SFX + score (re-times itself from the timeline)
scripts/build_relief.py    paper shaded-relief rasters + DEM from real elevation data
scripts/build_textures.py  paper, film grain, dust frames

src/timeline.ts            helpers: scene(), lineStart(), wordAt() -> every cue is tied to narration
src/components/
  PaperMap.tsx             multi-resolution relief map + Mercator camera (Google-Earth-style zooms)
  Annotations.tsx          MarkerRoute, CityPin, HandCircle, HandNote, CountUp, MapLabel
  Collage.tsx              TornPhoto (torn edges, tape, stop-motion jitter), Typewriter, Stamp
  Terrain3D.tsx            Three.js relief model of Jerusalem (DEM-displaced, textured, 2D overlays)
  FilmLook.tsx             grain, dust, gate weave, flicker, vignette, letterbox
src/scenes/                one file per beat (each also registered as its own Studio composition)
```

Because every animation is keyed to a narration line or word (`wordAt("s6", "Nazareth")`),
**changing the voiceover re-times the whole edit automatically.**

## Swapping in the final ElevenLabs narration

1. Keep the line ids in `scripts/script.json` (s1, s2…) — edit the text to match your final script.
2. Export one file per line from ElevenLabs and save as `public/vo/s1.wav`, `s2.wav`, …
3. `python3 scripts/import_vo.py` — measures each file and rewrites `public/vo/segments.json`.
4. `python3 scripts/build_timeline.py && python3 scripts/build_audio.py` — scenes, SFX and music re-time.
5. (Recommended for the full episode) get **word-level timestamps** with whisper.cpp
   (`@remotion/install-whisper-cpp`) and replace the estimate in `wordAt()` with the real times —
   then highlights, pins and stamps land on the exact syllable.

## Retention hooks used in the cold open

| Time | Hook | Device |
|---|---|---|
| 0:00 | Start *in* the event | Typewriter dateline over black → crucifixion painting |
| 0:05 | Annotate the evidence | Marker circle on the painting's Jerusalem |
| 0:11 | Scale contrast | Empire vs. "a backwater province", 2,300 km line |
| 0:13 | Visual shock | Crosses popping across the empire ("Rome crucified thousands") |
| 0:19 | Paradox | AD 33 → AD 312 counter, Chi-Rho slams onto Rome |
| 0:24 | Credibility | "ROMAN SOURCE — not a Christian writer", highlighter on Tacitus |
| 0:32 | Personal open loop | "here's the thing I can't stop thinking about" + whip-zoom |
| 0:35 | Concrete numbers | Nazareth "pop. a few hundred?", ≈105 km route counter |
| 0:44 | Three open loops | WHY PASSOVER? / WHY PILATE? / WHY THIS HILL? stamped on 3D terrain |
| 0:50 | Silence beat | 0.5 s blackout — then the title slams with a braam |

## Credits & licensing

- Painting: Bartolomé Esteban Murillo, *The Crucifixion* (c. 1675) — The Met, Open Access (CC0)
- Photo: Auguste Salzmann, *Jérusalem, Côté Est* (1854) — The Met, Open Access (CC0)
- Print: Wenceslaus Hollar, *Prospect of Jerusalem* (1660) — The Met, Open Access (CC0)
- Photochroms: Detroit Publishing Co., Library of Congress (public domain)
- Elevation: AWS Terrain Tiles (Mapzen terrarium; SRTM/GMTED/ETOPO — open data)
- Vector data: Natural Earth (public domain)
- Tacitus translation: Church & Brodribb (1876, public domain)
- Fonts: Playfair Display, Oswald, Special Elite, Caveat, EB Garamond (SIL Open Font License)
- Sound effects & score: generated procedurally by `scripts/build_audio.py` (original);
  `public/sfx/rm_*.wav` from remotion.media
- Test narration: Kokoro-82M TTS (Apache-2.0) — **placeholder**, to be replaced by the ElevenLabs take
- Roman Empire extent and Jerusalem's 1st-century walls are deliberately approximate and labelled so on screen.
