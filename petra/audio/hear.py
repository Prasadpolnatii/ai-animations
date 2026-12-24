"""Write down when each word of the chosen takes is spoken: audio/takes/ID.wav -> audio/takes/words.json.

    pip install faster-whisper
    python audio/hear.py
"""
import json
import pathlib
import re

from faster_whisper import WhisperModel
from narrate import LINES

TAKES = pathlib.Path(__file__).resolve().parent / "takes"
plain = lambda s: re.sub(r"[^a-z0-9' ]", " ", s.lower()).split()


def main():
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    out = {}
    for key, (_, line) in LINES.items():
        parts, _ = model.transcribe(str(TAKES / f"{key}.wav"), language="en", word_timestamps=True, beam_size=5)
        words = [[w.word.strip(), round(w.start, 2), round(w.end, 2)] for p in parts for w in p.words]
        heard, wanted = " ".join(w[0] for w in words), " ".join(plain(line))
        print(key, "ok " if " ".join(plain(heard)) == wanted else "CHECK", heard)
        out[key] = words
    (TAKES / "words.json").write_text(json.dumps(out) + "\n")


if __name__ == "__main__":
    main()
