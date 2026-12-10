# Reference Reel Breakdown → calledtoserve Playbook

16 reference reels (Drive folder `1PEn7aJB…UA`, 720×1280, 30 fps, 21 min total) analysed
frame-by-frame (every 33 ms frame) and audio in 10 ms windows, with word-level transcripts.

> **Precision note.** The videos are 30 fps, so the finest real visual resolution is one frame = 33.3 ms.
> Audio loudness/onsets were measured every 10 ms; word timings come from Whisper (≈±50 ms).
> "Every millisecond" is not physically meaningful beyond those limits.

## What's in this folder

| Path | Contents |
|---|---|
| `summary.json` | Per-video metrics + medians across the 14 narrated "core" videos |
| `timelines/<video>.json` | Full ms timeline per video: every word (start/end ms), phrases, pauses, hard cuts, camera moves (zoom-in / zoom-out / pan / hold with start/end ms), graphic pop-ins, audio hits, silence gaps, loudness every 500 ms |
| `transcripts/<video>.txt` | Timed transcripts |
| `contact-sheets/` | `hooks_0-3.5s_A/B.png` (first 3.5 s of every video, 0.5 s steps), `*_shots.jpg` (one frame per shot), `*_pop.png` (frames at graphic pop-ins) |
| `pipeline/` | The analysis scripts (`analyze.py` frame + audio metrics, `camera.py` per-frame zoom/pan estimation, `aggregate.py` merge) |

---

## 1. The format in one sentence

**A narrated (≈180 wpm) geography/history mini-story told entirely on a moving satellite map, where every
place, person or number the narrator names pops onto the map within ~0.2 s of being said, sprinkled with
cartoon characters, kinetic title slams and one-line comedic skits, ending on a punchline that echoes the hook.**

14 of 16 references follow this exact template. The other 2 (`Video-7948`, `Video-50917`, 13–20 s) are a
different sub-format: flat data-viz maps (paper-white background, dark-grey land, yellow/blue highlights, counter UI).

## 2. Measured numbers (14 narrated core videos)

| Metric | Median | Range |
|---|---|---|
| Length | **82 s** | 62–168 s |
| Narration speed | **182 words/min** | 167–205 |
| Share of runtime with voice | **77 %** | 70–85 % |
| First word | **0 ms** (no intro, no silence, no logo) | 0–0 ms |
| Pauses ≥300 ms | 36 per video (~1 per 2.3 s) | 20–67 |
| Hard cuts | **only 8 per video** | 1–26 |
| Camera move changes | **62 per minute** (≈ one every 1 s) | 52–72 |
| Graphic pop-ins (new element appears) | 16 per minute | 8–25 |
| Median gap between *any* visual change | **≈560 ms** | 367–833 ms |
| 90th-percentile gap (longest normal stillness) | ≈1.6 s | 1.35–1.7 s |
| Camera time split | hold 58 % · zoom-out 17 % · zoom-in 15 % · pan 8 % | |
| Rhetorical questions in script | 3 | 0–6 |
| Voice level vs. music/ambience bed | voice ≈16–19 dB above the bed; never true silence | 9.5–20 dB |

Per-video detail:

| Video | Len | WPM | Speech % | Hard cuts | Camera moves/min | Pop-ins/min | Median gap between visual changes | Opening line |
|---|---|---|---|---|---|---|---|---|
| Video-12172 | 96s | 180 | 74% | 11 | 65.9 | 10.0 | 567 ms | This is the island of Ireland, home to Ireland… |
| Video-17553 | 86s | 179 | 73% | 23 | 65.2 | 21.7 | 400 ms | In the middle of nowhere, there's a country you've probably never heard of… |
| Video-29375 | 62s | 183 | 77% | 2 | 54.1 | 21.3 | 500 ms | Look at Australia. Okay, that's better… |
| Video-3306 | 98s | 182 | 78% | 4 | 60.0 | 8.0 | 833 ms | Asia. Home to 48 countries. But do you know… |
| Video-34070 | 63s | 184 | 72% | 1 | 63.5 | 16.1 | 533 ms | Have you ever wondered why the meat of cows… |
| Video-50917 | 20s | – | 0% | 0 | 51.0 | 0.0 | 800 ms | (music only, data-viz) |
| Video-59215 | 73s | 183 | 72% | 3 | 72.2 | 22.1 | 367 ms | This is France. It shares land borders with… |
| Video-64954 | 64s | 186 | 79% | 15 | 59.9 | 20.6 | 567 ms | Why is the weather in Britain so famously unpredictable? |
| Video-72555 | 80s | 205 | 85% | 7 | 67.7 | 9.0 | 550 ms | Brazil is the largest country in South America… |
| Video-76458 | 83s | 179 | 76% | 8 | 69.9 | 8.6 | 566 ms | Did you know that the United Kingdom has one king… |
| Video-77951 | 114s | 193 | 81% | 8 | 51.5 | 20.0 | 600 ms | On November 3rd, Americans voted in the midterms… |
| Video-7948 | 13s | 133 | 63% | 0 | 4.7 | 0.0 | — | Dying means more deaths than births (data-viz) |
| Video-81780 | 85s | 194 | 78% | 12 | 68.8 | 15.5 | 367 ms | If you look in the middle of nowhere, and zoom in closer… |
| Video-92190 | 79s | 179 | 83% | 3 | 53.1 | 12.1 | 733 ms | Along the border between the US and Canada lie the Great Lakes… |
| Video-97891 | 81s | 167 | 70% | 10 | 56.5 | 8.9 | 667 ms | Why does one of the smallest countries in Europe… |
| Video-98131 | 168s | 174 | 74% | 26 | 54.2 | 25.3 | 533 ms | Why did these 13 British colonies unite… |

