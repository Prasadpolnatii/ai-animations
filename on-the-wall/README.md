# The Writing on the Wall

A vertical film of 76.4 seconds for @CalledtoServe (1080 × 1920 and 2160 × 3840, 30 pictures a second). Daniel 5: the last night of Babylon,
the hand that wrote four words, a king whose name nobody could find outside the Bible until it came out of the ground, written in clay,
and why he could only offer the *third* place in his kingdom.

Everything is made by the code in this folder: the pictures (C++20, Embree, Open Image Denoise), the words (Remotion), the voice
(Chatterbox), the music and the sounds (Python, FluidSynth).

## How to make it

```bash
bash scripts/assets.sh                    # the real heights, coasts and rivers -> assets/map
python audio/cast.py draw takes B1:90 B1:91 ...   # the voice: many takes of every passage (or .github/voice.json: twenty computers) ...
python audio/narrate.py                   # ... and the chosen ones become the story, at his own speed -> audio/takes
python audio/score.py                     # the voice leads: every scene starts on the beat nearest to its word -> src/score.json
python audio/voice.py && python audio/soundtrack.py --parts && python checks/flow.py && python checks/natural.py
OIDN=$(bash scripts/tools.sh) bash lens/build.sh
build/lens sound src/labels.json 0 0 0    # where the names of the map stand in every picture
bash scripts/pictures.sh 1080 && bash scripts/finish.sh 1080     # or .github/render.json: twenty computers
bash scripts/lay.sh 1080 PIECES [NEWER_PIECES ...]               # joins pieces that were drawn without words
bash scripts/deliver.sh out/on-the-wall-2160x3840.mp4 out/deliver  # a master for uploading and a lighter copy for sending
```

`SET=hall LENS_LOOK=x,y,z,x,y,z,fov build/lens still look.jpg 360 640 22.4` looks at one set from anywhere; `SET=portrait … 0.3` shows
person 0 of the cast (calm below .3, afraid below .6, in wonder above); `SET=tailor … 1.2` shows clothes, turning round. With `SET` the time is a moment of the stage
(`stage` in `src/score.json`), without it a second of the film.

## The files

| | |
|---|---|
| `lens/trace.h` `develop.h` `sculpt.h` `kit.h` | the path tracer, the film developer, shapes, tools. New here: skin that lets light in (`beneath`), hair as ribbons |
| `lens/face.h` `people.h` `hand.h` `folk.h` | real faces with ten movements, hair and beards strand by strand, wet eyes, real hands |
| `lens/cloth.h` | real clothes: tunics cut and sewn from two pieces of cloth, shawls, head cloths, belts, fringes; they fall over the body as cloth falls |
| `lens/glaze.h` | glazed bricks of Babylon; lions in relief that can walk |
| `lens/street.h` | the painted wall of today; its bricks turn round |
| `lens/city.h` | Babylon at night: gate, processional way, palace, tower, river |
| `lens/writing.h` `hall.h` | the four words as strokes of a finger; the throne hall, the feast, the king, Daniel, the scales |
| `lens/dig.h` `clay.h` `atlas.h` | the desert of Ur, the clay cylinder, the map of glazed bricks it leaves behind |
| `lens/river.h` | the army in the Euphrates; the ruin of the hall today |
| `lens/shots.h` | every camera and every light, and `plan()`: which set is on when |
| `audio/cast.py` `casting.json` `narrate.py` | the narrator: many takes of every passage, the calmest clear one is chosen; he is never slowed down or hurried |
| `audio/score.py` `voice.py` `soundtrack.py` | the clock that follows the voice, the captions, one piece of music without a seam |
| `audio/clock.py` | two clocks: the film runs at the speed of the narrator, the scenes keep the clock on which they were directed; the same in `lens/kit.h` |
| `src/Words.tsx` | titles, captions, names on the map |

## What is known, and what is only our picture

* **The story** is Daniel 5: the thousand lords (5:1), the vessels from the temple in Jerusalem (5:2–3), the hand and the plaster opposite the
  lampstand (5:5), the king's fear (5:6), "the third ruler in the kingdom" (5:7, 16, 29), the words MENE, MENE, TEKEL, UPHARSIN (5:25) and
  their meaning (5:26–28), the king's death that night (5:30).
* **The name.** No ancient writer whose work we had named King Belshazzar unless he followed the Bible. In 1854 J. G. Taylor found clay
  cylinders of King Nabonidus in the foundation of the ziggurat of Ur; the king prays there for Belshazzar (Bel-shar-usur), his
  "first-born son", his "own offspring".
* **Father and son.** Nabonidus spent about ten years (553 to 543 or 542 BC) at Tayma in Arabia, some 800 km away, and gave his son the army
  and the government. When Babylon fell he had been back for about four years, and was still the king. That is why many think the son could offer only the third place. The Bible does not say so itself, and the
  inscriptions never call the son "king". (Others think of a council of three.)
* **The room.** Robert Koldewey dug out the throne room of the palace, 17 by 52 metres, its walls covered with white gypsum. He wrote that
  whoever wants to place Belshazzar's feast can do so "in this immense room". No writing was ever found on its walls: the wall that
  falls, and the words that stay, are our picture. That the hall had a vaulted roof is Koldewey's guess.
* **The words.** The four words are written in Imperial Aramaic, the script of that empire, one word a line. How they were arranged nobody
  knows. They are also names of weights: a mina, a mina, a shekel and halves; hence the scales and the duck-shaped weights.
* **The night.** The Nabonidus Chronicle dates the fall of Babylon to the 16th of Tashritu, 12 October 539 BC (the moon was just past full), and says
  that the army entered without a battle. That it came in through the river, whose water had been led away, while the city was
  feasting, is told by Herodotus (1.191). The Chronicle does not mention it.
* Many scholars see Daniel 5 as a story that was written down centuries later; others hold it to be an account of the time.
* Faces, robes, the order of the tables, the size of the hand and of the letters are our picture. Nobody shown here is a real person.

## Sources and thanks

* R. Koldewey, *The Excavations at Babylon* (1914), https://www.gutenberg.org/ebooks/71398
* The cylinders of Nabonidus from Ur, https://oracc.museum.upenn.edu/ribo/babylon7/Q005430 and https://www.livius.org/sources/content/nabonidus-cylinder-from-ur/
* Herodotus 1.191, https://www.livius.org/sources/content/herodotus/cyrus-takes-babylon/
* Mene, mene, tekel, upharsin, https://www.jewishencyclopedia.com/articles/10678-mene-mene-tekel-upharsin.html
* Heights: Terrain Tiles (SRTM, ETOPO1 and others), https://registry.opendata.aws/terrain-tiles/ · coasts and rivers: Natural Earth
* Heads, hands, skin and teeth: the free human of the MakeHuman project (CC0), shaped after studying photographs · Noto Sans Cuneiform (OFL)
* Voice: Chatterbox (MIT) · orchestra: FluidR3 GM (MIT) · pictures: Embree and Open Image Denoise (Apache 2.0)
