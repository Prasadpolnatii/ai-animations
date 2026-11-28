# How Christianity Moved Across the Map

A 60-second vertical (1080×1920, 30 fps) Remotion Short, the second in the series after
[Every Christian Church in 2,000 Years](../every-christian-church/). A 3D globe flies through
21 moments from Jerusalem (AD 33) to today. Countries turn gold as Christianity arrives, route
arcs trace how it travelled, and a continents counter climbs to 6. It ends on Christianity's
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
| Globe rendering (d3-geo orthographic, Natural Earth 1:50m via world-atlas) | `src/components/Globe.tsx` |
| Header, fact cards, Africa counter | `src/components/Hud.tsx` |
| Intro / outro copy | `src/scenes/Intro.tsx`, `src/scenes/Outro.tsx` |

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
- The "Arab conquests" beat dims the Middle East and North Africa (including Turkey, which became
  Muslim-majority later, under the Turks). Ethiopia, Armenia and Georgia stay Christian.
- The final countries lit are today's Christian-majority countries in sub-Saharan Africa. Nigeria is
  roughly half Christian and is left unlit.
- The centre-of-gravity trail joins the three published points directly; it isn't the computed
  year-by-year path.
