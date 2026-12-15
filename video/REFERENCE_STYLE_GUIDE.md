# Reference style guide — what we take from the 3 map reels (Dec 2026)

Source: the three reference reels in Drive folder `1PEn7aJB7l6s16Inlq6JrZrVuFHstg7UA`
(Video-58674 "Arab World", Video-80479 "Halifax Christmas tree", Video-64173 "Monaco").
They are secular; we copy **techniques only**, never their art, text or topics.

## 0. The numbers (measured)

| | Ref 58674 | Ref 80479 | Ref 64173 | Ours (Apostles) |
|---|---|---|---|---|
| Length | 64 s | 62 s | 90 s | 46 s |
| Words / sec | 2.8 | 3.4 | 2.7 | ~3.0 |
| Hard cuts | 17 (white wipes) | **0** | 5 (all in last 8 s) | ~8 |
| Loudness | −14.3 LUFS | −14.2 | −14.2 | −14.5 ✅ |
| Loudness range (LRA) | — | **1.9 LU** | — | ~4 LU |
| Music "stop-downs" | none | 2 | 5 | 0 |
| Accent events / sec | — | 5.5–7.4 | — | ~2 |

Take-aways in one line each:
- **The camera never stops.** One continuous move from continent to street; cuts only to change *chapter*.
- **Sound is dense and flat**: 5–7 small accents per second (pops, dings, ticks) over a compressed bed, LRA under 2 LU. Ours is sparser and more dynamic → feels slower.
- **Silence is the loudest effect**: 0.2–0.6 s total music drop *right before the twist word*.

## 1. Hooks (first 3 s)

| Pattern | Their line | Bible version for us |
|---|---|---|
| **Mystery question** (80479) | "Why does Canada, every single year, send a giant tree to Boston for free?" | "Why did a Roman jailer in Philippi beg two prisoners to save him?" |
| **Paradox** (64173) | "Tiny country… lost almost all its land… then became the richest on earth" | "The smallest tribe of Israel… gave the nation its first king and the apostle Paul." |
| **Stakes / mistake** (58674) | "The biggest geography mistake on earth" | "The biggest mistake on every Christmas card" (wooden barn vs. the early tradition of a cave — label it *tradition*). |

Visual hook devices:
- **Greyscale → colour** (58674): open on a desaturated satellite map; the target region snaps to colour (gold extrude + white outline) on the key noun. We can do it with a CSS `filter: grayscale()` on the globe layer that drops to 0 inside the highlighted tile only (draw the tile above the filtered layer).
- **Giant word flies at camera and lands as a map label** (58674): a word at 600 px scale + blur rushes in, settles flat onto the region in perspective.
- **Magnifier reveal** (64173): a lens slides over the map, inside it the zoomed region; the narrator says "look at this tiny…".

## 2. Camera

1. **Extreme continuous zoom** (80479): continent → country → city → street in one move, no cuts. Our `GlobeCam` already eases `r`; add a *handoff* to a flat tile map (or a cut-out street PNG) when r gets below the globe's useful detail, cross-fading under motion blur.
2. **Oblique horizon shots** with 3D text lying on the ground (58674 "Arabian Peninsula", "Europe"). We have `aim(at, r, tilt, y)`; we need a `GroundLabel` that projects text onto the tangent plane (CSS `rotateX(tilt)` matched to the camera tilt).
3. **Tilt-shift ending** (64173): blur top and bottom bands for the miniature look on the final shot.
4. **3D tilted grid plane** (80479): white grid floor under props when leaving the map for a "data" beat.
5. Cuts only as **chapter changes**, and covered by a white page-wipe (58674) — never a bare jump.

## 3. Map styling

- Dark/desaturated base map, **one** saturated subject at a time (we already prefer dark 3D tiles — keep it, but make the *subject* tile bright: gold, red, or blue, everything else greyscale).
- **Second concept = second colour** (58674: gold for "Arab world", blue for "Middle East"). Use this for comparisons: Judah gold vs Israel blue, Roman empire red vs Parthian blue.
- Thick **white outline** around the extruded subject; no rings (matches our rule).
- **Pins rain onto a region** (58674): 20–40 white teardrop pins drop with stagger and a tiny bounce, each with a tick sound — "churches", "cities Paul visited", "synagogues".
- **Chunky 3D arrows** (solid for movement, dashed for influence); an **arrow burst** radiating from one city for "spread".

## 4. Props and characters

- **Emoji-style 3D props** sitting on the map (80479: tree, axe, FREE tag; 64173: lemons, coins, money bag). For us: scroll, oil lamp, coins (30 pieces of silver), fishing boat, chains, crown, loaf/fish, wax seal, jar. Ask for them as cut-out PNGs in the ChatGPT prompt pack (one prefix per reel).
- **Cartoon eyes on countries** (64173) — a giant pair of eyes blinking on Egypt or Rome makes the land a character. Cheap to build as SVG, very sticky.
- **Giant hand** from off-screen in a national sleeve (64173) taking land away: Roman hand (red sleeve with SPQR trim) over Judea; Babylonian hand carrying Judah away.
- **Speech bubbles** from cut-out people on the map ("A tax on our lemons?") — for us: Pharaoh "Who is the LORD?", Felix "Go away for now". Only scripture quotes or clearly labelled paraphrase.
- **Portrait inset with flag/emblem** (58674) — our Medallion component already does this.

