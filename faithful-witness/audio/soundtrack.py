"""The whole soundtrack on the clock in src/score.json: orchestra, drums, effects, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

The Moon has four notes of glass: D, A, F, E. They sound whenever it speaks or is seen: calm for the faithful witness, wide over the
marching nation, backwards when it stands still, on one cello in Gethsemane, and in the major key once the stone is gone.
Two moments have no music on purpose: when time stands still, and when the sun has gone dark.
A composed track cut to the film (audio/music/fitted.wav) is used in place of our own score, if there is one (--own-score: never).
"""
import json
import pathlib
import re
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
TRACK = ROOT / "audio" / "music" / "fitted.wav"
COMPOSED = TRACK.exists() and "--own-score" not in sys.argv
TRACK_LEVEL = 0.92
SCORE_LEVEL, FX_LEVEL, MIX_LEVEL = 0.52, 0.60, 0.95
soft = np.random.default_rng(41)


# ---------------------------------------------------------------- the same moments as in lens/shots.h
ease = lambda x: x * x * (3 - 2 * x)
STEPS = [M["steps"] - 0.55 + 0.27 * i for i in range(10)]                                                      # bare feet on the garden path (lens/tomb.h)
PACES = [t for t in (M["lake"] + (n * 0.5 - 0.22) / 0.82 for n in range(1, 6)) if M["lake"] + 0.6 < t < M["disc"]]   # and on the water (lens/lake.h)
CITIES = [M["world"] + 0.78 + 1.75 * (k / 40) ** 0.8 for k in range(41)]


def window(a, b, rise=0.15, fall=0.15):
    """0 outside a..b, 1 inside, with smooth shoulders; one value per sample."""
    t = np.arange(N + 6 * SR) / SR; return ease(np.clip((t - a + rise) / rise, 0, 1)) * ease(np.clip((b + fall - t) / fall, 0, 1))


def buf():
    return np.zeros((N + 6 * SR, 2))


