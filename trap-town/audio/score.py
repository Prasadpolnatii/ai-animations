"""The clock of the film. The voice leads: every scene begins with the word it belongs to.

    python3 audio/score.py     # audio/takes/words.json -> src/score.json

"marks": when a moment is seen in the film (it moves with the voice). "stage": the same moment on the clock on which the scenes were rehearsed (it never moves).
Between two marks the stage runs a little faster or slower (audio/clock.py, lens/kit.h).
"""
import json, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent; TAKE = json.loads((HERE / "takes" / "words.json").read_text()); L = TAKE["lines"]; BAR = 2.5
STAGE = json.loads((HERE / "stage.json").read_text()) if (HERE / "stage.json").exists() else None


def word(line, text, nth=0):
    bare = lambda w: re.sub(r"[^a-z0-9’]", "", w.lower()); return [w for w in L[line] if bare(w[0]) == text][nth]


def marks():
    s = lambda line, n=0: L[line][n][1]; w = lambda *a: word(*a)[1]; close = lambda line: L[line][-1][2]
    end = round(TAKE["end"] / BAR) * BAR if "estimate" in TAKE["source"] else TAKE["end"]
    return dict(town=0, reveal=w("thief", "thief") + .05, gas=s("gas") - .05, billions=s("billions") - .05, light=s("prove") - .05, sheets=s("honest") - .05, names=s("names") - .08, o=s("ogl"), g=s("ogl", 1), l=s("ogl", 2), e=s("ea", 1) - .05, a=s("ea", 2) + .04,
                lock=s("agloe") + .10, cross=s("set") - .12, low=s("houses") + .10, wait=s("waited") - .16, glass=s("oneday") - .12, snap=s("caught") + .04, slide=s("nothing") - .05, race=s("look") - .10, real=s("stood") + .30, named=s("agloe2"),
                porch=s("usual") - .12, sign=w("become", "become") - .1, deed=s("family") - .10, coin=s("dollar") - .06, shadow=w("buyer", "was") - .1, down=w("buyer", "building") + .35, dawn=s("never") - .10, flip=s("stayed") - .08,
                phone=w("stayed", "even") + .05, wipe=L["deleted"][1][2] - .02, fall=w("deleted", "deleted") - .04, atlas=s("london") - .12, hundred=w("london", "hundred"), fold=s("subscribe") - .12, cover=w("subscribe", "subscribe") - .02, ring=s("because") - .12, end=end)


if __name__ == "__main__":
    m = {k: round(v, 3) for k, v in marks().items()}; STAGE = STAGE or {k: round(v, 2) for k, v in m.items()}; (HERE / "stage.json").write_text(json.dumps(STAGE) + "\n"); assert list(m) == list(STAGE) and all(a < b for a, b in zip(list(m.values()), list(m.values())[1:])), m
    end = m["end"]; bars = round(end / BAR); said = {k: [round(w[1], 3) for w in v] + [round(v[-1][2], 3)] for k, v in L.items()}
    text = json.dumps({"fps": 30, "duration": end, "bars": bars, "beat": round(end / bars / 4, 6), "source": TAKE["source"], "marks": m, "stage": STAGE, "said": said}, indent=1)
    (HERE.parent / "src" / "score.json").write_text(re.sub(r"\[\s+([^\[\]]*?)\s+\]", lambda x: "[" + re.sub(r"\s+", " ", x.group(1)) + "]", text) + "\n")
    k = list(m); print("  ".join(f"{x} {m[x]:.2f}" for x in k)); print("speed of the stage:", "  ".join(f"{a}>{(STAGE[b] - STAGE[a]) / (m[b] - m[a]):.2f}" for a, b in zip(k, k[1:]))); print(f"{end} s, {round(end * 30)} pictures, {bars} bars, {240 * bars / end:.2f} beats a minute")
