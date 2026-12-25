# 185,000 vs One Prayer

A 9:16 Short (30 fps, 74.2 s) for @CalledtoServe about **Hezekiah and the night of 701 BC** (2 Kings 18–20). An empire marches
from Nineveh down the real map, forty-six towns fall, and one city is left. Its king cuts a tunnel to save the water, then
kneels with the enemy's letter in front of him. The film ends in that same water, seven hundred years later, and on one light
that is still burning.

Everything on screen is made by code. The pictures come from our own ray-tracing engine in C++ (`lens/`, grown out of the
one in `../armageddon`); the titles and captions are React + Remotion (`src/`). The music is *March of Kings*,
made in Flow Music for this film and cut to the picture on its own beats (`audio/cue.py`); the sound effects are made by our own
scripts (`audio/`). No video clips, no AI pictures.

**Status:** the 1080×1920 preview is approved, and the 4K version (2160×3840) is made from the same code.

## Storyboard: a hook at least every five seconds

| Time | Camera | Hook on screen |
| --- | --- | --- |
| 0–3.8 s | Low between the marching ranks, then up over the whole army until one lit city stands in the distance | **185,000 soldiers**, **vs one prayer** |
| 3.8–8.7 s | The real map: a line burns from Nineveh down the coast into Judah, and town after town lights up | NINEVEH, JUDAH, the count to **46 cities taken** |
| 8.7–11.5 s | Up the siege ramp beside the ram; the wall breaks over us | **Lachish** |
| 11.5–13.8 s | Low over the real hills, the line runs up to one last city | **Next: Jerusalem** |
| 13.8–17.3 s | From a seal the size of a fingertip out to the king on his wall, and what he is looking at | **King Hezekiah** |
| 17.3–20.0 s | Off the wall and down to the spring | **The water is outside** |
| 20.0–25.6 s | The hill turns to glass; two lights dig toward each other | **533 metres of rock**, **From both ends** |
| 25.6–29.4 s | Behind a man with a pick. He stops | **Listen**, **They heard a voice** |
| 29.4–34.1 s | The last wall breaks; we ride the water through the tunnel into the pool | **The water came in** |
| 34.1–39.0 s | Up from the pool until the city lies in a ring of enemy fires | **Surrounded**, **"Your God can't save you"** |
| 39.0–44.4 s | The king on the floor of the temple court, his crown beside him; then straight up into the night | **He prayed** |
| 44.4–50.4 s | One circle of light, and every fire goes out. Morning over an empty camp | **One night**, "2 Kings 19:35" |
| 50.4–53.4 s | The real map again, the other way round: the line lets go of Judah, runs back up the coast, and we fall onto Nineveh | **He went home**, NINEVEH |
| 53.4–60.3 s | Out of the map into the enemy's clay record; its words become a cage, and the bird leaves it | **The enemy's own record**, **Like a caged bird** |
| 60.3–63.1 s | Wading through the tunnel as it is today | **You can walk it today** |
| 63.1–69.6 s | A blind man bends over the same water; it goes dark; we open our eyes with him | **700 years later**, **He could see** |
| 69.6–74.2 s | Up from Jerusalem until the whole land is dark and one light still burns | **Surrounded tonight?**, **Comment: One night** |

## Facts and sources

- **The story.** 2 Kings 18–20, told again in Isaiah 36–39 and 2 Chronicles 32. On screen: the fortified towns fall (18:13), the
  message that no god has saved anyone from Assyria (18:33–35, 19:10–13; "Your God can't save you" is our short form of it), the
  letter laid out before God (19:14), the night (19:35), the king of Assyria back in Nineveh (19:36), the pool and the tunnel (20:20). He goes in sackcloth (19:1), so his
  crown is on the floor.
