# Reel #1 — "276 People. 14 Days Lost at Sea. Zero Deaths."

**Format:** 9:16 vertical (1080×1920), 30 fps, 49 s
**Series:** Hidden Bible Maps
**Story:** Paul's shipwreck, Acts 27–28

---

## Hook (0–4 s)

| Time | On screen | Sound |
|---|---|---|
| 0.0 s | Storm, lightning, ship rolling in big waves. **"276 PEOPLE"** | Thunder crack on frame 0, rain |
| 0.5 s | **"14 DAYS LOST AT SEA"** | Pop, creaking hull |
| 1.3 s | Slam: **"ZERO DEATHS"** (yellow) | Sub boom + glitch, thunder |
| 2.4 s | Gold badge: **"AND IT'S IN THE BIBLE — ACTS 27"** | Bell chime |

---

## Voiceover script

Use this when you add a narrator (ElevenLabs, or your own voice). The on-screen captions already carry the same story, so the reel also works with sound off.

> **[HOOK]** 276 people. 14 days lost at sea. Zero deaths. And it's in the Bible.
>
> **[MAP]** Around AD 60, the apostle Paul is put on a ship to Rome — as a prisoner. *(Acts 27:1)*
> They sail from Caesarea, past Cyprus, to the island of Crete.
> Paul warns them: this voyage will end in disaster. *(27:10)*
> They ignore him. *(27:11)*
>
> **[STORM]** Then a hurricane wind slams into the ship. The Bible even gives it a name: Euroclydon. *(27:14)*
> They're driven past a tiny island called Cauda *(27:16)*, and then… they drift.
> No sun. No stars. For many days. *(27:20)*
> They throw the cargo and the ship's tackle overboard. *(27:18–19)*
> But Paul stands up and says: not one of you will lose your life. *(27:22)*
>
> **[LANDFALL]** On the fourteenth night *(27:27)*, they hit land: an island called Melita. *(28:1)*
> Today we call it Malta. And all 276 made it to shore. *(27:37, 44)*
>
> **[HIDDEN FACT]** In 1848, a Scottish sailor named James Smith did the math.
> From Cauda to Malta is about 476 miles. A ship riding out a gale drifts about 36 miles a day.
> That's roughly thirteen days — almost exactly what Acts 27 records.
>
> **[TODAY]** And Malta still celebrates the shipwreck every 10th of February — it's a national holiday.
>
> **[CTA]** Follow for more hidden Bible maps.

---

## Shot list and timeline (frames at 30 fps; edit in `src/timeline.ts`)

| Scene | Frames | What moves |
|---|---|---|
| Hook | 0–120 | Storm, waves, rocking ship, lightning, slam text |
| Voyage map | 120–1020 | Mediterranean map; gold route Caesarea → Sidon → Myra → Cnidus → Fair Havens; ship icon follows the route |
| ↳ Storm | +240 | Rain, lightning, camera shake; red route to Cauda |
| ↳ 14-day drift | +345 to +650 | Blue drift line Cauda → Malta; DAY 1→14 and MILES 0→476 counters |
| ↳ Landfall | +660 | Zoom into Malta; pin at St Paul's Bay; "MELITA, TODAY: MALTA"; survivors 0→276 |
| Drift math | 1020–1260 | 476 ÷ 36 ≈ 13.2 days → "BIBLE: THE 14TH NIGHT ✓" |
| Malta today | 1260–1380 | Malta close-up, 10 FEB calendar flip |
| CTA | 1380–1470 | Book icon, "MORE HIDDEN BIBLE MAPS — FOLLOW" |

---

## Sources

- Acts 27–28: the 276 people (27:37), the warning (27:10), Euroclydon (27:14), Cauda (27:16), "fourteenth night" (27:27), Melita (28:1), all reached land safely (27:44).
- James Smith of Jordanhill, *The Voyage and Shipwreck of St. Paul* (1848). Cauda to Malta is about 476 miles; at about 36 miles a day of drift that takes roughly 13 days. Commentaries summarising it: [bible.org](https://bible.org/book/export/html/21351), [StudyLight](https://www.studylight.org/commentaries/eng/pnt/acts-27.html), [Wikipedia: Acts 27](https://en.wikipedia.org/wiki/Acts_27).
- Feast of St Paul's Shipwreck, 10 February, a Maltese public holiday: [gov.mt](https://www.gov.mt/en/About%20Malta/Pages/Public%20Holidays.aspx), [timeanddate](https://www.timeanddate.com/holidays/malta/feast-saint-paul-shipwreck).
- Map: Natural Earth 1:10m land (public domain), via the `world-atlas` npm package. Ancient port positions are approximate.

## Caption ideas for posting

> 276 people. 14 days adrift. Not one died. 🌊⚓ A sailor in 1848 checked the Bible's numbers — and they hold up. 📖 #Bible #Acts27 #ApostlePaul #Malta #BibleHistory #ChristianReels #HiddenHistory
