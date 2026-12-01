"""Split a Telugu narration take into the video's 16 lines and place them on the English beats.

    ~/.audio-venv/bin/python audio/place_vo_te.py chunkA.wav chunkB.wav chunkC.wav
    # a single take works too (then every line is found in it)

For YouTube's multi-language audio on the existing video: the picture never changes, so each
Telugu line starts where its English line starts (src/timeline.ts) or, if the previous Telugu line
is still speaking, right after it. Writes public/audio/vo-te/<id>.wav (cut at the quietest point of
a pause, silence trimmed, 30 ms fades on both ends, levelled like the English lines, whispers
lifted) and src/narration-te.json (frame each line starts, its length, its whisper range).

Line breaks: Whisper's Telugu word timings are too rough to cut on, so the breaks are chosen among
the take's pauses: for each chunk, the set of pauses that best matches where each line should end
(by its length in aksharas in SCRIPT-te.md, pause tags counted as time), preferring longer pauses.
It prints every line's length and placement. Check the lines (a phonetic Whisper pass per line,
`--language hi`, reads Telugu well enough) and fix any wrong break with --cuts.
"""

import json
import os
import re
import sys
import unicodedata

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from level_vo import compress, limit  # noqa: E402

FPS = 30
IDS = ["intro"] + [f"b{i:02d}" for i in range(14)] + ["outro"]
CHUNKS = [6, 5, 5]  # lines per recorded chunk (SCRIPT-te.md chunks A, B, C)
WHISPER_LINES = {"b02", "b04", "b10"}
TARGET_RMS_DB = -16.5
WHISPER_RMS_DB = -17.5
PEAK = 0.78
PAUSE_COST = {"short pause": 0.45, "long pause": 1.0}  # seconds of silence a tag tends to produce
MIN_GAP = 6  # frames between one line's end and the next line's start


def lines_from_script() -> list[str]:
    s = open(os.path.join(ROOT, "SCRIPT-te.md"), encoding="utf-8").read()
    blocks = re.findall(r"```text\n(.*?)\n```", s, re.S)
    lines = [p.strip() for b in blocks for p in b.split("\n\n") if p.strip()]
    assert len(lines) == 16, f"expected 16 lines in SCRIPT-te.md, found {len(lines)}"
    return lines


def weight(line: str) -> float:
    """A line's expected length in akshara units (pause tags converted at ~5.7 aksharas/s)."""
    ak = sum(1 for c in re.sub(r"\[[^]]*\]", "", line) if unicodedata.category(c) == "Lo")
    pauses = sum(PAUSE_COST.get(t, 0.0) for t in re.findall(r"\[([^]]*)\]", line))
    return ak + pauses * 5.7


def whisper_share(line: str) -> tuple[float, float]:
    """Where the whispered part sits in the line, as fractions of its length."""
    i = line.find("[whispers]")
    j = line.find("[", i + 1)
    total = weight(line)
    a = weight(line[:i]) / total
    b = 1.0 if j < 0 else weight(line[:j]) / total
    return a, b


def pauses(y: np.ndarray, sr: int, floor_db: float = -45.0, min_len: float = 0.18) -> list[tuple[float, float, float]]:
    """(start, end, quietest) of each pause at least min_len long, in seconds."""
    hop = int(0.01 * sr)
    e = np.array([20 * np.log10(np.sqrt(np.mean(y[k : k + hop] ** 2)) + 1e-9) for k in range(0, len(y) - hop, hop)])
    out, start = [], None
    for i, v in enumerate(np.append(e, 0.0)):
        if v < floor_db and start is None:
            start = i
        elif v >= floor_db and start is not None:
            if (i - start) / 100 >= min_len:
                q = start + int(np.argmin(e[start:i]))
                out.append((start / 100, i / 100, q / 100))
            start = None
    return out


