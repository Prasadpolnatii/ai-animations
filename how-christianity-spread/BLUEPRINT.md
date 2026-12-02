# Blueprint: "To the Ends of the Earth: How Christianity Spread Across the World"

Called to Serve · 16:9 1920×1080 (4K upscale for YouTube) · **12:37 (re-timed to the recorded takes)** · NASA Blue Marble satellite map,
3D tilt, region lift · narration in `SCRIPT.md` (1,916 words, 4 ElevenLabs takes, recorded Dec 2 2026).

Status: **v3, blueprint and script approved (Dec 2 2026).** Waiting for the 4 ElevenLabs takes; the build starts
from the recorded timing. Every hero visual is built in Remotion: no Google Flow images in this film.

The reference video (Epic History, "How did Christianity become the most popular religion on Earth?")
was used only to study structure and pacing. Nothing from it is reused: no footage, frames, narration,
artwork, chapter names or event wording. The question is the same; the film is ours.

---

## 0. The rule for this film: verified facts only

Every claim on screen carries one of two tags:
- **SCRIPTURE**: stated in the Bible. Shown as Scripture, with chapter and verse.
- **HISTORY**: documented by contemporary or near-contemporary records, or proven by archaeology. Archaeological finds get the sub-label "HISTORY · archaeology". The source for every claim is in the script tables.

There is no TRADITION tag. Unverified traditions are left out entirely, not drawn on the map as dashed routes.

**Cut from v1, and why:**

| Was in v1 | Why it's out |
| --- | --- |
| Mark founding the church in Alexandria, c. 42 | Tradition (Eusebius, writing ~280 years later); no early evidence |
| Thomas reaching India, c. 52 | Tradition; historians dispute it |
| Constantine's vision at the Milvian Bridge | A legend recorded later in two versions that disagree; we show only the battle (312) and the Milan agreement (313), whose text survives |
| Patrick "432" | The traditional date; we use what is recorded: Prosper's chronicle (431) and Patrick's own *Confessio* (5th century, no exact year) |
| Armenia "301" as a fact | Shown as **c. 301–314**; the exact year is debated |
| Luther nailing the theses to the door | The door story is a later account; we say he *sent* the 95 Theses (31 October 1517, his letter to Archbishop Albrecht survives) |
| Clovis "496" or "508" | Shown as **c. 500**: the sources allow 496–508 |
| Jerusalem 637 | Shown as **637 or 638**: the sources differ |
| Livingstone "discovering" Victoria Falls | Said as "the first European to see the falls its people called Mosi-oa-Tunya" |
| The Baltic crusades | Trimmed, as you asked; Lithuania (1387) is one line |
| The "centre of gravity" marker | Replaced by Pew's regional shares (1910 vs 2020), which are published and sourced |

**Facts checked against sources this session:**
- Pew Research Center (2025): 2.3 billion Christians in 2020; 30.7% of them live in sub-Saharan Africa, 22.3% in Europe. Sub-Saharan Africa has overtaken Europe as the region with the most Christians.
- Pew Research Center, *Global Christianity* (2011): about two-thirds of Christians lived in Europe in 1910, and there were about 600 million Christians worldwide then.

