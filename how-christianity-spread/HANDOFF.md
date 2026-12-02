# Handoff: "To the Ends of the Earth: How Christianity Spread Across the World" (16:9)

Channel **Called to Serve**. Repo `prasadpolnatii/ai-animations`, branch `ccr-6bc9822f-aheotw` (it carries
all of `ccr-becfc49e-6levas`; push to the branch your session names; no PRs unless asked). Project folder: `how-christianity-spread/`.

**Current docs:** `SCRIPT.md` (v2, approved: 38 scenes S1–S38, the narration with sources and hook map) and
`SHOTS.md` (approved: 12 cinematic shots, the Veo prompts, the review of the delivered clips).
`BLUEPRINT.md` is the approved v1 visual plan, still on **v1 scene numbers (S1–S44)**: use it for ideas (hero
cards, regions, icons per scene), and take scene numbers from SCRIPT.md.

## Status (Dec 2 2026)

| Part | Scenes | Status |
| --- | --- | --- |
| Cold Open + I · Jerusalem | S1–S7 | ✅ built, previewed with music (`out/ete-ch1-v3-preview-960x540.mp4`) |
| II · The Empire (AD 64–380) | S8–S14 | ✅ built, previewed (`out/ete-ch2-preview-960x540.mp4`); waiting for the user's notes |
| III · Beyond the Frontiers (376–597) | S15–S18 | ✅ built (stills checked) |
| IV · Crescent, Crown and Cross (635–1453) | S19–S25 | ✅ built |
| V · New Worlds (1480s–1663) | S26–S32 | ✅ built |
| VI · To the Ends of the Earth (1730s–today) + outro | S33–S38 | ✅ built |

`out/` is git-ignored: previews live only in the container (they were all sent to the user).

Done so far:
- The v2 takes (10:24 of speech) are split into S1–S38 (`public/audio/vo/`, `src/narration.json`).
- Score: 6 Google Flow Music cues, `public/audio/music/cue1..6.flac` (FLAC, from the user's Drive), one per
  chapter (cue 1 = cold open + I, cue 6 = VI + outro). `Score` in `src/components/Soundtrack.tsx`:
  - 2.5 s equal-power crossfades starting 3 frames into each chapter card;
  - each cue 13 dB under the voice (−19.2 LUFS voice; cue LUFS measured and stored in `CUES`), rising
    `LIFT` = 11 dB in the pauses;
  - cue 6 is trimmed so its own ending lands on the last frame.
- 3D ocean shots (`src/sea/`, compositions `Shot-Atlantic` and `Shot-Crossing`, 300 frames each, preview
  sent) are not yet rendered as files or placed in the film: they go at S26–S27 and S29.
- 10 Veo clips are in `public/footage/` (1920×1080, 24 fps, 7.85 s). Used so far: 02 Pentecost (S4),
  03 Paul's ship (after S6), 04 Perpetua (S8).

## Dec 2 (second session): the user's notes on Chapters I–II, and what changed

The user's notes: the first seconds of the film and of each chapter had "nothing, just narration and a
slowly moving Earth", and the left-side hero cards looked like dashboard widgets. Done:

- **Hook-first cold open (S1)**, every phrase a picture: opens tilted over Jerusalem on a low hit; the
  words land as kinetic headlines on the spoken frame (`PUNCHES`, `src/components/Punch.tsx`); Rome's red
  washes over the land on "Rome"; about 120 lights in Jerusalem (Acts 1:15) on "one city"; on "promise"
  gold lines burst from Jerusalem to 18 places the film visits (`burst` arcs) while the camera rockets
  out to space; the counter rolls to 2,300,000,000 with a 3-in-10 row (`STATS`). Stars behind the
  whole-Earth views. The HUD comes in at "Today" (`HUD_IN`).
- **Chapter openings**: each chapter's first line is a headline with an impact (I: "It begins with an
  execution", II: "Being a Christian could cost your life"); Rome burns on "a great fire" (`FIRES`).
  Do the same for III–VI.
- **Chapter cards**: letters drop in, a light sweeps the title, a flare and rule draw out, on a hit
  (rise + boom-2 SFX for every chapter).
- **Hero cards are gone** (the user chose "real artifacts, full screen"). `src/components/Evidence.tsx`
  shows the real object in a dark "evidence room": museum photos (PD/CC, in `public/evidence/`) with a
  slow push-in, marks (rings, boxes) drawn on the spoken word, a lower-third title with a gold bar, and
  the credit bottom right. Plates can move between screen boxes (a before/after pair). Coins are cut
  out of their white grounds with `scripts/cutout-coins.py` (needs scipy). Pentecost and Paul have no
  evidence: the map and the shots carry them.
- **The globe is centred** (cx 960); it slides right only while the counter holds the left
  (`GLOBE_SHIFTS`). Pins may now go left to x 120.
- S9 Dura-Europos (images from the user): the house-church ruins today (`DuraEuropos-Church.jpg`,
  Wikimedia Commons, **licence and author to confirm**), Yale's reconstructed baptistery (z107, CC0;
  its faded walking-on-water scene has a tiny Christ figure, so the push heads for the font and the box
  marks the painted walls), the procession-of-women painting (YDEA 34496, CC0, cut out with `--dark`).
