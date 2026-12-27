"""The clock of the film. The voice leads: every scene begins on the beat that is nearest to the word it belongs to.

    python audio/score.py     # audio/takes/*-told.json -> src/score.json (marks, and where each passage of the voice lies)

The film runs in a circle and is a whole number of beats long. The scenes keep the clock on which they were directed ("stage"): audio/clock.py
and lens/kit.h lead from one clock to the other.
"""
import json
import pathlib
import re

import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
WORDS = {k: json.loads((HERE / "takes" / f"{k}-told.json").read_text()) for k in "ABCDE"}
(HERE / "takes" / "words.json").write_text(json.dumps(WORDS) + "\n")
BEAT = 2292 / 30 / 102                                                         # the pulse of the music, in seconds (80 a minute): 102 beats are exactly 2292 pictures
QUIET = 2.0                                                                   # at least so long nobody speaks before the end passage
# passage: where its take begins in the film. A is one breath that runs over the end of the film into its beginning.
LOOP = WORDS["A"][12][1] - 0.13                                              # "... tells you, | the writing is on the wall"
START = {"B": 0, "C": 0, "D": 0, "E": 0}
# when each of these moments happens on the stage: every camera, light and movement in lens/ is written for this clock
STAGE = dict(street=0, turn=4.4, city=7.6, hall=11.6, hand=16.0, nobody=19.2, king=21.2, read=23.2, drop=27.2, dig=29.6, clay=36.0, son=39.6, father=44.8, first=46.42, second=48.11,
             third=49.29, daniel=51.2, scales=54.8, one=55.21, two=56.3, weigh=57.26, divide=58.16, light=61.1, river=62.4, ruin=65.6, fall=71.6, like=75.392, end=80.0)


def said(take, n):
    """When the n-th word of a passage (counted from 0) begins and ends, in the film."""
    w = WORDS[take][n]
    return START[take] + w[1], START[take] + w[2]


def beat(t, part=1.0):
    return round(round(t / (BEAT * part)) * BEAT * part, 3)


def main():
    m = {"street": 0.0}
    m["turn"] = beat(WORDS["A"][-1][2] - LOOP - 0.02, 0.5)                    # the bricks turn when the question is asked
    m["city"] = m["turn"] + 4 * BEAT
    START["B"] = m["city"] + 0.55 - WORDS["B"][0][1]
    m["hand"] = beat(said("B", 17)[0] - 0.1, 0.5)                              # "a hand"
    m["hall"] = beat(m["city"] + (m["hand"] - m["city"]) * 4.0 / 8.4, 0.5)       # the flight over the city and the feast run equally fast
    m["nobody"] = beat(said("B", 27)[0] - 0.28, 0.5)
    m["king"] = beat(said("B", 31)[0] - 0.12, 0.5)                             # "The king"
    m["read"] = beat(said("B", 35)[0], 0.5)
    m["drop"] = beat(said("B", 47)[0] + 0.12, 0.5)                             # "Third?"
    m["dig"] = beat(max(m["drop"] + 2.1, said("B", 50)[1] + 0.35), 0.5)
    START["C"] = m["dig"] + 0.45 - WORDS["C"][0][1]
    m["clay"] = beat(said("C", 12)[0] + 0.1, 0.5)                              # "his name"
    m["son"] = beat(said("C", 22)[0] + 0.2, 0.5)                               # "He was only the son"
    m["father"] = beat(said("C", 37)[1] + 0.2, 0.5)                            # "desert."
    m["first"], m["second"], m["third"] = (round(said("C", n)[0], 2) for n in (42, 46, 47))
    m["daniel"] = beat(said("C", 52)[1] + 0.5, 0.5)
    START["D"] = m["daniel"] + 0.30 - WORDS["D"][0][1]
    m["scales"] = beat(said("D", 8)[0] - 0.45, 0.5)
    m["one"], m["two"], m["weigh"], m["divide"] = (round(said("D", n)[0] + 0.05, 2) for n in (8, 9, 10, 11))
    m["light"] = round(said("D", 20)[0], 2)                                     # "too light"
    m["river"] = beat(said("D", 21)[0] + 0.1, 0.5)
    m["ruin"] = beat(said("D", 30)[1] + 0.4, 0.5)
    START["E"] = m["ruin"] + 0.35 - WORDS["E"][0][1]
    m["fall"] = beat(said("E", 14)[0], 0.5)                                    # "fell"
    END = round(np.ceil((START["E"] + WORDS["E"][-1][2] + QUIET + LOOP + 0.02) / BEAT) * BEAT, 3)          # a whole number of beats: the end is the beginning
    m["like"] = round(END - LOOP - 0.02, 3)
    m["end"] = END
    m = {k: round(m[k], 3) for k in STAGE}
    voice = [["A", round(WORDS["A"][12][1] - 0.10, 3), None, round(0.13 - 0.10, 3)]] + [[k, 0, None, round(START[k], 3)] for k in "BCDE"] + [["A", 0, round(WORDS["A"][11][2] + 0.03, 3), m["like"]]]
    old = m["like"] - (START["E"] + WORDS["E"][-1][2])
    where = {**START, "A": m["like"]}
    spoken = {k: [round((0.13 - WORDS["A"][12][1] if k == "A" and i >= 12 else where[k]) + w[1], 3) for i, w in enumerate(WORDS[k])] for k in "ABCDE"}          # when he says each word: the titles belong to them
    text = json.dumps({"fps": 30, "duration": END, "beat": BEAT, "marks": m, "stage": STAGE, "voice": voice, "said": spoken}, indent=1)
    (HERE.parent / "src" / "score.json").write_text(re.sub(r"\[\s+([^\[\]]*?)\s+\]", lambda x: "[" + re.sub(r"\s+", " ", x.group(1)) + "]", text) + "\n")
    names = list(m); print("  ".join(f"{k} {m[k]:.2f}" + (f" ({(STAGE[n] - STAGE[k]) / (m[n] - m[k]):.2f}x)" if n else "") for k, n in zip(names, names[1:] + [None])))
    print(f"{END} s, {END / BEAT:.0f} beats, {60 / BEAT:.0f} a minute | quiet before the end passage:", round(old, 2), "s |", ", ".join(f"{k} {START[k]:.2f}..{START[k] + WORDS[k][-1][2]:.2f}" for k in "BCDE"))


if __name__ == "__main__":
    main()
