# There is a drone shot in the Bible

A film of 98 seconds, 9:16, for CalledtoServe: Moses on Mount Nebo (Deuteronomy 34), told as one unbroken drone flight over the real land.
Everything is drawn by code: a path tracer in C++ (`lens/`), titles and captions in React (`src/`, Remotion), music and sounds in Python (`audio/`).

```
npm install
bash scripts/tools.sh                     # Intel Open Image Denoise; needs libembree-dev libstb-dev libjpeg-dev ffmpeg
bash scripts/assets.sh                    # puts the picture of the moon where the engine looks for it
bash lens/build.sh                        # the picture engine
python3 audio/score.py                    # src/score.json: the clock of the film, from the narrator's words (audio/takes)
python3 audio/voice.py                    # his passages on the clock
python3 audio/soundtrack.py               # public/audio/mix.wav (numpy, scipy, soundfile, fluidsynth with FluidR3)
bash scripts/pictures.sh 1080             # all pictures; on GitHub: .github/render.json
bash scripts/finish.sh 1080               # words and sound: out/drone-shot-1080x1920.mp4
```

## The flight

| Seconds | What one sees | Camera (`lens/direct.h`) |
| --- | --- | --- |
| 0 | a drone flies past us to an old man on a mountain and stops before his face | `hook` |
| 4 | over the edge, down into the Jordan valley | `chase` |
| 6 | a loop: up into the stars, over the back, down again | `loop` |
| 9 | once round Moses, into his eye; a blink | `orbit` |
| 14 | with his own eyes: WEST, NORTH, SOUTH, EAST stand in the land | `four` |
| 18 | straight up, until the land is a printed page: Deuteronomy 34 | `rocket` |
| 21 | mountains push through the page; the flight along the names, the whole circle | `names_` |
| 32 | back over his shoulder; night; light runs out of his eyes over everything he can see | `reveal`, `crane` |
| 39 | Jericho: yes. The sea, Dan: hidden. The whole land from above: one patch of light | `ask`, `tenth_` |
| 47 | north, to one round mountain in the last light | `north_` |
| 52 | behind him; the land rises like a wave, with all its names | `home` |
| 60 | round to his face; the whole land stands in his eye | `into` |
| 64 | down to the river; the drone stops as if before glass; the moon over Nebo | `halt`, `bank` |
| 70 | only the staff is left; days and nights race | `alone` |
| 73 | over the river by night, along the silver Jordan, to a mountain without a name | `crossing` |
| 75 | three men asleep, light, two men beside Him; one has the staff | `lens/tabor.h` |
| 81 | away from the light, until one sees which mountain it is | `away` |
| 87 | from one mountain to the other; the light answers | `both` |
| 91 | low over the morning sea | `glide` |
| 94 | the page once more; into it, and the film begins again | `closer` |

`lens/shots.h` holds the light, the state of the land and who is there at every second.

**The land** (`map/`, `lens/ground.h`). Heights and satellite colours of the real land in five layers, from 10 m per point round Nebo to 1.2 km at the edge. `map/old_land.py` takes out today's towns, fields, roads and salt works and gives the lakes their old level. The curve of the Earth is built in.

**What could he see?** `map/viewshed.py` calculates it from the heights, with the curve of the Earth and normal refraction: from the lookout, all spots together see 10.0 % of the land west of the Jordan from Dan to Beersheba, the best single spot 6.8 %. Dan, the sea, Beersheba, Zoar: nothing. Mount Tabor: from most spots. In the film every single point is asked again while it is drawn: a ray to his eyes (`Flight::seen`).

**Names** (`assets/names.py`): solid letters, several kilometres high, standing at their places. The page is the King James text, laid over the land itself.

**One mesh, four states** (`struct Way` in `lens/flight.h`): paper, painted land, land lit only by his look, and land that rises and bends round him.

**The narrator** is the channel's own (Chatterbox). Each passage was spoken ten times or more, the best take was chosen, nothing is stretched; pictures, titles and harmony follow his words (`src/score.json`).

**Checks** (`checks/`): `hooks.mjs` (something new every 4 seconds at the latest, never two texts at once), `sync.py`, `hear_mix.py`, `film.sh`, `same.py`, `flow.py`, `steps.py`, `frames.py`.

## Where the world comes from

Sentinel-2 cloudless 2016, https://s2maps.eu by EOX IT Services GmbH, CC BY 4.0 (contains modified Copernicus Sentinel data 2016) · ESA WorldCover 2021, CC BY 4.0 · heights: Terrain Tiles (SRTM and others) · moon: NASA · faces and hands: MakeHuman (CC0) · fonts: Montserrat, Inter, EB Garamond (OFL).
Our own picture: the drone, the face, the staff that stays, the land that rises. What is open, and all sources: `../texts/drone-texts.md`.
