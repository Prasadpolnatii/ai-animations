"""Level the narration lines (run after make_vo.py): a gentle speech compressor, then every line
to the same loudness, with a peak limiter. Rewrites public/audio/vo/*.wav in place.

    python3 audio/level_vo.py                              # every line
    python3 audio/level_vo.py public/audio/vo/intro.wav    # just the lines named

Target: about -16.5 dBFS RMS per line, peaks at or under 0.78 (headroom for music and effects underneath). With the score ducked under the
voice (src/components/Soundtrack.tsx) the narration sits about 10 dB over the music.
"""

import glob
import sys
import os

import numpy as np
from scipy.io import wavfile
from scipy.signal import lfilter

HERE = os.path.dirname(os.path.abspath(__file__))
VO = os.path.join(os.path.dirname(HERE), "public", "audio", "vo")
TARGET_RMS_DB = -16.5
PEAK = 0.78


def envelope(x: np.ndarray, sr: int, attack_ms: float, release_ms: float) -> np.ndarray:
    a = np.exp(-1.0 / (sr * attack_ms / 1000))
    r = np.exp(-1.0 / (sr * release_ms / 1000))
    env = np.empty_like(x)
    level = 0.0
    for i, v in enumerate(np.abs(x)):
        coef = a if v > level else r
        level = coef * level + (1 - coef) * v
        env[i] = level
    return env


def compress(x: np.ndarray, sr: int, threshold_db: float = -28.0, ratio: float = 4.0) -> np.ndarray:
    env = envelope(x, sr, 8, 120)
    level_db = 20 * np.log10(env + 1e-9)
    over = np.maximum(0.0, level_db - threshold_db)
    gain_db = -over * (1 - 1 / ratio)
    return x * 10 ** (gain_db / 20)


def limit(x: np.ndarray, sr: int, ceiling: float) -> np.ndarray:
    # Look-ahead peak limiter: gain follows the peaks 5 ms early, releases over 80 ms.
    look = int(0.005 * sr)
    peak = np.abs(np.concatenate([x[look:], np.zeros(look)]))
    need = np.minimum(1.0, ceiling / np.maximum(peak, 1e-9))
    rel = np.exp(-1.0 / (sr * 0.08))
    gain = np.empty_like(need)
    g = 1.0
    for i, n in enumerate(need):
        g = n if n < g else rel * g + (1 - rel) * n
        gain[i] = g
    return x * lfilter([0.5, 0.5], [1.0], gain)


def main(paths: list[str]) -> None:
    for path in paths or sorted(glob.glob(os.path.join(VO, "*.wav"))):
        sr, x = wavfile.read(path)
        x = x.astype(np.float64)
        if x.dtype.kind == "i" or np.abs(x).max() > 1.5:
            x = x / 32768.0
        if x.ndim > 1:
            x = x.mean(axis=1)
        y = compress(x, sr)
        voiced = y[np.abs(y) > 0.01]
        rms_db = 20 * np.log10(np.sqrt(np.mean(voiced**2)) + 1e-12)
        y = y * 10 ** ((TARGET_RMS_DB - rms_db) / 20)
        y = limit(y, sr, PEAK)
        wavfile.write(path, sr, (np.clip(y, -1, 1) * 32767).astype(np.int16))
        print(f"{os.path.basename(path):10s} rms {TARGET_RMS_DB:.0f} dBFS, peak {np.abs(y).max():.2f}")


if __name__ == "__main__":
    main(sys.argv[1:])
