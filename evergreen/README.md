# EVERGREEN

A cinematic Christmas short, 2 minutes 58 seconds, rendered entirely from code: no game engine, no stock footage, no AI video. Every house, bulb, villager, carriage and cloud is generated in about 1,350 lines of C++20 and path traced on the CPU.

- [`docs/TREATMENT.md`](docs/TREATMENT.md): concept, storyboard and sound notes for the film
- [`docs/MUSIC_PROMPT.md`](docs/MUSIC_PROMPT.md): prompts for the score

## Build

Needs Linux x86-64, g++ 12+, Embree 4 (`libembree-dev`), ffmpeg, Python 3 with numpy and Pillow, and the [Open Image Denoise 2.3](https://github.com/RenderKit/oidn/releases) binary release.

```bash
OIDN=/path/to/oidn-2.3.3.x86_64.linux ./build.sh
```

## Render

```bash
# the film: 1080p, picture and sound (about 9 hours on 4 cores)
./render_film.sh out/ audio/music/winter_journey.flac
# the same in sittings: stops cleanly between chunks, run it again to continue
MINUTES=110 ./render_film.sh out/ audio/music/winter_journey.flac
# only some shots
SHOTS="17 18" ./render_film.sh out/
# stills, one scene load
./build/evergreen --stills "17:6.8:star,21:11:title" --size 1920 1080 --title assets/title.gray
# the thumbnail: key art (a shot that is not in the film), then the lettering in Cinzel 800 and 900
./build/evergreen --stills "key:2:key" --size 1920 1080 --spp 64
python3 make_thumbnail.py key.ppm cinzel-800.woff cinzel-900.woff thumbnail.jpg "THIS IS" "CODE"
# quick motion draft; each line of jobs.txt is "SHOT FROM TO FILE.mp4"
./build/evergreen --jobs jobs.txt --size 384 216 --spp 2 --step 2
# sound only
python3 audio/mix_film.py mix.wav audio/music/winter_journey.flac
# the first one-minute sample (shots A to F)
./render_sample.sh out/ audio/music/winter_crossing.flac
```

### 4K, on GitHub's computers

`.github/workflows/evergreen-4k.yml` draws the film at 3840x2160 with up to 20 computers at once (about 100 minutes when it has all 20). Set `"pieces": 100` in `.github/evergreen-4k.json` and push; the joined film is under "Artifacts" on the run's page for two days. `"pieces": "test"` tries the machinery with 18 pictures, and `"only": "007 012"` draws single pieces again.

Above 1080 lines the engine builds people, train, lamps and sets with more sides, and rounds the snow on the branches. It needs about 11 GB of memory.

## Code map

| File | What it does |
|---|---|
| `src/core.h` | vectors, transforms, noise, thread helper |
| `src/mesh.h` | small mesh builder and the material list |
| `src/models.h` | every prop: houses, train, viaduct, market, sleigh, villagers |
| `src/world.h` | the helical tree, placement of everything, the railway path |
| `src/tracer.h` | Embree path tracer: many-light sampling, one-bounce GI, sky, aurora |
| `src/post.h` | volumetric clouds, snow, smoke, bulbs, depth of field, bloom, film grade |
| `src/film.h` | direction: cameras, light choreography, and the sample's shots A to F |
| `src/feature.h` | the film's 22 shots: cut list, cameras, performances |
| `src/sets.h` | close-up sets and people: attic, bauble home, pond, stationmaster, lanterns, star |
| `audio/mix_film.py` | the film's sound mix, cue by cue, on top of the small mixing kit in `audio/kit.py` |
| `audio/sfx/` | ElevenLabs sound effects |
