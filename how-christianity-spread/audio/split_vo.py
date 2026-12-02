"""Split the four ElevenLabs takes (A-D) into the 44 scene lines (S1-S44) by word timings.

    ~/.shorts-skill/bin/python -I audio/words.py audio/takes/{A,B,C,D}.wav   # word timings
    ~/.audio-venv/bin/python -I audio/split_vo.py                            # -> public/audio/vo, src/narration.json

The scene texts come from SCRIPT.md: each take's ```text block, one paragraph per scene, in the order
of the scene tables. Whisper writes spoken numbers as digits ("1453"), so the take is matched to the
script word by word (difflib) rather than by each line's opening words; unmatched words between two
scenes go to the side of the longest pause between them.

Each line is cut at the quietest 20 ms between its neighbours' words, trimmed to 40-60 ms of
silence, with 30 ms fades on both ends. `at` is the line's place on one virtual timeline (the four
takes end to end), so the video keeps the takes' own pace; src/timeline.ts adds the chapter cards
and picture pads between lines. Every word's time (from the start of its clip) is kept in "words",
so any word can cue the picture.
"""

import difflib
import json
import os
import re

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TAKES = ["A", "B", "C", "D"]

# Cuts set by hand where Whisper's word times are wrong (seconds into the take, at the start of the
# scene): in take A, Whisper stretched "of" over "earth. This is how that happened."; the real
# silence before "Around" is 29.45-29.88 s.
CUT = {"S3": 29.86}

NUMS = {
    "0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six", "7": "seven", "8": "eight", "9": "nine",
}


def norm(t: str) -> str:
    return re.sub(r"[^a-z0-9]", "", t.lower())


def script_scenes():
    """[(take, scene id, text)] from SCRIPT.md, in order."""
    md = open(os.path.join(ROOT, "SCRIPT.md"), encoding="utf-8").read()
    out = []
    n = 0
    for take in TAKES:
        sec = md.split(f"### Take {take}:", 1)[1]
        block = sec.split("```text", 1)[1].split("```", 1)[0]
        ids = re.findall(r"^\| (S\d+) \|", sec.split("```text", 1)[0], flags=re.M)
        paras = [p.strip() for p in block.strip().split("\n\n") if p.strip()]
        assert len(ids) == len(paras), (take, len(ids), len(paras))
        for sid, p in zip(ids, paras):
            n += 1
            assert sid == f"S{n}", (sid, n)
            out.append((take, sid, p))
    return out


def spoken(text: str) -> list[str]:
    """The script's words as they are spoken (tags removed)."""
    return [w for w in (norm(x) for x in re.sub(r"\[[^\]]*\]", " ", text).replace("-", " ").split()) if w]


def heard(w: str) -> list[str]:
    """A transcript word as comparable tokens: digits become a single NUM token (spelled-out
    numbers in the script never match them, so they fall to the gap rule)."""
    t = norm(w.replace("-", " "))
    return [t] if t else []


def quietest(y: np.ndarray, sr: int, end: float, start: float) -> float:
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


def speech_onset(seg: np.ndarray, sr: int) -> int:
    hop = int(0.01 * sr)
    e = np.array([10 * np.log10(np.mean(seg[k : k + hop] ** 2) + 1e-12) for k in range(0, len(seg) - hop, hop)])
    thr = e.max() - 22
    for i in range(len(e) - 12):
        if np.sum(e[i : i + 12] > thr) >= 9:
            return i * hop
    return 0