- **185,000** is the Bible's number, in 2 Kings 19:35 and Isaiah 37:36. No other ancient text gives one.
- **46 cities.** Sennacherib's own annals: 46 strong walled cities of Judah, and small towns without number
  ([Sennacherib's Annals](https://en.wikipedia.org/wiki/Sennacherib%27s_Annals)). They do not list them; our 46 lights stand on known
  towns of Judah of that time.
- **Lachish.** The Assyrian siege ramp is still there, the only one known from the ancient Near East
  ([Hebrew University](https://en.huji.ac.il/news/siege-ramps-and-breached-walls-ancient-warfare-and-assyrian-conquest-lachish)).
- **The seal.** A lump of clay, 9.7 by 8.6 mm, pressed with Hezekiah's own seal: "Belonging to Hezekiah, son of Ahaz, king of Judah",
  around a winged sun. Dug up in Jerusalem in 2009, read and announced in 2015
  ([Israel Ministry of Foreign Affairs](https://embassies.gov.il/MFA/IsraelExperience/history/Pages/Impression-of-King-Hezekiah-royal-seal-discovered-2-Dec-2015.aspx)).
- **The tunnel.** 533 metres from the Gihon spring to the Pool of Siloam, falling about 30 centimetres on the way
  ([Siloam tunnel](https://en.wikipedia.org/wiki/Siloam_tunnel)). Most scholars connect it with 2 Kings 20:20 and 2 Chronicles 32:30.
- **The voice.** The diggers left their own account in the rock, found in 1880 by a 16-year-old: while there was still rock between them,
  "the voice of a man calling to his fellow" was heard; then they broke through, pick against pick, and the water ran
  ([Siloam inscription](https://en.wikipedia.org/wiki/Siloam_inscription), now in Istanbul). The letters that shine on the wall in the film are
  those real words, in the real script.
- **The enemy's record.** Clay prisms in London, Chicago and Jerusalem. The Taylor Prism, in the British Museum, was found in the ruins of Nineveh in 1830. Sennacherib says he shut
  Hezekiah in Jerusalem "like a caged bird"; he never says he took the city
  ([Biblical Archaeology Society](https://library.biblicalarchaeology.org/sidebar/sennacherib-boasts-of-his-conquests-in-judah/)).
- **The pool.** Jesus sends the blind man to "wash in the Pool of Siloam" (John 9:7). The steps of the pool of his day were found in 2004;
  it was fed by the Gihon through this tunnel ([Pool of Siloam](https://en.wikipedia.org/wiki/Pool_of_Siloam)).

### Where historians disagree

- **Why the army left.** The Bible says the angel of the Lord struck the camp. The Assyrian record does not mention a disaster; it says
  Hezekiah paid a heavy tribute, which 2 Kings 18:14–16 also tells. Historians have proposed sickness, trouble elsewhere, or a
  settlement ([Assyrian siege of Jerusalem](https://en.wikipedia.org/wiki/Assyrian_siege_of_Jerusalem)). What both sides agree on is that
  Jerusalem was not taken. The film tells the Bible's account and shows the record next to it.
- **Who cut the tunnel.** A few archaeologists (Reich and Shukron) date it earlier than Hezekiah.
- **Where Hezekiah's own pool was.** The stepped pool found in 2004 belongs to the time of Jesus; the older one has not been found for certain.
- **The spring** lay below the city wall, but it was not simply open: older towers guarded it.

### Our own pictures

The plan of the city, its houses, the palace and the temple are simplified; so are the bends of the tunnel. The camps, the ring of fires
and the number of men in one picture are ours: the army on screen is about 22,800 figures, not 185,000. The angel is shown only as light and wind.
The pool looks the same in both centuries so that it is recognised. On the clay, the two shining groups of signs are the real words for
"like a caged bird" and "Jerusalem"; the signs around them only fill the page. The blind man is seen from behind; nobody knows his face.
Hills are up to twice their height on the wide maps, and the satellite picture shows today's fields.

## How the pictures are made

`lens/` is C++20 on top of [Embree](https://www.embree.org/): it lays satellite pictures over measured heights, sculpts the sets
from formulas, and traces each frame with real shadows, haze, focus and motion blur.

| File | What is in it |
| --- | --- |
| `shots.h` | every shot: camera, light, fire, water. **Start here to change the film** |
| `stage.h` | sets, light, and what every surface looks like |
| `earth.h` | the real planet from orbit to a field, and the routes that light the ground |
| `zion.h` | Jerusalem: the hills, walls, houses, temple court, spring, pool, the way of the tunnel, the camp around it |
| `army.h` | the marching soldiers, ram, siege towers, tents, the king standing and kneeling, his crown and lamp |
| `siege.h` | the ramp at Lachish and its wall, stone by stone |
| `tunnel.h` | the rock, the diggers, the water |
| `relics.h` | the seal, the clay prism, the cage and the bird |
| `people.h`, `shapes.h` | faces, folds of cloth, trees |
| `core.h`, `sculpt.h`, `lens.h`, `film.h`, `light.h`, `paint.h`, `img.h`, `fx.h` | the engine |

`src/score.json` holds every cut and every spoken line. The camera, the titles and the soundtrack all read it.

## Build

```bash
apt-get install g++ libembree-dev libstb-dev libjpeg-dev ffmpeg rubberband-cli fluidsynth fluid-soundfont-gm
npm i
python3 -m venv .venv && .venv/bin/pip install numpy scipy soundfile pillow opencv-python-headless fonttools brotli
source .venv/bin/activate

bash scripts/assets.sh                                         # textures, lettering, seal, inscriptions, map
python audio/cue.py && python audio/voice.py && python audio/soundtrack.py    # music cut to the film, voice, mix
bash scripts/pictures.sh 1080                                  # -> out/1080/pictures; stop and restart any time
bash scripts/finish.sh 1080                                    # words + sound -> out/one-prayer-1080x1920.mp4
```

For 4K use `2160` in the last two lines. One moment on its own: `build/lens still look.jpg 540 960 16.8,45.4`
(`LENS_DETAIL=0.5 LENS_CACHE=cache-quick` is much faster while trying things out).

**Without your own computer:** `.github/workflows/render.yml` draws the film on twenty GitHub computers at the same time (the 1080p film took
19 minutes instead of four hours). Change `width` or `run` in `.github/render.json` and push; the film is then under "Artifacts" on the run's
page for one day. The sets are built once and kept.

**Checks:** `node checks/hooks.mjs` (a new hook at least every five seconds, never two at once), `python checks/hear_mix.py public/audio/mix.wav`
(every spoken word understood through the music), `python checks/frames.py`, `python checks/sync.py` and `bash checks/film.sh` on the finished film.

**The music.** `audio/music/march-of-kings.flac` is the track as it was made; `audio/cue.py` says in plain words where it is cut and why.
From the king on his wall to the prayer it is untouched. `python audio/soundtrack.py --own-score` mixes the film with our own orchestra instead.

**The voice** is the channel's own Chatterbox narrator: built-in voice, exaggeration 0.55, cfg 0.35, "voice B" tone.
`audio/narrate.py` holds every line with its seed; the chosen takes are in `audio/takes`. `audio/hear.py` finds the word times
and moves every word edge onto the real silences, so that no cut can split a word.

## Credits for the video description

Satellite pictures: Sentinel-2 cloudless 2016 (s2maps.eu) by EOX IT Services GmbH, CC BY 4.0, colours adapted (contains
modified Copernicus Sentinel data 2016). Heights: Terrain Tiles (SRTM and others). Globe: NASA Blue Marble. Stone textures: Poly Haven (CC0).
Ancient letters: Noto Sans Phoenician and Noto Sans Cuneiform (OFL). Music: "March of Kings", made with Flow Music.
Voice: Chatterbox. Sound effects: made for this channel.