Sources: [Pew 2025: Christian population change](https://www.pewresearch.org/religion/2025/06/09/christian-population-change/) · [Pew 2011: Global Christianity](https://www.pewresearch.org/religion/2011/12/19/global-christianity-exec/)

---

## 1. The reference, broken down (structure only)

The reference story runs 0:00–22:40 (the sponsor segment and credits are ignored).

| Reference block | Time | Years | What it covers |
| --- | --- | --- | --- |
| Opening | 0:00–3:35 | 30–325 | origins, Paul, the Roman Empire, Constantine, Nicaea |
| "Age of Saints" | 3:36–6:39 | 330–597 | Aksum, Theodosius, the Germanic peoples, the Vulgate, Ireland, the Franks, Spain, Kent |
| "Age of Holy War" | 6:40–11:47 | 635–1453 | China, the Arab conquests, Charlemagne, royal conversions, the Schism, the Crusades, 1453 |
| "Age of Discovery" | 11:48–18:09 | 1482–1780s | Kongo, 1492, Tordesillas, the Americas, the slave trade, the Reformation, Asia, North America |
| (no card) | 18:10–22:40 | 1788–2025 | the Pacific, India, Africa, Korea, China, communism, today |

How it's shot:
- A parchment map; a flat regional view for ~12 minutes, then mostly a globe.
- About 50 painting-cutout stickers (one every ~27 s); the year badge changes every 8–15 s.
- Only 38 hard cuts in 22 minutes: the camera is almost always moving.

Its weak points, which we fix:
- Traditions are presented as events.
- The last third is a run of stickers on a turning globe.
- There's no sense of progress.

---

## 2. Our structure (12:37, re-timed to the recorded takes)

The chapters follow Acts 1:8 outward, from Jerusalem to the ends of the earth. Timings are the real ones: the four recorded takes
(11:55 of speech) split into the 44 scene lines by Whisper word timings (`audio/split_vo.py`), kept at
the takes' own pace, plus 2.6-second chapter cards and picture breaths (`PAD` in `src/timeline.ts`).
Every picture event is cued to a spoken word (`cue(line, word)` in `src/scenes.ts`). The narrator read
a little faster than the script estimate, so the film is 12:37 rather than ~13:20; the pace is the
take's own (never sped up or slowed).

| Chapter | Time | Years | Scenes | Take |
| --- | --- | --- | --- | --- |
| Cold open | 0:00–0:31 | today → c. 30 | S1–S2 | A |
| I · Jerusalem | 0:31–1:53 | c. 30–112 | S3–S7 | A |
| II · The Empire | 1:53–3:45 | 64–380 | S8–S14 | A |
| III · Beyond the Frontiers | 3:45–5:20 | 376–597 | S15–S20 | B |
| IV · Crescent, Crown and Cross | 5:20–7:49 | 635–1453 | S21–S28 | B |
| V · New Worlds | 7:49–10:18 | 1480s–1663 | S29–S35 | C |
| VI · To the Ends of the Earth | 10:18–12:18 | 1730s–today | S36–S43 | D |
| Outro | 12:18–12:37 | today | S44 | D |

Rhythm:
- A new visual every 8–12 s.
- About 45 stickers.
- A question or turn roughly every 30–45 s.

**Breathing room, as you asked:**
- **1453** (S28): 24 s (7:25–7:49, the line plus a 3-second held breath), ending on a held shot of Hagia Sophia.
- **North America** (S35): 23 s (9:55–10:18), with four pins drawn one by one.

---

## 3. Scene by scene

Scene numbers match `SCRIPT.md`. Times are cues for where each line starts.

*Radius* is the zoom (sharp to 5,600 on the world texture, up to ~20,000 over regional crops). *Tilt* is the 40° 3D map. *Lift* is the ancient-region pop-up.

### Cold open
| # | Cue | Tag | Camera | Animation | Sticker / pill |
| --- | --- | --- | --- | --- | --- |
| S1 | 0:00 | HISTORY | globe from space, slow spin, radius 260 | every country glows faint gold, uniformly ("in almost every country", Pew). Not a majority map: Pew's country table can't be reached from the build machine, so no per-country claim is drawn. Modern borders only here and in the outro | pill "2.3 BILLION · PEW 2025" |
| S2 | 0:11 | SCRIPTURE | the dive onto the Levant (as in Before He Was Two), tilt in | the glow drains away as the year counter runs back to c. AD 30; one gold dot left: Jerusalem. The Acts 1:8 card writes on | card: Acts 1:8 |

### I · Jerusalem (card 0:31)
| # | Cue | Tag | Camera | Animation | Sticker / pill |
| --- | --- | --- | --- | --- | --- |
| S3 | 0:34 | SCRIPTURE + HISTORY | Jerusalem, radius 13,000, tilted | Roman Empire overlay (muted red, translucent) fades in; Judea lifts | icon: cross · pill "TACITUS, ANNALS 15.44" |
| S4 | 0:48 | SCRIPTURE | pull back to the Near East, radius 3,000 | a ring pulses out of Jerusalem; pins pop for the places Acts 2:9–11 names | **hero: Pentecost** (tongues of fire, many peoples) |
| S5 | 1:05 | SCRIPTURE | Samaria → the Gaza road → south to Meroë → north to Antioch | three short routes; pin "KUSH (MEROË)" with the note "called 'Ethiopia' in Acts 8" | icons: water (baptism), scroll |
| S6 | 1:22 | SCRIPTURE | the Mediterranean, radius 5,600 | Paul's journeys redrawn fast from `paul/` (colour-coded); a KM counter flashes "14,000+ km" | **hero: Paul** (a prisoner's chain and a letter) |
| S7 | 1:38 | HISTORY | Bithynia (northern Turkey), tilted | Bithynia lifts; church dots bloom in towns, then villages, then farmland | icon: letter · pill "PLINY, LETTERS 10.96" |

