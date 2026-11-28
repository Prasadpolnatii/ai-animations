# How Christianity Moved Across the Map

A 60-second vertical (1080×1920, 30 fps) Remotion Short, the second in the series after
[Every Christian Church in 2,000 Years](../every-christian-church/). A 3D satellite globe (NASA Blue Marble) flies through
21 moments from Jerusalem (AD 33) to today. Each country fills with its own flag as Christianity
arrives (and greys out where it later became Muslim-majority), route arcs trace how it travelled,
and a continents counter climbs to 6. An original synthesised score and sound effects follow the
story beat by beat. It ends on Christianity's
"centre of gravity" moving to Africa and 2.3 billion Christians today.

## Run

```bash
npm i
npm run dev                                   # Remotion Studio
npx remotion render ChristianityAcrossTheMap out/christianity-across-the-map.mp4
```

## Edit

| What | Where |
| --- | --- |
| Story beats: year, card text, camera, countries lit or dimmed, arcs, labelled places | `src/data.ts` → `BEATS` |
| Pacing, camera easing, fill colours | `src/timeline.ts` |
| Satellite globe (WebGL shader: projection, LOD, colour grade) | `src/components/SatelliteGlobe.tsx` |
| Flags, borders, routes, labels on top (d3-geo orthographic, Natural Earth 1:50m) | `src/components/Globe.tsx` |
| Satellite textures (NASA Blue Marble NG) | `scripts/build-textures.py` → `public/textures/` |
| Header, fact cards, Africa counter | `src/components/Hud.tsx` |
| Intro / outro copy | `src/scenes/Intro.tsx`, `src/scenes/Outro.tsx` |
| Flag per country (Natural Earth name → flag-icons code) | `src/flagCodes.json`, SVGs in `public/flags/` |
| Where sound effects play, and their volumes | `src/components/Soundtrack.tsx` |
| The score and sound effects themselves | `audio/compose.py` → `public/audio/` |

## Audio

Everything you hear is original and synthesised by `audio/compose.py`, with no samples or stock
music, so there are no licensing questions. The score follows the story:
- a drone and choir intro;
- Hijaz-mode plucks and frame drum for the Holy Land and Rome;
- choir, strings and taiko for medieval Europe, with a darker swell at the Arab conquests;
- brass and driving drums as it goes global;
- a D-major lift with a West African 12/8 bell and djembe groove for Africa;
- a full choral resolution in the outro.

Sound effects:
- **Camera flights:** a quiet whoosh, in four variants with different sweep, length and pan, so
  consecutive flights never sound the same.
- **Turning points:** a soft chime and a sub-boom, only at AD 33, 380, 637, 1492 and 1900, and on
  the 2.3 billion finale. Mark a beat `accent: true` in `src/data.ts` to give it this treatment.
- **Outro:** a riser into it.

The final mix measures −15.4 LUFS with a −1.2 dBFS true peak.

To regenerate after changing the timing in `src/timeline.ts`, update `TIMING` at the top of
`compose.py` to match, then:

```bash
python3 -m venv .venv && .venv/bin/pip install numpy scipy
.venv/bin/python audio/compose.py
```

## Map imagery

The globe uses NASA's Blue Marble Next Generation (July 2004, topography + bathymetry), which is
public domain and safe for monetised video. A global 8192×4096 texture is used for wide shots,
and a full-resolution crop (about 500 m per pixel) of Europe, the Mediterranean and the Middle East
for close-ups. The shader darkens and slightly desaturates it so flags and routes stand out.
Flags sit on top at 84% opacity, so coastlines and terrain show through.

EOX's Sentinel-2 cloudless mosaics from 2018 onward (including 2025) are licensed CC BY-NC-SA
(non-commercial), so they aren't used here.

Labels sit on navy pills. A layout pass keeps each one inside the frame and clear of the others,
and logs `LABEL_OVERLAP` / `LABEL_CLIP` to the browser console if it ever can't. To check a
render, run it with `--log=verbose` and grep for `LABEL_`.

Rendering needs WebGL2. In a headless container Chrome falls back to software (SwiftShader).
That works, but it is slower (about 9 minutes for the full video on 4 CPUs).

Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT, licence in `public/flags/LICENSE`).

Country names must match world-atlas's `properties.name` (e.g. `"Dem. Rep. Congo"`,
`"Bosnia and Herz."`). The map is drawn locally with no tile server or API key, so renders
are deterministic and work offline.

## Sources and simplifications

- Centre of gravity near Madrid (1910) and south of Timbuktu (2010): Atlas of Global Christianity
  (Johnson & Ross), reported by [PC(USA) News](https://new14.pcusa.org/news/2011/10/17/world-christianity-has-new-address-new-look-and-ma/)
  and [Pew Research Center, 2011](https://www.pewresearch.org/religion/2011/12/19/world-distribution-of-christian-population-in-1910-and-2010/markdown).
- 2.3 billion Christians, 697 million (31%) in sub-Saharan Africa vs Europe's 22% (2020):
  [Pew Research Center, 2025](https://www.pewresearch.org/religion/2025/06/09/christian-population-change/).
- Under 10 million Christians in Africa in 1900: Gordon-Conwell's Center for the Study of Global
  Christianity, via [Lifeway Research](https://research.lifeway.com/2023/09/19/7-encouraging-trends-in-global-christianity-for-2023/).
- A whole modern country lights up when Christianity became established there (often through a
  ruler's conversion or colonisation), not when every inhabitant converted. Large countries such as
  Algeria and Russia therefore look more uniformly Christian than they were at the time.
- At AD 635 China and India light up with the Church of the East's arrival, and South Korea at
  1784. Christians were, and in China and India still are, a minority there; the flags mark arrival.
- The "Arab conquests" beat dims the Middle East and North Africa (including Turkey, which became
  Muslim-majority later, under the Turks). Ethiopia, Armenia and Georgia stay Christian.
- The final countries lit are today's Christian-majority countries in sub-Saharan Africa. Nigeria is
  roughly half Christian and is left unlit.
- The centre-of-gravity trail joins the three published points directly; it isn't the computed
  year-by-year path.
