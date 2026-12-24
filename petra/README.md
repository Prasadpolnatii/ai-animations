# The Man He Couldn't Catch

A 9:16 Short (30 fps, 64.4 s) for @CalledtoServe about **Petra, Jordan**. It opens on the twelve skeletons found under
the Treasury in 2024, asks who the place was cut for, and finds his name in the Bible: King Aretas, whose governor
hunted Paul in Damascus and lost him over the wall in a basket.

Everything on screen is made by code. The pictures come from a small ray-tracing engine written for this film in C++
(`lens/`); the titles and captions are React + Remotion (`src/`); the score is played by our own scripts (`audio/`).
No video clips, no AI pictures.

**Status:** finished and delivered in 4K (`out/petra-2160x3840.mp4`: 2160×3840, 30 fps, 1,932 frames, 343 MB, −15 LUFS).
Picture and sound were both approved on the 1080×1920 preview first.

## Storyboard: a hook at least every five seconds

| Time | Camera | Hook on screen |
| --- | --- | --- |
| 0–2.0 s | Out of the dark slit, up the face of the Treasury, over, and straight down through the ground | **12 skeletons under this** |
| 2.0–4.6 s | Hanging over the chamber; six hits, six pairs of lamps, then a dive to one of them | the count to **12**, "found in 2024" |
| 4.6–6.6 s | Close orbit of a hand that never let go of its cup | **The Holy Grail?** then "Really a broken jug" |
| 6.6–9.6 s | Backwards out of the black doorway until the whole front stands over us | "The Last Crusade, 1989 film, shot right here" |
| 9.6–14.5 s | Up a blank cliff; it cracks and falls away, top first, and the Treasury is behind it | **Nobody built this**, "39 metres tall" |
| 14.5–16.8 s | From orbit, straight down onto one crack in one mountain | **The way in?** |
| 16.8–19.5 s | 200 metres of canyon at the speed of an arrow | "1.2 km long, as narrow as 3 metres" |
| 19.5–21.5 s | Slow motion, through the last slit | **Who was it for?** |
| 21.5–25.0 s | A coin falls into the sand and the king turns to face us | "King Aretas IV, 9 BC – AD 40" |
| 25.0–29.6 s | Night, four hundred candles; the verse flies in line by line until his name lands | the verse itself, "2 Corinthians 11:32" |
| 29.6–34.2 s | Torches pour north up the King's Highway | "364 km", then **Hunting one man** |
| 34.2–36.0 s | Over Damascus; seven gates light one after another | **Every gate guarded** |
| 36.0–38.7 s | Low between the spears while a day and a night go by | "Acts 9:24" |
| 38.7–43.0 s | Along the wall, past the watch, up to one lit window | **Only one way out** |
| 43.0–49.9 s | The basket: from above, against the moon, from below | **The escape**, "Acts 9:25", **That man was Paul** |
| 49.9–54.4 s | Thirteen letters leave for the west | the count to **13** of 27 books |
| 54.4–60.6 s | Back away from the empty monument until the mountain shuts on it | "So who won?", **The man he couldn't catch** |
| 60.6–64.4 s | Your own eyes: out of the window, over the sill, and there it hangs, empty, with the watch passing underneath | **Would you get in?** |

## Facts and sources

