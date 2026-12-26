# The Golden Thread

A 59-second vertical film for YouTube Shorts and Instagram Reels (1080x1920 and 2160x3840, 30 fps): a flower that grows beside Mount
Everest is in the Bible. A golden needle sews its way across a map of silk, from the Himalaya to a small house near Jerusalem.

Everything in it is drawn by our own program: no stock footage, no AI pictures. The map is a real embroidery: some hundred thousand
stitches, each one a curve that light falls on, laid along real mountains, rivers and coasts. Pictures on the cloth are alive: their
threads take their colours, thirty times a second, from the scene that is being filmed behind them.

| Part | What it does |
| --- | --- |
| `src/score.json` | the one clock: every moment of the film (`marks`) and every spoken phrase (`voice`) |
| `map/build_map.py` | heights, coasts, rivers and colours from the Himalaya to Jerusalem; Everest, 30 m a point; the whole Earth |
| `assets/` | the letters as satin stitches, the Bible page, the papyrus, the places of the coins, real arms and heads (`assets/hands`) |
| `lens/` | the picture engine: a C++20 path tracer on Embree 4 with sun, lamps, thread, stone, oil, water, real focus and motion |
| `lens/shots.h` | the director: every camera, and which scene is sewn into which (`plan`) |
| `lens/{peak,page,cloth,ship,sands,house,count,globe}.h` | the eight sets |
| `lens/hand.h` | hands with real bones: they close by touch, their skin folds, their tendons rise |
| `src/Words.tsx` | titles in silk, sewn by a small needle; names on the map; captions |
| `audio/` | the narrator's takes, our own score (every stitch of the needle is a note), all effects, the mix |
| `checks/` | hooks every five seconds, captions in time with the voice, joints that move like joints, no doubled pictures, loudness |

## Make it

```bash
bash scripts/assets.sh                         # the maps (once)
export OIDN=$(bash scripts/tools.sh)           # the denoiser (once)
bash lens/build.sh                             # the engine: needs g++, libembree-dev, libstb-dev, libjpeg-dev
npm ci
build/lens sound src/labels.json 0 0 0         # where the names stand and when the needle goes through the silk
python audio/voice.py && python audio/soundtrack.py
bash scripts/pictures.sh 1080 && bash scripts/finish.sh 1080      # or 2160
```

On GitHub: `.github/render.json` names the film, the width and the pieces; a push starts up to 20 computers.

## What is true, and what is our picture

- Nard (*Nardostachys jatamansi*) grows in the Himalaya at 3,200 to 5,000 metres, also inside Sagarmatha National Park, the park of Mount Everest. The scent is in the root; the flower is only its face.
- The word travelled with the oil: Sanskrit *nalada*, Hebrew *nerd*, Greek *nardos*. It is in John 12:3, Mark 14:3 and the Song of Songs.
- "Three hundred denarii" (John 12:5, Mark 14:5): one denarius was a day's pay (Matthew 20:2), so about a year of work.
- Nobody knows which road this very jar took. The film shows the great trade route of that century: the *Periplus* (§ 56) says that nard from the Ganges was sold in the harbours of Kerala.
- Pliny (*Natural History* 6.104) gives forty days for the crossing between the Red Sea and Muziris; he describes it in the other direction.
- The cargo list is real: the Muziris papyrus in Vienna, about AD 150, roughly 120 years after that evening. The ship was called *Hermapollon*. Sixty boxes are what was left when the customs had taken a quarter.
- Mark says she broke the jar and poured it on his head; John says she anointed his feet, and names her: Mary of Bethany.
- The thirty silver coins (Matthew 26:15) were probably larger ones than the three hundred.
- The house, the jar, the hands and the faces are our picture. No face is ever sharp.

## Sources

Heights: Terrain Tiles (AWS Open Data). Coasts and rivers: Natural Earth. Colours: NASA Blue Marble. Bible text on the page: World English
Bible (public domain). Arms, heads and skin: MakeHuman (CC0). Orchestra sounds: FluidR3 GM (MIT). Voice: Chatterbox (MIT). Denoiser: Intel
Open Image Denoise (Apache 2.0). Fonts: Montserrat, Inter, Oswald, EB Garamond (OFL).

Nard near Everest: [Scientific World](https://nepjol.info/index.php/SW/article/view/3833/3280), [Kew](https://powo.science.kew.org/taxon/859418-1). Papyrus: [Attalus](https://www.attalus.org/docs/select1/p187A.html),
[Google Arts & Culture](https://artsandculture.google.com/asset/muzuris-papyrus/pgEfEaSKzCNECw). Trade route: [Periplus](https://depts.washington.edu/silkroad/texts/periplus/periplus.html), [Pliny](https://sourcebooks.web.fordham.edu/ancient/pliny-india.asp).
