"""Two clocks. The film runs at the speed of the narrator (src/score.json: "marks"). The scenes were directed on a stage with a clock of its
own ("stage": the same moments as they were rehearsed). Between two marks the stage runs a little faster or slower, and its speed never jumps.

    stage(t): what the stage clock shows at second t of the film          film(s): when a moment of the stage is seen in the film
"""
import json
import pathlib

import numpy as np

SCORE = json.loads((pathlib.Path(__file__).resolve().parent.parent / "src" / "score.json").read_text())
KNOTS = sorted((SCORE["marks"][k], SCORE["stage"][k]) for k in SCORE["marks"])
X, Y = (np.array(v, float) for v in zip(*KNOTS))


def _slopes(x, y):
    """Monotone cubic (Fritsch and Butland): the same as in lens/kit.h."""
    h, d = np.diff(x), np.diff(y) / np.diff(x); m = np.empty(len(x)); m[0], m[-1] = d[0], d[-1]
    a, b = 2 * h[1:] + h[:-1], h[1:] + 2 * h[:-1]; m[1:-1] = (a + b) / (a / d[:-1] + b / d[1:]); return m


SLOPE = _slopes(X, Y)


def stage(t):
    t = np.asarray(t, float); i = np.clip(np.searchsorted(X, t, "right") - 1, 0, len(X) - 2); h = X[i + 1] - X[i]; u = (t - X[i]) / h; v = 1 - u
    y = Y[i] * (1 + 2 * u) * v * v + SLOPE[i] * h * u * v * v + Y[i + 1] * u * u * (3 - 2 * u) - SLOPE[i + 1] * h * u * u * v
    y = np.where(t < X[0], Y[0] + SLOPE[0] * (t - X[0]), np.where(t > X[-1], Y[-1] + SLOPE[-1] * (t - X[-1]), y)); return float(y) if y.ndim == 0 else y


_T = np.linspace(X[0] - 4, X[-1] + 4, 140001)
_S = stage(_T)


def film(s):
    y = np.interp(s, _S, _T); return float(y) if np.ndim(y) == 0 else y
