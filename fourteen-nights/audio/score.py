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
BEATS = 132                                                    # the music has so many beats (33 bars), the film is exactly as long
CUT = {"K2": 5}                                                # of this passage only the first words are heard: the rest of the sentence is the beginning of the film


def main():
    at, start = 0.14, {}
    for k in KEYS:                                             # one passage after the other, with the rests that were written for them
        start[k] = at
        w, long = WORDS[k], sf.info(HERE / "takes" / f"{k}.wav").duration
        inner = sum(x[0][-1] in ".?!" for x in w)
        at += max(long if k not in CUT else 0, w[(CUT.get(k) or 0) - 1 if k in CUT else -1][2] + ORDER["rests"][k][min(inner, len(ORDER["rests"][k])) - 1])
    said = lambda k, n: start[k] + WORDS[k][n][1]
    word = lambda k, text, nth=0: [i for i, x in enumerate(WORDS[k]) if x[0].strip(".,:?!").lower() == text][nth]
    end = round(round((start["K2"] + WORDS["K2"][CUT["K2"]][2] + 0.34) * 30) / 30, 4)
    s = lambda k, text, nth=0, early=0.0: said(k, word(k, text, nth)) - early
    m = dict(hook=0.0, change=s("A1", "and", 0, .10), sardis=said("A2", 0) - .35, croesus=s("A2", "the", 1, .05), river=said("B1", 0) - .30, coins=s("B1", "and", 0, .12), strike=s("B1", "pure", 0, .02),
             more=said("C1", 0) - .20, oracle=s("C1", "he", 1, .05), toss=s("C1", "should", 0, .12), answer=said("C2", 0) - .15, attack=said("D1", 0) - .40, empire=s("D1", "a", 0, .10), own=s("D1", "his", 0, .10),
             gates=said("E1", 0) - .40, cliff=s("E1", "but", 0, .15), nobody=s("E1", "nobody", 0, .10), drop=said("F1", 0) - .32, down=s("F1", "he", 0, .15), picked=s("F1", "picked", 0, .16), back=s("F1", "and", 0, .06), watch=s("F1", "someone", 0, .42), path=said("G1", 0) - .35,
             fell=s("G1", "and", 0, .10), later=said("H1", 0) - .35, same=s("H1", "same", 0, .08), mistake=s("H1", "same", 1, .05), letter=said("I1", 0) - .40, book=s("I1", "it", 0, .10), wake=said("I2", 0) - .10,
             thief=s("I2", "i", 0, .05), read=said("I3", 0) - .30, dig=said("J1", 0) - .40, found=s("J1", "they", 0, .12), whose=s("J1", "nobody", 0, .12), like=said("K1", 0) - .45, eyes=said("K2", 0) - .25, remember=s("K2", "remember", 0, .05), end=end)
    m = {k: round(v, 3) for k, v in m.items()}
    assert all(a < b for a, b in zip(list(m.values()), list(m.values())[1:])), m
    spoken = {k: [round(start[k] + w[1], 3) for w in WORDS[k]] for k in KEYS}
    voice = [[k, 0, round(WORDS[k][CUT[k]][2] + .06, 3) if k in CUT else None, round(start[k], 3)] for k in KEYS]
    text = json.dumps({"fps": 30, "duration": end, "beat": round(end / BEATS, 6), "marks": m, "stage": m, "voice": voice, "said": spoken}, indent=1)
    (HERE.parent / "src" / "score.json").write_text(re.sub(r"\[\s+([^\[\]]*?)\s+\]", lambda x: "[" + re.sub(r"\s+", " ", x.group(1)) + "]", text) + "\n")
    print("  ".join(f"{k} {v:.2f}" for k, v in m.items()))
    print(f"{end} s, {round(end * 30)} pictures, {60 * BEATS / end:.1f} beats a minute")


if __name__ == "__main__":
    main()
