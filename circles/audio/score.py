"""The clock of the film. The voice leads: every scene begins with the word it belongs to.

    python audio/score.py     # audio/takes/*-told.json -> src/score.json (marks, and where each passage of the voice lies)

The scenes keep the clock on which they were directed ("stage"); audio/clock.py and lens/kit.h lead from one clock to the other.
"""
import json
import pathlib
import re

import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
ORDER = json.loads((HERE / "casting.json").read_text())
KEYS = list(ORDER["passages"])
WORDS = {k: json.loads((HERE / "takes" / f"{k}-told.json").read_text()) for k in KEYS}
(HERE / "takes" / "words.json").write_text(json.dumps(WORDS) + "\n")
BEATS = 136                                                    # the music has so many beats (34 bars), the film is exactly as long
# when each of these moments happens on the stage: every camera, light and movement in lens/ is written for this clock
STAGE = dict(lift=0, finger=5.4, name=8.2, eureka=10.4, map=13.0, fleet=19.0, ready=23.0, stones=26.0, hand=28.6, nose=31.0, tail=33.2, drop=36.2, rope=39.0, wait=46.0, count=49.0,
             feast=54.8, order=61.3, circles=65.7, foot=72.4, dark=73.3, thorns=75.0, shapes=82.0, like=86.8, sand=89.6, end=94.0)


def main():
    at, start = 0.32, {}
    for k in KEYS:                                             # one passage after the other, with the rests that were written for them
        start[k] = at
        w, long = WORDS[k], sf.info(HERE / "takes" / f"{k}.wav").duration
        inner = sum(x[0][-1] in ".?!" for x in w)
        at += max(long, w[-1][2] + ORDER["rests"][k][inner - 1])
    said = lambda k, n: start[k] + WORDS[k][n][1]
    gone = lambda k, n: start[k] + WORDS[k][n][2]
    end = round(round((gone("K1", -1) + 0.55) * 30) / 30, 4)
    m = dict(lift=0.0, finger=said("A1", 15) - .30, name=said("B1", 0) - .20, eureka=said("B1", 7) - .05, map=said("C1", 0) - .40, fleet=said("C2", 0) - .45, ready=said("C2", 5) - .30,
             stones=said("D1", 0) - .45, hand=said("D1", 4) - .15, nose=said("D2", 0) - .10, tail=said("D2", 7) - .15, drop=said("D2", 16) - .05, rope=said("E1", 0) - .30, wait=said("F1", 0) - .30,
             count=said("F2", 0) - .30, feast=said("G1", 0) - .35, order=said("H1", 0) - .30, circles=said("I1", 0) - .30, foot=gone("I1", -1) + .30, dark=gone("I1", -1) + 1.15,
             thorns=said("J1", 0) - .35, shapes=said("J2", 0) - .25, like=said("K1", 0) - .30, sand=said("K1", 5) - .30, end=end)
    m = {k: round(m[k], 3) for k in STAGE}
    assert all(a < b for a, b in zip(list(m.values()), list(m.values())[1:])), m
    spoken = {k: [round(start[k] + w[1], 3) for w in WORDS[k]] for k in KEYS}
    text = json.dumps({"fps": 30, "duration": end, "beat": round(end / BEATS, 6), "marks": m, "stage": STAGE, "voice": [[k, 0, None, round(start[k], 3)] for k in KEYS], "said": spoken}, indent=1)
    (HERE.parent / "src" / "score.json").write_text(re.sub(r"\[\s+([^\[\]]*?)\s+\]", lambda x: "[" + re.sub(r"\s+", " ", x.group(1)) + "]", text) + "\n")
    names = list(m)
    print("  ".join(f"{k} {m[k]:.2f}" + (f" ({(STAGE[n] - STAGE[k]) / (m[n] - m[k]):.2f}x)" if n else "") for k, n in zip(names, names[1:] + [None])))
    print(f"{end} s, {round(end * 30)} pictures, {60 * BEATS / end:.1f} beats a minute")


if __name__ == "__main__":
    main()