def sound(name, a=0.0, b=None, fade=0.02, rate=1.0, back=False):
    x, _ = sf.read(ROOT / "audio" / "sounds" / f"{name}.wav", always_2d=True); x = x[int(a * SR) : int(b * SR) if b else None].copy()
    if rate != 1.0:
        t = np.arange(int(len(x) / rate)) * rate; x = np.stack([np.interp(t, np.arange(len(x)), x[:, c]) for c in range(2)], 1)
    n = min(int(fade * SR), len(x) // 2); x[:n] *= np.linspace(0, 1, n)[:, None]; x[-n:] *= np.linspace(1, 0, n)[:, None]; return x[::-1] if back else x


def secs(d):
    return np.arange(int(d * SR)) / SR


# ---------------------------------------------------------------- the orchestra
def orchestra():
    p = {k: Part(k) for k in ("strings", "tremolo", "cello", "bass", "pizz", "horns", "trombones", "tuba", "trumpet", "choir", "oohs", "reed", "flute", "harp", "timpani", "taiko", "bells", "glock", "celesta", "violins", "slow_strings", "vibes", "santur", "ney", "sorna", "marimba")}; p["frame"] = Part("melodic_tom")
    low = lambda names, a, d, v=100: (p["trombones"].chord(names, a, d, v), p["tuba"].note(names.split()[0], a, d, v))
    drum = lambda t, v=110, k="D2": (p["taiko"].note(k, t, 0.5, v), p["taiko"].note("A1", t, 0.5, v * 0.8))
    run = lambda part, names, a, step, v=84, last=0.6: part.line([(k, a + step * j) for j, k in enumerate(names.split())] + [(None, a + step * len(names.split()) + last)], v)
    def glass(names, times, v=84, ring=2.2):                 # the Moon speaks: bells of glass, always the same four notes
        for n, t in zip(names.split(), times): up = n[:-1] + str(int(n[-1]) + 1); p["celesta"].note(n, t, ring, v); p["vibes"].note(n, t, ring, v * 0.80); p["glock"].note(up, t + 0.012, ring * 0.7, v * 0.40); p["bells"].note(n, t, ring, v * 0.42)
    q = M

    # 1 the footprint: one deep breath, two glass notes, and away
    p["bass"].note("D2", 0.0, 1.6, 84); p["slow_strings"].chord("D3 A3", 0.0, 1.62, 58); glass("D5 A5", (0.02, 0.62), 78, 1.4); p["timpani"].note("D2", 0.0, 1.0, 96); p["tremolo"].chord("A4 D5", 0.95, 0.78, 88).swell(0.95, 1.72, 24, 120); run(p["violins"], "A5 G5 F5 E5 D5 C5 A4 G4 F4 D4", 1.70, 0.052, 98, 0.05)
    # 2 the storm, and somebody in it
    a = q["lake"]; low("D1 D2 A2", a, 1.25, 112); drum(a, 122); p["cello"].chord("D3 A3", a, 1.4, 96); p["tremolo"].chord("D4 F4 A4", a, 1.0, 92).chord("Bb3 D4 F4 Bb4", a + 1.0, 0.72, 98).chord("D4 F#4 A4 D5", a + 1.72, 0.56, 104).swell(a, a + 2.25, 58, 124)
    p["horns"].line([("D4", a + 0.42), ("A4", a + 0.74), ("D5", a + 1.12), ("C5", a + 1.45), ("D5", a + 1.72), (None, a + 2.22)], 112); p["choir"].chord("Bb3 F4 Bb4 D5", a + 1.0, 0.72, 104).chord("D4 F#4 A4 D5", a + 1.72, 0.62, 116); p["bass"].line([("D2", a), ("Bb1", a + 1.0), ("D2", a + 1.72), (None, a + 2.3)], 100)
    [drum(a + 0.37 * j, 70 + 7 * j, "G1" if j % 2 else "D2") for j in range(1, 5)]; low("D1 D2", a + 1.72, 0.55, 110); drum(a + 1.72, 118)
    # 3 the witness: the Moon's own tune
    a = q["disc"] + 0.12; p["slow_strings"].chord("D3 A3 F4 E5", a, 2.45, 60).swell(a, a + 2.4, 50, 96); p["bass"].note("D2", a, 2.4, 62); glass("D5 A4 F5 E5", (a, a + 0.52, a + 1.04, a + 1.56), 92, 2.6); glass("A5 E6", (a + 2.02, a + 2.34), 56, 1.6); p["oohs"].chord("A3 D4 F4", a + 0.2, 2.2, 54)
    # 4 all the lamps go out: every step deeper, every step darker
    a, b = q["lights"] + 0.20, q["glint"]; names = "D5 C5 Bb4 A4 G4 F4 Eb4 D4 C4 Bb3 A3 G3".split()
    for j, n in enumerate(names): t = a + (b - a) * (j / len(names)) ** 1.08; p["pizz"].note(n, t, 0.18, 88 - 2 * j); p["harp"].note(n, t, 0.5, 80 - 2 * j); (p["marimba"].note(n, t, 0.2, 70) if j % 2 == 0 else None)
    p["tremolo"].chord("D3 A3", a, b - a, 74).swell(a, b, 96, 34); p["bass"].line([("D2", a), ("C2", a + 0.75), ("Bb1", a + 1.4), (None, b)], 86); p["timpani"].note("D2", b - 0.05, 1.2, 92)
    # 5 the map in moonlight: an old reed over a harp, in the scale of the desert
    a, b = b, q["sand"]; [p["harp"].note(n, a + 0.02 + 0.115 * j, 1.4, 66 + 1.3 * j) for j, n in enumerate("D3 A3 D4 F#4 A4 D5 F#5 A5 G5 F#5 Eb5 D5 F#5 A5 D6".split())]; p["reed"].line([("A4", a + 0.18), ("Bb4", a + 0.62), ("A4", a + 0.80), ("G4", a + 0.98), ("F#4", a + 1.18), ("Eb4", a + 1.46), ("D4", a + 1.64), (None, a + 2.1)], 104); p["slow_strings"].chord("D3 A3 D4", a, 1.8, 58); p["bass"].note("D2", a, 1.8, 66)
    # 6 a nation on its feet
    a, b, s = q["sand"], q["moon"], 0.196; i, t = 0, a
    while t < b + 0.35:
        g = 74 + 34 * (t - a) / (b - a); n = "D3 D3 Eb3 D3 F#3 Eb3 D3 A3".split()[i % 8]; p["cello"].note(n, t, s * 0.9, g); (p["bass"].note(n[:-1] + "2", t, s * 1.5, g - 4) if i % 2 == 0 else None); (p["violins"].note("D5 A4 D5 Eb5 F#5 Eb5 D5 C5".split()[i % 8], t, s * 0.8, g - 14) if t > a + 0.9 else None)
        if i % 8 in (0, 3, 6): drum(t, g + (10 if i % 8 == 0 else -8), "D2" if i % 8 == 0 else "G1")
        else: p["frame"].note("A2" if i % 2 else "D3", t, 0.12, g * 0.72)
        t += s; i += 1
    p["ney"].line([("D5", a + 0.62), ("Eb5", a + 1.0), ("F#5", a + 1.2), ("G5", a + 1.55), ("F#5", a + 1.75), ("Eb5", a + 1.95), ("D5", a + 2.15), (None, b + 0.1)], 108); p["choir"].chord("D3 A3", a + 0.9, 1.6, 84).swell(a + 0.9, b, 40, 110)
    # 7 across the full Moon
    a, b = q["moon"] + 0.38, q["sea"]; p["strings"].chord("Bb2 F3 D4 F4 Bb4", a, 0.98, 100).chord("F2 C4 F4 A4 C5", a + 0.98, 0.72, 104); p["horns"].line([("D4", a), ("F4", a + 0.3), ("Bb4", a + 0.6), ("A4", a + 0.98), ("C5", a + 1.32), (None, b)], 108); p["choir"].chord("D4 F4 Bb4", a, 0.98, 100).chord("C4 F4 A4", a + 0.98, 0.72, 104); p["bass"].line([("Bb1", a), ("F2", a + 0.98), (None, b)], 100); glass("D5 A4 F5 E5", (a + 0.02, a + 0.42, a + 0.84, a + 1.26), 84, 1.2); drum(a, 118); [drum(b - 0.42 + 0.07 * j, 60 + 9 * j) for j in range(6)]
    # 8 the sea opens
    a = b; cut = q["canyon"] - 0.22; p["tremolo"].chord("D3 A3 D4 Eb4", a, cut - a, 92).swell(a, cut, 50, 127); p["trombones"].chord("D2 A2", a, cut - a, 84).swell(a, cut, 40, 124); [drum(a + 0.94 * (j / 13) ** 0.8, 54 + 5 * j, "G1" if j % 2 else "D2") for j in range(13)]
    low("D1 D2 A2", cut, 0.80, 124); drum(cut, 127); drum(cut + 0.09, 108, "G1"); p["choir"].chord("D4 F4 A4 D5", cut, 0.62, 124).chord("Bb3 F4 Bb4 D5", cut + 0.62, 0.56, 120).chord("C4 G4 C5 E5", cut + 1.18, 0.42, 120).chord("D4 A4 D5 F#5", cut + 1.60, 0.52, 124); p["strings"].chord("D3 A3 D4 F4", cut, 0.62, 112).chord("Bb2 F3 Bb3 D4", cut + 0.62, 0.56, 110).chord("C3 G3 C4 E4", cut + 1.18, 0.42, 112).chord("D3 A3 D4 F#4", cut + 1.60, 0.52, 116); p["bass"].line([("D2", cut), ("Bb1", cut + 0.62), ("C2", cut + 1.18), ("D2", cut + 1.6), (None, cut + 2.1)], 114)
    p["horns"].line([("D4", cut), ("A4", cut + 0.2), ("D5", cut + 0.4), ("F5", cut + 0.62), ("D5", cut + 0.92), ("E5", cut + 1.18), ("G5", cut + 1.40), ("F#5", cut + 1.6), (None, cut + 2.08)], 120); p["trumpet"].line([("D5", cut + 0.62), ("F5", cut + 0.92), ("G5", cut + 1.18), ("A5", cut + 1.6), (None, cut + 2.08)], 104); run(p["violins"], "D4 F4 A4 D5 F5 A5 D6 F6 E6 D6 A5 F5 D5 F5 A5 D6 C6 Bb5 A5 G5 F5 G5 A5 C6 E6 D6 C6 A5", cut, 0.074, 98, 0.1); [drum(cut + 0.31 * j, 106 + 3 * (j % 2), "G1" if j % 2 else "D2") for j in range(1, 7)]
    # 9 the battle, and the shout
    a, b, s = q["hail"] + 0.16, q["stop"], 0.158; i, t = 0, a
    while t < b - 0.03:
        g = 78 + 40 * (t - a) / (b - a); p["cello"].note("D3 D3 F3 D3 G3 D3 Ab3 G3".split()[i % 8], t, s * 0.85, g); (p["bass"].note("D2", t, s * 1.6, g - 6) if i % 2 == 0 else None); (p["violins"].note("D5 D5 F5 D5 G5 D5 Ab5 G5".split()[i % 8], t, s * 0.8, g - 12) if i > 5 else None)
        if i % 8 in (0, 3, 6): drum(t, g + 6, "D2" if i % 8 == 0 else "G1")
        else: p["frame"].note("A2" if i % 2 else "D3", t, 0.12, g * 0.8)
        t += s; i += 1
    p["trumpet"].line([("D4", a + 0.62), ("A4", a + 0.80), (None, a + 1.42)], 100).line([("D4", a + 1.44), ("A4", a + 1.58), ("D5", a + 1.74), (None, b)], 116); p["horns"].chord("D4 A4", a + 0.8, 0.6, 104).chord("Ab4 D5", a + 1.58, b - a - 1.58, 116); p["trombones"].chord("D2 A2", a + 1.2, b - a - 1.2, 90).swell(a + 1.2, b, 50, 127); p["tremolo"].chord("D4 Ab4 D5", a + 1.2, b - a - 1.2, 96).swell(a + 1.2, b, 40, 127)
    low("D1 D2", b, 0.30, 127); drum(b, 127)
    # 10 nothing moves
    a = b; [p["glock"].note(n, a + 0.34 + 0.36 * j, 2.0, 46 + 3 * (j % 3)) for j, n in enumerate("E6 F6 A5 D6 E6 A6 F6".split())]; p["violins"].note("A6", a + 0.10, 2.9, 46); p["violins"].note("E6", a + 0.9, 2.1, 42); glass("E5 F5 A4 D5", (a + 0.55, a + 1.07, a + 1.59, a + 2.11), 62, 2.4)
    # 11 a lullaby for shepherds
    a = q["night"] + 0.05; [p["harp"].note(n, a + 0.215 * j, 0.9, 62) for j, n in enumerate("F3 C4 A4 F4 C4 A4 Bb2 F4 D5 Bb4 F4".split())]; p["flute"].line([("C5", a + 0.2), ("A4", a + 0.62), ("C5", a + 0.84), ("D5", a + 1.05), ("C5", a + 1.48), ("A4", a + 1.90), (None, a + 2.3)], 96); p["slow_strings"].chord("F3 C4 A4", a, 1.35, 52).chord("Bb2 F4 D5", a + 1.3, 1.05, 54); p["bass"].line([("F2", a), ("Bb1", a + 1.3), (None, a + 2.35)], 58)
    # 12 brighter than the Moon
    a = q["glory"]; top = a + 0.62; p["tremolo"].chord("F4 A4 C5", a - 0.1, 0.72, 92).swell(a - 0.1, top, 26, 127); p["timpani"].line([("F2", a + 0.05 * j) for j in range(12)] + [(None, top)], 72); drum(top, 116, "F1"); p["choir"].chord("F4 A4 C5 F5", top, 0.78, 122).chord("G4 Bb4 D5 G5", top + 0.78, 0.60, 118).chord("F4 A4 C5 F5", top + 1.38, 0.72, 112); p["strings"].chord("F3 C4 A4 C5 F5", top, 0.78, 104).chord("Eb3 Bb3 G4 Bb4 Eb5", top + 0.78, 0.60, 102).chord("F3 C4 F4 A4 C5", top + 1.38, 0.72, 96); low("F1 F2 C3", top, 0.75, 106); p["bass"].line([("F2", top), ("Eb2", top + 0.78), ("F2", top + 1.38), (None, top + 2.1)], 98)
    run(p["violins"], "C5 F5 A5 C6 F6 C6 A5 F5 G5 Bb5 D6 G6 D6 Bb5 A5 C6 F6 A6", top, 0.112, 88, 0.1); p["trumpet"].line([("C5", top), ("F5", top + 0.26), ("G5", top + 0.78), ("A5", top + 1.1), ("F5", top + 1.38), (None, top + 1.95)], 88); [p["bells"].note(n, top + 0.26 * j, 1.6, 84) for j, n in enumerate("F5 C5 A5 F5 C6 A5 F5".split())]
    # 13 Gethsemane: one cello
    a = q["garden"] + 0.02; p["slow_strings"].chord("D3 A3 F4", a, 2.9, 48).chord("Bb2 F3 D4", a + 2.9, 2.0, 50).chord("G2 D3 Bb3", a + 4.9, 1.2, 50).chord("A2 E3 A3", a + 6.05, 1.2, 50); p["bass"].line([("D2", a), ("Bb1", a + 2.9), ("G1", a + 4.9), ("A1", a + 6.05), (None, a + 7.2)], 54); glass("D5 A4 F5 E5", (a + 0.35, a + 0.95, a + 1.75, a + 2.35), 60, 2.6)
    p["cello"].line([("D4", a + 3.15), ("A3", a + 3.72), ("F4", a + 4.10), ("E4", a + 4.72), ("D4", a + 5.0), ("C4", a + 5.42), ("Bb3", a + 5.62), ("A3", a + 6.10), (None, a + 7.0)], 108); p["cello"].swell(a + 3.1, a + 7.0, 78, 112)
    # 14 the torches
    a, b = q["torches"] - 0.1, q["noon"]; [drum(a + 0.24 * j, 50 + 9 * j, "D2" if j % 2 == 0 else "G1") for j in range(6)]; p["tremolo"].chord("D3 Eb3 A3", a, b - a, 86).swell(a, b, 30, 118); p["bass"].note("D2", a, b - a, 84); p["trombones"].chord("D2 Ab2", a + 0.5, b - a - 0.5, 72).swell(a + 0.5, b, 30, 104)
    # 15 noon; and then the light goes
    a, d = b, q["dark"]; p["violins"].chord("A5 E6", a, d - a + 0.2, 74); p["slow_strings"].chord("A3 E4", a, d - a, 58); [p["pizz"].note("A4", a + 0.255 * j, 0.1, 58) for j in range(4)]; run(p["strings"], "E5 D5 C5 Bb4 A4 G4 F4 E4 D4 C4 Bb3 A3", d - 0.02, 0.055, 104, 0.05); low("D1 D2 Ab2", d + 0.62, 1.1, 116); drum(d + 0.62, 124); p["timpani"].note("D2", d + 0.62, 1.6, 116); p["bass"].note("D2", d + 0.62, 1.4, 92)
    # 16 an eclipse?
    a = q["align"]; [p["pizz"].note(n, a + 0.05 + 0.176 * j, 0.12, 66) for j, n in enumerate("D4 F4 Ab4 D4 F4 Ab4 B4 Ab4".split())]; p["marimba"].line([("D3", a + 0.05), ("D3", a + 0.40), ("D3", a + 0.75), ("D3", a + 1.1), (None, a + 1.3)], 70); p["reed"].line([("Ab4", a + 0.60), ("B4", a + 0.95), (None, a + 1.3)], 72)
    t = a + 1.42; p["strings"].chord("A3 E4 A4 C#5 E5", t, 0.92, 100).swell(t, t + 0.9, 60, 124); p["horns"].chord("A3 E4 A4", t, 0.85, 96); p["bass"].note("A1", t, 0.9, 92); glass("E5 A5", (t, t + 0.24), 90, 1.2)
    t = a + 2.45; arp = "D4 A4 D5 E5 F5 E5 D5 A4".split(); [(p["vibes"].note(arp[j % 8], t + 0.128 * j, 0.5, 68), p["harp"].note(arp[j % 8], t + 0.128 * j, 0.5, 60)) for j in range(16)]; p["slow_strings"].chord("D3 A3 F4", t, 2.0, 60); p["bass"].note("D2", t, 2.0, 74); glass("D5 A4 F5", (t + 0.38, t + 0.74, t + 1.10), 88, 1.4)
    # 17 every sunrise of the world in one ring
    a, b = q["ring"] - 0.1, q["tomb"]; p["choir"].chord("D4 A4 D5", a, b - a, 90).swell(a, b, 30, 118); p["tremolo"].chord("D4 A4 D5 A5", a, b - a, 84).swell(a, b, 26, 112)
    p["oohs"].chord("D3 A3 D4", b, 1.15, 62); p["violins"].note("D6", b, 1.3, 48); p["bass"].note("D2", b, 1.1, 60)
    # 18 the stone moves, and he is not there any more
    a = q["roll"]; out = 47.46; p["tremolo"].chord("A3 E4 A4", a - 0.1, out - a + 0.1, 88).swell(a - 0.1, out, 34, 127); p["trombones"].chord("A1 A2", a, out - a, 74).swell(a, out, 30, 118); [drum(out - 0.60 + 0.10 * j, 56 + 9 * j) for j in range(6)]
    low("D1 D2 A2", out, 0.82, 120); drum(out, 126); p["choir"].chord("D4 F#4 A4 D5", out, 0.80, 122).chord("G4 B4 D5 G5", out + 0.80, 0.62, 112); p["strings"].chord("D3 A3 D4 F#4 A4 D5", out, 0.80, 110).chord("G2 D3 B3 D4 G4 B4", out + 0.80, 0.62, 100); p["horns"].line([("A4", out), ("D5", out + 0.2), ("F#5", out + 0.5), ("G5", out + 0.8), (None, out + 1.38)], 118); p["trumpet"].line([("D5", out), ("A5", out + 0.34), ("B5", out + 0.8), (None, out + 1.38)], 100); p["bass"].line([("D2", out), ("G1", out + 0.8), (None, out + 1.42)], 108); [p["bells"].note(n, out + 0.17 * j, 2.0, 92) for j, n in enumerate("D5 A5 F#5 D6 A5 F#5 G5 B5".split())]; run(p["violins"], "D5 F#5 A5 D6 F#6 D6 A5 F#5 G5 B5 D6 G6", out, 0.112, 96, 0.2)
    # 19 steps, and nobody
    for t, n in zip(STEPS, "D4 F#4 A4 D5 E5 F#5 A5 B5 D6 A6".split()): p["harp"].note(n, t, 1.2, 78); p["celesta"].note(n, t, 1.0, 60)
    a = 48.95; p["slow_strings"].chord("D3 A3 F#4", a, 1.4, 56).chord("G2 D3 B3 E4", a + 1.40, 1.25, 58); p["bass"].line([("D2", a), ("G1", a + 1.4), (None, a + 2.7)], 60); glass("D5 A4 F#5 E5", (50.38, 50.72, 51.06, 51.40), 88, 2.2)
    # 20 no light of its own; and then it has
    a = q["dawn"] + 0.10; p["bass"].note("D2", a, 1.5, 60); p["slow_strings"].chord("D3 A3", a, 1.45, 44); p["oohs"].chord("D3 A3", a + 0.2, 1.2, 46); t = 53.36; p["strings"].chord("G2 D3 B3 G4 B4", t, 0.72, 86).chord("A2 E3 C#4 A4 C#5", t + 0.72, 0.60, 94).swell(t, t + 1.3, 52, 118); p["horns"].line([("D4", t), ("G4", t + 0.24), ("B4", t + 0.48), ("A4", t + 0.72), ("C#5", t + 1.0), (None, t + 1.34)], 96); glass("D5 B4 G5 E5", (t, t + 0.33, t + 0.72, t + 1.05), 86, 1.6); p["bass"].line([("G1", t), ("A1", t + 0.72), (None, t + 1.32)], 88)
    # 21 the lamps come back, from one city
    a, b = q["world"] + 0.10, q["look"]; [p["glock"].note("D6 F#6 A6 B6 E6".split()[j % 5], t2, 0.5, 44 + 0.7 * j) for j, t2 in enumerate(CITIES)]
    p["strings"].chord("D3 A3 D4 F#4 A4", a, 0.95, 92).chord("B2 F#3 D4 F#4 B4", a + 0.95, 0.75, 98).chord("G2 D3 B3 D4 G4 B4", a + 1.70, 0.78, 104).swell(a, b, 58, 127); p["choir"].chord("D4 F#4 A4", a + 0.3, 0.65, 86).chord("D4 F#4 B4", a + 0.95, 0.75, 96).chord("D4 G4 B4 D5", a + 1.7, 0.78, 108); p["horns"].line([("A4", a + 0.2), ("D5", a + 0.55), ("F#5", a + 0.95), ("E5", a + 1.32), ("D5", a + 1.70), ("G5", a + 2.05), (None, b)], 110); p["bass"].line([("D2", a), ("B1", a + 0.95), ("G1", a + 1.7), (None, b)], 100); [drum(a + 0.95 + 0.25 * j, 74 + 6 * j, "D2" if j % 2 == 0 else "G1") for j in range(6)]; run(p["violins"], "A4 D5 F#5 A5 D6 A5 F#5 D5 B4 D5 F#5 B5 D6 B5 F#5 D5 B4 D5 G5 B5 D6 G6 B6", a, 0.106, 82, 0.1)
    # 22 tonight
    a = b + 0.02; p["slow_strings"].chord("D3 A3 F#4 A4", a, 1.15, 62).chord("G2 D3 B3 E4", a + 1.12, 0.95, 60); p["bass"].line([("D2", a), ("G1", a + 1.12), (None, a + 2.0)], 64); glass("D5 A4 F#5 E5", (a + 0.16, a + 0.50, a + 0.86, a + 1.24), 92, 2.2); p["harp"].line([(n, a + 0.12 * j) for j, n in enumerate("D3 A3 D4 F#4 A4 D5 F#5 A5".split())] + [(None, a + 1.4)], 58)
    a = q["print"]; p["tremolo"].chord("A4 D5 A5", a - 0.1, 0.85, 80).swell(a - 0.1, a + 0.7, 30, 112); p["slow_strings"].chord("D3 A3", a + 0.1, 1.75, 54); p["bass"].note("D2", a + 0.72, 1.1, 72); glass("D5 A5", (a + 0.80, a + 1.22), 66, 1.2); p["timpani"].note("D2", a + 0.78, 0.9, 74)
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
    s = orchestra(); seat = dict(strings=(-0.15, 1.25), tremolo=(0.2, 1.1), cello=(0.35, 1.5), bass=(0.3, 2.6), pizz=(0.1, 1.25), horns=(-0.35, 1.2), trombones=(0.3, 1.2), tuba=(0.15, 1.7), trumpet=(0.25, 0.8), choir=(0, 1.55), oohs=(0, 1.05), reed=(-0.1, 2.0), flute=(-0.2, 1.7), harp=(-0.4, 1.3), timpani=(0.05, 2.4), taiko=(0, 2.3), bells=(0.1, 1.5), glock=(0.2, 1.0), celesta=(0.25, 1.6), violins=(-0.4, 1.35), slow_strings=(0, 1.6), vibes=(-0.1, 1.5), frame=(0.2, 1.4), santur=(-0.25, 1.5), santur_k=(-0.25, 1.5), ney=(0.05, 2.0), sorna=(0.3, 0.62), sorna_k=(0.3, 0.62), marimba=(0.2, 1.3))
    dry, hall, velvet = buf(), buf(), buf(); held = np.maximum.reduce([window(M["moon"] + 0.3, M["sea"], 0.1, 0.2), window(M["canyon"] - 0.2, M["hail"], 0.1, 0.2), window(M["glory"] + 0.5, M["garden"], 0.1, 0.3), window(47.4, 49.0, 0.1, 0.3), window(53.3, M["look"], 0.12, 0.3)])[:, None]
    for k, x in s.items():
        pan, g = seat[k]; y = np.zeros_like(dry); y[: len(x)] = spread(x, pan)[: len(dry)] * g
        if k in ("violins", "strings", "tremolo", "choir"): y = highpass(y, 120)
        if k.startswith("sorna"): y = lowpass(y, 3600)
        far = 0.30 if k in ("taiko", "timpani", "bass", "tuba", "pizz", "frame") else 0.72 if k in ("ney", "bells", "vibes", "glock", "sorna", "sorna_k") else 0.52
        if k in ("horns", "trombones", "tuba", "trumpet"): velvet += mellow(y) * held; y = y * (1 - held)      # long notes on headphones: less edge, more room
        if k in ("strings", "violins", "choir"): y = y - 0.34 * sosfiltfilt(butter(2, [1900, 4600], "band", fs=SR, output="sos"), y, axis=0) * held; velvet += lowpass(y, 2600) * held * 0.10
        dry += y * (1 - far); hall += y * far
    deep = buf()                                                           # our own big drum doubles the orchestra's
    for t, v in [(0.0, 1.1), (M["lake"], 1.7), (M["lake"] + 1.72, 1.1), (M["glint"], 0.9), (M["moon"] + 0.38, 1.4), (M["canyon"] - 0.22, 2.1), (M["canyon"] + 0.96, 1.0), (M["stop"], 1.9), (M["glory"] + 0.62, 1.5), (M["dark"] + 0.62, 1.9), (M["align"] + 1.42, 1.0), (M["tomb"], 0.8), (47.46, 2.0), (48.26, 0.9), (M["world"] + 1.05, 1.0), (M["world"] + 1.80, 1.2)]: place(deep, taiko(1.0), t, 0.9 * v)
    for t, L, v in ((M["lake"], 1.4, 0.7), (M["canyon"] - 0.22, 2.0, 0.95), (M["stop"], 0.8, 0.8), (M["glory"] + 0.62, 1.4, 0.45), (M["dark"] + 0.62, 1.7, 0.9), (47.46, 1.6, 0.8), (M["world"] + 1.80, 0.9, 0.5)):      # the sound of something enormous
        x = secs(L); f = 36.71; b = sum(np.sign(np.sin(2 * np.pi * f * k * x * (1 + 0.002 * j))) / k ** 1.1 for k in (1, 2, 3) for j in (-1, 1)); b = lowpass(b, 900) * (0.35 + 0.65 * np.exp(-x * 2.2)) * env(len(x), 0.012, 0.6); place(deep, np.tanh(b * 0.8), t, 0.34 * v)
    for a, b, d in ((0.45, 1.6, 0.62), (M["stop"] + 0.50, M["night"] - 0.3, 0.86), (M["sleep"] - 1.5, M["torches"], 0.92), (M["dark"] + 1.15, M["align"] + 1.2, 0.74), (M["tomb"] + 0.2, M["roll"] - 0.1, 0.66), (M["dawn"] + 0.9, 53.2, 0.80)):                    # a heartbeat under the quiet parts
        t = a
        while t < b: place(deep, djembe("bass"), t, 0.36); place(deep, djembe("bass"), t + 0.19, 0.20); t += d
    return dry * 0.95 + reverb(hall, 3.6, 0.64) + reverb(deep, 1.8, 0.18) * 0.95 + velvet * 0.608 + big_room(velvet) * 0.252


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


def shimmer(a, b, count, gain, lo=2600, hi=7200):
    """Tiny bright sparks of sound: gold dust."""
    out = buf()
    for _ in range(count): x = secs(0.5); f = rng.uniform(lo, hi); place(out, (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * f * 2.41 * x)) * np.exp(-x * rng.uniform(9, 22)), a + (b - a) * rng.random(), gain * rng.uniform(0.2, 1), rng.uniform(-0.9, 0.9))
    return out


