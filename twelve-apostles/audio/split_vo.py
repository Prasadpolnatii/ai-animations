"""Split the ElevenLabs narration take into the 16 lines, by word timings.

    whisper take.wav --model small --language en --word_timestamps True --output_format json
    python audio/split_vo.py take.wav take.json      # needs numpy + soundfile
    python3 audio/level_vo.py                        # then level every line

Each line starts at its known first word, found in order in the transcript; cuts fall halfway
between words, silence is trimmed to 40-60 ms, and 8 ms fades avoid clicks. Writes
public/audio/vo/<id>.wav and src/narration.json (durations drive the beat lengths).
"""

import json
import os
import re
import sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# (id, beat index or None, first word as transcribed, script text)
LINES = [
    ("intro", None, "12", "Twelve ordinary men. One room. Three continents."),
    ("b00", 0, "jesus", "Jesus told them: go into all the world. So where did they go?"),
    ("b01", 1, "james", "James died first: Jerusalem, A.D. 44."),
    ("b02", 2, "peter", "Peter reached Rome, says tradition."),
    ("b03", 3, "andrew", "Andrew: the Black Sea, then Greece."),
    ("b04", 4, "john", "John: exiled to Patmos, died old."),
    ("b05", 5, "philip", "Philip: Hierapolis, where his tomb may lie."),
    ("b06", 6, "bartholomew", "Bartholomew founded Armenia's church, they say."),
    ("b07", 7, "thaddeus", "Thaddeus went to Edessa, then Armenia."),
    ("b08", 8, "simon", "Simon, a late tradition says: Persia."),
    ("b09", 9, "matthias", "Matthias, who replaced Judas: Georgia."),
    ("b10", 10, "thomas", "Thomas, tradition says, reached India in A.D. 52."),
    ("b11", 11, "matthew", "Matthew, some say, reached Ethiopia."),
    ("b12", 12, "james", "James, son of Alphaeus? We barely know."),
    ("b13", 13, "12", "Twelve roads. Three continents. One lifetime."),
    ("outro", None, "from", "From twelve ordinary men, to two point three billion Christians today. Which journey surprised you?"),
]

# Per-line tail trims (seconds cut, fade-out seconds): b05 ended on a clipped breath.
TAIL_TRIM = {"b05": (0.12, 0.03)}


def main(wav: str, transcript: str) -> None:
    d = json.load(open(transcript))
    words = [(w["word"].strip(), w["start"], w["end"]) for s in d["segments"] for w in s["words"]]
    norm = lambda t: re.sub(r"[^a-z0-9]", "", t.lower())
    starts, i = [], 0
    for line in LINES:
        while i < len(words) and norm(words[i][0]) != line[2]:
            i += 1
        if i >= len(words):
            raise SystemExit(f"could not find the start of {line[0]} ({line[2]!r})")
        starts.append(i)
        i += 1
    y, sr = sf.read(wav)
    if y.ndim > 1:
        y = y.mean(axis=1)
    out = os.path.join(ROOT, "public", "audio", "vo")
    os.makedirs(out, exist_ok=True)
    meta = {}
    for k, (lid, beat, _, text) in enumerate(LINES):
        wi = starts[k]
        wj = starts[k + 1] - 1 if k + 1 < len(starts) else len(words) - 1
        a = (words[wi - 1][2] + words[wi][1]) / 2 if wi > 0 else max(0.0, words[wi][1] - 0.05)
        nxt = words[wj + 1][1] if wj + 1 < len(words) else len(y) / sr
        b = min((words[wj][2] + nxt) / 2, words[wj][2] + 0.25)
        seg = y[int(a * sr) : int(b * sr)].copy()
        loud = np.where(np.abs(seg) > 0.01)[0]
        seg = seg[max(0, loud[0] - int(0.04 * sr)) : min(len(seg), loud[-1] + int(0.06 * sr))]
        f = int(0.008 * sr)
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f:] *= np.linspace(1, 0, f)
        if lid in TAIL_TRIM:
            cut, fade = TAIL_TRIM[lid]
            seg = seg[: len(seg) - int(cut * sr)]
            n = int(fade * sr)
            seg[-n:] *= np.linspace(1, 0, n)
        sf.write(os.path.join(out, f"{lid}.wav"), seg, sr, subtype="PCM_16")
        meta[lid] = {"beat": beat, "seconds": round(len(seg) / sr, 3), "speed": 1.0, "text": text, "voice": "ElevenLabs v4"}
        print(f"{lid:6s} {len(seg) / sr:5.2f}s  {' '.join(w[0] for w in words[wi:wj + 1])}")
    with open(os.path.join(ROOT, "src", "narration.json"), "w") as fh:
        json.dump(meta, fh, indent=1, ensure_ascii=False)
        fh.write("\n")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
