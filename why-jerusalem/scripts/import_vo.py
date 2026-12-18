"""Use your own narration (e.g. ElevenLabs) instead of the test TTS.

1. Save one audio file per line as public/vo/<id>.wav (or .mp3), ids from scripts/script.json.
2. python scripts/import_vo.py          -> rewrites public/vo/segments.json
3. python scripts/build_timeline.py && python scripts/build_audio.py
"""
import json, pathlib, subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
script = json.loads((ROOT / "scripts/script.json").read_text())
out = []
for seg in script["segments"]:
    for ext in ("wav", "mp3", "m4a"):
        p = ROOT / "public/vo" / f"{seg['id']}.{ext}"
        if p.exists():
            break
    else:
        raise SystemExit(f"missing public/vo/{seg['id']}.wav|mp3|m4a")
    dur = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(p)]
    ).decode().strip())
    out.append({"id": seg["id"], "text": seg["text"], "file": f"vo/{p.name}", "durationSec": round(dur, 3)})
    print(seg["id"], p.name, round(dur, 2))
(ROOT / "public/vo/segments.json").write_text(json.dumps(out, indent=2))
print("wrote public/vo/segments.json")
