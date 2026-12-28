# The Helmet

A vertical film of 83.2 seconds (1080 × 1920 and 2160 × 3840, 30 pictures a second): how a dropped helmet brought down Sardis, the city of Croesus, and what that has to do with the letter
to Sardis in Revelation 3. Every picture is ray-traced by the program in `lens/` (C++20, Embree, Open Image Denoise), the words are laid over it by Remotion (`src/`), the narrator is
Chatterbox's built-in voice at his own speed, music and sounds are made by `audio/`. The last picture, an eye in which the helmet falls, runs into the first one.

## What is written, and where

| In the film | Source |
|---|---|
| "Attack Persia, and a great empire will fall" | Herodotus 1.53 |
| A soldier's helmet rolled down the cliff, he climbed after it; a Persian saw it and led the others up. No guard stood there, because nobody thought it could be climbed | Herodotus 1.84 |
| Gold in the river Pactolus | Herodotus 1.93, 5.101 |
| Croesus struck the first coins of pure gold, a lion facing a bull | coins of about 550 BC (croeseids) |
| About 214 BC the city fell again, at a stretch of wall without guards; vultures sat on it, two ladders were set up at night | Polybius 7.15–18 |
| "Wake up ... I will come like a thief" | Revelation 3:1–6 (the Greek words on the letter: Westcott and Hort) |
| Seven churches, seven golden lampstands; John on Patmos | Revelation 1:9, 1:20 |
| A helmet of iron with bronze trim, eight plates, found in 1987 in the burned ruins at the city wall, about 547 BC | Archaeological Exploration of Sardis, catalogue no. 211 |

**Not certain:** whose helmet was found, and whether it has to do with the soldier of Herodotus. That the letter plays on the two falls of the city is an old and widely shared reading; the Bible does
not say it, and some scholars doubt it. The year of the first fall (547 or 546 BC) is debated.
**Our picture:** the palace, the golden lion, all faces (they belong to nobody), the map on a coin. The cliff is higher and steeper than what 2,500 years of rain have left of it.

The map is real: heights from Terrain Tiles. Mountains stand higher than in nature.

## Make it

```bash
npm ci && pip install numpy scipy pillow opencv-python-headless pyshp soundfile fonttools
bash scripts/assets.sh                    # the three maps (assets/map)
python audio/cast.py draw audio/takes/parts A1:92 ... && python audio/narrate.py        # the narrator (the chosen takes are in Git)
python audio/score.py && python audio/voice.py && python audio/soundtrack.py             # clock, captions, music and sounds
bash scripts/pictures.sh 1080             # the pictures; SET=citadel build/lens still OUT.jpg 324 576 30.2,44.7 looks at one scene
```

`lens/helmet.h` the helmet, new and excavated · `lens/land.h` hill and cliff · `lens/citadel.h` wall, city, armies, the way down, night, letter · `lens/palace.h` palace and lion · `lens/coin.h`,
`lens/treasury.h` the map on the coin, the army of coins · `lens/river.h` the river of gold · `lens/watcher.h` the eye · `lens/lamps.h` seven lampstands on the gold map · `lens/papyrus.h` the letter ·
`lens/dig.h` excavation and museum · `lens/blaze.h` fire and smoke · `lens/shots.h` the order of the scenes and how one becomes the next.
Faces: MakeHuman (CC0). Lion and bull: Poly Haven (CC0). Hands: an anatomical model with photo references. Fonts: Montserrat, Inter, GFS Neohellenic (OFL).
