# The town that was a trap

A film of 90 seconds, 9:16, for GlobeTraced: how a name that was invented to catch a thief became a real place, and was deleted again. Agloe, New York.
Everything is drawn by code: a path tracer in C++ (`lens/`), titles and captions in React (`src/`, Remotion), music and sounds in Python (`audio/`).

```
npm install
bash scripts/tools.sh                     # Intel Open Image Denoise; needs libembree-dev libstb-dev libjpeg-dev ffmpeg
bash lens/build.sh                        # the picture engine
python3 audio/voice.py audio/takes/magellan-1-elevenlabs.io.mp3     # his words, laid on the clock (without a recording: audio/narration.py, an estimate)
python3 audio/score.py                    # src/score.json: the clock of the film
python3 audio/soundtrack.py               # public/audio/mix.wav (numpy, scipy, soundfile, fluidsynth with FluidR3)
bash scripts/pictures.sh 1080             # all pictures; on GitHub: .github/render.json
bash scripts/finish.sh 1080               # words and sound: out/trap-town-1080x1920.mp4
```

## The pictures

| Seconds | Set | File |
| --- | --- | --- |
| 0 | the town at dusk, real; without a joint it becomes its own picture on card, on a mousetrap | `lens/town.h`, `lens/table.h` |
| 6 | a filling station; thousands of road maps fly like birds | `lens/station.h` |
| 11 | a light table: eleven maps in different colours, all the same world | `lens/office.h` |
| 17 | wooden letters fall into a sheet, each one nearer to us; two names; O G L E A jump up and become AGLOE | `lens/office.h` |
| 26 | wet ink, the real valley in layers of paper, trees that unfold | `lens/valley.h` |
| 34 | the trap waits; a real lens over the rival's map; the bow comes down | `lens/table.h` |
| 45 | the drive: the front of reality comes to meet us, paper becomes land; the house at sunrise | `lens/town.h` |
| 51 | the porch, the map on the wall, the board | `lens/town.h` |
| 58 | the deed, one dollar that spins until it falls, a hand made of shadow that sets down a house | `lens/deed.h` |
| 71 | seven decades of maps, seven kinds of lettering; a telephone; the name is deleted; the town falls flat | `lens/pages.h`, `lens/table.h` |
| 78 | London from real data; a hundred false streets curl up and leave | `lens/pages.h` |
| 82 | the map is folded; torn pieces whirl and, from one single point, are the first picture again | `lens/pages.h`, `lens/table.h` |

`lens/shots.h` holds every camera, the light and the order; `lens/movie.h` the joins (holes, tears, a map that flies to the lens).

**The flat town.** `scripts/bake.sh` photographs the real set in layers from the camera of the first picture. Each layer is printed on a card at its true distance and projected from the same point. From there nobody can see the difference; one step aside, and it is a stage.

**Two clocks.** The scenes were rehearsed on one clock (`stage`), the film runs on the narrator's (`marks`). Between two moments the stage runs a little faster or slower (`audio/clock.py`, `lens/kit.h`). With a new recording only `audio/takes/words.json` changes.

**The voice** (`audio/voice.py`). One recording of the whole text, cut only in his own silences; nothing is stretched. Where he rests, the rest itself says when a word begins, so letters and captions land on the spoken letter. The mix steps back wherever a word would be covered (`make_room` in `audio/soundtrack.py`, checked with `checks/hear_mix.py`).
It was made with ElevenLabs (elevenlabs.io), voice "Magellan", model `eleven_v4`, on a free plan: such a recording may not be used commercially, and a published title must name elevenlabs.io. With a recording from a paid plan, run the three `audio/` steps again and draw the pictures again.

## Where the world comes from

US Census TIGER/Line 2023 (roads, rivers; public domain) · USGS National Map (photographs; public domain) · Terrain Tiles, USGS 3DEP (heights) · London: © OpenStreetMap contributors, ODbL.
The town is our own picture: how the real building looked is not known to us. The facts and what is open: `../prompts/trap-town/`.
