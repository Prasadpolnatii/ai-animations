"""Audio QA gate for a reel. Run it before every final MP4 (tools/mux_final.py refuses to mux without a pass).

Inspects the three clean stems, the mastered mix and the reel's cue sheet, and FAILS with exact timestamps on:
  1. Voice masking   in any 0.3 s window with >= 0.15 s of speech, sfx louder than voice - 10 dB (continuous beds)
                     or voice - 6 dB (impacts / ticks / whooshes), both measured over the voiced 20 ms slices only
                     (a hit in a pause is not judged against a word tail).
  2. Scene bleed     a clip that spans a scene cut, SFX energy above -45 dBFS more than 0.1 s past a clip's end_s,
                     or SFX still sounding in the last 50 ms before a cut.
  3. Dirty drop      music or sfx above -45 dBFS inside a marked silent-drop window.
  4. Loudness / TP   master outside -14.5 +/- 0.5 LUFS integrated, or true peak above -1.0 dBTP.

Usage:
  python tools/audio_audit.py STEMDIR            # STEMDIR holds voice.wav music.wav sfx.wav master.wav cues.json
                                                 # (+ optional sfx_bed.wav: then beds are judged on their own stem)
  python tools/audio_audit.py --voice v.wav --music m.wav --sfx s.wav --master final.mp4 --cues cues.json
  options: --report out.json  --target -14.5  --tol 0.5  --tp -1.0  --floor -45  --gate 15

cues.json:
  {"duration_s": 57.4, "cuts_s": [18.0, 24.5], "drops_s": [[10.58, 10.96]],
   "clips": [{"name": "flood-surge", "role": "bed", "start_s": 21.6, "end_s": 24.35, "fade_out_s": 0.7}]}
  role is one of hit (< 0.8 s impacts, ticks, pops), whoosh (0.5-1.2 s transitions), bed (fire, water, wind, choir ...).

Exit code 0 = pass, 1 = fail, 2 = bad input.
"""
import argparse
import json
import os
import subprocess
import sys

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy.signal import resample_poly

EPS = 1e-10
FRAME = 1 / 30 + 0.005  # clip starts are quantised to video frames


def load(path, sr=None):
    """float32 (n, ch) array and sample rate; anything ffmpeg can decode (wav, mp4, m4a ...)."""
    if path.lower().endswith((".wav", ".flac")):
        x, r = sf.read(path, dtype="float32", always_2d=True)
        if sr is None or r == sr:
            return x, r
    r = sr or 48000
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vn", "-f", "f32le", "-ac", "2", "-ar", str(r), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2), r


def mono(x):
    return x.mean(axis=1)


def db(v):
    return 20 * np.log10(max(float(v), EPS))


def rms_windows(x, sr, win, hop):
    """(start_s, rms_dbfs) for each window."""
    n, h = int(win * sr), int(hop * sr)
    starts = np.arange(0, max(1, len(x) - n + 1), h)
    out = np.empty(len(starts))
    for i, s in enumerate(starts):
        seg = x[s:s + n]
        out[i] = db(np.sqrt(np.mean(seg * seg)) if len(seg) else 0)
    return starts / sr, out


def peak_blocks(x, sr, block=0.01):
    """(start_s, peak_dbfs) for consecutive 10 ms blocks."""
    n = int(block * sr)
    m = len(x) // n
    pk = np.abs(x[: m * n]).reshape(m, n).max(axis=1)
    return np.arange(m) * block, 20 * np.log10(np.maximum(pk, EPS))


def ranges(times, flags, step, extra=None):
    """Group consecutive flagged times into [start, end] ranges; extra(i) collects per-index payloads."""
    out, cur = [], None
    for i, (t, f) in enumerate(zip(times, flags)):
        if f:
            if cur and t - cur["end"] <= step * 1.5:
                cur["end"] = t
                cur["idx"].append(i)
            else:
                cur = {"start": t, "end": t, "idx": [i]}
                out.append(cur)
    for r in out:
        r["end"] += step
        if extra:
            extra(r)
        del r["idx"]
    return out