### II · The Empire (card 1:53)
| # | Cue | Tag | Camera | Animation | Sticker / pill |
| --- | --- | --- | --- | --- | --- |
| S8 | 1:57 | HISTORY | Rome, then Carthage | sober red flicker at Rome (64) and Carthage (203) | **hero: Perpetua's prison diary** (a lamp and papyrus, no figures) |
| S9 | 2:13 | HISTORY · archaeology | the Euphrates, Dura-Europos | the dot grows into a house-plan outline that draws itself | **hero: the Dura-Europos house church** |
| S10 | 2:29 | HISTORY | the Caucasus, tilted | Armenia lifts; year shows "c. 301–314" | icon: crown + cross |
| S11 | 2:44 | HISTORY | Rome → Milan | Milvian Bridge pin (312); the empire wash turns from muted red to ivory ("worship freely", 313) | icon: scroll · pill "LACTANTIUS, ch. 48" |
| S12 | 2:59 | HISTORY | push into Nicaea | **the showpiece:** ~250–300 thin lines fly in from bishops' cities, Spain to Persia, and meet at Nicaea | **hero: the Council of Nicaea** |
| S13 | 3:17 | HISTORY · archaeology | down the Red Sea to Aksum | Aksum lifts | **hero: Ezana's coin** (crescent → cross) |
| S14 | 3:31 | HISTORY | pull back over the empire | the empire fills gold | icon: law tablet · pill "EDICT OF THESSALONICA, 380" |

### III · Beyond the Frontiers (card 3:45)
| # | Cue | Tag | Camera | Animation | Sticker / pill |
| --- | --- | --- | --- | --- | --- |
| S15 | 3:48 | HISTORY · archaeology | the Danube, tilted | Gothic arrows cross (376); Gothic lands in ivory hatching, labelled plainly "rejected at Nicaea" | **hero: the Codex Argenteus** (silver ink on purple) |
| S16 | 4:11 | HISTORY | Bethlehem (a callback to Before He Was Two) | | **hero: Jerome's Vulgate** (a desk, Hebrew and Latin) |
| S17 | 4:22 | HISTORY | Rome, wide | the sack of 410; the Western Empire's border fades out (476) | icon: broken column |
| S18 | 4:33 | HISTORY | Britain and Ireland, tilted | Palladius' route (431), then Patrick's (Britain → Ireland) | **hero: Patrick's Confessio** · pill "PROSPER, CHRONICLE, 431" |
| S19 | 4:50 | HISTORY | Reims | Francia lifts | icon: baptismal font · pill "c. 500" |
| S20 | 4:58 | HISTORY | Iona → Toledo → Rome → Canterbury | three quick routes: Columba (563), Visigothic Spain flips from hatched to gold (589), Augustine (597) | icons: boat, crown, book |