def choose_breaks(ps, expected: list[float], dur: float) -> list[float]:
    """Pick len(expected) pauses, in order, closest to the expected break times (DP)."""
    n, m = len(expected), len(ps)
    if m < n:
        raise SystemExit(f"only {m} pauses for {n} line breaks: is this the right chunk?")
    inf = float("inf")
    cost = [[inf] * m for _ in range(n)]
    back = [[-1] * m for _ in range(n)]

    def c(k, j):
        s, e, q = ps[j]
        return ((q - expected[k]) / (0.06 * dur)) ** 2 - 2.0 * np.log(e - s)

    for j in range(m):
        cost[0][j] = c(0, j)
    for k in range(1, n):
        best, arg = inf, -1
        for j in range(m):
            if j > 0 and cost[k - 1][j - 1] < best:
                best, arg = cost[k - 1][j - 1], j - 1
            if arg >= 0:
                cost[k][j] = best + c(k, j)
                back[k][j] = arg
    j = int(np.argmin(cost[n - 1]))
    picks = [j]
    for k in range(n - 1, 0, -1):
        j = back[k][j]
        picks.append(j)
    return [ps[j][2] for j in reversed(picks)]


def trim(seg: np.ndarray, sr: int) -> tuple[np.ndarray, int]:
    loud = np.where(np.abs(seg) > 0.004)[0]
    a = max(0, loud[0] - int(0.04 * sr))
    b = min(len(seg), loud[-1] + int(0.06 * sr))
    return seg[a:b].copy(), a


def level(x: np.ndarray, sr: int, whisper: tuple[float, float] | None) -> np.ndarray:
    y = compress(x, sr)
    voiced = y[np.abs(y) > 0.01]
    y = y * 10 ** ((TARGET_RMS_DB - 20 * np.log10(np.sqrt(np.mean(voiced**2)) + 1e-12)) / 20)
    if whisper:
        a, b = int(whisper[0] * sr), min(len(y), int(whisper[1] * sr))
        part = y[a:b]
        if not np.any(np.abs(part) > 0.005):
            return limit(y, sr, PEAK)
        w_db = 20 * np.log10(np.sqrt(np.mean(part[np.abs(part) > 0.005] ** 2)) + 1e-12)
        lift = float(np.clip(WHISPER_RMS_DB - w_db, 0.0, 9.0))
        g = np.ones_like(y)
        g[a:b] = 10 ** (lift / 20)
        ramp = int(0.06 * sr)
        up = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, ramp))
        lo = max(0, a - ramp)
        g[lo:a] = 1 + (10 ** (lift / 20) - 1) * up[ramp - (a - lo) :]
        hi = min(len(g), b + ramp)
        g[b:hi] = 1 + (10 ** (lift / 20) - 1) * up[::-1][: hi - b]
        y = y * g
        print(f"    whisper {whisper[0]:.2f}-{whisper[1]:.2f}s was {w_db:.1f} dBFS, lifted {lift:+.1f} dB")
    return limit(y, sr, PEAK)


def english_starts() -> dict[str, int]:
    """Frame each English line starts (same rule as src/timeline.ts)."""
    vo = json.load(open(os.path.join(ROOT, "src", "narration.json")))
    pad_table = {"b01": 0.6, "b09": 1.0, "b11": 1.5, "b12": 0.8, "b13": 0.6, "outro": 1.8}
    out, pad = {}, 0.0
    for i in IDS:
        pad += pad_table.get(i, 0.0)
        out[i] = 1 + round((vo[i]["at"] - vo["intro"]["at"] + pad) * FPS)
    return out


def snap(ps, t: float) -> float:
    """The quietest point of the pause at (or nearest to) time t."""
    return min(ps, key=lambda p: 0 if p[0] <= t <= p[1] else min(abs(t - p[0]), abs(t - p[1])))[2]