- **The skeletons.** Twelve, in a tomb under the Treasury, dug in August 2024 and announced that October
  ([NPR](https://www.npr.org/2024/10/15/nx-s1-5153719/petra-jordan-tomb-discovery-treasury),
  [Smithsonian](https://www.smithsonianmag.com/smart-news/archaeologists-in-petra-discover-secret-tomb-hiding-beneath-a-mysterious-structure-featured-in-indiana-jones-180985275/),
  [University of St Andrews](https://news.st-andrews.ac.uk/archive/st-andrews-researchers-make-historic-discovery-underneath-one-of-the-seven-wonders-of-the-world/)). One held what looked like a chalice. It was the top of a
  broken jug, and the film says so straight away.
- **Indiana Jones.** The Treasury is the outside of the Grail temple in *The Last Crusade* (1989). The inside was a studio set.
- **Carved from the top down.** The masons worked downward; the Unfinished Tomb shows how
  ([Petra Authority](https://pdtra.gov.jo/EN/ListDetails/Historical_Location/1234/25)). The Treasury is about 39 m high
  ([Archnet](https://www.archnet.org/sites/10364)). Rock did not explode off it in two seconds. That is ours.
- **The way in** is the Siq, a natural split about 1.2 km long and as little as 3 m wide ([Wikipedia](https://en.wikipedia.org/wiki/Siq)).
- **Whose was it?** Nobody signed it. Aretas IV (9 BC – AD 40) is the most widely held answer, not a proven one, so the
  narration says "most likely" ([Smarthistory](https://smarthistory.org/petra-rock-cut-facades/)).
- **The coin** carries his real wording in Nabataean letters, "Aretas, king of the Nabataeans, lover of his people"
  ([Harvard Art Museums](https://harvardartmuseums.org/art/322291)). The portrait is our own drawing after his coins.
- **In the Bible.** 2 Corinthians 11:32–33: "In Damascus the governor under Aretas the king…"; Acts 9:23–25 adds the
  watch on the gates day and night. Acts says it was the Jews who watched the gates and Paul says it was the governor
  under Aretas; the film follows Paul's own account for who was hunting him.
- **364 km** is the straight line from Petra to Damascus, measured on our map; the road we draw along the King's Highway
  comes to 404 km. Its bends between towns are simplified.
- **Thirteen of 27.** Thirteen New Testament letters open with Paul's name: Romans, 1–2 Corinthians, Galatians,
  Ephesians, Philippians, Colossians, 1–2 Thessalonians, 1–2 Timothy, Titus, Philemon. Scholars debate whether he wrote
  every one himself, so the narration says they "carry his name". The lines show where they were sent (Timothy at
  Ephesus, Titus on Crete, Philemon at Colossae), not where they were written, and not a real route.
- **Simplified pictures.** The buried chamber is larger and tidier than the real one. Damascus is laid out by rule on
  the size and seven gates of the Roman city; its houses are not surveyed. The candles in the court are how Petra is lit
  for visitors at night today. Hills are up to 2.5 times their height on the maps. Nobody knows what Paul's basket, his
  friends or the watch looked like.

## How the pictures are made

`lens/` is about a thousand lines of C++20 on top of [Embree](https://www.embree.org/). It sculpts every set from
formulas and turns them into meshes, works out the light that bounces between them, and then traces each frame with real
shadows, sunbeams in the dust, focus and motion blur.

| File | What is in it |
| --- | --- |
| `shots.h` | every shot: camera path, light, dust, sparks. **Start here to change the film** |
| `petra_set.h`, `chunks.h` | the Treasury, the court, the canyon, and the cliff that breaks up |
| `tomb.h`, `figures.h`, `coin.h`, `letters3d.h` | skeletons, people, camels, basket, coin, golden words |
| `damascus.h`, `earth.h` | the walled city and the wall; the real map, from orbit to the crack in the rock |
| `sculpt.h`, `lens.h`, `film.h`, `light.h`, `paint.h` | the engine: meshes, rays, haze and lens, lighting set-ups, stone |

`src/score.json` holds every cut and every spoken line. The camera, the titles and the soundtrack all read it.

## Build

```bash
apt-get install g++ libembree-dev libstb-dev libjpeg-dev ffmpeg fluidsynth fluid-soundfont-gm
npm i
python3 -m venv .venv && .venv/bin/pip install numpy scipy soundfile pillow opencv-python-headless fonttools brotli
source .venv/bin/activate

bash scripts/assets.sh                                         # textures, lettering, map
python audio/voice.py && python audio/soundtrack.py            # -> public/audio/mix.wav
bash scripts/pictures.sh 1080                                  # -> out/1080/pictures; stop and restart any time
bash scripts/finish.sh 1080                                    # words + sound -> out/petra-1080x1920.mp4
```

For 4K use `2160` in the last two lines: the pictures take about 4 h 10 min on four cores, words and sound another 16 minutes.
One moment on its own: `build/lens still look.jpg 540 960 3.5,26.9`
(`LENS_DETAIL=0.5 LENS_CACHE=cache-quick` is much faster while trying things out).

To see the titles over the pictures in Remotion Studio, copy a finished film to `public/pictures.mp4`.

**The voice** is the channel's own Chatterbox narrator: built-in voice, exaggeration 0.55, cfg 0.35, "voice B" tone.
`audio/narrate.py` holds every line with its seed; the chosen takes are in `audio/takes`.

## Credits for the video description

Satellite pictures: Sentinel-2 cloudless 2016 (s2maps.eu) by EOX IT Services GmbH, CC BY 4.0, colours adapted (contains
modified Copernicus Sentinel data 2016). Heights: Terrain Tiles (SRTM and others). Globe: NASA Blue Marble. Stone textures: Poly Haven (CC0).
Orchestra samples: FluidR3 (MIT). Voice: Chatterbox. Music and sound: made for this channel.
