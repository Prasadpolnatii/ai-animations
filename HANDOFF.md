# Handoff: Called to Serve map videos (continue here)

Channel: **Called to Serve** (YouTube Shorts + Instagram Reels, @CalledtoServe). Christian history on a
satellite globe. Repo `prasadpolnatii/ai-animations`, branch **`claude/christian-church-recreation-jtl9wd`**
(commit and push there; never open a PR unless asked).

## How the user works (follow these)

- **Always send a half-res preview (540×960, full audio) before any final render. Never render the
  final 1080×1920 (or anything heavy) until the user explicitly confirms.**
- Hooks every 10–15 s; no text-on-text overlaps (one tag or card at a time, fully out before the next).
- Narration: the user records ElevenLabs v4 takes from a script with tags (`[calm]`, `[short pause]`…).
  Natural pace, never sped up beyond 1.05×. Split by Whisper word timings, cut at the quietest point,
  skip leftover consonant bursts, 30 ms fade-outs (see `jonah/audio/split_vo.py`).
- Mastering: −15 LUFS, true peak ≤ −1.5 dBTP (`scripts/master.sh`; tighten the limiter if a render lands at −1.3).
- Watermark `@CalledtoServe` bottom right, soft shadow, no band. Satellite map runs to the bottom edge;
  a light veil at the top under a compact header.
