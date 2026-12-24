"""The whole soundtrack on the clock in src/score.json: orchestra, drums, effects, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

Two themes: the king's, on a Middle-Eastern scale (D Eb F# G A), and Paul's, in plain D major, which only arrives when his name does.
"""
import json
import pathlib
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import soundfile as sf
from instruments import SR, bandpass, bell, djembe, env, frame_drum, highpass, hz, lowpass, note, noise_riser, place, reverb, rng, taiko
from orchestra import Part
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfilt, sosfiltfilt

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCORE = json.loads((ROOT / "src" / "score.json").read_text())
M, DUR = SCORE["marks"], SCORE["duration"]
N = int(DUR * SR)
ROWS = [M["dive"] + 0.20 + i * 0.20 for i in range(6)]
BREAK = M["carve"] + 1.62
WORDS = [M["verse"] + x for x in (0.15, 0.55, 0.95, 1.72, 2.10)]
GATES = [M["city"] + 0.16 + i * 0.19 for i in range(7)]
PULLS = [M["basket"] + 0.25 + i * 0.56 for i in range(12)]
SENT = [M["letters"] + 0.75 + i * 0.155 for i in range(13)]
LAND = M["coin"] + 0.92
SCORE_LEVEL, MIX_LEVEL = 0.5345515490591264, 0.9777126276522292  # set once, on the approved mix: a fix in one place must not move the rest
soft = np.random.default_rng(41)  # its own dice, so a change to one sound never re-rolls the noise in all the others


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
    p = {k: Part(k) for k in ("strings", "tremolo", "cello", "bass", "pizz", "horns", "trombones", "tuba", "choir", "oohs", "reed", "flute", "harp", "oud", "timpani", "taiko", "bells", "glock", "violins", "slow_strings")}
    low = lambda names, a, d, v=100: (p["trombones"].chord(names, a, d, v), p["tuba"].note(names.split()[0], a, d, v))
    drum = lambda t, v=110, k="D2": (p["taiko"].note(k, t, 0.5, v), p["taiko"].note("A1", t, 0.5, v * 0.8))
    # 1 out of the slit, over, and down
    low("D2 D3", 0.0, 1.9, 104); p["bass"].note("D1", 0, 2.0, 110); p["tremolo"].chord("D4 F4 A4", 0, 2.05, 92).swell(0, 2.05, 50, 127); p["strings"].chord("D4 F4 A4 D5", 0.35, 1.7, 80)
    for i, t in enumerate((0, 0.5, 0.92, 1.24, 1.48, 1.66, 1.80, 1.92)):
        drum(t, 88 + 5 * i)
    # 2 twelve: a hit for every pair of lamps
    for i, (t, k) in enumerate(zip(ROWS, "D2 D2 F2 G2 A2 D3".split())):
        drum(t, 92 + 6 * i); p["timpani"].note(k, t, 0.5, 100); p["pizz"].note(k.replace("2", "3").replace("D3", "D3"), t, 0.3, 90)
    p["bass"].note("D1", M["dive"], 2.5, 96); p["oohs"].chord("D4 Eb4", 3.3, 1.3, 64).swell(3.3, 4.6, 40, 110); p["tremolo"].chord("A3 Eb4", 3.4, 1.2, 70)
    # 3 the cup
    for t, k in ((4.72, "A4"), (5.12, "D5"), (5.52, "F5"), (5.92, "E5"), (6.32, "C#5")):
        p["harp"].note(k, t, 1.4, 78)
    p["oohs"].note("D5", 4.7, 1.9, 56); p["cello"].chord("D2 A2", M["cup"], 2.1, 70)
    # 4 the monument stands up
    g = M["grail"]; p["strings"].chord("Bb2 F3 Bb3 D4 F4", g + 0.15, 1.0, 92).chord("C3 G3 C4 E4 G4", g + 1.1, 0.75, 98).chord("D3 A3 D4 F#4 A4 D5", g + 1.85, 1.1, 108); p["horns"].line([("D4", g + 0.35), ("F4", g + 0.75), ("G4", g + 1.1), ("C5", g + 1.45), ("A4", g + 1.85), (None, g + 2.95)], 112)
    low("Bb1 F2", g + 0.15, 0.95, 84); low("C2 G2", g + 1.1, 0.75, 92); low("D2 A2", g + 1.85, 1.0, 104); p["choir"].chord("D4 F#4 A4", g + 1.85, 1.1, 84)
    for t in (g + 0.15, g + 0.62, g + 1.1, g + 1.47, g + 1.85, g + 2.2, g + 2.55):
        drum(t, 96)
    # 5 up the blank wall, then it breaks
    c = M["carve"]; t = c
    while t < BREAK - 0.1:
        p["cello"].note("D2", t, 0.09, 78 + 26 * (t - c)); p["bass"].note("D1", t, 0.09, 70 + 26 * (t - c)); t += 0.115
    p["tremolo"].chord("Eb4 A4", c + 0.3, BREAK - c - 0.3, 84).swell(c, BREAK, 30, 127)
    low("D1 D2 A2", BREAK, 0.8, 127); p["timpani"].note("D2", BREAK, 1.0, 127)
    for i, (k, d) in enumerate((("D2 D3", 0.0), ("C2 C3", 0.60), ("Bb1 Bb2", 1.18), ("A1 A2", 1.74))):
        low(k, BREAK + d, 0.55, 118); p["horns"].note(k.split()[1].replace("2", "4").replace("3", "4"), BREAK + d, 0.55, 112)
    t, i = BREAK, 0
    while t < BREAK + 2.35:
        drum(t, 118 if i % 3 == 0 else 84, "D2" if i % 3 else "G1"); t += 0.115; i += 1
    r = BREAK + 2.38; p["strings"].chord("D3 A3 D4 F#4 A4 D5", r, 0.95, 112); p["choir"].chord("D4 F#4 A4 D5", r, 0.95, 108); low("D2 A2 D3", r, 0.9, 116); p["horns"].chord("A3 D4 F#4", r, 0.9, 112); drum(r, 125)
    # 6 from space into the crack
    o, run, rv = M["map"], M["run"], M["reveal"]; p["choir"].chord("D4 A4", o + 0.05, 2.1, 70); p["strings"].chord("D3 A3 D4", o, 2.2, 78).swell(o, run, 60, 120)
    t, i = o + 0.35, 0
    while t < run - 0.05:
        p["violins"].note(("D4", "F4", "A4", "D5", "A4", "F4")[i % 6], t, 0.10, 78 + 14 * (t - o)); t += 0.119; i += 1
    t, i = run, 0
    while t < rv - 0.12:
        k = ("D4", "D4", "Eb4", "D4", "F#4", "D4", "Eb4", "D4", "G4", "D4", "F#4", "D4", "Eb4", "D4", "D4", "Eb4")[i % 16]; p["violins"].note(k, t, 0.075, 106); p["cello"].note(k.replace("4", "3"), t, 0.075, 104); p["pizz"].note(k.replace("4", "3"), t, 0.075, 84)
        if i % 4 == 0: drum(t, 120)
        elif i % 4 in (2, 3): drum(t, 84, "G2")
        t += 0.0893; i += 1
    for d, k in ((0.0, "D2 D3"), (0.72, "Eb2 Eb3"), (1.43, "D2 D3"), (2.14, "F#2 F#3")):
        low(k, run + d, 0.36, 118); p["horns"].note(k.split()[1], run + d, 0.36, 112)
    p["choir"].chord("D4 F4 Bb4 D5", rv, 2.1, 96); p["strings"].chord("Bb2 F3 Bb3 D4 F4", rv, 2.1, 84); p["harp"].line([(k, rv + 0.05 + 0.055 * j) for j, k in enumerate("Bb3 D4 F4 Bb4 D5 F5 Bb5 D6".split())] + [(None, rv + 1.2)], 84); p["horns"].line([("F4", rv + 0.7), ("D4", rv + 1.25), ("C4", rv + 1.65), (None, rv + 2.05)], 78); p["bass"].note("Bb1", rv, 2.0, 104)
    # 7 the coin: the king's theme, alone on an oud
    k0 = M["coin"]; p["violins"].chord("A5", k0, 3.3, 34); p["cello"].chord("D2 A2", LAND, 2.5, 70); p["bass"].note("D1", LAND, 2.4, 84)
    p["oud"].line([("D4", LAND + 0.06), ("Eb4", LAND + 0.36), ("F#4", LAND + 0.56), ("G4", LAND + 0.86), ("F#4", LAND + 1.06), ("Eb4", LAND + 1.26), ("D4", LAND + 1.50), ("A3", LAND + 1.95), ("D4", LAND + 2.15), (None, LAND + 2.9)], 122); p["timpani"].note("D2", 23.30, 1.2, 84)
    # 8 the verse, and his name
    for i, (t, k) in enumerate(zip(WORDS[:3], ("D2 D3", "Eb2 Eb3", "F#2 F#3"))):
        low(k, t, 0.34, 104 + 6 * i); drum(t, 108 + 4 * i); p["strings"].chord(k.replace("2", "3").replace("3 ", "3 ") , t, 0.34, 84)
    p["tremolo"].chord("A4 C#5 E5", WORDS[2] + 0.25, WORDS[3] - WORDS[2] - 0.27, 92).swell(WORDS[2] + 0.2, WORDS[3], 50, 127)
    w = WORDS[3]; low("D1 D2 A2 D3", w, 2.3, 127); p["choir"].chord("D4 A4 D5 F#5", w, 2.7, 122); p["strings"].chord("D3 A3 D4 F#4 A4 D5", w, 2.7, 118); p["timpani"].note("D2", w, 1.4, 127); drum(w, 127); drum(w + 0.02, 127, "A1"); p["bells"].note("D4", w, 3.0, 96); drum(WORDS[4], 112)
    p["horns"].line([("D4", w + 0.55), ("Eb4", w + 0.95), ("F#4", w + 1.2), ("G4", w + 1.55), ("A4", w + 1.85), (None, w + 2.75)], 122)
    # 9 the night march
    a, b, beat = M["north"], M["city"], 0.4182; t, i = a, 0
    while t < b - 0.04:
        s = i % 8; g = 78 + 34 * (t - a) / (b - a)
        if s in (0, 3, 6): drum(t, g + 20)
        elif s in (2, 5, 7): drum(t, g - 10, "G2")
        if s % 2 == 0: low(("D2 D3", "D2 D3", "Eb2 Eb3", "D2 D3")[(i // 2) % 4], t, 0.17, g + 8); p["cello"].note(("D3", "D3", "Eb3", "D3")[(i // 2) % 4], t, 0.16, g + 10)
        p["violins"].note(("D4", "Eb4", "F#4", "G4", "F#4", "Eb4", "D4", "C#4")[s], t, 0.10, g + 6); t += beat / 2; i += 1
    p["horns"].line([("A3", a + 0.85), ("D4", a + 1.25), (None, a + 2.05)], 118).line([("A3", a + 2.5), ("D4", a + 2.9), ("Eb4", a + 3.35), ("F#4", a + 3.75), (None, a + 4.5)], 122); p["choir"].chord("D4 A4", a + 2.5, 2.05, 92).swell(a + 2.5, b, 60, 125)
    # 10 seven gates, then day and night
    for i, (t, k) in enumerate(zip(GATES, "D3 F3 G3 A3 Bb3 C4 D4".split())):
        drum(t, 100 + 4 * i); p["trombones"].note(k, t, 0.17, 106); p["horns"].note(k, t, 0.17, 100); p["timpani"].note("D2", t, 0.3, 96)
    q = M["gate"]; low("D2 D3", q, 0.6, 112); drum(q, 118); p["tremolo"].chord("D4 Eb4 A4", q + 0.2, 2.3, 84).swell(q + 0.2, q + 1.3, 40, 122).swell(q + 1.3, q + 2.5, 122, 30); p["horns"].line([("D4", q + 0.45), ("G4", q + 0.9), ("F#4", q + 1.35), ("Eb4", q + 1.7), ("D4", q + 2.0), (None, q + 2.6)], 96)
    # 11 one window
    v = M["window"]; p["bass"].note("D1", v, 4.3, 66); p["cello"].chord("D2 A2", v, 4.2, 52); p["reed"].line([("A4", v + 0.35), ("G4", v + 1.35), ("F4", v + 1.62), ("E4", v + 1.90), ("D4", v + 2.3), (None, v + 3.4)], 92); p["oohs"].chord("F4 Bb4", v + 3.0, 1.3, 62).swell(v + 3.0, v + 4.3, 40, 105)
    # 12 hand over hand
    for i, t in enumerate(PULLS):
        p["pizz"].note(("D3", "A3", "F3", "A3", "Bb2", "F3", "D3", "F3", "C3", "G3", "E3", "A2")[i], t, 0.3, 86); p["bass"].note(("D1", "D1", "D1", "D1", "Bb1", "Bb1", "Bb1", "Bb1", "C1", "C1", "A1", "A1")[i], t, 0.42, 82)
    m = M["moon"]; p["choir"].chord("D4 F4 Bb4", m, 1.1, 84).chord("C4 F4 A4", m + 1.1, 1.1, 88); p["strings"].chord("Bb2 F3 D4 F4 Bb4", m, 1.1, 78).chord("F2 C3 C4 F4 A4", m + 1.1, 1.1, 84); p["violins"].line([("D5", m), ("F5", m + 0.55), ("A5", m + 1.1), (None, m + 2.2)], 70)
    d = M["down"]; p["strings"].chord("C3 G3 C4 E4 G4", d, 0.8, 84).chord("A2 E3 A3 D4 E4", d + 0.8, 0.6, 90); name = 48.98; p["strings"].chord("D3 A3 D4 F#4 A4 D5", name, 1.0, 104); p["horns"].chord("A3 D4 F#4", name, 1.0, 100); p["choir"].chord("D4 F#4 A4 D5", name, 1.0, 96); low("D2 A2", name, 0.9, 92); drum(name, 104); p["harp"].line([(k, name + 0.045 * j) for j, k in enumerate("D4 F#4 A4 D5 F#5 A5 D6".split())] + [(None, name + 1)], 84)
    # 13 the letters: his theme
    e = M["letters"]; bars = [("D3 A3 D4 F#4 A4", "D2 A2", 0.0), ("G2 D3 B3 D4 G4", "G1 D2", 1.12), ("A2 E3 C#4 E4 A4", "A1 E2", 2.24), ("D3 A3 D4 F#4 A4 D5", "D2 A2", 3.36)]
    for i, (hi, lo, s) in enumerate(bars):
        L = 1.12 if i < 3 else 1.05; p["strings"].chord(hi, e + s, L, 104 + 4 * i); low(lo, e + s, L * 0.95, 84 + 8 * i); p["choir"].chord(" ".join(hi.split()[-3:]), e + s, L, 84 + 8 * i); drum(e + s, 100 + 6 * i); drum(e + s + 0.56, 88 + 5 * i); drum(e + s + 0.84, 80 + 5 * i)
    p["horns"].line([("A4", e), ("F#4", e + 0.56), ("G4", e + 1.12), ("B4", e + 1.68), ("A4", e + 2.24), ("C#5", e + 2.80), ("D5", e + 3.36), (None, e + 4.45)], 108); p["violins"].line([("F#5", e), ("A5", e + 0.56), ("B5", e + 1.12), ("D6", e + 1.68), ("C#6", e + 2.24), ("E6", e + 2.80), ("D6", e + 3.36), (None, e + 4.45)], 86)
    for t, k in zip(SENT, "D4 E4 F#4 A4 B4 D5 E5 F#5 A5 B5 D6 E6 F#6".split()):
        p["glock"].note(k, t + 0.75, 1.0, 92); p["harp"].note(k, t, 0.6, 72)
    # 14 the king again, slower, with nobody left to hear it
    z = M["king"]; p["bass"].note("D1", z, 2.0, 84); p["cello"].chord("D2 A2 F3", z, 1.9, 74).chord("Bb1 F2 D3", z + 1.95, 1.4, 74).chord("G1 D2 Bb2", z + 3.35, 1.05, 74).chord("A1 E2 A2", z + 4.38, 1.6, 78); p["horns"].line([("D4", z + 0.2), ("Eb4", z + 0.8), ("F#4", z + 1.15), ("G4", z + 1.65), ("F4", z + 2.25), ("D4", z + 2.8), ("Bb3", z + 3.4), (None, z + 4.3)], 84); p["oohs"].chord("A3 E4 A4", z + 4.38, 1.7, 72); low("A1 A2", z + 4.38, 0.9, 74); drum(z + 4.38, 104); p["oud"].line([("A3", z + 4.75), ("Bb3", z + 5.05), ("A3", z + 5.3), (None, z + 6.1)], 96)
    # 15 your turn
    y = M["ask"]; p["bass"].note("D1", y, 3.0, 70); p["harp"].line([("D5", y + 0.45), ("A4", y + 0.95), ("F5", y + 1.45), ("E5", y + 2.0), ("A4", y + 2.5), (None, y + 3.4)], 66); p["oohs"].chord("D4 E4 A4", y + 0.6, 2.7, 46).swell(y + 0.6, DUR, 50, 110); p["cello"].chord("D2 A2", y + 0.15, 3.6, 84).chord("D3", y + 0.95, 2.8, 70); p["slow_strings"].chord("D3 A3 E4", y + 1.15, 2.6, 62)
    with ThreadPoolExecutor(4) as ex:
        out = dict(zip(p, ex.map(lambda q: q.play(DUR + 6), p.values())))
    return out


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
    s = orchestra(); seat = dict(strings=(-0.15, 1.25), tremolo=(0.2, 1.1), cello=(0.35, 1.5), bass=(0.3, 2.6), pizz=(0.1, 0.95), horns=(-0.35, 1.25), trombones=(0.3, 1.25), tuba=(0.15, 1.7), choir=(0, 1.55), oohs=(0, 1.0), reed=(-0.1, 2.6), flute=(0, 1), harp=(-0.4, 1.15), oud=(0.15, 2.7), timpani=(0.05, 2.4), taiko=(0, 2.3), bells=(0.2, 1.1), glock=(0.3, 1.0), violins=(-0.3, 1.5), slow_strings=(-0.1, 1.5))
    dry, hall = buf(), buf(); held = np.maximum(window(26.98, 29.45, 0.22, 0.20), window(52.75, 54.42, 0.30, 0.15))[:, None]; velvet = buf()
    for k, x in s.items():
        pan, g = seat[k]; y = np.zeros_like(dry); y[: len(x)] = spread(x, pan)[: len(dry)] * g
        if k in ("violins", "strings", "tremolo", "choir"): y = highpass(y, 120)
        far = 0.30 if k in ("taiko", "timpani", "bass", "tuba", "pizz") else 0.52; 
        if k in ("horns", "trombones", "tuba"):  # long notes on headphones: less edge, more room
            w = mellow(y); velvet += w * held; y = y * (1 - held)
        if k in ("strings", "violins", "choir"):  # the strings and voices holding the same chord: a lighter touch of the same
            y = y - 0.34 * sosfiltfilt(butter(2, [1900, 4600], "band", fs=SR, output="sos"), y, axis=0) * held; velvet += lowpass(y, 2600) * held * 0.10
        dry += y * (1 - far); hall += y * far
    deep = buf()                                                           # our own big drum doubles the orchestra's
    for t, v in [(0, 1.0), (M["dive"], 1.1)] + [(t, 0.6 + 0.07 * i) for i, t in enumerate(ROWS)] + [(BREAK, 1.35), (BREAK + 0.60, 0.8), (BREAK + 1.18, 0.8), (BREAK + 1.74, 0.85), (BREAK + 2.38, 1.1), (M["run"], 1.0), (M["reveal"], 1.2), (LAND, 0.55)] + [(t, 0.8) for t in WORDS[:3]] + [(WORDS[3], 1.5), (WORDS[4], 0.8), (M["north"], 0.9), (M["city"], 1.0)] + [(t, 0.55) for t in GATES] + [(M["gate"], 0.9), (M["moon"], 0.8), (48.98, 0.8), (M["letters"], 0.9), (M["king"] + 4.38, 0.9)]:
        place(deep, taiko(1.0), t, v)
    # a heartbeat under the quiet parts
    for a, b in ((M["window"] + 0.4, M["moon"] - 0.2), (M["ask"] + 0.2, M["ask"] + 1.5)):
        t = a
        while t < b:
            place(deep, djembe("bass"), t, 0.50); place(deep, djembe("bass"), t + 0.24, 0.32); t += 1.12
    # braams: the sound of something enormous
    for t, L, v in ((0.0, 1.9, 0.5), (BREAK, 1.2, 0.8), (WORDS[3], 2.4, 1.0), (M["gate"], 1.1, 0.45), (M["king"] + 4.38, 1.6, 0.4)):
        x = secs(L); f = 36.71; b = sum(np.sign(np.sin(2 * np.pi * f * k * x * (1 + 0.002 * j))) / k ** 1.1 for k in (1, 2, 3) for j in (-1, 1)); b = lowpass(b, 900) * (0.35 + 0.65 * np.exp(-x * 2.2)) * env(len(x), 0.012, 0.6); b = np.tanh(b * 0.8)
        if t == WORDS[3]:  # the long one under his name belongs with the held brass
            h = np.clip((x - 0.26) / 0.22, 0, 1); place(velvet, lowpass(b * h, 640), t, 0.34 * 1.42); b = b * (1 - h)
        place(deep, b, t, 0.34 * v)
    return dry * 0.95 + reverb(hall, 3.4, 0.62) + reverb(deep, 1.8, 0.18) * 0.95 + velvet * 0.608 + big_room(velvet) * 0.252      # as loud as before, 3 dB more hall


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


def creak(d, f0):
    t = secs(d); rate = f0 * (1 + 0.5 * np.sin(np.pi * t / d)) * (1 + 0.05 * rng.standard_normal()); ph = np.cumsum(rate) / SR; clicks = np.diff(np.floor(ph), prepend=0); x = np.convolve(clicks, np.exp(-np.arange(700) / 130) * np.sin(np.arange(700) * 2 * np.pi * 620 / SR))[: len(t)]; return bandpass(x, 220, 2600) * np.sin(np.pi * t / d) ** 0.7


def in_the_air(x, wet=0.30, seconds=0.9, top=2300):
    """The same sound a few steps away: duller, with a little of the night round it."""
    n = int(seconds * SR); t = np.arange(n) / SR; ir = lowpass(soft.standard_normal((n, 2)) * np.exp(-t * 6.9 / seconds)[:, None], 3000); ir /= np.sqrt((ir**2).sum(0)); x = lowpass(np.concatenate([x, np.zeros(n)]), top); return np.stack([x * (1 - wet) + fftconvolve(x, ir[:, c])[: len(x)] * wet for c in range(2)], 1)


def deep_wind(a, b):
    """A great body of air squeezed between two walls: low, round, leaning from side to side with the bends."""
    out = buf(); t = secs(b - a); n = len(t); bend = np.sin(2 * np.pi * 0.72 * (t + a - M["run"])); gust = 0.62 + 0.38 * np.abs(np.sin(2 * np.pi * 1.44 * (t + a - M["run"]) / 2 + 0.4)); hum = np.zeros((n, 2)); steps_ = 40
    air = soft.standard_normal((n, 2)); body = bandpass(air, 75, 300)
    for k in range(steps_):  # the hollow note rises and falls as the walls close in
        i, j = k * n // steps_, (k + 1) * n // steps_; f = 330 + 130 * bend[i]; hum[i:j] = bandpass(air[max(0, i - 3000) : j], f * 0.72, f * 1.5)[-(j - i) :]
    hum = lowpass(hum, 900); x = (1.55 * body + 1.05 * hum) * gust[:, None] * np.stack([1 + 0.38 * bend, 1 - 0.38 * bend], 1) * env(n, 0.35, 0.40)[:, None] ** 1.3; place(out, x, a, 0.58); return out


def ting(d=1.6, f=3150):
    t = secs(d); return sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * q) for m, g, q in ((1, 1, 5), (1.51, 0.7, 6), (2.13, 0.55, 8), (2.87, 0.4, 11), (4.1, 0.2, 16)))


def steps(a, b, rate, gain, pan):
    out = buf(); t, i = a, 0
    while t < b:
        x = secs(0.16); k = bandpass(rng.standard_normal(len(x)), 350, 3200) * (np.exp(-x * 38) + 0.5 * np.exp(-((x - 0.07) / 0.018) ** 2)); place(out, k, t, gain * (0.8 + 0.4 * rng.random()), pan[0] + (pan[1] - pan[0]) * (t - a) / (b - a)); t += rate * (0.96 + 0.08 * rng.random()); i += 1
    return out


def night(d):
    t = secs(d); out = np.zeros((len(t), 2))
    for f, r, p, g in ((4350, 2.6, -0.6, 1.0), (4720, 3.1, 0.55, 0.8), (3980, 2.2, 0.1, 0.5)):
        trill = (np.sin(2 * np.pi * r * t + f) > 0.35) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * t)); c = np.sin(2 * np.pi * f * t) * lowpass(trill.astype(float), 60); out += np.stack([c * np.cos((p + 1) * np.pi / 4), c * np.sin((p + 1) * np.pi / 4)], 1) * g
    return out * env(len(t), 0.6, 0.6)[:, None]