**Key takeaway:** these are *not* fast-cut edits. They feel fast because the **camera never stops for more
than ~1.6 s** and something new appears roughly every half-second, but it's one continuous map world.

## 3. The sync rule (verified at frame level)

Automatic tests showed camera-move boundaries are **not** locked to word onsets beyond chance (tested against
a random baseline). What *is* locked is **semantic sync**: the thing named appears when it is named.

Frame-by-frame at 100 ms steps, `Video-59215`:

| Word spoken | Word onset | Graphic starts | Graphic fully on |
|---|---|---|---|
| "France." | 660 ms | 750 ms (flag-fill grows in) | ~900 ms |
| "Spain," | 2 820 ms | 2 800 ms | 3 100 ms (+ label) |
| "Belgium," | 3 460 ms | 3 600 ms (label) | 3 700 ms |
| "Germany," | 4 140 ms | 4 200 ms (flag rises) | 4 300 ms |
| "Switzerland," | 4 800 ms | 4 900 ms | 5 000 ms |
| "Italy." | 5 460 ms | 5 600 ms | 5 700 ms |

**Rule: entity graphic starts 0–150 ms after the word onset, scale-pops in over ~200–300 ms with slight
overshoot; the on-screen caption swaps exactly on the phrase.** Meanwhile the camera slowly re-frames
(zoom-out + pan) so each new country fits, which is the "constant motion" feel.

## 4. Hook anatomy (0–3 s)

From the contact sheets (`contact-sheets/hooks_0-3.5s_*.png`), 14 core videos:

| Time | What happens |
|---|---|
| **0 ms** | Narration starts on frame 1 (14/14). Frame 1 = world/continent-scale satellite view (12/14), a giant serif title mid-slam (`Video-76458`), or the subject already close (`Video-72555`). |
| 0–900 ms | Fast eased zoom from world → region (ease-in, accelerating through ~0.5–0.8 s). |
| ~700–1000 ms | Subject highlighted: flat colour fill / flag fill / white label / red pin + arrow. |
| 300–500 ms | First 1–3-word caption appears. |
| 1–3 s | Second beat: contradiction or question ("…and Brazil." / "But do you know…?"). |
| ~3–4 s | First big kinetic word slam (e.g. "Unpredictable", "Middle East", "NOVEMBER 3") or a character pop. |

**Four hook archetypes used (with examples):**

1. **"This is X" + contradiction:** "This is France. It shares land borders with Spain … and Brazil. Yeah, *that* Brazil."
2. **Direct why-question:** "Why does one of the smallest countries in Europe own the largest island on Earth?"
3. **"Middle of nowhere" mystery:** "In the middle of nowhere, there's a country you've probably never heard of."
4. **Did-you-know paradox / news peg:** "Did you know the UK has one king, one passport, one army… but four countries?"

## 5. Script structure (beats as % of runtime)

| Beat | ≈ Time (82 s video) | Pattern |
|---|---|---|
| 1. Hook + location | 0–4 s | Name the place while zooming to it |
| 2. Open loop | 4–11 s | Pose the question / the weird fact. "So why…?" → "Well, the answer, as always, is history." |
| 3. Chronological story | 11–65 s | One historical step per 3–5 s, each = one map change. Plain, conversational words. |
| 4. Comic relief every ~15–20 s | throughout | Voiced character skits ("Sir, I want a house." / "No, no, no, let's buy *seven*."), running gags ("…and they're like, why not stay here?" ×3), sarcastic asides ("What could possibly go wrong, right?") |
| 5. Twist/payoff | last 15–20 s | The surprising cause ("Well… bird poop.") |
| 6. Callback ending | final 1–3 s | Echo the hook as a punchline, **no CTA, no "follow"**: "So yeah, they really are great." / "Chicken." / "That's the weather you get." / "So, now you know." This makes the end feel complete and encourages re-watch. |