## 5. Data visuals

- **Persistent year badge** top-centre that rolls like an odometer (64173: 1847 → 1848 → 1861 → 2026). For Bible: "c. 1446 BC", "586 BC", "AD 33", "AD 70", always marked *c.* when approximate.
- **Numbered chapter badges** top-left 1 / 2 / 3 (58674) with "First… Second… Third…" in the script.
- **Black number boxes** ("470 MILLION") — white bold number on a black slab, pops in with a stamp.
- **Icon stat cards** (80479: house icon 1,600+, skull 2,000…) — 3 cards in a row, counters roll up.
- **Split-screen gauge comparison** (80479: 2.9 kt vs 15 kt) — "Solomon's temple vs. Herod's temple", "Goliath vs. average man".
- **Scale comparison** on a film-strip (64173: Monaco vs Central Park) — "Israel is the size of New Jersey", "Galilee lake vs. your city".
- **3D bar chart rising out of the map** with a crown on the winner (64173).
- **Calendar flip** prop for dates (80479).

## 6. Typography and captions

- Small two-tone captions (white + yellow keyword) lower third — ours already do this.
- 64173 uses **one word at a time**, big and centred low: higher retention for fast lines. Try it for the hook only (first 3–5 s), then go back to phrase captions.
- Map labels are **slide-in tags** attached to the region, not floating text.

## 7. Sound (the biggest gap)

1. **Bed**: modern, driving, ~145 BPM synth/pluck (80479 tags: "corporate pop", "synth lead", "plucked arpeggio"). Switch track or add a layer at each chapter. For us: a cinematic-pulse or epic-percussion track with a pluck ostinato — still reverent, but with drive.
2. **Stop-downs before the twist** (both narrative refs): the music cuts to silence for 0.2–0.6 s, then the twist line lands dry, then music returns on a hit. Measured spots:
   - 80479 6.9 s → "You see, this tradition…"; 17.0 s → "…a tragedy happened."
   - 64173 12.3 s → "but about 180 years ago"; 59.9 s → "Wrong."; 88.8 s → bonus twist.
   Rule for us: **2–4 stop-downs per reel**, each one before a "But / Wrong / Then" word. Implement in `music_cut.py` as a `gap@cue:ms` instruction (volume to 0 over 30 ms, back on the next downbeat).
3. **Accent density**: every prop, pin, card, tag and number gets its own small sound — pop, ding, tick, swoosh, stamp. Target 4–6 per second in busy beats. We have most of these in `public/sfx/elevenlabs/`; missing: bubble pop, notification ding, pin drop tick, odometer roll, calendar flip, cartoon blink, film-strip slide.
4. **Flat mix**: compress the bed + SFX bus so the short-term loudness stays within ±1.5 LU (they read LRA 1.9). Our master chain should add a gentle bus compressor before the limiter (e.g. `acompressor=threshold=-20dB:ratio=3:attack=10:release=150`).
5. Loudness −14 to −14.5 LUFS, true peak ≤ −1 dBTP before AAC — unchanged.

## 8. Endings

- **Emotional gratitude close** (80479: the tree is a thank-you) → our natural fit: tie the story to grace or faithfulness.
- **Bonus twist line after the "end"** (64173: "…and Monaco's citizens aren't allowed to gamble in the casino.") — keeps rewatches. Example: "And the city that jailed Paul? Today it's a church ruin you can still visit."
- **Greyscale recap** of the whole map in the last 2 s (58674) as the loop point.

## 9. Engine work to build (priority order)

| # | Component | Effort | Uses |
|---|---|---|---|
| 1 | `music_cut.py` stop-down gaps + bus compressor in the master | S | every reel |
| 2 | `YearBadge` (odometer roll, top-centre, outside caption zone) | S | timeline stories |
| 3 | `Desaturate` wrapper for the globe + bright subject tile | S | hooks |
| 4 | `PinRain` (staggered drop + bounce + tick SFX hook) | S | counts, spread |
| 5 | `GroundLabel` 3D text on the tangent plane | M | oblique shots |
| 6 | `Arrow3D` (solid/dashed, chunky, extruded) and `ArrowBurst` | M | journeys, spread |
| 7 | `StatCard` row + `NumberBox` + `GaugeCompare` split screen | M | data beats |
| 8 | `CartoonEyes` + `SpeechBubble` + `GiantHand` | M | character beats |
| 9 | `Magnifier` reveal + `TiltShift` end | M | hook / outro |
| 10 | Zoom handoff globe → flat street PNG | L | extreme zoom |

New SFX to make with ElevenLabs: bubble-pop, notification-ding, pin-drop-tick, odometer-roll, calendar-flip, cartoon-blink, film-strip-slide, giant-hand-whoosh, number-stamp.

## 10. Checklist additions (append to REEL_QA_CHECKLIST)

- [ ] Hook uses one of: mystery question / paradox / stakes.
- [ ] At least 2 music stop-downs, each right before a turn word.
- [ ] Camera moves continuously; every hard cut is a chapter change with a wipe.
- [ ] One saturated subject per shot; everything else desaturated.
- [ ] Every on-screen prop/number has its own accent sound.
- [ ] Year badge shows approximate dates as *c.*; scripture vs tradition still labelled.
- [ ] Bonus twist line after the close.