### IV · Crescent, Crown and Cross (card 5:20)
| # | Cue | Tag | Camera | Animation | Sticker / pill |
| --- | --- | --- | --- | --- | --- |
| S21 | 5:23 | HISTORY · archaeology | a long glide east along the Silk Road to Chang'an | a Church of the East network of dots across Persia and Central Asia; Alopen's route; Tang China outlined | **hero: the Xi'an Stele** |
| S22 | 5:45 | HISTORY | back west, wide | an Islamic-rule overlay (sober green) spreads with the years 634 → 720; Jerusalem "637/638"; Christian dots **stay** inside it | icon: coin (the jizya) |
| S23 | 6:08 | HISTORY | Aachen and Rome, then Saxony | the Carolingian empire lifts; Saxony fills under a sober red edge | icon: crown; icon: sword (the hard truth) |
| S24 | 6:23 | HISTORY · archaeology | a fast sweep north and east | montage, ~4 s each: Jelling (Denmark), Poland 966, Kyiv 988, Iceland c. 1000, Hungary c. 1000 | **hero: the Jelling stone** + 4 small icons |
| S25 | 6:47 | HISTORY | Rome ↔ Constantinople | the gold splits: Latin west (gold), Greek east (violet) | icon: a split line |
| S26 | 7:00 | HISTORY | Clermont → Constantinople → Jerusalem | the First Crusade route (coral); crusader states appear, then fade by 1291 while the year runs | icons: sword and shield |
| S27 | 7:17 | HISTORY | Iberia, then Lithuania | the Reconquista edge creeps south; Lithuania lifts (1387) | icon: font |
| S28 | 7:25 | HISTORY | **held**: a slow push into Constantinople, walls traced | the Ottoman overlay closes over the city; a 3-second hold on Hagia Sophia; then a pin flies north to Moscow | **hero: Hagia Sophia, 1453** |

### V · New Worlds (card 7:49)
| # | Cue | Tag | Camera | Animation | Sticker / pill |
| --- | --- | --- | --- | --- | --- |
| S29 | 7:52 | HISTORY | the first full Atlantic globe; Lisbon → Kongo by sea | Kongo lifts; a pill for Afonso's letters, 1526 | **hero: Afonso's letter** (a page with a seal) |
| S30 | 8:16 | HISTORY | Granada, then Palos → the Caribbean | Granada falls; Columbus' route glides; the Tordesillas line draws pole to pole | icons: ship, line |
| S31 | 8:34 | HISTORY | Mexico, then Peru | colonial overlays fill; pill "conversion by conquest" | icons: crown and sword; icon: pen (Las Casas) |
| S32 | 8:58 | HISTORY | the South Atlantic | thin, sober arcs West Africa → the Americas; counters "12.5 MILLION EMBARKED", "10.7 MILLION LANDED" (SlaveVoyages) | icon: a ship's hull (no figures) |
| S33 | 9:17 | HISTORY | Wittenberg, then northern Europe | a ripple from Wittenberg; Protestant cyan spreads north; England 1534 | icon: printing press |
| S34 | 9:39 | HISTORY | Lisbon → Goa → Malacca → Japan | Xavier's route; the Philippines lift (1565) | icon: ship and cross |
| S35 | 9:55 | HISTORY · archaeology | **held**: North America, tilted | four pins drawn one by one: St. Augustine 1565, Quebec 1608, Plymouth 1620, then Eliot's Bible 1663 | **hero: the Eliot Bible** (an open page in the Massachusett language) |