- S13 Ezana: British Museum 1989,0518.41 (crescent and disc, c. 300–340) → a later coin of Ezana, both
  faces (CNG, c. 330–360), eight legend crosses ringed.
- S12: regenerated Nicaea clip (`05-nicaea-v2.mp4`) after the lines converge, `zoom: 1.6`,
  `origin: "50% 100%"`: the skyline still has a tall thin tower and a dome; the bottom-anchored crop keeps
  them out. A cleaner regeneration would allow the full frame.
- `09a-constantinople-v2.mp4` is stored for Chapter IV: no minarets; the city behind reads a little
  Italian (a small dome and a square tower), acceptable.
- Nero's caption now leaves before the year rolls to 203.

**The user's design notes (same day), now the film's style:**
- Fonts: **Cinzel** (titles, headlines, chapter cards, region names) + **Manrope** (pins, chips, numbers,
  sources, the watermark); `src/fonts.ts` exports `display`, `ui`, `body`. Oswald/Inter are retired.
- Bright colours: lifted regions get vivid colours (Judea `#ffb020`, Kush `#ff6b3d`, Bithynia
  `#22d3ff`, Armenia `#ff8a00`, Aksum `#1fe39a`) with a luminous face; territories are deep tints
  (Rome `#ff3b30`; 313 freedom mint `#5cf0b0`; 380 gold).
- The camera is tilted (3D) on almost every map beat: add a `tilts` window for every new scene;
  windows blend, so they may touch or overlap.
- Pictures, not only words: every pin has an `icon` and a `color` from `MARK` (faith, persecution,
  ruler, writing, archaeology, people). Icons are Lucide (`lucide-react`, pinned) plus our own stele.
  Routes show a ship (sea) or footsteps (land) at their drawing head.
- The bottom of the frame is the glass **timeline bar** (`TimelineBar` in Overlays.tsx): six chapter
  segments in `CHAPTER_COLORS`, the year bubble on the playhead. There is no corner year any more.
- Captions are glass cards at bottom 132 (clear of the bar).

**Images from Wikimedia Commons**: the container is throttled unless the user agent names the channel
(the user approved `CalledtoServe-film/1.0 (https://www.youtube.com/@CalledtoServe)`; never their email).
Use the API (`w/api.php`, `iiurlwidth=1280` thumbs), one request a minute, long back-off on 429.
**Licences to confirm before publishing** (state them in PUBLISH.md credits): BM 1989,0518.41 photo
(assumed CC BY-SA 4.0, same uploader as 1921,0316.1), CNG Ezana coin (assumed CC BY-SA 3.0), Yale
Dura-Europos photos (CC0).

## Dec 2 (third session): Chapters I-II approved; III-VI and the outro built

- Music: the Paul film's balance (`UNDER` 9.5 dB under the voice, `LIFT` 13 dB in the pauses).
- III-VI and the outro are built in the locked style (`src/scenes.ts`, the blocks after Chapter II):
  new regions in `scripts/build-regions.mjs` (all approximate, labelled), new places in `src/data.ts`,
  the 3D shots rendered to `public/footage/10-atlantic-3d.mp4` and `11-crossing-3d.mp4`.
