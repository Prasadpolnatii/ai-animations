# Big Ben: This Sound Has Hidden Words

A 9:16 Short (1080×1920, 30 fps, about 45 s) for @CalledtoServe. It opens on something everybody
knows, the chime of Big Ben, and reveals the prayer hidden in it. 3D in Blender (Cycles), titles and
sound in Remotion.

**Status:** shot 1 (the 4-second hook) is built as a 540×960 preview. Shots 2 to 7 are planned below.

## Storyboard and narration

| # | Time | Picture | Narration |
| --- | --- | --- | --- |
| 1 | 0–4 s | Macro on the wet minute hand, pull back to the whole dial, 20 seconds before ten | This sound… has hidden words. |
| 2 | 4–10 s | Tower, bridge, traffic lights in the rain | You've heard it in films. On doorbells. Maybe at your school. |
| 3 | 10–16 s | Through the glass, into the gears | But inside this tower, on a wall, there's a plaque. |
| 4 | 16–28 s | The bells swing; each word lights up on its note | All through this hour. Lord be my guide. That by Thy power. No foot shall slide. |
| 5 | 28–35 s | The words become old Bible print | It's a prayer. It echoes Psalm 37: "None of his steps shall slide." |
| 6 | 35–41 s | Lit windows of Parliament below, the clock above | Below, they argue. Above, a prayer rings out. |
| 7 | 41–45 s | The hand lands on 12, the first deep stroke | Next time you hear it… sing it. |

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

## Build

```bash
python3.13 -m venv ~/.blender-venv && ~/.blender-venv/bin/pip install bpy==5.3.1 numpy scipy soundfile
export PYTHON=~/.blender-venv/bin/python
export REMOTION_BROWSER_EXECUTABLE=/opt/pw-browsers/chromium_headless_shell
npm i

$PYTHON audio/bells.py && $PYTHON audio/voice.py                 # bells, rain, narration
bash scripts/render_shot.sh shot01 out/shot01                    # 540×960 frames; re-run to resume
bash scripts/grade.sh out/shot01 public/shots/shot01.mp4         # bloom, haze, vignette, grain
npx remotion render Hook out/hook-raw.mp4 --scale=0.5
bash scripts/master.sh out/hook-raw.mp4 out/hook-preview.mp4     # -15 LUFS, at most -1.5 dBTP
```

Full size: add `--width 1080 --height 1920` to `render_shot.sh` and drop `--scale=0.5`.

| What | Where |
| --- | --- |
| Tower model and materials (reused by every shot) | `blender/tower.py` |
| Shot 1 camera, light, rain | `blender/shot01.py` |
| Bells, rain, clockwork (all synthesised) | `audio/bells.py` |
| Narration cuts | `audio/voice.py`, takes in `audio/takes/` |
| Titles, timing | `src/scenes/Hook.tsx`, `src/timeline.ts` |

## Credits

Narration: ElevenLabs (voice "Adrian"). Fonts: Montserrat, Oswald, Uncial Antiqua (SIL OFL). Model,
bells and rain are original.
