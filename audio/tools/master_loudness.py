#!/usr/bin/env python3
"""Deterministic -14 LUFS master: gentle compressor -> exact linear gain -> true-peak limiter.

ffmpeg's loudnorm can only stay linear when the needed gain fits under the true-peak
ceiling; for this narration it does not (+10.4 dB of gain vs -5 dBTP peaks), so it falls
back to dynamic mode and lands ~0.5 LU short. Here the gain is exact and only the sparse
peaks that would cross the ceiling are turned down, by a lookahead hold limiter computed
on a 4x-oversampled (true-peak) envelope.

usage: master_loudness.py PREMASTER.wav OUT_MASTER.wav [TARGET_LUFS=-14] [CEIL_DBTP=-1.5]
Writes 48 kHz / 24-bit PCM and OUT_MASTER.json with the measured stats.
"""
import json, subprocess, sys, tempfile, os
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import resample_poly
from scipy.ndimage import minimum_filter1d, uniform_filter1d

COMP = "acompressor=threshold=-26dB:ratio=3:attack=5:release=120:knee=6"
OS = 4                    # oversampling for true peak
HOLD_MS, SMOOTH_MS = 20, 8


def true_peak_env(x):
    up = np.abs(resample_poly(x, OS, 1))
    n = len(x)
    return up[: n * OS].reshape(n, OS).max(axis=1)


def limit(x, sr, ceil_lin):
    tp = true_peak_env(x)
    need = np.minimum(1.0, ceil_lin / np.maximum(tp, 1e-12))
    if need.min() >= 1.0:
        return x, 0.0, 0.0
    hold = int(sr * HOLD_MS / 1000) * 2 + 1
    smooth = int(sr * SMOOTH_MS / 1000) | 1
    g = minimum_filter1d(need, size=hold, mode="nearest")
    g = uniform_filter1d(g, size=smooth, mode="nearest")   # <= need at every peak (smooth < hold)
    reduced = float((g < 0.999).mean() * 100)
    return x * g, float(-20 * np.log10(g.min())), reduced


def main():
    src, out = sys.argv[1], sys.argv[2]
    target = float(sys.argv[3]) if len(sys.argv) > 3 else -14.0
    ceil_db = float(sys.argv[4]) if len(sys.argv) > 4 else -1.5
    with tempfile.TemporaryDirectory() as td:
        comp = os.path.join(td, "comp.wav")
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", src,
                        "-af", COMP, "-ar", "48000", "-c:a", "pcm_f32le", comp], check=True)
        x, sr = sf.read(comp, dtype="float64")
    meter = pyln.Meter(sr)
    ceil_lin = 10 ** ((ceil_db - 0.2) / 20)          # 0.2 dB margin for interpolation
    gain_db = target - meter.integrated_loudness(x)
    for _ in range(4):                                # limiter costs a little loudness: re-aim
        y, max_gr, pct = limit(x * 10 ** (gain_db / 20), sr, ceil_lin)
        lufs = meter.integrated_loudness(y)
        if abs(lufs - target) < 0.02:
            break
        gain_db += target - lufs
    sf.write(out, y, sr, subtype="PCM_24")
    y24, _ = sf.read(out, dtype="float64")
    stats = {
        "target_lufs": target, "ceiling_dbtp": ceil_db,
        "integrated_lufs": round(meter.integrated_loudness(y24), 2),
        "true_peak_dbtp": round(20 * np.log10(true_peak_env(y24).max()), 2),
        "sample_peak_dbfs": round(20 * np.log10(np.abs(y24).max()), 2),
        "linear_gain_db": round(gain_db, 2),
        "limiter_max_reduction_db": round(max_gr, 2),
        "limiter_active_pct_of_time": round(pct, 3),
        "compressor": COMP, "format": "48 kHz / 24-bit PCM mono",
        "duration_s": round(len(y24) / sr, 3),
    }
    with open(os.path.splitext(out)[0] + ".json", "w") as f:
        json.dump(stats, f, indent=2)
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()
