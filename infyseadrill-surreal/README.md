# InfySeadrill, surreal cut

18 s, 1920x1080, 30 fps. Every frame is ray traced by the C++20 program in `src/`: no engine, no graphics library.

```sh
./render.sh            # build + render out/video.mp4 (resumable; ./render.sh 960 540 2 for a quick draft)
./mix.sh               # add sound -> infyseadrill-surreal.mp4
```

Needs g++ and ffmpeg. Edit points are in `src/core.hpp` (`cue`); `src/sound.cpp` and `mix.sh` repeat them.

`mix.sh` uses ElevenLabs audio when `audio/` holds `music data whoosh drill splash vortex riser explosion chime` (`.mp3`).
Without them it uses a stand-in score synthesised by `src/sound.cpp`.
