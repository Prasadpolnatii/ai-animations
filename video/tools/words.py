"""Word timestamps for a voice-over: Whisper → [{w, s, e}] in ms (the format src/lib/timing.ts reads).

Usage (the tts venv has openai-whisper):
  /home/user/tools/tts-venv/bin/python tools/words.py public/<episode>/vo.wav src/<episode>/words.json [--model small]
       [--prompt "Malta, Caesarea, Euroclydon, Cauda"]   # spelling hints for proper nouns

Check the result by eye: proper nouns and numbers sometimes need a hand fix (e.g. "Clauda" → "Cauda").
"""
import argparse
import json

import whisper

ap = argparse.ArgumentParser()
ap.add_argument("audio")
ap.add_argument("out")
ap.add_argument("--model", default="small")
ap.add_argument("--prompt", default="")
args = ap.parse_args()

model = whisper.load_model(args.model)
res = model.transcribe(args.audio, language="en", word_timestamps=True, initial_prompt=args.prompt or None)
words = [
    {"w": w["word"].strip(), "s": round(w["start"] * 1000), "e": round(w["end"] * 1000)}
    for seg in res["segments"]
    for w in seg["words"]
]
json.dump(words, open(args.out, "w"), indent=0)
print(" ".join(w["w"] for w in words))
print(f"{len(words)} words, last ends at {words[-1]['e']} ms")
