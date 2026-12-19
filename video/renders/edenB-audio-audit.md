# Eden B (Lost in the Bible #2): first audio audit

Run on 2026-12-19 against the current mix: the patched scene-clamped SFX engine, the old per-clip volumes, no
sidechain ducking, and the old master chain. Command: `tools/audio_audit.py STEMDIR`. The stems came from
`EdenBReel --props '{"stems":"voice|music|sfx|sfxbed|all"}'` and the cue sheet from `tools/cuesheet.mjs`.

**Result: FAIL, 23 issues. All are voice masking. Scene bleed, silent drops and loudness/true peak pass.**

```
AUDIO AUDIT  /tmp/claude-0/s/172118526523/scratchpad/ebaudit/master.wav
  master: -14.54 LUFS, -1.93 dBTP   (speech gate -32.5 dBFS, 44 clips, 11 cuts, 3 drops)

[FAIL] 1 VOICE MASKING  (23)
   0:01.70-0:02.00  +4.9 dB over (continuous bed > voice-10 dB)  voice -30.0 / sfx -35.0 dBFS  <- garden-river, reverse-suck-drop, sparkle-reveal
   0:02.00-0:02.30  +7.7 dB over (continuous bed > voice-10 dB)  voice -32.4 / sfx -34.6 dBFS  <- garden-river, reverse-suck-drop, sparkle-reveal
   0:03.00-0:03.90  +5.3 dB over (sfx > voice-6 dB)  voice -29.3 / sfx -20.9 dBFS  <- garden-river, impact-sub-boom, reverse-suck-drop, sparkle-reveal
   0:11.50-0:12.10  +4.7 dB over (sfx > voice-6 dB)  voice -27.8 / sfx -24.4 dBFS  <- radar-sweep
   0:12.00-0:12.30  +2.4 dB over (sfx > voice-6 dB)  voice -30.7 / sfx -34.3 dBFS  <- radar-sweep
   0:16.20-0:17.10  +3.7 dB over (sfx > voice-6 dB)  voice -22.6 / sfx -25.0 dBFS  <- angel-wings, flaming-sword
   0:21.50-0:21.80  +4.8 dB over (continuous bed > voice-10 dB)  voice -32.3 / sfx -37.4 dBFS  <- comet-streak, flood-surge
   0:34.80-0:35.20  +9.9 dB over (sfx > voice-6 dB)  voice -25.9 / sfx -22.0 dBFS  <- comet-streak, impact-sub-boom
   0:38.50-0:38.80  +0.6 dB over (continuous bed > voice-10 dB)  voice -26.9 / sfx -32.4 dBFS  <- garden-river, impact-sub-boom, number-stamp
   0:41.70-0:42.00  +0.9 dB over (sfx > voice-6 dB)  voice -24.8 / sfx -29.9 dBFS  <- bubble-pop
   0:44.70-0:45.00  +0.2 dB over (continuous bed > voice-10 dB)  voice -22.7 / sfx -32.6 dBFS  <- choir-swell
   0:45.10-0:45.40  +1.5 dB over (continuous bed > voice-10 dB)  voice -22.4 / sfx -30.9 dBFS  <- choir-swell
   0:45.40-0:45.70  +4.1 dB over (continuous bed > voice-10 dB)  voice -25.4 / sfx -30.4 dBFS  <- choir-swell, heaven-doors
   0:45.80-0:46.40  +1.3 dB over (sfx > voice-6 dB)  voice -18.9 / sfx -23.6 dBFS  <- choir-swell, heaven-doors
   0:46.30-0:46.60  +0.8 dB over (sfx > voice-6 dB)  voice -18.7 / sfx -23.9 dBFS  <- choir-swell, heaven-doors
   0:46.50-0:47.50  +4.9 dB over (sfx > voice-6 dB)  voice -22.4 / sfx -23.1 dBFS  <- choir-swell, heaven-doors
   0:47.50-0:47.80  +0.9 dB over (sfx > voice-6 dB)  voice -18.6 / sfx -23.7 dBFS  <- choir-swell, heaven-doors
   0:47.80-0:48.30  +5.2 dB over (continuous bed > voice-10 dB)  voice -26.3 / sfx -27.9 dBFS  <- choir-swell, heaven-doors
   0:48.50-0:48.80  +1.2 dB over (continuous bed > voice-10 dB)  voice -21.7 / sfx -30.3 dBFS  <- choir-swell
   0:49.10-0:49.50  +4.8 dB over (continuous bed > voice-10 dB)  voice -25.2 / sfx -30.3 dBFS  <- choir-swell, heaven-doors
   0:50.50-0:50.90  +10.8 dB over (continuous bed > voice-10 dB)  voice -32.0 / sfx -30.9 dBFS  <- choir-swell, heaven-doors, sparkle-reveal
   0:50.80-0:51.10  +0.4 dB over (continuous bed > voice-10 dB)  voice -20.5 / sfx -28.2 dBFS  <- choir-swell
   0:54.20-0:54.50  +2.8 dB over (sfx > voice-6 dB)  voice -31.7 / sfx -34.9 dBFS  <- bubble-pop, stone-tile-rise

[pass] 2 SCENE BLEED

[pass] 3 SILENT DROPS

[pass] 4 LOUDNESS / TRUE PEAK

FAIL (23 issues)
```

