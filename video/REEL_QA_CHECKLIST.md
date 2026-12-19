# Reel QA checklist (lessons from earlier reels)

Run through this before every final render. Each item comes from a real miss in an earlier reel.

## Geography (map reels)

- [ ] **Every dot, pin and callout sits on its real coordinate.** Never push a geo marker off its point to make room
      for art (letters reel, 0:36: the Colossae/Laodicea swap was moved up 330 px, which put "Colossae" over the
      Balkans and "Laodicea" over the Black Sea). If the art is in the way, move the art or the camera, or draw the
      idea as an abstract diagram with no map dots.
- [ ] **The same place looks the same every time it appears.** Re-check a city's second appearance against its first
      (letters reel: Philippi at 0:14 was right; the "Philippi · home" pointer at 0:33 read as central Greece).
- [ ] **A route's starting point means something to viewers.** If a route starts somewhere, that place must be
      historically right (and labelled "tradition" when it is only tradition); if the origin is unknown or debated,
      start the line off-screen instead of at a city-looking point (letters reel: Tychicus's line seemed to start
      at Corinth).
- [ ] Check close-up shots at full size: a camera that is wider than intended can make a correct anchor look wrong.

## Text and captions

- [ ] **Hyphenated words in captions:** after fixing Whisper tokens, merge pieces like "twenty-" + "seven" into one
      token, so captions don't show "twenty- seven".
- [ ] **Big slams never overlap the caption line** (captions sit at y ≈ 1250–1320): keep slams above y ≈ 1150
      (letters reel, 0:08: the red PAUL slam touched the yellow "Paul" caption).
- [ ] Every tag and label stays on one line (whiteSpace: nowrap).

## Safe zones (Reels / Shorts)

- [ ] **Right edge:** the Like / Comment / Share buttons cover roughly x > 900, y 900–1700. Keep faces, hands and
      labels out of that box (letters reel: Epaphroditus at 0:32–0:34 stood partly under the buttons).
- [ ] Bottom: the caption and username area covers y > 1650. Top: keep titles below y ≈ 160.
- [ ] **Watermark contrast:** @calledtoserve must stay readable over bright desert and sand. Use a darker drop shadow
      or a soft dark backing.

## Sound

- [ ] A sound tied to something on screen (a ship, a horse, a beam) must not outlast it: cap its length and fade it
      (letters reel: a 10 s sea clip ran on for ~8 s after the ship left; fixed with a length cap).
- [ ] Loud risers and booms under the first spoken words: keep the voice on top (Thomas reel hook).

## Facts

- [ ] Scripture vs tradition is labelled on screen (TRADITION / verse tags) wherever tradition is used.
- [ ] Hedges in the script ("most likely", "tradition says", "carry one name") survive into titles and captions.
- [ ] Counts that viewers can argue about (e.g. "the 12 apostles": Judas → Matthias, plus Paul) are decided and
      shown explicitly before the script is written.
- [ ] **Audio audit passes** (mandatory, like the test stills): `tools/render_stems.sh` → `tools/audio_audit.py STEMDIR`
      prints PASS, and the final MP4 is made only by `tools/mux_final.py`. Rules: `CLAUDE.md` → "Audio mixing rules",
      workflow: `.claude/skills/reel-audio-mix/SKILL.md`.
