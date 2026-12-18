# Reference: "Hezekiah's Tunnel" (42 s, made with another model) — what we adopt

Source: owner upload `Hezekiah-Water.mp4` + `Hezekiah-Water.zip` (a C++/Cairo renderer, 1080×1920, 24 fps). We copy the
**storytelling, typography, sound and graphic ideas**, in our own Remotion engine. We do **not** copy its procedural
3D faces (they look plastic next to the owner's ChatGPT character art) or its code.

## 1. What makes it work

| Area | What it does | Why it works |
|---|---|---|
| **Story** | One concrete human moment ("you hear a voice from the other side of the rock"), one question ("How much rock still separated them?"), one exact answer ("Three cubits"), proof (the inscription), payoff ("water still flows through it today"). | A single mystery carried for 25 s, answered with a number, then proven with a real object. |
| **Length / pace** | 42 s, 108 words, ~2.6 words/s, 350 ms gaps, VO sped up ~12 %. ~10 scenes of 3–5 s. | Tighter than ours (59 s, 198 words). Nothing feels rushed. |
| **Sound** | **No music.** VO + effects only (pick hits, rock, water). **1 full second of black + silence** (26.7–27.8 s) right before the breakthrough. −15 LUFS, LRA 2.7. | The silence is the biggest moment in the film. Without music every effect is felt. |
| **Captions** | 2–3 words at a time, ALL CAPS, Barlow Condensed ~94 px, **last word gold**, centred at y≈1400 on a dark bottom gradient. Hidden during the black beat and the breakthrough. | Bigger and calmer than ours; the gold word carries the meaning. |
| **Titles** | Elegant serif titles (Playfair / EB Garamond) per scene: "City of David", "Beneath the city", "Inside the tunnel", with a small gold all-caps subtitle ("JERUSALEM"). Hook title: small white "A VOICE" over big gold serif "THROUGH ROCK". | Reads like a documentary chapter card, not a meme. |
| **Real artifacts** | Real public-domain photos: the Siloam Inscription (zoom across the letters, then a title card "THE SILOAM Inscription" with a gold rule) and the real tunnel today, **with photo credits on screen**. | Proof. Viewers trust a real object more than an illustration. |
| **Measurement** | Two diggers face each other across a rock wall; a "?" sits between them, then a ruler bar with ticks: "THREE CUBITS · ABOUT 1.35 METRES". | Turns a number into something you can see. |
| **Cutaway** | The city cut open to show rock layers ("Beneath the city"), with two glowing tunnel heads creeping toward each other. | Shows what is normally invisible. |
| **Map finale** | Top-down city plan; the tunnel route draws on in glowing cyan with a **distance counter rolling 0 → 533 m**, labelled ends (Gihon Spring → Pool of Siloam), and the verses at the bottom ("2 Kings 20:20 · 2 Chronicles 32:30"). | Ends on data + scripture, a perfect loop/save point. |
| **Globe** | Our own globe style (it reused our textures), a "YEARS AGO" counter rolling up to 2,700, a red pulse on the threat (Nineveh/Assyria). | Same as ours: we already have this. |
| **Watermark** | `@calledtoserve_18` centred, small, under the captions. | — |

## 2. What we adopt (mapped to our engine)

| # | Technique | We have | To build |
|---|---|---|---|
| 1 | **Shorter script**: 40–45 s, ~110 words, one question + one exact answer | — | script rule |
| 2 | **Black silent beat** (0.8–1 s) before the reveal; captions hidden | music stop-downs | `BlackBeat` (fade to black + cut all audio) |
| 3 | **Music optional**: effects-only mix for story reels | music beds | per-reel choice |
| 4 | **Caption style**: 2–3 words, caps, condensed font, last word gold, bottom gradient | `KeyCaptions` | `DocCaptions` + Barlow Condensed font |
| 5 | **Serif chapter titles** with gold subtitle | `SerifSlam` | `ChapterTitle` |
| 6 | **Real artifact photos** (public domain / CC) with credit line, slow zoom across detail | `Art` | `PhotoReveal` + credits in the publishing kit |
| 7 | **Measurement bar** between two things ("?" → ruler with ticks + value) | — | `MeasureBar` |
| 8 | **Cutaway** (ground cut open, layers, glowing paths) | — | `Cutaway` (CSS layers + SVG paths) |
| 9 | **Route + distance counter** on a top-down plan, verse refs at the bottom | `Arrow3D`, `YearBadge` | `RouteCounter` |
| 10 | **Years-ago counter** rolling up | `YearBadge` | add a counting mode |

**Keep from our style:** the owner's PNG characters (much warmer than procedural faces), our globe, SCRIPTURE /
TRADITION tags, the hook-ladder and comment bait (the reference has none, and those drive our follows).

## 3. Rules for the next reels

1. One question, one exact answer, one real object as proof.
2. 40–45 s. Cut every line that does not serve the question.
3. One black, silent second before the biggest reveal.
4. Music only if it helps; try effects-only first.
5. Every chapter gets a serif title card; every number gets a visual (ruler, counter, route).
6. Use a real public-domain photo of the artifact or site wherever one exists, credited.
7. Verses on screen at the end.
