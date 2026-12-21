---
name: reel-audio-mix
description: The calledtoserve reel audio standard. Use for every reel's sound - placing ElevenLabs SFX, setting SFX volumes, fades and ducking, mixing voice/music/SFX, mastering, and before making any final MP4. Covers SFX pre-normalisation (-20 LUFS), role gain tiers vs -16 LUFS narration, hard scene clamping, sidechain-ducked stem mixing, the -14.5 LUFS / -1 dBTP master, and the mandatory tools/audio_audit.py gate.
---

# reel-audio-mix

No guessing volumes. Every level comes from a rule, and every final MP4 passes a measured audit.
The rules are also in the repo's `CLAUDE.md`, and `src/lib/sfxMix.ts` enforces them in code.

## Setup (once per container)

```bash
uv pip install --python /home/user/tools/tts-venv/bin/python -r requirements-audio.txt   # from video/
PY=/home/user/tools/tts-venv/bin/python
```

## The 4 rules

1. **Pre-normalise SFX.** Never use a raw ElevenLabs clip.
   - Run `$PY tools/sfx_prenorm.py <name ...>`. It writes `public/sfx/lufs20/<name>.wav` and records `meta.json` (`peak_ms`, `dur_ms`, `role`).
   - Every asset comes out at −20 LUFS integrated with a −1 dBFS ceiling.
   - Beds also get a pedalboard 120 Hz high-pass and 6 kHz low-pass.
   - Roles are guessed from the name; force one with `--role bed|whoosh|hit`.
2. **Role tiers,** in dB below the −16 LUFS voice. Set `db` on a cue only within its role's range; `planMix` throws otherwise.

   | Role | Covers | Range | Default |
   | --- | --- | --- | --- |
   | `hit` | impacts, ticks, pops, stamps (< 0.8 s) | −8 to −10 | −9 |
   | `whoosh` | swooshes, comets, risers (0.5–1.2 s) | −12 to −14 | −13 |
   | `bed` | fire, water, wind, flood, choir, drones | −16 to −20 | −18 |
3. **Hard scene clamping.** `planMix({cues, meta, cuts, drops, durationMs})` handles this:
   - Each clip is assigned to the scene its cue time falls in.
   - It ends `GUARD_MS` (100 ms) before the next cut or silent drop.
   - Any clip that gets shortened takes a 0.3–0.6 s fade-out.
   - Nothing sounds before its scene's cut.
   - A cue placed inside a silent drop throws.
4. **Stems, ducking and master.**
   - The composition takes `stems: Stem` and renders `voice`, `music`, `sfxbed` and `sfxhit`; `<MixAudio>` handles this.
   - `tools/mix_stems.py` levels the voice to −16 LUFS and the music to −28 LUFS before the duck (`--music-rel -12`).
   - It sidechain-ducks the music by about 7 dB under the voice (350 ms release) and the beds by about 3 dB.
   - It then masters through compressor → gain → 4× oversampled limiter to −14.5 LUFS and ≤ −1.0 dBTP, with a 0.5 s final fade.

## Reel wiring (new reels)

```ts
import meta from '../../public/sfx/lufs20/meta.json';
import {planMix, cueSheet, Cue, Stem} from '../lib/sfxMix';
import {MixAudio} from '../components/MixAudio';

const CUTS = [at('Genesis') - 150, 18000, /* ... every scene cut, ms */];
const DROPS: [number, number][] = [[10580, 10960]];          // music stop-downs from tools/music_cut.py
const CUES: Cue[] = [
  {n: 'pin-drop-tick', at: at('split') + 120},               // hit, -9 dB by default
  {n: 'flood-surge', at: at('sea') + 800, db: -19},          // bed, inside -16..-20
  {n: 'garden-river', at: at('spring'), anchor: 'start'},
];
export const CLIPS = planMix({cues: CUES, meta, cuts: CUTS, drops: DROPS, durationMs: DURATION_MS});
export const AUDIO_CUES = cueSheet(CLIPS, CUTS, DROPS, DURATION_MS);   // read by tools/cuesheet.mjs
// in the component: <MixAudio clips={CLIPS} stem={stems} voice="reel/vo.wav" music="music/reel-bed.wav" />
```

Keep the reel file's import-time code free of side effects, because `tools/cuesheet.mjs` imports it in Node.

## Final render (in order, one render at a time)

1. Run the test stills (visual QA, `REEL_QA_CHECKLIST.md`).
2. Run `tools/render_stems.sh <Comp> src/<reel>/<Reel>.tsx <STEMDIR>`. It renders the 4 stems, writes `cues.json`, mixes and masters, then audits.
3. Fix every audit failure and repeat step 2 until it prints PASS.
4. Render the video: `npx remotion render <Comp> <STEMDIR>/video.mp4 --muted --crf=18 --browser-executable=...`
5. Run `$PY tools/mux_final.py <STEMDIR>/video.mp4 <STEMDIR> renders/<reel>.mp4`.
   - It re-audits first, encodes with x264 CRF 24 and AAC 192k, then re-audits the MP4's own audio.
   - It refuses to write an MP4 on any failure.

## What the audit fails on (`tools/audio_audit.py STEMDIR`)

| Check | Fails when |
| --- | --- |
| Voice masking | In a 0.3 s window with at least 0.15 s of speech, sfx is louder than voice − 10 dB (beds; judged on `sfx_bed.wav` when present) or voice − 6 dB (hits and whooshes). Both are measured over the voiced 20 ms slices only, so a hit in a real pause passes and a hit on a syllable fails. |
| Scene bleed | A clip spans a cut; SFX is above −45 dBFS more than 0.1 s past a clip's `end_s`; or SFX is above −45 dBFS in the last 50 ms before a cut. |
| Silent drops | Music or SFX is above −45 dBFS inside a drop window. |
| Loudness | The master is outside −14.5 ± 0.5 LUFS, or its true peak is above −1.0 dBTP. |

Every failure prints its time range, levels and the clips involved. `STEMDIR/audit.json` keeps the full report.

## Fixing failures

- **Masking:** lower that cue's `db` within its tier, move the cue off the spoken word, or cap its length.
  - Put hits in **measured** silence, not Whisper's word gaps. Word end times run 50–150 ms early; read the voice stem in 20 ms slices to find the real gap.
  - Allow for the asset's build-up (`peak_ms` in `meta.json`). For a 220 ms build, anchor it with `anchor: 'start'` at the start of the silence so the peak lands inside it.
  - A gap shorter than the build-up needs an instant-attack hit instead (pin-drop-tick, 5 ms).
  - Never raise the voice above −16 LUFS to win.
- **Bleed:** add the missing cut to `CUTS`, add `cap` or `endAt`, or re-anchor a bed with `anchor: 'start'`.
- **Drop:** a cue sits too close to the drop; move it, or fix the music cut so the drop is truly silent.
- **Loudness or true peak:** re-run `mix_stems.py`; it iterates gain and ceiling. The WAV master starts at −2.0 dBTP, because AAC adds inter-sample overs. That was about 1 dB in Part 4, but 2.1 dB for the Christmas reel's fireworks. When the encoded MP4 fails only on true peak, `mux_final.py` re-masters the WAV lower by the measured overshoot plus 0.3 dB (`mix_stems.py --master-only --tp-wav X`), then re-encodes and re-audits, up to 3 attempts.
