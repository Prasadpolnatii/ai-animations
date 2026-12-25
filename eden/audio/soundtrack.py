"""The whole soundtrack on the clock in src/score.json: orchestra, drums, effects, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

Four rivers, four tunes: violins, horns, cello and a reed each have their own, and when the rivers meet, all four land on one note.
The search is in D minor. When the sea has gone and the valley turns green, the same notes stand in D major; they come back
when the gates open. The last chord leans on A and fades, so that the film can start again on D.
A composed track cut to the film (audio/music/fitted.wav) is used in place of our own score, if there is one (--own-score: never).
"""
import json
import pathlib
import sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

import numpy as np
import soundfile as sf
from instruments import SR, bandpass, djembe, env, highpass, lowpass, place, reverb, rng, taiko
from orchestra import Part
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfiltfilt

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCORE = json.loads((ROOT / "src" / "score.json").read_text())
M, DUR = SCORE["marks"], SCORE["duration"]
N = round(DUR * SR)
TRACK = pathlib.Path(__file__).resolve().parent / "music" / "fitted.wav"
COMPOSED = TRACK.exists() and "--own-score" not in sys.argv
TRACK_LEVEL = 0.92
SCORE_LEVEL, MIX_LEVEL = 0.52, 0.95                  # set once: a fix in one place must not move the rest
soft = np.random.default_rng(41)


def window(a, b, rise=0.15, fall=0.15):
    """0 outside a..b, 1 inside, with smooth shoulders; one value per sample."""
    t = np.arange(N + 6 * SR) / SR; ease = lambda x: x * x * (3 - 2 * x); return ease(np.clip((t - a + rise) / rise, 0, 1)) * ease(np.clip((b + fall - t) / fall, 0, 1))


def buf():
    return np.zeros((N + 6 * SR, 2))