- Covers: the channel's best-performing style — black background, one clean whole-Earth globe with a
  blue rim, a two-line Montserrat hook (white line, gold #F5C736 line), a small scripture pill, the
  vertical "calledtoserve" mark, all inside the middle 3:4 band (Instagram grid). 4K (2160×3840) JPG < 2 MB.
  Example: `jonah/src/ThumbnailGlobe.tsx`. Top performer: "9 months pregnant. 150 km. on foot." (7.7K views).
- Honesty on screen: scripture vs tradition, "probably", "the text doesn't say", distances measured on our map.

## Projects

| Folder | Video | Status |
| --- | --- | --- |
| `every-christian-church/` | Every Christian Church in 2,000 Years | done |
| `christianity-across-the-map/` | Part 1: How Christianity Moved Across the Map | uploaded |
| `twelve-apostles/` | Part 2: Where the 12 Apostles Went | done (final, covers, PUBLISH.md) |
| `jonah/` | Jonah: Sent East, Ran West | **v3 approved; final 1080×1920 NOT rendered yet** (waits for the user's "render"); covers + PUBLISH.md done |
| `paul/` | **Part 3: Paul: One Man. 14,000 km.** | **final rendered** (`paul/out/paul.mp4`, 2:43, −15.0 LUFS, −1.4 dBTP); covers + PUBLISH.md done; see `paul/README.md` |

### Jonah state
- Approved cut = commit `85a2825` (v3, 63.0 s). The underwater 3D insert was tried and reverted
  (commit `6acf62a`, reverted in `7f61fa9`); the user preferred v3.
- To render the final: `cd jonah && npx remotion render Jonah out/raw.mp4 --codec=h264 --crf=17 && bash scripts/master.sh out/raw.mp4 out/jonah.mp4`
  (set the browser env first, see Environment). Check true peak ≤ −1.5.
- Covers: `jonah/out/thumbnail-4k-globe-youtube.jpg` (Sent east. / Ran west.) and `…-question-youtube.jpg`.
  `out/` is git-ignored: regenerate with `npx remotion still ThumbnailGlobe out/thumbnail-4k-globe.png --scale=2`.

## Engine (reuse for Paul: copy `jonah/` as the starting point)

- Remotion 4.0.547 + Three.js (`@remotion/three`). Satellite globe (NASA Blue Marble, WebGL), flags fitted to
  countries, 3D country "lift" on arrival, label pills with collision check, cards, header.
- `src/data.ts` beats (`view`, `arcs`, `dashed`, `journey`, `pop`, `lit`, `hold`), `src/timeline.ts`
  narration-driven timing + smooth Hermite camera (max radius 5600 = sharpest the satellite texture allows),
  `src/story.ts` per-frame positions (ship/fish/Jonah, live "km from" counter), `src/components/StoryOverlays.tsx`
  (top-down ship + wake, storm clouds/rain/lightning, splash rings, fish shadow, day/night).
- 3D shots: `src/StormTest.tsx` + `src/storm/` (ocean, sky, ship with lanterns and spray, rain, lightning) —
  cut into the video as an insert (`STORM_IN/OUT`). Underwater test: `src/FishTest.tsx` + `src/deep/`.
- Intro: cloud-dive hook with a gold-bordered hook card. Outro with CTA pill.
- Audio: score synthesised by `audio/compose.py` (mirrors timeline slots; re-run after timing changes);
  SFX made with earshot (`~/earshot/.venv/bin/earshot make ...`); narration `audio/split_vo.py` →
  `audio/level_vo.py`; `scripts/master.sh`.

## Environment (cloud container; may need reinstalling in a new session)

- Browser: `export REMOTION_BROWSER_EXECUTABLE=/opt/pw-browsers/chromium_headless_shell`
- Python venvs: `~/.audio-venv` (numpy scipy pillow), `~/earshot/.venv` (earshot, soundfile),
  `~/.shorts-skill` (openai-whisper: `whisper take.wav --model small --language en --word_timestamps True --output_format json`).
  If missing, re-run `scripts/setup-video-tools.sh` (repo root) and recreate venvs.
- `npm i` inside each project. jsdelivr is blocked; npm registry works (`npm pack flag-icons` for flags).

## Part 3: Paul — the plan under discussion

**Length ~2:45 (Shorts allow 3 min), a hook/cliffhanger every 10–15 s.** Title idea
"Paul: One Man. 14,000 km." Cover: "ONE MAN." / "14,000 KM." · pill "ACTS 9–28".

Measured on our map (straight legs between the towns Acts names; real roads longer → "more than 14,000 km"):

| Leg | Acts | km |
| --- | --- | --- |
| Damascus road | 9 | 216 |
| Back to Jerusalem, Tarsus, Antioch | 9, 11 | 933 |
| 1st journey | 13–14 | 1,975 |
| 2nd journey | 15–18 | 3,669 |
| 3rd journey | 18–21 | 4,238 |
| Voyage to Rome | 27–28 | 3,056 |
| **Total** | | **14,087** |

Stops and coordinates used (lon, lat): Jerusalem 35.23,31.78 · Damascus 36.29,33.51 · Tarsus 34.89,36.92 ·
Antioch 36.16,36.20 · Seleucia 35.93,36.12 · Salamis 33.90,35.18 · Paphos 32.41,34.76 · Perga 30.85,36.96 ·
Pisidian Antioch 31.19,38.31 · Iconium 32.49,37.87 · Lystra 32.36,37.58 · Derbe 33.36,37.35 ·
Attalia 30.70,36.88 · Troas 26.16,39.75 · Neapolis 24.41,40.94 · Philippi 24.29,41.01 ·
Thessalonica 22.94,40.64 · Berea 22.20,40.52 · Athens 23.73,37.98 · Corinth 22.88,37.91 ·
Cenchreae 22.99,37.88 · Ephesus 27.34,37.94 · Caesarea 34.89,32.50 · Galatia 32.85,39.93 ·
Assos 26.34,39.49 · Mitylene 26.55,39.11 · Miletus 27.28,37.53 · Cos 27.29,36.89 · Rhodes 28.22,36.44 ·
Patara 29.32,36.26 · Tyre 35.20,33.27 · Ptolemais 35.07,32.92 · Sidon 35.37,33.56 · Myra 29.98,36.26 ·
Cnidus 27.37,36.69 · Fair Havens 24.80,34.93 · Malta 14.40,35.95 · Syracuse 15.29,37.08 ·
Rhegium 15.65,38.11 · Puteoli 14.12,40.82 · Rome 12.48,41.89.
Routes: j1 Antioch→Seleucia→Salamis→Paphos→Perga→Pisidian Antioch→Iconium→Lystra→Derbe→(back)→Attalia→Antioch;
j2 Antioch→Tarsus→Derbe→Lystra→Iconium→Pisidian Antioch→Troas→Neapolis→Philippi→Thessalonica→Berea→Athens→Corinth→Cenchreae→Ephesus→Caesarea→Jerusalem→Antioch;
j3 Antioch→Galatia/Phrygia→Ephesus→Macedonia→Corinth→(back)→Troas→Assos→Mitylene→Miletus→Cos→Rhodes→Patara→Tyre→Ptolemais→Caesarea→Jerusalem;
Rome Caesarea→Sidon→Myra→Cnidus→Fair Havens→(storm)→Malta→Syracuse→Rhegium→Puteoli→Rome.

Beat sheet proposed (each ends on a cliffhanger line):
0:00 cold open "Five times whipped. Three times shipwrecked. Once stoned and left for dead… This is Paul." (2 Cor 11:24–25)
· 0:08 the hunter (Acts 7:58, 9:1–2) · 0:20 Damascus road, white flash, blind 3 days (9:3–9)
· 0:32 lowered over the wall in a basket (9:23–25), Antioch "first called Christians" (11:26)
· 0:44 1st journey, Lystra: called a god then stoned, "LEFT FOR DEAD" (14:12–19)
· 0:58 2nd journey, vision "Come over to Macedonia" → route leaps into Europe (16:6–10)
· 1:10 Philippi: beaten, singing at midnight, earthquake (16:22–34) · 1:22 Athens "unknown god" (17:23), Corinth 18 months (18:11)
· 1:34 Ephesus 3 years, riot of 25,000 in the theatre (19:28–34) · 1:46 Jerusalem arrest: 40 men's vow, 470 soldiers (23:12–23)
· 1:58 voyage, 276 aboard, 14-day storm (27:20–37) → 3D storm · 2:12 shipwreck on Malta (new 3D), viper (27:41–28:6)
· 2:24 Rome, house arrest, "without hindrance" (28:30–31), counter lands on 14,087 km
· 2:38 outro "One man. 14,000 km. 13 letters: almost half the New Testament. What would you travel 14,000 km for?"
HUD ideas: live KM TRAVELLED counter; a SCARS tally (whipped / beaten / stoned / shipwrecked); journeys colour-coded.

**Open questions for the user (asked, not yet answered):**
1. Length ~2:45 with this beat list — confirm?
2. Cold open "Five times whipped…" or start on "He hunted Christians"?
3. SCARS tally in the HUD — in or out?
**Script written: `paul/SCRIPT.md`** (~375 words, 3 chunks, beat sheet with sources and HUD cues). The answers
arrived blank, so it uses the plan's defaults (yes / "Five times whipped" / SCARS in) with a drop-in
alternative opening. Answers confirmed in the next session and the script rewritten to them (cold open line, SCARS row
beside KM, theatre "built for 25,000", Malta "at least four", grain-ship 3D, letters CTA). Next: user records the takes, then copy `jonah/` to `paul/` and build.

## Paul state (build)

- Built from the user's one-take ElevenLabs WAV (2:32) and two Google Flow Music tracks. Lines keep
  their place in the take (`src/timeline.ts` `PAD` adds breaths); whispers lifted in `audio/level_vo.py`.
- Music: Reverent (0:00, -13 dB under voice) → 2.5 s crossfade on "Next stop: Rome" → Storm and
  Resolution at +4.46 s offset (swell on "Rome, at last", resolution on "One man"; verified by
  cross-correlation). Measured route total: 14,090 km.
- Preview: `paul/out/paul-preview-540x960.mp4` (-15.0 LUFS, -1.4 dBTP). Final:
  `cd paul && npx remotion render Paul out/raw.mp4 --codec=h264 --crf=17 && bash scripts/master.sh out/raw.mp4 out/paul.mp4`
  (the half-res render took ~21 min on 4 cores; the final will take longer).
- Route look (approved): walked legs = stitched dashes along Roman roads/passes, sea legs = smooth line + foam V,
  lantern glow at the head, flags at 26%. KM counter measures along roads: 15,658 km ("over 14,000").
- Final: `paul/out/paul.mp4`; covers `paul/out/thumbnail-4k-globe{,-scars}-youtube.jpg`; `paul/PUBLISH.md`.
  `out/` is git-ignored: re-render with the commands in `paul/README.md`.

## Paul 16:9 (YouTube) — done

- Same project, `REMOTION_FORMAT=wide` (see `paul/README.md`). Delivered: `paul/out/paul-wide-4k.mp4`
  (3840×2160 Lanczos upscale of the 1080p master, 18 Mb/s, bt709, 336 MiB), `paul-wide-1080p-share.mp4`
  (20 Mb/s), thumbnail `paul/out/thumbnail-16x9-youtube.jpg`. Full 1080p master: `paul-wide-1080p.mp4` (540 MiB).
- The file-send limit in these sessions moved from 500 to 400 MiB: keep deliverables under ~380 MiB.

## Paul Telugu audio track — done

- Script `paul/SCRIPT-te.md` (sized to the English line slots). Takes split with
  `audio/place_vo_te.py A.wav B.wav C.wav --cuts ...` (auto breaks picked wrong pauses in 5 lines;
  verify each line with a phonetic Whisper pass, `--language hi`, then fix with --cuts).
- Mix: `REMOTION_LANG=te npx remotion render Paul out/te-raw.wav --codec=wav` (~25 min),
  `bash scripts/master-audio.sh out/te-raw.wav out/paul-telugu-audio.m4a` (−15.0 LUFS, −1.4 dBTP,
  162.80 s = the video). Also `out/paul-wide-4k-telugu.mp4` (video copied, Telugu audio).