VOICE = dict(ivory=(1350, 2700, 78, 0.9), black=(560, 1200, 62, 1.1), gold=(2100, 4600, 34, 0.7), glass=(1700, 3500, 48, 0.7))


def stone(kind, size=1.0):
    """A small thing of stone, bone or glass that falls."""
    lo, hi, fall, body = VOICE[kind]; t = secs(0.05 + 0.05 * size); f = rng.uniform(lo, hi) / size ** 0.55; x = sum(g * np.sin(2 * np.pi * f * m * t + rng.uniform(0, 6)) * np.exp(-t * fall * q / size ** 0.4) for m, g, q in ((1, 1, 1), (1.62, 0.6, 1.3), (2.41, 0.4, 1.7), (3.7, 0.2, 2.4)))
    x = x * 0.55 + highpass(rng.standard_normal(len(t)), 2200) * np.exp(-t * 420) * 0.8; return x + body * 0.8 * np.sin(2 * np.pi * np.cumsum((170 + 190 * np.exp(-t * 90)) / size ** 0.5) / SR) * np.exp(-t * 66 / size ** 0.5)


def clang(d=1.5, f=1240):
    """Two blades."""
    t = secs(d); x = sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * q) for m, g, q in ((1, 0.8, 5), (1.47, 0.7, 6), (2.09, 0.6, 7), (2.56, 0.5, 9), (3.39, 0.4, 11), (4.21, 0.3, 14), (5.7, 0.2, 18))); return x + highpass(rng.standard_normal(len(t)), 3500) * np.exp(-t * 70) * 1.4