- The camera's Hermite tangents now treat a near-hold next to a much larger move as a hold (no
  backward swing before a jump across the world).
- Evidence plates still to add once the user uploads the images (Commons blocks this container):
  the Codex Argenteus (S15), the Xi'an Stele detail (S19, Gary Todd, CC0), the Jelling runestone
  (S22, Per Meistrup, CC BY-SA 4.0), the Eliot Bible title page (S32, public domain).
- `PUBLISH.md` drafted (title, description with chapter times, sources, image credits, the AI note).
- Next: one half-res preview of the whole film for the user's final review, then the 1080p final.

## Waiting on the user

- Notes on the Chapter I v3 and Chapter II previews.
- Optional: a cleaner Nicaea (05) without the skyline tower and dome. **09b Hagia Sophia** is usable
  with a 1.4× crop (`zoom: 1.4` on the clip).

## Next: what each remaining chapter uses (SHOTS.md and BLUEPRINT.md)

- **III (S15–S18):**
  - 06 Danube clip (S15–S16, "the borders did not hold");
  - 07 Patrick clip (S17, pays off the cold-open "former slave" teaser);
  - the Codex Argenteus and Patrick's Confessio hero cards, Gothic lands, Jerome / Bethlehem;
  - the empire splitting in 395 (the seam is already foreshadowed at the end of S14).
- **IV (S19–S25):**
  - 08 Xi'an Stele clip (S19, pays off the "stone slab" teaser);
  - the Silk Road glide, Church of the East dots, Islamic rule overlays;
  - the S24 montage (Jelling, Poland 966, Kyiv 988, Iceland, Hungary);
  - 09a/09b for Constantinople 1453 (S25: the biggest held moment).
- **V (S26–S32):**
  - PAD already holds a 3.2 s breath after 1453, then the card, then 2 s for the caravel;
  - render `Shot-Atlantic` (S26–S27) and `Shot-Crossing` (S29, PAD S30 holds 3.6 s after it) to mp4 at
    full res and place them as CLIPS;
  - Kongo / Afonso's letters (pays off the "king who begged" teaser), Tordesillas, the Americas.
- **VI (S33–S38):**
  - 12 Mosi-oa-Tunya clip (S34), Carey / Serampore, the Eliot Bible;
  - the "est. Christians" HUD line from 1910;
  - outro: back to space with every route glowing.

## Rules (the user's)

- **Verified facts only** (Scripture or documented history/archaeology); no traditions or legends (e.g. no
  Constantine vision). Every on-screen claim is tagged SCRIPTURE / HISTORY / ARCHAEOLOGY with its source.
  Anything illustrative is labelled so (approximate borders, "lines illustrative", "schematic").
- No faces of Jesus or the apostles. Hard chapters (persecution, conquest, slave trade) are shown
  symbolically.
- All hero visuals are built in Remotion (no generated images). Veo clips are muted, cropped 1.07×
  (removes the Veo mark), with our own SFX.
- The "est. Christians" HUD line is shown only from 1910 (Pew); S1 shows 2020.
- Half-res preview of each chapter before moving on; **finals only on the user's go-ahead** (then: 1080p
  master, 4K upscale `scripts/upscale-4k.sh`, cover, PUBLISH.md with "altered/synthetic content" ticked).
- Master −15 LUFS, true peak ≤ −1.5 dBTP: `TP=-1.9 LIMIT=0.75 bash scripts/master.sh in.mp4 out.mp4`.
- User preference: software engineer in React. Keep the user's email private.

## Timeline facts (30 fps)

- **Chapter cards** (frames): I 1445 · II 3992 · III 7061 · IV 9175 · V 13063 · VI 16800.
- **Total:** 20091 frames (11:10).
- Preview ranges used so far:
  - Ch I: `--frames=0-4070`;
  - Ch II: `--frames=3930-7110`;
  - Ch III would be about `7000-9250`.

## How it's built