def sound(name, a=0.0, b=None, fade=0.02, rate=1.0):
    x, _ = sf.read(ROOT / "audio" / "sounds" / f"{name}.wav", always_2d=True); x = x[int(a * SR) : int(b * SR) if b else None].copy()
    if rate != 1.0:
        t = np.arange(int(len(x) / rate)) * rate; x = np.stack([np.interp(t, np.arange(len(x)), x[:, c]) for c in range(2)], 1)
    n = min(int(fade * SR), len(x) // 2); x[:n] *= np.linspace(0, 1, n)[:, None]; x[-n:] *= np.linspace(1, 0, n)[:, None]; return x


def bed(name, length, gain, fade_in=0.4, fade_out=0.6):
    x = sound(name); lap = int(0.5 * SR); n = int(length * SR); out = np.zeros((n + len(x), 2)); x[:lap] *= np.sqrt(np.linspace(0, 1, lap))[:, None]; x[-lap:] *= np.sqrt(np.linspace(1, 0, lap))[:, None]; i = 0
    while i < n:
        out[i : i + len(x)] += x; i += len(x) - lap
    return out[:n] * env(n, fade_in, fade_out)[:, None] * gain


def secs(d):
    return np.arange(int(d * SR)) / SR


# ---------------------------------------------------------------- the orchestra
def orchestra():
    p = {k: Part(k) for k in ("strings", "tremolo", "cello", "bass", "pizz", "horns", "trombones", "tuba", "trumpet", "choir", "oohs", "reed", "flute", "harp", "oud", "timpani", "taiko", "bells", "glock", "celesta", "violins", "slow_strings", "vibes")}; p["frame"] = Part("melodic_tom")
    low = lambda names, a, d, v=100: (p["trombones"].chord(names, a, d, v), p["tuba"].note(names.split()[0], a, d, v))
    drum = lambda t, v=110, k="D2": (p["taiko"].note(k, t, 0.5, v), p["taiko"].note("A1", t, 0.5, v * 0.8))
    run = lambda part, names, a, step, v=84, last=0.6: part.line([(k, a + step * j) for j, k in enumerate(names.split())] + [(None, a + step * len(names.split()) + last)], v)
    def pulse(a, b, beat, roots, v0, v1, top=True):          # the river's own motion: strings in quick notes, drums under them
        t, i = a, 0
        while t < b - 0.05:
            g = v0 + (v1 - v0) * (t - a) / (b - a); r = roots[min(len(roots) - 1, int((t - a) / (b - a) * len(roots)))]; k = r + "3"; fifth = {"D": "A3", "Bb": "F3", "F": "C4", "C": "G3", "G": "D4", "A": "E4", "Eb": "Bb3"}[r]; p["cello"].note((k, fifth, k, k)[i % 4], t, beat * 0.46, g); p["bass"].note(r + "2", t, beat * 0.4, g - 6) if i % 2 == 0 else None
            if top: p["violins"].note({"D": ("D4", "F4", "A4", "F4"), "Bb": ("D4", "F4", "Bb4", "F4"), "F": ("C4", "F4", "A4", "F4"), "C": ("C4", "E4", "G4", "E4"), "G": ("D4", "G4", "Bb4", "G4"), "A": ("C#4", "E4", "A4", "E4"), "Eb": ("Eb4", "G4", "Bb4", "G4")}[r][i % 4], t, beat * 0.42, g - 12)
            if i % 8 in (0, 3, 6): drum(t, g + 14)
            t += beat / 2; i += 1
    # 1 the phone: a question on the oud, a held breath
    p["oud"].line([("D4", 0.02), ("A3", 0.42), ("Bb3", 0.82), ("A3", 1.02), ("F4", 1.22), ("E4", 1.62), (None, 2.2)], 104); p["bass"].note("D2", 0, 2.2, 92); p["slow_strings"].chord("D3 A3", 0, 2.3, 60); p["violins"].chord("A5", 0.9, 2.3, 44).swell(0.9, 3.2, 40, 116); p["glock"].note("D6", M["tap"], 1.2, 88).note("A6", M["tap"] + 0.05, 1.0, 66); p["tremolo"].chord("D4 A4", M["tap"], 1.0, 70).swell(M["tap"], M["rivers"], 50, 127); drum(0.02, 96)
    # 2 four rivers: the search is on
    a, e = M["rivers"], M["karun"]; low("D1 D2 A2", a, 1.0, 116); drum(a, 126); p["choir"].chord("D4 A4", a, 1.0, 100); pulse(a, e, 0.44, ["D", "D", "Bb", "Bb", "F", "C"], 84, 104)
    for j, (k, n) in enumerate((("violins", "D5"), ("horns", "A4"), ("cello", "F4"), ("reed", "D5"))): p[k].note(n, a + 0.25 + 0.12 * j, 0.9, 96)
    p["horns"].line([("D4", a + 0.15), ("A4", a + 0.6), ("Bb4", a + 1.3), ("A4", a + 1.75), ("G4", a + 2.2), ("F4", a + 2.6), (None, a + 3.0)], 108)
    run(p["violins"], "D4 E4 F4 A4 D5 E5 F5 A5 D6 A5 F5 D5", M["tigris"], 0.085, 92, 0.5); run(p["harp"], "D3 A3 D4 F4 A4 D5 F5 A5", M["tigris"], 0.07, 96); p["horns"].chord("F4 A4 D5", M["tigris"], 0.95, 104); low("Bb1 F2 Bb2", M["tigris"], 0.9, 100); drum(M["tigris"], 116)
    run(p["violins"], "C4 E4 G4 C5 E5 G5 C6 G5 E5 C5 G4 E4", M["euphrates"], 0.085, 96, 0.5); run(p["harp"], "C3 G3 C4 E4 G4 C5 E5 G5", M["euphrates"], 0.07, 98); p["horns"].chord("G4 C5 E5", M["euphrates"], 1.4, 108); low("C2 G2 C3", M["euphrates"], 1.3, 102); drum(M["euphrates"], 118)
    # 3 through the mountains
    a, e = M["karun"], M["gone"]; pulse(a, e, 0.40, ["F", "C", "D", "Bb"], 96, 112); p["trumpet"].line([("C5", a + 0.05), ("F5", a + 0.42), ("E5", a + 1.0), ("C5", a + 1.35), ("D5", a + 1.7), (None, e - 0.05)], 92); p["horns"].line([("F4", a), ("C5", a + 0.42), ("A4", a + 1.0), ("G4", a + 1.35), ("F4", a + 1.7), (None, e - 0.05)], 110); p["choir"].chord("F4 A4 C5", a, 1.25, 104).chord("F4 Bb4 D5", a + 1.3, 1.25, 110); low("F1 C2 F2", a, 1.2, 108); low("Bb1 F2 Bb2", a + 1.3, 1.2, 112); drum(a, 122)
    # 4 the fourth is not there: everything stops
    g = M["gone"]; p["bass"].note("D2", g + 0.05, 2.6, 70); p["reed"].line([("A4", g + 0.35), ("Bb4", g + 0.75), ("A4", g + 0.95), ("F4", g + 1.35), ("E4", g + 1.75), (None, g + 2.7)], 92); low("D1 Ab1", g + 0.85, 0.7, 104); p["violins"].chord("D6 Eb6", g + 0.9, 1.7, 36)
    # 5 from space: a thin high light, and something under it begins to move
    a, e = M["space"], M["dune"]; p["slow_strings"].chord("D3 A3 E4", a, 2.6, 58).chord("Bb2 F3 C4 D4", a + 2.55, 2.5, 74); p["oohs"].chord("A4 D5", a + 0.2, 2.3, 62).chord("Bb4 D5 F5", a + 2.6, 2.3, 78); t, i = a + 0.35, 0
    while t < e - 0.05: p["celesta"].note(("A5", "D6", "E6", "D6", "A5", "F5", "E5", "F5")[i % 8], t, 0.3, 60 + 30 * (t - a) / (e - a)); p["vibes"].note(("D5", "A5")[i % 2], t, 0.5, 50); t += 0.155; i += 1
    p["cello"].line([("D3", a + 0.6), ("F3", a + 1.4), ("A3", a + 2.2), ("Bb3", a + 2.9), ("A3", a + 3.6), ("C4", a + 4.2), (None, e)], 100); p["tremolo"].chord("D4 F4 A4", a + 2.9, 2.0, 84).swell(a + 2.9, e, 40, 127); [drum(a + 3.4 + 0.2 * j, 60 + 7 * j, "G1") for j in range(8)]
    # 6 the river under the sand
    a, e = M["dune"], M["gold"]; low("D1 D2 A2", a, 0.9, 120); drum(a, 126); p["choir"].chord("D4 F4 A4", a, 1.3, 110).chord("Bb3 F4 Bb4 D5", a + 1.38, 2.0, 122); pulse(a, e, 0.40, ["D", "D", "Bb", "Bb"], 96, 116); p["horns"].line([("D4", a), ("F4", a + 0.4), ("A4", a + 0.8), ("Bb4", a + 1.38), ("D5", a + 2.2), (None, e - 0.05)], 118); p["trumpet"].chord("F5", a + 1.4, 1.9, 90); low("Bb1 F2 Bb2", a + 1.38, 1.9, 118); drum(a + 1.38, 126); p["timpani"].note("Bb1", a + 1.38, 1.2, 116)
    # 7 a land of gold; the mine; the cradle
    a, e = M["gold"], M["mine"]; p["strings"].chord("G3 D4 G4 Bb4", a, 1.6, 84).chord("F3 C4 F4 A4 C5", a + 1.62, 1.8, 98); low("G1 D2", a, 1.5, 84); low("F1 C2 F2", a + 1.62, 1.6, 98); p["choir"].chord("C5 F5 A5", a + 1.62, 1.7, 104); p["horns"].line([("D4", a + 0.1), ("G4", a + 0.7), ("A4", a + 1.62), ("C5", a + 2.3), (None, e)], 104); drum(a + 1.62, 116); [p["glock"].note(k, a + 1.55 + 0.075 * j, 0.5, 58 + (j % 3) * 9) for j, k in enumerate("F6 A6 C7 A6 F6 C6 A6 C7 F6 A6 C7 F6 A6 C6 F6 A6 C7 A6 C7 F6".split())]; run(p["harp"], "F3 C4 F4 A4 C5 F5 A5 C6 F6", a + 1.62, 0.06, 104)
    a, e, c = M["mine"], M["meet"], 29.42; t, i = a, 0
    while t < c - 0.7: p["cello"].note(("D3", "D3", "Eb3", "D3", "D3", "F3", "Eb3", "C3")[i % 8], t, 0.13, 92); p["frame"].note("D3" if i % 4 else "A2", t, 0.2, 92 if i % 4 == 0 else 62); t += 0.2; i += 1
    p["bass"].note("D2", a, 2.3, 88); p["tremolo"].chord("A4 D5", a + 0.4, 2.0, 70).swell(a + 0.4, c - 0.7, 50, 118); p["reed"].line([("D4", a + 0.3), ("Eb4", a + 0.75), ("D4", a + 1.0), ("A4", a + 1.4), (None, c - 0.75)], 90)
    low("Bb1 F2 Bb2", c, 1.8, 92); p["strings"].chord("Bb2 F3 D4 F4 Bb4", c, 1.85, 96); p["choir"].chord("D4 F4 Bb4 D5", c, 1.85, 108); p["horns"].chord("D4 F4 Bb4", c, 1.8, 96); p["bells"].note("Bb4", c, 2.0, 84); drum(c, 108); [p["glock"].note(k, c + 0.05 + 0.09 * j, 0.5, 54) for j, k in enumerate("Bb5 D6 F6 Bb6 F6 D6 Bb5 F6 D6 Bb6 F6 D6 Bb5 D6 F6 Bb6".split())]; run(p["harp"], "Bb2 F3 Bb3 D4 F4 Bb4 D5 F5 Bb5", c, 0.07, 100)
    # 8 four tunes, one note
    a, h, sea = M["meet"], M["pin"], M["sea"]; T = h - a; p["violins"].line([("A5", a), ("G5", a + 0.22 * T), ("F5", a + 0.40 * T), ("E5", a + 0.58 * T), ("G5", a + 0.72 * T), ("E5", a + 0.86 * T), (None, h - 0.05)], 98); p["horns"].line([("D4", a), ("E4", a + 0.25 * T), ("F4", a + 0.45 * T), ("A4", a + 0.62 * T), ("Bb4", a + 0.80 * T), ("C#5", a + 0.92 * T), (None, h - 0.05)], 108); p["cello"].line([("D3", a), ("A3", a + 0.18 * T), ("Bb3", a + 0.36 * T), ("C4", a + 0.52 * T), ("Bb3", a + 0.70 * T), ("C#4", a + 0.88 * T), (None, h - 0.05)], 108); p["reed"].line([("F4", a + 0.1), ("A4", a + 0.30 * T), ("C5", a + 0.48 * T), ("Bb4", a + 0.66 * T), ("A4", a + 0.80 * T), ("E5", a + 0.92 * T), (None, h - 0.05)], 104)
    t, i = a, 0
    while t < h - 0.10: x = (t - a) / T; drum(t, 78 + 44 * x, "D2" if i % 4 == 0 else "G1"); p["bass"].note("D2" if x < 0.5 else "A1", t, 0.14, 90 + 20 * x); t += 0.235 - 0.12 * x; i += 1
    p["tremolo"].chord("A4 C#5 E5", a + 0.6 * T, 0.4 * T, 96).swell(a + 0.6 * T, h, 60, 127); low("D1 D2 A2", h, 1.1, 127); p["horns"].chord("D4 A4 D5", h, 1.0, 122); p["violins"].chord("D5 D6", h, 1.0, 112); p["cello"].note("D3", h, 1.0, 122); p["reed"].note("D5", h, 1.0, 100); p["choir"].chord("D4 A4 D5", h, 1.0, 122); p["timpani"].note("D2", h, 1.2, 127); drum(h, 127)
    p["bass"].note("D1", sea - 0.1, 1.4, 86); p["violins"].chord("A5 D6", sea, 1.3, 40).swell(sea, M["drain"], 40, 110); p["oohs"].chord("D4 A4", sea, 1.2, 60)
    # 9 the sea goes; the land turns green, and D minor turns to D major
    a, g, e = M["drain"], M["green"], M["garden"]; low("D1 D2 A2", a, 1.2, 116); drum(a, 122); low("C2 G2", a + 1.25, 0.6, 104); low("Bb1 F2 Bb2", a + 1.85, 0.72, 112); pulse(a, g, 0.42, ["D", "D", "C", "Bb"], 88, 116); p["horns"].line([("D4", a + 0.05), ("F4", a + 0.65), ("G4", a + 1.25), ("A4", a + 1.85), ("Bb4", a + 2.2), (None, g - 0.03)], 112); p["tremolo"].chord("D5 F5", a + 1.2, 1.4, 80).swell(a + 1.2, g, 50, 127); run(p["violins"], "D4 E4 F4 G4 A4 Bb4 C5 D5 E5 F5", g - 0.62, 0.06, 90, 0.02)
    low("D2 A2 D3", g, 1.45, 116); low("G1 D2 G2", g + 1.5, 1.4, 112); p["strings"].chord("D3 A3 D4 F#4 A4", g, 1.5, 104).chord("G2 D3 B3 D4 G4", g + 1.5, 1.5, 106); p["choir"].chord("D4 F#4 A4 D5", g, 1.5, 120).chord("D4 G4 B4 D5", g + 1.5, 1.45, 116); p["horns"].line([("D4", g), ("A4", g + 0.36), ("F#4", g + 0.95), ("A4", g + 1.2), ("B4", g + 1.5), ("D5", g + 2.1), (None, e)], 118); p["trumpet"].line([("A4", g + 0.02), ("D5", g + 0.36), (None, g + 1.45)], 88); drum(g, 126); drum(g + 1.5, 114); run(p["harp"], "D3 A3 D4 F#4 A4 D5 F#5 A5 D6 A5 F#5 D5", g, 0.07, 104); run(p["harp"], "G3 D4 G4 B4 D5 G5 B5 D6 B5 G5", g + 1.5, 0.07, 98); [p["glock"].note(k, g + 0.1 + 0.14 * j, 0.5, 50) for j, k in enumerate("D6 F#6 A6 D7 A6 F#6 D6 G6 B6 D7 B6 G6".split())]
    # 10 the garden, and a question nobody can answer
    a, e = M["garden"], M["gate"]; p["slow_strings"].chord("D3 A3 E4 F#4", a, 2.0, 66).chord("G2 D3 B3 E4", a + 2.0, 1.95, 60); p["harp"].line([(k, a + 0.24 * j) for j, k in enumerate("D4 A4 D5 F#5 E5 A4 D5 B4 G4 D5 G5 B5 A5 D5 G4".split())] + [(None, a + 3.9)], 84); p["flute"].line([("A5", a + 0.15), ("F#5", a + 0.7), ("E5", a + 1.0), ("D5", a + 1.55), ("E5", a + 2.0), ("G5", a + 2.4), ("F#5", a + 2.9), (None, a + 3.7)], 88); p["bass"].note("D2", a, 1.9, 70).note("G1", a + 2.0, 1.7, 66)
    # 11 the way is shut
    a, w, e = M["gate"], M["sword"], M["page"]; low("D1 D2 Eb2", a, 1.1, 122); drum(a, 127); p["timpani"].note("D2", a, 1.4, 124); p["choir"].chord("D3 A3 D4 Eb4", a, 1.3, 104).chord("Eb3 Bb3 Eb4 G4", a + 1.35, 1.6, 112); low("Eb1 Bb1 Eb2", a + 1.35, 1.0, 116); low("C2 G2", a + 2.4, 0.6, 112); t, i = a, 0
    while t < w - 0.1: k = ("D3", "D3", "Eb3", "D3", "F3", "Eb3", "D3", "C3")[i % 8]; p["cello"].note(k, t, 0.12, 100); p["violins"].note({"D3": "D4", "Eb3": "Eb4", "F3": "F4", "C3": "C4"}[k], t, 0.11, 88); t += 0.155; i += 1; (drum(t, 112 if i % 6 == 0 else 84, "D2" if i % 6 == 0 else "G1") if i % 3 == 0 else None)
    p["horns"].line([("D4", a + 0.05), ("Eb4", a + 0.7), ("D4", a + 1.35), ("G4", a + 1.8), ("Ab4", a + 2.4), (None, w - 0.04)], 116); p["tremolo"].chord("G4 C5 Eb5", w - 1.0, 0.96, 96).swell(w - 1.0, w, 60, 127)
    low("D1 D2 A2", w, 1.0, 127); low("Bb1 F2", w + 1.05, 0.7, 118); low("A1 E2 A2", w + 1.8, 0.65, 120); p["choir"].chord("D4 F4 A4 D5", w, 1.0, 127).chord("D4 F4 Bb4 D5", w + 1.05, 0.72, 122).chord("C#4 E4 A4 C#5", w + 1.8, 0.62, 122); p["trumpet"].line([("A4", w), ("D5", w + 0.35), ("F5", w + 1.05), ("E5", w + 1.8), (None, e - 0.05)], 104); p["horns"].line([("D4", w), ("A4", w + 0.35), ("Bb4", w + 1.05), ("A4", w + 1.8), (None, e - 0.05)], 122); [drum(w + x, v) for x, v in ((0, 127), (0.35, 96), (0.7, 104), (1.05, 122), (1.4, 98), (1.8, 118), (1.98, 88), (2.16, 98), (2.32, 108))]; pulse(w, e, 0.35, ["D", "D", "Bb", "A"], 104, 116)
    # 12 the last page: hush; then something alive
    a, w, e = M["page"], M["tree"], M["open"]; p["slow_strings"].chord("A2 E3 A3", a + 0.1, 2.3, 48); p["celesta"].line([("A5", a + 0.3), ("D6", a + 0.62), ("C#6", a + 0.94), ("A5", a + 1.26), ("E5", a + 1.6), ("A5", a + 2.0), (None, w)], 76); p["glock"].note("D6", w - 0.12, 1.4, 84).note("F#6", w + 0.02, 1.4, 70).note("A6", w + 0.16, 1.4, 66)
    p["slow_strings"].chord("D3 A3 D4 F#4", w, 1.4, 74).chord("G2 D3 B3 D4 G4", w + 1.3, 1.6, 96); p["violins"].line([("F#4", w), ("A4", w + 0.45), ("D5", w + 0.9), ("E5", w + 1.3), ("F#5", w + 1.7), ("A5", w + 2.2), (None, e)], 86).swell(w, e, 60, 124); run(p["harp"], "D3 F#3 A3 D4 F#4 A4 D5 F#5 A5 D6 F#6 A6", w + 0.05, 0.105, 88); run(p["harp"], "G3 B3 D4 G4 B4 D5 G5 B5 D6 G6", w + 1.32, 0.10, 94); p["oohs"].chord("D4 F#4 A4", w + 0.1, 1.2, 70).chord("D4 G4 B4", w + 1.3, 1.5, 92); p["cello"].line([("D3", w), ("F#3", w + 0.65), ("G3", w + 1.3), ("B3", w + 2.0), (None, e)], 98); p["tremolo"].chord("A4 C#5 E5", e - 0.75, 0.75, 80).swell(e - 0.75, e, 50, 127)
    # 13 the gates; the way
    a, w, i0, e = M["open"], M["way"], M["iam"], M["end"]; low("D1 D2 A2", a, 1.5, 122); drum(a + 0.05, 124); p["choir"].chord("D4 F#4 A4 D5", a + 0.1, 1.5, 116).chord("D4 G4 B4 D5", a + 1.6, 1.4, 118); p["strings"].chord("D3 A3 D4 F#4 A4", a + 0.05, 1.55, 104).chord("G2 D3 B3 D4 G4", a + 1.6, 1.45, 106); p["horns"].line([("D4", a + 0.1), ("A4", a + 0.5), ("F#4", a + 1.1), ("G4", a + 1.6), ("B4", a + 2.1), (None, w)], 114); low("G1 D2 G2", a + 1.6, 1.4, 110); drum(a + 1.6, 112); run(p["harp"], "D3 A3 D4 F#4 A4 D5 F#5 A5 D6", a + 0.2, 0.08, 98)
    p["slow_strings"].chord("B2 F#3 B3 D4", w, 1.5, 74).chord("G2 D3 G3 B3", w + 1.5, 0.85, 78).chord("A2 E3 A3 C#4", w + 2.35, 0.65, 92); p["flute"].line([("F#5", w + 0.1), ("E5", w + 0.6), ("D5", w + 0.95), ("B4", w + 1.5), ("C#5", w + 2.35), (None, i0 - 0.04)], 90); p["harp"].line([(k, w + 0.19 * j) for j, k in enumerate("B3 F#4 B4 D5 F#5 D5 B4 G3 D4 G4 B4 D5 A3 E4 A4 C#5".split())] + [(None, i0)], 80); p["tremolo"].chord("A4 C#5 E5", i0 - 0.65, 0.62, 84).swell(i0 - 0.65, i0, 50, 127)
    low("D1 D2 A2", i0, 1.45, 118); low("G1 D2 G2", i0 + 1.5, 1.3, 112); p["choir"].chord("D4 F#4 A4 D5", i0, 1.45, 126).chord("D4 G4 B4 D5", i0 + 1.5, 1.35, 120); p["strings"].chord("D3 A3 D4 F#4 A4 D5", i0, 1.5, 112).chord("G2 D3 B3 D4 G4 B4", i0 + 1.5, 1.35, 108); p["horns"].line([("D4", i0), ("A4", i0 + 0.33), ("D5", i0 + 0.8), ("C#5", i0 + 1.2), ("B4", i0 + 1.5), ("A4", i0 + 2.1), ("G4", i0 + 2.45), (None, e)], 120); p["trumpet"].line([("A4", i0 + 0.33), ("F#5", i0 + 0.8), ("E5", i0 + 1.2), ("D5", i0 + 1.5), (None, e - 0.1)], 90); [drum(i0 + x, v) for x, v in ((0, 126), (0.8, 98), (1.5, 116), (2.3, 96))]; p["bells"].note("D4", i0, 2.4, 92); run(p["harp"], "D3 A3 D4 F#4 A4 D5 F#5 A5 D6 F#6", i0, 0.07, 104)
    q = M["arrive"]; p["strings"].chord("D3 A3 D4 F#4", e, 0.62, 92); low("D1 D2 A2", q, 1.2, 116); p["strings"].chord("D3 A3 D4 F#4 A4", q, 1.0, 104).chord("A2 E3 A3 D4 E4", q + 1.0, 1.0, 78); p["choir"].chord("D4 F#4 A4 D5", q, 1.05, 112); p["horns"].chord("F#4 A4 D5", q, 1.0, 104); drum(q, 122); p["glock"].note("D6", q, 1.4, 86).note("A6", q + 0.07, 1.2, 70); p["oud"].line([("D4", q + 0.45), ("A3", q + 0.75), ("Bb3", q + 1.05), ("A3", q + 1.35), (None, q + 1.95)], 92)
    with ThreadPoolExecutor(4) as ex: return dict(zip(p, ex.map(lambda x: x.play(DUR + 4), p.values())))


def spread(x, pan, width=0.6):
    m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2 * width; return np.stack([(m + s) * np.cos((pan + 1) * np.pi / 4), (m - s) * np.sin((pan + 1) * np.pi / 4)], 1) * 1.414


def mellow(x):
    """Held brass, warmer: the 2-4 kHz edge eased off, the top rounded, and a second desk of players a few cents and milliseconds away."""
    dip = sosfiltfilt(butter(2, [1900, 4300], "band", fs=SR, output="sos"), x, axis=0); x = x - 0.30 * dip; x = 0.82 * x + 0.18 * lowpass(x, 3800); out = 0.80 * x; t = np.arange(len(x))
    for cents, late, side in ((5.5, 0.013, 0), (-6.5, 0.021, 1)):
        at = t - late * SR + (2 ** (cents / 1200) - 1) * SR * 0.9 * np.sin(2 * np.pi * 0.31 * t / SR + side) / (2 * np.pi * 0.31); y = np.interp(at, t, x.mean(1), left=0, right=0); out[:, side] += 0.42 * y; out[:, 1 - side] += 0.16 * y
    return out


def big_room(x, seconds=3.6):
    """A dark concert hall, used only for the held brass."""
    n = int(seconds * SR); t = np.arange(n) / SR; ir = soft.standard_normal((n, 2)) * (np.exp(-t * 6.9 / seconds) * np.minimum(1, t / 0.018))[:, None]; ir = lowpass(ir, 2600); ir /= np.sqrt((ir**2).sum(0)); return np.stack([fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], 1)


def music():
    s = orchestra(); seat = dict(strings=(-0.15, 1.25), tremolo=(0.2, 1.1), cello=(0.35, 1.5), bass=(0.3, 2.6), pizz=(0.1, 1.05), horns=(-0.35, 1.2), trombones=(0.3, 1.2), tuba=(0.15, 1.7), trumpet=(0.25, 0.8), choir=(0, 1.55), oohs=(0, 1.05), reed=(-0.1, 2.2), flute=(-0.2, 1.7), harp=(-0.4, 1.2), oud=(0.15, 2.7), timpani=(0.05, 2.4), taiko=(0, 2.3), bells=(0.2, 1.1), glock=(0.3, 0.9), celesta=(0.25, 1.5), violins=(-0.4, 1.35), slow_strings=(0, 1.6), vibes=(-0.3, 1.0), frame=(0.2, 1.4))
    dry, hall, velvet = buf(), buf(), buf(); held = np.maximum.reduce([window(M["tigris"], M["karun"], 0.1, 0.2), window(M["gold"] + 1.5, M["mine"], 0.15, 0.2), window(29.4, M["meet"], 0.1, 0.2), window(M["green"], M["garden"], 0.12, 0.3), window(M["open"], M["way"], 0.15, 0.3), window(M["iam"], DUR, 0.12, 0.2)])[:, None]
    for k, x in s.items():
        pan, g = seat[k]; y = np.zeros_like(dry); y[: len(x)] = spread(x, pan)[: len(dry)] * g
        if k in ("violins", "strings", "tremolo", "choir"): y = highpass(y, 120)
        far = 0.30 if k in ("taiko", "timpani", "bass", "tuba", "pizz", "frame") else 0.52
        if k in ("horns", "trombones", "tuba", "trumpet"): velvet += mellow(y) * held; y = y * (1 - held)      # long notes on headphones: less edge, more room
        if k in ("strings", "violins", "choir"): y = y - 0.34 * sosfiltfilt(butter(2, [1900, 4600], "band", fs=SR, output="sos"), y, axis=0) * held; velvet += lowpass(y, 2600) * held * 0.10
        dry += y * (1 - far); hall += y * far
    deep = buf()                                                           # our own big drum doubles the orchestra's
    for t, v in [(M["rivers"], 1.2), (M["tigris"], 0.7), (M["euphrates"], 0.7), (M["karun"], 1.0), (M["dune"], 1.2), (M["dune"] + 1.38, 1.2), (M["gold"] + 1.62, 0.8), (29.42, 0.8), (M["pin"], 1.8), (M["drain"], 1.2), (M["green"], 1.3), (M["gate"], 1.4), (M["sword"], 1.6), (M["sword"] + 1.05, 0.9), (M["sword"] + 1.8, 0.9), (M["open"] + 0.05, 1.2), (M["iam"], 1.4), (M["arrive"], 1.1)]: place(deep, taiko(1.0), t, 0.9 * v)
    for t, L, v in ((M["rivers"], 1.3, 0.55), (M["dune"], 1.2, 0.6), (M["pin"], 1.4, 0.9), (M["drain"], 1.6, 0.6), (M["gate"], 1.8, 0.8), (M["sword"], 1.6, 0.85)):      # the sound of something enormous
        x = secs(L); f = 36.71; b = sum(np.sign(np.sin(2 * np.pi * f * k * x * (1 + 0.002 * j))) / k ** 1.1 for k in (1, 2, 3) for j in (-1, 1)); b = lowpass(b, 900) * (0.35 + 0.65 * np.exp(-x * 2.2)) * env(len(x), 0.012, 0.6); place(deep, np.tanh(b * 0.8), t, 0.34 * v)
    for a, b in ((M["gone"] + 0.2, M["space"] - 0.2), (M["page"] + 0.3, M["tree"] - 0.4)):                    # a heartbeat under the quiet parts
        t = a
        while t < b: place(deep, djembe("bass"), t, 0.34); place(deep, djembe("bass"), t + 0.24, 0.20); t += 0.94
    return dry * 0.95 + reverb(hall, 3.4, 0.62) + reverb(deep, 1.8, 0.18) * 0.95 + velvet * 0.608 + big_room(velvet) * 0.252


# ---------------------------------------------------------------- effects
def swish(d, lo, hi, peak=0.6, pan=(0, 0)):
    """Air rushing past: noise whose colour rises and falls."""
    n = int(d * SR); t = np.arange(n) / n; x = rng.standard_normal(n); out = np.zeros(n); steps = 28
    for k in range(steps):
        a, b = k * n // steps, (k + 1) * n // steps; c = lo * (hi / lo) ** np.exp(-((k / steps - peak) / 0.33) ** 2); out[a:b] = bandpass(x[max(0, a - 800) : b], c * 0.6, c * 1.7)[-(b - a) :]
    out *= np.where(t < peak, (t / peak) ** 2.2, ((1 - t) / (1 - peak)) ** 1.6); p = np.linspace(pan[0], pan[1], n); return np.stack([out * np.cos((p + 1) * np.pi / 4), out * np.sin((p + 1) * np.pi / 4)], 1) * 1.6


def burst(d, lo, hi, fall, attack=0.004):
    t = secs(d); return np.stack([bandpass(rng.standard_normal(len(t)), lo, hi) for _ in range(2)], 1) * (np.minimum(1, t / attack) * np.exp(-t * fall))[:, None]


def rubble(a, b, count, gain):
    """Stone on stone, near and far."""
    out = buf()
    for _ in range(count):
        t = a + (b - a) * rng.random() ** 0.8; size = rng.random() ** 2; f = 90 + 900 * (1 - size) * rng.random(); d = 0.10 + 0.35 * size; x = secs(d); k = (np.sin(2 * np.pi * f * x * (1 - 0.3 * x)) * 0.6 + bandpass(rng.standard_normal(len(x)), f, f * 5) * 1.2) * np.exp(-x * (9 + 26 * (1 - size))); place(out, k, t, gain * (0.25 + 0.75 * size), rng.uniform(-0.85, 0.85))
    return out


def fire(d, seed=0):
    t = secs(d); base = lowpass(rng.standard_normal(len(t)), 420) * (0.7 + 0.3 * np.sin(t * 17 + seed) * np.sin(t * 5.1)); snaps = np.zeros(len(t))
    for _ in range(int(d * 16)):
        i = rng.integers(0, max(1, len(t) - 900)); snaps[i : i + 900] += rng.standard_normal(900) * np.exp(-np.arange(900) / 110) * rng.random() ** 3
    return base * 1.6 + highpass(snaps, 1800) * 0.9


def in_the_air(x, wet=0.30, seconds=0.9, top=2300):
    """The same sound a few steps away: duller, with a little of the night round it."""
    n = int(seconds * SR); t = np.arange(n) / SR; ir = lowpass(soft.standard_normal((n, 2)) * np.exp(-t * 6.9 / seconds)[:, None], 3000); ir /= np.sqrt((ir**2).sum(0)); x = lowpass(np.concatenate([x, np.zeros(n)]), top); return np.stack([x * (1 - wet) + fftconvolve(x, ir[:, c])[: len(x)] * wet for c in range(2)], 1)


def ting(d=1.6, f=3150):
    t = secs(d); return sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * q) for m, g, q in ((1, 1, 5), (1.51, 0.7, 6), (2.13, 0.55, 8), (2.87, 0.4, 11), (4.1, 0.2, 16)))