def thud(size=1.0, bright=0.5):
    """Something heavy is set down on stone."""
    t = secs(0.7 * size ** 0.5); return np.sin(2 * np.pi * np.cumsum((46 + 78 * np.exp(-t * 34)) / size ** 0.35) / SR) * np.exp(-t * 7.5 / size ** 0.5) + bright * 0.7 * bandpass(rng.standard_normal(len(t)), 180, 1500) * np.exp(-t * 46) + bright * 0.5 * np.sin(2 * np.pi * 640 / size ** 0.4 * t) * np.exp(-t * 52)


def noise(d, lo, hi, order=2):
    n = int(d * SR); return np.stack([bandpass(rng.standard_normal(n + 2000), lo, hi, order)[2000:] for _ in range(2)], 1)


def slowly(n, speed, low=0.4):
    """A slow swell that never repeats, between `low` and 1."""
    k = np.arange(int(n / SR * speed) + 4); y = rng.random(len(k)); return low + (1 - low) * np.interp(np.arange(n) / SR * speed, k, np.convolve(y, np.ones(2) / 2, "same") * 1.0)


def sea(d, storm=1.0):
    """Open water: deep rolling, breaking crests, spray."""
    n = int(d * SR); return noise(d, 40, 260) * (slowly(n, 1.1, 0.35) * 1.7)[:, None] + noise(d, 260, 1500) * (slowly(n, 1.7, 0.15) ** 1.5 * 0.85 * storm)[:, None] + noise(d, 1800, 6500) * (slowly(n, 2.6, 0.02) ** 2.2 * 0.55 * storm)[:, None]


