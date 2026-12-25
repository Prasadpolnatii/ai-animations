# Big Ben: This Sound Has Hidden Words

A 9:16 Short (1080×1920, 30 fps, about 45 s) for @CalledtoServe. It opens on something everybody
knows, the chime of Big Ben, and reveals the prayer hidden in it. 3D in Blender (Cycles), titles and
sound in Remotion.

**Status:** finished, also in 4K (2160×3840). The 4K version is drawn on GitHub's computers: change `.github/big-ben.json` and push
(`.github/workflows/big-ben.yml`, `scripts/split.py`, `scripts/draw.sh`, `scripts/piece.sh`, `scripts/join.sh`).

## Storyboard and narration

| # | Time | Picture | Narration |
| --- | --- | --- | --- |
| 1 | 0–4 s | Macro on the wet minute hand, pull back to the whole dial, 20 seconds before ten | This sound… has hidden words. |
| 2 | 4–9.3 s | Three views cut on the narration: the city, the bridge with a bus, the tower; then a dive into the clock face | You've heard it in films. On doorbells. Maybe even at your school. |
| 3a | 9.3–12.4 s | The wheels of the clock step on against the lit dial | But inside this tower, on a wall… |
| 3b | 12.4–15 s | A lamp comes near and the plaque's lettering catches it | …there's a plaque. Listen. |
| 4 | 15–28.3 s | Hammers strike the bells; each blurred word clears on its note | (the bells alone) |
| 5 | 28.3–34.4 s | Psalm 37 by candlelight, the last words of verse 31 turn to gold | It's a prayer. It echoes Psalm 37. "None of his steps shall slide." |
| 6 | 34.4–39.5 s | Members arguing in the lit windows, then up the tower to the bells | Down below, they argue. Up above… a prayer rings out. |
| 7 | 39.5–45.6 s | The hand lands on XII with the first stroke of Big Ben; the whole prayer | Next time you hear it… sing it. |

The hour chime has sixteen notes and the prayer has sixteen words, one word to a note.

## Facts

- The chime rings **before** the hour; the first stroke of the big bell marks the hour. So the minute
  hand is short of 12 in shot 1 and lands on 12 only in shot 7.
- Words on the plaque in the clock room: "All through this hour / Lord be my guide / That by Thy
  power / No foot shall slide" ([Londonist](https://londonist.com/london/secret/big-ben-tune-lyrics-handels-messiah),
  [Wikipedia](https://en.wikipedia.org/wiki/Westminster_Quarters)). They are read as an allusion to
  Psalm 37 (KJV 37:31, "none of his steps shall slide").
- The tune dates from 1793 (Cambridge), so it is in the public domain. A link to Handel's *Messiah* is
  traditional but not proven: leave it out, or say "some say".
- The dial is a recreation from the documented design (7 m across, IV not IIII, blue ironwork,
  Latin dedication). It was modelled without photographs, so small ornament differs from the real one.
- Also simplified: the plaque's look (the words are the documented ones), Parliament's river front, and
  the clock room, which in reality is not directly behind a dial. The bells hang still and are struck by
  hammers, as in the real belfry.
- On screen the bells' line and the verse each carry their own label. "No foot shall slide" is **not** a
  Bible verse; Psalm 37:31 is the line it echoes.

## Build

```bash
python3.13 -m venv ~/.blender-venv && ~/.blender-venv/bin/pip install bpy==5.3.1 numpy scipy soundfile
export PYTHON=~/.blender-venv/bin/python
export REMOTION_BROWSER_EXECUTABLE=/opt/pw-browsers/chromium_headless_shell
npm i

$PYTHON audio/voice.py && $PYTHON audio/soundtrack.py            # narration, captions, bells, rain, music

bash scripts/render_shot.sh shot01 out/shot01                    # shot 1, frame by frame; re-run to resume
bash scripts/grade.sh out/shot01 public/shots/shot01.mp4         # bloom, haze, vignette, grain

$PYTHON blender/sky.py && bash scripts/render_plates.sh          # shots 2-7: 118 stills; re-run to resume
npx remotion render Pictures out/pictures-raw.mp4 --scale=0.5 --crf=12 --color-space=bt709   # camera moves, rain, traffic
CRF=18 bash scripts/grade.sh out/pictures-raw.mp4 public/shots/story.mp4

npx remotion render BigBen out/big-ben-raw.mp4 --scale=0.5 --color-space=bt709       # titles, captions, sound
bash scripts/master.sh out/big-ben-raw.mp4 out/big-ben-preview.mp4       # -15 LUFS, at most -1.5 dBTP
```

Full size: `--width 1080 --height 1920` for `render_shot.sh`,
`render_plates.sh public/plates --width 1296 --samples 8`, and drop `--scale=0.5`.

Shot 1 is rendered frame by frame. Shots 2 to 7 are rendered as stills (plus the moving parts: wheels,
hammers, the hand) and filmed in Remotion, which takes minutes where full frames would take hours.

| What | Where |
| --- | --- |
| Timing of every shot, bell and word | `src/score.json` (read by both the sound and the picture) |
| Tower model and materials (reused by every shot) | `blender/tower.py` |
| Shot 1 camera, light, rain | `blender/shot01.py` |
| City and Parliament, clockwork, plaque, bells, Bible page, the hour | `blender/exterior.py`, `gears.py`, `plaque.py`, `belfry.py`, `page.py`, `strike.py` |
| Bells, rain, clockwork, music (all synthesised) | `audio/bells.py`, `audio/soundtrack.py` |
| Narration cuts and captions | `audio/voice.py`, takes in `audio/takes/narrator/`, spoken by `audio/narrate.py` |
| Camera moves | `src/pictures/` |
| Titles, tiles, captions | `src/film/` |

## Credits

Narration: the channel's narrator, Chatterbox's built-in voice. Fonts: Montserrat, Oswald, Uncial Antiqua, IM Fell English (SIL OFL). Models,
bells, music and rain are original. Bible text: King James Version.
