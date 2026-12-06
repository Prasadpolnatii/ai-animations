# Final Thumbnail Recommendation and Next A/B Test

**Video:** "From 120 People to 2.3 Billion: How Christianity Spread 4K Map" (11:10) · **Channel:** Called to Serve · **Date:** 6 Dec 2026

> **The current A/B test is still running. Nothing in this folder has been uploaded, and nothing in the live test has been changed.** Use these files only after YouTube reports a result (Winner, Performed same or Inconclusive).

![Three concepts](output/three-concept-comparison.png)

| | Concept | File | Structure | Psychological trigger |
|---|---|---|---|---|
| **A** | 120 PEOPLE | `output/refined-120-people-1280x720.jpg` | Number left, globe right | Scale contrast: *how did so few reach so many?* |
| **B** | THE FIRST 120 | `output/first-120-1280x720.jpg` | Full-bleed group scene, headline across the top | Human identification: *who were these people?* |
| **C** | ROME HAD THE ARMY. | `output/rome-had-the-army-1280x720.jpg` | One face large on the right, the empire behind, headline bottom-left | Contradiction and underdog: *…so how did they win?* |

All three are 1280×720 (16:9) JPGs of 118–159 KB, well under YouTube's 2 MB limit. The `-2560x1440` files are the same designs at double resolution. None has a 4K badge, watermark, label or annotation, and none puts text in the bottom-right timestamp corner.

---

## 1. Concept A: "120 PEOPLE" (refined)

![A](output/refined-120-people-1280x720.jpg)

**What changed from `recommended-1280x720.jpg`:**
1. **"120" is larger** (300 px type, about 42% of frame height) and remains the dominant element.
2. **"PEOPLE" is smaller** (74 px), letter-spaced to the width of "120", so it reads as a caption.
3. **The globe has more depth and detail.** It now has real terrain relief from an elevation map (Alps, Atlas, Ethiopian Highlands, Zagros and Himalaya are visible), directional key light, a specular sheen on the oceans, and a warm atmospheric rim. Overall brightness is up.
4. **Jerusalem reads clearly as the origin.** Ripple rings and a bright origin point sit at the foot of the cross, and every route grows out of that point.
5. **The routes are historical, not network lines.** Arcs that jumped between airports are replaced by one branching tree of routes that hug the surface along real corridors:
   - Paul's road through Antioch, Asia Minor and Greece to Rome
   - Rome to Gaul, Britain and Ireland
   - the Rhine to Scandinavia
   - Constantinople to Kyiv and Moscow
   - Antioch to Edessa and Armenia
   - the Church of the East to Ctesiphon, the Silk Road toward China, and by sea to Kerala
   - Alexandria along North Africa to Carthage
   - the Nile to Nubia and Aksum
   - Lisbon down the Atlantic coast of Africa and across to Brazil
   - East Africa south to the Cape

   Line weight and colour fade with distance from Jerusalem, pale gold near the origin to deep amber far away, so the image suggests time as well as space.
6. **The cross has less glow:** a crisp dark keyline, a 14 px glow (was 30), and a 58 px bloom (was 120).
7. **Real geography is preserved:** a NASA Blue Marble texture in true orthographic projection, with Natural Earth coastlines and borders.
8. **The pools of warm light sit where Christians live today:** sub-Saharan Africa, Europe and Latin America, following Pew's 2025 figures (sub-Saharan Africa 31%, Europe 22%), rather than lighting the whole world.

**Honest caveat:** the routes illustrate the main historical directions of spread. They are not a precise data map, and the video shouldn't present them as one.

## 2. Concept B: "THE FIRST 120"

![B](output/first-120-1280x720.jpg)

- **Scene:** ten believers, men and women, gathered close around clay oil lamps in a limestone upper room at night. An elder is speaking, the others listen intently. A small arched window on the right shows dawn over Jerusalem, the "world beyond the room".
- **Typography:** "THE FIRST" in white and "120" in antique gold, one line across the dark wall. "120" is the only gold on the frame, which ties it to the brand.
- **Technique:** the scene is AI-generated art (no text in the image), graded toward the brand's navy shadows and typeset separately. The square source was widened to 16:9 with a blurred, darkened copy of itself at the sides, which reads as shallow depth of field.
- **Historical check:**
  - Right: plain undyed wool tunics and mantles, women's head coverings, clay lamps, a rough stone room, no halos or church architecture, Levantine faces. Women present is consistent with Acts 1:14.
  - Watch: the elder's small skullcap may be anachronistic for the 1st century (a minor point). The image is clearly a dramatised reconstruction, not a depiction of a specific person.

## 3. Concept C: "ROME HAD THE ARMY."

![C](output/rome-had-the-army-1280x720.jpg)

