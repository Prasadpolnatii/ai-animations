# Fourteen Nights

A vertical film of 87.1 seconds (1080 × 1920 and 2160 × 3840, 30 pictures a second): the storm and shipwreck of Acts 27, checked against four things one can still look up: a wind, a time, a depth
and a title. Every picture is ray-traced by the program in `lens/` (C++20, Embree, Open Image Denoise), the words are laid over it by Remotion (`src/`), the narrator is Chatterbox's built-in voice
at his own speed, music and sounds are made by `audio/`. The last picture, a drop of ink in which the storm turns, is the first one.

## What is written, and where

| In the film | Source |
|---|---|
| 276 people; cargo overboard; no sun, no stars; the fourteenth night; twenty and fifteen fathoms; four anchors; everybody safe | Acts 27:18–20, 27–29, 37, 44 |
| The wind: Euraquilo. Known from nowhere else for a long time, by some taken for a false reading; then found on a wind compass of twelve winds in a pavement at Thugga (Dougga, Tunisia) | Acts 27:14; CIL VIII 26652; C. J. Hemer, *Euraquilo and Melita*, JTS 26 (1975), and *First Person Narrative in Acts 27–28*, Tyndale Bulletin 36 (1985) 98 |
| Thirteen days, one hour, and twenty-one minutes: 476.6 miles from Clauda to the point of Koura, 36.5 miles a day | James Smith of Jordanhill, *The Voyage and Shipwreck of St Paul*, 1848; 4th ed. 1880, 125–127 |
| Twenty fathoms, then fifteen, on the way into St Paul's Bay | Smith 1880, 131; Hemer 1985, 106. Checked with the EMODnet survey: on the course from Clauda 37 m and 27.5 m lie 0.7 to 2.2 km apart, a quarter to three quarters of an hour of drifting |
| "The first man of the island"; a Roman knight of Malta, πρῶτος Μελιταίων | Acts 28:7; IG XIV 601 (AD 14–37) |
| The writer says "we" | Acts 27:1–28:16; ἤμεθα, 27:37 |

**Not certain:** which bay it was (most scholars: Malta; also proposed: Mljet, Kefalonia). Smith's sum depends on the drift he was given by two navy captains. The compass of Thugga cannot be dated.
The stone with the title is lost; its text was copied. Some scholars take "we" for a way of telling sea stories.
**Our picture:** the ship above the waterline and its paint, all faces (they belong to nobody), the sea chart, the scenes. The storm seen from space is a real one, 28 September 2018, on the same route; it
is not Paul's.

## The map is real

`assets/geo` (kept in Git, made by `map/build_map.py` and `map/pack.py`): the clouds as NOAA-20/VIIRS saw them, their heights from its thermal band · colours of the land: Sentinel-2 cloudless 2016 by
EOX IT Services GmbH (CC BY 4.0, contains modified Copernicus Sentinel data 2016), NASA Blue Marble · heights: Terrain Tiles · sea floor of Malta: EMODnet Bathymetry Consortium (CC BY 4.0).
Mountains and clouds stand higher than in nature.

## Make it

```bash
npm ci && pip install numpy scipy pillow opencv-python-headless soundfile
python audio/cast.py draw audio/takes/parts A1:111 ... && python audio/narrate.py       # the narrator (the chosen takes are in Git)
python audio/score.py && python audio/voice.py && python audio/soundtrack.py             # clock, captions, music and sounds
bash scripts/pictures.sh 1080             # the pictures; SET=gale build/lens still OUT.jpg 324 576 5.9,29.6 looks at one scene
```

`lens/globe.h`, `lens/orbit.h` the Earth, the storm, the bay · `lens/swell.h` the sea (sum of thousands of waves, FFT) · `lens/corbita.h` the grain ship · `lens/crew.h`, `lens/gear.h` people, jars, lead,
anchors · `lens/gale.h` the storm at sea level · `lens/abyss.h` under water · `lens/cove.h` wreck and beach · `lens/chart.h` chart, dividers, the hand · `lens/rose.h` the compass of Thugga ·
`lens/marble.h` the inscription · `lens/scroll.h` the page of Acts 27 · `lens/shots.h` cameras, light and the order of the scenes · `lens/movie.h` how one scene becomes the next.
Faces: MakeHuman (CC0). Fonts: Montserrat, Inter, Cinzel, IM Fell, GFS Neohellenic (OFL).
