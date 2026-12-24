"""The whole soundtrack on the clock in src/score.json: orchestra, drums, effects, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

War is in D minor, on drums and brass. From the ridge above Nazareth on, the same notes stand in D major.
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
TOWNS = [M["count"] + i * 0.098 for i in range(20)]
FALLS, HIT = M["drops"], M["strike"]
ARMIES = (16.35, 17.35, 18.40)                       # when each one reaches the valley
SAYS = (48.02, 48.86, 49.18)                         # God, Jesus, Christ
LEAVE = M["end"] + 1.55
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
    p = {k: Part(k) for k in ("strings", "tremolo", "cello", "bass", "pizz", "horns", "trombones", "tuba", "trumpet", "choir", "oohs", "reed", "flute", "harp", "oud", "timpani", "taiko", "bells", "glock", "celesta", "violins", "slow_strings")}
    low = lambda names, a, d, v=100: (p["trombones"].chord(names, a, d, v), p["tuba"].note(names.split()[0], a, d, v))
    drum = lambda t, v=110, k="D2": (p["taiko"].note(k, t, 0.5, v), p["taiko"].note("A1", t, 0.5, v * 0.8))
    run = lambda part, names, a, step, v=84, last=0.6: part.line([(k, a + step * j) for j, k in enumerate(names.split())] + [(None, a + step * len(names.split()) + last)], v)
    # 1 the fall
    low("D2 D3", 0.0, 2.2, 112); p["bass"].note("D1", 0, 3.0, 112); p["tremolo"].chord("D4 F4 A4", 0, 3.05, 90).swell(0, 3.05, 45, 127); p["choir"].chord("D4 A4", 0.05, 2.9, 78).swell(0.05, 3.0, 50, 115); p["strings"].chord("D3 A3 D4 F4", 1.0, 2.0, 70); drum(0, 120)
    for i, t in enumerate((0.62, 1.12, 1.52, 1.86, 2.14, 2.38, 2.58, 2.74, 2.88, 2.99)): drum(t, 80 + 4 * i, "D2" if i % 2 else "G2")
    p["horns"].line([("A3", 1.86), ("D4", 2.2), ("F4", 2.62), (None, 3.05)], 108)
    # 2 not a hill; the front falls; twenty lamps
    h = M["hill"]; p["cello"].chord("D2 A2", h, 1.1, 74); p["bass"].note("D1", h, 1.1, 84); p["tremolo"].chord("A3 Eb4", h + 0.2, FALLS - h - 0.2, 78).swell(h + 0.2, FALLS, 30, 120)
    low("D1 D2 A2", FALLS + 0.05, 0.9, 122); p["timpani"].note("D2", FALLS + 0.05, 1.0, 124); drum(FALLS + 0.05, 125); p["tremolo"].chord("D3 A3", FALLS + 0.2, 2.4, 60).swell(FALLS + 0.2, 6.7, 50, 110)
    for t, k in zip(TOWNS, "D3 F3 A3 D4 E3 G3 B3 E4 F3 A3 C4 F4 G3 Bb3 D4 G4 A3 C#4 E4 A4".split()): p["pizz"].note(k, t, 0.25, 104); p["harp"].note(k.replace("4", "5").replace("3", "4"), t, 0.5, 86); p["glock"].note(k.replace("4", "6").replace("3", "5"), t, 0.4, 58)
    for i in range(5): drum(TOWNS[i * 4], 82 + 7 * i)
    e = TOWNS[-1] + 0.05; p["strings"].chord("Bb2 F3 Bb3 D4 F4", e, 0.95, 98); p["choir"].chord("D4 F4 Bb4", e, 0.95, 98); low("Bb1 F2 Bb2", e, 0.85, 102); drum(e, 118)
    # 3 why here: up, up, three continents
    w = M["why"]; run(p["violins"], "D4 E4 F4 G4 A4 Bb4 C5 D5 E5 F5 G5 A5", w, 0.085, 86, 0.9); p["strings"].chord("F2 C3 F3 A3 C4", w + 0.55, 1.4, 86).chord("G2 D3 G3 Bb3 D4", w + 1.95, 1.0, 62); p["choir"].chord("A4 C5 F5", w + 0.75, 1.25, 84); p["horns"].line([("C4", w + 0.75), ("F4", w + 1.05), ("A4", w + 1.4), (None, w + 2.0)], 96); drum(w, 104); drum(w + 0.75, 96)
    # 4 the sea, the desert, the road
    s = M["sides"]; run(p["harp"], "Bb3 D4 F4 Bb4 D5 F5 Bb5 D6", s + 0.12, 0.05, 86, 0.9); p["slow_strings"].chord("Bb2 F3 Bb3 D4", s + 0.1, 1.35, 88); p["oohs"].chord("D4 F4", s + 0.1, 1.3, 78)
    p["oud"].line([("A3", s + 1.45), ("Bb3", s + 1.67), ("C#4", s + 1.85), ("D4", s + 2.07), ("C#4", s + 2.29), ("Bb3", s + 2.45), (None, s + 2.8)], 122); p["cello"].chord("A2 E3", s + 1.4, 1.3, 78); p["frame"] = p.get("frame", Part("melodic_tom")); [p["frame"].note("D3", s + 1.45 + 0.21 * j, 0.2, 96 if j % 3 == 0 else 66) for j in range(6)]
    a, b, beat = 12.25, M["armies"], 0.2355; t, i = a, 0
    while t < b - 0.05:
        g = 74 + 40 * (t - a) / (b - a); p["cello"].note(("D3", "D3", "A2", "D3")[i % 4], t, 0.13, g + 8); p["violins"].note(("D4", "F4", "A4", "F4")[i % 4], t, 0.12, g); p["bass"].note("D2", t, 0.12, g)
        if i % 4 in (0, 3): drum(t, g + 6)
        t += beat / 2 * 1.0; i += 1
    p["horns"].line([("D4", 12.72), ("F4", 13.19), ("A4", 13.66), ("D5", 14.13), (None, 14.62)], 108); low("D2 A2", 13.66, 0.45, 96); low("F2 C3", 14.13, 0.45, 104); p["trumpet"].line([("A4", 13.66), ("D5", 14.13), (None, 14.6)], 88)
    # 5 the armies
    a, b, beat = M["armies"], M["battle"], 0.4710; t, i = a, 0
    while t < b - 0.05:
        s2 = i % 8; g = 84 + 26 * (t - a) / (b - a)
        if s2 in (0, 3, 6): drum(t, g + 14)
        elif s2 in (2, 5, 7): drum(t, g - 14, "G2")
        p["cello"].note(("D3", "D3", "Eb3", "D3", "F3", "D3", "Eb3", "C3")[s2], t, 0.11, g + 6); p["violins"].note(("D4", "A4", "D4", "Bb4", "D4", "A4", "Eb4", "G4")[s2], t, 0.10, g); p["bass"].note("D2", t, 0.11, g); t += beat / 4; i += 1
    for n, (t, k) in enumerate(zip(ARMIES, ("D2 A2 D3", "F2 C3 F3", "G2 D3 G3"))): low(k, t, 0.62, 116 + 3 * n); p["timpani"].note(k.split()[0], t, 0.7, 120); drum(t, 124); p["horns"].chord(k.split()[1].replace("3", "4").replace("2", "3") + " " + k.split()[2].replace("3", "4"), t, 0.6, 112); p["choir"].chord(("D4 A4", "F4 C5", "G4 D5")[n], t, 0.7, 92 + 6 * n)
    p["reed"].line([("D4", 15.32), ("Eb4", 15.52), ("F#4", 15.72), ("G4", 15.89), (None, 16.12)], 112); p["horns"].line([("C4", 16.62), ("F4", 16.80), (None, 16.99)], 104); p["trumpet"].line([("D5", 17.50), ("D5", 17.64), ("D5", 17.72), ("G5", 17.84), (None, 18.06)], 90)
    # 6 the charge
    a, b = M["battle"], M["world"] - 0.20; t, i = a, 0
    while t < b:
        g = 100 + 26 * (t - a) / (b - a); drum(t, 122 if i % 4 == 0 else g - 18, "D2" if i % 2 == 0 else "G1"); k = ("D2 D3", "D2 D3", "Eb2 Eb3", "D2 D3", "F2 F3", "D2 D3", "Eb2 Eb3", "C2 C3")[i % 8]
        if i % 2 == 0: low(k, t, 0.16, g)
        p["cello"].note(k.split()[1], t, 0.09, g); p["violins"].note(("D5", "A4", "Bb4", "A4", "D5", "F5", "Eb5", "D5")[i % 8], t, 0.09, g); t += 0.1178; i += 1
    p["choir"].chord("D4 F4 A4 D5", a + 0.05, 1.2, 108).chord("Eb4 G4 Bb4 Eb5", a + 1.25, 1.3, 120); p["horns"].line([("D4", a), ("F4", a + 0.47), ("A4", a + 0.94), ("Bb4", a + 1.41), ("D5", a + 1.88), (None, b)], 122); p["tremolo"].chord("A4 D5 F5", a + 1.0, b - a - 1.0, 88).swell(a + 1.0, b, 70, 127); p["trumpet"].line([("A4", a + 0.94), ("Bb4", a + 1.41), ("D5", a + 1.88), (None, b)], 104)
    # 7 from every edge of the world
    v, u = M["world"], M["up"]; p["bass"].note("D1", v, 4.4, 92); p["oohs"].chord("D4 Eb4", v + 0.1, 4.2, 70).swell(v, u - 0.2, 50, 120); p["choir"].chord("D3 A3", v + 0.2, 2.2, 74).chord("Eb3 Bb3 Eb4", v + 2.4, 1.0, 92).chord("D3 A3 D4 F4", v + 3.4, 1.1, 116); p["tremolo"].chord("D5 A5", v + 0.3, 4.1, 58).swell(v + 0.3, u - 0.2, 30, 127); p["slow_strings"].chord("D2 A2 D3", v + 0.2, 4.2, 72); t, gap, i = v + 0.35, 0.62, 0
    while t < u - 0.35: drum(t, 70 + 9 * min(i, 6)); p["timpani"].note("D2", t, 0.4, 64 + 8 * min(i, 7)); gap = max(0.13, gap * 0.865); t += gap; i += 1
    low("D2 A2 D3", v + 3.4, 1.1, 104); p["horns"].line([("A3", v + 2.3), ("D4", v + 2.75), ("Eb4", v + 3.1), ("F4", v + 3.4), (None, u - 0.2)], 112)
    # 8 look up: the key turns
    y = M["up"]; p["violins"].chord("A5", y + 0.95, 2.5, 38); p["strings"].chord("G2 D3 B3", y + 0.72, 0.95, 56).chord("A2 E3 C#4 E4", y + 1.65, 0.6, 66).chord("D3 A3 D4 F#4 A4", y + 2.22, 1.5, 92); p["flute"].line([("D5", y + 0.74), ("E5", y + 1.02), ("F#5", y + 1.3), ("A5", y + 1.7), ("F#5", y + 2.22), (None, y + 3.4)], 84); p["choir"].chord("D4 F#4 A4", y + 2.22, 1.45, 86); p["bass"].note("D2", y + 2.22, 1.4, 88); p["horns"].chord("D4 F#4 A4", y + 2.22, 1.2, 76); drum(y + 2.22, 86); run(p["harp"], "D4 F#4 A4 D5 F#5 A5 D6", y + 2.22, 0.06, 84, 0.8)
    # 9 the boy
    r = M["brow"]
    for i, k in enumerate("D3 A3 F#4 A3 D4 A3 F#4 A3 G2 D3 B3 D4 G3 D4 B3 D4".split()): p["harp"].note(k, r + 0.05 + 0.245 * i, 1.0, 74)
    p["slow_strings"].chord("D3 A3 D4", r, 2.0, 66).chord("G2 D3 B3", r + 1.98, 2.0, 68); p["cello"].line([("F#3", r + 0.3), ("A3", r + 0.98), ("B3", r + 1.98), ("D4", r + 2.6), ("A3", r + 3.3), (None, r + 4.0)], 96); p["oohs"].chord("F#4 A4", r + 0.4, 1.5, 52).chord("G4 B4", r + 2.0, 1.9, 54)
    # 10 the prince of peace: his theme
    q = M["prince"]; bars = [("D3 A3 D4 F#4 A4", "D2 A2", 0.0), ("B2 F#3 D4 F#4 B4", "B1 F#2", 1.0), ("G2 D3 B3 D4 G4", "G1 D2", 2.0), ("A2 E3 C#4 E4 A4", "A1 E2", 3.0)]
    for i, (hi, lo, s3) in enumerate(bars): p["strings"].chord(hi, q + s3, 1.02, 86 + 4 * i); low(lo, q + s3, 0.96, 62 + 5 * i); p["choir"].chord(" ".join(hi.split()[-3:]), q + s3, 1.0, 74 + 5 * i); p["bass"].note(lo.split()[0], q + s3, 0.95, 84)
    p["horns"].line([("A3", q), ("D4", q + 0.5), ("F#4", q + 1.0), ("E4", q + 1.5), ("D4", q + 2.0), ("G4", q + 2.5), ("F#4", q + 3.0), ("E4", q + 3.5), (None, q + 4.0)], 92); p["violins"].line([("F#5", q + 1.0), ("D5", q + 1.5), ("B4", q + 2.0), ("D5", q + 2.5), ("C#5", q + 3.0), (None, q + 4.0)], 72)
    # 11 the dig
    d = M["dig"]; p["bass"].note("D1", d, 2.5, 78); p["cello"].chord("D2 A2", d, 2.5, 58)
    for t in np.arange(d + 0.1, HIT - 0.3, 0.42): p["pizz"].note("D3", t, 0.2, 72); p["pizz"].note("A3", t + 0.21, 0.2, 56)
    p["tremolo"].chord("A3 E4", d + 1.2, HIT - d - 1.32, 66).swell(d + 1.2, HIT - 0.1, 30, 118); run(p["harp"], "D4 E4 F#4 A4 B4 D5 E5 F#5 A5 B5 D6 E6 F#6", HIT + 0.30, 0.078, 80, 0.6); run(p["celesta"], "D5 E5 F#5 A5 B5 D6 E6 F#6 A6", HIT + 0.55, 0.095, 82, 0.6); p["slow_strings"].chord("G3 D4 F#4 B4", HIT + 0.35, 1.1, 74).swell(HIT + 0.35, M["fish"], 40, 118)
    # 12 under the earth, colours
    f = M["fish"]; seq = "D5 A5 F#5 A5 B4 F#5 D5 F#5 G4 D5 B4 D5 A4 E5 C#5 E5".split()
    for i, k in enumerate(seq): p["celesta"].note(k, f + 0.25 * i, 0.7, 84); p["harp"].note(k.replace("5", "4").replace("B4", "B3").replace("G4", "G3"), f + 0.25 * i, 0.8, 60)
    for (c, o), s4 in zip((("D3 A3 F#4", "D2"), ("B2 F#3 D4", "B1"), ("G2 D3 B3", "G1"), ("A2 E3 C#4", "A1")), (0, 1, 2, 3)): p["slow_strings"].chord(c, f + s4, 1.05, 76); p["bass"].note(o, f + s4, 1.0, 74); p["oohs"].chord(" ".join(c.split()[1:]).replace("3", "4"), f + s4, 1.0, 58)
    p["flute"].line([("F#5", f + 0.1), ("A5", f + 1.0), ("B5", f + 1.75), ("A5", f + 2.0), ("F#5", f + 2.75), ("E5", f + 3.0), (None, f + 3.95)], 66)
    # 13 the words
    g = M["words"]; p["slow_strings"].chord("B2 F#3 B3 D4", g, 1.0, 60).chord("A2 E3 A3 D4", g + 0.98, 1.05, 66); p["violins"].chord("A5", g + 0.2, 1.8, 36); p["bass"].note("B1", g, 0.95, 66).note("A1", g + 0.98, 1.0, 70)
    for t, hi, lo, v in ((SAYS[0], "G3 D4 G4 B4", "G1 D2 G2", 86), (SAYS[1], "A3 E4 A4 C#5", "A1 E2 A2", 100)): L = 0.86 if t == SAYS[0] else 0.34; p["choir"].chord(hi, t, L, v + 8); p["strings"].chord(hi, t, L, v); low(lo, t, L, v); p["timpani"].note(lo.split()[0].replace("1", "2"), t, 0.5, v); p["horns"].chord(" ".join(hi.split()[:3]), t, L, v)
    t = SAYS[2]; L = LEAVE - t; p["choir"].chord("D4 F#4 A4 D5 F#5", t, L, 122); p["strings"].chord("D3 A3 D4 F#4 A4 D5", t, L, 116); low("D1 D2 A2 D3", t, 2.2, 118); p["horns"].chord("A3 D4 F#4 A4", t, 2.2, 112); p["trumpet"].chord("D5 F#5", t, 1.5, 84); p["timpani"].note("D2", t, 1.6, 124); drum(t, 122); p["bells"].note("D4", t, 3.0, 92).note("A4", t, 3.0, 70); run(p["harp"], "D4 F#4 A4 D5 F#5 A5 D6 F#6", t, 0.045, 88, 0.8); p["bass"].note("D1", t, 3.0, 108)
    # 14 who wins: up and away
    z = M["end"]; p["tremolo"].chord("A4 D5 F#5", z + 0.2, LEAVE - z - 0.2, 74).swell(z + 0.2, LEAVE, 40, 124); bars = [("D3 A3 D4 F#4 A4 D5", "D2 A2", 0.0), ("G2 D3 B3 D4 G4", "G1 D2", 1.35), ("B2 F#3 D4 F#4 B4", "B1 F#2", 2.7), ("A2 E3 A3 D4 E4", "A1 E2", 4.05)]
    for i, (hi, lo, s5) in enumerate(bars): L = 1.38 if i < 3 else DUR - LEAVE - 4.05 + 0.3; p["strings"].chord(hi, LEAVE + s5, L, 98 - 3 * i); low(lo, LEAVE + s5, min(L, 1.3), 88 - 5 * i); p["choir"].chord(" ".join(hi.split()[-3:]), LEAVE + s5, L, 96 - 3 * i); p["bass"].note(lo.split()[0], LEAVE + s5, L, 94); drum(LEAVE + s5, 106 - 6 * i)
    p["horns"].line([("A3", LEAVE), ("D4", LEAVE + 0.45), ("F#4", LEAVE + 0.9), ("G4", LEAVE + 1.35), ("B4", LEAVE + 2.0), ("A4", LEAVE + 2.7), ("F#4", LEAVE + 3.4), ("E4", LEAVE + 4.05), (None, LEAVE + 5.2)], 104); p["violins"].line([("D5", LEAVE + 0.9), ("B5", LEAVE + 1.35), ("D6", LEAVE + 2.0), ("F#5", LEAVE + 2.7), ("A5", LEAVE + 3.4), ("E5", LEAVE + 4.05), (None, DUR + 0.2)], 60); p["timpani"].note("D2", LEAVE, 1.2, 116); p["bells"].note("D4", LEAVE, 2.5, 84)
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
    dry, hall, velvet = buf(), buf(), buf(); held = np.maximum.reduce([window(6.6, 7.55, 0.15, 0.15), window(28.55, 30.0, 0.25, 0.25), window(33.9, 38.0, 0.25, 0.3), window(47.95, 53.0, 0.12, 0.3), window(LEAVE, DUR, 0.2, 0.2)])[:, None]
    for k, x in s.items():
        pan, g = seat[k]; y = np.zeros_like(dry); y[: len(x)] = spread(x, pan)[: len(dry)] * g
        if k in ("violins", "strings", "tremolo", "choir"): y = highpass(y, 120)
        far = 0.30 if k in ("taiko", "timpani", "bass", "tuba", "pizz", "frame") else 0.52
        if k in ("horns", "trombones", "tuba", "trumpet"): velvet += mellow(y) * held; y = y * (1 - held)      # long notes on headphones: less edge, more room
        if k in ("strings", "violins", "choir"): y = y - 0.34 * sosfiltfilt(butter(2, [1900, 4600], "band", fs=SR, output="sos"), y, axis=0) * held; velvet += lowpass(y, 2600) * held * 0.10
        dry += y * (1 - far); hall += y * far
    deep = buf()                                                           # our own big drum doubles the orchestra's
    for t, v in [(0, 1.1), (1.86, 0.7), (FALLS + 0.05, 1.45), (TOWNS[-1] + 0.05, 1.1), (M["why"] + 0.75, 0.7), (12.25, 0.7), (M["armies"], 0.9)] + [(t, 1.1 + 0.15 * i) for i, t in enumerate(ARMIES)] + [(M["battle"], 1.5), (M["battle"] + 0.94, 1.0), (M["battle"] + 1.88, 1.2), (M["world"] + 3.4, 1.0), (28.62, 0.7), (SAYS[0], 0.6), (SAYS[1], 0.8), (SAYS[2], 1.4), (LEAVE, 1.3)]: place(deep, taiko(1.0), t, v)
    for a, b in ((M["dig"] + 0.2, HIT - 0.5), (M["words"] + 0.2, SAYS[0] - 0.4)):                         # a heartbeat under the quiet parts
        t = a
        while t < b: place(deep, djembe("bass"), t, 0.45); place(deep, djembe("bass"), t + 0.24, 0.28); t += 1.0
    for t, L, v in ((0.0, 2.2, 0.55), (FALLS + 0.05, 1.4, 0.85), (ARMIES[0], 0.7, 0.45), (ARMIES[1], 0.7, 0.45), (ARMIES[2], 0.6, 0.5), (M["battle"], 1.4, 0.7), (M["world"] + 3.4, 1.2, 0.6)):     # the sound of something enormous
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


def effects():
    fx = buf(); add = lambda x, t, g, pan=0.0: place(fx, x, max(0, t), g, pan)
    # 1 the fall
    add(sound("boom-1"), 0, 0.8); add(swish(3.0, 130, 3400, 0.93), 0.05, 1.05); add(sound("flight-2"), 0.2, 0.55); add(sound("boom-3"), 1.84, 0.45); add(bed("deep-rumble", 3.1, 1.0, 0.1, 0.3), 0, 0.35)
    # 2 the hill: a held breath, then the front of it goes
    h = M["hill"]; add(bed("wind", M["why"] - h, 1.0, 0.3, 0.4), h, 0.34); add(burst(0.5, 70, 700, 10), h, 0.5)
    for t, g in ((FALLS - 0.45, 0.4), (FALLS - 0.24, 0.6), (FALLS - 0.08, 0.8)): add(burst(0.22, 700, 6000, 30, 0.001), t, g * 0.6, rng.uniform(-0.5, 0.5)); add(burst(0.35, 60, 300, 12), t, g * 0.8)
    add(sound("boom-1"), FALLS, 1.0); add(burst(2.0, 80, 3200, 2.1), FALLS, 0.85); add(bed("deep-rumble", 2.6, 1.0, 0.05, 1.2), FALLS, 0.95); place(fx, rubble(FALLS, FALLS + 1.7, 230, 0.34), 0)
    for i, t in enumerate(TOWNS): add(swish(0.20, 380, 1900, 0.25), t - 0.02, 0.26, (-0.5, 0.5, -0.2, 0.3)[i % 4]); add(burst(0.10, 140, 1200, 34), t, 0.20)
    add(fire(M["why"] - M["count"], 3) * env(int((M["why"] - M["count"]) * SR), 1.6, 0.3), M["count"], 0.18)
    # 3 up
    w = M["why"]; add(swish(1.5, 5200, 180, 0.12), w - 0.05, 0.95); add(sound("flight-4"), w, 0.5); add(sound("boom-3"), w + 0.75, 0.35)
    # 4 sea, desert, road
    s = M["sides"]; sea = np.stack([lowpass(rng.standard_normal(int(1.7 * SR)), 900) for _ in range(2)], 1); t = secs(1.7); add(sea * (np.sin(np.pi * np.clip(t / 1.7, 0, 1)) ** 1.3)[:, None], s + 0.02, 0.75); add(bed("wind", 1.7, 1.0, 0.4, 0.5), s + 1.35, 0.60); add(swish(1.3, 260, 3200, 0.8, (-0.6, 0.2)), 12.2, 0.55); add(swish(1.2, 180, 2400, 0.90), M["armies"] - 1.15, 0.65)
    # 5 the armies march in
    a = M["armies"]
    for k in range(5): place(fx, steps(a + 0.04 * k, M["battle"] - 0.05, 0.2355, 0.15, (-0.8 + 0.4 * k, 0.8 - 0.4 * k)), 0)
    add(fire(M["battle"] - a, 5), a, 0.18); place(fx, snare(17.42, 18.02, 0.059, 0.09), 0)
    for i, t in enumerate(ARMIES): add(swish(0.62, 160, 1900, 0.62, ((-0.8, 0), (0.0, 0.0), (0.8, 0))[i]), (15.52, 16.40, 17.44)[i], 0.55); add(sound(("boom-1", "boom-2", "boom-1")[i]), t - 0.02, 0.75); add(burst(1.0, 300, 6000, 4.5), t, 0.30)
    # 6 the charge
    b, e = M["battle"], M["world"]; add(crowd(e - b + 0.05, 1), b - 0.05, 1.05); add(sound("boom-2"), b - 0.02, 0.9); add(bed("deep-rumble", e - b, 1.0, 0.1, 0.1), b, 0.85)
    for k in range(9): place(fx, steps(b + 0.021 * k, e - 0.22, 0.17, 0.17, (-0.9 + 0.22 * k, 0.9 - 0.22 * k)), 0)
    for _ in range(70): t = b + (e - b - 0.3) * rng.random(); add(np.stack([ting(0.35, rng.uniform(1700, 4200))] * 2, 1) * 0.4, t, 0.05 + 0.05 * rng.random(), rng.uniform(-0.9, 0.9))
    add(swish(1.3, 140, 1500, 0.95), e - 1.45, 1.0)
    # 7 the world: one deep note after the noise, then lines of light
    x = secs(2.4); add(np.sin(2 * np.pi * (88 * np.exp(-x * 2.2) + 29) * x) * np.exp(-x * 1.5), e - 0.02, 0.95)
    for i in range(26): t = e + 0.3 + 2.6 * rng.random(); add(swish(0.95, 420, 4200, 0.88, (rng.uniform(-0.95, 0.95), 0)), t, 0.20)
    add(lowpass(sound("rise"), 3000), M["up"] - 1.05, 0.55); add(swish(1.4, 130, 1500, 0.95), M["up"] - 1.52, 0.9)
    # 8-9 morning, a valley, a boy
    y = M["up"]; add(bed("wind", M["dig"] - y - 0.9, 1.0, 1.0, 1.0), y + 0.85, 0.28); add(sound("flight-1"), y + 0.85, 0.5); birds = buf()
    for _ in range(26):
        t = y + 0.6 + (M["dig"] - y - 1.2) * rng.random(); f = rng.uniform(2600, 4300); d = rng.uniform(0.05, 0.11)
        for k in range(rng.integers(2, 6)): q = secs(d); place(birds, np.sin(2 * np.pi * np.cumsum(f * (1 + 0.16 * np.sin(np.pi * q / d) * (-1) ** k)) / SR) * np.sin(np.pi * q / d) ** 2, t + k * d * 1.35, 0.022, rng.uniform(-0.9, 0.9))
    fx += reverb(birds, 1.6, 0.4)
    # 10 the torches go out
    q0 = M["prince"]; add(fire(3.4, 9) * env(int(3.4 * SR), 0.2, 2.8), q0, 0.24)
    for _ in range(34): add(burst(0.16, 900, 3600, 26, 0.02), q0 + 0.7 + 2.3 * rng.random(), 0.07, rng.uniform(-0.8, 0.8))
    # 11 the dig
    d = M["dig"]; add(burst(0.45, 180, 2600, 10, 0.02), HIT - 1.75, 0.55, 0.1); add(burst(0.6, 500, 3800, 6, 0.05), HIT - 1.35, 0.28, -0.2); add(swish(0.38, 260, 2000, 0.9), HIT - 0.38, 0.40)
    add(reverb(np.stack([clang()] * 2, 1), 1.6, 0.35), HIT, 0.34); add(burst(0.5, 60, 900, 9), HIT, 1.0); add(sound("boom-3"), HIT - 0.01, 0.5); add(burst(1.3, 500, 5200, 2.6, 0.10), HIT + 0.10, 0.34)
    for _ in range(120): t = HIT + 0.1 + 1.4 * rng.random() ** 1.3; add(burst(0.04, 1500, 7000, 95), t, 0.10 * rng.random(), rng.uniform(-0.8, 0.8))
    # 12-13 among the stones, and the words
    add(sound("bloom-major"), M["fish"] - 0.03, 0.26); add(swish(1.6, 200, 1500, 0.5, (0.5, -0.5)), M["fish"] + 0.4, 0.22); add(swish(1.1, 220, 2600, 0.6), M["words"] - 0.5, 0.35)
    for i, t in enumerate(SAYS): add(burst(1.4, 2600, 12000, 2.4, 0.01), t, 0.10 + 0.05 * i); add(sound("bloom-major"), t - 0.02, 0.14 + 0.08 * i)
    add(sound("finale-hit"), SAYS[2] - 0.02, 0.55)
    # 14 up and away
    add(swish(1.5, 160, 2900, 0.94), LEAVE - 1.45, 0.75); add(sound("boom-1"), LEAVE - 0.02, 0.85); add(burst(2.4, 2000, 7000, 1.8), LEAVE, 0.12); add(swish(4.2, 3600, 140, 0.10), LEAVE, 0.75); add(sound("flight-2"), LEAVE + 0.5, 0.40); return 0.62 * fx + 0.38 * lowpass(fx, 4200)      # the top rounded off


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


def main():
    voice, _ = sf.read(ROOT / "public" / "audio" / "voice.wav"); score, fx = music()[:N], effects()[:N]; score = highpass(score, 30); fx = highpass(fx, 28); voice = voice * 1.42
    score *= SCORE_LEVEL; fx *= 0.60; hush = 1 - 0.93 * np.maximum(window(M["world"] - 0.19, M["world"] - 0.04, 0.03, 0.02), window(M["up"] - 0.15, M["up"] + 0.12, 0.05, 0.2))[:N, None]; score *= hush; fx *= hush        # two held breaths
    both = make_room(voice, score + fx); parts = {"bed": both, "voice": np.stack([voice] * 2, 1)}
    mix = np.tanh(sum(parts.values()) * 0.92); t = np.arange(N) / SR; mix *= (0.5 + 0.5 * np.cos(np.pi * np.clip((t - (DUR - 1.35)) / 1.28, 0, 1)))[:, None] * np.clip(t / 0.004, 0, 1)[:, None]      # the last chord fades, and the film can start again
    mix *= MIX_LEVEL; assert np.abs(mix).max() < 0.95, np.abs(mix).max(); sf.write(ROOT / "public" / "audio" / "mix.wav", mix, SR, subtype="PCM_16")
    if "--parts" in sys.argv:
        for k, v in parts.items(): sf.write(ROOT / "out" / f"{k}.wav", v, SR, subtype="FLOAT")
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9); cuts = sorted(M.values()) + [DUR]; names = {v: k for k, v in M.items()}
    for a, b in zip(cuts, cuts[1:]):
        s = slice(int(a * SR), int(b * SR)); print(f"{names.get(a, 'start'):8s}{a:5.1f}  " + "  ".join(f"{k} {db(v[s]):6.1f}" for k, v in parts.items()) + f"  mix {db(mix[s]):6.1f}")


if __name__ == "__main__":
    main()
