"""The clock of the film. The voice leads: every scene begins with the word it belongs to.

    python audio/score.py     # audio/takes/*-told.json -> src/score.json (marks, and where each passage of the voice lies)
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
    last = lambda k: start[k] + WORDS[k][-1][2]
    end = round(round((last("I2") + 0.42) * 30) / 30, 4)
    m = dict(hook=0.0, drones=s("A1", "thousands", 0, .10), dive=said("A2", 0) - .20, wrong=s("A2", "and", 0, .15), moses=said("B1", 0) - .42, nebo=s("B1", "climbs", 0, .10),
             look=said("B2", 0) - .30, west=s("B2", "west", 0, .10), north=s("B2", "north", 0, .10), south=s("B2", "south", 0, .10), east=s("B2", "and", 0, .06),
             list=said("C1", 0) - .34, boring=s("C1", "it", 0, .10), map=s("C1", "but", 0, .12), flight=s("C1", "it", 1, .10),
             gilead=s("C2", "gilead"), dan=s("C2", "dan"), naphtali=s("C2", "naphtali"), ephraim=s("C2", "ephraim"), manasseh=s("C2", "manasseh"), judah=s("C2", "judah"), sea=s("C2", "sea"), negev=s("C2", "the", 1), jericho=s("C2", "jericho"), zoar=s("C2", "zoar"),
             could=said("D1", 0) - .40, calc=s("D1", "we", 0, .20), curve=s("D1", "and", 0, .10), yes=said("D2", 0) - .25, nosea=s("D2", "the", 0, .14), nodan=s("D2", "dan", 0, .14), tenth=s("D2", "nine", 0, .14), light=said("D3", 0) - .28, round=s("D3", "one", 0, .10), remember=s("D3", "remember", 0, .08),
             verse=said("E1", 0) - .36, saw=s("E1", "it", 0, .10), showed=s("E1", "it", 1, .10), whole=s("E1", "the", 2, .10), god=said("F1", 0) - .45, eyes=s("F1", "i", 0, .12), cross=s("F1", "but", 0, .16), dies=said("F2", 0) - .40, river=s("F2", "one", 0, .10),
             once=said("G1", 0) - .55, later=said("G2", 0) - .28, wake=s("G2", "three", 0, .10), beside=s("G2", "beside", 0, .12), two=s("G2", "one", 0, .10), where=said("H1", 0) - .30, tradition=s("H1", "the", 1, .10), tabor=s("H1", "mount", 0, .10), roundone=s("H1", "the", 2, .08), right=said("H2", 0) - .30, atlast=s("H2", "at", 0, .10),
             informative=said("I1", 0) - .30, next=said("I2", 0) - .30, closer=s("I2", "look", 0, .10), end=end)
    m = {k: round(v, 3) for k, v in m.items()}
    assert all(a < b for a, b in zip(list(m.values()), list(m.values())[1:])), [k for (k, a), b in zip(m.items(), list(m.values())[1:]) if a >= b]
    bars = round(end / BAR); spoken = {k: [round(start[k] + w[1], 3) for w in WORDS[k]] + [round(last(k), 3)] for k in KEYS}        # the last number: where the passage ends
    voice = [[k, 0, None, round(start[k], 3)] for k in KEYS]
    text = json.dumps({"fps": 30, "duration": end, "beat": round(end / bars / 4, 6), "bars": bars, "marks": m, "voice": voice, "said": spoken}, indent=1)
    (HERE.parent / "src" / "score.json").write_text(re.sub(r"\[\s+([^\[\]]*?)\s+\]", lambda x: "[" + re.sub(r"\s+", " ", x.group(1)) + "]", text) + "\n")
    print("  ".join(f"{k} {v:.2f}" for k, v in m.items()))
    print(f"{end} s, {round(end * 30)} pictures, {bars} bars, {240 * bars / end:.1f} beats a minute")


if __name__ == "__main__":
    main()
