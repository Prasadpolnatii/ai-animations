# Where the 12 Apostles Went

Part 2 of the series, after [How Christianity Moved Across the Map](../christianity-across-the-map/).
A 63-second vertical (1080×1920, 30 fps) Remotion Short, narrated.

From Jerusalem, twelve gold routes fan out across the NASA Blue Marble globe. The camera then
**rides each apostle's journey**. It glides to Jerusalem, then follows the head of the gold route as
it draws, across the sea or the desert, until it reaches the destination, and settles. Each
apostle gets a name card that says whether the claim is scripture or tradition, a
route, a labelled destination, and that country's flag lighting up. A header counts "N of 12
apostles" and the continents reached (3). The finale fans all twelve routes out at once, and the
outro returns to Part 1's payoff: 2.3 billion Christians today.

Same engine as Part 1: satellite globe, flag fitting, label layout with its collision check, the
synthesised score and the Earshot sound kit. See that project's README for how each part works.

## Run

```bash
npm i
npm run dev                                          # Remotion Studio
# preview (half resolution) and final, each mastered to -15 LUFS / -1.5 dBTP
npx remotion render TwelveApostles out/preview-raw.mp4 --scale=0.5 && bash scripts/master.sh out/preview-raw.mp4 out/twelve-apostles-PREVIEW.mp4
npx remotion render TwelveApostles out/raw.mp4 && bash scripts/master.sh out/raw.mp4 out/twelve-apostles.mp4
npx remotion still Thumbnail     out/thumbnail-4k-vertical.png --scale=2
npx remotion still ThumbnailWide out/thumbnail-4k-wide.png     --scale=2
```

## Edit

| What | Where |
| --- | --- |
| Beats: card text, camera, routes, places, flags, which beats are accents | `src/data.ts` |
| Pacing (108-frame beats, 120 for the commission, Thomas and the finale) | `src/timeline.ts` |
| Score sections (Holy Land → West → East → Africa → finale → outro) | `audio/compose.py` (mirrors the timing) |
| Sound-effect placement and levels | `src/components/Soundtrack.tsx` (kit: `public/audio/sfx/`, made by Part 1's `audio/make_sfx.sh`) |
| Thumbnail hook text | `src/Thumbnail.tsx` → `HOOK` |
| The riding camera (travel → journey → settle → hold), route-length zoom | `src/timeline.ts` (`viewAt`, `rideRadius`); per-beat length: `journey` in `src/data.ts` |
| Narration script and voice | `audio/make_vo.py` (Kokoro-82M via `hyperframes tts`, voice `am_michael`), then `audio/level_vo.py` |
| Narration placement, score ducking under the voice | `src/components/Soundtrack.tsx` |
| Mastering (limiter + EBU R128 loudness) | `scripts/master.sh` |

## Narration

Kokoro-82M (Apache-2.0, free for commercial use), voice `am_michael`, chosen by listening with
earshot: it ranked first for "calm, deep male documentary narrator" and read as natural speech.
`make_vo.py` fits every line to its beat's window, speeding up by at most 1.15× and otherwise
asking for a shorter line. `level_vo.py` compresses the voice gently (4:1) and levels every line
to the same loudness with a peak limiter. The score ducks 12 dB under the voice, so narration sits
about 9 dB over the music. Lines that state traditions say so aloud ("tradition says", "some say",
"a late tradition says").

## Sources

Only two of these are recorded in the New Testament. Everything else is church tradition, and the
cards say so. Some traditions are early and some are late and disputed.

| Apostle | On screen | Basis |
| --- | --- | --- |
| James, son of Zebedee | Martyred in Jerusalem, AD 44 | **Acts 12:2** |
| Peter | Antioch → Rome, crucified upside down | Origen, preserved in Eusebius; *Acts of Peter* ([Biblical Archaeology / U. Iowa](https://bam.sites.uiowa.edu/faq/peter-and-paul-martyrdoms)) |
| Andrew | Black Sea (Scythia) → crucified at Patras | Origen via Eusebius (Scythia); Patras tradition ([Catholic Encyclopedia](https://www.newadvent.org/cathen/01471a.htm)) |
| John | Patmos; died of old age at Ephesus | Irenaeus and Polycrates; "the only one" is tradition ([Christianity Today](https://www.christianitytoday.com/2008/08/how-do-we-know-10-of-disciples-were-martyred/)) |
| Philip | Hierapolis; tomb announced in 2011 | F. D'Andria's excavation, identification debated ([Biblical Archaeology Society](https://www.biblicalarchaeology.org/daily/biblical-sites-places/biblical-archaeology-sites/tomb-of-apostle-philip-found/)) |
| Bartholomew | Armenia, co-founder of its church | Armenian Church tradition ([Britannica](https://www.britannica.com/topic/Armenian-Apostolic-Church)) |
| Thaddeus (Jude) | Edessa, Armenia, Persia | Edessa/Abgar and Armenian traditions; Persia is late ([Wikipedia](https://en.wikipedia.org/wiki/Simon_the_Zealot)) |
| Simon the Zealot | Persia, with Jude | Late tradition (6th–7th c. *Apostolic History of Abdias*); other traditions conflict |
| Matthias | **Acts 1:26**; buried at Gonio, Georgia | Georgian tradition, grave unverified ([Gonio](https://en.wikipedia.com/wiki/Gonio)) |
| Thomas | Kerala AD 52; martyred near Chennai AD 72 | St Thomas Christian tradition ([Britannica](https://www.britannica.com/biography/Saint-Thomas)) |
| Matthew | Ethiopia (others say Persia) | Origen and Rufinus; "Ethiopia" may have meant a wider region ([Wikipedia](https://en.wikipedia.com/wiki/St_Matthew)) |
| James, son of Alphaeus | Egypt or Jerusalem, uncertain | Conflicting late traditions ([TheCollector](https://www.thecollector.com/james-alphaeus-twelve-disciples-bio-death/)) |

2.3 billion Christians (2020): [Pew Research Center, 2025](https://www.pewresearch.org/religion/2025/06/09/christian-population-change/).

Simplifications: routes are drawn straight from Jerusalem (or through one stop) rather than as
the real journeys. Modern countries light up as stand-ins for ancient regions: Iran for Persia,
Georgia for Colchis, Turkey for Asia Minor. Jerusalem is marked with a gold dot rather than a flag.

## Credits

Satellite imagery: NASA Earth Observatory, Blue Marble Next Generation (public domain). Borders:
Natural Earth. Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT). Music: original
(`audio/compose.py`). Sound effects: made with [earshot](https://github.com/Leonxlnx/earshot).