- **Scene:** a lone Judean woman, large in frame, holding a clay oil lamp, the only warm light in the image. Behind her, a rank of legionaries recedes into crimson haze beneath an aquila standard. Her upward gaze carries the emotion.
- **Typography:** "ROME HAD / THE ARMY." bottom-left, over the darkened shield wall, away from the timestamp corner.
- **Accuracy of the claim:** the headline is limited to the Roman period and makes no claim about Christianity's whole history. Rome persecuted Christians intermittently (under Nero, Decius and Diocletian), and within three centuries an emperor adopted the faith. Segmented armour, iron helmets, curved rectangular shields and the aquila are appropriate to 1st-century legions.
- **Caveats:**
  - The scene is symbolic, not a documented event.
  - The woman's appearance reads more southern-European than Levantine, which an attentive viewer may notice. A regeneration aimed at a more distinctly Levantine face would improve it.
  - The legion is less overwhelming than in my first version. I chose that version to keep her face readable at 168 px.
- **Alternate:** `output/alt-rome-had-the-army-wide-1280x720.jpg` has the massed shield wall and the woman small. It gives stronger scale contrast but she becomes a few pixels at sidebar size. It's kept for reference, not recommended.

---

## 4. Mobile readability

![Mobile](output/mobile-glance-test.png)

| | 360 px home feed | 168 px up-next | Understood in ~2 s? |
|---|---|---|---|
| **A** | "120" is instant. The cross and routes are clear. "PEOPLE" is readable. | "120" and the gold globe are clear. The cross is still visible. "PEOPLE" is small but legible. | **Yes:** "120 people → the whole world, Christianity". This is the most robust at small sizes. |
| **B** | The headline is clear, the faces read individually, and the lamplight shows. | The headline is readable. The faces merge into "a group of ancient people", but the warm lamps still register. | **Mostly:** "an ancient group, the first 120". *What* they started depends on the title. |
| **C** | The headline is clear, her face is strong, the lamp and eagle are visible. | The headline and face read. The legion becomes a dark mass, and the eagle is small but visible. | **Mostly:** "a woman against Rome". The link to Christianity's spread depends on the title. |

The timestamp covers no text or key element in any concept. C's lamp sits closest to that corner but stays clear of it.

---

## 5. Scorecard

I made all three, so treat these as an informed hypothesis, not evidence. The scores are deliberately conservative.

| Category (weight) | A · 120 PEOPLE | B · THE FIRST 120 | C · ROME HAD THE ARMY. |
|---|---|---|---|
| First-glance attention (15) | 12 | 11 | 12 |
| Curiosity (15) | 10 | 9 | 13 |
| Visual clarity (15) | 13 | 11 | 11 |
| Mobile readability (10) | 9 | 7 | 8 |
| Emotional impact (10) | 5 | 9 | 9 |
| Story communication (10) | 9 | 6 | 7 |
| Title–thumbnail relationship (10) | 8 | 9 | 7 |
| Historical accuracy (5) | 4 | 4 | 3 |
| Brand consistency (5) | 5 | 4 | 4 |
| Audience relevance (5) | 5 | 5 | 4 |
| **Total (100)** | **80** | **75** | **78** |

**Strengths and weaknesses:**
- **A:** the clearest and most legible on a phone, and the only one that *shows* the spread and matches the "4K Map" format. Its weakness is emotion: it's an object, not a person. It's also in the same globe family as your current test, so it may come out "performed same" against that test's winner.
- **B:** the warmest and most human. It has the best title fit, because the thumbnail gives the beginning and the title gives the end. But it shows the beginning only, so the "worldwide" half relies on the title. It's the busiest at 168 px. It also promises a dramatised human story, while the video is map-led, which is a retention risk the test will measure.
- **C:** the strongest curiosity trigger. "Rome had the army." is a set-up without a punchline, and the viewer supplies the "but…". The emotion is strong. Weaknesses: the woman's appearance, and the title doesn't mention Rome. It may also attract war-history viewers who expect a Rome-focused video.

**The scores are within a few points of each other**, which is inside the margin of my judgement. That's exactly why they should be tested rather than chosen.

---

## 6. Title strategy

**Leave the published title unchanged while the current test runs.**

**Proposed title for the next experiment:** *How Christianity Spread to 2.3 Billion People | 4K Map*

| | Works because | Watch out |
|---|---|---|
| A + title | The thumbnail gives the start (120), the image shows the reach, the title names the subject and the end (2.3B). No repeated words. | None significant. |
| B + title | The thumbnail is the origin story, the title is the outcome. Strong complement. | "4K Map" promises maps while the thumbnail promises people. The video must reach the maps quickly without losing the human thread. |
| C + title | The title answers the contradiction ("…and still spread to 2.3 billion"). | Rome isn't named. The opening minute must cover the Roman era. |

**Alternatives to keep for a later title test:**
- With C: *How Christianity Survived Rome and Spread to 2.3 Billion | 4K Map*
- With B: *From One Room in Jerusalem to 2.3 Billion People | 4K Map*

**Rule:** change one variable per experiment. Use a single fixed title throughout the thumbnail test, and test titles separately afterwards.

---

## 7. Final recommendation

**When the current test has finished, run Test & Compare with A, B and C, using the title above.**