def splash(d, bright=1.0):
    """A body of water thrown about."""
    t = secs(d); out = np.zeros((len(t), 2))
    for c in range(2):
        x = rng.standard_normal(len(t)); wob = np.interp(t, np.arange(0, d + 0.1, 0.05), 0.55 + 0.45 * rng.random(len(np.arange(0, d + 0.1, 0.05)))); out[:, c] = (lowpass(x, 420) * 1.6 + bandpass(x, 500, 2600) * 0.55 * bright + bandpass(x, 2600, 7000) * 0.16 * bright) * wob
    return out


def drip(f=900):
    t = secs(0.16); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.4 * np.exp(-t * 60) + 0.6 * t / 0.16)) / SR) * np.exp(-t * 34)


def wings(a, b, rate, gain, pan=(0, 0)):
    out = buf(); t = a
    while t < b: x = secs(0.13); place(out, bandpass(rng.standard_normal(len(x)), 260, 2100) * np.sin(np.pi * np.clip(x / 0.13, 0, 1)) ** 1.6, t, gain * (0.8 + 0.4 * rng.random()), pan[0] + (pan[1] - pan[0]) * (t - a) / (b - a)); t += rate
    return out


def birds(a, b, count, gain):
    """Small birds, here and there."""
    out = buf()
    for _ in range(count):
        t, f, pan, far = a + (b - a) * rng.random(), rng.uniform(2600, 5200), rng.uniform(-0.9, 0.9), rng.uniform(0.3, 1)
        for j in range(rng.integers(2, 6)):
            d = rng.uniform(0.05, 0.12); x = secs(d); up = rng.choice([-1, 1]) * rng.uniform(300, 1400); place(out, np.sin(2 * np.pi * np.cumsum(f + up * x / d + 160 * np.sin(2 * np.pi * 42 * x)) / SR) * np.sin(np.pi * x / d) ** 1.4, t, gain * far, pan); t += d + rng.uniform(0.02, 0.09)
    return out