def thunder(d=3.0, size=1.0):
    t = secs(d); n = len(t); crack = noise(d, 300, 3800) * (np.exp(-t * 16) * (0.6 + 0.4 * slowly(n, 30, 0.1)))[:, None] * 0.7; return crack + noise(d, 28, 190) * (np.minimum(1, t / 0.03) * np.exp(-t * 1.25 / size) * (0.4 + 0.6 * slowly(n, 6, 0.1)))[:, None] * 2.4


def footfall(size=1.0, wet=0.0):
    t = secs(0.20); x = np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-t * 60)) / SR) * np.exp(-t * 34) * 0.9 + bandpass(rng.standard_normal(len(t)), 260, 2100) * np.exp(-t * 42) * np.minimum(1, t / 0.006) * 0.9
    return size * (x + wet * bandpass(rng.standard_normal(len(t)), 900, 4200) * np.exp(-t * 24) * 0.8)


def marching(a, b, per_second, gain, wet=0.0):
    """A great many feet, none of them in step."""
    out = buf(); bank = [footfall(rng.uniform(0.6, 1.1), wet) for _ in range(24)]
    for _ in range(int((b - a) * per_second)): place(out, bank[rng.integers(24)], a + (b - a) * rng.random(), gain * rng.uniform(0.15, 1) ** 1.6, rng.uniform(-0.95, 0.95))
    return out


def ice(size):
    t = secs(0.09 + 0.10 * size); f = rng.uniform(1500, 3900) / size ** 0.5; x = sum(g * np.sin(2 * np.pi * f * m * t + rng.uniform(0, 6)) * np.exp(-t * q / size ** 0.4) for m, g, q in ((1, 1, 60), (1.71, 0.6, 85), (2.63, 0.4, 120))); return x * 0.7 + bandpass(rng.standard_normal(len(t)), 180, 900) * np.exp(-t * 55) * size


def hail(a, b, per_second, gain):
    out = buf(); bank = [ice(s) for s in rng.uniform(0.4, 1.8, 30)]
    for _ in range(int((b - a) * per_second)): place(out, bank[rng.integers(30)], a + (b - a) * rng.random(), gain * rng.uniform(0.1, 1) ** 2, rng.uniform(-0.95, 0.95))
    return out


