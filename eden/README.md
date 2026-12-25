# Directions to Eden

A vertical film of 68.6 seconds (YouTube Shorts, Instagram Reels). The Bible gives directions to the Garden of Eden: four rivers.
Two are on every map. One may be in Iran. One is gone, until somebody looks at Arabia from space. Put all four on one map, and they
meet under the sea.

Genesis 3:24 sets a flaming sword "to guard **the way** to the tree of life". In John 14:6 Jesus says "I am **the way**". The film is
built on those two words.

**Status:** the 1080×1920 preview is approved, and the 4K film (2160×3840) is made from the same code.

## The film

| Seconds | Scene | On the picture |
|---|---|---|
| 0–3.3 | A phone in the desert sand. Somebody types "Garden of Eden"; a golden pin drops; we dive through the glass | THE BIBLE GIVES DIRECTIONS |
| 3.3–9.1 | The real planet. Four rivers light up; the Tigris and the Euphrates run to the Gulf | 4 RIVERS · 2 STILL ON EVERY MAP |
| 9.1–11.7 | Low through the Zagros mountains, along the real Karun | RIVER 3? · KARUN |
| 11.7–14.5 | Arabia. The fourth line breaks up, and sand blows over it | RIVER 4: NOT FOUND |
| 14.5–19.5 | A radar satellite; under the sand a whole river system shines | SEEN FROM SPACE |
| 19.5–23 | The dunes fall away, the river's bed lies open, and the river runs through it again | 5 KM WIDE |
| 23–26.3 | The mountains where it began turn to gold | A LAND OF GOLD |
| 26.3–31.4 | Into the mine, through quartz and gold | THE CRADLE OF GOLD |
| 31.4–35.1 | All four race across one map; the pin lands | ALL 4 ON ONE MAP · THEY MEET HERE |
| 35.1–41.9 | The sea drains away. The floor turns green | UNDER THE SEA · THIS SEA WAS LAND · A GREEN VALLEY |
| 41.9–46 | Down into the garden: one river that parts into four, round a great tree | WAS IT EDEN? |
| 46–51.6 | The gate at night, wings of light, a sword of fire; time slows as it goes by | THE WAY WAS SHUT · A SWORD OF FIRE |
| 51.6–56.9 | The pages of a Bible fly to the last one. "The tree of life" shines, and grows out of the page | THE LAST PAGE · IT IS BACK |
| 56.9–60 | Sunrise. The same gate opens | THE GATES NEVER CLOSE |
| 60–65.9 | Through it, down the way, to the tree | WHO KNOWS THE WAY? · I AM THE WAY |
| 65.9–68.6 | The pin lands at the end of the way: you have arrived | COMMENT: THE WAY |

28 hooks, never more than 4.8 seconds apart (`node checks/hooks.mjs`).

## Facts and sources

- **The text.** Genesis 2:8–14 (four rivers: Pishon, Gihon, Hiddekel, which is the Tigris, and the Euphrates; Havilah, "where there is gold"),
  Genesis 3:24, Revelation 21:25 and 22:1–2, John 14:6. The Bible pages in the film are set from the World English Bible, word for word.
- **The Karun as the Gihon** is a proposal by the archaeologist Juris Zarins, who also placed Eden at the head of the Persian Gulf
  ([Juris Zarins](https://en.wikipedia.org/wiki/Juris_Zarins), [Karun](https://en.wikipedia.org/wiki/Karun)). Genesis puts the Gihon in "Cush". The film says "may be".
- **The dead river.** Farouk El-Baz, a geologist at Boston University, followed a dry river bed on satellite pictures from the mountains of western Arabia to
  Kuwait: today's Wadi al-Rummah and Wadi al-Batin, partly buried under dunes, in places about 5 km (3 miles) wide
  ([Biblical Archaeology Society](https://library.biblicalarchaeology.org/sidebar/how-to-find-a-river-no-divining-rod-needed/),
  [Christianity Today, 1996](https://www.christianitytoday.com/1996/10/do-photos-evidence-lost-edenic-river/)). The archaeologist James Sauer suggested it may be the
  Pishon. That is debated, and the Pishon "has never been clearly located" ([Pishon](https://en.wikipedia.org/wiki/Pishon)). The film does not say it is proven.
- **The gold mine.** Mahd adh-Dhahab, "Cradle of Gold", in western Saudi Arabia, was already worked in ancient times
  ([Mahd adh-Dhahab](https://en.wikipedia.org/wiki/Mahd_Al-Dhahab)).
- **The dry Gulf.** The Persian Gulf is on average only about 50 m deep. In the ice age its floor was land. The archaeologist Jeffrey Rose (Current Anthropology, 2010) calls it
  the Gulf Oasis: watered by the Tigris, the Euphrates, the Karun and the Wadi Batin, and flooded by about 8,000 years ago
  ([University of Birmingham](https://www.eurekalert.org/news-releases/466329)). That people lived there is his hypothesis.
- **"Was it Eden? No one can prove it."** Nobody knows where Eden was. This is one of several proposals.

What is ours: the gate, the wings, the garden, the mine's passage and the look of the old river are pictures, not finds. The rivers on the map are real courses
(Natural Earth; the Karun and the dry river led along the real valley floors). The river systems under the sand and on the floor of the Gulf
are worked out from today's measured heights and depths: they show where water would run, not where it has been proven to run. The Gulf's depth is shown 62 times
steeper than it is.

## How it is made

- `lens/`: our own picture engine in C++20 on Embree 4. Light is traced ray by ray; fire is a burning volume; trees are grown branch by branch
  with separate leaves, and can be drawn at any age (`flora.h`), which is how one grows out of a page.
- `map/build_map.py`: satellite colour, heights and sea floor for six areas, the four rivers, and the two river systems.
- `assets/relics.py`: the carved doors and the Bible pages. `assets/lettering.py`: the names on the map.
- `audio/`: the narrator's takes, our own score and effects (`soundtrack.py`). Four rivers, four tunes; they meet on one note when the pin lands.
- `src/`: the words, in React and Remotion. `src/score.json` is the one clock for picture, words and sound.

```bash
npm install
bash scripts/assets.sh            # fetch and build what the engine reads
bash lens/build.sh                # compile the engine
python audio/narrate.py && python audio/hear.py && python audio/voice.py && python audio/soundtrack.py
bash scripts/pictures.sh 1080 && bash scripts/finish.sh 1080      # -> out/eden-1080x1920.mp4
```

Or let GitHub's computers draw it: set `"film": "eden"` in `.github/render.json` and push (`.github/workflows/render.yml`).

All films in this repository share GitHub's 20 computers and its storage. Before starting, look whether another film is being drawn. Afterwards, clear only your own
run with `bash scripts/clean_github.sh RUN_ID`, never all stored files.

## Credits for the video description

Satellite pictures: Sentinel-2 cloudless 2016 (s2maps.eu) by EOX IT Services GmbH, CC BY 4.0, colours adapted (contains
modified Copernicus Sentinel data 2016). Heights and depths: Terrain Tiles (SRTM, ETOPO1 and others). Globe: NASA Blue Marble. Rivers: Natural Earth.
Bible text: World English Bible. Stone textures: Poly Haven (CC0). Voice: Chatterbox. Music and sound effects: made for this channel.