def shimmer(a, b, count, gain, lo=2600, hi=7200):
    """Tiny bright sparks of sound: gold dust, light on leaves."""
    out = buf()
    for _ in range(count): x = secs(0.5); f = rng.uniform(lo, hi); place(out, (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * f * 2.41 * x)) * np.exp(-x * rng.uniform(9, 22)), a + (b - a) * rng.random(), gain * rng.uniform(0.2, 1), rng.uniform(-0.9, 0.9))
    return out


def stream(a, d, gain, up=1.0, fade=(0.25, 0.4)):
    """Water running past; `up`: brighter."""
    return a, splash(d, up) * env(int(d * SR), *fade)[:, None], gain


def drop(t, out, size=1.0):
    """The pin: down out of the air, and home."""
    place(out, swish(0.42, 500, 5200 / size ** 0.5, 0.92), t - 0.40, 0.42 * size ** 0.4); x = secs(0.5); place(out, np.sin(2 * np.pi * np.cumsum(150 / size ** 0.5 + 420 / size ** 0.5 * np.exp(-x * 55)) / SR) * np.exp(-x * 13), t, 0.85); place(out, burst(0.10, 900, 6500, 60), t, 0.40); place(out, ting(1.8, 1960 / size ** 0.3), t + 0.01, 0.13); place(out, ting(1.6, 2940 / size ** 0.3), t + 0.06, 0.07)


