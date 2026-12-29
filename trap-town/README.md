# This line is straight

A vertical film of 57.6 seconds for the channel GlobeTraced, drawn entirely by code. The longest straight line one can sail: 32,090 km from Pakistan to Kamchatka, without touching land. On a flat map it is a giant curve; on the globe it never bends. The last sentence runs into the first one, picture and sound as well: the film is a ring.

| Folder | What it does |
|---|---|
| `map/build_map.py` | The real Earth: heights and sea floor (NOAA ETOPO 2022), Terrain Tiles for the coasts near the camera, NASA Blue Marble. Lays the coasts out along the line and tests that it touches no land: 32,091 km, 0 of 28,860 points |
| `lens/` | The picture engine (C++20, Embree 4, Open Image Denoise), a path tracer |
| `lens/earth.h` | One world that can be flat, half rolled up, or a globe (`Roll`), air, relief |
| `lens/atlas.h` | The flat world with its waterfalls, the globe, the wake, the ruler, 620 other straight lines |
| `lens/ocean.h` | The storm between rock and ice, the silent sea, the giant wave, the view from below |
| `lens/coast.h` | Karachi, the hand, the channel between Africa and Madagascar |
| `lens/desk.h` | The telephone and the laptop; on their screens stands the film itself |
| `lens/shots.h` | Every camera, all light, the order of the scenes |
| `src/` | Titles, numbers, names and captions (Remotion) |
| `audio/` | The voice laid out phrase by phrase, music and sounds: one note, D, never leaves its place |

    bash scripts/assets.sh                 # the real Earth, about two minutes
    python3 audio/voice.py && python3 audio/soundtrack.py
    bash scripts/pictures.sh 1080          # or: .github/render.json, 20 computers
    bash scripts/finish.sh 1080

In 4K: the same with 2160. On twenty GitHub computers all 1,728 pictures took 71 minutes in 4K (100 pieces, `"words": false`) and 28 minutes in 1080p; then `scripts/lay.sh 2160 PIECES_DIR` lays the titles over them, and `scripts/deliver.sh` makes the master and a lighter copy.

Sources: R. Chabukswar, K. Mukherjee, "Longest Straight Line Paths on Water or Land on the Earth", arXiv:1804.07389 (5,038,848,000,000 points; about ten minutes on a laptop; "the authors do not recommend sailing or driving along the found paths"); Guinness World Records (32,090 km). First posted by Patrick Anderson on Reddit in December 2012. Voice: ElevenLabs "Magellan". Hand: MakeHuman (CC0). Fonts: Inter (OFL).
