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

# (id, beat index or None, the line's opening words as transcribed, script text). Openings are
# matched as whole word sequences, so a line can start with a word ("the", "to") used earlier.
LINES = [
    ("intro", None, "everyone knows", "Everyone knows Jonah and the great fish. But do you know where it actually happened?"),
    ("b00", 0, "god told", "God told him to go to Nineveh. About nine hundred kilometers east."),
    ("b01", 1, "jonah went", "Jonah went down to Joppa instead, and paid for a ship sailing west."),
    ("b02", 2, "to tarshish", "To Tarshish. Probably Spain. Nearly four thousand kilometers from his calling."),
    ("b03", 3, "out at", "Out at sea, God sent a great storm."),
    ("b04", 4, "the sailors", "The sailors threw him overboard, and the sea went calm."),
    ("b05", 5, "a great", "A great fish swallowed him. Three days. Three nights."),
    ("b06", 6, "then it", "Then it spat him out on dry land."),
    ("b07", 7, "and the word", "And the word of the Lord came to Jonah a second time."),
    ("b08", 8, "this time", "This time, he went. Nine hundred kilometers east."),
    ("b09", 9, "nineveh", "Nineveh: a great city. Three days' walk across."),
    ("b10", 10, "one warning", "One warning, and the whole city repented."),
    ("outro", None, "you can", "You can run four thousand kilometers from your calling. It will still find you. What is God calling you to?"),
]

# Words inside a line whose timing the picture needs (seconds from the start of the clip):
# the splash lands on "...and the sea went calm"; the day/night cycles start on "three days".
MARKS = {"b04": ["and"], "b05": ["three", "swallowed"], "outro": ["it", "what"]}

# Per-line tail trims (seconds cut, fade-out seconds)
TAIL_TRIM: dict[str, tuple[float, float]] = {}


def speech_onset(seg: np.ndarray, sr: int) -> int:
    """Sample where sustained speech starts: the first 10 ms frame after which at least 9 of the
    next 12 frames are within 22 dB of the clip's peak. A stop consonant's release left over from
    the previous word (a "-t" or "-ted" burst, then a gap) is shorter than that and is skipped."""
    hop = int(0.01 * sr)
    e = np.array([10 * np.log10(np.mean(seg[k : k + hop] ** 2) + 1e-12) for k in range(0, len(seg) - hop, hop)])
    thr = e.max() - 22
    for i in range(len(e) - 12):
        if np.sum(e[i : i + 12] > thr) >= 9:
            return i * hop
    return 0


def quietest(y: np.ndarray, sr: int, end: float, start: float) -> float:
    """The quietest 20 ms between a word's (transcribed) end and the next word's start, looking a
    little past both (word ends run late in the audio)."""
    win = int(0.02 * sr)
    hop = int(0.005 * sr)
    lo = int(max(0.0, end - 0.05) * sr)
    hi = int(min(len(y) / sr, max(start, end) + 0.2) * sr)
    best, best_t = 1e9, (end + start) / 2
    for k in range(lo, max(lo + 1, hi - win), hop):
        e = float(np.mean(y[k : k + win] ** 2))
        if e < best:
            best, best_t = e, (k + win / 2) / sr
    return best_t


def main(wav: str, transcript: str) -> None:
    d = json.load(open(transcript))
    words = [(w["word"].strip(), w["start"], w["end"]) for s in d["segments"] for w in s["words"]]
    norm = lambda t: re.sub(r"[^a-z0-9]", "", t.lower())
    starts, i = [], 0
    for line in LINES:
        want = line[2].split()
        while i < len(words) and [norm(w[0]) for w in words[i : i + len(want)]] != want:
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
        # Cut at the quietest moment between the words, not halfway: the transcript's word ends are a
        # little early, and a midpoint cut can leave a word's last consonant ("-st", "-ted") at the
        # start of the next line.
        a = quietest(y, sr, words[wi - 1][2], words[wi][1]) if wi > 0 else max(0.0, words[wi][1] - 0.05)
        b = quietest(y, sr, words[wj][2], words[wj + 1][1]) if wj + 1 < len(words) else min(len(y) / sr, words[wj][2] + 0.25)
        seg = y[int(a * sr) : int(b * sr)].copy()
        loud = np.where(np.abs(seg) > 0.01)[0]
        head = max(0, speech_onset(seg, sr) - int(0.04 * sr))
        seg = seg[head : min(len(seg), loud[-1] + int(0.06 * sr))]
        clip_start = a + head / sr
        fi = int(0.01 * sr)
        fo = int(0.03 * sr)  # a smooth 30 ms fade-out on every line
        seg[:fi] *= np.linspace(0, 1, fi)
        seg[-fo:] *= np.linspace(1, 0, fo)
        if lid in TAIL_TRIM:
            cut, fade = TAIL_TRIM[lid]
            seg = seg[: len(seg) - int(cut * sr)]
            n = int(fade * sr)
            seg[-n:] *= np.linspace(1, 0, n)
        sf.write(os.path.join(out, f"{lid}.wav"), seg, sr, subtype="PCM_16")
        meta[lid] = {"beat": beat, "seconds": round(len(seg) / sr, 3), "speed": 1.0, "text": text, "voice": "ElevenLabs v4"}
        if lid in MARKS:
            line_words = words[wi : wj + 1]
            meta[lid]["marks"] = {
                m: round(next(w[1] for w in line_words if norm(w[0]) == m) - clip_start, 3) for m in MARKS[lid]
            }
        print(f"{lid:6s} {len(seg) / sr:5.2f}s  {' '.join(w[0] for w in words[wi:wj + 1])}")
    with open(os.path.join(ROOT, "src", "narration.json"), "w") as fh:
        json.dump(meta, fh, indent=1, ensure_ascii=False)
        fh.write("\n")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