- These are three genuinely different hypotheses: a number and map, people, and conflict. Whatever wins will tell you something about your audience, not just about headline wording. That's what the current test can't tell you.
- **Upload A first.** If the result is Inconclusive, YouTube keeps the first-uploaded thumbnail. A is the safest fallback because it matches the video's actual format (a map documentary) and holds up best at small sizes.
- **If the current test produces a clear Winner** and you want it as a baseline, replace **B** with it. B has the biggest mismatch with a map-led video. Otherwise, keep all three.
- **Don't treat any of these as a predicted winner.** There's no experimental evidence yet that any new concept beats the existing thumbnails. Only watch time share in Test & Compare can show that.
- **Read the result alongside retention.** If B or C wins on CTR but loses watch time share, the image is attracting viewers the opening doesn't keep. That's a signal for the next human-led video, not a failure of this one.

---

## 8. Production notes

- **Concept A** is rendered entirely in code (`src/render.html`): NASA Blue Marble texture and elevation, Natural Earth borders, Montserrat Black. Reproduce it with `node src/render.js refined-120-people`.
- **Concepts B and C** use AI-generated scene art (`art/first-120-scene.jpg`, `art/rome-army-scene.jpg`), made with Gemini image generation through Composio. Grading and typography are in `src/compose.html`. Reproduce with `node src/render.js first-120 "concept=B" compose.html` (use `rome-had-the-army` and `concept=C` for C).
- **Generation cost:** 5 images for **$0.17** total on the Composio wallet. Higgsfield had no credits and ElevenLabs had too few. The instant generator only produces 1024×1024 squares, so B and C are built from square art: cropped (C) or widened with a blurred extension (B). If you redo them at higher resolution, generate natively at 16:9 with the people in the middle band and dark space where the headline goes.
- **Before publishing:** zoom into B and C at full size and check hands, faces and armour for AI artefacts. I saw none that would show at thumbnail size, but you know your audience's eye.

---

## 9. Concept D: "CHRISTIANITY · AD 30 → TODAY" (added 6 Dec 2026)

![D](output/christianity-ad30-today-1280x720.jpg)

| File | What it is |
|---|---|
| `output/christianity-ad30-today-1280x720.jpg` | Upload-ready thumbnail (243 KB) |
| `output/christianity-ad30-today-2560x1440.png` | Same design at 2× |
| `output/christianity-ad30-today-reveal.mp4` | A 7-second animated reveal. The map pulls back from Judaea, the routes draw, the portrait and title come in. Usable as a Short, a community post or an end-screen. |

- **Structure:** your GPT portrait on the right. Behind it is a lit map of the Roman Mediterranean, from Rome to Mesopotamia. The headline sits bottom-left, clear of the timestamp.
- **Highlight:** Judaea and Galilee glow gold, outlined as they were around AD 30, not as modern borders. Jerusalem is marked with ripples and a label.
- **Routes:** gold routes run from Jerusalem through Antioch, Asia Minor and Corinth to Rome; through Alexandria along North Africa to Carthage; east to Edessa; and north to Constantinople. These are the main directions of the early spread, illustrative and not a precise data map.
- **Production:** built in Remotion (`remotion/`, see its README). The map raster and coastlines share one orthographic projection. The text, dates and place label are editable props.
- **Mobile check:** at 360 px the face, the map, the Jerusalem glow and both text lines read. At 168 px "CHRISTIANITY", "AD 30 → TODAY" and the face read, and the map reads as "a map of the Mediterranean". The timestamp covers only the tunic.

**Honest assessment (my own scoring, same scale as section 5; a hypothesis, not evidence):**

| First glance (15) | Curiosity (15) | Clarity (15) | Mobile (10) | Emotion (10) | Story (10) | Title fit (10) | Accuracy (5) | Brand (5) | Audience (5) | **Total** |
|---|---|---|---|---|---|---|---|---|---|---|
| 13 | 9 | 12 | 9 | 8 | 9 | 7 | 3 | 5 | 5 | **80** |

- **Strengths:**
  - It is the only concept with a human face *and* the map, so it signals both "story" and "4K Map".
  - The warm face against the navy and gold map gives the strongest first-glance contrast of the four.
- **Weaknesses:**
  - "AD 30 → TODAY" states the scope rather than opening a question, so the curiosity gap is smaller than in C.
  - "CHRISTIANITY" repeats the first word of the proposed title. With D, *From One Room in Jerusalem to 2.3 Billion People | 4K Map* avoids the repetition. Test that title later, not during a thumbnail test.
  - The layout is close to the competitor's "CHRISTIANITY 30 AD – 2027 AD", so in the same feed it may read as "another one of those". The lit map and the route lines are what set it apart.
- **Accuracy note:** no one knows what Jesus looked like. The portrait is an artistic depiction, Levantine in appearance, with no halo and with period-plausible wool and linen. Keep it as one.

**Where it fits:** D scores within a point of A and C, which is inside the margin of my judgement. If you test it, use it in place of **B**, which has the biggest mismatch with a map-led video, so the next test is **A (uploaded first), C and D**. As before, wait until the current test has finished, and let watch time share decide.