def crickets(a, b, gain):
    out = buf()
    for f, rate, pan in ((4350, 2.1, -0.6), (4720, 1.7, 0.5), (4050, 2.6, 0.15)):
        t = secs(b - a); chirp = (np.sin(2 * np.pi * rate * t + f) > 0.2) * (0.5 + 0.5 * np.sin(2 * np.pi * 31 * t)); place(out, np.sin(2 * np.pi * f * t) * lowpass(chirp.astype(float), 120) * env(len(t), 0.3, 0.3), a, gain, pan)
    return out


def fire(a, b, gain):
    out = buf(); d = b - a; place(out, noise(d, 90, 620) * (slowly(int(d * SR), 9, 0.3) * env(int(d * SR), 0.2, 0.2))[:, None], a, gain * 0.7)
    for _ in range(int(d * 26)): t = secs(0.03); place(out, bandpass(rng.standard_normal(len(t)), 900, 6000) * np.exp(-t * rng.uniform(120, 420)), a + d * rng.random(), gain * rng.uniform(0.3, 2.4), rng.uniform(-0.3, 0.3))
    return out


def tape_stop(d=0.42, f0=420, f1=26):
    t = secs(d); f = f1 + (f0 - f1) * (1 - t / d) ** 2.2; ph = 2 * np.pi * np.cumsum(f) / SR; return (np.sin(ph) + 0.5 * np.sin(2.01 * ph) + 0.3 * np.sign(np.sin(0.5 * ph))) * (1 - t / d) ** 0.5


def hum(d, f=55.0):
    t = secs(d); return np.stack([sum(g * np.sin(2 * np.pi * f * m * (1 + 0.0007 * s) * t + s) for m, g in ((1, 1), (2, 0.35), (3, 0.12), (1.5, 0.25))) for s in (-1, 1)], 1)