def main(takes: list[str], manual: list[list[float]] | None = None) -> None:
    lines = lines_from_script()
    groups = CHUNKS if len(takes) == 3 else [16]
    if len(takes) not in (1, 3):
        raise SystemExit("give one take, or the three chunks A, B, C in order")
    out_dir = os.path.join(ROOT, "public", "audio", "vo-te")
    os.makedirs(out_dir, exist_ok=True)
    clips: dict[str, tuple[np.ndarray, int, tuple[float, float] | None]] = {}
    k0 = 0
    for take, count in zip(takes, groups):
        y, sr = sf.read(take)
        if y.ndim > 1:
            y = y.mean(axis=1)
        dur = len(y) / sr
        ws = [weight(l) for l in lines[k0 : k0 + count]]
        cum = np.cumsum(ws) / sum(ws)
        speech_from = np.argmax(np.abs(y) > 0.004) / sr
        speech_to = len(y) / sr - np.argmax(np.abs(y[::-1]) > 0.004) / sr
        expected = [speech_from + c * (speech_to - speech_from) for c in cum[:-1]]
        ps = [p for p in pauses(y, sr) if speech_from + 0.3 < p[2] < speech_to - 0.3]
        if manual:
            breaks = [snap(ps, t) for t in manual[takes.index(take)]]
            assert len(breaks) == count - 1, f"{take}: need {count - 1} cut times, got {len(breaks)}"
        else:
            breaks = choose_breaks(ps, expected, dur) if count > 1 else []
        cuts = [0.0] + breaks + [dur]
        for n in range(count):
            lid = IDS[k0 + n]
            seg, _ = trim(y[int(cuts[n] * sr) : int(cuts[n + 1] * sr)], sr)
            w = None
            if lid in WHISPER_LINES:
                a, b = whisper_share(lines[k0 + n])
                L = len(seg) / sr
                # snap the whisper's start to the nearest pause inside the line
                inner = [p for p in pauses(seg, sr, min_len=0.15)]
                ga = min(inner, key=lambda p: abs(p[2] - a * L))[2] if inner else a * L
                gb = L if b >= 0.99 else (min(inner, key=lambda p: abs(p[2] - b * L))[2] if inner else b * L)
                if gb - ga < 0.8:  # a snapped pause too close: fall back to the script's proportions
                    ga, gb = a * L, b * L
                w = (max(0.0, ga - 0.05), gb)
            clips[lid] = (seg, sr, w)
        k0 += count

    starts = english_starts()
    meta, prev_end = {}, 0
    for lid in IDS:
        seg, sr, w = clips[lid]
        y = level(seg, sr, w)
        f = int(0.03 * sr)
        y[:f] *= np.linspace(0, 1, f)
        y[-f:] *= np.linspace(1, 0, f)
        sf.write(os.path.join(out_dir, f"{lid}.wav"), y, sr, subtype="PCM_16")
        frames = int(np.ceil(len(y) / sr * FPS))
        start = max(starts[lid], prev_end + MIN_GAP)
        late = (start - starts[lid]) / FPS
        meta[lid] = {"from": start, "seconds": round(len(y) / sr, 3)}
        if w:
            meta[lid]["boost"] = [round(w[0], 3), round(w[1], 3)]
        prev_end = start + frames
        flag = f"  {late:+.2f}s late" if late > 0.05 else ""
        print(f"{lid:6s} {len(y) / sr:5.2f}s  at {start / FPS:6.2f}s (beat {starts[lid] / FPS:6.2f}s){flag}")
    total = 4884  # video frames (162.8 s)
    print(f"last line ends at {prev_end / FPS:.2f}s of {total / FPS:.1f}s")
    if prev_end > total - 45:
        print("WARNING: the outro has less than 1.5 s before the end; trim a line")
    with open(os.path.join(ROOT, "src", "narration-te.json"), "w") as fh:
        json.dump(meta, fh, indent=1, ensure_ascii=False)
        fh.write("\n")


if __name__ == "__main__":
    # --cuts "7.0,15.4,20.6,29.9,37.7" "6.7,16.0,23.2,29.6" "12.7,21.5,28.3,39.6": set each chunk's line
    # breaks by hand (seconds; each snaps to the quietest point of the pause there)
    args = sys.argv[1:]
    if "--cuts" in args:
        i = args.index("--cuts")
        takes, manual = args[:i], [[float(t) for t in c.split(",")] for c in args[i + 1 :]]
        main(takes, manual)
    else:
        main(args)
