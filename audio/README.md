# Narration master — "Israel's Enemies Wrote These — And Israel Wrote Back"

Source: 6 ElevenLabs v4 WAVs (Nishant), placed in `audio/source/` (gitignored). All editing is lossless.

## Rebuild

```bash
# 1. word timestamps per source file (faster-whisper small.en), then re-check silent-looking gaps
python transcribe.py audio/source tx/            # scratch tool, writes tx/<name>.json
python -I audio/tools/patch_gaps.py audio/source tx/

# 2. trim 03, stitch, align script, stone-room FX on ancient quotes -> premaster_float.wav + build_info.json
JOIN_SILENCE='[null, 0.75, 1.4, 0.75, 0.75]' \
  python -I audio/tools/build_master.py audio/source tx/ docs/script-written-by-the-enemy.md audio/master

# 3. -14 LUFS / -1.5 dBTP master, 48 kHz 24-bit
python -I audio/tools/master_loudness.py audio/master/premaster_float.wav audio/master/written-by-the-enemy_master_48k24.wav

# 4. Remotion timeline (30 fps)
python -I audio/tools/make_timeline.py docs/script-written-by-the-enemy.md audio/master/build_info.json audio/master 30
```

## Outputs (`audio/master/`)

| File | What |
|---|---|
| `written-by-the-enemy_master_48k24.wav` / `.flac` | final master (gitignored; FLAC is bit-identical PCM) |
| `timeline.json` | chapters, Evidence Meter pop-ups, scripture callouts, quote cues — seconds, timecode, frame |
| `cue_sheet.md` | the same, as tables |
| `youtube_chapters.txt` | paste into the YouTube description |
| `audit_diff.json` | script-vs-audio word differences (only number formatting) |
| `build_info.json` | trim/join decisions, FX spans, loudness stats, master-timeline word timestamps |

## Decisions

- **Trim 03** at 368.255 s (the silence between "green." 367.70 and "The" 368.32; -84 dBFS), zero-crossing + 8 ms fade.
- **Joins (total speech-to-speech silence):** 01→02 butt (0.34 s, mid-sentence); 02→03 0.75 s; 03→04 1.4 s
  (the only chapter break); 04→05 0.75 s; 05→06 0.75 s — file 06 opens on the Pilate inscription, which the
  script sets off with `[pause]`, so a 0.19 s butt join rushed into the quote.
- **Stone-room FX** on 14 ancient-source quotes: EQ (-3 dB @ 2.8 kHz Q0.8, -2 dB shelf @ 7 kHz), synthetic
  stone-room IR (RT60 0.95 s), 18 % wet, 40 ms ramps. The 1954 WSJ ad is a modern source: dry.
- **Loudness:** 3:1 compressor at -26 dB, exact linear gain, 4× oversampled lookahead true-peak limiter
  (>3 dB reduction 0.7 % of the time). ffmpeg loudnorm couldn't stay linear here and landed at -14.4.
