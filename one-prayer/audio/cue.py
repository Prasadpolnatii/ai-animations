"""Fits the composed track to the film: the same music, cut only on its own beats, so that its moments meet the pictures.

    python audio/cue.py     # audio/music/march-of-kings.flac -> audio/music/fitted.wav      (needs rubberband-cli)

The track was made in Flow Music for this film. From the king on his wall to the prayer nothing is touched: 25 seconds,
moved as one piece. Only these places are edited:
  - one drum beat less before the map, and half a bar more on the ramp, so that the drive starts with the map, the horns with
    Jerusalem, and the drums stop at the king
  - one bar less after the prayer, so that the deep hit comes with the light
  - the finale a touch faster, so that its last hit comes just before the last words, not on them
"""
import json
import pathlib
import subprocess
import tempfile

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfiltfilt

HERE = pathlib.Path(__file__).resolve().parent
SCORE = json.loads((HERE.parent / "src" / "score.json").read_text())
M, DUR = SCORE["marks"], SCORE["duration"]
x, SR = sf.read(HERE / "music" / "march-of-kings.flac", always_2d=True)
SOFT = sosfiltfilt(butter(2, [40, 2500], "band", fs=SR, output="sos"), x.mean(1))
BEAT = 0.5677                                             # of the first part; from the oud on it is 60 / 130


def match(a, b, reach=0.035, length=0.30):
    """The point near `b` where the sound runs exactly like it does from `a` on, so that a cut between them cannot be heard."""
    n, k = int(length * SR), int(reach * SR); one = SOFT[int(a * SR) : int(a * SR) + n]; best = max(range(-k, k + 1, 8), key=lambda d: float(one @ SOFT[int(b * SR) + d : int(b * SR) + d + n]) / (np.linalg.norm(SOFT[int(b * SR) + d : int(b * SR) + d + n]) + 1e-9))
    return b + best / SR


def stretched(a, b, ratio, spare=0.25):
    """Seconds a to b of the track, `ratio` times as long, at the same pitch. Comes with `spare` seconds more at both ends."""
    lead = min(spare, a); piece = x[int((a - lead) * SR) : int((b + spare) * SR)]
    if abs(ratio - 1) < 1e-4: return piece, lead
    with tempfile.TemporaryDirectory() as d:
        sf.write(d + "/in.wav", piece * 0.4, SR, subtype="FLOAT"); subprocess.run(["rubberband", "-q", "-3", "-t", f"{ratio:.6f}", d + "/in.wav", d + "/out.wav"], check=True, stderr=subprocess.DEVNULL); out, _ = sf.read(d + "/out.wav", always_2d=True)      # turned down on the way in: it must not clip
    return out / 0.4, lead * ratio


def main():
    out = np.zeros((int(DUR * SR) + SR, 2))

    def lay(a, b, at, until, rise=0.006, fall=0.030):
        """Seconds a to b of the track, played from `at` until `until` in the film."""
        y, lead = stretched(a, b, (until - at) / (b - a)); i = int((lead - rise) * SR); n = int((rise + until - at + fall) * SR); y = y[max(0, i) : max(0, i) + n].copy(); start = int(at * SR) - (int(rise * SR) if i >= 0 else int(lead * SR))
        r, f = int(rise * SR), int(fall * SR); y[:r] *= (0.5 - 0.5 * np.cos(np.pi * np.arange(r) / r))[:, None]; y[-f:] *= (0.5 + 0.5 * np.cos(np.pi * np.arange(f) / f))[:, None]
        if start < 0: y, start = y[-start:], 0
        y = y[: len(out) - start]; out[start : start + len(y)] += y
        print(f"  {a:6.2f}-{b:6.2f} of the track  ->  {at:6.2f}-{until:6.2f} in the film   x{(until - at) / (b - a):.3f}")

    # 1 the army: eight beats become seven, and the drive comes in with the map
    first, drive = 0.497, 5.040; gone = 3.905; back = match(gone, gone + BEAT); k = M["map"] / (gone - first + drive - back); cut = (gone - first) * k
    lay(first, gone, 0, cut, rise=0.001); lay(back, drive, cut, M["map"])
    # 2 the drive: half a bar comes twice; the horns come in with Jerusalem and ring out over the king's seal
    horns = 11.872; again = 7.308 + 2 * BEAT; to = match(again, 7.308); k = (M["next"] - M["map"]) / (again - drive + horns - to); cut = M["map"] + (again - drive) * k
    lay(drive, again, M["map"], cut); lay(to, horns, cut, M["next"]); lay(horns, 14.75, M["next"], M["next"] + (14.75 - horns) * 1.09, fall=0.25)
    # 3 from the king to the prayer, untouched; the stop at 39.75 falls on the moment he kneels
    lay(14.93, 39.75, M["pray"] - 24.82, M["pray"], fall=0.10)
    # 4 the strings of the prayer, then the light with the deep hit one bar later
    light = M["night"] + 0.30; lay(40.17, 43.15, light - 2.98, light, rise=0.05, fall=0.06); lay(45.020, 50.600, light, M["home"])
    # 5 the way home, the record, the tunnel, the pool, the held breath: untouched
    lay(50.600, 66.95, M["home"], M["home"] + 16.35, fall=0.05)
    # 6 he sees
    see = M["see"] - 0.02; lay(67.166, 74.60, see, see + (74.60 - 67.166) * 0.959, fall=0.2)
    out = out[: int(DUR * SR)]; sf.write(HERE / "music" / "fitted.wav", out, SR, subtype="FLOAT"); print(f"fitted: {len(out) / SR:.2f} s, peak {np.abs(out).max():.2f}")


if __name__ == "__main__":
    main()
