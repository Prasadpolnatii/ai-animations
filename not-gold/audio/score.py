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
BAR = 2.0                                                      # about how long a bar of the music is; the film gets a whole number of them
AFTER = dict(A1=.52, A2=.72, B1=.42, B2=.80, C1=.62, C2=.62, D1=.52, D2=.95, E1=.74, E2=.88, F1=1.10, F2=.62, F3=.92, G1=1.00, H1=.90, H2=.42, H2b=.72, H3=1.05, I1=1.05, J1=.95, K1=.62, K2=.42)          # the rest after each passage
WAIT = {"A1": {4: .24}, "E1": {1: .52, 2: .58, 3: .55}, "H3": {3: .34, 6: .42}, "F1": {8: .22}, "J1": {4: .22}, "F2": {1: .12}, "G1": {4: .10, 6: .14, 11: .16}}        # a longer breath between two sentences: silence is put in, the words stay as he spoke them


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
    end = round(round((last("K2") + 0.34) * 30) / 30, 4)
    m = dict(hook=0.0, shines=s("A1", "it", 0, .16), stolen=said("A2", 0) - .28, signed=s("A2", "and", 0, .12), king=said("B1", 0) - .44, tonnes=s("B1", "almost", 0, .10), hall=said("B2", 0) - .20, forest=s("B2", "like", 0, .10),
             died=said("C1", 0) - .34, fifth=s("C1", "in", 0, .12), army=s("C1", "an", 0, .12), chariots=s("C1", "twelve", 0, .10), shishak=said("C2", 0) - .34, shoshenq=s("C2", "egypt", 0, .10), wall=s("C2", "and", 0, .12),
             karnak=said("D1", 0) - .30, ropes=s("D1", "a", 0, .12), men=s("D1", "and", 0, .08), place=said("D2", 0) - .28, read=s("D2", "read", 0, .10), map=s("D2", "becomes", 0, .10),
             gibeon=s("E1", "gibeon"), bethshean=s("E1", "beth-shean"), taanach=s("E1", "taanach"), megiddo=s("E1", "megiddo"), stone=said("E2", 0) - .20, name=s("E2", "his", 0, .10),
             missing=said("F1", 0) - .36, prize=s("F1", "the", 0, .10), jerusalem=s("F1", "jerusalem", 0, .08), why=said("F2", 0) - .20, paid=s("F2", "many", 0, .10), took=s("F2", "he", 0, .14), even=s("F2", "even", 0, .10), still=said("F3", 0) - .30, gone=s("F3", "the", 1, .10),
             where=said("G1", 0) - .36, nobody=s("G1", "nobody", 0, .10), bracelet=s("G1", "but", 0, .12), inside=s("G1", "and", 0, .12), newking=said("H1", 0) - .40, made=s("H1", "he", 0, .10), bronze=s("H1", "of", 0, .08),
             walk=said("H2", 0) - .34, guards=s("H2", "the", 1, .10), away=said("H2b", 0) - .24, same1=said("H3", 0) - .20, same2=s("H3", "the", 1, .10), nogold=s("H3", "no", 0, .08),
             began=said("I1", 0) - .42, strong=s("I1", "when", 0, .10), left=s("I1", "he", 1, .10), lost=s("I1", "then", 0, .10), people=said("J1", 0) - .40, heart=s("J1", "god", 0, .10), informative=said("K1", 0) - .34, again=said("K2", 0) - .30, look=s("K2", "look", 0, .08), end=end)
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
