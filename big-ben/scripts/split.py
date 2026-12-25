"""Share the 4K work between many computers, so that all of them finish at about the same time.

    python3 scripts/split.py draw 20            # Blender: shot 1 frame by frame, and the stills of the other shots
    python3 scripts/split.py draw 4 gears page  # only the pictures whose names start like this
    python3 scripts/split.py film 20            # the finished film: camera moves, grade, words
"""
import heapq
import json
import pathlib
import sys

SCORE = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text())
FPS = SCORE["fps"]
at = lambda t: round(t * FPS)  # noqa: E731


def pictures():
    """(scene, name, extra arguments, seconds on four cores at 4K, measured)"""
    yield "sky", "sky", "", 90
    yield "exterior", "parliament", "", 800
    for name, cost in (("city_back", 380), ("city_road", 210), ("city_rail", 220), ("city_bus", 20)):
        yield "exterior", name, "", cost
    for i in range(24):
        yield "gears", f"gears_{i:04d}", "", 170
    for name in ("plaque_lit", "plaque_dim"):
        yield "plaque", name, "", 150
    for name in ("page_ink", "page_gold"):
        yield "page", name, "", 150
    for v in "ab":
        yield "belfry", f"bells_{v}_rest", f"--view {v}", 165
        for note in ("Gs4", "Fs4", "E4", "B3"):  # a hammer's nine pictures stay together
            yield "belfry", f"bells_{v}_{note}_", f"--view {v}", 80
    yield "strike", "strike_rest", "", 200
    yield "strike", "strike_1,strike_2,strike_3,strike_4,strike_5,strike_6,strike_7,strike_8,strike_9", "", 100  # and 10
    for f in range(at(SCORE["shots"]["hook"][1])):
        yield "shot01", str(f), "", SHOT1


SHOT1 = 270
LOAD = 25  # seconds to build a scene before its first picture


def draw(n, only):
    todo = [p for p in pictures() if not only or any(p[1].startswith(o) or (p[0] == o) for o in only)]
    bins = [(0.0, i, {}) for i in range(n)]
    heapq.heapify(bins)
    for scene, name, extra, cost in sorted(todo, key=lambda p: -p[3]):
        # the emptiest computer, or a nearly as empty one that has this scene open already
        best = min(bins, key=lambda b: b[0] + (0 if (scene, extra) in b[2] else LOAD))
        bins.remove(best)
        load, i, jobs = best
        load += cost + (0 if (scene, extra) in jobs else LOAD)
        jobs.setdefault((scene, extra), []).append(name)
        bins.append((load, i, jobs))
    out = []
    for load, i, jobs in sorted(bins, key=lambda b: b[1]):
        if jobs:
            lines = [f"{scene} {','.join(sorted(names, key=lambda q: (len(q), q)))} {extra}".strip() for (scene, extra), names in jobs.items()]
            out.append({"n": f"{i:02d}", "jobs": ";".join(lines), "minutes": round(load / 60)})
    return out


# seconds for one finished 4K frame of each shot on four cores, measured
EFFORT = {"hook": 1.3, "city": 6.5, "gears": 2.0, "plaque": 2.2, "bells": 2.0, "page": 2.5, "parliament": 2.4, "strike": 2.2}
DIVE = 1.2, 15  # the city's last seconds go into the clock face: a huge picture, and slow


def effort(f):
    name, end = next((k, b) for k, (a, b) in SCORE["shots"].items() if at(a) <= f < at(b))
    return DIVE[1] if name == "city" and f >= at(end - DIVE[0]) else EFFORT[name]


def film(n):
    total, hook = at(SCORE["duration"]), at(SCORE["shots"]["hook"][1])  # shot 1 has its own pictures, so no piece runs across its end
    cost = [effort(f) for f in range(total)]
    first = max(1, round(n * sum(cost[:hook]) / sum(cost)))
    out = []
    for a, b, pieces, pictures_from in ((0, hook, first, "shot1"), (hook, total, n - first, "plates")):
        share, cuts, run = sum(cost[a:b]) / pieces, [a], 0.0
        for f in range(a, b):
            run += cost[f]
            if run >= share * len(cuts) and len(cuts) < pieces:
                cuts.append(f + 1)
        out += [{"from": p, "to": q - 1, "pictures": pictures_from} for p, q in zip(cuts, cuts[1:] + [b])]
    return [{"n": f"{i:02d}", **p} for i, p in enumerate(out)]


if __name__ == "__main__":
    what, n = sys.argv[1], int(sys.argv[2])
    print(json.dumps(draw(n, sys.argv[3:]) if what == "draw" else film(n)))
