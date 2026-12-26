# What the Moon Saw

A 61-second vertical film for YouTube Shorts and Instagram Reels (1080x1920 and 2160x3840, 30 fps), told by the Moon itself:
"the faithful witness in the sky" (Psalm 89:37).

Everything in it is drawn by our own program: no stock footage, no AI pictures. Every scene opens inside the last one: in the Earth, in the
Moon, in a hailstone, in a gate of light, in the ring around a stone. The last picture is the first one, so the film runs in a circle.

| Part | What it does |
| --- | --- |
| `src/score.json` | the one clock: every moment of the film (`marks`) and every spoken phrase (`voice`) |
| `map/build_map.py` | the real Moon (LRO colours and heights), the lamps of the Earth at night, Egypt to Canaan with rivers and heights |
| `lens/` | the picture engine: a C++20 path tracer on Embree 4 with sun, moon and lamp light, water, ice, haze, real focus and motion |
| `lens/shots.h` | the director: every camera, and which scene opens inside which (`plan`) |
| `lens/{dust,space,lake,exodus,hail,fields,garden,hill,tomb,roof}.h` | the ten sets |
| `lens/{folk,poses,flora,matter,kit}.h` | people, animals, trees, what things are made of |
| `src/Words.tsx` | titles (every O is the Moon in the shape it has in that scene), names on the map, captions |
| `audio/` | the narrator's takes, our own score for orchestra, all effects, the mix |
| `checks/` | hooks every five seconds, captions in time with the voice, no doubled or missing pictures, loudness |

## Make it

```bash
bash scripts/assets.sh                         # the maps (once)
export OIDN=$(bash scripts/tools.sh)           # the denoiser (once)
bash lens/build.sh                             # the engine: needs g++, libembree-dev, libstb-dev, libjpeg-dev
npm ci
python audio/voice.py && python audio/soundtrack.py
bash scripts/pictures.sh 1080 && bash scripts/finish.sh 1080      # or 2160
```

On GitHub: `.github/render.json` names the film, the width and the number of pieces; a push starts up to 20 computers.

## What is true, and what is our picture

- Twelve people have walked on the Moon (1969 to 1972); their prints are still there. Light needs 1.3 seconds from the Moon to the Earth.
- Passover is kept in the night of the full Moon (14/15 Nisan). Israel left Egypt at night (Exodus 12:42, Deuteronomy 16:1). The sea opened a few nights later (Exodus 14:21), so the Moon is a half Moon there.
- Joshua spoke to the Sun over Gibeon and to the Moon over the valley of Aijalon (Joshua 10:12): morning, with a waning Moon in the west. That is how it stands in the film.
- The Bible gives no date for the birth in Bethlehem; the Moon of that night is our choice.
- Jesus was crucified at Passover, at full Moon. An eclipse of the Sun is only possible at new Moon, and it is total for seven and a half minutes at most; the Gospels speak of three hours. The argument is old: Julius Africanus already used it around AD 220.
- John says it was still dark when the stone was found moved (John 20:1). Nobody describes the moment itself. That the Moon saw it is our picture; Psalm 89:37 calls it a faithful witness.

## Sources

Moon: NASA's Scientific Visualization Studio, CGI Moon Kit (LRO). Earth: NASA Blue Marble and Black Marble. Egypt to Canaan: Sentinel-2 cloudless 2016
by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016), CC BY 4.0; heights: Terrain Tiles (AWS Open Data). Rivers: Natural Earth.
Orchestra sounds: FluidR3 GM (MIT). Voice: Chatterbox (MIT). Denoiser: Intel Open Image Denoise (Apache 2.0). Fonts: Montserrat, Inter, Oswald (OFL).