def assign(words, scenes):
    """Scene id for every transcript word."""
    sw, sid = [], []
    for _, s, text in scenes:
        for w in spoken(text):
            sw.append(w)
            sid.append(s)
    tw = [norm(w["w"].replace("-", "")) for w in words]
    m = difflib.SequenceMatcher(a=tw, b=sw, autojunk=False)
    owner: list[str | None] = [None] * len(words)
    for blk in m.get_matching_blocks():
        for k in range(blk.size):
            owner[blk.a + k] = sid[blk.b + k]
    # fill unmatched runs
    i = 0
    while i < len(words):
        if owner[i] is not None:
            i += 1
            continue
        j = i
        while j < len(words) and owner[j] is None:
            j += 1
        before = owner[i - 1] if i > 0 else None
        after = owner[j] if j < len(words) else None
        if before is None or after is None or before == after:
            for k in range(i, j):
                owner[k] = before or after
        else:
            # split at the longest pause inside the run (including its two edges)
            gaps = [(words[k]["s"] - words[k - 1]["e"], k) for k in range(i, j + 1)]
            _, cut = max(gaps)
            for k in range(i, j):
                owner[k] = before if k < cut else after
        i = j
    return owner


def main():
    scenes = script_scenes()
    out_dir = os.path.join(ROOT, "public", "audio", "vo")
    os.makedirs(out_dir, exist_ok=True)
    meta = {}
    offset = 0.0
    for take in TAKES:
        tscenes = [s for s in scenes if s[0] == take]
        words = json.load(open(os.path.join(HERE, "takes", f"{take}.words.json")))["words"]
        y, sr = sf.read(os.path.join(HERE, "takes", f"{take}.wav"))
        if y.ndim > 1:
            y = y.mean(axis=1)
        owner = assign(words, tscenes)
        for n, (_, sid, text) in enumerate(tscenes):
            idx = [k for k, o in enumerate(owner) if o == sid]
            if not idx:
                raise SystemExit(f"no words found for {sid}")
            wi, wj = idx[0], idx[-1]
            a = quietest(y, sr, words[wi - 1]["e"], words[wi]["s"]) if wi > 0 else max(0.0, words[wi]["s"] - 0.05)
            b = quietest(y, sr, words[wj]["e"], words[wj + 1]["s"]) if wj + 1 < len(words) else len(y) / sr
            a = CUT.get(sid, a)
            nxt = tscenes[n + 1][1] if n + 1 < len(tscenes) else None
            b = CUT.get(nxt, b)
            # a cut must fall in a pause: report any that lands on speech
            for edge, at in (("start", a), ("end", b)):
                k = int(at * sr)
                e = 20 * np.log10(np.sqrt(np.mean(y[max(0, k - int(0.01 * sr)) : k + int(0.01 * sr)] ** 2)) + 1e-9)
                if e > -40:
                    print(f"  ! {sid} {edge} cut at {at:.2f}s is on sound ({e:.0f} dB)")
            seg = y[int(a * sr) : int(b * sr)].copy()
            loud = np.where(np.abs(seg) > 0.01)[0]
            head = max(0, speech_onset(seg, sr) - int(0.04 * sr)) if wi > 0 else max(0, int(np.argmax(np.abs(seg) > 0.002)) - int(0.03 * sr))
            seg = seg[head : min(len(seg), loud[-1] + int(0.06 * sr))]
            clip_start = a + head / sr
            f = int(0.03 * sr)
            seg[:f] *= np.linspace(0, 1, f)
            seg[-f:] *= np.linspace(1, 0, f)
            sf.write(os.path.join(out_dir, f"{sid}.wav"), seg, sr, subtype="PCM_16")
            meta[sid] = {
                "take": take,
                "at": round(offset + clip_start, 3),
                "inTake": round(clip_start, 3),
                "seconds": round(len(seg) / sr, 3),
                "text": text,
                "words": [[words[k]["w"], round(words[k]["s"] - clip_start, 3)] for k in range(wi, wj + 1)],
            }
            print(f"{sid:4s} {take} {clip_start:7.2f}s +{len(seg) / sr:5.2f}s  {' '.join(words[k]['w'] for k in range(wi, min(wj + 1, wi + 8)))} ... {' '.join(words[k]['w'] for k in range(max(wi, wj - 3), wj + 1))}")
        offset += len(y) / sr
    with open(os.path.join(ROOT, "src", "narration.json"), "w", encoding="utf-8") as fh:
        json.dump(meta, fh, indent=1, ensure_ascii=False)
        fh.write("\n")
    print(f"total speech {offset:.1f}s")


if __name__ == "__main__":
    main()