def effects():
    out = buf(); q = M; put = lambda a, x, g, pan=0.0: place(out, x, a, g, pan); fly = lambda n, a, g, rate=1.0, cut=None: place(out, sound(f"flight-{n}", 0, cut, 0.05, rate), a, g)
    # 1 the phone: wind over sand, a search typed letter by letter, the pin
    put(0, bed("wind", 3.4, 1, 0.05, 0.5), 0.42)
    for j in range(14): x = secs(0.035); put(1.54 + 0.80 * (j + 0.2 * rng.random()) / 14, (bandpass(rng.standard_normal(len(x)), 1800, 6500) * np.exp(-x * 190) + 0.5 * np.sin(2 * np.pi * 1450 * x) * np.exp(-x * 160)), 0.34, 0.15)
    drop(q["tap"], out, 0.8); put(2.42, swish(1.05, 240, 5200, 0.84), 0.75); put(q["rivers"], burst(0.9, 60, 900, 5), 0.75); put(q["rivers"] - 0.02, sound("boom-1", 0, 2.6), 0.55)
    # 2, 3 the rivers wake
    for j in range(4): put(q["rivers"] + 0.25 + 0.07 * j, swish(0.85, 700 + 200 * j, 4200, 0.6, (-0.6 + 0.4 * j, 0.6 - 0.3 * j)), 0.20)
    for k, t in enumerate((q["tigris"], q["euphrates"])): put(t, swish(1.25, 420, 3600, 0.45, (-0.6, 0.5) if k == 0 else (-0.3, 0.4)), 0.42); place(out, *[(lambda s: (s[1], s[0], s[2]))(stream(t + 0.05, 1.5, 0.34, 1.2, (0.1, 0.7)))][0])
    fly(1, q["rivers"], 0.42); fly(2, q["karun"] - 0.1, 0.62); a, x, g = stream(q["karun"], 2.6, 0.30, 0.9); put(a, x, g); put(q["karun"], burst(0.5, 90, 2600, 9), 0.42)
    # 4 not found
    put(q["gone"], bed("wind", 2.9, 1, 0.1, 0.4), 0.55)
    for j in range(16): x = secs(0.03 + 0.03 * rng.random()); put(q["gone"] + 0.92 + 0.42 * rng.random(), highpass(rng.standard_normal(len(x)), 2400) * np.exp(-x * 60), 0.26 * rng.random(), rng.uniform(-0.5, 0.5))
    for j in range(2): x = secs(0.16); put(12.55 + 0.19 * j, np.tanh(3 * np.sin(2 * np.pi * (196 - 28 * j) * x)) * env(len(x), 0.004, 0.03), 0.17)
    # 5 the radar
    put(q["space"], burst(0.4, 200, 4000, 10), 0.25); t = q["space"] + 0.45
    while t < q["dune"] - 0.5: x = secs(0.9); put(t, np.sin(2 * np.pi * 1244.5 * x) * np.exp(-x * 7) * np.minimum(1, x / 0.004), 0.13, -0.2); put(t + 0.31, np.sin(2 * np.pi * 1244.5 * x) * np.exp(-x * 8), 0.05, 0.5); t += 0.62
    x = secs(4.2); put(q["space"] + 0.45, bandpass(rng.standard_normal(len(x)), 180, 760) * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * x)) * env(len(x), 0.6, 0.8), 0.10); place(out, shimmer(q["space"] + 0.9, q["dune"] - 0.3, 46, 0.05, 1800, 4200), 0)
    # 6 the sand goes, the river comes
    put(q["dune"], bed("wind", 1.6, 1, 0.05, 0.6), 0.6); put(q["dune"] - 0.02, sound("boom-2", 0, 2.4), 0.55); x = secs(2.1); sand = np.stack([bandpass(rng.standard_normal(len(x)), 240, 5200) for _ in range(2)], 1) * (np.minimum(1, x / 0.35) * np.exp(-np.maximum(0, x - 0.5) * 1.9))[:, None]; put(q["dune"] + 0.28, sand, 0.52); put(q["dune"] + 0.30, sound("deep-rumble", 0, 2.4, 0.2), 0.75); place(out, rubble(q["dune"] + 0.4, q["dune"] + 1.8, 34, 0.24), 0); x = splash(2.5, 1.1); put(q["dune"] + 1.30, x * (np.minimum(1, secs(2.5) / 0.5) * np.exp(-np.maximum(0, secs(2.5) - 1.1) * 1.1))[:, None], 0.72); put(20.62, swish(0.5, 700, 5200, 0.7, (-0.7, 0.7)), 0.34)
    # 7 gold
    fly(3, q["gold"] - 0.05, 0.62); place(out, shimmer(q["gold"] + 1.0, q["mine"] + 0.1, 150, 0.075), 0); put(q["gold"] + 0.95, swish(1.9, 300, 3800, 0.55, (0, 0)), 0.34); put(q["mine"] - 0.62, swish(0.8, 260, 6000, 0.86), 0.62); put(q["mine"], sound("boom-3", 0, 2.4), 0.55)
    for j, tt in enumerate((0.16, 0.42, 0.72, 1.06, 1.46)): put(q["mine"] + tt, swish(0.34, 260, 2300, 0.5, (0.8 * (-1) ** j, -0.8 * (-1) ** j)), 0.36)
    put(q["mine"] + 0.1, np.stack([fire(3.0, 3)] * 2, 1) * env(int(3.0 * SR), 0.2, 1.0)[:, None], 0.20); [put(q["mine"] + 1.9 + 3.1 * rng.random(), drip(rng.uniform(700, 1300)), 0.18, rng.uniform(-0.7, 0.7)) for _ in range(9)]; place(out, shimmer(29.2, q["meet"], 90, 0.085, 3000, 8200), 0); put(29.40, sound("bloom-major", 0, 2.4, 0.1), 0.45)
    # 8 the pin, the size of a mountain
    fly(4, q["meet"] - 0.05, 0.55); [put(q["meet"] + 0.15 + 0.1 * j, swish(q["pin"] - q["meet"] - 0.2 - 0.1 * j, 300 + 160 * j, 5200, 0.93, (-0.9 + 0.6 * j, 0)), 0.26) for j in range(4)]; drop(q["pin"], out, 3.2); put(q["pin"], sound("finale-hit", 0, 3.0), 0.75); put(q["pin"], sound("deep-rumble", 0, 1.8, 0.1), 0.6)
    # 9 the sea
    x = secs(1.4); put(q["sea"], lowpass(rng.standard_normal((len(x), 2)), 260) * env(len(x), 0.1, 0.3)[:, None], 0.9); [put(q["sea"] + 1.2 * rng.random(), drip(rng.uniform(260, 620)), 0.20, rng.uniform(-0.8, 0.8)) for _ in range(12)]; d = 3.1; x = splash(d, 1.25); t = secs(d); put(q["drain"] - 0.05, x * (np.minimum(1, t / 0.7) * np.exp(-np.maximum(0, t - 1.7) * 1.5))[:, None], 1.05); put(q["drain"], sound("deep-rumble", 0, 3.0, 0.3), 0.95); f = 520 * np.exp(-t * 0.75) + 60; put(q["drain"], bandpass(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.10 * np.sin(2 * np.pi * 5.5 * t))) / SR), 50, 1200) * env(len(t), 0.5, 1.2), 0.10)
    x = secs(2.6); put(q["green"] - 0.05, np.stack([bandpass(rng.standard_normal(len(x)), 1500, 7000) for _ in range(2)], 1) * ((0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * x + 2 * np.sin(x * 5)))) * env(len(x), 0.5, 1.0))[:, None], 0.13); place(out, shimmer(q["green"], q["garden"], 80, 0.05, 2400, 6400), 0); put(q["garden"] - 0.75, swish(0.95, 260, 5600, 0.86), 0.62)
    # 10 the garden
    place(out, birds(q["green"] + 1.2, q["gate"] - 0.2, 30, 0.055), 0); a, x, g = stream(q["garden"] - 0.1, 4.3, 0.34, 1.1, (0.3, 0.6)); put(a, x, g); put(q["garden"], bed("wind", 4.1, 1, 0.5, 0.8), 0.22)
    # 11 the sword
    put(q["gate"] - 0.02, sound("boom-1", 0, 3.0), 0.85); put(q["gate"], sound("deep-rumble", 0, 3.5, 0.2), 0.7); f = fire(q["page"] - q["gate"] + 0.1, 1); put(q["gate"], np.stack([f, np.roll(f, 700)], 1) * env(len(f), 0.05, 0.25)[:, None], 0.62); x = secs(q["page"] - q["gate"]); roar = lowpass(rng.standard_normal(len(x)), 320) * (0.7 + 0.3 * np.sin(2 * np.pi * 1.66 * x)); put(q["gate"], roar * env(len(x), 0.1, 0.2), 0.75); t, j = q["gate"] + 0.15, 0
    while t < q["page"] - 0.35: put(t, swish(0.62, 130, 1500, 0.55, (0.7 * (-1) ** j, -0.7 * (-1) ** j)), 0.72); t += 0.604; j += 1
    put(q["gate"] + 0.2, swish(1.7, 120, 900, 0.6), 0.5); put(q["sword"], sound("boom-2", 0, 2.4), 0.8); put(q["sword"], ting(2.2, 1310), 0.10); put(q["page"] - 0.3, swish(0.32, 400, 3000, 0.8), 0.3)
    # 12 pages; then leaves
    t = q["page"] + 0.04
    while t < q["page"] + 1.98: x = secs(0.07); put(t, bandpass(rng.standard_normal(len(x)), 900, 6800) * np.sin(np.pi * x / 0.07) ** 0.8, 0.22 * (0.6 + 0.6 * rng.random()), rng.uniform(-0.5, 0.5)); t += 0.046
    x = secs(0.16); put(q["page"] + 2.04, (bandpass(rng.standard_normal(len(x)), 260, 3800) * np.exp(-x * 34)), 0.62); put(q["tree"] - 0.45, sound("bloom-major", 0, 2.6, 0.2), 0.36); place(out, shimmer(q["tree"] - 0.2, q["open"], 120, 0.062, 2600, 7400), 0)
    for _ in range(46): x = secs(0.05 + 0.08 * rng.random()); put(q["tree"] + 0.15 + 2.3 * rng.random(), bandpass(rng.standard_normal(len(x)), 1200, 6000) * np.sin(np.pi * x / x[-1]).clip(0) ** 1.2, 0.09, rng.uniform(-0.6, 0.6))
    for _ in range(10): x = secs(0.12); put(q["tree"] + 0.1 + 1.6 * rng.random(), np.sin(2 * np.pi * rng.uniform(120, 260) * x * (1 + 0.6 * x)) * np.exp(-x * 30), 0.16)
    # 13 the gates
    put(q["open"] + 0.02, sound("boom-3", 0, 3.0), 0.85); x = secs(2.1); grind = np.tanh(2 * lowpass(rng.standard_normal(len(x)), 190)) * (0.55 + 0.45 * np.sin(2 * np.pi * 11 * x + 3 * np.sin(x * 4))) + 0.25 * bandpass(rng.standard_normal(len(x)), 300, 1400); put(q["open"] + 0.12, grind * env(len(x), 0.08, 0.7), 0.62); put(q["open"] + 0.3, sound("bloom-major", 0, 2.8, 0.2), 0.55); put(q["open"] + 0.2, swish(2.0, 160, 2600, 0.4), 0.42); put(q["open"] + 2.05, burst(0.5, 40, 420, 9), 0.7)
    fly(2, q["way"], 0.40); place(out, birds(q["open"] + 1.6, DUR - 0.5, 52, 0.055), 0); a, x, g = stream(q["way"] + 1.4, DUR - q["way"] - 1.6, 0.20, 1.0, (0.8, 0.8)); put(a, x, g); place(out, shimmer(q["iam"], q["end"] + 0.6, 70, 0.055, 2400, 6400), 0); put(q["iam"] - 0.7, swish(0.75, 300, 4600, 0.92), 0.40)
    # 14 arrived
    drop(q["arrive"], out, 1.5); put(q["arrive"], sound("boom-2", 0, 1.8), 0.45); return out


