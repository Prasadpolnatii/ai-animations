"""Swap the test voice for your own narration (e.g. ElevenLabs), then re-time everything.

1. Export one file per beat, named by beat id: c0_01.mp3, c1_01.mp3, ... (see ELEVENLABS_SCRIPT.md).
   wav / mp3 / m4a all work. Put them in one folder.
2. python scripts/import_vo_episode.py <folder>
     -> public/vo/ep/<id>.wav (48 kHz mono, edge silence trimmed)
3. Re-time the whole film to the new voice:
     node scripts/align_words.mjs <tmp_dir>        # word timings (whisper.cpp)
     python scripts/build_episode_timeline.py      # beat starts / chapter lengths
     python scripts/build_timeline.py              # cold-open timing
     python scripts/build_score_episode.py         # music re-fitted + ducked
"""
import json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
if len(sys.argv) < 2:
    raise SystemExit(__doc__)
src = pathlib.Path(sys.argv[1])
ep = json.loads((ROOT / "scripts/episode.json").read_text())
out = ROOT / "public/vo/ep"
out.mkdir(parents=True, exist_ok=True)
missing = []
for ch in ep["chapters"]:
    for b in ch["beats"]:
        f = next((src / f"{b['id']}.{e}" for e in ("wav", "mp3", "m4a", "flac") if (src / f"{b['id']}.{e}").exists()), None)
        if not f:
            missing.append(b["id"])
            continue
        trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.12,areverse"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(f), "-af", trim, "-ac", "1", "-ar", "48000", str(out / f"{b['id']}.wav")], check=True)
        print("ok", b["id"])
if missing:
    print("\nMISSING (test voice kept for these):", " ".join(missing))
