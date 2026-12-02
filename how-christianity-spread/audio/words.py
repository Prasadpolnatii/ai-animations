"""Word timings for the narration takes (faster-whisper small.en, word timestamps).

    ~/.shorts-skill/bin/python audio/words.py audio/takes/A.wav ...   -> audio/takes/A.words.json ...
"""
import json, sys
from faster_whisper import WhisperModel
m = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4)
for path in sys.argv[1:]:
    segs, info = m.transcribe(path, beam_size=5, word_timestamps=True, vad_filter=True, condition_on_previous_text=False)
    words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in s.words]
    out = path.rsplit(".", 1)[0] + ".words.json"
    json.dump({"duration": info.duration, "words": words}, open(out, "w"), indent=0)
    print(out, len(words), "words", round(info.duration, 1), "s")
