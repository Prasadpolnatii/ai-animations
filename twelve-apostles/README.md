# Where the 12 Apostles Went

Part 2 of the series, after [How Christianity Moved Across the Map](../christianity-across-the-map/).
A 70-second vertical (1080×1920, 30 fps) Remotion Short, narrated.

It opens on a hook: from the first frame the satellite Earth turns in as the camera dives
towards Jerusalem through soft clouds that part around it, under the question "Where did they
*actually* go?". The dive lands on the opening framing of the story. From Jerusalem, twelve gold routes then fan out across the NASA Blue Marble globe. The camera then
**glides from one apostle's destination to the next** in one continuous, wide move: a smooth
curve through every beat's framing, with no holds, snaps or returns to Jerusalem. Meanwhile each gold route
draws out from Jerusalem. On arrival the destination country **lifts off the globe**: it rises
and tilts in perspective, grows about 5%, and shows its flag, a thin extruded edge, a glowing gold border and a soft
shadow left on the surface. It settles back down as the camera moves on. The apostle's **sticker** pops out
beside the destination. Each apostle also gets a name card that says whether the claim is
scripture or tradition, and a labelled destination. A header counts "N of 12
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
| Pacing: each beat lasts as long as its narration line plus 0.67 s (at least 108 frames, 120 for the commission, Thomas and the finale) | `src/timeline.ts` |
| Score sections (Holy Land → West → East → Africa → finale → outro) | `audio/compose.py` (mirrors the timing) |
| Sound-effect placement and levels | `src/components/Soundtrack.tsx` (kit: `public/audio/sfx/`, made by Part 1's `audio/make_sfx.sh`) |
| Thumbnail hook text | `src/Thumbnail.tsx` → `HOOK` |
| The gliding camera (`WIDEN`: 25% wider than each beat's view) | `src/timeline.ts` (`viewAt`) |
| Country pop-up (lift, tilt, scale, glow) and sticker size and placement | `src/components/Globe.tsx` (`LIFT_*`, `STICKER_*`); timing: `liftAt` in `src/timeline.ts`; which country and sticker: `pop` / `sticker` in `src/data.ts` |
| Stickers | `scripts/cut_stickers.py sheet.png` cuts the 4×3 sheet into `public/stickers/*.png` |
| Opening dive: clouds, hook card, camera | `src/scenes/Intro.tsx` (`LAYERS`, `HookCard`); the dive's start view is `DIVE_FROM` in `src/timeline.ts`; cloud layers come from `scripts/make_clouds.py` |
| Channel watermark (text, position inside the Shorts safe zone) | `src/components/Watermark.tsx` |
| Narration | `audio/split_vo.py` splits the ElevenLabs take into 16 lines by Whisper word timings, then `audio/level_vo.py` |
| Narration placement, score ducking under the voice | `src/components/Soundtrack.tsx` |
| Mastering (limiter + EBU R128 loudness) | `scripts/master.sh` |

## Narration

ElevenLabs v4, one take, split at the word boundaries into 16 lines (`audio/split_vo.py`, which
uses Whisper word timestamps). The voice runs at its natural speed (1.0×): the beats stretch to fit the lines instead.
`level_vo.py` compresses the voice gently (4:1) and levels every line to the same loudness
with a peak limiter. The score ducks 12 dB under the voice. `scripts/master.sh` masters to
-15 LUFS with the true peak under -1.3 dBTP. Lines that state traditions say so aloud ("tradition says",
"some say", "a late tradition says"). The earlier Kokoro-82M generator (`audio/make_vo.py`) is kept
as a free fallback.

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
Natural Earth. Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT). Narration: ElevenLabs. Apostle stickers: the
creator's own artwork. Music: original
(`audio/compose.py`). Sound effects: made with [earshot](https://github.com/Leonxlnx/earshot).
