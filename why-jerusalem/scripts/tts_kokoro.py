"""Generate a TEST voiceover with Kokoro (open-source TTS).

Usage: python tts_kokoro.py <model_dir>
Writes public/vo/<id>.wav per segment + public/vo/segments.json (durations).
Swap for the final ElevenLabs narration later: keep the same segment ids.
"""
import json, sys, pathlib
import soundfile as sf
from kokoro_onnx import Kokoro

root = pathlib.Path(__file__).resolve().parent.parent
model_dir = pathlib.Path(sys.argv[1])
script = json.loads((root / "scripts/script.json").read_text())
k = Kokoro(str(model_dir / "kokoro-v1.0.onnx"), str(model_dir / "voices-v1.0.bin"))
out = []
for seg in script["segments"]:
    samples, sr = k.create(seg["text"], voice=script["voice"], speed=0.98, lang="en-us")
    path = root / "public/vo" / f"{seg['id']}.wav"
    sf.write(path, samples, sr)
    out.append({"id": seg["id"], "text": seg["text"], "file": f"vo/{seg['id']}.wav",
                "durationSec": round(len(samples) / sr, 3)})
    print(seg["id"], out[-1]["durationSec"])
(root / "public/vo/segments.json").write_text(json.dumps(out, indent=2))
