"""The clock of the film. The voice leads: every scene begins with the word it belongs to.

    python audio/score.py     # audio/takes/*-told.json -> src/score.json (marks, and where each passage of the voice lies)

The scenes were directed on this very clock, so "stage" and "marks" are the same here.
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
BAR = 2.0                                                      # about how long a bar of the music is; the film gets a whole number of them


def main():
    at, start = 0.30, {}
    for k in KEYS:                                             # one passage after the other, with the rests that were written for them
        start[k] = at
        w, long = WORDS[k], sf.info(HERE / "takes" / f"{k}.wav").duration
        inner = sum(x[0][-1] in ".?!" for x in w)
        at += max(long, w[-1][2] + ORDER["rests"][k][min(inner, len(ORDER["rests"][k])) - 1])
    said = lambda k, n: start[k] + WORDS[k][n][1]
    word = lambda k, text, nth=0: [i for i, x in enumerate(WORDS[k]) if x[0].strip(".,:?!").lower() == text][nth]
    s = lambda k, text, nth=0, early=0.0: said(k, word(k, text, nth)) - early
    end = round(round((start["J1"] + WORDS["J1"][-1][2] + 0.90) * 30) / 30, 4)
    m = dict(hook=0.0, photo=s("A1", "a", 0, .10), ship=said("A2", 0) - .45, here=s("A2", "right", 0, .10), nights=s("A2", "for", 0, .12), bible=said("A3", 0) - .30, sailor=s("A3", "and", 0, .22), maths=s("A3", "maths", 0, .10),
             people=said("B1", 0) - .40, paul=s("B1", "one", 0, .15), wind=said("C1", 0) - .40, name=s("C1", "euraquilo", 0, .05), nowhere=s("C1", "that", 0, .15), mistake=s("C1", "some", 0, .12), tunisia=said("C2", 0) - .30, stone=s("C2", "carved", 0, .15), compass=s("C2", "roman", 0, .10),
             dark=said("D1", 0) - .50, cargo=s("D1", "they", 0, .12), hope=s("D1", "then", 0, .15), desk=said("E1", 0) - .45, far=s("E1", "how", 0, .15), answer=said("E2", 0) - .25, thirteen=s("E2", "thirteen", 0, .06), hour=s("E2", "one", 0, .05), minutes=s("E2", "twenty-one", 0, .05), land=said("E3", 0) - .20, fourteenth=s("E3", "fourteenth", 0, .08), felt=s("E3", "they", 0, .10),
             depth=said("F1", 0) - .35, twenty=s("F1", "twenty", 0, .10), fifteen=s("F1", "then", 0, .15), malta=s("F1", "both", 0, .15), anchors=said("G1", 0) - .40, pray=s("G1", "and", 0, .10), dawn=said("G2", 0) - .40, broke=s("G2", "broke", 0, .25), survived=s("G2", "and", 0, .15), all=s("G2", "all", 0, .12),
             host=said("H1", 0) - .40, strange=s("H1", "a", 0, .10), marble=s("H1", "but", 0, .15), wind2=said("I1", 0) - .15, time2=s("I1", "the", 1, .06), depth2=s("I1", "the", 2, .06), title2=s("I1", "the", 3, .06), check=s("I1", "all", 0, .15), writer=said("I2", 0) - .30, they=s("I2", "they", 0, .05), we=s("I2", "he", 0, .15), wrote=s("I2", "we", 0, .04), informative=said("J1", 0) - .35, end=end)
    m = {k: round(v, 3) for k, v in m.items()}
    assert all(a < b for a, b in zip(list(m.values()), list(m.values())[1:])), m
    bars = round(end / BAR); spoken = {k: [round(start[k] + w[1], 3) for w in WORDS[k]] for k in KEYS}
    voice = [[k, 0, None, round(start[k], 3)] for k in KEYS]
    text = json.dumps({"fps": 30, "duration": end, "beat": round(end / bars / 4, 6), "bars": bars, "marks": m, "stage": m, "voice": voice, "said": spoken}, indent=1)
    (HERE.parent / "src" / "score.json").write_text(re.sub(r"\[\s+([^\[\]]*?)\s+\]", lambda x: "[" + re.sub(r"\s+", " ", x.group(1)) + "]", text) + "\n")
    print("  ".join(f"{k} {v:.2f}" for k, v in m.items()))
    print(f"{end} s, {round(end * 30)} pictures, {bars} bars, {240 * bars / end:.1f} beats a minute")


if __name__ == "__main__":
    main()
