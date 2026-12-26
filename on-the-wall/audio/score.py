"""The clock of the film. The voice leads: every scene begins on the beat that is nearest to the word it belongs to.

    python audio/score.py     # audio/takes/*-told.json -> src/score.json (marks, and where each passage of the voice lies)

75 beats a minute, four beats to a bar (3.2 s); the film is 25 bars long and runs in a circle.
"""
import json
import pathlib

HERE = pathlib.Path(__file__).resolve().parent
WORDS = {k: json.loads((HERE / "takes" / f"{k}-told.json").read_text()) for k in "ABCDE"}
(HERE / "takes" / "words.json").write_text(json.dumps(WORDS) + "\n")
BEAT, BARS = 0.8, 25
END = BEAT * 4 * BARS
# passage: where its take begins in the film. A is one breath that runs over the end of the film into its beginning.
LOOP = WORDS["A"][12][1] - 0.13                                              # "... tells you, | the writing is on the wall"
START = {"B": 7.90, "C": 0, "D": 0, "E": 0}


def said(take, n):
    """When the n-th word of a passage (counted from 0) begins and ends, in the film."""
    w = WORDS[take][n]
    return START[take] + w[1], START[take] + w[2]


def beat(t, part=1.0):
    return round(round(t / (BEAT * part)) * BEAT * part, 3)


def main():
    m = {"street": 0.0}
    m["turn"] = beat(WORDS["A"][-1][2] - LOOP - 0.05, 0.5)                    # the bricks turn when the question is asked
    m["city"] = m["turn"] + 4 * BEAT
    START["B"] = m["city"] + 0.75 - WORDS["B"][0][1]
    m["hall"] = m["city"] + 5 * BEAT
    m["hand"] = beat(said("B", 17)[0] - 0.1, 0.5)                              # "a hand"
    m["nobody"] = beat(said("B", 27)[0] - 0.35, 0.5)
    m["king"] = beat(said("B", 31)[0] + 0.15, 0.5)
    m["read"] = beat(said("B", 35)[0], 0.5)
    m["drop"] = beat(said("B", 47)[0] + 0.15, 0.5)                             # "Third?"
    m["dig"] = beat(max(m["drop"] + 2.4, said("B", 50)[1] + 0.35), 0.5)
    START["C"] = m["dig"] + 0.55 - WORDS["C"][0][1]
    m["clay"] = beat(said("C", 12)[0] + 0.1, 0.5)                              # "his name"
    m["son"] = beat(said("C", 22)[0] + 0.25, 0.5)                              # "He was only the son"
    m["father"] = beat(said("C", 37)[1] + 0.35, 0.5)                           # "desert."
    m["first"], m["second"], m["third"] = (round(said("C", n)[0], 2) for n in (42, 46, 47))
    m["daniel"] = beat(said("C", 52)[1] + 0.55, 0.5)
    START["D"] = m["daniel"] + 0.35 - WORDS["D"][0][1]
    m["scales"] = beat(said("D", 8)[0] - 0.55, 0.5)
    m["one"], m["two"], m["weigh"], m["divide"] = (round(said("D", n)[0] + 0.05, 2) for n in (8, 9, 10, 11))
    m["light"] = round(said("D", 20)[0], 2)                                     # "too light"
    m["river"] = beat(said("D", 21)[0] + 0.1, 0.5)
    m["ruin"] = beat(said("D", 30)[1] + 0.45, 0.5)
    START["E"] = m["ruin"] + 0.40 - WORDS["E"][0][1]
    m["fall"] = beat(said("E", 14)[0], 0.5)                                    # "fell"
    m["like"] = round(END - LOOP - 0.02, 3)
    m["end"] = END
    voice = [["A", round(WORDS["A"][12][1] - 0.10, 3), None, round(0.13 - 0.10, 3)]] + [[k, 0, None, round(START[k], 3)] for k in "BCDE"] + [["A", 0, round(WORDS["A"][11][2] + 0.03, 3), m["like"]]]
    old = m["like"] - (START["E"] + WORDS["E"][-1][2])
    (HERE.parent / "src" / "score.json").write_text(json.dumps({"fps": 30, "duration": END, "beat": BEAT, "marks": m, "voice": voice}, indent=1) + "\n")
    print("  ".join(f"{k} {v:.2f}" for k, v in m.items()))
    print("quiet between the last word of E and the end passage:", round(old, 2), "s |", ", ".join(f"{k} {START[k]:.2f}..{START[k] + WORDS[k][-1][2]:.2f}" for k in "BCDE"))


if __name__ == "__main__":
    main()
