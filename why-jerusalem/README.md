# Why Jerusalem? — The Road to the Cross

A long-form (~30 min) documentary built as code with **Remotion (React)**, **Three.js** (3D terrain)
and a hand-made "paper atlas" look: torn-paper collage, marker routes, typewriter labels, film grain.

This folder holds the **full episode**: cold open + 7 chapters (~25 min with the test voice;
expect ~28–30 min with a human-paced ElevenLabs read).

```
npm i
python3 scripts/tts_episode.py <kokoro_model_dir>   # placeholder voice -> public/vo/ep/*.wav (not in git)
npm run dev                                          # Remotion Studio: Episode, ColdOpen, Chapters/Chapter-c1…c7
scripts/render_episode.sh                            # renders every part, joins, -14 LUFS -> out/why-jerusalem.mp4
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

### The full episode

```
scripts/episode.json             the script: chapters c0 (cold open) … c7, one entry per beat
scripts/tts_episode.py           TEST voice per beat -> public/vo/ep/<beat>.wav
scripts/align_words.mjs          whisper.cpp word timestamps -> src/data/words.json
scripts/build_episode_timeline.py  beat starts + chapter lengths -> src/data/episode_timeline.json
scripts/build_score_episode.py   original procedural score per chapter, ducked under the VO -> public/music/c1-7.mp3
scripts/build_terrain3d.py       3D relief regions (wilderness, Galilee, Levant), globe texture, ascent profile
scripts/build_city_relief.py     z15 city-scale relief for the night maps of Jerusalem
scripts/render_episode.sh        render parts -> join -> loudness-normalise

src/ep/time.ts                   B(beat), W(beat, word) — every cue is keyed to a spoken word
src/ep/Chapter.tsx               chapter card + shots + VO + score
src/ep/chapters/c1…c7.tsx        the edit, shot by shot
src/ep/shots/                    MapShot, TerrainShot (3D), GlobeShot (3D), PhotoShot (safe framing),
                                 Evidence (3D artefacts / blueprints), Graphics (kinetic type, quotes,
                                 timeline, dossier, ascent chart, night clock…), ChapterCard
```

## Swapping in the final ElevenLabs narration

Read from **`ELEVENLABS_SCRIPT.md`** — one clip per beat, named by beat id (`c1_01.mp3` …), with
suggested v3 audio tags. Then:

```
python3 scripts/import_vo_episode.py <folder_with_your_clips>
node scripts/align_words.mjs <tmp_dir>      # word timings (whisper.cpp small.en)
python3 scripts/build_episode_timeline.py
python3 scripts/build_timeline.py
python3 scripts/build_score_episode.py
scripts/render_episode.sh
```

Every pin, route, caption and highlight is keyed to a spoken word, so the whole film re-times itself
to the new voice.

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

- Paintings, prints and sculpture: The Metropolitan Museum of Art, Open Access (CC0) — artist and date shown on screen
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
