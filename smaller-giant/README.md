# One stone

A film of 101.6 seconds, 9:16, for CalledtoServe. The whole film is one throw of a stone: it leaves the hand of a shepherd, stands still in the air before the hole of a cave,
and while it stands there we see what lies behind the hole: the Great Isaiah Scroll, how it was written, hidden, found, sold and read (Isaiah 40:8, 1 Samuel 17).
Everything is drawn by code: a path tracer in C++ (`lens/`), titles and captions in React (`src/`, Remotion), music and sounds in Python (`audio/`).

```
npm install
bash scripts/tools.sh                     # Intel Open Image Denoise; needs libembree-dev libstb-dev libjpeg-dev ffmpeg
bash scripts/assets.sh                    # looks whether everything is there
bash lens/build.sh                        # the picture engine
python3 audio/score.py                    # src/score.json: the clock of the film, from the narrator's words (audio/takes)
python3 audio/voice.py                    # his passages on the clock
python3 audio/soundtrack.py               # public/audio/mix.wav (numpy, scipy, soundfile, fluidsynth with FluidR3)
bash scripts/pictures.sh 1080             # all pictures; on GitHub: .github/render.json
bash scripts/finish.sh 1080               # words and sound: out/one-stone-1080x1920.mp4
bash scripts/cover.sh 2160                # the cover: out/cover-2160.jpg
```

On GitHub, twenty computers draw the film together: `{"film": "one-stone", "width": 2160, "pieces": 320, "words": false, "computers": 20, "run": 1}` in `.github/render.json`.
Every computer stays and takes one small piece after the other (`.github/crew.mjs`), so the fast ones draw more. `bash scripts/lay.sh 2160 PIECES_DIR` then lays words and sound over them.

## The film

| Seconds | What one sees | Set |
| --- | --- | --- |
| 0 | the stone in the air, the shepherd behind it, the cliff above the Dead Sea; the rock turns to glass | `lens/site.h`, `shoreland.h`, `rock.h` |
| 10 | the stone stands still; past it into the cave, a shaft of light, jars | `lens/site.h`, `jar.h` |
| 17 | through the clay, the maze of the rolled leather, a gorge of letters | `lens/scroll.h` (Roll) |
| 20 | the pen, the missing line, the second hand, four drops of ink | `lens/scroll.h` (Desk), `leather.h` |
| 31 | the drops are torches: the legion at night | `lens/legion.h`, `blaze.h` |
| 33 | the night seen from inside the jar; a lid comes over it, a ring of torchlight is left under its rim and runs round to the right | `lens/inner.h` |
| 37 | the ring has become the edge of the earth: the stone as the earth; days and nights; four words of rock that break | `lens/planet.h` |
| 50 | the crash; a face in the hole; he runs | `lens/site.h`, `direct.h` |
| 57 | the lid is lifted; the roll in his hands; a long table | `lens/inner.h`, `table.h` |
| 65 | through the roll, over the earth, into the press; four scrolls on a newspaper | `lens/planet.h`, `press.h` |
| 74 | the medieval Bible, ten lamps, the scroll; letters fly; grass, a flower, letters that stand | `lens/reading.h` |
| 94 | the earth is a stone in the dust; a hand, the throw, once round it, and the film begins anew | `lens/direct.h` (finish), `site.h` |

`lens/direct.h` holds the cameras of the cliff and the light; `lens/shots.h` which set is on and how one becomes the next.

**The stone** (`lens/rock.h`, `map/world.py`). Its surface carries the real relief of the earth, land and sea floor, from the first picture on: faint in the air, plain at the end. In the
middle of the film the same relief is the planet.

**The scroll** (`assets/column.py`). Column 33 of the Great Isaiah Scroll is set again in letters drawn after its own hand, line 7 with the gap in the text, then the words of the second hand over the
line and down the margin, and the four dots. `pen.bin` holds the way of the pen, `stand-scroll.bin` the last four words of the verse as solid letters. `assets/paper.py` makes the newspaper of 1 June
1954 and the medieval page after the hand of the Aleppo Codex. The scroll spells "our God" with one letter more; when the letters fly over, that one stays dark.

**Four.** Four dots, four torches, four empires, four scrolls, four words that stand: the same four notes (A D E F, at the end F sharp) in `audio/soundtrack.py`. The drops lie where the flames
burn: the men were put where the camera needs them (`lens/legion.h`).

**The words on the screen** fall like stones and crumble like the empires (`src/Words.tsx`). One title rises instead and stays whole: "The word of our God stands forever".

**The narrator** is the channel's own (Chatterbox). Each passage was spoken many times, the best take was chosen, nothing is stretched; pictures, titles and harmony follow his words (`src/score.json`).

**Checks** (`checks/`): `hooks.mjs` (something new every 4 seconds at the latest, never two texts at once), `sync.py`, `hear_mix.py`, `film.sh`, `same.py`, `flow.py`, `steps.py`, `frames.py`, `words.py`.

## Where the world comes from

Heights: Terrain Tiles (SRTM and others) · sea floor: NOAA ETOPO 2022 · colours of the land: Sentinel-2 cloudless 2016, https://s2maps.eu by EOX IT Services GmbH, CC BY 4.0 (contains modified
Copernicus Sentinel data 2016), NASA Blue Marble · Hebrew text: Westminster Leningrad Codex (public domain) ·
Hebrew letters: Ancient Semitic Fonts of the Culmus project, Yoram Gnat (GPL 2 with font exception; only drawn pictures are in this folder) · faces and hands: MakeHuman (CC0) ·
fonts: Montserrat, Inter, Liberation Serif (OFL) · Bible text: World English Bible (public domain).
Our own picture: the faces, the slow motion, the stone as the earth, the letters of the empires, the glass, the flying letters, the small ads round the real one. What is open, and all sources:
`../texts/stone-texts.md`.
