"""Rule 4: mix a reel's clean stems with sidechain ducking, then master to -14.5 LUFS / -1.0 dBTP.

Input STEMDIR (rendered by tools/render_stems.sh):
  voice.wav    narration only (vo.wav at -16 LUFS, volume 1)
  music.wav    music only, undocked
  sfx_bed.wav  continuous SFX (role bed), tier gains from src/lib/sfxMix.ts
  sfx_hit.wav  hits + whooshes
Output in STEMDIR (what tools/audio_audit.py reads):
  voice.wav    (re-levelled to -16 LUFS; the raw render is kept as voice_raw.wav)
  music.wav    music at -16 + MUSIC_REL LUFS, ducked by the voice (-6..-8 dB under speech, 350 ms release)
  sfx_bed.wav  beds ducked gently by the voice (~-3 dB)
  sfx.wav      ducked beds + hits
  mix.wav      voice + music + sfx
  master.wav   compressor -> gain -> 4x-oversampled limiter, -14.5 LUFS integrated, true peak <= -2.0 dBTP
               (a dB of headroom so the AAC-encoded MP4 stays under the -1.0 dBTP ceiling)

Usage: /home/user/tools/tts-venv/bin/python tools/mix_stems.py STEMDIR [--music-rel -12] [--fade-out 0.5]
       [--music-duck 7] [--bed-duck 3]
"""
import argparse
import os
import shutil
import subprocess
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy.signal import resample_poly

SR = 48000
VOICE_LUFS = -16.0
TARGET, TP_MAX = -14.5, -1.0
# the WAV master is limited a full dB under the -1.0 dBTP ceiling: AAC encoding adds up to ~0.9 dB of inter-sample
# overs (Sinai, Part 4: -1.31 dBTP master -> -0.45 dBTP MP4, refused by mux_final), so aim at -2.0 here
TP_WAV = -2.0


def read(p):
    x, r = sf.read(p, dtype="float32", always_2d=True)
    if x.shape[1] == 1:
        x = np.repeat(x, 2, axis=1)
    if r != SR:
        x = resample_poly(x, SR, r, axis=0).astype(np.float32)
    return x


def lufs(x):
    v = pyln.Meter(SR).integrated_loudness(x.astype(np.float64))
    return v if np.isfinite(v) else -70.0


def true_peak(x):
    return max(20 * np.log10(max(1e-10, np.abs(resample_poly(x[:, c].astype(np.float64), 4, 1)).max())) for c in range(x.shape[1]))


def win_rms_db(x, win=0.05):
    n = int(win * SR)
    m = len(x) // n
    y = x[: m * n].mean(axis=1).reshape(m, n)
    return 20 * np.log10(np.sqrt((y * y).mean(axis=1)) + 1e-10)


def ff(args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True)


def duck(src, key, out, depth_db, speech_db, release, talk):
    """sidechaincompress src under key, recalibrated until the median gain reduction while the narrator speaks
    (the `talk` mask of 50 ms windows) is within 0.75 dB of depth_db. Returns the achieved median reduction."""
    thr_db = speech_db - 12  # threshold 12 dB under loud speech
    over = 10.0  # first guess of how far speech sits over the threshold
    pre = win_rms_db(read(src))
    gr = 0.0
    for _ in range(4):
        ratio = max(1.05, min(20.0, 1 / max(0.05, 1 - depth_db / over)))  # over * (1 - 1/ratio) = depth
        ff(["-i", src, "-i", key, "-filter_complex",
            f"[0:a][1:a]sidechaincompress=threshold={10 ** (thr_db / 20):.5f}:ratio={ratio:.3f}:attack=20:release={release}"
            ":knee=4:detection=rms:link=average:makeup=1[o]", "-map", "[o]", "-ar", str(SR), "-c:a", "pcm_f32le", out])
        post = win_rms_db(read(out))
        k = min(len(talk), len(pre), len(post))
        sel = talk[:k] & (pre[:k] > -60)
        gr = float(np.median((pre[:k] - post[:k])[sel])) if sel.any() else 0.0
        if abs(gr - depth_db) <= 0.75 or gr <= 0:
            break
        over = max(depth_db + 0.5, gr / max(1e-3, 1 - 1 / ratio))  # effective overshoot implied by this pass
    return gr


