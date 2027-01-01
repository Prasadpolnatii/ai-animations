"""The clock of the film. The voice leads: every scene begins with the word it belongs to.

    python audio/score.py     # audio/takes/*-told.json -> src/score.json (marks, and where each passage of the voice lies)
"""
import json
import pathlib
import re

import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
KEYS = ["A1", "A2", "B1", "B2", "D1", "D2", "D3", "E1", "F1", "F2", "H1", "H2", "I1", "I2", "I3", "J1", "K1", "K2", "L1", "M1"]
WORDS = {k: json.loads((HERE / "takes" / f"{k}-told.json").read_text()) for k in KEYS}
BAR = 2.4                                                      # about how long a bar of the music is; the film gets a whole number of them
AFTER = dict(A1=.42, A2=.62, B1=.85, B2=1.45, D1=.50, D2=.55, D3=.80, E1=1.60, F1=.62, F2=3.30, H1=.80, H2=.80, I1=.62, I2=.62, I3=.80, J1=.95, K1=.55, K2=1.15, L1=.80, M1=0)       # the rest after each passage
WAIT = {"A1": {3: .30}, "A2": {16: .22}, "B1": {1: .62}, "B2": {2: .22, 8: .30}, "D2": {4: .32}, "D3": {10: .42}, "E1": {3: .50, 7: .55}, "F1": {5: .55, 7: .50, 8: .28, 9: .28, 10: .50}, "F2": {3: .62},
        "H2": {5: .42}, "I1": {5: .45}, "I2": {10: .40}, "J1": {13: .42}, "K1": {4: .30}, "K2": {6: .50}, "M1": {8: .35, 15: .45}}        # a longer breath between two sentences: silence is put in, the words stay as he spoke them


def main():
    at, start, voice, told = 0.30, {}, [], {}
    for k in KEYS:                                             # one passage after the other; where the pictures need time, the pause between two sentences grows
        w, long = WORDS[k], sf.info(HERE / "takes" / f"{k}.wav").duration
        start[k], cuts, shift, new, a = at, WAIT.get(k, {}), 0.0, [], 0.0
        for i, (q, x, y) in enumerate(w):
            if i in cuts:
                c = (w[i - 1][2] + x) / 2; voice.append([k, round(a, 3), round(c, 3), round(at + a + shift, 3)]); a, shift = c, shift + cuts[i]
            new.append([q, x + shift, y + shift])
        voice.append([k, round(a, 3), None, round(at + a + shift, 3)]); told[k] = new; at += max(long + shift, new[-1][2] + AFTER[k])
    said = lambda k, n: start[k] + told[k][n][1]
    word = lambda k, text, nth=0: [i for i, x in enumerate(told[k]) if x[0].strip(".,:?!").lower() == text][nth]
    s = lambda k, text, nth=0, early=0.0: said(k, word(k, text, nth)) - early
    last = lambda k: start[k] + told[k][-1][2]
    end = round(round((last("M1") + 0.62) * 30) / 30, 4)
    m = dict(hook=0.0, threw=s("A1", "a", 0, .15), lands=said("A2", 0) - .20, oldest=s("A2", "oldest", 0, .10), nobody=s("A2", "nobody", 0, .15), stop=said("B1", 0) - .02, first=s("B1", "we", 0, .10),
             jars=said("B2", 0) - .25, empty=s("B2", "almost", 0, .10), this1=s("B2", "not", 0, .10), inside=last("B2") + .12, copy=said("D1", 0) - .15, pen=s("D1", "a", 0, .20), missing=said("D2", 0) - .20, gap=s("D2", "missing", 0, .05),
             squeeze=s("D2", "another", 0, .18), name=said("D3", 0) - .25, dots=s("D3", "four", 0, .12), awe=s("D3", "out", 0, .10), rome=said("E1", 0) - .40, closes=s("E1", "somebody", 0, .28), dark=s("E1", "nobody", 0, .10),
             turns=said("F1", 0) - .55, falls=s("F1", "rome", 0, .12), caliphs=s("F1", "caliphs", 0, .10), crusaders=s("F1", "crusaders", 0, .10), sultans=s("F1", "sultans", 0, .10), rule=s("F1", "they", 0, .10), gone=s("F1", "and", 0, .10),
             stays=said("F2", 0) - .28, until=s("F2", "until", 0, .10), now=last("F2") + .05, scared=said("H1", 0) - .40, runs=s("H1", "runs", 0, .05), treasure=said("H2", 0) - .32, leather=s("H2", "and", 0, .12),
             worthless=said("I1", 0) - .28, shoemaker=s("I1", "a", 1, .15), seven=said("I2", 0) - .32, paper=s("I2", "new", 0, .12), misc=s("I2", "under", 0, .18), four=said("I3", 0) - .28, dollars=s("I3", "quarter", 0, .10),
             older=said("J1", 0) - .42, same=s("J1", "and", 0, .18), line=said("K1", 0) - .40, beside=s("K1", "it", 0, .12), grass=said("K2", 0) - .32, flower=s("K2", "flower", 0, .15), word=s("K2", "but", 0, .18), forever=s("K2", "forever", 0, .05),
             informative=said("L1", 0) - .40, empires=said("M1", 0) - .38, came=s("M1", "then", 0, .18), stone=s("M1", "stone", 0, .10), again=s("M1", "again", 0, .10), end=end)
    m = {k: round(v, 3) for k, v in m.items()}
    assert all(a < b for a, b in zip(list(m.values()), list(m.values())[1:])), [k for (k, a), b in zip(m.items(), list(m.values())[1:]) if a >= b]
    bars = round(end / BAR); spoken = {k: [round(start[k] + w[1], 3) for w in told[k]] + [round(last(k), 3)] for k in KEYS}        # the last number: where the passage ends
    (HERE / "takes" / "words.json").write_text(json.dumps({k: [[q, round(a, 3), round(b, 3)] for q, a, b in told[k]] for k in KEYS}) + "\n")
    text = json.dumps({"fps": 30, "duration": end, "beat": round(end / bars / 4, 6), "bars": bars, "marks": m, "voice": voice, "said": spoken}, indent=1)
    (HERE.parent / "src" / "score.json").write_text(re.sub(r"\[\s+([^\[\]]*?)\s+\]", lambda x: "[" + re.sub(r"\s+", " ", x.group(1)) + "]", text) + "\n")
    print("  ".join(f"{k} {v:.2f}" for k, v in m.items()))
    print(f"{end} s, {round(end * 30)} pictures, {bars} bars, {240 * bars / end:.1f} beats a minute")


if __name__ == "__main__":
    main()