## 6. Camera grammar

- **One continuous map world**: zoom in to explain, zoom out to give context, rarely cut (median 8 hard cuts in 82 s).
- Hold ≈ 58 % of the time, but even "holds" usually carry a slow drift / parallax.
- Moves are eased (no linear moves); big moves are 600–900 ms; micro re-frames 300–500 ms.
- Hard cuts are reserved for: switching to a **cartoon scene** (characters in an illustrated/photo-real set), a
  **map-style change** (satellite → vintage parchment for historical eras → blueprint/infographic for systems),
  or a **diagonal split-screen wipe** for comparisons.
- Occasional "meta" moves: a real hand doing a pinch-zoom on the map, cloud fly-through transitions, film-strip frame for "back in the Stone Age".

## 7. Graphics / animation library (what to build)

| Element | Look | Animation |
|---|---|---|
| Country/region fill | flat red / orange / green / gold, thin white stroke, soft drop shadow (slight 3D extrude) | grows/fades in 200–300 ms; textured (striped) fill for "disputed"/"claimed" |
| Flag-fill country | flag texture clipped to country shape, waving | scale-pop with overshoot |
| Personified countries & flags | googly cartoon eyes, eyebrows, crowns, swords | eyes blink/glance; flags fight in a cartoon dust cloud |
| Place labels | small white bold sans, above the shape | fade-up 150 ms |
| Title slams | huge serif (dates "1493", "United Kingdom") with 3D perspective swoop **or** bold sans with red/white glow ("Unpredictable", "Napoleonic Wars (1803–1815)" with yellow sub-line) | flies in from oversize → settles in ~400 ms, often overshoots screen edges |
| Chibi characters | round-head 3D-ish cartoon people (vikings, colonists, presidents) composited into photo/AI scenes or onto the map | pop-in, small bob loop, lip/expression swaps for dialogue |
| Icons/infographic | hex badges (crown, passport, army), people-icon grids with big numbers (435 / 100), stamped documents, glowing check marks | sequential stagger 80–120 ms |
| Pointers | red pin, white arrow, dashed route lines, circled areas | arrow jab/bounce |
| Map styles | satellite (default), vintage parchment (history), blue blueprint grid (systems) | style switch = hard cut or zoom-through |

## 8. Captions

