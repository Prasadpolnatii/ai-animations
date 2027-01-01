"""The clock of the film. The voice leads: every scene begins with the word it belongs to.

    python audio/score.py     # audio/takes/*-told.json -> src/score.json (marks, and where each passage of the voice lies)
"""
import json
import pathlib
import re

import soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent
KEYS = ["A1", "A2", "B1", "B2", "C1", "C2", "D1", "D2", "E1", "E2", "F1", "F2", "G1", "G2", "H1", "L1"]
WORDS = {k: json.loads((HERE / "takes" / f"{k}-told.json").read_text()) for k in KEYS}
BAR = 2.4                                                      # about how long a bar of the music is; the film gets a whole number of them
AFTER = dict(A1=.50, A2=.62, B1=.55, B2=.80, C1=.45, C2=1.75, D1=.60, D2=.85, E1=.55, E2=1.55, F1=.50, F2=1.15, G1=2.20, G2=2.05, H1=1.65, L1=1.05)       # the rest after each passage
WAIT = {"A1": {}, "A2": {3: .22}, "B1": {10: .95}, "B2": {7: .32}, "C1": {3: .10, 14: .12}, "C2": {4: .30}, "D1": {1: .22}, "D2": {4: .30, 6: .42}, "E1": {7: .18, 10: .22}, "E2": {7: .35},
        "F1": {5: .28, 13: .10}, "F2": {6: .22, 16: .24}, "G1": {2: .32, 6: .22}, "G2": {}, "H1": {4: .75}, "L1": {}}        # a longer breath between two sentences: silence is put in, the words stay as he spoke them

def main():
    at, start, voice, told = 0.16, {}, [], {}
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
    end = round(round((last("L1") + AFTER["L1"]) * 30) / 30, 4)
    m = dict(hook=0.0, gol=s("A1", "goliath", 0, .05), hit=s("A1", "almost", 0, .02), notd=said("A2", 0) - .16, this1=s("A2", "this", 0, .16),
             most=said("B1", 0) - .30, six=s("B1", "six", 0, .05), span=s("B1", "span", 0, .02), three=s("B1", "almost", 0, .06), lost=said("B2", 0) - .28, gone=s("B2", "lost", 0, .05), nobody=s("B2", "nobody", 0, .12),
             then=said("C1", 0) - .55, y47=s("C1", "nineteen", 0, .05), less=s("C1", "less", 0, .10), another=s("C1", "another", 0, .15), throws=s("C1", "throws", 0, .0), into=said("C2", 0) - .12, something=s("C2", "and", 0, .10), breaks=s("C2", "breaks", 0, .02) + .22,
             scrolls=said("D1", 0) - .15, older=s("D1", "a", 0, .12), hunt=said("D2", 0) - .30, eleven=s("D2", "eleven", 0, .06), texts=s("D2", "more", 0, .08), cave4=said("E1", 0) - .32, thousands=s("E1", "thousands", 0, .06), onone=s("E1", "and", 0, .12), stands=s("E1", "stands", 0, .05),
             notsix=said("E2", 0) - .12, four=s("E2", "four", 0, .0), changed=said("F1", 0) - .30, test=s("F1", "they", 0, .14), copying=s("F1", "a", 0, .12), differ=said("F2", 0) - .20, tiny=s("F2", "most", 0, .12), letter=s("F2", "letter", 0, .26), spelling=s("F2", "spelling", 0, .10), aword=s("F2", "word", 0, .26), same=s("F2", "it", 0, .14),
             and2=said("G1", 0) - .34, threeor=s("G1", "three", 0, .10), every=s("G1", "in", 0, .14), boy=s("G1", "shepherd", 0, .10), stone2=s("G1", "stone", 0, .05), loose=last("G1") + .75, falls=said("G2", 0) - .25, down=s("G2", "falls", 0, .0) + .30,
             smaller=said("H1", 0) - .55, god=s("H1", "god", 0, .18), informative=said("L1", 0) - .40, again=last("L1") + .30, end=end)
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
