# One Day in Jerusalem (C++ path-traced film)
A six-minute 16:9 film of Jerusalem around AD 30. Everything is geometry built in code and traced on the CPU with Embree 4 (`apt install libembree-dev libtbb-dev`).
- `core.h` maths, noise, mesh builder. `dem.py` turns elevation tiles into `near.dem` / `far.dem`.
- `city.h` Temple Mount, walls, houses, land. `sets.h` lane, market, baths, courts, Siloam, Upper Room, garden, ruins, warning inscription. `people.h` sculpted figures (cached in `WORK/fig`).
- `tracer.h` light, materials, night, smoke. `shots.h` the 33 shots: camera, sun, people. `film.cpp` renderer.
- `timeline.py WORK 350` voice-led cut: `cut.txt`, `voice.wav`, `film.ass`, `timeline.json`. `cues.ts` sound cues.

Build: `g++ -Ofast -march=native -std=c++20 film.cpp -o WORK/film -lembree4 -pthread`
Stills: `cd WORK && ./film . still OUTDIR 960 540 8 07 .5` (shot prefix, position 0..1).
Render: `./film . render cut.txt chunks 1920 804 8` (48-frame pieces; run it again to resume). The picture is 2.39:1; `assemble.sh` adds the bars. Then `assemble.sh`, `walked/stems.py`, `tools/mix_stems.py`, `tools/audio_audit.py`, `tools/mux_final.py`.

## The cast (`cast/`)
- `body.py` anatomical bodies: MakeHuman / MPFB2 base mesh, shape targets, skeleton and weights (CC0; taken from the `anny` wheel on PyPI, set `MPFB` to its `data/mpfb2` folder). Poses, hand anatomy (palms, finger curl, thumb), walking from gait curves.
- `head.py`, `figure.py` skin colour, eyes, lashes, brows, hair and beard strands, sandals, file writer. `garments.py` + `drape.cpp` tunics, mantles, cloaks and veils simulated on the moving body (`g++ -Ofast -march=native -std=c++20 drape.cpp -o WORK/drape -lembree4 -pthread`).
- `cast.py WORK/cast [name ...]` builds 8 walkers (24 poses each) and 11 standing or kneeling people. Every face is invented. `look.sh` renders a close-up.