def effects():
    fx = buf(); add = lambda x, t, g, pan=0.0: place(fx, x, max(0, t), g, pan)
    # 1-2 out, over, down, through
    add(swish(1.0, 300, 3400, 0.55, (-0.5, 0.3)), 0.0, 0.55); add(sound("wind", 0, 2.4), 0, 0.32); add(swish(0.95, 260, 5200, 0.93), M["dive"] - 0.90, 0.95); add(sound("boom-1"), M["dive"] - 0.02, 0.85); add(burst(1.6, 300, 5200, 3.2), M["dive"], 0.60)
    for _ in range(90):
        t = M["dive"] + 0.05 + 1.5 * rng.random() ** 1.6; add(burst(0.05, 1500, 7000, 90), t, 0.12 * rng.random(), rng.uniform(-0.8, 0.8))
    for i, t in enumerate(ROWS):
        add(burst(0.30, 120, 1400, 14), t, 0.34, (-0.5, 0.5)[i % 2]); add(swish(0.28, 300, 1800, 0.25), t - 0.02, 0.22, (0.5, -0.5)[i % 2])
    add(bed("deep-rumble", 2.4, 1.0, 0.05, 0.5), M["dive"], 0.40); add(swish(0.75, 200, 4600, 0.92), M["cup"] - 0.70, 0.75)
    # 3-4 the cup, then daylight
    add(reverb(np.stack([ting(1.8, 1870) * 0.5] * 2, 1), 2.4, 0.6), M["cup"] + 0.02, 0.10); add(swish(1.25, 160, 2600, 0.45), M["grail"] - 0.12, 0.80); add(bed("wind", 2.9, 1.0, 0.3, 0.5), M["grail"], 0.30)
    # 5 the wall, the cracks, the fall of rock
    add(swish(1.25, 240, 4200, 0.55, (0.3, -0.4)), M["carve"] - 0.08, 0.80)
    for t, g in ((BREAK - 0.52, 0.5), (BREAK - 0.30, 0.7), (BREAK - 0.13, 0.9)):
        add(burst(0.22, 700, 7000, 30, 0.001), t, g * 0.7, rng.uniform(-0.5, 0.5)); add(burst(0.35, 60, 300, 12), t, g * 0.8)
    add(sound("boom-1"), BREAK - 0.02, 1.0); add(burst(2.2, 90, 3800, 1.9), BREAK, 0.85); add(bed("deep-rumble", 3.5, 1.0, 0.05, 1.2), BREAK, 1.0); place(fx, rubble(BREAK, BREAK + 3.0, 330, 0.40), 0)
    for t in (BREAK + 0.75, BREAK + 1.35, BREAK + 1.95):
        add(swish(0.7, 160, 1500, 0.6, (rng.uniform(-0.9, -0.3), rng.uniform(0.3, 0.9))), t, 0.55)
    # 6 orbit, canyon, stillness
    add(sound("flight-2"), M["map"] - 0.1, 0.70); add(swish(2.3, 140, 5600, 0.97), M["map"], 1.0); add(sound("boom-3"), M["run"] - 0.02, 0.60); d = M["reveal"] - M["run"]; t = secs(d)
    rush = np.stack([bandpass(rng.standard_normal(len(t)), 220, 2600) for _ in range(2)], 1); s = np.sin(2 * np.pi * 0.72 * t); rush *= np.stack([0.65 + 0.35 * s, 0.65 - 0.35 * s], 1) * (0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 1.44 * t)))[:, None] * env(len(t), 0.12, 0.10)[:, None]; add(rush, M["run"], 0.62)
    for k in range(7):
        add(swish(0.36, 500, 4200, 0.5, ((-0.9, 0.2), (0.9, -0.2))[k % 2]), M["run"] + 0.16 + k * 0.36, 0.50)
    x = secs(1.6); add(np.sin(2 * np.pi * (95 * np.exp(-x * 2.4) + 30) * x) * np.exp(-x * 1.6), M["reveal"], 0.75); add(bed("wind", 2.1, 1.0, 0.5, 0.5), M["reveal"], 0.28)
    # 7 the coin
    d = LAND - M["coin"]; t = secs(d); spin = np.sin(2 * np.pi * 3150 * t) * 0.5 + np.sin(2 * np.pi * 4760 * t) * 0.35; add(spin * (0.5 + 0.5 * np.cos(2 * np.pi * 4.93 * t)) ** 3 * env(len(t), 0.05, 0.02), M["coin"], 0.10); add(swish(0.5, 900, 5200, 0.4), M["coin"], 0.25)
    add(reverb(np.stack([ting()] * 2, 1), 1.8, 0.35), LAND, 0.20); add(burst(0.28, 160, 2600, 18), LAND, 0.50); add(swish(0.5, 300, 5200, 0.9), M["verse"] - 0.63, 0.60)  # over before he says "Now"
    # 8 the words land
    for i, t in enumerate(WORDS):
        big = i == 3; add(swish(0.42 if big else 0.30, 200, 4800 if big else 3000, 0.9, ((-0.8, 0) if i % 2 else (0.8, 0)) if not big else (0, 0)), t - (0.38 if big else 0.40 if i == 0 else 0.25), 0.9 if big else 0.5); add(burst(0.5, 60, 900, 9), t, 0.9 if big else 0.45)
    add(sound("finale-hit"), WORDS[3] - 0.02, 0.85); add(sound("boom-1"), WORDS[3] - 0.02, 0.9); add(burst(2.6, 2200, 12000, 1.7), WORDS[3], 0.26); add(fire(4.5) * 1.0, M["verse"], 0.10); add(swish(0.8, 240, 4200, 0.9), M["north"] - 0.72, 0.8)
    # 9 an army on the road
    for k in range(5):
        place(fx, steps(M["north"] + 0.05 * k, M["city"] - 0.1, 0.4182 / 2, 0.16, (-0.8 + 0.4 * k, 0.8 - 0.4 * k)), 0)
    add(fire(4.6, 3), M["north"], 0.22); add(sound("flight-1"), M["north"] + 1.6, 0.45); add(sound("flight-4"), M["north"] + 3.0, 0.45); add(swish(0.7, 200, 4800, 0.93), M["city"] - 0.66, 0.85); add(sound("boom-2"), M["city"], 0.5)
    for i, t in enumerate(GATES):
        add(swish(0.42, 180, 1500, 0.18), t, 0.50, (-0.6, 0.6, -0.2, 0.4, -0.5, 0.1, 0.0)[i])
    # 10 the guard, day and night
    add(fire(2.7, 5), M["gate"], 0.34, -0.3); a, b = M["gate"] + 0.45, M["gate"] + 2.0; add(swish(1.6, 220, 2600, 0.5, (-0.8, 0.8)), a - 0.03, 0.70); t, step_ = a, 0.13
    while t < b:
        add(burst(0.03, 1800, 5200, 160, 0.0005), t, 0.34, 0.5 if int(t * 100) % 2 else -0.5); step_ = max(0.05, step_ * 0.94) if t < (a + b) / 2 else step_ * 1.08; t += step_
    # 11-12 night, the watch, the rope
    v = M["window"]; add(night(M["letters"] - v), v, 0.020); add(bed("wind", M["letters"] - v, 1.0, 0.8, 0.5), v, 0.26); place(fx, steps(v + 0.1, v + 3.0, 0.40, 0.30, (-0.1, -0.9)), 0); add(fire(2.6, 7), v, 0.26, -0.3); add(swish(2.2, 140, 900, 0.7), v + 1.7, 0.35)
    for i, t in enumerate(PULLS):
        rope, knock, answer = creak(0.34, 34 + 7 * (i % 3)), burst(0.10, 200, 1500, 40), creak(0.22, 60)
        if i == 2:  # this one used to land on the word "basket": it waits for "let him down", softer and further off
            add(in_the_air(rope), 45.96, 0.30 * 10 ** (-2.5 / 20), -0.25)
        elif not 2 < i < 6:  # and nothing else pulls while that line is spoken
            add(rope, t, 0.30, (-0.25, 0.2)[i % 2]); add(knock, t + 0.02, 0.10); add(answer, t + 0.20, 0.10, 0.4)
    place(fx, steps(M["basket"] + 0.1, M["moon"] - 0.1, 0.42, 0.16, (-0.2, 0.7)), 0); add(sound("bloom-major"), M["moon"] - 0.05, 0.22); touch = M["down"] + 2.04; add(burst(0.5, 70, 900, 11), touch, 0.75); add(burst(0.6, 1200, 6000, 7), touch, 0.16)
    # 13 letters fly, letters land
    for i, t in enumerate(SENT):
        add(swish(0.62, 500, 4600, 0.35, (0.1, (-0.7, 0.6, 0.3, -0.4)[i % 4])), t - 0.03, 0.34)
    add(swish(0.9, 160, 3000, 0.5), M["letters"] - 0.25, 0.65); add(burst(2.2, 3000, 12000, 1.9), M["letters"], 0.10)
    # 14 dust in an empty court
    z = M["king"]; add(bed("wind", M["ask"] - z, 1.0, 0.3, 0.8), z, 0.52); add(swish(0.7, 180, 2400, 0.35), z - 0.05, 0.5); add(sound("boom-3"), z + 4.38, 0.42)
    # 15 over the sill
    y = M["ask"]; add(night(DUR - y), y, 0.024); add(bed("wind", DUR - y, 1.0, 0.3, 0.3), y, 0.30); add(in_the_air(creak(0.62, 21), 0.42, 1.3, 1500), y + 2.20, 0.13, 0.15)  # one creak, then the night
    # the canyon: the hiss rolled off, the weight kept
    c = window(16.66, 19.36, 0.12, 0.22)[:, None]; return fx * (1 - c) + (lowpass(fx, 2200) + 0.45 * lowpass(fx, 230)) * c + deep_wind(16.55, 19.62)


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
    score *= SCORE_LEVEL; fx *= 0.62; both = make_room(voice, score + fx)
    parts = {"bed": both, "voice": np.stack([voice] * 2, 1)}
    mix = np.tanh(sum(parts.values()) * 0.92); t = np.arange(N) / SR
    mix *= (0.5 + 0.5 * np.cos(np.pi * np.clip((t - (DUR - 1.55)) / 1.50, 0, 1)))[:, None]  # the night closes over it
    mix *= MIX_LEVEL; assert np.abs(mix).max() < 0.95; sf.write(ROOT / "public" / "audio" / "mix.wav", mix, SR, subtype="PCM_16")
    if "--parts" in sys.argv:
        for k, v in parts.items():
            sf.write(ROOT / "out" / f"{k}.wav", v, SR, subtype="FLOAT")
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9); cuts = sorted(M.values()) + [DUR]; names = {v: k for k, v in M.items()}
    for a, b in zip([0.0] + cuts, cuts):
        s = slice(int(a * SR), int(b * SR)); print(f"{names.get(a, 'start'):8s}{a:5.1f}  " + "  ".join(f"{k} {db(v[s]):6.1f}" for k, v in parts.items()) + f"  mix {db(mix[s]):6.1f}")


if __name__ == "__main__":
    main()
