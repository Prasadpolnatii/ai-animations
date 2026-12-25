"""The whole soundtrack on the clock in src/score.json: orchestra, drums, effects, and the voice on top.

    python audio/cue.py && python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

The music is the composed track in audio/music, cut to the film by cue.py. Our own score is still here, for a film without one
(--own-score). In it, war is in D minor, on drums and brass. The two teams in the rock are two tunes, one climbing and one coming down, until they meet on
the same note. For the prayer every drum stops. After that night the same notes stand in D major.
The last bar leans on A and fades, so that the film can start again on D.
"""
import json
import pathlib
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import soundfile as sf
from instruments import SR, bandpass, djembe, env, highpass, lowpass, place, reverb, rng, taiko
from orchestra import Part
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfiltfilt

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCORE = json.loads((ROOT / "src" / "score.json").read_text())
M, DUR = SCORE["marks"], SCORE["duration"]
N = int(DUR * SR)
TOWNS = [M["count"] + 2.35 * (i / 45) ** 0.72 for i in range(46)]
STEP = 1 / 0.95 / 2                                  # the army's step
PICKS = (M["voice"] + 0.38, M["voice"] + 1.06)
TRACK = pathlib.Path(__file__).resolve().parent / "music" / "fitted.wav"      # the composed track, cut to the film by cue.py; without it (or with --own-score) our own orchestra plays
COMPOSED = TRACK.exists() and "--own-score" not in sys.argv
FEET = 0.5432 if COMPOSED else STEP                   # the marching feet keep to the drums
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
    p = {k: Part(k) for k in ("strings", "tremolo", "cello", "bass", "pizz", "horns", "trombones", "tuba", "trumpet", "choir", "oohs", "reed", "flute", "harp", "oud", "timpani", "taiko", "bells", "glock", "celesta", "violins", "slow_strings")}; p["frame"] = Part("melodic_tom")
    low = lambda names, a, d, v=100: (p["trombones"].chord(names, a, d, v), p["tuba"].note(names.split()[0], a, d, v))
    drum = lambda t, v=110, k="D2": (p["taiko"].note(k, t, 0.5, v), p["taiko"].note("A1", t, 0.5, v * 0.8))
    run = lambda part, names, a, step, v=84, last=0.6: part.line([(k, a + step * j) for j, k in enumerate(names.split())] + [(None, a + step * len(names.split()) + last)], v)
    # 1 the army
    t, i, e = 0.0, 0, M["map"]
    while t < e - 0.05:
        g = 1.0 if t < M["light"] - 0.1 else 0.62; drum(t, (122 if i % 4 == 0 else 104) * g + 6)
        for q, v in (((0.5, 74), (0.75, 88)) if i % 2 else ((0.75, 70),)): drum(t + q * STEP, v * g, "G2" if i % 2 else "D2")
        p["cello"].note(("D2", "D2", "Eb2", "D2")[i % 4], t, 0.24, 104 * g); p["cello"].note(("D3", "D3", "Eb3", "C3")[i % 4], t + STEP / 2, 0.2, 92 * g); p["bass"].note("D1", t, 0.4, 108 * g); t += STEP; i += 1
    low("D1 D2 A2", 0, 1.0, 118); low("D2 A2 D3", 2 * STEP, 0.9, 108); p["choir"].chord("D3 A3 D4", 0.02, 0.8, 112).chord("D3 A3 D4", 2 * STEP, 0.8, 106); p["horns"].line([("D4", 0.0), ("A4", STEP), ("Bb4", 2 * STEP), ("A4", 3 * STEP), ("G4", 3.5 * STEP), ("F4", 4 * STEP), (None, M["light"] - 0.05)], 112); p["tremolo"].chord("D4 A4", 0.1, 2.2, 66).swell(0.1, 2.3, 60, 120)
    p["violins"].chord("A5", M["light"], e - M["light"] - 0.15, 52); p["bells"].note("A4", M["light"] + 0.05, 2.0, 66); p["celesta"].note("A5", M["light"] + 0.05, 1.4, 88).note("D6", M["light"] + 0.35, 1.2, 74); p["tremolo"].chord("F4 A4", M["light"] + 0.3, e - M["light"] - 0.4, 50).swell(M["light"] + 0.3, e, 40, 122)
    # 2 the map: the line burns down the coast, and towns fall faster and faster
    a, b, beat, i = M["map"], M["ram"], 0.2445, 0; t = a
    while t < b - 0.08:
        g = 82 + 34 * (t - a) / (b - a); k = ("D3", "D3", "F3", "D3", "Eb3", "D3", "C3", "D3")[i % 8]; p["cello"].note(k, t, 0.11, g + 6); p["violins"].note({"D3": "D4", "F3": "F4", "Eb3": "Eb4", "C3": "A4"}[k], t, 0.10, g - 8); p["bass"].note("D2", t, 0.11, g)
        if i % 8 in (0, 3, 6): drum(t, g + 16)
        t += beat / 2; i += 1
    low("D2 D3", a, 0.9, 116); drum(a, 124); p["horns"].line([("D4", a + 0.1), ("F4", a + 0.6), ("G4", a + 1.08), ("A4", a + 1.56), (None, M["count"])], 104); p["choir"].chord("D4 A4", M["count"], 1.2, 92).chord("Eb4 Bb4", M["count"] + 1.2, 1.2, 104); low("D2 A2", M["count"], 1.1, 96); low("Eb2 Bb2", M["count"] + 1.2, 1.1, 106)
    scale = "D3 E3 F3 G3 A3 Bb3 C#4 D4 E4 F4 G4 A4 Bb4 C#5 D5 E5 F5 G5 A5 Bb5 C#6 D6".split()
    for i, t in enumerate(TOWNS): k = scale[min(len(scale) - 1, (i // 3) + (i % 3) * 2)]; p["pizz"].note(k, t, 0.2, 98); p["harp"].note(k, t, 0.35, 82); p["glock"].note(k.replace("3", "6").replace("4", "6").replace("5", "6"), t, 0.25, 44)
    q = TOWNS[-1]; low("Bb1 F2 Bb2", q, 0.48, 116); p["strings"].chord("Bb2 F3 Bb3 D4 F4", q, 0.48, 108); p["choir"].chord("D4 F4 Bb4", q, 0.48, 112); drum(q, 124); [drum(q + 0.12 + 0.075 * j, 74 + 9 * j, "G1") for j in range(5)]
    # 3 the ram
    a, h, t, i = M["ram"], M["breach"], M["ram"], 0
    while t < h - 0.10:
        g = 98 + 28 * (t - a) / (h - a); drum(t, 124 if i % 3 == 0 else g - 20, "D2" if i % 3 == 0 else "G1"); k = ("D2 D3", "D2 D3", "D2 D3", "Eb2 Eb3", "D2 D3", "C2 C3")[(i // 3) % 6]
        if i % 3 == 0: low(k, t, 0.2, g)
        p["cello"].note(k.split()[1], t, 0.09, g); p["violins"].note(("D5", "A4", "Bb4", "D5", "F5", "Eb5")[i % 6], t, 0.09, g - 6); t += 0.1175; i += 1
    p["choir"].chord("D4 F4 A4", a, 1.0, 104).chord("Eb4 G4 Bb4", a + 1.05, h - a - 1.12, 118); p["horns"].line([("D4", a), ("F4", a + 0.35), ("A4", a + 0.7), ("Bb4", a + 1.05), ("D5", a + 1.6), (None, h - 0.04)], 120); p["tremolo"].chord("A4 D5 F5", a + 0.6, h - a - 0.65, 92).swell(a + 0.6, h, 60, 127); low("D1 D2 A2", h, 0.62, 127); p["timpani"].note("D2", h, 1.2, 127); drum(h, 127); p["bass"].note("D1", h, 1.2, 120)
    # 4 over the hills to Jerusalem
    n = M["next"]; run(p["violins"], "D4 F4 G4 A4 Bb4 C#5 D5 E5 F5 G5 A5 Bb5", n, 0.092, 88, 0.9); p["horns"].line([("D4", n + 0.05), ("A4", n + 0.5), ("Bb4", n + 0.95), ("A4", n + 1.4), ("D5", n + 1.65), (None, M["king"] - 0.05)], 112); p["strings"].chord("D3 A3 D4 F4", n, 0.95, 92).chord("Bb2 F3 Bb3 D4", n + 0.95, 1.25, 98); low("D2 A2", n, 0.8, 94); low("Bb1 F2", n + 0.95, 1.1, 98); [drum(n + x, v) for x, v in ((0, 118), (0.47, 92), (0.71, 84), (0.95, 112), (1.42, 96), (1.66, 104), (1.89, 88))]; p["choir"].chord("D4 F4 Bb4", n + 0.95, 1.2, 92)
    # 5 the king
    k0 = M["king"]; p["slow_strings"].chord("D3 A3 D4 F4", k0, 1.75, 62).chord("Bb2 F3 D4", k0 + 1.75, 1.7, 66); p["bass"].note("D2", k0, 1.7, 74).note("Bb1", k0 + 1.75, 1.6, 74); p["cello"].line([("D3", k0 + 0.1), ("A3", k0 + 0.55), ("Bb3", k0 + 1.0), ("A3", k0 + 1.45), ("G3", k0 + 1.9), ("F3", k0 + 2.35), ("G3", k0 + 2.8), (None, k0 + 3.45)], 104); p["oud"].line([("D4", k0 + 0.05), ("A3", k0 + 0.3), ("D4", k0 + 0.55), ("F4", k0 + 0.8), ("E4", k0 + 1.05), ("D4", k0 + 1.3), (None, k0 + 1.7)], 96)
    for j in range(7): p["frame"].note("D3", k0 + 0.02 + 0.47 * j, 0.2, 78 if j % 2 == 0 else 54)
    # 6 the spring
    v = M["spring"]; run(p["harp"], "A5 F5 D5 Bb4 A4 F4 D4 Bb3", v + 0.05, 0.075, 82, 0.8); p["slow_strings"].chord("Bb2 F3 Bb3 D4", v + 0.6, 2.05, 74); p["bass"].note("Bb1", v + 0.6, 2.0, 80); p["oohs"].chord("D4 F4", v + 0.8, 1.8, 66); [p["celesta"].note(x, v + 1.35 + 0.115 * j, 0.6, 76) for j, x in enumerate("F5 Bb5 D6 A5 F5 C6 D6 F6 C6 A5".split())]
    # 7 two tunes, one from below and one from above, that meet on one note
    g0, g1 = M["glass"], M["voice"] - 0.42; up = "D2 F2 G2 A2 Bb2 C3 D3 E3 F3 G3 A3 Bb3 C4 D4 E4 F4 G4 A4".split(); down = "D7 C7 Bb6 A6 G6 F6 E6 D6 C6 Bb5 A5 G5 F5 E5 D5 C5 Bb4 A4".split(); w = (g1 - g0 - 0.35) / len(up)
    for i, (lo, hi) in enumerate(zip(up, down)):
        t = g0 + 0.35 + i * w; L = 74 + 2.0 * i
        for j in range(2): p["pizz"].note(lo, t + j * w / 2, 0.16, L + 6 - 14 * j); p["cello"].note(lo if lo[-1] in "34" else lo[:-1] + "3", t + j * w / 2, 0.12, L - 8); p["harp"].note(hi if hi[-1] != "7" else hi[:-1] + "6", t + (j + 0.5) * w / 2, 0.2, L); p["celesta"].note(hi if hi[-1] != "7" else hi[:-1] + "6", t + (j + 0.5) * w / 2, 0.2, L - 12)
        if i % 3 == 0: p["frame"].note("D3", t, 0.2, 86); p["bass"].note("D2" if i < 9 else "Bb1" if i < 15 else "A1", t, 3 * w, 76)
        if i % 3 == 2: p["frame"].note("A2", t, 0.2, 66)
    p["slow_strings"].chord("D3 A3", g0 + 0.3, 2.4, 52).chord("Bb2 F3 D4", g0 + 2.7, 1.5, 62).chord("A2 E3 C#4", g0 + 4.2, g1 - g0 - 4.2, 72); p["tremolo"].chord("A4", g1 - 1.4, 1.4, 70).swell(g1 - 1.4, g1, 40, 118); p["bells"].note("A4", g1, 1.6, 96); p["strings"].chord("A3 A4", g1, 0.4, 104); p["oohs"].chord("A4", g1, 0.45, 100)
    # 8 the voice in the rock
    l = M["listen"]; p["bass"].note("D1", M["voice"], 1.35, 74); p["oohs"].line([("A4", l + 1.05), ("Bb4", l + 1.55), ("A4", l + 1.75), ("G4", l + 2.05), (None, M["flood"] + 0.05)], 92); p["tremolo"].chord("D5 A5", l + 0.9, 1.5, 42).swell(l + 0.9, M["break"] - 0.05, 20, 112)
    # 9 the water comes
    k, r, z = M["break"], M["ride"], M["fill"]; low("Bb1 F2 Bb2", k, 0.6, 118); drum(k, 126); p["timpani"].note("Bb1", k, 0.8, 120); p["strings"].chord("Bb2 F3 Bb3 D4 F4", k, 0.72, 108); p["choir"].chord("D4 F4 Bb4", k, 0.72, 108); t, i = r, 0
    while t < z - 0.05:
        c = ("C", "D")[t > r + 1.05]; p["cello"].note({"C": ("C3", "G3", "E3", "G3"), "D": ("D3", "A3", "F#3", "A3")}[c][i % 4], t, 0.1, 104); p["violins"].note({"C": ("G5", "E5", "C5", "E5"), "D": ("A5", "F#5", "D5", "F#5")}[c][i % 4], t, 0.1, 94)
        if i % 4 in (0, 3): drum(t, 112 if i % 4 == 0 else 90)
        t += 0.1175; i += 1
    p["choir"].chord("E4 G4 C5", r, 1.02, 116).chord("F#4 A4 D5", r + 1.05, z - r - 0.7, 122); p["strings"].chord("C3 G3 C4 E4", r, 1.02, 104).chord("D3 A3 D4 F#4", r + 1.05, z - r - 0.7, 110); low("C2 G2", r, 0.95, 108); low("D2 A2", r + 1.05, 1.3, 114); p["horns"].line([("G4", r), ("C5", r + 0.47), ("D5", r + 1.05), ("F#5", r + 1.6), (None, z + 0.3)], 116); p["trumpet"].line([("A4", r + 1.05), ("D5", r + 1.6), (None, z + 0.2)], 92); p["bass"].note("C2", r, 1.0, 104).note("D2", r + 1.05, 1.8, 108)
    run(p["harp"], "D4 F#4 A4 D5 F#5 A5 D6 F#6", z, 0.06, 88, 0.6); p["slow_strings"].chord("D3 A3 D4", z + 0.3, 1.0, 66)
    # 10 the ring closes
    a, b = M["ring"], M["pray"]; p["bass"].note("D1", a - 0.1, b - a, 112); p["trombones"].chord("D2 Eb2", a, b - a - 0.05, 78).swell(a, b, 46, 127); p["tuba"].note("D1", a, b - a - 0.05, 96); p["choir"].chord("D3 A3", a + 0.1, 2.5, 82).chord("D3 Eb3 A3 Bb3", a + 2.6, b - a - 2.68, 112); p["tremolo"].chord("D4 Eb4", a + 0.2, b - a - 0.25, 74).swell(a + 0.2, b, 30, 127); t, gap = a + 0.05, 0.94
    while t < b - 0.10: v = 88 + 36 * (t - a) / (b - a); drum(t, v); p["timpani"].note("D2", t, 0.4, v - 6); drum(t + gap * 0.5, v - 26, "G1"); gap = max(0.235, gap * 0.85); t += gap
    for x, names in ((M["ring"] + 2.68, "D2 A2 D3"), (M["ring"] + 3.34, "Eb2 Bb2 Eb3"), (b - 0.62, "D2 G#2 D3")): low(names, x, 0.42, 120); p["horns"].chord(names.split()[1].replace("2", "3") + " " + names.split()[2].replace("3", "4"), x, 0.42, 116)
    # 11 the prayer: nothing; then one cello
    y = M["pray"]; p["violins"].chord("A5", y + 1.9, 3.5, 30); p["cello"].line([("D3", y + 2.65), ("F3", y + 3.2), ("G3", y + 3.6), ("A3", y + 4.05), ("C4", y + 4.6), ("Bb3", y + 5.0), ("A3", y + 5.4), (None, y + 6.0)], 88); p["oohs"].chord("D4 A4", y + 3.4, 2.4, 46).swell(y + 3.4, y + 5.8, 24, 96); p["slow_strings"].chord("D3 A3", y + 3.4, 2.4, 44).swell(y + 3.4, y + 5.8, 20, 90)
    # 12 one night
    n = M["night"]; p["bass"].note("D1", n + 0.3, 2.6, 104); p["tremolo"].chord("D5 F#5 A5", n + 0.3, 2.2, 64).swell(n + 0.3, n + 2.4, 118, 26); p["choir"].chord("D4 A4 D5", n + 0.3, 1.0, 96).chord("D4 F#4 A4 D5", n + 1.3, 1.5, 84).swell(n + 0.3, n + 2.8, 124, 50); p["strings"].chord("D3 A3 D4 F#4", n + 0.3, 2.3, 84).swell(n + 0.3, n + 2.8, 120, 36); run(p["harp"], "D4 A4 D5 F#5 A5 D6 F#6 A6", n + 0.32, 0.08, 78, 0.9); drum(n + 0.3, 112); p["bells"].note("D4", n + 0.32, 2.6, 84)
    m = M["morning"]; p["flute"].line([("A5", m + 0.35), ("F#5", m + 0.95), ("E5", m + 1.3), ("D5", m + 1.75), (None, m + 2.8)], 62); p["slow_strings"].chord("G2 D3 B3", m + 0.1, 1.5, 46).chord("D3 A3 F#4", m + 1.6, 1.4, 48); p["harp"].line([("G3", m + 0.1), ("D4", m + 0.45), ("B4", m + 0.8), ("D3", m + 1.6), ("A3", m + 1.95), ("F#4", m + 2.3), (None, m + 3.0)], 66)
    # 12b the army's own tune, walking away: fewer steps, further off, and the last note already in the major
    h, e2 = M["home"], M["prism"]; p["horns"].line([("A4", h + 0.05), ("Bb4", h + 0.50), ("A4", h + 0.78), ("G4", h + 1.16), ("F4", h + 1.45), ("D4", h + 1.80), (None, h + 2.75)], 78); p["slow_strings"].chord("D3 A3 D4 F4", h, 1.15, 66).chord("Bb2 F3 D4", h + 1.16, 0.75, 64).chord("D3 A3 D4 F#4", h + 1.90, 1.0, 66); p["bass"].note("D2", h, 1.1, 84).note("Bb1", h + 1.16, 0.7, 82).note("D2", h + 1.90, 1.0, 84); run(p["harp"], "D6 A5 F5 D5 A4 F4 D4", h + 0.40, 0.13, 70, 0.7); p["tremolo"].chord("A4 D5", h + 0.3, 1.6, 48).swell(h + 0.3, h + 1.9, 90, 30)
    for x, v in ((0.0, 96), (0.27, 80), (0.56, 74), (0.88, 64), (1.24, 54), (1.66, 42)): drum(h + x, v); p["cello"].note("D3", h + x, 0.18, v)
    p["timpani"].note("D2", h + 1.90, 1.2, 70); p["bells"].note("D4", h + 1.92, 1.4, 60)
    # 13 the enemy's record: a riddle, then a cage, then wings
    c, o = M["prism"], M["open"]; seq = "D3 A3 F4 A3 E4 A3 F4 A3".split(); t, i = c + 0.1, 0
    while t < o - 0.25: p["pizz"].note(seq[i % 8], t, 0.2, 78); p["oud"].note(seq[(i + 2) % 8], t + 0.12, 0.2, 64) if i % 2 else None; t += 0.235; i += 1
    p["bass"].note("D2", c + 0.1, 2.2, 78).note("Bb1", c + 2.4, 1.6, 82).note("A1", c + 4.1, o - c - 4.3, 80); p["cello"].chord("D3 F3", c + 0.1, 2.2, 54).chord("Bb2 F3", c + 2.4, 1.6, 60).chord("A2 E3 C#4", c + 4.1, o - c - 4.3, 64); [(low("D2 D3", x, 0.3, 104), drum(x, 108)) for x in (c + 2.42, c + 3.16)]; run(p["glock"], "A5 D6 E6 F6 A6 D7", c + 2.85, 0.17, 56, 0.3); p["tremolo"].chord("A4 E5", c + 4.1, o - c - 4.2, 50).swell(c + 4.1, o, 24, 96)
    e = M["today"]; run(p["harp"], "A4 D5 F#5 A5 B5 D6 F#6 A6", o + 0.30, 0.075, 86, 0.9); p["strings"].chord("D3 A3 D4 F#4 A4", o + 0.32, 1.45, 92); p["flute"].line([("F#5", o + 0.35), ("A5", o + 0.65), ("B5", o + 0.95), ("D6", o + 1.25), (None, e + 0.2)], 82); p["choir"].chord("F#4 A4 D5", o + 0.32, 1.45, 84); p["bass"].note("D2", o + 0.32, 1.4, 88); p["horns"].chord("A3 D4 F#4", o + 0.32, 1.3, 74)
    # 14 the tunnel today
    [p["harp"].note(x, e + 0.15 + 0.31 * j, 0.9, 64) for j, x in enumerate("B2 F#3 D4 F#4 B3 D4 F#4 A4".split())]; p["slow_strings"].chord("B2 F#3 D4", e + 0.1, 1.45, 56).chord("G2 D3 B3", e + 1.55, 1.25, 62); p["bass"].note("B1", e + 0.1, 1.4, 66).note("G1", e + 1.55, 1.2, 70); p["oohs"].chord("D4 F#4", e + 1.75, 1.0, 46)
    # 15 seven hundred years later
    a, s0 = M["pool"], M["see"]; p["slow_strings"].chord("D3 A3 D4 F#4", a, 1.6, 74).chord("G2 D3 B3 D4", a + 1.6, 1.5, 78); p["cello"].line([("A3", a + 0.1), ("D4", a + 0.6), ("E4", a + 1.1), ("F#4", a + 1.6), ("E4", a + 2.1), ("D4", a + 2.45), (None, M["wash"])], 88); [p["harp"].note(x, a + 0.1 + 0.25 * j, 0.8, 68) for j, x in enumerate("D3 A3 D4 F#4 A4 F#4 G3 D4 G4 B4 D5 B4".split())]; p["bass"].note("D2", a, 1.55, 74).note("G1", a + 1.6, 1.45, 76); p["flute"].line([("A5", a + 0.6), ("B5", a + 1.35), ("A5", a + 1.6), (None, a + 2.6)], 54)
    p["tremolo"].chord("A4 E5", M["wash"] + 0.1, s0 - M["wash"] - 0.05, 40).swell(M["wash"] + 0.1, s0, 14, 110); L = M["end"] - s0; p["choir"].chord("D4 F#4 A4 D5", s0, 1.35, 116).chord("B3 D4 G4 B4", s0 + 1.35, L - 1.35, 110); p["strings"].chord("D3 A3 D4 F#4 A4", s0, 1.35, 112).chord("G2 D3 B3 D4 G4", s0 + 1.35, L - 1.35, 106); p["violins"].line([("F#5", s0), ("A5", s0 + 0.5), ("D6", s0 + 0.95), ("B5", s0 + 1.35), ("A5", s0 + 1.95), (None, M["end"] + 0.1)], 72); p["bells"].note("D4", s0, 2.6, 96).note("A4", s0, 2.6, 74); run(p["harp"], "D4 F#4 A4 D5 F#5 A5 D6 F#6", s0, 0.05, 90, 0.8); p["bass"].note("D2", s0, 1.3, 98).note("G1", s0 + 1.35, L - 1.35, 98); p["horns"].line([("A3", s0), ("D4", s0 + 0.45), ("F#4", s0 + 0.9), ("G4", s0 + 1.35), ("B4", s0 + 1.95), (None, M["end"])], 92); drum(s0, 96)
    # 16 one light on the dark map
    z = M["end"]; bars = [("D3 A3 D4 F#4 A4 D5", "D2 A2", 0.0), ("B2 F#3 D4 F#4 B4", "B1 F#2", 1.2), ("G2 D3 B3 D4 G4", "G1 D2", 2.35), ("A2 E3 A3 D4 E4", "A1 E2", 3.45)]
    for i, (hi, lo, x) in enumerate(bars): L = (1.2, 1.15, 1.1, DUR - z - 3.45 + 0.3)[i]; p["strings"].chord(hi, z + x, L, 104 - 4 * i); low(lo, z + x, min(L, 1.1), 92 - 6 * i); p["choir"].chord(" ".join(hi.split()[-3:]), z + x, L, 100 - 5 * i); p["bass"].note(lo.split()[0], z + x, L, 98); drum(z + x, 112 - 8 * i)
    p["horns"].line([("D4", z), ("A4", z + 0.45), ("B4", z + 0.8), ("A4", z + 1.2), ("F#4", z + 1.75), ("G4", z + 2.35), ("B4", z + 2.9), ("A4", z + 3.45), (None, DUR + 0.2)], 108); p["violins"].line([("A5", z + 0.8), ("D6", z + 1.2), ("B5", z + 2.35), ("A5", z + 3.45), (None, DUR + 0.2)], 58); p["timpani"].note("D2", z, 1.2, 116); p["bells"].note("D4", z, 2.5, 84)
    with ThreadPoolExecutor(4) as ex:
        return dict(zip(p, ex.map(lambda k: k.play(DUR + 6), p.values())))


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
    s = orchestra(); seat = dict(strings=(-0.15, 1.25), tremolo=(0.2, 1.1), cello=(0.35, 1.5), bass=(0.3, 2.6), pizz=(0.1, 1.05), horns=(-0.35, 1.2), trombones=(0.3, 1.2), tuba=(0.15, 1.7), trumpet=(0.25, 0.8), choir=(0, 1.55), oohs=(0, 1.05), reed=(-0.1, 2.4), flute=(-0.2, 1.7), harp=(-0.4, 1.2), oud=(0.15, 2.7), timpani=(0.05, 2.4), taiko=(0, 2.3), bells=(0.2, 1.1), glock=(0.3, 0.9), celesta=(0.25, 1.5), violins=(-0.3, 1.5), slow_strings=(-0.1, 1.5), frame=(-0.2, 1.4))
    dry, hall, velvet = buf(), buf(), buf(); held = np.maximum.reduce([window(TOWNS[-1], M["ram"], 0.1, 0.1), window(M["next"], M["king"], 0.15, 0.2), window(M["ride"], M["fill"] + 0.3, 0.15, 0.25), window(M["night"] + 0.3, M["morning"], 0.15, 0.3), window(M["home"], M["prism"], 0.2, 0.3) * 0.6, window(M["open"] + 0.3, M["today"], 0.15, 0.3), window(M["see"], DUR, 0.12, 0.2)])[:, None]
    for k, x in s.items():
        pan, g = seat[k]; y = np.zeros_like(dry); y[: len(x)] = spread(x, pan)[: len(dry)] * g
        if k in ("violins", "strings", "tremolo", "choir"): y = highpass(y, 120)
        far = 0.30 if k in ("taiko", "timpani", "bass", "tuba", "pizz", "frame") else 0.52
        if k in ("horns", "trombones", "tuba", "trumpet"): velvet += mellow(y) * held; y = y * (1 - held)      # long notes on headphones: less edge, more room
        if k in ("strings", "violins", "choir"): y = y - 0.34 * sosfiltfilt(butter(2, [1900, 4600], "band", fs=SR, output="sos"), y, axis=0) * held; velvet += lowpass(y, 2600) * held * 0.10
        dry += y * (1 - far); hall += y * far
    deep = buf()                                                           # our own big drum doubles the orchestra's
    for t, v in [(0, 1.3), (2 * STEP, 0.9), (M["map"], 1.1), (M["count"], 0.7), (TOWNS[-1], 1.1), (M["ram"], 1.0), (M["breach"], 1.7), (M["next"], 0.9), (M["break"], 1.5), (M["ride"], 1.1), (M["ride"] + 1.05, 1.0), (M["ring"] + 0.05, 0.9), (M["ring"] + 2.68, 1.2), (M["ring"] + 3.34, 1.1), (M["night"] + 0.30, 1.2), (M["home"], 0.6), (M["home"] + 1.90, 0.7), (M["prism"] + 2.42, 0.7), (M["see"], 0.9), (M["end"], 1.3)]: place(deep, taiko(1.0), t, v)
    heartbeat(deep)
    for t, L, v in ((0.0, 1.9, 0.6), (M["map"], 1.2, 0.5), (TOWNS[-1], 0.5, 0.5), (M["breach"], 1.3, 0.9), (M["break"], 0.7, 0.5), (M["ring"], 1.6, 0.6), (M["ring"] + 2.68, 0.7, 0.7), (M["night"] + 0.30, 1.6, 0.5)):      # the sound of something enormous
        x = secs(L); f = 36.71; b = sum(np.sign(np.sin(2 * np.pi * f * k * x * (1 + 0.002 * j))) / k ** 1.1 for k in (1, 2, 3) for j in (-1, 1)); b = lowpass(b, 900) * (0.35 + 0.65 * np.exp(-x * 2.2)) * env(len(x), 0.012, 0.6); place(deep, np.tanh(b * 0.8), t, 0.34 * v)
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


def steps(a, b, rate, gain, pan):
    out = buf(); t, i = a, 0
    while t < b:
        x = secs(0.16); k = bandpass(rng.standard_normal(len(x)), 350, 3200) * (np.exp(-x * 38) + 0.5 * np.exp(-((x - 0.07) / 0.018) ** 2)); place(out, k, t, gain * (0.8 + 0.4 * rng.random()), pan[0] + (pan[1] - pan[0]) * (t - a) / (b - a)); t += rate * (0.96 + 0.08 * rng.random()); i += 1
    return out


def clang(d=1.5):
    """A steel spade on something hard and very old."""
    t = secs(d); return sum(g * np.sin(2 * np.pi * f * t + k) * np.exp(-t * q) for k, (f, g, q) in enumerate(((612, 0.8, 9), (1497, 1.0, 11), (2316, 0.6, 15), (3420, 0.36, 20), (5120, 0.16, 28), (7050, 0.06, 36))))


def crowd(d, seed=0):
    """Thousands of men shouting, far enough away to be one voice."""
    dice = np.random.default_rng(70 + seed); t = secs(d); out = np.zeros((len(t), 2))
    for _ in range(46):
        f = dice.uniform(105, 235); vib = 1 + 0.02 * np.sin(2 * np.pi * dice.uniform(3, 6) * t + dice.random() * 6) + 0.10 * np.sin(np.pi * np.clip(t / d + dice.uniform(-0.2, 0.2), 0, 1)); ph = 2 * np.pi * np.cumsum(f * vib) / SR; x = np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.5 * np.sin(3 * ph) + 0.35 * np.sin(4 * ph) + 0.25 * np.sin(5 * ph); x *= np.clip(np.sin(np.pi * np.clip((t - dice.uniform(0, 0.3 * d)) / (d * dice.uniform(0.5, 0.9)), 0, 1)), 0, 1) ** 0.6; p_ = dice.uniform(-0.9, 0.9); out += np.stack([x * np.cos((p_ + 1) * np.pi / 4), x * np.sin((p_ + 1) * np.pi / 4)], 1)
    out = bandpass(out, 380, 1500) * 1.0 + 0.5 * bandpass(out, 1500, 3000); hiss = bandpass(dice.standard_normal((len(t), 2)), 500, 2200) * np.sin(np.pi * t / d)[:, None]; return out / 46 * 3 + 0.35 * hiss


def snare(a, b, rate, gain, pan=0.3):
    out = buf(); t = a
    while t < b: x = secs(0.12); place(out, (bandpass(rng.standard_normal(len(x)), 900, 7500) * np.exp(-x * 42) + 0.5 * np.sin(2 * np.pi * 190 * x) * np.exp(-x * 40)), t, gain * (0.7 + 0.5 * rng.random()), pan); t += rate
    return out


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


def heartbeat(out, level=1.0):
    """Under the quiet parts: at the voice in the rock, before the prayer is heard, before he sees."""
    for a, b in ((M["listen"] + 0.2, M["break"] - 0.5), (M["pray"] + 1.1, M["pray"] + (2.5 if COMPOSED else 3.3)), (M["wash"] - 0.05, M["see"] - 0.1)):
        t = a
        while t < b: place(out, djembe("bass"), t, 0.40 * level); place(out, djembe("bass"), t + 0.24, 0.24 * level); t += 0.94


def effects():
    fx = buf(); add = lambda x, t, g, pan=0.0: place(fx, x, max(0, t), g, pan); ours = lambda name: np.zeros((SR // 10, 2)) if COMPOSED else sound(name)
    if COMPOSED: heartbeat(fx, 0.85)
    # 1 a hundred thousand feet
    e = M["map"]; add(sound("boom-1"), 0, 0.9); add(bed("deep-rumble", e, 1.0, 0.05, 0.4), 0, 0.75); add(swish(2.4, 160, 2600, 0.9), 0.05, 0.75); add(sound("flight-2"), 1.3, 0.5)
    for k in range(10): place(fx, steps(0.012 * k, e, FEET, 0.26 if k < 5 else 0.14, (-0.9 + 0.2 * k, 0.9 - 0.2 * k)), 0)
    for _ in range(90): t = e * rng.random(); add(np.stack([ting(0.3, rng.uniform(1900, 4800))] * 2, 1) * 0.4, t, 0.03 + 0.04 * rng.random(), rng.uniform(-0.9, 0.9))
    add(crowd(2.2, 4), 0.1, 0.40); add(bed("wind", 1.6, 1.0, 0.5, 0.3), M["light"] - 0.2, 0.40)
    # 2 the line burns, the towns fall
    a, b = M["map"], M["ram"]; add(swish(1.4, 4200, 200, 0.12), a - 0.04, 0.8); add(fire(2.2, 2) * env(int(2.2 * SR), 0.2, 0.5), a + 0.1, 0.30); add(swish(2.0, 180, 1900, 0.80, (0.5, -0.1)), a + 0.2, 0.55); add(sound("flight-4"), a + 1.0, 0.45)
    for i, t in enumerate(TOWNS): add(burst(0.42, 90, 900, 9), t, 0.24, (-0.5, 0.5, -0.2, 0.3)[i % 4]); add(burst(0.30, 500, 3000, 12, 0.02), t, 0.12, rng.uniform(-0.7, 0.7))
    add(fire(b - M["count"], 3) * env(int((b - M["count"]) * SR), 1.8, 0.3), M["count"], 0.30); add(sound("boom-3"), TOWNS[-1], 0.55)
    # 3 the ram: wheels, shouting, arrows; then the wall
    a, h = M["ram"], M["breach"]; add(crowd(h - a + 0.4, 1), a, 0.85); add(bed("deep-rumble", h - a, 1.0, 0.05, 0.1), a, 0.75)
    for _ in range(34): t = a + (h - a - 0.1) * rng.random(); d = rng.uniform(0.10, 0.28); x = secs(d); f = rng.uniform(170, 420); add(np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f * (1 + 0.25 * np.sin(2 * np.pi * rng.uniform(5, 13) * x))) / SR)) * np.sin(np.pi * x / d) ** 2, t, 0.045, rng.uniform(-0.3, 0.7))
    for _ in range(22): add(swish(0.34, 700, 3600, 0.5, (rng.uniform(-1, 1), rng.uniform(-1, 1))), a + (h - a - 0.3) * rng.random(), 0.26)
    add(fire(M["next"] - a, 7), a, 0.22); add(swish(0.42, 120, 900, 0.92), h - 0.40, 0.85); add(sound("boom-1"), h - 0.02, 1.15); add(sound("boom-2"), h + 0.02, 0.7); add(burst(1.7, 70, 3400, 2.4), h, 1.05); place(fx, rubble(h, h + 0.9, 190, 0.42), 0)
    # 4 over the hills
    n = M["next"]; add(swish(1.9, 3800, 190, 0.10), n - 0.04, 0.85); add(sound("flight-1"), n + 0.2, 0.55); add(bed("wind", 2.2, 1.0, 0.2, 0.4), n + 0.1, 0.55); add(swish(1.0, 180, 2200, 0.9), M["king"] - 0.92, 0.5)
    # 5 the king on his wall
    k0 = M["king"]; add(bed("wind", M["spring"] - k0, 1.0, 0.5, 0.4), k0, 0.36); add(bed("deep-rumble", 2.0, 1.0, 0.9, 0.4), k0 + 1.5, 0.35); add(swish(1.1, 220, 1700, 0.6), k0 + 1.4, 0.45); add(crowd(2.0, 6), k0 + 1.6, 0.12); add(burst(0.10, 1200, 5000, 60), k0 + 0.05, 0.10)
    # 6 down to the water
    v = M["spring"]; add(swish(1.75, 3000, 170, 0.30, (-0.4, 0.3)), v + 0.05, 0.85); add(sound("flight-3"), v + 0.4, 0.45); add(splash(1.6, 0.5) * env(int(1.6 * SR), 0.7, 0.5)[:, None], v + 1.2, 0.18); [add(reverb(np.stack([drip(rng.uniform(600, 1500))] * 2, 1), 1.2, 0.5), v + 1.3 + 1.3 * rng.random(), 0.16, rng.uniform(-0.6, 0.6)) for _ in range(9)]
    # 7 glass, and two teams at work
    g = M["glass"]; add(swish(1.3, 300, 5200, 0.55), g - 0.25, 0.40); t, i = g + 0.55, 0
    while t < M["voice"] - 0.5: add(in_the_air(clang(0.5)[: int(0.5 * SR)], 0.55, 1.0, 1700), t, 0.10, -0.75 if i % 2 else 0.75); add(burst(0.12, 200, 1800, 30), t, 0.14, -0.75 if i % 2 else 0.75); t += 0.235; i += 1
    add(ours("bloom-major"), M["voice"] - 0.44, 0.30); add(swish(0.5, 240, 2400, 0.9), M["voice"] - 0.5, 0.35)
    # 8 picks; then nothing; then a voice
    cave = lambda x, wet=0.45: reverb(np.stack([x] * 2, 1) if x.ndim == 1 else x, 1.5, wet)
    for t in PICKS: add(cave(clang(0.9)), t, 0.30); add(burst(0.4, 80, 1400, 12), t, 0.75); add(burst(0.5, 900, 5200, 9), t + 0.01, 0.20); place(fx, rubble(t + 0.05, t + 0.6, 22, 0.16), 0)
    add(cave(burst(0.5, 300, 2200, 6, 0.06)), M["listen"] - 0.02, 0.14); d = M["flood"] - M["listen"]; add(fire(M["ride"] - M["voice"], 5), M["voice"], 0.10)
    for _ in range(16): add(cave(burst(0.05, 900, 5200, 80)), M["listen"] + 0.6 + (d - 0.5) * rng.random(), 0.10, rng.uniform(-0.5, 0.5))
    x = secs(1.15); f = 196 * (1 + 0.10 * np.sin(np.pi * np.clip(x / 1.15, 0, 1))) * (1 + 0.012 * np.sin(2 * np.pi * 5.2 * x)); ph = 2 * np.pi * np.cumsum(f) / SR; call = sum(np.sin(q * ph) / q ** 0.8 for q in range(1, 9)); call = (bandpass(call, 480, 900) + 0.7 * bandpass(call, 950, 1500)) * np.sin(np.pi * np.clip(x / 1.15, 0, 1)) ** 0.7; add(cave(lowpass(call, 1100), 0.75), M["listen"] + 1.02, 0.20, -0.25)      # a man calling, far off, through stone
    # 9 the last wall, the water
    k, r, z = M["break"], M["ride"], M["fill"]; add(cave(clang(0.9)), k, 0.28); add(sound("boom-2"), k - 0.01, 0.9); add(burst(1.2, 80, 3600, 3.4), k, 0.95); place(fx, rubble(k, k + 0.75, 120, 0.40), 0); add(splash(z - k + 1.0) * env(int((z - k + 1.0) * SR), 0.7, 0.9)[:, None], k + 0.25, 0.80); add(bed("deep-rumble", z - r + 0.3, 1.0, 0.1, 0.4), r, 0.80); add(swish(z - r + 0.1, 150, 2600, 0.92), r, 0.95)
    for i in range(9): add(swish(0.30, 300, 1900, 0.5, (0.9, -0.9) if i % 2 else (-0.9, 0.9)), r + 0.18 + 0.255 * i, 0.30)
    add(splash(1.4) * (np.exp(-secs(1.4) * 1.6))[:, None], z - 0.03, 0.75); add(ours("bloom-major"), z - 0.02, 0.30)
    # 10 fires, all round
    a, b = M["ring"], M["pray"]; add(bed("deep-rumble", b - a, 1.0, 0.4, 0.05), a, 0.75); add(crowd(b - a - 0.1, 2) * np.linspace(0.25, 1, int((b - a - 0.1) * SR))[:, None], a, 0.62)
    for i in range(34): t = a + 0.2 + 3.2 * i / 34; s2 = 1 - i / 34; add(burst(0.55, 110, 1500, 6, 0.05), t, 0.20, (-0.95 if i % 2 else 0.95) * (0.2 + 0.8 * s2))
    add(fire(b - a, 11) * np.linspace(0.3, 1, len(secs(b - a))), a, 0.42); add(swish(1.5, 130, 1300, 0.96), b - 1.5, 0.85)
    # 11 silence: one flame
    y = M["pray"]; add(fire(3.2, 13) * env(int(3.2 * SR), 0.6, 1.4), y + 0.35, 0.085); add(burst(0.55, 1800, 6000, 6, 0.12), y + 0.62, 0.05, -0.2); add(bed("wind", 4.6, 1.0, 1.5, 0.6), y + 0.9, 0.16); add(swish(3.4, 130, 900, 0.86), y + 1.9, 0.30)
    # 12 the circle of light
    n = M["night"]; x = secs(2.6); add(np.sin(2 * np.pi * (74 * np.exp(-x * 1.9) + 27) * x) * np.exp(-x * 1.3), n + 0.28, 0.95); add(swish(2.6, 900, 5200, 0.22, (0, 0)), n + 0.22, 0.55); add(swish(2.6, 160, 1500, 0.45), n + 0.25, 0.80); add(bed("wind", 2.9, 1.0, 0.3, 0.8), n + 0.3, 0.60)
    for i in range(46): t = n + 0.45 + 1.9 * rng.random() ** 1.3; add(burst(0.34, 700, 3200, 9, 0.03), t, 0.075, rng.uniform(-0.95, 0.95))
    m = M["morning"]; add(bed("wind", M["home"] - m + 0.1, 1.0, 0.6, 0.6), m - 0.1, 0.26); birds = buf()
    def tweet(a, b, count, gain):
        for _ in range(count):
            t = a + (b - a) * rng.random(); f = rng.uniform(2500, 4200); d = rng.uniform(0.05, 0.11)
            for k in range(rng.integers(2, 6)): q = secs(d); place(birds, np.sin(2 * np.pi * np.cumsum(f * (1 + 0.16 * np.sin(np.pi * q / d) * (-1) ** k)) / SR) * np.sin(np.pi * q / d) ** 2, t + k * d * 1.35, gain, rng.uniform(-0.9, 0.9))
    tweet(m + 0.5, M["home"] - 0.3, 9, 0.020); tweet(M["pool"] + 0.2, M["wash"] - 0.2, 12, 0.020); tweet(M["see"] + 0.2, M["end"] - 0.2, 14, 0.024); fx += reverb(birds, 1.6, 0.4)
    for i in range(7): add(burst(0.20, 160, 1100, 14, 0.04), m + 0.4 + 0.38 * i, 0.07, rng.uniform(-0.6, 0.6))
    # 12b the line lets go, and runs home
    h = M["home"]; add(swish(1.0, 260, 1500, 0.75, (-0.1, -0.3)), h - 0.05, 0.40); add(swish(1.9, 3600, 200, 0.42, (-0.4, 0.6)), h + 0.55, 0.62); add(sound("flight-4"), h + 0.55, 0.40); add(fire(1.2, 17) * np.exp(-secs(1.2) * 2.6), h, 0.22); add(bed("wind", 2.9, 1.0, 0.5, 0.5), h + 0.1, 0.34); add(bed("deep-rumble", 1.1, 1.0, 0.7, 0.2), M["prism"] - 1.1, 0.34); add(swish(1.0, 190, 2700, 0.92), M["prism"] - 0.95, 0.42)
    for k in range(5): place(fx, steps(h + 0.013 * k, h + 1.7, 0.30 + 0.02 * k, 0.12, (-0.5 + 0.2 * k, 0.9)) * np.interp(np.arange(len(fx)) / SR, [h, h + 1.7], [1, 0.15])[:, None], 0)
    # 13 clay, gold, wings
    c, o = M["prism"], M["open"]; add(swish(1.8, 200, 1500, 0.5, (0.5, -0.5)), c, 0.28); grow = np.arange(c + 2.75, c + 3.9, 0.048)
    for i, t in enumerate(grow): add(np.stack([ting(0.7, 1500 * 2 ** (i / 26))] * 2, 1), t, 0.030, np.sin(i * 1.3) * 0.8)
    add(np.stack([ting(1.8, 1180)] * 2, 1), grow[-1] + 0.05, 0.09); fx += wings(c + 3.2, o + 0.3, 0.294, 0.065); d = 0.42; x = secs(d); add(np.tanh(2 * np.sin(2 * np.pi * np.cumsum(620 * (1 + 0.35 * x / d + 0.05 * np.sin(2 * np.pi * 21 * x))) / SR)) * np.sin(np.pi * x / d) ** 1.5, o - 0.02, 0.035, -0.3); add(np.stack([ting(1.0, 2050)] * 2, 1), o + 0.40, 0.06, -0.3); fx += wings(o + 0.32, M["today"] - 0.05, 0.205, 0.30, (0, -0.1)); add(swish(1.2, 260, 3000, 0.88), M["today"] - 1.12, 0.40)
    # 14 wading
    e = M["today"]; hollow = buf(); place(hollow, splash(2.9, 0.35) * env(int(2.9 * SR), 0.4, 0.5)[:, None], e, 0.12)
    for i in range(6): place(hollow, splash(0.42, 0.9) * (np.sin(np.pi * np.clip(secs(0.42) / 0.42, 0, 1)) ** 1.4)[:, None], e + 0.12 + 0.49 * i, 0.10 if i == 2 else 0.24, 0.25 if i % 2 else -0.25)      # the third step is a soft one: he is just starting to speak
    for _ in range(14): place(hollow, drip(rng.uniform(700, 1700)), e + 2.7 * rng.random(), 0.13, rng.uniform(-0.8, 0.8))
    fx += reverb(hollow, 2.4, 0.5)
    # 15 the pool; water over the eyes; light
    a, w, s0 = M["pool"], M["wash"], M["see"]; add(splash(w - a + 0.1, 0.35) * env(int((w - a + 0.1) * SR), 0.3, 0.2)[:, None], a, 0.14); add(bandpass(crowd(w - a, 9), 300, 1400), a, 0.10)
    for t in (a + 1.5, a + 2.1, a + 2.7): add(splash(0.5) * np.exp(-secs(0.5) * 7)[:, None], t, 0.24, 0.1)
    add(splash(0.9) * np.exp(-secs(0.9) * 4)[:, None], w - 0.03, 0.75); add(lowpass(splash(s0 - w), 340), w, 0.50); add(lowpass(ours("rise"), 3400), s0 - 1.05, 0.35); add(ours("finale-hit"), s0 - 0.02, 0.42); add(ours("bloom-major"), s0 - 0.02, 0.36); add(burst(2.0, 2400, 9000, 2.0, 0.01), s0, 0.09); add(splash(M["end"] - s0, 0.3) * env(int((M["end"] - s0) * SR), 0.5, 0.4)[:, None], s0, 0.10)
    # 16 up over the dark land
    z = M["end"]; add(swish(1.2, 180, 2700, 0.94), z - 1.15, 0.55); add(sound("boom-1"), z - 0.02, 0.8); add(swish(3.6, 3400, 150, 0.10), z, 0.65); add(sound("flight-2"), z + 0.4, 0.38); return 0.62 * fx + 0.38 * lowpass(fx, 4200)      # the top rounded off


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
    voice, _ = sf.read(ROOT / "public" / "audio" / "voice.wav"); fx = effects()[:N]; score = composed() if COMPOSED else music()[:N]; score = highpass(score, 30); fx = highpass(fx, 28); voice = voice * 1.42
    score *= SCORE_LEVEL; fx *= 0.60; hush = 1 - np.maximum.reduce([0.985 * window(M["pray"] + 0.02, M["pray"] + 0.34, 0.03, 0.45), 0.80 * window(M["breach"] - 0.10, M["breach"] - 0.035, 0.03, 0.02), 0.90 * window(M["listen"] - 0.02, M["listen"] + 0.45, 0.10, 0.5), 0.72 * window(M["wash"] + 0.12, M["see"] - 0.12, 0.12, 0.10)])[:N, None]; score *= hush; fx *= hush        # held breaths: before the blow, at the voice, before the prayer, before he sees
    both = make_room(voice, score + fx, 14.0 if COMPOSED else 13.0); parts = {"bed": both, "voice": np.stack([voice] * 2, 1)}; print("music:", "the composed track" if COMPOSED else "our own score")
    mix = np.tanh(sum(parts.values()) * 0.92); t = np.arange(N) / SR; mix *= (0.5 + 0.5 * np.cos(np.pi * np.clip((t - (DUR - 1.35)) / 1.28, 0, 1)))[:, None] * np.clip(t / 0.004, 0, 1)[:, None]      # the last chord fades, and the film can start again
    mix *= MIX_LEVEL; assert np.abs(mix).max() < 0.95, np.abs(mix).max(); sf.write(ROOT / "public" / "audio" / "mix.wav", mix, SR, subtype="PCM_16")
    if "--parts" in sys.argv:
        sf.write(ROOT / "out" / "music.wav", score, SR, subtype="FLOAT"); sf.write(ROOT / "out" / "fx.wav", fx, SR, subtype="FLOAT")
        for k, v in parts.items(): sf.write(ROOT / "out" / f"{k}.wav", v, SR, subtype="FLOAT")
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9); cuts = sorted(M.values()) + [DUR]; names = {v: k for k, v in M.items()}
    for a, b in zip(cuts, cuts[1:]):
        s = slice(int(a * SR), int(b * SR)); print(f"{names.get(a, 'start'):8s}{a:5.1f}  " + "  ".join(f"{k} {db(v[s]):6.1f}" for k, v in parts.items()) + f"  mix {db(mix[s]):6.1f}")


if __name__ == "__main__":
    main()
