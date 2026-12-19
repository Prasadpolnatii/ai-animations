"""Generate the TEST narration for the whole episode with Kokoro (open-source TTS).

Usage: python tts_episode.py <kokoro_model_dir> [beat_id ...]
Writes public/vo/ep/<beat>.wav, one file per beat in scripts/episode.json.
The final ElevenLabs takes replace these files 1:1 (same names); then run
scripts/align_words.mjs and scripts/build_episode_timeline.py again.
"""
import json, sys, pathlib
import soundfile as sf
from kokoro_onnx import Kokoro

root = pathlib.Path(__file__).resolve().parent.parent
ep = json.loads((root / "scripts/episode.json").read_text())
only = set(sys.argv[2:])
out_dir = root / "public/vo/ep"
out_dir.mkdir(parents=True, exist_ok=True)
model_dir = pathlib.Path(sys.argv[1])
k = Kokoro(str(model_dir / "kokoro-v1.0.onnx"), str(model_dir / "voices-v1.0.bin"))

# Kokoro reads a few names and abbreviations oddly: spell them for the TTS only.
SAY = {"B.C.": "B C", "tekton": "tek-ton", "Yehohanan": "Yeho-hanan"}

for ch in ep["chapters"]:
    for beat in ch["beats"]:
        if only and beat["id"] not in only:
            continue
        text = beat["text"]
        for a, b in SAY.items():
            text = text.replace(a, b)
        samples, sr = k.create(text, voice=ep["voice"], speed=0.98, lang="en-us")
        sf.write(out_dir / f"{beat['id']}.wav", samples, sr)
        print(beat["id"], round(len(samples) / sr, 2), flush=True)
