# Background music drop folder

Drop replacement music here, one file per section, named after the cut id:

| File | Section |
|---|---|
| `proof.wav` | Proof (cold open + chapter 1 opening) |
| `b1.wav` | Chapters 2–5 |
| `b2.wav` | Chapters 6–9 |
| `b3.wav` | Chapters 10–14 + outro |

Any format ffmpeg reads works (`.wav`, `.flac`, `.mp3`, `.m4a`, `.ogg`).

Then, from `video/`, run:

    python3 tools/make_proof_audio.py ../audio/master/written-by-the-enemy_master_48k24.wav out/v2/b1audio src/v2/cuts/b1.json --bgm ../audio/bgm [--bgm-level -18]

What the script does with the track:

- Resamples it to 48 kHz stereo and loops it with a 2 s crossfade (or trims it) to the section length.
- Fades it in over 2 s and out over 3 s.
- Ducks it about 9 dB under the narration.
- Sets it at `--bgm-level` LU relative to the voice (default −18).
- Re-normalises the full mix to −14.0 LUFS with a −1.5 dBTP ceiling.

Remux the result with `-c:v copy`, so the video is never re-rendered.

Without `--bgm`, the mix is narration + sound effects only. Large audio stays out of git (see `.gitignore`).