### VI · To the Ends of the Earth (card 10:18, with Acts 1:8)
| # | Cue | Tag | Camera | Animation | Sticker / pill |
| --- | --- | --- | --- | --- | --- |
| S36 | 10:21 | HISTORY | the North Atlantic | revival pulses across Britain and the colonies | icon: open-air preacher |
| S37 | 10:35 | HISTORY | → Bengal | Carey's route; a languages counter ticks | **hero: the Serampore press** |
| S38 | 10:47 | HISTORY | Sydney → Tahiti → the Bay of Islands | island hops on the globe | icons: tree, ship, cross |
| S39 | 11:01 | HISTORY | Burma, Calabar, then a long route across Africa | three pins; Livingstone's crossing (1853–56) | **hero: Mosi-oa-Tunya** ("the smoke that thunders") |
| S40 | 11:21 | HISTORY | Beijing → Seoul | Yi Seung-hun's route home (1784); Korea lifts | icon: book |
| S41 | 11:36 | HISTORY | China | a sober grey pulse (1900); then dots | icon: candle |
| S42 | 11:48 | HISTORY | over Eurasia | a grey overlay closes over the USSR and Eastern Europe; Albania marked 1967; the grey lifts 1989–91 as church dots return | icon: a padlock opening |
| S43 | 12:05 | HISTORY | the whole globe | **two bars**: share of the world's Christians in Europe vs sub-Saharan Africa, 1910 → 2020 (Pew); Africa brightens | pill "PEW 2011 · PEW 2025" |

### Outro
| # | Cue | Tag | Camera | Animation | Sticker / pill |
| --- | --- | --- | --- | --- | --- |
| S44 | 12:18 | SCRIPTURE | a slow globe spin | every route from the film ghosts back at once; the Acts 1:8 card returns; CTA | CTA "Where did the faith first reach your family?" |

---

## 4. HUD (kept clean)

- **Year counter, top right:** Oswald, "AD 313". A "c." prefix when approximate, a range when debated ("c. 301–314"). The digits tween while the camera moves.
- **"est. Christians" line under it, from 1910 only:** small Inter, 60% opacity: "est. ~600 million · Pew" at 1910 (S43), "2.3 billion · Pew" at 2020 (S43, S1, S44). It is hidden before 1910, so no contested early-growth models go on screen. It doesn't tween between the two anchors: it switches with a soft cross-fade as the year passes 2020.
- **Chapter kicker, top left:** small caps, "IV · CRESCENT, CROWN AND CROSS".
- **Timeline ruler, bottom:** a hairline, 2 px, AD 0 → 2025, a small gold playhead, chapter ticks only.
- **Evidence tag:** a small SCRIPTURE (gold) or HISTORY (ivory) chip on every sticker caption.
- `@CalledtoServe` watermark, bottom right.

## 5. Assets

**Base map**
- The Before He Was Two engine in wide mode: satellite shader, tilt, `LiftedRegion`, rulers, routes.
- New regional satellite crops plus relief bakes (NASA Blue Marble and GEBCO, as before): Europe north, East Asia, South Asia, Africa, the Americas, Oceania.

**Territories**
- Approximate polygons we draw ourselves, clipped to the Natural Earth 10 m coast (public domain), all labelled approximate.
- Polygons needed: the Roman Empire (c. 117; the West gone by 476), Bithynia, Armenia, Aksum, Kush, Gothic lands, Francia, Visigothic Spain, Tang China, Islamic rule (650 / 720), the Carolingian empire, Saxony, the Byzantine Empire (c. 1050), the crusader states, Lithuania, the Ottoman Empire (1453), Kongo, Spanish and Portuguese America (c. 1600), Protestant Europe (c. 1600), the Philippines, the USSR and Eastern bloc.
- The modern country map is used for S1 and S44 only.

**Colour code**
- Latin / Catholic: gold `#ffc93c`
- Greek / Orthodox: violet `#c7a6ff`
- Church of the East: coral `#ff8a6e`
- Oriental Orthodox: ivory `#f3ead2`
- Protestant: cyan `#5ad1ff`
- Gothic (Homoian): ivory hatching
- Islamic rule: muted green
- Roman Empire: muted red
- Communist states: grey
- Persecution: a brief sober red, never a fill

**Routes (about 20):**
- The early church: Paul (reused), Philip / the Gaza road, Meroë, Antioch.
- Late antiquity: the Goths (376), Palladius, Patrick, Columba, Augustine.
- The Middle Ages: Alopen, the First Crusade.
- Age of exploration: Lisbon → Kongo, Columbus, the Tordesillas line, the slave-trade arcs, Xavier.
- Modern missions: Carey, the Pacific hops, Livingstone, Yi Seung-hun.