def fmt(t):
    return f"{int(t // 60)}:{t % 60:05.2f}"


def active(clips, a, b, roles=None):
    return [c for c in clips if c["start_s"] < b and c["end_s"] > a and (roles is None or c["role"] in roles)]


def voiced_windows(voice, others, sr, gate, win=0.3, hop=0.1, sub=0.02, min_voiced=0.15):
    """Per 0.3 s window, RMS of the voice and of each other stem over only the 20 ms slices where the voice is above
    the gate, so a hit sitting in a pause is not compared against a word tail. A window counts as speech when at
    least min_voiced seconds of it are voiced."""
    n = int(sub * sr)
    m = len(voice) // n
    pw = lambda x: (x[: m * n].reshape(m, n) ** 2).mean(axis=1)
    pv, po = pw(voice), [pw(x) if x is not None else None for x in others]
    on = 10 * np.log10(pv + EPS) > gate
    per, step = int(round(win / sub)), int(round(hop / sub))
    starts = np.arange(0, max(1, m - per + 1), step)
    t, v, speaking, outs = starts * sub, np.full(len(starts), -200.0), np.zeros(len(starts), bool), [np.full(len(starts), -200.0) if x is not None else None for x in po]
    for i, st in enumerate(starts):
        sel = on[st:st + per]
        if sel.sum() * sub < min_voiced:
            continue
        speaking[i] = True
        v[i] = 10 * np.log10(pv[st:st + per][sel].mean() + EPS)
        for o, x in zip(outs, po):
            if x is not None:
                o[i] = 10 * np.log10(x[st:st + per][sel].mean() + EPS)
    return t, v, speaking, outs


def check_masking(voice, sfx, sfx_bed, sr, clips, gate):
    t, v, speaking, (s, b) = voiced_windows(voice, [sfx, sfx_bed], sr, gate)
    fails = []
    for i in np.where(speaking)[0]:
        a, e = t[i], t[i] + 0.3
        act = active(clips, a, e)
        if not act:
            continue  # nothing is scheduled here; scene-bleed catches unlisted energy
        beds = [c for c in act if c["role"] == "bed"]
        if b is not None:
            if beds and b[i] > v[i] - 10:  # beds judged on their own stem
                fails.append((i, b[i] - (v[i] - 10), "bed", [c["name"] for c in beds]))
            if s[i] > v[i] - 6:
                fails.append((i, s[i] - (v[i] - 6), "all", [c["name"] for c in act]))
        else:
            limit = 10 if len(beds) == len(act) else 6  # only beds sounding: -10; any hit/whoosh in the window: -6
            if s[i] > v[i] - limit:
                fails.append((i, s[i] - (v[i] - limit), "bed" if limit == 10 else "hit", [c["name"] for c in act]))
    flags = np.zeros(len(t), bool)
    info = {}
    for i, ex, kind, names in fails:
        flags[i] = True
        cur = info.setdefault(i, {"excess": -99, "names": set(), "kind": kind})
        cur["excess"] = max(cur["excess"], ex)
        cur["names"].update(names)

    def extra(r):
        r["worst_excess_db"] = round(max(info[i]["excess"] for i in r["idx"]), 1)
        r["voice_dbfs"] = round(float(min(v[i] for i in r["idx"])), 1)
        r["sfx_dbfs"] = round(float(max(s[i] for i in r["idx"])), 1)
        r["rule"] = "continuous bed > voice-10 dB" if all(info[i]["kind"] == "bed" for i in r["idx"]) else "sfx > voice-6 dB"
        r["clips"] = sorted(set().union(*(info[i]["names"] for i in r["idx"])))

    out = ranges(t, flags, 0.1, extra)
    for r in out:
        r["end"] += 0.2  # last window covers 0.3 s
    return out