- Small white sans-serif, light shadow, **1–4 words**, centred horizontally at **~70 % of frame height**
  (clear of Instagram's bottom UI, below the map action).
- Swap on every phrase (~28 phrases/min). Deliberately small/subtle so they don't fight the map.

## 9. Sound design

- One consistent, fairly young/energetic narrator, close-mic, ~182 wpm, conversational, ironic tone.
- Character voices for skits (pitched/accented variations).
- Continuous low music/ambience bed ≈16–19 dB under the voice (never silence; the bed fills every pause).
- Whoosh on big zooms/slams, pops on element appear, comedic stings on gags (pop-in ↔ SFX alignment is loose,
  ~17 % within 100 ms, so SFX are used for accents, not on every pop).
- Loud start: first 3 s are at full program loudness (median −9.7 dB rel. peak vs −12 dB average).

## 10. Why these get views (mechanisms)

1. **Zero-latency start:** voice + motion on frame 1; the question/contradiction lands before 4 s.
2. **Curiosity gap that pays off late:** the "why" is answered in the last 20 % → retention through the end.
3. **Constant visual novelty (~every 0.56 s)** without disorienting cuts → low swipe-away.
4. **Learn-something value + humour** → saves & shares ("didn't know that").
5. **Callback ending without CTA** → feels like a loop, prompts re-watch; replays count heavily on Reels.
6. **Universally readable visuals** (maps, flags) → works even with sound off, plus tiny captions.

---

## 11. Adapting to **calledtoserve**

> Assumption: calledtoserve is a Christian / Bible-focused channel ("called to serve", Mark 10:45).
> Adjust the topic bank if the channel's niche is different.

### Positioning
**"Bible geography & history, told on a map."** The reference format is a natural fit for Scripture: almost
every biblical story is a journey across real places (Ur → Canaan, Egypt → Sinai, Jerusalem → Rome).
Keep the format grammar; replace the subject matter and build *your own* visual identity (don't copy the
reference creator's characters, fonts or branding).

### Visual identity suggestion
- Default map: satellite for "today" framing, **warm parchment map for biblical era** (gold/olive/terracotta palette).
- Your own chibi cast (Abraham, Moses, Jonah, Paul, disciples) with a consistent style.
- Scripture reference badge (e.g. `Jonah 1:3`) as a small gold pill when a verse is cited, which builds trust.
- Captions: same rule (white, 1–4 words, 70 % height).

### Topic bank (each = one "why/where" question on a map)
1. Why did Jonah run the *opposite* way from Nineveh?
2. Where was the Garden of Eden? (the four rivers, Genesis 2)
3. Abraham's walk from Ur to Canaan
4. Why did the Exodus not take the short road? (Exodus 13:17)
5. Why did Jesus grow up in Nazareth, a village nobody had heard of?
6. Patmos: the island "in the middle of nowhere" where Revelation was written
7. The 7 churches of Revelation are all in modern Turkey
8. Why is the Dead Sea dead, and why does it matter in Ezekiel 47?
9. Paul's shipwreck on Malta (Acts 27–28)
10. Antioch: where believers were first called "Christians" (Acts 11:26)
11. How the Gospel reached Africa first through an Ethiopian official (Acts 8)
12. Samaria, and why "the Good Samaritan" was shocking
13. The road to Emmaus: how far did they walk?
14. Why Jerusalem is built where it is
15. Babylon exile route & return

### Full example script with ms timeline (≈60 s, 180 wpm)

**"Why did Jonah run the wrong way?"** *(distances approximate; Tarshish is commonly located in southern Spain, though scholars debate it)*

| ms | Narration | Visual (entity graphic starts +0–150 ms after word) | Caption | Audio |
|---|---|---|---|---|
| 0 | "This is Nineveh," | world globe → fast eased zoom to northern Iraq (0–900 ms); red pin + white label "Nineveh" at ~700 ms | This is Nineveh | whoosh on zoom |
| 1 100 | "one of the most feared cities in the world." | city fill dark red, chibi soldiers pop on walls | most feared | low drum hit |
| 3 200 | "And this is Jonah." | quick pan west to Israel; Jonah chibi pops at 3 400 ms | this is Jonah | pop |
| 4 600 | "God tells him: go to Nineveh." | dashed route line draws east toward Nineveh (600 ms) | go to Nineveh | |
| 6 400 | "So Jonah… buys a ticket to Spain." | beat; camera whips WEST, map zooms out across the Mediterranean; ship + ticket graphic slam "TARSHISH" | to Spain | comedic sting |
| 9 000 | "The exact opposite direction." | split arrows: east ~900 km vs west 3 500 km+ ; numbers count up | opposite direction | |
| 11 500 | "Why would a prophet do that?" | title slam "WHY?" | Why? | whoosh |
| 13 000 | "Well, the answer is in the map." | zoom back to Nineveh; parchment-style switch | the answer | |
| … 13–45 s | Story beats every 3–5 s: Joppa port (Jonah 1:3) → storm → thrown overboard → the great fish (1:17) → 3 days → spat out → walks to Nineveh → city repents (3:10) | one map change per beat; verse badges; 1 short skit every ~15 s (e.g. sailors: "Who *is* this guy?") | | |
| 45 000 | Twist: "Jonah wasn't scared of Nineveh. He was scared God would forgive them." (Jonah 4:2) | close-up Jonah chibi, sulking; title slam "FORGIVE" | he was scared | music drops |
| 52 000 | "And the book ends with God asking him a question…" | slow zoom out from Nineveh to world | ends with a question | |
| 57 000 | "…and we never hear Jonah's answer." | hold on globe (same frame as opening → loop) | Jonah's answer | stinger, cut |

The ending echoes the opening frame (globe), with no CTA, so the reel loops cleanly.

### Production pipeline (React-friendly)
1. **Script** in the beat structure above (≈170–190 wpm, 60–90 s).
2. **Voice-over** (your own voice or a TTS voice) → **Whisper word timestamps** (same as `pipeline/`).
3. **Shot list as JSON**: `{word: "Nineveh", action: "pin", at: word.start + 100}`; generated from the transcript, so every graphic auto-syncs to its word.
4. **Render with Remotion** (React, 1080×1920, 30 fps): map layer (licensed satellite tiles or public-domain NASA Blue Marble + a parchment style), SVG country/region shapes, chibi sprites, caption component driven by the word timestamps, camera = animated transform with eased zoom/pan.
5. Music bed −16 to −19 dB under voice, whoosh/pop SFX library, loudness normalised.

## Method notes & limits
- Hard-cut detection: HSV histogram jumps with adaptive thresholds. Camera motion: ORB features +
  RANSAC similarity transform per frame (zoom = scale, pan = translation). The 0–3 s "hook zoom" numeric
  estimate was unreliable (cloud textures/overlays), so hook zoom is reported from visual inspection.
- Transcripts: Whisper `small` (3 videos) and `base` (13 videos), English. Minor proper-noun errors possible
  (e.g. "Hiran" = Huron, "Tristan de Cunia" = Tristan da Cunha).
- No view/engagement numbers were available for the reference reels, so "why they get views" is inferred
  from format mechanics, not from performance data.