def master(mix_path, out, fade_out):
    x = read(mix_path)
    dur = len(x) / SR
    gain, ceil = TARGET - lufs(x) + 1.0, TP_WAV - 0.4  # the compressor takes ~1 dB; corrected below
    for _ in range(5):
        fade = f",afade=t=out:st={dur - fade_out:.3f}:d={fade_out}" if fade_out > 0 else ""
        ff(["-i", mix_path, "-af",
            "aresample=192000,acompressor=threshold=-20dB:ratio=2.5:attack=10:release=150:makeup=1,"
            f"volume={gain:.2f}dB,alimiter=limit={10 ** (ceil / 20):.4f}:attack=1:release=60:level=disabled,aresample={SR}{fade}",
            "-c:a", "pcm_f32le", out])
        y = read(out)
        L, tp = lufs(y), true_peak(y)
        print(f"  master pass: gain {gain:+.2f} dB, ceiling {ceil:.2f} dBFS -> {L:.2f} LUFS, {tp:.2f} dBTP")
        if abs(L - TARGET) <= 0.15 and tp <= TP_WAV:
            return L, tp
        gain += TARGET - L
        if tp > TP_WAV:
            ceil -= tp - (TP_WAV - 0.1)
    return L, tp


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("dir")
    ap.add_argument("--music-rel", type=float, default=-12.0, help="music level vs voice before ducking (dB)")
    ap.add_argument("--music-duck", type=float, default=7.0)
    ap.add_argument("--bed-duck", type=float, default=3.0)
    ap.add_argument("--fade-out", type=float, default=0.5)
    ap.add_argument("--tp-wav", type=float, default=TP_WAV, help="true-peak target of the WAV master (dBTP)")
    ap.add_argument("--master-only", action="store_true", help="re-master the existing mix.wav only (used by mux_final.py)")
    a = ap.parse_args()
    globals()["TP_WAV"] = a.tp_wav
    if a.master_only:
        L, tp = master(os.path.join(a.dir, "mix.wav"), os.path.join(a.dir, "master.wav"), a.fade_out)
        print(f"  -> {os.path.join(a.dir, 'master.wav')}: {L:.2f} LUFS, {tp:.2f} dBTP (target {a.tp_wav} dBTP)")
        return 0
    d = a.dir
    p = lambda f: os.path.join(d, f)
    for f in ("voice.wav", "music.wav", "sfx_bed.wav", "sfx_hit.wav"):
        if not os.path.exists(p(f)):
            print(f"missing {p(f)}", file=sys.stderr)
            return 2
    if not os.path.exists(p("voice_raw.wav")):
        shutil.copy(p("voice.wav"), p("voice_raw.wav"))
        shutil.copy(p("music.wav"), p("music_raw.wav"))
        shutil.copy(p("sfx_bed.wav"), p("sfx_bed_raw.wav"))

    v = read(p("voice_raw.wav"))
    v *= 10 ** ((VOICE_LUFS - lufs(v)) / 20)
    m = read(p("music_raw.wav"))
    m *= 10 ** ((VOICE_LUFS + a.music_rel - lufs(m)) / 20)
    n = len(v)
    pad = lambda x: np.vstack([x, np.zeros((max(0, n - len(x)), 2), np.float32)])[:n]
    m = pad(m)
    sf.write(p("voice.wav"), v, SR, subtype="FLOAT")
    sf.write(p("music_lev.wav"), m, SR, subtype="FLOAT")

    vr = win_rms_db(v)
    speech = float(np.percentile(vr[vr > vr.max() - 40], 75))  # loud-ish speech level, 50 ms windows
    talk = vr > speech - 10
    gm = duck(p("music_lev.wav"), p("voice.wav"), p("music.wav"), a.music_duck, speech, 350, talk)
    gb = duck(p("sfx_bed_raw.wav"), p("voice.wav"), p("sfx_bed.wav"), a.bed_duck, speech, 400, talk)
    os.remove(p("music_lev.wav"))

    mu, bed, hit = pad(read(p("music.wav"))), pad(read(p("sfx_bed.wav"))), pad(read(p("sfx_hit.wav")))
    sfx = bed + hit
    sf.write(p("sfx.wav"), sfx, SR, subtype="FLOAT")
    sf.write(p("mix.wav"), v + mu + sfx, SR, subtype="FLOAT")
    print(f"  voice {lufs(v):.1f} LUFS (speech {speech:.1f} dBFS) | duck under speech: music {gm:.1f} dB, beds {gb:.1f} dB")
    L, tp = master(p("mix.wav"), p("master.wav"), a.fade_out)
    print(f"  -> {p('master.wav')}: {L:.2f} LUFS, {tp:.2f} dBTP")
    return 0


if __name__ == "__main__":
    sys.exit(main())