def follow(x, seconds):
    """Loudness over time."""
    n = int(seconds * SR); return np.sqrt(uniform_filter1d(x**2, n).clip(1e-12))


def make_room(voice, bed, clear=13.0):
    """Turns down only the part of the sound that would cover the words, only while they are spoken, and only as far as needed:
    in the speech band everything else stays `clear` dB under the narrator. The deep hits underneath are left whole."""
    low = sosfiltfilt(butter(2, 240, "low", fs=SR, output="sos"), bed, axis=0); high = sosfiltfilt(butter(2, 5200, "high", fs=SR, output="sos"), bed, axis=0); mid = bed - low - high
    speech = follow(sosfiltfilt(butter(2, [350, 4500], "band", fs=SR, output="sos"), voice), 0.16); speech = maximum_filter1d(speech, int(0.36 * SR)); talk = np.clip((speech - 0.012) / 0.03, 0, 1)
    need = np.clip(speech / (follow(mid.mean(1), 0.10) * 10 ** (clear / 20)), 0.10, 1); gain = 1 - talk * (1 - need); gain = minimum_filter1d(gain, int(0.07 * SR)); gain = sosfiltfilt(butter(1, 5, "low", fs=SR, output="sos"), gain).clip(0.08, 1)
    return low * (1 - 0.22 * talk)[:, None] + mid * gain[:, None] + high * np.sqrt(gain)[:, None]