**Hero cards: 15, all built in Remotion.** No generated images.

Each is an animated SVG motion-graphics card in our pill system:
- a navy `#0b1026` panel with a thin gold edge and a soft drop shadow;
- a caption pill (Oswald caps, event and year) and a SCRIPTURE / HISTORY chip;
- it rises in over 14 frames with the house card curve `(0.16, 1, 0.3, 1)`, holds about 4–6 s while its own animation plays, then leaves in 9 frames.

Line work is gold `#ffc93c` and ivory `#f3ead2` on navy, with one accent colour where the subject needs it. No human faces; people appear only as distant vector silhouettes, as in our other films.

| # | Scene | Hero card | Animation |
| --- | --- | --- | --- |
| 1 | S4 | Pentecost | a ring of 14 small flame glyphs lights one by one around a central dot, each with the name of a place from Acts 2:9–11 |
| 2 | S6 | Paul's letters | a papyrus sheet unrolls; a line of Greek-like script writes on; a chain link draws across the corner ("a prisoner in Rome") |
| 3 | S8 | Perpetua's diary | an oil lamp flickers beside a papyrus page that writes itself; no figures |
| 4 | S9 | Dura-Europos house church | the excavated floor plan draws itself; the room with the baptistery fills with a soft blue; "c. 240" |
| 5 | S12 | Council of Nicaea | a domed hall in line art; ~250–300 small dots stream in from the card's edges and settle in rows |
| 6 | S13 | Ezana's coin | a gold coin turns in 3D: the crescent-and-disc face flips to the cross face; a soft glint |
| 7 | S15 | Codex Argenteus | a deep purple page; Gothic letters appear in silver ink with a slow shimmer |
| 8 | S16 | Jerome's Vulgate | two open book pages: Hebrew-style lines on the left turn into Latin-style lines on the right |
| 9 | S18 | Patrick's Confessio | a manuscript page with an illuminated initial drawing itself; a small boat crosses a sea line below |
| 10 | S21 | Xi'an Stele | a tall stone tablet: the cross-on-lotus-and-clouds emblem draws at the top, then columns of characters fill down |
| 11 | S24 | Jelling stone | a runestone outline; the runic band traces along its edge; an interlace beast draws on the face |
| 12 | S28 | Hagia Sophia, 1453 | the dome and walls in gold line art at dusk; the cross on the dome fades and the silhouettes of minarets rise (the later minarets, labelled "later"); held for the 1453 pause |
| 13 | S29 | Afonso's letter | a folded letter opens; lines of script write; a red wax seal presses; "1526" |
| 14 | S35 | Eliot Bible | an open book with "Mamusse Wunneetupanatamwe Up-Biblum God" (the real 1663 title-page wording) typesetting letter by letter |
| 15 | S39 | Mosi-oa-Tunya | layered vector cliffs; falling-water lines animate; a rising mist column; "the smoke that thunders" |

The Serampore press (S37) becomes one of the code-drawn icons.

**Code-drawn icons (~30)**, in the same caption-pill system: navy `#0b1026` with a thin gold edge, Oswald caps, the evidence chip.

**Cards:**
- 6 chapter cards (2.5 s, on the dimmed map).
- The Acts 1:8 card at the start of the film, at chapter VI and in the outro.
- Data pills for every number on screen, each naming its source.

**Sound:**
- Score: Google Flow Music in 3–4 cues.
- SFX: earshot.
- Narration: ElevenLabs v4, 4 takes.
- Mastering: −15 LUFS, true peak ≤ −1.5 dBTP.

## 6. Production estimate (this container, 4 cores)

- **Build:** chapter by chapter, with a half-res preview per chapter (about 10 min of render each).
- **Full half-res preview:** about 50 min of render.
- **1080p final:** about 1.5–2 h of render. 4K upscale: about 1 h.
- **Delivery:** a 13-minute 4K file at 18 Mb/s is about 1.7 GB, so it would be uploaded to your Google Drive instead of being sent here. That needs the Drive connection to allow uploads, which I'll check when we get there.
