"""Cut the film into pieces that take equally long, one per computer: prints the matrix for .github/workflows/evergreen-4k.yml.
github_plan.py PIECES        the whole film; numbers after it draw just those pieces: github_plan.py 100 007 012
github_plan.py test          a few pictures from six shots, to try the machinery
A piece is a list of runs "SHOT FROM TO"; every run becomes one closed video file, so the join needs no second encode."""
import json, sys
CUT = [0, 270, 448, 630, 815, 1005, 1125, 1306, 1558, 1740, 1933, 2278, 2381, 2499, 2639, 2764, 2916, 3195, 3358, 3573, 3758, 4152, 4272]  # as in src/feature.h
COST = [11.8, 22.7, 11.4, 36.3, 38.0, 37.4, 33.5, 44.2, 33.8, 33.3, 14.8, 27.0, 12.0, 29.0, 14.2, 29.5, 17.0, 31.0, 12.0, 21.1, 15.4, 14.1]   # seconds per 4K picture, measured on one machine
LEAST = 8   # pictures in the shortest run

def whole(n):
    share = sum((CUT[i + 1] - CUT[i]) * COST[i] for i in range(22)) / n
    pieces, now, left = [], [], share
    for i in range(22):
        f, end = 0, CUT[i + 1] - CUT[i]
        while f < end:
            k = min(end - f, max(LEAST, round(left / COST[i])))
            if end - f - k < LEAST: k = end - f
            now.append((i + 1, f, f + k)); left -= k * COST[i]; f += k
            if left < 0.5 * LEAST * COST[i]: pieces.append(now); now = []; left += share
    if now: pieces.append(now)
    return pieces

def main(what, *only):
    pieces = [[(5, 118, 121), (1, 100, 103)], [(12, 60, 63), (21, 262, 265)], [(18, 130, 133), (22, 40, 43)]] if what == "test" else whole(int(what))
    if what != "test":
        got = sorted(r for p in pieces for r in p); want = 0
        for i in range(22):
            at = 0
            for s, a, b in got:
                if s == i + 1: assert a == at, (s, a, at); at = b
            assert at == CUT[i + 1] - CUT[i]; want += at
        assert want == 4272
    cost = lambda p: sum((b - a) * COST[s - 1] for s, a, b in p)
    pieces.sort(key=cost, reverse=True)   # the longest first, so no computer is left with a long piece at the end
    matrix = [{"n": f"{i + 1:03d}", "runs": "; ".join(f"{s:02d} {a} {b}" for s, a, b in p), "pictures": sum(b - a for _, a, b in p)} for i, p in enumerate(pieces)]
    print(json.dumps([m for m in matrix if not only or m["n"] in only]))

main(*sys.argv[1:])