## What it means

| When | Problem | Fix under the new standard |
| --- | --- | --- |
| 0:01.7–0:03.9 (hook) | River bed, sparkle and suck-drop under "Eden was never found"; the boom lands +5 dB over the voice − 6 dB limit | Bed at −18 dB, whooshes at −13 dB, boom at −9 dB; move the boom off the word |
| 0:11.5–0:12.3 | Radar sweep under "vanished" | It is a whoosh, so −13 dB and a cap of ~1 s |
| 0:16.2–0:17.1 | Angel wings plus fire under the Genesis 3:24 line | Fire is a bed (−18 dB); wings are a whoosh (−13 dB) |
| 0:21.5–0:21.8 | Flood surge under "under the sea" | Bed at −18 to −20 dB, plus the −3 dB sidechain duck |
| 0:34.8–0:35.2 | Sub boom on "strangest", 9.9 dB too loud | Hit at −10 dB, placed in the pause before the word |
| 0:44.7–0:51.1 | Choir swell and heaven doors under the whole reveal (the worst stretch) | Choir is a bed (−18 dB, ducked); doors are a whoosh (−13 dB) |
| 0:41.7, 0:54.2 | Bubble pops and tile-rise on spoken words | Hits at −9 dB, on gaps between words |

### What the tool itself got wrong and was fixed
- **Frame rounding:** its first run flagged 4 false "bleed" tails. Remotion starts each clip on a 33 ms frame, so a clip can begin up to ~17 ms before the time in the cue sheet. The audit now allows one frame.
- **Speech gate:** the first gate counted word tails at −37 dBFS as speech. "Speaking" now means within 15 dB of loud speech (`--gate`).
- **Real bug found:** the cue sheet showed the hook's river bed was muted from 0 to 4.09 s, a regression from the earlier no-lead-in change. Beds are now assigned to the scene by their start time.

### Pipeline test on the same stems
`tools/mix_stems.py` (voice levelled to −16 LUFS, sidechain ducking, master) produced:
- music ducked −7.0 dB and beds −3.0 dB under speech
- master at −14.50 LUFS and −1.39 dBTP

The audit then showed 15 masking issues, so ducking alone is not enough: the SFX gains must move to the role tiers. `tools/mux_final.py` refused to mux the failing mix.

## Conversion to the new standard: PASS

Eden B's sound now runs on `planMix` cues. It uses the −20 LUFS `public/sfx/lufs20` assets, a −16 LUFS voice
(`public/edenB/vo16.wav`), `<MixAudio>` stems and `tools/mix_stems.py --music-rel -14`.

| Round | Change | Audit |
| --- | --- | --- |
| 1 | Role tiers and ducking | 11 masking failures, all hits; every bed passes |
| 2 | Long booms capped; pops and stamps moved off their words | 9 |
| 3 | Masking measured over voiced slices only; a 0.3 s window counted a word tail as speech and judged a hit in the pause against it | 4 (real overlaps) |
| 4 | Hits placed by the real voice energy (Whisper word ends run early); the hook boom moved into the silent pause after "Garden of Eden," (1.88–2.19 s) | 1 |
| 5 | Hook boom anchored at the start of that silence so its 220 ms build stays inside it | **PASS** |

Final master: −14.50 LUFS, −2.44 dBTP. Music is ducked 7.0 dB and beds 3.0 dB under speech. There is no bleed at any cut, and all three drops are silent.
