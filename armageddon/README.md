# Armageddon Is a Real Place

A 9:16 Short (30 fps, 58.8 s) for @CalledtoServe about **Megiddo**, the hill behind the word "Armageddon". It falls from
space onto the real hill, cuts it open, shows on the map why every army came this way, then looks up at the ridge above it:
Nazareth. It ends on a floor a prisoner's shovel hit in 2005, and on the three words written there.

Everything on screen is made by code. The pictures come from our own ray-tracing engine in C++ (`lens/`, grown out of the
one in `../petra`); the titles and captions are React + Remotion (`src/`); the score is played by our own scripts
(`audio/`). No video clips, no AI pictures.

**Status:** the 1080×1920 preview is approved, and the 4K version (2160×3840) is made from the same code.

## Storyboard: a hook at least every five seconds

| Time | Camera | Hook on screen |
| --- | --- | --- |
| 0–3.1 s | From space, straight down onto one hill | **Armageddon is a real place** |
| 3.1–7.6 s | The front of the hill drops away; twenty towns light up, one above another | **This isn't a hill**, the count to **20 cities** |
| 7.6–9.6 s | Straight up again until three continents are in the picture | **Why here?** |
| 9.6–14.6 s | The sea glows, the desert glows, one road runs between them | SEA, DESERT, **One road for every army** |
| 14.6–18.9 s | Night: rivers of torches climb into one valley | **Pharaoh**, **Crusaders**, **Napoleon** |
| 18.9–21.7 s | Over the heads of one army, straight into the other | **30+ battles** |
| 21.7–26.4 s | Lines of light from every edge of the world meet in one place | **The last battle?**, "Revelation 16:16" |
| 26.4–30.0 s | Up out of the valley, fourteen kilometres to the ridge | **Look up**, **Jesus' hometown** |
| 30.0–34.0 s | Behind a boy who is looking at Megiddo | "The real view, from the ridge above Nazareth" |
| 34.0–38.0 s | The armies' torches go out one by one | **The Prince of Peace** |
| 38.0–42.0 s | A spade goes in, and the earth runs off a floor | **2005** |
| 42.0–46.0 s | Low over the stones, two fish | **1,800 years old** |
| 46.0–51.0 s | Along the inscription until three words turn to gold | **What does it say?**, **God, Jesus, Christ** |
| 51.0–58.8 s | Up out of the floor, back to space with one light still burning; the last picture is the first one | **So who wins Armageddon?**, **Say His name** |

## Facts and sources

- **The name.** "Armageddon" stands once in the Bible, in Revelation 16:16. It is usually read as *Har Megiddo*, the hill of
  Megiddo; scholars still discuss it. The verse gathers "the kings of the whole world" there.
