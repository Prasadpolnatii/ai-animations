"""Write down when each word of the chosen takes is spoken: audio/takes/ID.wav -> audio/takes/words.json.

    pip install faster-whisper
    python audio/hear.py

Speech-to-text puts the end of a word too early now and then, and a cut made there would split the word. So every real
silence in the recording is measured, and the words on either side of it are moved to where the sound truly stops and starts.
"""
import json
import pathlib
import re
import sys

import numpy as np
import soundfile as sf
from narrate import LINES

TAKES = pathlib.Path(__file__).resolve().parent / "takes"
plain = lambda s: re.sub(r"[^a-z0-9' ]", " ", s.lower().replace("-", " ")).split()


NUMBERS = {"300": "three hundred", "60": "sixty", "30": "thirty"}


def settle(words, x, rate, quiet=-44.0, least=0.05):
    """Moves word edges onto the real silences."""
    hop = int(0.005 * rate); level = 20 * np.log10(np.sqrt(np.convolve(x**2, np.ones(4 * hop) / (4 * hop), "same")[::hop]) + 1e-9); still = level < quiet; words = [list(w) for w in words]; runs, i = [], 0
    while i < len(still):
        j = i
        while j < len(still) and still[j]: j += 1
        if j > i and (j - i) * 0.005 >= least: runs.append((i * 0.005, j * 0.005))
        i = max(j, i + 1)
    for a, b in runs:
        if a < 0.02: words[0][1] = round(b, 3); continue
        if b > len(x) / rate - 0.03: words[-1][2] = round(a, 3); continue
        if a > words[-1][1] + 0.08: continue                       # the little stop before the last "k" or "t" belongs to the word
        k = min(range(len(words) - 1), key=lambda n: abs((words[n][2] + words[n + 1][1]) / 2 - (a + b) / 2)); edge = (words[k][2] + words[k + 1][1]) / 2
        if a - 0.35 < edge < b + 0.35 and b - a > 0.05: words[k][2], words[k + 1][1] = round(a, 3), round(b, 3)
    for w in words: w[2] = max(w[2], w[1] + 0.05)
    return words


def main():
    from faster_whisper import WhisperModel
    model = WhisperModel("small.en", device="cpu", compute_type="int8"); out = {}
    for key, (_, line, *_) in LINES.items():
        parts, _ = model.transcribe(str(TAKES / f"{key}.wav"), language="en", word_timestamps=True, beam_size=5); x, rate = sf.read(TAKES / f"{key}.wav")
        words = []
        for w in (w for p in parts for w in p.words):      # "8" and ",000" are one word
            if words and w.word.strip().startswith(","): words[-1][0] += w.word.strip(); words[-1][2] = round(w.end, 2)
            elif NUMBERS.get(plain(w.word)[0] if plain(w.word) else ""):                  # he says "three hundred", it writes "300"
                said = NUMBERS[plain(w.word)[0]].split(); d = (w.end - w.start) / len(said); tail = w.word.strip().lstrip("0123456789")
                words += [[q + (tail if i + 1 == len(said) else ""), round(w.start + i * d, 2), round(w.start + (i + 1) * d, 2)] for i, q in enumerate(said)]
            else: words.append([w.word.strip(), round(w.start, 2), round(w.end, 2)])
        words = settle(words, x, rate); heard = " ".join(w[0] for w in words)
        print(key, "ok " if plain(heard) == plain(line) else "CHECK", " ".join(f"{a}[{b:.2f}-{c:.2f}]" for a, b, c in words)); out[key] = words
    (TAKES / "words.json").write_text(json.dumps(out) + "\n")


if __name__ == "__main__":
    main()
