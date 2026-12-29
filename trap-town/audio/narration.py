"""The words of the film, in the order he says them, and when he says each of them.

    python3 audio/narration.py            -> audio/takes/words.json: {line: [[word, from, to], ...]} (seconds of the film)

As long as there is no recording, the times are worked out from the pace of this narrator in the channel's last film (13.18 letters a second)
and the rests written here. audio/voice.py replaces them by the times of the real recording; everything else (pictures, titles, music) reads only words.json.
"""
import json, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent; PACE = 13.18
# line, words, rest after it (seconds)
LINES = [("exist", "This town does not exist.", .34), ("put", "Somebody put it on the map…", .22), ("thief", "to catch a thief.", .42),
         ("gas", "American gas stations once gave road maps away for free.", .36), ("billions", "Billions of them.", .42),
         ("prove", "But how do you prove that a rival copied yours?", .42), ("honest", "Every honest map shows the same world.", .46),
         ("names", "So, around 1930, two mapmakers mixed up their initials.", .34), ("ogl", "O, G, L.", .28), ("ea", "And E, A.", .34), ("agloe", "Agloe.", .52),
         ("set", "They set it on an empty crossroads.", .34), ("houses", "No houses.", .36), ("people", "No people.", .50), ("showed", "If another map ever showed it, it was a copy.", .50),
         ("waited", "Then they waited.", .62), ("oneday", "And one day, there it was, on a famous rival’s map.", .36), ("caught", "Caught!", .86),
         ("rival", "But the rival said:", .26), ("nothing", "we copied nothing.", .32), ("real", "That town is real.", .32), ("look", "Go and look.", .62),
         ("andat", "And at the empty crossroads…", .52), ("stood", "stood a building.", .42), ("itsname", "Its name:", .34), ("agloe2", "Agloe.", .86),
         ("usual", "The usual story:", .24), ("owners", "its owners saw the name on a map, and believed it.", .36), ("become", "The fake town had become real.", .56),
         ("family", "But the family who sold the land suspects something else.", .40), ("price", "The price:", .30), ("dollar", "one dollar.", .44),
         ("buyer", "The buyer, they believe, was the rival itself, building a town to escape the trap.", .56), ("never", "It was never proved.", .74),
         ("stayed", "The name stayed on maps for decades, even on Google’s.", .46), ("deleted", "In 2014, somebody deleted it.", 1.16),
         ("london", "London’s street atlas was said to hide about a hundred such traps.", .54), ("subscribe", "If this was informative, then subscribe.", .48),
         ("because", "Because on your map, too, there may be a name…", .36), ("only", "and only the mapmaker knows:", .30)]
SPOKEN = {"1930": "nineteenthirty", "2014": "twentyfourteen", "O": "ohohoh", "G": "geegee", "L": "ellell", "E": "eeeeee", "A": "ayayay"}        # how long a number or a single letter takes to say


def estimate(first=.20, ease=1.0):
    out, t = {}, first
    for key, text, rest in LINES:
        W = []
        for w in text.split():
            bare = re.sub(r"[^A-Za-z0-9’]", "", w); n = len(re.sub("’", "", SPOKEN.get(bare, bare) if key in ("ogl", "ea", "names", "deleted") else bare)); d = max(.10, n / PACE)
            W.append([w, round(t, 3), round(t + d, 3)]); t += d + ease * (.15 if w[-1] == "," else .08 if w[-1] == ":" else 0)
        out[key] = W; t = W[-1][2] + rest * ease
    return out, t


if __name__ == "__main__":
    lo, hi = .5, 1.2
    for _ in range(40):                                        # the rests are chosen so that the film is 36 bars of 2.5 seconds long
        ease = (lo + hi) / 2; lo, hi = (lo, ease) if estimate(ease=ease)[1] > 90 else (ease, hi)
    W, end = estimate(ease=ease); (HERE / "takes").mkdir(exist_ok=True); (HERE / "takes" / "words.json").write_text(json.dumps({"source": "estimate", "end": round(end, 3), "lines": W}, ensure_ascii=False, indent=0).replace("\n", " ") + "\n")
    print("  ".join(f"{k} {v[0][1]:.2f}" for k, v in W.items())); print(f"ends at {end:.2f} s, rests x {ease:.2f}")
