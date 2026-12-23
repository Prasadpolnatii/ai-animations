# The Ends of the Earth

A 9:16 map Short (4K, 2160×3840, 30 fps, 77 s) for @CalledtoServe. It asks a playground question, "if you
dug a hole right here, where would you come out?", and the answer turns out to be Acts 1:8.

The whole film is code: React + Remotion, and a small WebGL2 engine written for it (`src/stage`). No
video clips and no AI pictures.

**Status:** approved; final render in 4K. Voice: the channel's own narrator.

## Storyboard

| # | Time | Camera | Story |
| --- | --- | --- | --- |
| 1 | 0–2.5 s | Free fall from orbit onto a hill beside an old city | **Hook:** If you dug a hole right here |
| 2 | 2.5–6.1 s | Straight through the planet, with a depth counter and the real layers | …you'd come out here |
| 3 | 6.1–11 s | Burst out of the sea, look all the way round, shoot up to orbit | Nothing. Just ocean |
| 4 | 11–21 s | Dive, skim 460 km over the waves, orbit the crater bay | Rapa: 450 people, no airport |
| 5 | 21–33.8 s | Dusk; push in to the village, then side-on over the sea | The No. 1 world album of 1993; *himene* comes from *hymn* |
| 6 | 33.8–36.3 s | The planet turns to glass; follow the light back up the hole | The other end is Jerusalem |
| 7 | 36.3–46 s | 130° orbit of the real Old City at sunset (18,000 buildings), then up as Judaea and Samaria light | Acts 1:8 |
| 8 | 46–53.8 s | One ring of light crosses the Earth and closes on the far side | From Jerusalem, this is it |
| 9 | 53.8–62.7 s | Low chase over Rome and Britain, then behind the Duff round the Southern Ocean | Nearly 1,800 years |
| 10 | 62.7–67.6 s | Follow the last leg down to the island | The teachers were Tahitian |
| 11 | 67.6–72.7 s | Slow drift over the village at night | They're still singing there |
| 12 | 72.7–77 s | Up and out, back to the first picture (it loops) | Where would your hole come out? |

## Facts and sources

- **The far side.** The point opposite Jerusalem is 31.778° S, 144.765° W, open ocean. Rapa is 464 km from it
  and 19,551 km from Jerusalem; the most any two places can be apart is 20,015 km. Measured on our map
  (`distanceKm` in `src/stage/geo.ts`). Rapa is the nearest *inhabited* place; the uninhabited Marotiri rocks
  are close by. The film says "almost nowhere further", because empty ocean is.
- **Rapa.** 451 people in the 2022 census, no airport, a ship about every two months ([Wikipedia](https://en.wikipedia.org/wiki/Rapa_Iti)).
- **The album.** *Rapa Iti* by the Tahitian Choir (126 singers from Rapa) was No. 1 on Billboard's World Albums
  chart in February 1993 ([Billboard](https://www.billboard.com/charts/world-albums/1993-02-20/),
  [Wikipedia](https://en.wikipedia.org/wiki/The_Tahitian_Choir)). Its songs are traditional, so the film does not
  call them hymns. The singing in our soundtrack is synthesised, not their recording.
- **Himene** comes from the English word *hymn* ([Music of Tahiti](https://en.wikipedia.org/wiki/Music_of_Tahiti)).
- **Acts 1:8** (KJV), shortened by the narration; the Mount of Olives is from Acts 1:12.
- **The road.** Paul reached Rome about AD 60 (Acts 28). Three British bishops were at the Council of Arles in 314
  ([source](https://en.wikipedia.org/wiki/Council_of_Arles_(314))). The Duff left in August 1796, was turned back at
  Cape Horn, went east, and reached Tahiti in March 1797
  ([source](https://en.wikipedia.org/wiki/Duff_(1794_ship))). The lines on the map are simplified.
- **The teachers.** The London Missionary Society left Tahitian teachers on Rapa in 1826
  ([Encyclopedia.com](https://www.encyclopedia.com/humanities/encyclopedias-almanacs-transcripts-and-maps/rapa)).
- **What the film leaves out.** Outside contact also brought epidemics: from about 2,000 people in 1826 Rapa fell to
  about 500 by 1829. Say so in the description or a pinned comment.
- **Simplified pictures.** Heights are exaggerated (1.35× close up). The ship is hundreds of kilometres long so it can
  be seen. The olive trees and cypresses around Jerusalem, the windows and the roof details are drawn by rule on open
  ground (`src/stage/trees.ts`), not mapped one by one. Building heights are guessed where OpenStreetMap has none, and the city shown is today's Jerusalem, not the
  one Jesus knew. The hole is, sadly, impossible.

## Map

The globe is the channel's own (`earth-8k.jpg`, `earth-europe-mena.jpg`) in **natural daylight colours**: the land keeps
its true satellite colour with the red held back, and the sea is coloured by its real depth. The palette is `DAYLIGHT` in
`src/stage/world.ts`; change those hex values to recolour the whole film.

Closer in, six nested satellite and relief pictures take over around Jerusalem and Rapa, so one camera can fall from
orbit to street level without a cut. `map/build_map.py` builds everything in `public/map`.

## Build

```bash
npm i
python3 -m venv .venv && .venv/bin/pip install numpy scipy soundfile
.venv/bin/python audio/voice.py && .venv/bin/python audio/soundtrack.py    # timing lives in src/score.json

npx remotion studio                                                        # look around
bash scripts/render_4k.sh                                                  # the pictures at 4K; stop and restart any time
bash scripts/finish_4k.sh                                                  # words + sound -> out/ends-of-the-earth-2160x3840.mp4
```

A quick preview: `npx remotion render Film out/raw.mp4 --scale=0.5 --gl=swangle --color-space=bt709`, then
`bash scripts/master.sh out/raw.mp4 out/preview.mp4`. The sound is mastered to -15 LUFS, at most -1.5 dBTP.

**The voice** is the channel's Chatterbox narrator, the one in the map Shorts: built-in voice, exaggeration 0.55, cfg 0.35,
"voice B" tone. `audio/narrate.py` holds every line with its seed; the chosen takes are in `audio/takes/narrator`. Pictures
and words are drawn apart, so changing the voice never means redrawing the planet.

On a computer with a graphics card use `--gl=angle` (also in `render_4k.sh`); it is many times faster.

## Credits for the video description

Satellite pictures: Sentinel-2 cloudless 2016 by EOX (contains modified Copernicus Sentinel data) and Copernicus
Sentinel-2, 2021. Heights: Copernicus GLO-30 and Terrain Tiles. Buildings: © OpenStreetMap contributors, via
OpenFreeMap. Coastlines: Natural Earth. Globe: NASA Blue Marble; clouds from the three-globe project. Voice: Chatterbox. Music and sound: made for this
channel.
