# EVERGREEN

A cinematic Christmas short rendered entirely from code: no game engine, no stock footage, no AI video. Every house, bulb, carriage and cloud is generated in about 900 lines of C++20 and path traced on the CPU.

- [`docs/TREATMENT.md`](docs/TREATMENT.md): concept and storyboard for the full film
- [`docs/MUSIC_PROMPT.md`](docs/MUSIC_PROMPT.md): prompts for the score

## Build

Needs Linux x86-64, g++ 12+, Embree 4 (`libembree-dev`), ffmpeg, Python 3 with numpy and Pillow, and the [Open Image Denoise 2.3](https://github.com/RenderKit/oidn/releases) binary release.

```bash
OIDN=/path/to/oidn-2.3.3.x86_64.linux ./build.sh
```

## Render

```bash
./build/evergreen --shot E --t 2.7 --size 1920 1080 --out star.ppm   # one still
./render_shot.sh B b.mp4 640 360 2 2                                 # fast preview: size, samples, frame step
./render_sample.sh out/ audio/music/winter_crossing.flac             # full 1080p sample, all six shots, sound and score
python3 audio/mix_sample.py mix.wav audio/music/winter_crossing.flac # sound mix only
```

## Code map

| File | What it does |
|---|---|
| `src/core.h` | vectors, transforms, noise, thread helper |
| `src/mesh.h` | small mesh builder and the material list |
| `src/models.h` | every prop: houses, train, viaduct, market, sleigh, villagers |
| `src/world.h` | the helical tree, placement of everything, the railway path |
| `src/tracer.h` | Embree path tracer: many-light sampling, one-bounce GI, sky, aurora |
| `src/post.h` | volumetric clouds, snow, smoke, bulbs, depth of field, bloom, film grade |
| `src/film.h` | direction: cameras, light choreography, shot list |
| `audio/` | ElevenLabs sound effects, the score, and the mix that ties both to picture |
