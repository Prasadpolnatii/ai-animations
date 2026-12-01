"""Split the ElevenLabs narration take (one continuous take) into its 16 lines, by word timings.

    whisper take.wav --model small --language en --word_timestamps True --output_format json
    python audio/split_vo.py take.wav take.json      # needs numpy + soundfile
    python3 audio/level_vo.py                        # then level every line

Each line starts at its known first word, found in order in the transcript; cuts fall halfway
between words, silence is trimmed to 40-60 ms, and 30 ms fades on both ends avoid clicks and consonant blips. Writes
public/audio/vo/<id>.wav and src/narration.json: each line's place in the take ("at") and length
drive the timeline, so the video keeps the take's own pace.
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
    ("intro", None, "born far", "Born far from home. Hunted by a king. A refugee in Egypt. And He wasn't even two years old."),
    ("b00", 0, "before his", "Before His second birthday, Jesus travelled about a thousand kilometres. Here is every step."),
    ("b01", 1, "it starts", "It starts in Nazareth. A Roman census sends Joseph to Bethlehem, with Mary, nine months pregnant."),
    ("b02", 2, "more than", "More than a hundred kilometres, on foot, through the hills. How long would that take you? Probably four or five days."),
    ("b03", 3, "no room", "No room in the inn? Luke's word means a guest room. He uses it again for the upper room of the Last Supper. The house was full, so the baby was laid in a manger."),
    ("b04", 4, "that night", "That night, in the fields outside the town, shepherds were watching their flocks. Then the sky blazed with light."),
    ("b05", 5, "40 days", "Forty days later, the Temple, nine kilometres away. Their offering was two birds: the offering of families too poor to bring a lamb."),
    ("b06", 6, "then visitors", "Then visitors from the east. Magi, following a star. And the Bible never says there were three of them. Only three gifts."),
    ("b07", 7, "from where", "From where? Babylon? Persia? Arabia? The text doesn't say."),
    ("b08", 8, "they asked", "They asked the one man they should never have asked: King Herod. His fortress palace, the Herodium, stood just five kilometres from Bethlehem."),
    ("b09", 9, "they found", "They found the child in a house, not a stable. Gold. Frankincense. Myrrh. Then, warned in a dream, they went home another way."),
    ("b10", 10, "herod was", "Herod was furious. He ordered every boy in Bethlehem, two years old and under, to be killed. But Joseph had been warned. They left that night."),
    ("b11", 11, "under the", "Under the stars, down toward the coast. A carpenter, a young mother, and a little child. Running for their lives."),
    ("b12", 12, "gaza the", "Gaza. The desert. The border of Egypt. About five hundred and twenty kilometres from Nazareth."),
    ("b13", 13, "in egypt", "In Egypt, the great pyramids were already two thousand five hundred years old. Where the family stayed, the Bible doesn't say."),
    ("b14", 14, "coptic tradition", "Coptic tradition says they went much further, south along the Nile to Asyut. That would make it about one thousand seven hundred kilometres."),
    ("b15", 15, "then herod", "Then Herod died. Another dream, another journey. They passed by Judea, where Herod's son now ruled, and went home to Nazareth in Galilee."),
    ("outro", None, "before he", "Before He was two: about a thousand kilometres. Born far from home. A refugee. Which part of the Christmas story surprised you most?"),
]

# Words inside a line whose timing the picture needs (seconds from the start of the clip)
MARKS = {
    "intro": ["hunted", "refugee", "and"],
    "b00": ["here"],
    "b02": ["how"],
    "b03": ["lukes", "house"],
    "b04": ["then"],
    "b05": ["their"],
    "b06": ["and"],
    "b07": ["babylon", "persia", "arabia"],
    "b08": ["his"],
    "b09": ["gold", "frankincense", "myrrh", "then"],
    "b10": ["he", "but"],
    "b11": ["running"],
    "b12": ["about"],
    "b13": ["where"],
    "b14": ["that"],
    "b15": ["another", "they"],
    "outro": ["born", "which"],
}

# Whispered passages, lifted by level_vo.py: (line, first word, last word)
BOOST = {"b10": ("but", "night"), "b11": ("running", "lives")}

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
        # The first line has nothing before it to leave a stray burst: keep its soft opening ("F-")
        head = max(0, speech_onset(seg, sr) - int(0.04 * sr)) if k > 0 else max(0, int(np.argmax(np.abs(seg) > 0.002)) - int(0.03 * sr))
        seg = seg[head : min(len(seg), loud[-1] + int(0.06 * sr))]
        clip_start = a + head / sr
        fi = int(0.03 * sr)  # smooth 30 ms fades on both ends of every line
        fo = int(0.03 * sr)
        seg[:fi] *= np.linspace(0, 1, fi)
        seg[-fo:] *= np.linspace(1, 0, fo)
        if lid in TAIL_TRIM:
            cut, fade = TAIL_TRIM[lid]
            seg = seg[: len(seg) - int(cut * sr)]
            n = int(fade * sr)
            seg[-n:] *= np.linspace(1, 0, n)
        sf.write(os.path.join(out, f"{lid}.wav"), seg, sr, subtype="PCM_16")
        meta[lid] = {"beat": beat, "at": round(clip_start, 3), "seconds": round(len(seg) / sr, 3), "speed": 1.0, "text": text, "voice": "ElevenLabs v4"}
        if lid in MARKS:
            line_words = words[wi : wj + 1]
            meta[lid]["marks"] = {
                m: round(next(w[1] for w in line_words if norm(w[0]) == m) - clip_start, 3) for m in MARKS[lid]
            }
        if lid in BOOST:
            line_words = words[wi : wj + 1]
            w0, w1 = BOOST[lid]
            i0 = next(k for k, w in enumerate(line_words) if norm(w[0]) == w0)
            i1 = next(k for k, w in enumerate(line_words) if k >= i0 and norm(w[0]) == w1)
            meta[lid]["boost"] = [round(max(0.0, line_words[i0][1] - clip_start - 0.06), 3), round(min(len(seg) / sr, line_words[i1][2] - clip_start + 0.12), 3)]
        print(f"{lid:6s} {len(seg) / sr:5.2f}s  {' '.join(w[0] for w in words[wi:wj + 1])}")
    with open(os.path.join(ROOT, "src", "narration.json"), "w") as fh:
        json.dump(meta, fh, indent=1, ensure_ascii=False)
        fh.write("\n")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