def composed():
    """The composed track, with a little more weight in the deepest drums."""
    y = np.pad(sf.read(TRACK, always_2d=True)[0], ((0, SR), (0, 0)))[:N]; return (y + 0.45 * sosfiltfilt(butter(2, [28, 75], "band", fs=SR, output="sos"), y, axis=0)) * (TRACK_LEVEL / SCORE_LEVEL)


def main():
    voice, _ = sf.read(ROOT / "public" / "audio" / "voice.wav"); pool = ProcessPoolExecutor(2); a, b = pool.submit(effects), pool.submit(composed if COMPOSED else music); fx, score = a.result()[:N], b.result()[:N]; pool.shutdown(); score = highpass(score, 30); fx = highpass(fx, 28); voice = voice * 1.42
    score *= SCORE_LEVEL; fx *= 0.60; hush = 1 - np.maximum.reduce([0.85 * window(M["pin"] - 0.09, M["pin"] - 0.02, 0.03, 0.015), 0.80 * window(M["gone"] - 0.02, M["gone"] + 0.22, 0.03, 0.25), 0.80 * window(M["page"] - 0.02, M["page"] + 0.10, 0.03, 0.30), 0.55 * window(M["sword"] - 0.10, M["sword"] - 0.02, 0.03, 0.015), 0.55 * window(M["iam"] - 0.14, M["iam"] - 0.03, 0.05, 0.02)])[:N, None]; score *= hush        # held breaths: before the pin, when the river is gone, at the page, before the sword and the answer
    both = make_room(voice, score + fx, 14.0 if COMPOSED else 13.0); parts = {"bed": both, "voice": np.stack([voice] * 2, 1)}; print("music:", "the composed track" if COMPOSED else "our own score")
    mix = np.tanh(sum(parts.values()) * 0.92); t = np.arange(N) / SR; mix *= (0.5 + 0.5 * np.cos(np.pi * np.clip((t - (DUR - 0.95)) / 0.90, 0, 1)))[:, None] * np.clip(t / 0.004, 0, 1)[:, None]      # the last chord fades, and the film can start again
    mix *= MIX_LEVEL; assert np.abs(mix).max() < 0.95, np.abs(mix).max(); sf.write(ROOT / "public" / "audio" / "mix.wav", mix, SR, subtype="PCM_16")
    if "--parts" in sys.argv:
        (ROOT / "out").mkdir(exist_ok=True); sf.write(ROOT / "out" / "music.wav", score, SR, subtype="FLOAT"); sf.write(ROOT / "out" / "fx.wav", fx, SR, subtype="FLOAT")
        for k, v in parts.items(): sf.write(ROOT / "out" / f"{k}.wav", v, SR, subtype="FLOAT")
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9); cuts = sorted(M.values()) + [DUR]; names = {v: k for k, v in M.items()}
    for a, b in zip(cuts, cuts[1:]):
        s = slice(int(a * SR), int(b * SR)); print(f"{names.get(a, 'start'):8s}{a:5.1f}  " + "  ".join(f"{k} {db(v[s]):6.1f}" for k, v in parts.items()) + f"  mix {db(mix[s]):6.1f}")


if __name__ == "__main__":
    main()