**Environment**
- Remotion 4.0.547. Run `export REMOTION_BROWSER_EXECUTABLE=/opt/pw-browsers/chromium_headless_shell` first.
- Preview: `npx remotion render EndsOfTheEarth out/x-raw.mp4 --frames=A-B --scale=0.5 --concurrency=4 --gl=angle`. About 4 min per 2 minutes of film. An audio-only render (`--codec=wav`) is slower, about 8 min.
- Stills: `node scripts/stills.mjs EndsOfTheEarth 0.5 <dir> <frames…>`. To get frame numbers, write a tsx script that imports `cue`/`lineEnd` from `src/timeline` and run it with `npx -y tsx`.

**`src/timeline.ts`**
- `PAD` adds the chapter cards and breaths before a line.
- `cue(line, word, n, offsetSec)` gives the frame a word is spoken. Words are as Whisper heard them (numbers as digits, e.g. `cue("S8","64")`). An unknown word throws.
- Also: `lineStart` / `lineEnd`, `CHAPTERS`, and the Hermite camera (`viewAt`).

**`src/scenes.ts`: every event, chapter by chapter**
- Ch I fills the arrays: CAMS, TILTS, OVERLAYS, LIFTS, ROUTES, ARCS, PINS, PULSES, DOTS, MAP_PILLS, CAPTIONS, HEROES, YEARS, EST, SFX, CLIPS.
- **Each later chapter is a block that `.push()`es into those arrays** (see the `II · The Empire` block). Add Ch III as a new block before `setCameraKeys(cams)`.
- The camera: a `View` is `{lon, lat, radius}`, where radius is the globe radius in px (~1200 shows the whole Mediterranean; 3500+ is a region).
- Arc options: `thin` (hairline crowd, used for Nicaea) and `dur`.
- Overlay options: `stroke` and `labels` windows.
- Evidence: `EVIDENCE` (plates, marks, credits); Ch III–V use it for the Codex Argenteus, Patrick's
  Confessio, the Xi'an Stele, the Jelling stone, Afonso's letter, the Eliot Bible.
- Icons: cross, water, letter, scroll, chain, flame, crown, house, coin.

**Components**
- `MapLayer.tsx`: the satellite globe and its layers (centred; `GLOBE_SHIFTS` slides it), stars, fires.
- `Overlays.tsx`: HUD, captions, chips, icons, chapter and scripture cards.
- `Evidence.tsx`: the real objects, full screen. `Punch.tsx`: headlines and the S1 counter.
- `Shots.tsx`: the Veo / 3D clips.
- `Soundtrack.tsx`: Narration, SFX, Score.

**Regions and data**
- Regions: `node scripts/build-regions.mjs` → `src/regions.json`. Current regions: Judea, RomanEmpire (AD 30), RomanEmpire4c (64–380: + Britain and Mauretania, − Dacia), Bithynia, Kush, Armenia, Aksum. All are approximate and clipped to the coastline.
- Places: `P` in `src/data.ts`. Colours: `C`.
- SFX bank: `public/audio/sfx/*.wav` (flight-1..4, rise, bloom-minor/major, light-swell, light-gong, fire, surf, boom-1..3, wings, …). Use `earshot` to make new ones.

**Audio pipeline**
- `~/.shorts-skill/bin/python -I audio/words.py` → `~/.audio-venv/bin/python -I audio/gaps.py` → `~/.audio-venv/bin/python -I audio/split_vo.py`.

**Network and outside services**
- Facts are checked with WebSearch: the sandbox blocks Wikipedia, Pew and OWID.
- Google Drive is read through Composio (account alias `drive-read`). drive.google.com itself is blocked, so files are downloaded via GOOGLEDRIVE_DOWNLOAD_FILE and then curl on the signed URL.

## Gotchas

- Don't reformat `src/narration.json` with json.dump; make targeted edits.
- Veo clips are 24 fps: retime by baking (minterpolate), not with playbackRate.
- Keep downloaded files in their own folder; run any Python that reads them with `-I`.
- Commits end with the Co-Authored-By / Claude-Session lines; no model names in commits or docs.
