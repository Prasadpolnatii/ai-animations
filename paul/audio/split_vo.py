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
    ("intro", None, "five times", "Five times whipped. Three times shipwrecked. Once stoned, and left for dead."),
    ("b00", 0, "he started", "He started by hunting Christians. Then he travelled over fourteen thousand kilometres for Jesus. This is Paul."),
    ("b01", 1, "back then", "Back then, he was Saul, dragging believers to prison. Next target: Damascus."),
    ("b02", 2, "near the", "Near the city, a blinding light. Saul, Saul, why do you persecute me? He got up blind. Three days. No food. No water."),
    ("b03", 3, "now the", "Now the hunter was hunted. Friends lowered him over the city wall in a basket. Later, in Antioch, the believers got a new name. Christians."),
    ("b04", 4, "journey", "Journey one. In Lystra, the crowd called him a god. Then they stoned him, and left him for dead. He got up, and walked back in."),
    ("b05", 5, "journey", "Journey two. A vision in the night: Come over to Macedonia and help us. So he crossed the sea, into Europe."),
    ("b06", 6, "in philippi", "In Philippi, they beat him with rods and locked his feet in the stocks. At midnight, he was singing. Then an earthquake. Every door flew open. The jailer drew his sword to kill himself."),
    ("b07", 7, "paul shouted", "Paul shouted, Don't harm yourself. We are all here. In Athens, he found an altar to an unknown god, and told them who he was. Then Ephesus turned on him."),
    ("b08", 8, "a riot", "A riot, in a theatre built for twenty-five thousand. Two hours of Great is Artemis! Paul wanted to walk in. His friends would not let him."),
    ("b09", 9, "in jerusalem", "In Jerusalem, a mob seized him. More than forty men swore not to eat until he was dead. So Rome moved him by night, with four hundred and seventy soldiers. Next stop: Rome."),
    ("b10", 10, "an alexandrian", "An Alexandrian grain ship. Two hundred and seventy-six aboard. Then the storm. No sun, no stars, for days. They threw the wheat into the sea. Every hope of being saved was gone."),
    ("b11", 11, "paul had", "Paul had already written, three times shipwrecked. This made at least four. The ship ran aground off Malta, and the surf tore it apart. All two hundred and seventy-six survived."),
    ("b12", 12, "then a viper", "Then a viper bit his hand. They waited for him to drop dead. He shook it into the fire. And now they called him a god."),
    ("b13", 13, "rome at", "Rome, at last. Two years under guard, preaching, Acts says, without hindrance. Then Acts simply stops. Tradition says Rome took his life."),
    ("outro", None, "one man", "One man. Over fourteen thousand kilometres. Thirteen letters bear his name, almost half the books of the New Testament. Which of Paul's letters means the most to you?"),
]

# Words inside a line whose timing the picture needs (seconds from the start of the clip; the
# first occurrence of the word in the line).
MARKS = {
    "intro": ["five", "three", "stoned"],
    "b00": ["then", "this"],
    "b01": ["next"],
    "b02": ["blinding", "saul", "he", "three"],
    "b03": ["friends", "later", "christians"],
    "b04": ["lystra", "then", "stoned", "he"],
    "b05": ["come", "so"],
    "b06": ["midnight", "then", "every", "jailer"],
    "b07": ["athens", "then"],
    "b08": ["two", "paul"],
    "b09": ["more", "so", "next"],
    "b10": ["then", "they", "every"],
    "b11": ["this", "ship", "all"],
    "b12": ["they", "he", "and"],
    "b13": ["two", "then", "tradition"],
    "outro": ["over", "thirteen", "almost", "which"],
}

# Whispered passages, lifted by level_vo.py so they stay clear over the score and the storm:
# (line, first word, last word) -> stored as "boost": [start, end] seconds in the clip.
BOOST = {"b02": ("saul", "me"), "b04": ("he", "in"), "b10": ("every", "gone")}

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