def check_bleed(sfx, sr, clips, cuts, floor):
    issues = []
    for c in clips:
        for cut in cuts:
            if c["start_s"] < cut - 1e-3 and c["end_s"] > cut + 1e-3:
                issues.append({"type": "clip spans cut", "start": cut, "end": c["end_s"], "clips": [c["name"]],
                               "detail": f'{c["name"]} {fmt(c["start_s"])}-{fmt(c["end_s"])} crosses the cut at {fmt(cut)}'})
    t, pk = peak_blocks(sfx, sr)
    covered = np.zeros(len(t), bool)
    for c in clips:
        covered[(t + 0.01 > c["start_s"] - FRAME) & (t < c["end_s"] + 0.1)] = True  # Remotion starts clips on a frame
    loud = pk > floor

    def blame(r):
        t0 = r["start"]
        before = [c for c in clips if c["end_s"] <= t0 + 1e-6]
        r["clips"] = [max(before, key=lambda c: c["end_s"])["name"]] if before else ["(no clip scheduled)"]
        r["max_dbfs"] = round(float(max(pk[i] for i in r["idx"])), 1)

    for r in ranges(t, loud & ~covered, 0.01, blame):
        r["type"] = "tail past end_s+0.1"
        r["detail"] = f'{r["clips"][0]} still at {r["max_dbfs"]} dBFS'
        issues.append(r)
    for cut in cuts:
        m = (t >= cut - 0.05) & (t + 0.01 <= cut + 1e-6)
        if m.any() and pk[m].max() > floor:
            names = [c["name"] for c in clips if c["start_s"] < cut and c["end_s"] > cut - 0.15]
            issues.append({"type": "sounding at cut", "start": cut - 0.05, "end": cut, "clips": names,
                           "max_dbfs": round(float(pk[m].max()), 1),
                           "detail": f"sfx at {pk[m].max():.1f} dBFS in the 50 ms before the cut at {fmt(cut)}"})
    return sorted(issues, key=lambda r: r["start"])


def check_drops(stems, sr, drops, floor):
    issues = []
    for name, x in stems.items():
        t, pk = peak_blocks(x, sr)
        for a, b in drops:
            m = (t >= a) & (t + 0.01 <= b)
            bad = m & (pk > floor)
            if bad.any():
                tb = t[bad]
                issues.append({"type": f"{name} in silent drop", "start": float(tb[0]), "end": float(tb[-1] + 0.01),
                               "drop": [a, b], "max_dbfs": round(float(pk[bad].max()), 1),
                               "detail": f"{name} up to {pk[bad].max():.1f} dBFS inside the drop {fmt(a)}-{fmt(b)}"})
    return issues