def effects():
    out = buf(); q = M; put = lambda a, x, g, pan=0.0: place(out, x, max(0.0, a), g, pan); fly = lambda n, a, g, rate=1.0, cut=None: place(out, sound(f"flight-{n}", 0, cut, 0.05, rate), a, g)
    # 1 on the Moon there is no sound: only our own breath and blood; then a push, and we fall
    put(0, hum(1.75, 49) * env(int(1.75 * SR), 0.02, 0.3)[:, None], 0.10); put(0.0, thud(1.7, 0.35), 0.95); put(0.0, sound("boom-2", 0, 1.3, 0.2), 0.42); put(0.50, swish(0.62, 120, 1500, 0.80), 0.55); put(0.94, footfall(1.4, 0.3), 0.50); put(1.20, swish(0.55, 300, 5200, 0.93), 0.60); fly(1, q["fall"] - 0.10, 0.66, 1.25); put(q["fall"] - 0.02, burst(0.5, 60, 2400, 7), 0.60); put(q["fall"] + 0.05, swish(0.62, 260, 6800, 0.86), 0.95)
    # 2 the storm
    a, b = q["lake"], q["disc"] + 0.30; put(a - 0.05, sea(b - a + 0.05, 1.3) * env(int((b - a + 0.05) * SR), 0.03, 0.25)[:, None], 0.40); put(a, thunder(2.6, 1.3), 0.62, -0.2); put(a, sound("boom-3", 0, 2.0), 0.55); put(a, sound("wind", 0, 2.4, 0.1), 0.50); put(a + 1.42, thunder(2.0, 0.8), 0.30, 0.5); put(a + 0.30, swish(0.75, 180, 2400, 0.55, (-0.6, 0.6)), 0.60)
    for j, t in enumerate(PACES): put(t, footfall(1.3, 1.3), 0.42 + 0.10 * j, 0.1 * (-1) ** j); x = secs(0.6); put(t + 0.02, np.sin(2 * np.pi * np.cumsum(300 + 460 * np.exp(-x * 9)) / SR) * np.exp(-x * 9), 0.10)
    # 3 the Moon opens out of the water: everything falls silent
    a = q["disc"]; put(a - 0.30, swish(0.55, 160, 3000, 0.92), 0.55); put(a - 0.02, thud(2.2, 0.15), 0.62); out += shimmer(a, a + 1.7, 44, 0.050, 2400, 6400); put(a + 0.25, hum(2.6, 36.7) * env(int(2.6 * SR), 0.5, 0.6)[:, None], 0.10); put(q["turn"] - 0.62, swish(1.05, 110, 1500, 0.55, (0.6, -0.6)), 0.50)
    # 4 the lamps go out, land after land
    a, b = q["lights"] + 0.52, q["glint"] + 0.10
    for j in range(17): t = a + (b - a) * (j / 17) ** 0.92; x = secs(0.16); put(t, np.sin(2 * np.pi * np.cumsum(1500 * np.exp(-x * 20) + 70) / SR) * np.exp(-x * 26), 0.22, 0.7 * np.sin(j * 2.2)); put(t, thud(0.7, 0.8), 0.30 + 0.012 * j, 0.5 * np.sin(j * 2.2))
    put(a - 0.05, hum(b - a + 0.1, 60) * (np.linspace(1, 0, int((b - a + 0.1) * SR)) ** 0.7)[:, None], 0.075); put(b - 0.16, tape_stop(0.40, 300, 28), 0.34); put(b, sound("boom-1", 0, 1.8), 0.50)
    out += shimmer(b + 0.05, q["sand"] - 0.15, 54, 0.040, 2600, 7000); put(q["sand"] - 0.52, swish(0.80, 240, 5400, 0.70), 0.70)
    # 5 six hundred thousand men on foot, and their families
    a, b = q["sand"], q["sea"]; out += marching(a - 0.10, b, 74, 0.36); put(a, noise(b - a, 70, 420) * (slowly(int((b - a) * SR), 4, 0.5) * env(int((b - a) * SR), 0.2, 0.2))[:, None], 0.20); put(a, sound("wind", 2, 6, 0.4), 0.26); fly(3, a + 0.95, 0.40, 1.1); put(a + 1.05, swish(1.25, 160, 2600, 0.55, (0.7, -0.7)), 0.62); put(q["moon"] + 0.02, swish(0.42, 130, 1900, 0.88), 0.55); put(q["moon"] + 0.38, thud(2.4, 0.2), 0.85)
    # 6 the sea opens
    a, cut, e = q["sea"], q["canyon"] - 0.22, q["hail"]; put(a - 0.12, swish(0.42, 180, 4200, 0.75), 0.60); put(a, sea(e - a + 0.1, 0.8) * env(int((e - a + 0.1) * SR), 0.1, 0.1)[:, None], 0.32); put(a + 0.10, sound("rise", 0, None, 0.05), 0.50); put(cut - 0.34, swish(0.36, 90, 3400, 0.96), 0.80)
    put(cut, sound("boom-1", 0, 2.8), 1.0); put(cut, sound("finale-hit", 0, 2.1, 0.3), 0.80); put(cut, burst(2.0, 45, 3600, 1.9, 0.02), 1.0); put(cut, noise(2.05, 34, 170) * env(int(2.05 * SR), 0.03, 0.3)[:, None], 1.15); put(cut + 0.10, noise(1.95, 700, 5200) * (slowly(int(1.95 * SR), 9, 0.35) * env(int(1.95 * SR), 0.15, 0.25))[:, None], 0.34); out += marching(cut + 0.35, e, 66, 0.30, 1.0); fly(2, cut + 0.10, 0.62, 1.0); put(cut + 0.75, swish(0.62, 160, 3000, 0.5, (-0.8, 0.8)), 0.62); put(cut + 1.25, swish(0.75, 160, 3600, 0.62, (0.8, -0.8)), 0.62)
    # 7 hail, arrows, a battle
    a, b = q["hail"], q["stop"]; put(a - 0.14, swish(0.34, 300, 5200, 0.65), 0.60); out += hail(a + 0.02, b + 0.02, 150, 0.30); out += marching(a + 0.1, b, 60, 0.42); put(a, noise(b - a, 60, 380) * (slowly(int((b - a) * SR), 7, 0.4) * env(int((b - a) * SR), 0.1, 0.01))[:, None], 0.42); put(a, sound("wind", 4, 4 + b - a, 0.05), 0.42); put(a + 0.05, thunder(2.0, 1.1), 0.45, 0.3); put(b - 0.80, thunder(0.82, 1.0), 0.42, -0.4)
    for j in range(17): t = a + 0.25 + (b - a - 0.40) * rng.random(); s = rng.choice([-1, 1]); put(t, swish(0.24, 900, 5200, 0.5, (-0.9 * s, 0.9 * s)), 0.30)
    for j in range(13): put(a + 0.35 + (b - a - 0.4) * rng.random(), clang(0.6, rng.uniform(900, 1900)), 0.055, rng.uniform(-0.8, 0.8))
    # 8 "Stop!": the world's clock runs down in a heartbeat, and then there is only ice that hangs in the air
    put(b + 0.03, tape_stop(0.34, 520, 22), 0.72); put(b, sound("finale-hit", 0, 1.1, 0.5), 0.70); put(b, sound("boom-2", 0, 1.8, 0.4), 0.80); out += shimmer(b + 0.10, q["night"] - 0.1, 90, 0.045, 2800, 8200); put(b + 0.35, hum(2.5, 41.2) * env(int(2.5 * SR), 0.4, 0.4)[:, None], 0.12)
    for dt, pan, g in ((0.62, -0.5, 0.30), (0.98, 0.6, 0.38), (1.32, -0.7, 0.42), (1.66, 0.4, 0.40), (2.02, -0.2, 0.45), (2.34, 0.2, 0.50)): put(b + dt, swish(0.34, 380, 3000, 0.5, (pan, -pan)), g * 0.8); put(b + dt + 0.12, ice(1.6), 0.16, pan)
    put(q["night"] - 0.30, swish(0.52, 260, 5600, 0.62), 0.66); out += shimmer(q["night"] - 0.12, q["night"] + 0.5, 26, 0.06, 2600, 7000)
    # 9 the fields at night
    a, g0, e = q["night"], q["glory"], q["garden"]; out += crickets(a + 0.05, g0 + 0.25, 0.030); out += fire(a + 0.25, e - 0.7, 0.15)
    for t, f, pan in ((a + 0.55, 1180, -0.5), (a + 0.72, 1180, -0.5), (a + 1.25, 940, 0.6), (a + 1.62, 1420, 0.2), (a + 2.02, 940, 0.6), (a + 2.75, 1180, -0.4)): x = secs(0.5); put(t, sum(g * np.sin(2 * np.pi * f * m * x) * np.exp(-x * k) for m, g, k in ((1, 1, 13), (1.52, 0.6, 18), (2.31, 0.4, 26))), 0.050, pan)
    put(g0 - 0.20, sound("rise", 0.3, 1.25, 0.05), 0.45); put(g0 + 0.10, swish(0.72, 160, 4600, 0.80), 0.62); put(g0 + 0.62, sound("boom-3", 0, 2.4), 0.62); put(g0 + 0.62, burst(1.4, 120, 4800, 3.0, 0.03), 0.40); out += shimmer(g0 + 0.45, e - 0.1, 150, 0.060, 2400, 8200); put(e - 0.42, swish(0.52, 4200, 220, 0.55), 0.42)
    # 10 Gethsemane
    a, b = q["garden"] + 0.1, q["torches"]; out += crickets(a, b + 0.3, 0.034); put(a, sound("wind", 6, 6 + b - a, 0.6), 0.15); put(a, noise(b - a, 1500, 5200) * (slowly(int((b - a) * SR), 1.6, 0.0) ** 3 * env(int((b - a) * SR), 0.5, 0.5))[:, None], 0.045)
    for t in (33.62, 34.78): x = secs(0.95); put(t, bandpass(rng.standard_normal(len(x)), 260, 950) * np.sin(np.pi * x / 0.95) ** 2, 0.13, -0.15)                                                       # somebody breathes in his sleep
    a, b = q["torches"], q["noon"]; out += marching(a - 0.2, b - 0.1, 30, 0.42); out += fire(a, b - 0.1, 0.20); put(a - 0.10, swish(1.0, 120, 1500, 0.55), 0.50)
    for j in range(5): put(a + 0.1 + 0.24 * j, clang(0.5, 1500 + 170 * j), 0.022 + 0.006 * j, 0.5 * (-1) ** j)
    # 11 noon, and the light goes out
    a, d, e = q["noon"], q["dark"], q["align"]; put(a - 0.02, burst(0.6, 500, 7000, 5, 0.01), 0.20); put(a, noise(d - a + 0.2, 2400, 7800) * (slowly(int((d - a + 0.2) * SR), 40, 0.4) * env(int((d - a + 0.2) * SR), 0.05, 0.15))[:, None], 0.055); put(d - 0.12, tape_stop(0.85, 260, 20), 0.62); put(d - 0.05, swish(0.85, 3600, 90, 0.35), 0.72); put(d + 0.62, sound("boom-1", 0, 2.6, 0.5), 0.92); put(d + 0.62, sound("deep-rumble", 2, 4.0, 0.4), 0.55); put(d + 0.40, sound("wind", 1, 3.0, 0.3), 0.46)
    x = secs(1.7); put(d - 0.35, bandpass(rng.standard_normal(len(x)), 500, 2600) * (0.5 + 0.5 * np.sin(2 * np.pi * 14 * x + 3 * np.sin(5 * x))) ** 3 * np.sin(np.pi * x / 1.7) ** 1.2, 0.42, 0.1)
    # 12 the disc slides away, the sun stands there; then the whole arrangement
    a = q["align"]; put(a, hum(1.4, 43.6) * env(int(1.4 * SR), 0.1, 0.15)[:, None], 0.13); put(a + 1.22, swish(0.75, 200, 5200, 0.42, (-0.2, 0.8)), 0.62); put(a + 1.42, burst(1.0, 160, 5200, 3.4, 0.03), 0.40); put(a + 1.42, thud(2.0, 0.2), 0.62); put(a + 1.90, swish(0.95, 140, 3000, 0.45, (0.7, -0.7)), 0.85); fly(4, a + 1.95, 0.45, 1.2)
    for j, dt in enumerate((2.83, 3.19, 3.55)): put(a + dt, thud(2.2 - 0.5 * j, 0.25), 0.62); put(a + dt, clang(1.0, 780 + 260 * j), 0.022)
    put(q["ring"] - 0.42, swish(1.05, 120, 2200, 0.62, (-0.5, 0.5)), 0.72); put(q["ring"] + 0.05, sound("rise", 0.55, 1.2, 0.05), 0.42)
    # 13 the stone
    a, r = q["tomb"], q["roll"]; put(a - 0.04, thud(2.4, 0.2), 0.70); put(a, hum(1.2, 65.4) * env(int(1.2 * SR), 0.2, 0.2)[:, None], 0.10); out += crickets(a + 0.1, r, 0.020); x = secs(1.28); push = np.sin(np.pi * np.clip(x / 1.28, 0, 1)) ** 0.7; grind = np.tanh(2.2 * lowpass(rng.standard_normal(len(x)), 170)) * (0.62 + 0.38 * np.sin(2 * np.pi * np.cumsum(5 + 9 * push) / SR)) + 0.30 * bandpass(rng.standard_normal(len(x)), 240, 1500) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * x + 2 * np.sin(9 * x))); put(r - 0.12, grind * push, 0.92, -0.15); out += rubble(r - 0.05, r + 1.15, 46, 0.24); put(r + 1.10, thud(2.6, 0.9), 0.90, -0.5); put(r + 1.10, burst(0.6, 50, 1500, 7), 0.55, -0.5)
    put(47.46 - 0.55, swish(0.58, 200, 5600, 0.93), 0.62); put(47.46, sound("boom-3", 0, 2.6), 0.80); put(47.46, burst(1.5, 140, 5600, 2.6, 0.03), 0.40); out += shimmer(47.40, 50.6, 170, 0.058, 2400, 7800)
    for j, t in enumerate(STEPS): put(t, footfall(1.2, 0.35), 0.34 + 0.035 * j, 0.12 * (-1) ** j); put(t + 0.005, burst(0.12, 700, 3600, 36), 0.10)
    out += crickets(49.2, q["dawn"] - 0.1, 0.026); put(51.0, swish(0.9, 160, 1900, 0.7), 0.35)
    # 14 the Moon goes dark, and is lit
    a = q["dawn"]; put(a + 0.30, tape_stop(0.80, 210, 24), 0.42); put(a + 0.95, thud(2.2, 0.1), 0.42); put(53.05, swish(1.25, 130, 4200, 0.62, (0.7, -0.4)), 0.55); out += shimmer(53.36, 54.7, 40, 0.045, 2400, 6600); put(q["world"] - 0.02, swish(1.05, 130, 2800, 0.5, (-0.7, 0.7)), 0.80); fly(3, q["world"] + 0.02, 0.36, 1.2)
    for j, t in enumerate(CITIES): x = secs(0.12); put(t, np.sin(2 * np.pi * np.cumsum(500 + 1700 * (1 - np.exp(-x * 40))) / SR) * np.exp(-x * 34), 0.10, 0.75 * np.sin(j * 2.4)); put(t, stone("glass", 0.8), 0.030, 0.75 * np.sin(j * 2.4))
    # 15 tonight, in one of our own cities
    a, b = q["look"], q["print"]; put(a - 0.24, swish(0.55, 260, 5200, 0.60), 0.60); put(a - 0.05, noise(b - a + 0.2, 50, 520) * (slowly(int((b - a + 0.2) * SR), 1.5, 0.6) * env(int((b - a + 0.2) * SR), 0.2, 0.3))[:, None], 0.18); put(a, noise(b - a, 700, 2400) * (slowly(int((b - a) * SR), 1.2, 0.1) ** 2 * env(int((b - a) * SR), 0.3, 0.4))[:, None], 0.040)
    for t, f, pan in ((a + 0.35, 392, -0.7), (a + 1.18, 466, 0.7)): x = secs(0.28); put(t, (np.sign(np.sin(2 * np.pi * f * x)) + np.sign(np.sin(2 * np.pi * f * 1.26 * x))) * 0.4 * env(len(x), 0.02, 0.10), 0.010, pan)
    # 16 through the Moon and down to the first footprint: the circle closes
    put(b - 0.42, swish(0.80, 220, 6200, 0.62), 0.82); put(b + 0.02, thud(2.0, 0.2), 0.60); fly(2, b + 0.10, 0.45, 1.15); put(b + 0.22, swish(1.10, 1600, 160, 0.42), 0.50); put(b + 0.98, thud(1.2, 0.3), 0.42); put(b + 0.70, hum(1.05, 49) * env(int(1.05 * SR), 0.3, 0.02)[:, None], 0.09); put(DUR - 0.50, swish(0.50, 140, 1700, 0.98), 0.30)
    return out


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
    score *= SCORE_LEVEL; fx *= FX_LEVEL
    # the quiet scenes come closer
    lift = 1 + 0.75 * window(M["disc"] + 0.1, M["lights"], 0.4, 0.2) + 0.60 * window(M["glint"] + 0.1, M["sand"] - 0.1, 0.3, 0.2) + 1.10 * window(M["stop"] + 0.35, M["night"], 0.3, 0.2) + 1.0 * window(M["night"] + 0.1, M["glory"] - 0.1, 0.4, 0.3) + 0.95 * window(M["garden"] + 0.1, M["torches"] - 0.1, 0.5, 0.4) + 0.65 * window(M["align"], M["align"] + 1.3, 0.1, 0.1) + 0.40 * window(M["align"] + 2.4, M["ring"], 0.2, 0.2) + 0.9 * window(48.9, M["dawn"] + 1.4, 0.4, 0.2) + 0.65 * window(M["look"] + 0.1, DUR, 0.3, 0.2); score *= lift[:N, None]
    # held breaths: when the Moon opens, before the sea splits, when time stands still, when the sun is gone, before he walks out
    hush = 1 - np.maximum.reduce([0.75 * window(M["disc"] - 0.02, M["disc"] + 0.10, 0.04, 0.2), 0.8 * window(M["canyon"] - 0.30, M["canyon"] - 0.235, 0.03, 0.012), 0.97 * window(M["stop"] + 0.10, M["stop"] + 0.42, 0.10, 0.25), 0.80 * window(M["dark"] + 1.75, M["align"] - 0.05, 0.4, 0.1), 0.65 * window(47.39, 47.445, 0.03, 0.012), 0.6 * window(M["dawn"] - 0.02, M["dawn"] + 0.08, 0.05, 0.2)])[:N, None]; score *= hush
    fx *= 1 - 0.90 * window(M["stop"] + 0.42, M["stop"] + 0.62, 0.08, 0.2)[:N, None] * 0.6
    both = make_room(voice, score + fx, 14.0 if COMPOSED else 13.0); parts = {"bed": both, "voice": np.stack([voice] * 2, 1)}; print("music:", "the composed track" if COMPOSED else "our own score")
    mix = np.tanh(sum(parts.values()) * 0.92); t = np.arange(N) / SR; mix *= np.clip((DUR - t) / 0.05, 0, 1)[:, None] * np.clip(t / 0.004, 0, 1)[:, None]      # the last chord is still in the air when the film starts again
    mix *= MIX_LEVEL; assert np.abs(mix).max() < 0.95, np.abs(mix).max(); sf.write(ROOT / "public" / "audio" / "mix.wav", mix, SR, subtype="PCM_16")
    if "--parts" in sys.argv:
        (ROOT / "out").mkdir(exist_ok=True); sf.write(ROOT / "out" / "music.wav", score, SR, subtype="FLOAT"); sf.write(ROOT / "out" / "fx.wav", fx, SR, subtype="FLOAT")
        for k, v in parts.items(): sf.write(ROOT / "out" / f"{k}.wav", v, SR, subtype="FLOAT")
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9); cuts = sorted(M.values()); names = {v: k for k, v in M.items()}
    for a, b in zip(cuts, cuts[1:]):
        s = slice(int(a * SR), int(b * SR)); print(f"{names.get(a, 'start'):8s}{a:5.1f}  music {db(score[s]):6.1f}  effects {db(fx[s]):6.1f}  " + "  ".join(f"{k} {db(v[s]):6.1f}" for k, v in parts.items()) + f"  mix {db(mix[s]):6.1f}")


if __name__ == "__main__":
    main()