- **Twenty cities.** Excavations have found about 20 layers of settlement at Tel Megiddo
  ([Wikipedia](https://en.wikipedia.org/wiki/Tel_Megiddo), [Jewish Virtual Library](https://www.jewishvirtuallibrary.org/megiddo-the-solomonic-chariot-city));
  other counts run a little higher. The site is a [UNESCO World Heritage Site](https://whc.unesco.org/en/list/1108).
- **30+ battles.** Eric H. Cline, *The Battles of Armageddon*
  ([University of Michigan Press](https://press.umich.edu/Books/T/The-Battles-of-Armageddon)): "thirty battles over four thousand
  years" for Megiddo and the Jezreel Valley; reviews of the book count 34.
- **The three armies.** Thutmose III took Megiddo in the 15th century BC, usually given as 1457 BC, though other chronologies
  say 1469, 1479 or 1481 ([World History Encyclopedia](https://www.worldhistory.org/article/1101/thutmose-iii-at-the-battle-of-megiddo/)).
  Crusaders and Saladin's army skirmished for more than a week at al-Fule, in the middle of the valley, in 1183
  ([Battle of al-Fule](https://en.wikipedia.org/wiki/Battle_of_al-Fule)). Napoleon and Kléber fought
  there on 16 April 1799 ([Battle of Mount Tabor](https://en.wikipedia.org/wiki/Battle_of_Mount_Tabor_(1799))).
- **The road.** The coastal highway from Egypt crossed the Carmel ridge by the pass that comes out at Megiddo, then went on to
  Damascus and Mesopotamia. There was a second highway east of the Jordan; the film speaks of the one that passes this hill.
- **The view.** Megiddo really can be seen from the ridge above Nazareth. We checked it with measured heights and the curve
  of the Earth: 15.2 km, bearing 225°, with 18 m to spare over the land between. The ridge is the traditional "brow of the
  hill" of Luke 4:29. Nazareth itself lies in the hollow behind it, a short walk away; that Jesus sat there as a boy is
  our picture, not a record.
- **The floor.** Found in 2005 in the yard of the prison near Megiddo, when an inmate clearing rubble uncovered its edge
  ([Science News](https://www.sciencenews.org/article/prison-yard-holy-ground),
  [Israel Ministry of Foreign Affairs](https://embassies.gov.il/MFA/IsraelExperience/religion/Pages/Megiddo%20Prison%20dig%20yields%20rare%203rd-4th%20century%20Christian%20structure%209-Nov-2005.aspx)).
  It is usually dated to about AD 230; some scholars argue for a later date in the 3rd or 4th century.
- **What it says.** "The God-loving Akeptous has offered the table to God Jesus Christ as a memorial"
  ([Biblical Archaeology Society](https://www.biblicalarchaeology.org/exhibits-events/the-megiddo-mosaic/)). We use the real wording in the
  real six lines (edition: L. Di Segni), with the bars over the shortened sacred names ΘΩ ΙΥ ΧΩ.
- **Simplified pictures.** The slice through the hill shows the idea of twenty towns, not a surveyed section. The mosaic is drawn
  after the real one: the inscription and the two fish are there, the borders and colours are ours. The routes are bent
  between known towns. The two armies in the charge stand for all of them. Hills are up to twice their height on the
  wide maps, and at their true height in the view from Nazareth. The satellite picture shows today's fields.

## How the pictures are made

`lens/` is C++20 on top of [Embree](https://www.embree.org/): it lays satellite pictures over measured heights, sculpts the sets
from formulas, and traces each frame with real shadows, haze, focus and motion blur.

| File | What is in it |
| --- | --- |
| `shots.h` | every shot: camera, light, dust, torches. **Start here to change the film** |
| `earth.h` | the real planet from orbit to a field, centred on any place, and the routes that light the ground |
| `hill.h` | Tel Megiddo, its ruins and palms, and the slice with twenty towns |
| `people.h` | the running soldiers, and the boy with his hair strand by strand |
| `floor.h` | the mosaic (each of its 95,000 stones is a piece of its own), the earth on top, the spade, the ridge above Nazareth |
| `fx.h` | glowing routes |
| `stage.h` | sets, light, and what every surface looks like |
| `core.h`, `sculpt.h`, `lens.h`, `film.h`, `light.h`, `paint.h`, `img.h` | the engine |

`src/score.json` holds every cut and every spoken line. The camera, the titles and the soundtrack all read it.

## Build

```bash
apt-get install g++ libembree-dev libstb-dev libjpeg-dev ffmpeg fluidsynth fluid-soundfont-gm
npm i
python3 -m venv .venv && .venv/bin/pip install numpy scipy soundfile pillow opencv-python-headless fonttools brotli
source .venv/bin/activate

bash scripts/assets.sh                                         # textures, lettering, mosaic, map
python audio/voice.py && python audio/soundtrack.py            # -> public/audio/mix.wav
bash scripts/pictures.sh 1080                                  # -> out/1080/pictures; stop and restart any time
bash scripts/finish.sh 1080                                    # words + sound -> out/armageddon-1080x1920.mp4
```

For 4K use `2160` in the last two lines. One moment on its own: `build/lens still look.jpg 540 960 6.9,36`
(`LENS_DETAIL=0.5 LENS_CACHE=cache-quick` is much faster while trying things out).

**The voice** is the channel's own Chatterbox narrator: built-in voice, exaggeration 0.55, cfg 0.35, "voice B" tone.
`audio/narrate.py` holds every line with its seed; the chosen takes are in `audio/takes`. `audio/hear.py` finds the word times
and moves every word edge onto the real silences, so that no cut can split a word.

## Credits for the video description

Satellite pictures: Sentinel-2 cloudless 2016 (s2maps.eu) by EOX IT Services GmbH, CC BY 4.0, colours adapted (contains
modified Copernicus Sentinel data 2016). Heights: Terrain Tiles (SRTM and others). Globe: NASA Blue Marble. Stone textures: Poly Haven (CC0).
Orchestra samples: FluidR3 (MIT). Voice: Chatterbox. Music and sound: made for this channel.
