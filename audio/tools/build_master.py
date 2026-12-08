"""Build the narration master for "Israel's Enemies Wrote These".

Steps: trim the duplicate tail of file 03, stitch the six WAVs with the chosen
join gaps, add stone-room reverb + a slight EQ dip on the ancient quote lines,
and write a float pre-master plus the alignment data used for the timeline.
Loudness normalisation to -14 LUFS is done afterwards with ffmpeg (two-pass).

usage: build_master.py SOURCE_DIR TRANSCRIPT_DIR SCRIPT_MD OUT_DIR
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import fftconvolve, lfilter

sys.path.insert(0, os.path.dirname(__file__))
from align import (SECTIONS, ANCIENT_QUOTE_STARTS, load_script, align, find_phrase,
                   quote_spans, norm)

SRC, TX, SCRIPT, OUT = sys.argv[1:5]
FILES = [
    "01_Part1A_ColdOpen_to_Hazael",
    "02_Part1B_Hazael_to_HezekiahTunnel",
    "03_Part2A_HezekiahSeal_to_KetefHinnom",
    "04_Part2B_Babylon_to_CyrusIntro",
    "05_Part3A_Cyrus_to_PilateIntro",
    "06_Part3B_Pilate_to_Outro",
]
# Total silence (speech-off to speech-on) wanted at each join, in seconds.
# None = butt-join, keeping only the files' own head/tail silence.
JOIN_SILENCE = json.loads(os.environ.get("JOIN_SILENCE", "[null, 0.75, 1.4, 0.75, null]"))
SR = 48000
os.makedirs(OUT, exist_ok=True)


def speech_bounds(x, thresh_db=-45.0):
    hop = SR // 100
    n = len(x) // hop
    rms = np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    loud = 20 * np.log10(rms) > thresh_db
    on = np.argmax(loud) * hop
    off = (n - np.argmax(loud[::-1])) * hop
    return on, off


def zero_cross_near(x, i, radius=240):
    lo, hi = max(1, i - radius), min(len(x) - 1, i + radius)
    seg = x[lo:hi]
    zc = np.where(np.signbit(seg[:-1]) != np.signbit(seg[1:]))[0]
    return lo + zc[np.argmin(np.abs(zc + lo - i))] if len(zc) else i


# ---------- load audio + transcripts
audio, tx = [], []
for f in FILES:
    x, sr = sf.read(os.path.join(SRC, f + ".wav"), dtype="float64")
    assert sr == SR and x.ndim == 1
    audio.append(x)
    tx.append(json.load(open(os.path.join(TX, f + ".json")))["words"])

# ---------- trim the duplicate sentence at the end of file 03
w03 = tx[2]
toks = [norm(w["w"]) for w in w03]
bab = max(i for i, t in enumerate(toks) if t == "babylonians")
green = max(i for i in range(bab) if toks[i] == "green")
dup_text = " ".join(w["w"] for w in w03[green + 1:])
gap_s, gap_e = w03[green]["e"], w03[green + 1]["s"]
# cut in the quietest 10 ms inside the silence between "green." and "The"
x3 = audio[2]
a, b = int(gap_s * SR) + 480, int(gap_e * SR) - 480
hop = 480
frames = x3[a:b][: (b - a) // hop * hop].reshape(-1, hop)
cut = a + int(np.argmin(np.sqrt((frames ** 2).mean(axis=1)))) * hop + hop // 2
cut = zero_cross_near(x3, cut)
fade = int(0.008 * SR)
x3 = x3[:cut].copy()
x3[-fade:] *= np.linspace(1, 0, fade)
audio[2] = x3
tx[2] = w03[: green + 1]
trim_info = {
    "file": FILES[2], "cut_s": round(cut / SR, 3), "claimed_cut_s": 368.2,
    "silence_between_words_s": [gap_s, gap_e], "removed_text": dup_text,
    "file04_starts_with": " ".join(w["w"] for w in tx[3][:12]),
    "cut_window_peak_dbfs": round(20 * np.log10(np.max(np.abs(audio[2][-int(0.05 * SR):])) + 1e-12), 1),
}

# ---------- stitch
pieces, offsets, joins = [], [], []
pos = 0
for k, x in enumerate(audio):
    if k > 0:
        _, prev_off = speech_bounds(audio[k - 1])
        on, _ = speech_bounds(x)
        existing = (len(audio[k - 1]) - prev_off + on) / SR
        target = JOIN_SILENCE[k - 1]
        insert = 0.0 if target is None else max(0.0, target - existing)
        pad = np.zeros(int(round(insert * SR)))
        pieces.append(pad)
        pos += len(pad)
        joins.append({"join": f"{FILES[k-1][:2]}->{FILES[k][:2]}", "existing_silence_s": round(existing, 3),
                      "inserted_s": round(insert, 3), "total_silence_s": round(existing + insert, 3)})
    offsets.append(pos)
    pieces.append(x)
    pos += len(x)
dry = np.concatenate(pieces)

# ---------- master-timeline ASR words + alignment to the script
asr = []
for k, words in enumerate(tx):
    for w in words:
        asr.append({"w": w["w"], "s": w["s"] + offsets[k] / SR, "e": w["e"] + offsets[k] / SR, "file": k})
script = load_script(SCRIPT)
times, ratio, sm = align(script, asr)

def snap_to_silence(x, s, e, min_sil=0.22, thresh_db=-40.0):
    """Widen [s, e] to the speech edges bounded by the [pause] silences around a quote.

    Word timings can be off when a name is misheard, so the quote edges are moved to
    the nearest silence of at least `min_sil` seconds before s and after e.
    """
    hop = SR // 100
    n = len(x) // hop
    quiet = 20 * np.log10(np.sqrt(np.mean(x[: n * hop].reshape(n, hop) ** 2, axis=1)) + 1e-12) < thresh_db
    need = int(min_sil * 100)

    def run_end_before(i):        # end index of the last quiet run (>= need) that ends at or before i
        k, run = i, 0
        while k > 0:
            run = run + 1 if quiet[k] else 0
            if run >= need:
                j = k + run - 1
                while j + 1 < n and quiet[j + 1]:
                    j += 1
                return j + 1
            k -= 1
        return 0

    def run_start_after(i):       # start index of the first quiet run (>= need) at or after i
        k, run = i, 0
        while k < n:
            run = run + 1 if quiet[k] else 0
            if run >= need:
                return k - run + 1
            k += 1
        return n

    s_i = run_end_before(int((s + 0.15) * 100))
    e_i = run_start_after(int((e - 0.15) * 100))
    return min(s, s_i / 100), max(e, e_i / 100)


# ---------- quote regions (ancient sources only)
spans = []
sec_ids = [s[0] for s in SECTIONS]
for label, phrase in ANCIENT_QUOTE_STARTS:
    i = find_phrase(script, phrase)
    span = next(sp for sp in quote_spans(script) if sp[0] <= i <= sp[1])
    i0, i1 = span
    if label == "Caiaphas ossuary":   # only the Aramaic name, not the narrator's gloss
        i1 = i0 + 2
    s, e = snap_to_silence(dry, times[i0][0], times[i1][1])
    spans.append({"label": label, "section": sec_ids[script[i0]["sec"]],
                  "start": round(s, 3), "end": round(e, 3),
                  "text": " ".join(w["tok"] for w in script[i0:i1 + 1])})

# ---------- stone-room reverb + EQ dip on the quote regions
def peaking(f0, gain_db, q):
    A = 10 ** (gain_db / 40); w0 = 2 * np.pi * f0 / SR; al = np.sin(w0) / (2 * q)
    b = np.array([1 + al * A, -2 * np.cos(w0), 1 - al * A])
    a = np.array([1 + al / A, -2 * np.cos(w0), 1 - al / A])
    return b / a[0], a / a[0]


def high_shelf(f0, gain_db):
    A = 10 ** (gain_db / 40); w0 = 2 * np.pi * f0 / SR; al = np.sin(w0) / 2 * np.sqrt(2)
    c = np.cos(w0)
    b = np.array([A * ((A + 1) + (A - 1) * c + 2 * np.sqrt(A) * al),
                  -2 * A * ((A - 1) + (A + 1) * c),
                  A * ((A + 1) + (A - 1) * c - 2 * np.sqrt(A) * al)])
    a = np.array([(A + 1) - (A - 1) * c + 2 * np.sqrt(A) * al,
                  2 * ((A - 1) - (A + 1) * c),
                  (A + 1) - (A - 1) * c - 2 * np.sqrt(A) * al])
    return b / a[0], a / a[0]


def eq_dip(x):
    b, a = peaking(2800, -3.0, 0.8)      # soften presence
    y = lfilter(b, a, x)
    b, a = high_shelf(7000, -2.0)        # slightly duller top, "older" sound
    return lfilter(b, a, y)


def stone_room_ir(rt60=0.95, predelay=0.012, seed=7):
    rng = np.random.default_rng(seed)
    n = int((rt60 * 1.3 + predelay) * SR)
    t = np.arange(n) / SR
    tail = rng.standard_normal(n) * np.exp(-6.91 * t / rt60)
    tail[: int(predelay * SR)] = 0
    for d, g in [(0.017, 0.55), (0.023, 0.45), (0.031, 0.38), (0.043, 0.30), (0.057, 0.22)]:
        tail[int(d * SR)] += g * 6          # early reflections off stone walls
    b, a = high_shelf(5000, -6.0)            # stone is bright but not harsh
    ir = lfilter(b, a, tail)
    return ir / np.sqrt(np.sum(ir ** 2))


WET = 0.18
ramp = int(0.04 * SR)
mask = np.zeros_like(dry)
for sp in spans:
    s = max(0, int((sp["start"] - 0.06) * SR)); e = min(len(dry), int((sp["end"] + 0.10) * SR))
    mask[s:e] = 1.0
    mask[s:s + ramp] = np.minimum(mask[s:s + ramp], np.linspace(0, 1, ramp))
    mask[e - ramp:e] = np.minimum(mask[e - ramp:e], np.linspace(1, 0, ramp))
eqd = eq_dip(dry)
send = eqd * mask
wet = fftconvolve(send, stone_room_ir())[: len(dry)]
quote_rms = np.sqrt(np.mean(send[mask > 0.5] ** 2))
wet *= quote_rms / (np.sqrt(np.mean(wet[mask > 0.5] ** 2)) + 1e-12)
processed = dry * (1 - mask) + mask * (1 - WET) * eqd + WET * wet

sf.write(os.path.join(OUT, "premaster_float.wav"), processed.astype(np.float32), SR, subtype="FLOAT")
json.dump({
    "sample_rate": SR, "duration_s": round(len(processed) / SR, 3),
    "trim": trim_info, "joins": joins,
    "file_offsets_s": {FILES[k]: round(offsets[k] / SR, 3) for k in range(6)},
    "alignment_match_ratio": round(ratio, 4),
    "quote_fx": {"wet": WET, "rt60_s": 0.95, "eq": "-3 dB @2.8 kHz (Q0.8), -2 dB high shelf @7 kHz", "spans": spans},
    "script_times": [[round(s, 3), round(e, 3)] for s, e in times],
    "asr_words": asr,
}, open(os.path.join(OUT, "build_info.json"), "w"))
print(json.dumps({"trim": trim_info, "joins": joins, "match": round(ratio, 4),
                  "duration": round(len(processed) / SR, 2), "quotes": len(spans)}, indent=1))
