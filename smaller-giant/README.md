# The Smaller Giant

A film of 83.6 seconds, 9:16, for CalledtoServe: a stone that a shepherd threw into a cave in 1947 made Goliath almost a metre smaller (1 Samuel 17, the scroll of Samuel from cave 4 at Qumran).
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
bash scripts/finish.sh 1080               # words and sound: out/smaller-giant-1080x1920.mp4
bash scripts/cover.sh 2160                # the cover: out/cover-2160.jpg
```

On GitHub, twenty computers draw the film together: `{"film": "smaller-giant", "width": 2160, "pieces": 200, "words": false, "computers": 20, "run": 1}` in `.github/render.json`.
Every computer stays and takes one small piece after the other (`.github/crew.mjs`), so the fast ones draw more. `bash scripts/lay.sh 2160 PIECES_DIR` then lays words and sound over them.

## The film

| Seconds | What one sees | Set |
| --- | --- | --- |
| 0 | a stone flies over barley and strikes a giant; his bronze flies to pieces, a smaller man stands inside, and round him glows what he was | `lens/fight.h` (hook), `giant.h`, `burst.h` |
| 3 | a boy with a sling: not his stone; the other stone in the dust | `lens/fight.h` (boy, lies), `boy.h` |
| 6 | six cubits and a span fall on each other beside the giant | `lens/fight.h` (measure), `burst.h` |
| 11 | straight up over the land at night, a light for every copy; one after the other goes out | `lens/journey.h` (rise), `vale.h`, `ground.h` |
| 16 | days race; the year stands in the valley, a thousand metres high; through the middle of 1947 | `lens/journey.h` (year), `names.h` |
| 18 | behind the stone over the hills to the Dead Sea | `lens/journey.h`, `ground.h` |
| 20 | a cliff, a shepherd, the dark hole; inside a jar; it breaks | `lens/site.h`, `cave.h`, `jar.h` |
| 27 | a scroll rolls open | `lens/unroll.h`, `leather.h` |
| 32 | the cliffs by night, a light in each of the eleven caves, a fountain of shreds | `lens/journey.h` (caves) |
| 37 | thousands of shreds; on one of them stands Goliath; "four" | `lens/shreds.h`, `burst.h` |
| 47 | the test with Isaiah: letters of gold fall into the hollows of the old scroll | `lens/fit.h` |
| 63 | he comes through the corn; behind him, in golden light, his larger self | `lens/fight.h` (giantComes), `burst.h` (lightBody) |
| 67 | the boy runs, the sling, the throw, the fall | `lens/fight.h`, `boy.h`, `moves.h` |
| 75 | straight above them and up, 330 kilometres; the sun over the edge of the Earth | `lens/journey.h` (ascend, last) |
| 83 | the stone comes before the sun, covers everything, and the film begins anew | `lens/journey.h` (covers), `fight.h` |

`lens/shots.h` says which set is on and how one becomes the next.

**How large he is.** 1 Samuel 17:4 says six cubits and a span in the medieval Hebrew Bible, four cubits and a span in the scroll of Samuel from cave 4 (4QSam-a). With 45.7 cm for a cubit and half of that for a
span these are 2.97 and 2.06 metres. Both giants and the tower of blocks beside them have exactly these heights (`lens/vale.h`: TALL, SMALL; `burst.h`: cubit).

**The body of light** (`lens/burst.h`, `lens/trace.h` skin 96). His former size is the same man in the same armour, but made of light: only the surface that is turned to us glows, it stands before the haze, and
whoever stands inside it stays clear.

**The land** (`map/`, `lens/ground.h`, `lens/vale.h`). Real heights and real colours from the Valley of Elah to the Dead Sea, and from there to Sinai and Galilee, in the right places and distances, on a round Earth. Today's towns,
fields and roads are taken out. The eleven caves are lit where they really are.

**The shred** (`assets/samuel.py`) is drawn by us; only its reading "four cubits and a span" is that of the scroll.

**Nothing smears when it moves.** Faces, clothes, hair and bronze are new shapes in every picture. Each of their points knows where it was one picture earlier (`lens/kit.h`: fresh, put, move), so what is left
of the noise is evened out along the real movement (`lens/develop.h`: steady).

**The music** (`audio/soundtrack.py`). The giant has a tune of his own in the low brass. At "the giant got smaller" the same tune is played by a celesta. Six blows for six cubits, four notes for "four", and two real
silences: before the jar breaks, and when he has fallen. At "God" the piece is in D major for the first time.

**The words on the screen** (`src/Words.tsx`) fall from above and break like bronze. At "the giant got smaller" every letter is smaller than the one before.

**The narrator** is the channel's own (Chatterbox). Each passage was spoken many times, the best take was chosen, nothing is stretched; pictures, titles and harmony follow his words (`src/score.json`).

**Checks** (`checks/`): `hooks.mjs` (something new every 3 seconds at the latest, never two texts at once), `stand.mjs`, `sync.py`, `hear_mix.py`, `film.sh`, `same.py`, `flow.py`, `steps.py`, `frames.py`, `words.py`.

## Where the world comes from

Heights: Terrain Tiles (SRTM and others) · colours of the land: Sentinel-2 cloudless 2016, https://s2maps.eu by EOX IT Services GmbH, CC BY 4.0 (contains modified Copernicus Sentinel data 2016) ·
towns, fields and woods: ESA WorldCover 2021 (CC BY 4.0) · Hebrew text: Westminster Leningrad Codex (public domain) · Hebrew letters: Ancient Semitic Fonts of the Culmus project, Yoram Gnat (GPL 2 with font exception;
only drawn pictures are in this folder), Noto Serif Hebrew (OFL) · bodies, faces and hands: MakeHuman (CC0) · fonts: Montserrat, Inter (OFL).
Our own picture: the faces, the armour (after 1 Samuel 17:5-7), the giant who breaks, the giant of light, the lights of the copies, the letters of gold. What is open, and all sources: `../texts/giant-texts.md`.