def check_master(x, sr, target, tol, tp_max):
    lufs = pyln.Meter(sr).integrated_loudness(x.astype(np.float64))
    tp = max(db(np.abs(resample_poly(x[:, ch].astype(np.float64), 4, 1)).max()) for ch in range(x.shape[1]))
    issues = []
    if abs(lufs - target) > tol:
        issues.append({"type": "loudness", "detail": f"integrated {lufs:.2f} LUFS, want {target} +/- {tol}"})
    if tp > tp_max:
        issues.append({"type": "true peak", "detail": f"true peak {tp:.2f} dBTP, ceiling {tp_max}"})
    return {"lufs": round(lufs, 2), "true_peak_dbtp": round(tp, 2)}, issues


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("dir", nargs="?")
    for k in ("voice", "music", "sfx", "sfx_bed", "master", "cues", "report"):
        ap.add_argument(f"--{k.replace('_', '-')}")
    ap.add_argument("--target", type=float, default=-14.5)
    ap.add_argument("--tol", type=float, default=0.5)
    ap.add_argument("--tp", type=float, default=-1.0)
    ap.add_argument("--floor", type=float, default=-45.0)
    ap.add_argument("--gate", type=float, default=15.0, help="speaking = voice window within this many dB of loud speech (p90)")
    a = ap.parse_args()
    if a.dir:
        for k, f in (("voice", "voice.wav"), ("music", "music.wav"), ("sfx", "sfx.wav"), ("sfx_bed", "sfx_bed.wav"),
                     ("master", "master.wav"), ("cues", "cues.json"), ("report", "audit.json")):
            p = os.path.join(a.dir, f)
            if getattr(a, k) is None and (k == "report" or os.path.exists(p)):
                setattr(a, k, p)
    missing = [k for k in ("voice", "music", "sfx", "master", "cues") if not getattr(a, k)]
    if missing:
        print("missing inputs:", ", ".join(missing), file=sys.stderr)
        return 2

    cues = json.load(open(a.cues))
    clips, cuts, drops = cues["clips"], cues.get("cuts_s", []), [tuple(d) for d in cues.get("drops_s", [])]
    v, sr = load(a.voice)
    mu, _ = load(a.music, sr)
    s, _ = load(a.sfx, sr)
    sb = load(a.sfx_bed, sr)[0] if a.sfx_bed else None
    n = min(len(v), len(mu), len(s), *( [len(sb)] if sb is not None else []))
    v, mu, s = mono(v[:n]), mono(mu[:n]), mono(s[:n])
    sb = mono(sb[:n]) if sb is not None else None
    master, msr = load(a.master)

    # speech gate: 0.3 s windows within --gate dB of the loud speech level (p90), never below -50 dBFS
    _, vw = rms_windows(v, sr, 0.3, 0.1)
    gate = max(-50.0, float(np.percentile(vw, 90)) - a.gate)

    report = {"inputs": {k: getattr(a, k) for k in ("voice", "music", "sfx", "sfx_bed", "master", "cues")},
              "speech_gate_dbfs": round(gate, 1)}
    report["masking"] = check_masking(v, s, sb, sr, clips, gate)
    report["bleed"] = check_bleed(s, sr, clips, cuts, a.floor)
    report["drops"] = check_drops({"music": mu, "sfx": s}, sr, drops, a.floor)
    report["master"], report["loudness"] = check_master(master, msr, a.target, a.tol, a.tp)
    total = sum(len(report[k]) for k in ("masking", "bleed", "drops", "loudness"))
    report["pass"] = total == 0

    print(f"AUDIO AUDIT  {a.master}")
    print(f"  master: {report['master']['lufs']} LUFS, {report['master']['true_peak_dbtp']} dBTP   "
          f"(speech gate {gate:.1f} dBFS, {len(clips)} clips, {len(cuts)} cuts, {len(drops)} drops)")
    sections = (("1 VOICE MASKING", "masking"), ("2 SCENE BLEED", "bleed"), ("3 SILENT DROPS", "drops"), ("4 LOUDNESS / TRUE PEAK", "loudness"))
    for title, k in sections:
        items = report[k]
        print(f"\n[{'FAIL' if items else 'pass'}] {title}" + (f"  ({len(items)})" if items else ""))
        for r in items:
            if k == "masking":
                print(f"   {fmt(r['start'])}-{fmt(r['end'])}  +{r['worst_excess_db']} dB over ({r['rule']})  "
                      f"voice {r['voice_dbfs']} / sfx {r['sfx_dbfs']} dBFS  <- {', '.join(r['clips'])}")
            elif k == "loudness":
                print(f"   {r['detail']}")
            else:
                print(f"   {fmt(r['start'])}-{fmt(r['end'])}  {r['type']}: {r['detail']}")
    print(f"\n{'PASS' if report['pass'] else f'FAIL ({total} issues)'}")
    if a.report:
        json.dump(report, open(a.report, "w"), indent=1, default=lambda o: sorted(o) if isinstance(o, set) else str(o))
    return 0 if report["pass"] else 1


if __name__ == "__main__":
    sys.exit(main())
