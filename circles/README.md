# Don't touch my circles

A vertical film of 88.7 seconds (1080 × 1920 and 2160 × 3840, 30 pictures a second): Archimedes, one old man, against sixty Roman warships, Syracuse, 213 to 212 BC. History and
science only. Every picture is ray-traced by the program in `lens/` (C++20, Embree, Open Image Denoise), the words are laid over it by Remotion (`src/`), the narrator is Chatterbox's
built-in voice at his own speed, music and sounds are made by `audio/`. The last picture melts into the first one, so the film runs in a circle.

## What is true, and where it stands

| In the film | Source |
|---|---|
| Sixty five-banked warships came by sea; the Romans thought they would be ready within five days | Polybius, Histories 8.3–4 |
| Stone throwers for every distance, arrows through loopholes a palm wide | Polybius 8.5; Livy 24.34 |
| An iron hand on a chain took the ships by the bow, lifted them, set them upright on the stern and let them fall | Polybius 8.6; Livy 24.34; Plutarch, Marcellus 15 |
| The Romans ran away when they saw a little rope or a piece of wood over the wall | Plutarch, Marcellus 17 |
| Eight months of waiting | Polybius 8.7; Plutarch, Marcellus 17 |
| A Roman counted the stones of the wall and worked out its height; the ladders were enough | Livy 25.23; Plutarch, Marcellus 18; Polybius 8.37 |
| The night of a festival with much wine | Livy 25.23–24 |
| Marcellus ordered that the old man be spared; a soldier killed him over his figures | Livy 25.31; Valerius Maximus 8.7; Plutarch, Marcellus 19 |
| Cicero found the forgotten grave under brambles and thorns in 75 BC, 137 years later: a small column with a sphere and a cylinder | Cicero, Tusculan Disputations 5.64–66 |
| A ball fills two thirds of the cylinder round it | Archimedes, On the Sphere and Cylinder 1 |

**Told, but not certain:** the Eureka story (Vitruvius 9, two hundred years later); the words "don't touch my circles" (Valerius Maximus has "do not disturb this"; the circles came later).
**Our picture:** how the machine looked (nobody has drawn it in antiquity), that he drew it in sand with a finger, the faces (they belong to nobody), the number of courses of the wall,
the soldier's shadow and foot, how the column looked in detail. A ship of this kind weighed about a hundred tons: a modern estimate. That he died is told by the darkness only.

The map is real: heights from Terrain Tiles (SRTM, ETOPO1), coasts from Natural Earth. Mountains stand higher than in nature.

## Make it

```bash
npm ci && pip install numpy scipy pillow opencv-python-headless pyshp soundfile
bash scripts/assets.sh                    # the map (assets/map)
python audio/cast.py draw audio/takes/parts A1:109 ... && python audio/narrate.py       # the narrator (the chosen takes are in Git)
python audio/score.py && python audio/voice.py && python audio/soundtrack.py             # clock, captions, music and sounds
bash scripts/pictures.sh 1080             # the pictures; SET=map build/lens still OUT.jpg 324 576 14,16 looks at one scene on the clock of the stage
```

`lens/harbour.h` sea, wall, machine · `lens/ship.h` warship · `lens/romans.h` soldiers · `lens/sand.h`, `lens/circles.h` sand, drawings, the old man · `lens/world.h` the map · `lens/crown.h` crown in
water · `lens/siege.h` rope, counted stones, ladders, general · `lens/grave.h` thorns and column · `lens/shots.h` cameras and the order of the scenes.
Faces: MakeHuman (CC0). Hands: an anatomical model with photo references. Fonts: Montserrat, Inter (OFL).
