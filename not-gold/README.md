# This is not gold

A film of 99.6 seconds, 9:16, for CalledtoServe: Pharaoh Shishak takes the golden shields of Solomon and signs his name in Karnak; King Rehoboam has new ones
made, of bronze (1 Kings 14:25-28, 2 Chronicles 12). Everything is drawn by code: a path tracer in C++ (`lens/`), titles and captions in React (`src/`, Remotion),
music and sounds in Python (`audio/`).

```
npm install
bash scripts/tools.sh                     # Intel Open Image Denoise; needs libembree-dev libstb-dev libjpeg-dev ffmpeg
bash scripts/assets.sh                    # looks whether everything is there
bash lens/build.sh                        # the picture engine
python3 audio/score.py                    # src/score.json: the clock of the film, from the narrator's words (audio/takes)
python3 audio/voice.py                    # his passages on the clock
python3 audio/soundtrack.py               # public/audio/mix.wav (numpy, scipy, soundfile, fluidsynth with FluidR3)
bash scripts/pictures.sh 1080             # all pictures; on GitHub: .github/render.json
bash scripts/finish.sh 1080               # words and sound: out/not-gold-1080x1920.mp4
bash scripts/cover.sh 2160                # the cover: out/cover-2160.jpg
```

On GitHub, twenty computers draw the film together: `{"film": "not-gold", "width": 2160, "pieces": 384, "words": false, "computers": 20, "run": 1}` in `.github/render.json`.
Every computer stays and takes one small piece after the other (`.github/crew.mjs`), so the fast ones draw more. `bash scripts/lay.sh 2160 PIECES_DIR` then lays words and sound over them.
The clothes are simulated on every computer; `lens/build.sh` uses the same instructions for all processors, so they fall the same way everywhere, and every piece brings their checksums.

## The film

| Seconds | What one sees | Set |
| --- | --- | --- |
| 0 | a blazing edge of metal, round the shield, a face behind it, its dark side | `lens/court.h`, `shield.h` |
| 5 | a chisel; nine blows, and the name of Shoshenq runs out of the stone | `lens/signed.h` |
| 7 | through the ring of his name into the hall: 48 cedar trunks, 500 golden shields; the light goes out | `lens/hall.h` |
| 17 | 1,200 golden chariots on the map; the camera climbs, and behind the horizon the pharaoh rises | `lens/army.h`, `mask.h`, `land.h` |
| 26 | Karnak: the god, the ropes, along the wall of the bound men; one stone steps out, then all | `lens/karnak.h` |
| 37 | the stones land on the map: Gibeon, Beth-Shean, Taanach, Megiddo | `lens/jewel.h`, `land.h` |
| 43 | a brush, and under the sand his name | `lens/signed.h`, `dust.h` |
| 47 | one setting of the jewel is empty: Jerusalem | `lens/land.h` |
| 53 | the hall once more: the shields tremble and fly off; pale circles on the wood | `lens/hall.h` |
| 62 | a shield rolls in, spins, and is a bracelet; over the rim into its inside | `lens/bangle.h` |
| 69 | the fire: a shield of bronze | `lens/forge.h` |
| 73 | the king between his guards; the guardroom; the same walk, the same shine | `lens/court.h`, `forge.h` |
| 84 | he walks away from the light of the Temple; behind him the door closes | `lens/court.h` |
| 90 | his face in the metal; his face | `lens/court.h`, `face.h` |
| 95 | the row of guards, the shield again, and the film begins anew | `lens/court.h` |

`lens/direct.h` holds every camera, the light and who moves; `lens/shots.h` which set is on and how one becomes the next.

**The wall** (`wall/relief.py`). The plates 252 and 253 of Lepsius' Denkmäler III, drawn in front of the wall in the 1840s, are read line by line and turned into heights
(-40 to +10 mm). The 156 rings are found by their shape and numbered as scholars number them, so that ring 23 really is Gibeon, 16 Beth-Shean, 14 Taanach, 27 Megiddo.

**The map** (`map/jewel.py`). Real heights and coasts, cut into cells between wires of gold like the breast ornament of a pharaoh: lapis lazuli for the sea, green enamel
for the green land, turquoise for marsh and delta, honey-coloured stone for the desert, limestone for the rest. The setting at Jerusalem stays empty.

**One dice for picture and sound.** The stones on the map land when `hf()` in `lens/core.h` says so; `audio/soundtrack.py` asks the same dice (`dice()`).

**The music.** The tune of the gold is played three times: in Solomon's hall, as a march for the bronze shields, and note for note once more until it breaks off at "no gold".
At "God sees the heart" it comes back quietly, with everything that glittered taken away.

**The narrator** is the channel's own (Chatterbox). Each passage was spoken ten times or more, the best take was chosen, nothing is stretched; pictures, titles and
harmony follow his words (`src/score.json`).

**Checks** (`checks/`): `hooks.mjs` (something new every 4 seconds at the latest, never two texts at once), `sync.py`, `hear_mix.py`, `film.sh`, `same.py`, `flow.py`, `steps.py`, `frames.py`, `words.py`.

## Where the world comes from

Wall: R. Lepsius, Denkmäler aus Aegypten und Aethiopien III, plates 252 and 253 (public domain; scan: University Library Halle) · heights: Terrain Tiles (SRTM and others) ·
coasts and rivers: Natural Earth · faces and hands: MakeHuman (CC0) · fonts: Montserrat, Inter (OFL).
Our own picture: the faces, the golden army, the giant mask, the look of the shields, the king's feelings, the columns nearer to the wall than they are. What is open, and
all sources: `../texts/gold-texts.md`.
