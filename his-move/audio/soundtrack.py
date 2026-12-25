"""The whole soundtrack on the clock in src/score.json: orchestra, drums, effects, and the voice on top.

    build/lens sound audio/heard.json 0 0 0                # when every block turns, how near, on which side (lens/main.cpp)
    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

Four strange moves, four bell notes: A, D, F sharp, D. Nobody notices them while the story runs. When the four golden letters stand
up (the second and the fourth are the same letter, so the same note), they come back as one tune, and the choir takes them up.
The enemy plays in the old Persian way, with notes that lie between the keys of a piano; the other Player plays in D major.
Every click of stone is a real block of the picture, at the moment it lands.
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
HEARD = json.loads((ROOT / "audio" / "heard.json").read_text())
TRACK = ROOT / "audio" / "music" / "fitted.wav"
COMPOSED = TRACK.exists() and "--own-score" not in sys.argv
TRACK_LEVEL = 0.92
SCORE_LEVEL, FX_LEVEL, MIX_LEVEL = 0.52, 0.60, 0.95
soft = np.random.default_rng(41)


# ---------------------------------------------------------------- the same moments as in lens/play.h
ease = lambda x: x * x * (3 - 2 * x)
STEPS = [M["walk"] + n * (M["yod"] - M["walk"]) / 4 for n in (1, 2, 3, 4)]                                    # the queen
STOMPS = [M["four"] + 0.9 + n * (M["he2"] - M["four"] - 0.9) / 4 for n in (1, 2, 3, 4)]                       # the man with the dice
LETTERS = [M["name"] + n * 0.33 for n in range(4)]
HITS = [(1.290, 1.0, 0.25), (1.351, 0.9, -0.35), (2.376, 0.62, 0.05), (2.494, 0.30, 0.0), (2.733, 0.5, -0.5)]  # the dice


def lines_read():
    """When each of the 28 lines of the king's book has been read."""
    t = np.arange(0, 6, 0.002) + M["page"]; into = lambda a, b: np.clip((t - a) / (b - a), 0, 1); a, e = M["page"], M["jew"]
    p = 14 * into(a + 0.95, a + 2.05) + 13 * into(a + 2.12, e - 0.62) ** 0.85 + into(e - 0.60, e - 0.10); return [float(t[np.searchsorted(p, n + 0.02)]) for n in range(28)]


def clock_ticks():
    """When the sceptre passes an hour: twice round, slowly, then fast, then slowly."""
    a, b = M["two"] + 0.30, M["three"] - 0.10; t = np.linspace(a, b, 4000); turn = ease((t - a) / (b - a)) * 24; return [float(t[np.searchsorted(turn, n)]) for n in range(1, 24)]


def hooves():
    """Every landing of the nine knights, with how loud and where."""
    out = []; su = np.array([48.4, -77.7])
    for n, deg in enumerate((-100, -58, -20, 22, 62, 104, 150, 196, 232)):
        d = np.array([np.sin(np.radians(deg)), -np.cos(np.radians(deg))]); t0 = M["order"] + 0.30 + 0.05 * n
        for h in range(8):
            t = t0 + 0.60 * (h + 1)
            if t > M["else"] - 0.55: break
            p = su + d * (6 + 9.4 * (h + 1)); c = HEARD["cam"][int(t * 60)]; r = np.hypot(np.hypot(p[0] - c[0], p[1] - c[2]), c[1]); out.append((t, 1 / (1 + (r / 16) ** 2), float(np.clip((p[0] - c[0]) / 30, -0.8, 0.8))))
    return out


def titles():
    """When each stone of the titles turns over (src/Words.tsx)."""
    src = (ROOT / "src" / "Words.tsx").read_text(); out = []
    for line in re.findall(r"^  \{ from: .*$", src, re.M):
        start = float(re.search(r"from: ([-\d.]+)", line)[1])
        for row in re.findall(r"\{ text: \"([^\"]+)\"([^}]*)\}", line):
            at = re.search(r"\bat: ([-\d.]+)", row[1]); at = float(at[1]) if at else start; stones = [c for c in row[0] if c != " "]
            if at >= 0: out += [((LETTERS[i] if "each" in row[1] else at + i * 0.028) + 0.20, i / max(1, len(stones) - 1) - 0.5) for i in range(len(stones))]
    return out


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
    p = {k: Part(k) for k in ("strings", "tremolo", "cello", "bass", "pizz", "horns", "trombones", "tuba", "trumpet", "choir", "oohs", "reed", "flute", "harp", "timpani", "taiko", "bells", "glock", "celesta", "violins", "slow_strings", "vibes", "santur", "ney", "sorna", "marimba")}
    p["frame"] = Part("melodic_tom"); p["santur_k"], p["sorna_k"] = Part("santur", -50), Part("sorna", -50)          # the notes between the keys: E and B, half a step and a half
    low = lambda names, a, d, v=100: (p["trombones"].chord(names, a, d, v), p["tuba"].note(names.split()[0], a, d, v))
    drum = lambda t, v=110, k="D2": (p["taiko"].note(k, t, 0.5, v), p["taiko"].note("A1", t, 0.5, v * 0.8))
    run = lambda part, names, a, step, v=84, last=0.6: part.line([(k, a + step * j) for j, k in enumerate(names.split())] + [(None, a + step * len(names.split()) + last)], v)
    def persian(tune, end, v=100, who="santur"):            # K after a note: a koron, a quarter tone lower
        for (n, a), (_, b) in zip(tune, tune[1:] + [(None, end)]):
            if n: (p[who + "_k"] if n.endswith("K") else p[who]).note(n.rstrip("K"), a, b - a, v)
    def bell(name, t, v=96):                                # the other Player's note
        up = name[:-1] + str(int(name[-1]) + 1); p["bells"].note(name, t, 2.4, v); p["vibes"].note(name, t, 2.4, v * 0.9); p["glock"].note(up, t + 0.01, 1.6, v * 0.62); p["celesta"].note(up, t, 1.4, v * 0.7)
    def drive(a, b, step, cello, violins, v0, v1, beat=8):   # quick notes and drums
        t, i = a, 0
        while t < b - 0.04:
            g = v0 + (v1 - v0) * (t - a) / (b - a); c, v = cello.split(), violins.split(); p["cello"].note(c[i % len(c)], t, step * 0.9, g); (p["bass"].note(c[i % len(c)][:-1] + "2", t, step * 1.6, g - 4) if i % 2 == 0 else None); (p["violins"].note(v[i % len(v)], t, step * 0.85, g - 10) if violins else None)
            if i % beat in (0, 3, 6): drum(t, g + (12 if i % beat == 0 else -8), "D2" if i % beat == 0 else "G1")
            else: p["frame"].note("A2" if i % 2 else "D3", t, 0.12, g * 0.62)
            t += step; i += 1

    # 1 the dice fall, and land
    run(p["violins"], "D6 C6 Bb5 A5 G5 F#5 Eb5 D5 C5 Bb4 A4 F#4", 0.02, 0.104, 92, 0.05); run(p["santur"], "D6 C6 Bb5 A5 G5 F#5 Eb5 D5 C5 Bb4 A4 F#4", 0.02, 0.104, 104, 0.05); p["tremolo"].chord("A4 D5", 0.0, 1.27, 96).swell(0, 1.27, 60, 127); low("D1 D2", 0.0, 0.5, 96); drum(0.0, 108); p["bass"].note("D2", 0, 1.2, 92)
    low("D1 D2 A2", 1.29, 1.0, 124); drum(1.29, 127); drum(1.36, 104, "G1"); p["timpani"].note("D2", 1.29, 1.2, 124); p["horns"].chord("D4 Eb4", 1.31, 0.8, 104); p["choir"].chord("D3 A3 D4", 1.3, 1.0, 96); p["cello"].note("D3", 1.29, 1.05, 104)
    low("Eb1 Eb2 Bb2", 2.38, 0.33, 108); drum(2.38, 112); drum(2.50, 80, "G1"); low("D1 D2", 2.73, 0.7, 104); drum(2.73, 104); p["cello"].line([("Eb3", 2.38), ("D3", 2.73), (None, 3.8)], 98); p["tremolo"].chord("D4 Eb4 A4 D5", 2.9, 0.92, 96).swell(2.9, 3.8, 40, 127); p["tremolo"].chord("Bb4 F#5", 3.3, 0.5, 100)
    # 2 the letters of the book: one reed flute in a wide dark room
    a = M["book"]; p["slow_strings"].chord("D3 A3", a + 0.12, 2.95, 50); p["bass"].note("D2", a + 0.12, 2.9, 62); p["ney"].line([("A4", a + 0.35), ("Bb4", a + 0.95), ("A4", a + 1.12), ("G4", a + 1.42), ("F#4", a + 1.72), ("G4", a + 2.1), ("F#4", a + 2.28), ("Eb4", a + 2.5), (None, a + 3.02)], 104)
    [p["celesta"].note(k, a + 0.5 + 0.21 * j, 0.5, 44 + 2 * (j % 4)) for j, k in enumerate("D6 A5 Eb6 D6 A5 F#5 G5 D6 Bb5 A5 D6 F#6".split())]
    for t, v in ((6.94, 92), (7.20, 104)): p["timpani"].note("D2", t, 0.7, v); drum(t, v, "G1"); low("D1", t, 0.18, 80)
    # 3 the flood of the map
    a, e = M["map"], M["empire"]; crest = a + 0.98
    for j in range(16): x = j / 16; drum(a + 0.93 * x ** 0.8, 52 + 70 * x, "G1" if j % 2 else "D2")
    p["tremolo"].chord("D3 A3", a, 1.0, 90).swell(a, crest, 30, 127); p["horns"].line([("D3", a + 0.15), ("A3", a + 0.45), ("D4", a + 0.68), ("F#4", a + 0.84), (None, crest)], 104); low("D1 D2 A2", crest, 0.45, 122); drum(crest, 127); p["choir"].chord("D4 A4", crest, 0.5, 104); run(p["violins"], "D4 F#4 A4 D5 F#5 A5 D6", crest, 0.055, 100, 0.1)
    top = e - 0.05; low("D1 D2 A2", top, 1.25, 112); drum(top, 118); p["strings"].chord("D3 A3 D4 F#4 A4", top, 1.35, 104); p["choir"].chord("D4 F#4 A4 D5", top, 1.35, 112); p["horns"].line([("A4", top), ("Bb4", top + 0.55), ("A4", top + 0.75), ("G4", top + 1.0), ("F#4", top + 1.2), (None, top + 1.5)], 116); p["trumpet"].line([("D5", top), ("Eb5", top + 0.55), ("D5", top + 0.75), (None, top + 1.35)], 84)
    run(p["santur"], "D5 Eb5 F#5 G5 A5 Bb5 A5 G5 F#5 G5 A5 Bb5 C6 D6 Eb6 D6", top + 0.05, 0.085, 104, 0.2); [p["frame"].note("D3" if j % 4 == 0 else "A3", top + 0.17 * j, 0.15, 100 if j % 4 == 0 else 70) for j in range(8)]
    # 4 from India to Ethiopia
    i0 = M["india"]; run(p["violins"], "D6 C6 Bb5 A5 G5 F#5 Eb5 D5 C5 Bb4", i0 - 0.80, 0.075, 96, 0.02); p["tremolo"].chord("A4 D5", i0 - 0.8, 0.78, 90).swell(i0 - 0.8, i0, 50, 127); low("Bb1 F2 Bb2", i0, 1.0, 122); drum(i0, 127); p["choir"].chord("D4 F4 Bb4 D5", i0, 1.05, 118); p["horns"].line([("D5", i0), ("C5", i0 + 0.38), ("Bb4", i0 + 0.62), ("C5", i0 + 0.86), ("D5", i0 + 1.12), (None, i0 + 1.7)], 118); drive(i0, i0 + 1.7, 0.095, "Bb3 Bb3 F3 Bb3 D4 Bb3 F3 Bb3", "D5 F5 Bb5 F5", 96, 116); low("G1 G2 D3", i0 + 1.12, 0.62, 118); drum(i0 + 1.12, 122); p["choir"].chord("D4 G4 Bb4 D5", i0 + 1.12, 0.62, 116); p["timpani"].note("G2", i0 + 1.12, 0.8, 118)
    # 5 the order: the enemy's scale
    a, e = M["order"], M["else"]; low("D1 D2 Eb2 A2", a, 1.0, 127); drum(a, 127); p["timpani"].note("D2", a, 1.6, 127); p["choir"].chord("D3 Eb3 A3 D4", a, 1.1, 118); p["trumpet"].chord("D5 Eb5", a, 0.5, 96)
    t, i = a + 0.30, 0; pat = "D3 D3 Eb3 D3 F#3 Eb3 D3 C3".split()
    while t < e - 0.85: g = 92 + 22 * min(1, (t - a) / 2.6); k = pat[i % 8]; p["cello"].note(k, t, 0.13, g); p["bass"].note(k[:-1] + "2", t, 0.13, g - 6); p["violins"].note(k[:-1] + "4", t, 0.12, g - 14); t += 0.15; i += 1
    for j in range(5): t = a + 0.90 + 0.60 * j; low(("D1 D2 A2", "Eb1 Eb2 Bb2", "D1 D2 A2", "Eb1 Eb2 Bb2", "D1 D2")[j], t, 0.26, 116); drum(t, 122); drum(t - 0.15, 82, "G1"); drum(t - 0.075, 92, "G1")
    persian([("D5", a + 0.9), ("E5K", a + 1.3), ("F#5", a + 1.5), ("G5", a + 1.8), ("F#5", a + 2.05), ("E5K", a + 2.2), ("D5", a + 2.5)], a + 3.1, 92, "sorna"); p["tremolo"].line([(k, a + 1.35 + 0.1 * j) for j, k in enumerate("D4 Eb4 F4 F#4 G4 Ab4 A4 Bb4 A4 Ab4 G4 F#4".split())] + [(None, a + 2.7)], 96); p["horns"].chord("D4 Eb4 A4", a + 2.92, 0.7, 118); p["choir"].chord("D4 Eb4 A4", a + 2.92, 0.6, 112); p["bass"].note("D1", e - 0.85, 0.7, 80)
    # 6 nobody stood there, and a stone turns
    t = M["else"] + 0.72; p["violins"].chord("D6 A6", t, 2.2, 42).swell(t, t + 1.4, 40, 100); bell("D5", t, 84); p["slow_strings"].chord("D3 A3 F#4", t + 0.35, 1.8, 66).swell(t + 0.35, t + 1.6, 40, 116); p["harp"].line([(k, t + 0.25 + 0.16 * j) for j, k in enumerate("D4 A4 D5 F#5 A5 D6".split())] + [(None, t + 1.6)], 66)
    # 7 a queen
    a, e = M["one"] + 0.46, M["hall"]; p["timpani"].note("D2", a, 1.0, 88); low("D2 A2", a, 1.2, 74); run(p["harp"], "D3 A3 D4 F#4 A4 D5 F#5 A5", a, 0.055, 92); p["slow_strings"].chord("D3 A3 D4 F#4", a, 1.5, 84).chord("G2 D3 Bb3 D4", a + 1.5, 0.95, 80).chord("D3 A3 F#4", a + 2.45, 0.85, 78).chord("Eb3 Bb3 G4", a + 3.3, 0.8, 80); p["oohs"].chord("A4 D5", a + 0.05, 1.4, 74).chord("Bb4 D5", a + 1.5, 0.95, 70)
    p["cello"].line([("D4", a + 0.72), ("Eb4", a + 1.12), ("F#4", a + 1.40), ("G4", a + 1.78), ("A4", a + 2.20), ("Bb4", a + 2.86), ("A4", a + 3.04), ("G4", a + 3.36), ("F#4", a + 3.62), ("Eb4", a + 3.86), (None, e)], 106); p["reed"].line([("A4", a + 2.9), ("G4", a + 3.4), ("F#4", a + 3.64), ("Eb4", a + 3.86), (None, e)], 74)
    # 8 the hall: whoever comes uninvited dies
    a, d = M["hall"], M["die"]; [drum(a + 0.38 + 0.115 * j, 78 + 6 * j, "D2" if j % 2 else "G1") for j in range(8)]; low("D1 D2", a + 0.3, 0.9, 104); low("Eb1 Eb2 Bb2", a + 1.25, 0.65, 100); p["tremolo"].chord("D4 Eb4 G4", a + 0.4, 1.7, 84).swell(a + 0.4, d + 0.26, 40, 124); t, i = a + 0.4, 0
    while t < d + 0.2: p["cello"].note(("D3", "D3", "Eb3", "D3")[i % 4], t, 0.12, 78 + 3 * i); p["pizz"].note(("D4", "Eb4")[i // 4 % 2], t, 0.12, 70); t += 0.15; i += 1
    t = d + 0.27; low("D1 Ab1 D2", t, 0.32, 126); drum(t, 127); p["trumpet"].chord("Ab4 D5 Eb5", t, 0.22, 100); p["horns"].chord("D4 Ab4", t, 0.28, 116)
    for j, t in enumerate(STEPS): p["timpani"].note(("D2", "Eb2", "F#2", "G2")[j], t, 0.5, 74 + 8 * j); p["slow_strings"].chord(("D3 A3", "Eb3 Bb3", "F#3 C4 D4", "G3 D4 G4")[j], t, 0.42, 70 + 9 * j); p["cello"].note(("D3", "Eb3", "F#3", "G3")[j], t, 0.40, 84 + 8 * j)
    t = STEPS[3] + 0.10; bell("A4", t, 104); p["strings"].chord("D3 A3 D4 F#4 A4", t, 0.75, 96); p["choir"].chord("D4 F#4 A4", t, 0.72, 98); p["horns"].chord("F#4 A4", t, 0.7, 88); run(p["harp"], "D4 F#4 A4 D5 F#5 A5", t, 0.05, 88)
    # 9 the night: a clock that will not stop
    a, e = M["two"], M["three"]; p["timpani"].note("A1", a + 0.45, 1.0, 84); p["bass"].note("A1", a + 0.45, 1.5, 78); p["slow_strings"].chord("A2 E3 Bb3", a + 0.45, 1.5, 56)
    for j, t in enumerate(clock_ticks()): p["pizz"].note(("A4", "E4", "Bb4", "E4")[j % 4], t, 0.10, 76 + (j % 4 == 0) * 16); p["marimba"].note(("A5", "E5")[j % 2], t, 0.08, 56); (p["celesta"].note(("E6", "Bb5", "A5")[j // 2 % 3], t, 0.25, 46) if j % 2 == 0 else None)
    t = M["he"] + 0.12; bell("D5", t, 104); p["slow_strings"].chord("G2 D3 B3 D4", t, 1.25, 80); p["oohs"].chord("B4 D5", t, 1.2, 74); p["bass"].note("G1", t, 1.2, 76); p["tremolo"].chord("A4 Bb4", e - 1.0, 1.0, 74).swell(e - 1.0, e, 30, 110)
    # 10 the book of the king: every line a note
    a, e = M["page"], M["jew"]; p["timpani"].note("D2", a + 0.24, 1.0, 86); run(p["harp"], "D3 F#3 A3 D4 F#4 A4 D5 F#5 A5 D6 F#6 A6", a + 0.30, 0.055, 84); p["slow_strings"].chord("D3 A3 D4", a + 0.5, 1.5, 66).chord("G2 D3 B3 D4", a + 2.0, 1.2, 72).chord("A2 E3 A3 C#4", a + 3.2, 1.25, 82)
    scale = "D4 E4 F#4 G4 A4 B4 C#5 D5 E5 F#5 G5 A5 B5 C#6 A4 B4 C#5 D5 E5 F#5 G5 A5 B5 C#6 D6 E6 C#6 A5".split()
    for n, t in enumerate(lines_read()): p["santur"].note(scale[n], t, 0.35, 72 + n); p["harp"].note(scale[n], t, 0.4, 60 + n * 0.8)
    p["violins"].line([("F#4", a + 1.0), ("A4", a + 1.8), ("B4", a + 2.3), ("D5", a + 2.9), ("C#5", a + 3.5), ("E5", a + 3.95), (None, e - 0.02)], 78).swell(a + 1.0, e, 50, 118); p["strings"].chord("D3 A3 D4 F#4 A4", e, 1.25, 96); p["horns"].line([("A4", e), ("D5", e + 0.28), (None, e + 1.25)], 100); p["choir"].chord("D4 F#4 A4", e, 0.9, 88); drum(e, 92); low("D2 A2", e, 1.0, 84); bell("F#5", M["vav"] + 0.42, 104)
    # 11 the gate, and who walks in
    a, e = M["four"], M["trap"]; p["timpani"].note("D2", a + 0.15, 1.6, 106); low("D1", a + 0.15, 1.3, 104); p["tremolo"].chord("D3 Eb3", a + 0.2, 3.0, 74).swell(a + 0.2, STOMPS[3], 40, 116); p["choir"].chord("D3 A3", a + 0.6, 1.0, 72)
    for j, t in enumerate(STOMPS): low(("D1 D2 A2", "Eb1 Eb2 Bb2", "F#1 F#2 C3", "D1 D2 A2")[j], t, 0.42 if j < 3 else 0.9, 104 + 7 * j); drum(t, 108 + 6 * j); p["cello"].note(("D3", "Eb3", "F#3", "D3")[j], t, 0.4, 104)
    persian([("A4", a + 0.75), ("B4K", a + 1.05), ("C#5", a + 1.35), ("D5", a + 1.55), ("C#5", a + 1.95), ("B4K", a + 2.1), ("A4", a + 2.3), ("G4", a + 2.7), ("F#4", a + 2.9), ("E4K", a + 3.1), ("D4", a + 3.3)], a + 4.1, 94, "sorna"); persian([("D4", a + 0.75), ("E4K", a + 1.05), ("F#4", a + 1.35), ("G4", a + 1.55), ("F#4", a + 1.95), ("E4K", a + 2.1), ("D4", a + 2.3)], a + 3.0, 98); bell("D5", M["he2"] + 0.20, 112); p["tremolo"].chord("D4 Eb4 Ab4", M["he2"] + 0.7, 0.88, 80).swell(M["he2"] + 0.7, e, 30, 118)
    # 12 the fall
    a, e = M["trap"], M["mate"]; low("D1 Ab1 D2", a + 0.04, 0.6, 122); drum(a + 0.04, 124); fall = "A5 Ab5 G5 F#5 F5 E5 Eb5 D5 C#5 C5 B4 Bb4 A4 Ab4 G4 F#4 F4 E4 Eb4 D4 C#4 C4 B3 Bb3 A3".split(); ts = [a + 0.62 + 1.42 * (j / len(fall)) ** 0.8 for j in range(len(fall) + 1)]
    for w, v in (("violins", 96), ("tremolo", 104)): p[w].line([(k, t) for k, t in zip(fall, ts)] + [(None, ts[-1])], v)
    [drum(a + 0.62 + 1.42 * (j / 14) ** 0.72, 62 + 4 * j, "G1") for j in range(14)]
    # 13 checkmate: the four notes, shouted, and nobody hears yet what they are
    a, e = M["mate"], M["above"]; low("D1 D2 A2", a, 1.0, 127); drum(a, 127); p["timpani"].note("D2", a, 1.6, 127); p["choir"].chord("D4 F#4 A4 D5", a, 0.98, 124).chord("D4 G4 B4 D5", a + 1.0, 1.0, 120); p["strings"].chord("D3 A3 D4 F#4 A4 D5", a, 0.98, 112).chord("G2 D3 B3 D4 G4 B4", a + 1.0, 1.0, 110); low("G1 D2 G2", a + 1.0, 0.95, 120); drum(a + 1.0, 118); drive(a, e, 0.125, "D3 D3 A3 D3 F#3 D3 A3 D3", "D5 F#5 A5 F#5", 92, 104)
    for w, v in (("horns", 124), ("trumpet", 100)): p[w].line([("A4", a), ("D5", a + 0.36), ("F#5", a + 0.72), ("D5", a + 1.24), (None, e - 0.02)], v)
    # 14 up, and up
    g = M["grid"]; p["strings"].chord("B2 F#3 B3 D4 F#4", e, 0.92, 96).chord("G2 D3 G3 B3 D4", e + 0.92, 0.78, 94).chord("A2 E3 A3 C#4 E4", e + 1.7, 1.15, 104); p["choir"].chord("D4 F#4 B4", e, 0.9, 92).chord("D4 G4 B4", e + 0.92, 0.76, 92).chord("C#4 E4 A4", e + 1.7, 1.1, 104); low("B1 F#2", e, 0.9, 92); low("G1 D2", e + 0.92, 0.76, 92); low("A1 E2", e + 1.7, 1.1, 102); p["violins"].line([("F#5", e), ("G5", e + 0.92), ("A5", e + 1.7), ("B5", e + 2.3), (None, e + 2.85)], 92); [bell(k, e + 0.47 + 0.17 * j, 58) for j, k in enumerate(("A5", "D6", "F#6", "D6"))]
    # 15 seen from above
    a, n = g + 1.0, M["name"]; p["choir"].chord("D4 G4 B4 F#5", a - 0.05, 1.2, 104); p["strings"].chord("G2 D3 B3 D4 F#4", a - 0.05, 1.2, 96); low("G1 D2", a - 0.05, 1.1, 88); p["timpani"].note("G2", a - 0.05, 1.2, 86); b = a + 1.2
    p["slow_strings"].chord("D3 A3 E4", b, 1.55, 58).chord("B2 F#3 D4", b + 1.5, 1.5, 56); p["harp"].line([(k, b + 0.17 * j) for j, k in enumerate("D4 A4 D5 F#5 E5 D5 A4 F#4 B3 F#4 B4 D5 F#5 D5 B4 F#4 A4".split())] + [(None, n)], 74); p["flute"].line([("F#5", b + 0.2), ("E5", b + 0.75), ("D5", b + 1.1), ("B4", b + 1.6), ("C#5", b + 2.2), (None, n - 0.1)], 72); p["tremolo"].chord("A4 E5", n - 0.9, 0.88, 60).swell(n - 0.9, n, 30, 104)
    # 16 the four notes are His name
    voices = (("A4", "A3 A4"), ("D5", "D4 D5"), ("F#5", "F#4 F#5"), ("D5", "D3 A3 D4"))
    for j, (t, (k, ch)) in enumerate(zip(LETTERS, voices)): bell(k, t, 104 + 5 * j); p["choir"].chord(ch, t, M["never"] + 0.02 - t, 100 + 7 * j); p["horns"].note(k, t, 0.33 if j < 3 else 1.25, 104 + 6 * j); drum(t, 88 + 11 * j); p["timpani"].note(("A1", "D2", "F#2", "D2")[j], t, 0.6, 90 + 10 * j); p["cello"].note(k[:-1] + "3", t, 0.34 if j < 3 else 1.2, 100)
    t = LETTERS[3]; low("D1 D2 A2", t, 1.25, 120); p["strings"].chord("D3 A3 D4 F#4 A4 D5", t, 1.25, 110); p["trumpet"].chord("F#5 A5", t, 1.15, 84); run(p["harp"], "D3 A3 D4 F#4 A4 D5 F#5 A5 D6", t, 0.05, 98)
    a, d = M["never"], M["dive"]; p["strings"].chord("B2 F#3 B3 D4 F#4", a, 0.85, 98).chord("G2 D3 B3 D4 G4", a + 0.85, 0.80, 104); p["choir"].chord("D4 F#4 B4 D5", a, 0.85, 106).chord("D4 G4 B4 D5", a + 0.85, 0.80, 112); low("B1 F#2", a, 0.82, 98); low("G1 D2", a + 0.85, 0.78, 104); p["horns"].line([("D5", a), ("F#5", a + 0.42), ("G5", a + 0.85), ("A5", a + 1.25), (None, d)], 100); drum(a, 100); drum(a + 0.85, 106)
    # 17 the dive; and when God seems silent, so is everything
    low("A1 E2 A2", d, 0.9, 112); drum(d, 114); p["choir"].chord("C#4 E4 A4 E5", d, 0.95, 112); drive(d, d + 1.0, 0.10, "A3 A3 E4 A3", "A4 C#5 E5 A5", 96, 118); p["tremolo"].chord("A4 C#5 E5", d, 0.98, 90).swell(d, d + 0.98, 70, 127); p["violins"].note("A6", d + 1.0, 1.75, 30)
    # 18 His move
    a, e = M["last"], M["end"]
    for j, (dt, k) in enumerate(((0.0, "A4"), (0.34, "D5"), (0.68, "F#5"), (1.02, "D5"))): bell(k, a + dt, 82 + 6 * j); p["harp"].note(k, a + dt, 1.0, 84)
    p["slow_strings"].chord("D3 A3 F#4", a, 1.3, 60).swell(a, a + 1.3, 40, 112); p["oohs"].chord("A4 D5", a + 0.3, 1.0, 66)
    t = a + 1.36; p["strings"].chord("G2 D3 B3 D4 G4", t, 0.55, 88); q = 64.05; low("D1 D2 A2", q, 1.2, 114); drum(q, 118); p["strings"].chord("D3 A3 D4 F#4 A4 D5", q, 1.05, 108).chord("A2 E3 A3 D4 E4", q + 1.05, 0.95, 84); p["choir"].chord("D4 F#4 A4 D5", q, 1.05, 116).chord("A3 D4 E4 A4", q + 1.05, 0.9, 88); p["horns"].line([("A4", q), ("D5", q + 0.3), ("E5", q + 1.05), (None, q + 1.9)], 112); bell("D5", q, 92); p["santur"].line([("D5", q + 1.05), ("Eb5", q + 1.27), ("D5", q + 1.38), ("C5", q + 1.55), ("A4", q + 1.7), (None, e)], 84)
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
    dry, hall, velvet = buf(), buf(), buf(); held = np.maximum.reduce([window(M["empire"], M["india"], 0.1, 0.2), window(M["mate"], M["name"] - 0.5, 0.1, 0.3), window(M["name"], M["dive"] + 0.9, 0.12, 0.2), window(M["last"], DUR, 0.12, 0.2)])[:, None]
    for k, x in s.items():
        pan, g = seat[k]; y = np.zeros_like(dry); y[: len(x)] = spread(x, pan)[: len(dry)] * g
        if k in ("violins", "strings", "tremolo", "choir"): y = highpass(y, 120)
        if k.startswith("sorna"): y = lowpass(y, 3600)
        far = 0.30 if k in ("taiko", "timpani", "bass", "tuba", "pizz", "frame") else 0.72 if k in ("ney", "bells", "vibes", "glock", "sorna", "sorna_k") else 0.52
        if k in ("horns", "trombones", "tuba", "trumpet"): velvet += mellow(y) * held; y = y * (1 - held)      # long notes on headphones: less edge, more room
        if k in ("strings", "violins", "choir"): y = y - 0.34 * sosfiltfilt(butter(2, [1900, 4600], "band", fs=SR, output="sos"), y, axis=0) * held; velvet += lowpass(y, 2600) * held * 0.10
        dry += y * (1 - far); hall += y * far
    deep = buf()                                                           # our own big drum doubles the orchestra's
    for t, v in [(1.29, 1.5), (2.38, 0.8), (M["map"] + 0.98, 1.3), (M["empire"] - 0.05, 0.9), (M["india"], 1.3), (M["india"] + 1.12, 0.9), (M["order"], 1.9), *[(M["order"] + 0.9 + 0.6 * j, 0.9) for j in range(5)], (M["die"] + 0.27, 1.4), (M["he2"], 1.1), (M["trap"] + 0.04, 1.2), (M["mate"], 2.0), (M["mate"] + 1.0, 1.0), *[(t, 0.8 + 0.25 * j) for j, t in enumerate(LETTERS)], (64.05, 1.1)]: place(deep, taiko(1.0), t, 0.9 * v)
    for t, L, v in ((1.29, 1.2, 0.6), (M["map"] + 0.98, 0.9, 0.6), (M["india"], 1.0, 0.5), (M["order"], 1.8, 0.95), (M["order"] + 2.92, 0.9, 0.5), (M["trap"] + 0.04, 1.0, 0.5), (M["mate"], 1.6, 0.85), (LETTERS[3], 1.4, 0.6)):      # the sound of something enormous
        x = secs(L); f = 36.71; b = sum(np.sign(np.sin(2 * np.pi * f * k * x * (1 + 0.002 * j))) / k ** 1.1 for k in (1, 2, 3) for j in (-1, 1)); b = lowpass(b, 900) * (0.35 + 0.65 * np.exp(-x * 2.2)) * env(len(x), 0.012, 0.6); place(deep, np.tanh(b * 0.8), t, 0.34 * v)
    for a, b, d in ((M["book"] + 0.5, 6.7, 1.02), (7.62, 7.9, 1.0), (M["die"] + 0.7, M["yod"], 0.40), (M["he2"] + 0.5, M["trap"] - 0.1, 0.62), (60.6, M["last"] - 0.15, 0.86)):                    # a heartbeat under the quiet parts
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


KINDS = {0: "ivory", 1: "gold", 2: "black", 3: "ivory", 4: "black", 5: "glass", 6: "gold"}                      # the side of a block that comes up (lens/matter.h)
VOICE = dict(ivory=(1350, 2700, 78, 0.9), black=(560, 1200, 62, 1.1), gold=(2100, 4600, 34, 0.7), glass=(1700, 3500, 48, 0.7))


def stone(kind, size=1.0):
    """One block of the board coming down in its place."""
    lo, hi, fall, body = VOICE[kind]; t = secs(0.05 + 0.05 * size); f = rng.uniform(lo, hi) / size ** 0.55; x = sum(g * np.sin(2 * np.pi * f * m * t + rng.uniform(0, 6)) * np.exp(-t * fall * q / size ** 0.4) for m, g, q in ((1, 1, 1), (1.62, 0.6, 1.3), (2.41, 0.4, 1.7), (3.7, 0.2, 2.4)))
    x = x * 0.55 + highpass(rng.standard_normal(len(t)), 2200) * np.exp(-t * 420) * 0.8; return x + body * 0.8 * np.sin(2 * np.pi * np.cumsum((170 + 190 * np.exp(-t * 90)) / size ** 0.5) / SR) * np.exp(-t * 66 / size ** 0.5)


def clatter():
    """Every block that turns over near the camera (audio/heard.json). Many at once are not louder than a crowd."""
    out = buf(); bank = {k: [stone(k, s) for s in rng.uniform(0.7, 1.5, 14)] for k in VOICE}; ev = np.array(HEARD["turns"]); ev = ev[np.argsort(ev[:, 0])]; power = np.bincount((ev[:, 0] * 25).astype(int), ev[:, 1] ** 2, int(DUR * 25) + 40); power = uniform_filter1d(power, 3) * 3; loud = 1 / np.sqrt(1 + power / 0.9)
    for t, g, pan, side in ev:
        k = bank[KINDS[int(side)]]; place(out, k[rng.integers(len(k))], t + rng.uniform(-0.006, 0.006), g * loud[int(t * 25)] * rng.uniform(0.5, 1.0), pan)
    return out


def flight():
    """The air round the camera: the faster it flies, the louder and brighter."""
    v = np.array([c[3] for c in HEARD["cam"]]); turn = np.array([c[4] for c in HEARD["cam"]]); cut = v > 420; v[cut] = 0; turn[cut] = 0; v = uniform_filter1d(v, 5) + 14 * np.clip(uniform_filter1d(turn, 5) - 0.8, 0, 6); t = np.arange(N + 6 * SR) / SR; v = np.interp(t, np.arange(len(v)) / 60, v, right=0); out = buf()
    for c in range(2):
        x = rng.standard_normal(len(t)); drift = 1 + 0.25 * np.sin(2 * np.pi * 0.23 * t + 2.1 * c) + 0.18 * np.sin(2 * np.pi * 1.7 * t + 4 * c); out[:, c] = (bandpass(x, 70, 380) * np.clip(v / 70, 0, 1.6) ** 1.1 * 1.25 + bandpass(x, 380, 1500) * np.clip((v - 14) / 80, 0, 1.6) ** 1.3 * 0.95 + bandpass(x, 1500, 5200) * np.clip((v - 40) / 110, 0, 1.4) ** 1.5 * 0.55) * drift
    return out


def clang(d=1.5, f=1240):
    """Two blades."""
    t = secs(d); x = sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * q) for m, g, q in ((1, 0.8, 5), (1.47, 0.7, 6), (2.09, 0.6, 7), (2.56, 0.5, 9), (3.39, 0.4, 11), (4.21, 0.3, 14), (5.7, 0.2, 18))); return x + highpass(rng.standard_normal(len(t)), 3500) * np.exp(-t * 70) * 1.4


def thud(size=1.0, bright=0.5):
    """Something heavy is set down on stone."""
    t = secs(0.7 * size ** 0.5); return np.sin(2 * np.pi * np.cumsum((46 + 78 * np.exp(-t * 34)) / size ** 0.35) / SR) * np.exp(-t * 7.5 / size ** 0.5) + bright * 0.7 * bandpass(rng.standard_normal(len(t)), 180, 1500) * np.exp(-t * 46) + bright * 0.5 * np.sin(2 * np.pi * 640 / size ** 0.4 * t) * np.exp(-t * 52)


def effects():
    out = buf(); q = M; put = lambda a, x, g, pan=0.0: place(out, x, max(0.0, a), g, pan); fly = lambda n, a, g, rate=1.0, cut=None: place(out, sound(f"flight-{n}", 0, cut, 0.05, rate), a, g)
    out += clatter() * 0.34; out += flight() * 0.50
    for t, side in titles(): put(t, stone("ivory", 0.8), 0.085, side * 0.8)
    # 1 the dice: they spin through the air, land, bounce, and lie still
    x = secs(1.29); f = 9.5; whir = bandpass(rng.standard_normal(len(x)), 260, 1900) * (0.55 + 0.45 * np.sin(2 * np.pi * f * x)) * (0.35 + 0.65 * x / 1.29); put(0, np.stack([whir * (0.8 + 0.2 * np.sin(2 * np.pi * f * x + 1)), whir * (0.8 - 0.2 * np.sin(2 * np.pi * f * x + 1))], 1), 0.62); put(0.0, sound("boom-2", 0, 1.1, 0.2), 0.42); put(0.25, swish(1.10, 260, 4600, 0.93), 0.62)
    for t, v, pan in HITS: put(t, thud(1.5 * v + 0.3, 1.0), 1.05 * v, pan * 0.4); put(t, stone("ivory", 2.6), 0.75 * v, pan); put(t + 0.004, burst(0.35, 90, 3200, 16), 0.62 * v)
    put(1.27, sound("boom-1", 0, 2.4), 0.80); [put(2.9 + 0.045 * j, stone("ivory", 2.0), 0.20 * 0.8 ** j, 0.1) for j in range(6)]
    put(q["book"] - 0.95, sound("rise", 0.55, 1.5, 0.05), 0.55); put(q["book"] - 0.72, swish(0.74, 200, 5200, 0.95), 0.80)
    # 2 the letters: the light runs over them and finds nothing
    put(q["book"] + 0.02, sound("deep-rumble", 1, 4.6, 0.5), 0.16); out += shimmer(q["book"] + 0.5, 6.7, 44, 0.045, 1900, 5200); put(q["book"] + 0.7, swish(2.4, 500, 3400, 0.5, (-0.3, 0.3)), 0.13)
    for t in (6.94, 7.20): put(t, thud(1.7, 0.7), 0.75)
    # 3 the flood
    a = q["map"]; put(a - 0.1, sound("deep-rumble", 3, 4.4, 0.3), 0.75); put(a + 0.05, swish(1.15, 90, 1500, 0.83), 1.05); put(a + 0.95, sound("boom-3", 0, 2.4), 0.72); put(a + 0.9, burst(0.8, 60, 2600, 6), 0.62); fly(2, a + 0.72, 0.50, 1.15)
    for p in range(1, 128): t = q["empire"] + p / 127 * 1.35 + 0.24; put(t, stone("gold", 1.2), 0.15 + 0.05 * (p % 5 == 0), 0.5 * np.sin(p * 2.4)); (put(t, thud(0.5, 0.6), 0.16) if p % 6 == 0 else None)
    # 4 through the D, over the mountains
    i0 = q["india"]; put(i0 - 0.62, swish(0.80, 180, 5600, 0.80), 0.80); put(i0 - 0.05, burst(0.5, 50, 700, 9), 0.75); fly(1, i0 - 0.16, 0.45, 1.1); fly(3, i0 + 0.35, 0.40); put(i0 + 0.92, thud(1.5, 0.8), 0.55); put(i0 + 0.92, clang(0.9, 760), 0.10); put(q["order"] - 0.40, swish(0.36, 300, 6200, 0.62, (-0.7, 0.7)), 0.85)
    # 5 the order
    a = q["order"]; put(a - 0.30, swish(0.31, 120, 3000, 0.96), 0.70); put(a - 0.01, sound("finale-hit", 0, 3.4), 0.95); put(a, sound("boom-1", 0, 3.0), 0.95); put(a, burst(0.9, 60, 2400, 5), 0.80); out += rubble(a + 0.05, a + 1.1, 34, 0.26)
    for t, g, pan in hooves(): put(t, thud(1.0, 0.9), 0.95 * g, pan); put(t, stone("black", 2.4), 0.50 * g, pan); [put(t - 0.12 + 0.05 * j, stone("black", 1.4), 0.16 * g, pan) for j in range(2)]
    put(a + 1.35, swish(1.25, 140, 1500, 0.5, (-0.5, 0.5)), 0.42); put(a + 2.55, swish(0.95, 130, 3600, 0.52, (0.1, -0.1)), 0.95); fly(4, a + 2.35, 0.50, 0.9); put(a + 3.35, sound("deep-rumble", 5, 7.2, 0.6), 0.32)
    # 6 the stone nobody touched
    t = q["else"] + 0.80; [put(t + 0.045 * j, stone("gold", 1.5), 0.42 * 0.9 ** j, 0.35) for j in range(9)]; out += shimmer(t + 0.05, q["one"] + 1.0, 60, 0.06, 2400, 6800); put(t + 0.2, swish(1.4, 180, 1500, 0.55), 0.30)
    # 7 the queen comes up out of the stone
    a = q["one"]; x = secs(2.3); grind = np.tanh(2 * lowpass(rng.standard_normal(len(x)), 210)) * (0.6 + 0.4 * np.sin(2 * np.pi * 13 * x + 2 * np.sin(x * 5))) + 0.2 * bandpass(rng.standard_normal(len(x)), 300, 1300); put(a + 0.1, grind * np.exp(-x * 1.1) * env(len(x), 0.10, 0.8), 0.46); out += shimmer(a + 0.3, a + 3.4, 46, 0.035, 3000, 7600)
    # 8 the hall
    a = q["hall"]
    for n in range(8): t = a + 0.05 + (7 - n) * 0.115 + 0.34; [put(t + 0.01 * s, thud(1.5, 0.9), 0.30 + 0.055 * (7 - n), s * 0.6) for s in (-1, 1)]
    for k in range(5): t = q["die"] + 0.24 + (4 - k) * 0.04; put(t, clang(1.5, 1180 + 90 * k), 0.12 + 0.030 * k, 0.25 * (-1) ** k); put(t, stone("gold", 2.2), 0.22)
    put(q["die"] + 0.02, swish(0.27, 700, 6400, 0.9), 0.50); put(q["die"] + 0.26, sound("boom-2", 0, 1.6), 0.60); fly(1, q["die"] + 0.42, 0.36, 0.9)
    for j, t in enumerate(STEPS): put(t, thud(1.3, 1.0), 0.72 + 0.06 * j); put(t, stone("ivory", 3.0), 0.34); put(t + 0.01, burst(0.18, 200, 2400, 26), 0.22)
    put(q["yod"] - 0.12, swish(0.42, 900, 5200, 0.55), 0.28); put(q["yod"] + 0.10, clang(1.8, 1560), 0.055); out += shimmer(q["yod"] + 0.05, q["yod"] + 0.9, 26, 0.06, 2600, 6600)
    # 9 the clock
    put(q["two"] - 0.05, sound("deep-rumble", 2, 3.6, 0.4), 0.30)
    for j, t in enumerate(clock_ticks()): x = secs(0.07); w = (np.sin(2 * np.pi * (2350 if j % 2 else 1780) * x) + 0.5 * np.sin(2 * np.pi * (3900 if j % 2 else 3150) * x)) * np.exp(-x * 120) + highpass(rng.standard_normal(len(x)), 3000) * np.exp(-x * 500); put(t, w, 0.34, 0.25 * (-1) ** j); (put(t, thud(0.8, 0.5), 0.34) if j % 4 == 0 else None)
    out += shimmer(q["he"], q["he"] + 1.0, 26, 0.05, 2600, 6600)
    # 10 the book opens, and is read
    a = q["page"]; put(a + 0.05, swish(0.95, 260, 2100, 0.55, (-0.3, 0.3)), 0.52); put(a + 0.92, thud(1.8, 0.5), 0.60); put(a + 0.92, burst(0.4, 80, 900, 12), 0.40)
    for n, t in enumerate(lines_read()): put(t, stone("ivory", 0.9), 0.15, 0.5 - (n % 14) / 14 if n < 14 else -0.5 + (n % 14) / 28)
    a = q["jew"]; put(a, thud(1.4, 0.8), 0.62); put(a + 0.02, stone("ivory", 3.0), 0.40); out += shimmer(a, a + 1.2, 30, 0.05, 2600, 6600)
    # 11 the gate
    a = q["four"]; x = secs(1.5); creak = sum(np.sin(2 * np.pi * np.cumsum((92 + 26 * np.sin(x * 3.1 + k) + 7 * np.sin(x * 23)) * m) / SR) / m for k, m in enumerate((1, 2, 3, 4, 5))); creak = np.tanh(creak * (0.6 + 0.4 * np.sin(2 * np.pi * 17 * x + 4 * np.sin(x * 6)))) * 0.5 + np.tanh(2 * lowpass(rng.standard_normal(len(x)), 170)) * 0.8; put(a + 0.12, bandpass(creak, 60, 1900) * env(len(x), 0.12, 0.6), 0.52); put(a + 0.05, sound("deep-rumble", 6, 9.4, 0.5), 0.55); put(a + 0.5, swish(1.5, 140, 1700, 0.55), 0.42)
    for t, v, pan in ((a + 0.676, 0.55, -0.6), (a + 0.794, 0.28, -0.5), (a + 1.033, 0.50, 0.6), (a + 1.25, 0.22, 0.6), (a + 1.42, 0.12, 0.5)): put(t, stone("ivory", 2.4), 0.72 * v, pan); put(t, thud(0.8, 1.0), 0.70 * v, pan)
    for j, t in enumerate(STOMPS): put(t, thud(2.1, 0.8), 0.85 + 0.08 * j); put(t, burst(0.6, 40, 900, 8), 0.45 + 0.06 * j); out += rubble(t + 0.02, t + 0.35, 7, 0.07)
    # 12 the trap
    a = q["trap"]; put(a + 0.02, burst(0.7, 60, 3200, 8), 0.85); put(a + 0.02, sound("boom-3", 0, 2.2), 0.75); out += rubble(a + 0.10, a + 1.55, 110, 0.32); put(a + 0.35, swish(1.95, 1900, 160, 0.62), 0.62); put(a + 0.9, sound("rise", 0, 1.4, 0.05), 0.50)
    y = np.array([c[1] for c in HEARD["cam"]]); k = 0                                                       # the gold rings of the shaft rush past
    for n in range(int((a + 0.4) * 60), int(q["mate"] * 60)):
        ring = int(np.floor(-(y[n] + 0.3) / 4))
        if y[n] < 0 and ring > k: k = ring; put(n / 60 - 0.03, swish(0.13, 300, 2300, 0.5), 0.50, 0.3 * (-1) ** k)
    # 13 checkmate
    a = q["mate"]; put(a - 0.42, swish(0.43, 200, 6400, 0.97), 0.85); put(a - 0.01, sound("finale-hit", 0, 4.2), 1.05); put(a, sound("boom-1", 0, 3.4), 1.0); put(a, burst(1.0, 40, 3600, 5), 0.85); out += shimmer(a + 0.2, q["above"] + 0.6, 130, 0.075, 2600, 7600)
    put(q["above"] + 0.1, swish(2.2, 150, 1900, 0.62), 0.50); fly(2, q["above"] + 0.3, 0.34, 0.85)
    # 14 the gold becomes letters
    a = q["grid"]; [put(a + 0.35 + 1.6 * rng.random() ** 0.8, stone("glass", rng.uniform(0.6, 1.3)), 0.035 * rng.uniform(0.5, 1.5), rng.uniform(-0.8, 0.8)) for _ in range(420)]; put(a + 0.2, swish(1.9, 300, 2600, 0.6), 0.30); out += shimmer(a + 1.2, q["name"], 60, 0.035, 2400, 6000)
    for j, t in enumerate(LETTERS): put(t - 0.02, thud(2.3, 0.7), 0.80 + 0.08 * j); put(t, burst(0.5, 50, 1200, 9), 0.42); put(t, clang(2.2, 392 * (1, 1.335, 1.68, 1.335)[j]), 0.06); out += shimmer(t, t + 0.6, 16, 0.07, 2600, 7000)
    put(LETTERS[3], sound("boom-2", 0, 3.0), 0.62)
    # 15 between the golden walls
    a = q["dive"]; put(a + 0.1, swish(1.25, 160, 3400, 0.80), 0.66)
    for dt, pan, g in ((1.40, 0.0, 0.55), (1.72, 0.2, 0.85), (2.08, -0.7, 0.80), (2.40, 0.0, 0.60), (2.60, 0.1, 0.85)): put(a + dt - 0.14, swish(0.30, 240, 3200, 0.5, (pan, -pan)), g)
    # 16 time runs backwards: the dice leave the board and go home
    a = q["last"]; put(a - 1.05, sound("boom-1", 0, 1.0, 0.02, back=True), 0.55); put(a - 0.08, stone("ivory", 2.6), 0.55, 0.2); put(a - 0.02, stone("ivory", 2.6), 0.45, -0.3); put(a - 0.10, thud(1.4, 0.9), 0.60); x = secs(3.3); w = bandpass(rng.standard_normal(len(x)), 240, 1500) * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(7.0 * (1 - x / 3.5) ** 0.7) / SR)) * (1 - x / 3.3) ** 0.8; put(a, w * env(len(x), 0.05, 0.6), 0.34); out += shimmer(a + 0.2, q["end"] - 0.3, 90, 0.045, 2400, 6600)
    put(64.05, sound("boom-3", 0, 1.9), 0.42); put(q["end"] - 0.62, swish(0.62, 240, 4200, 0.98), 0.42)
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
    # the quiet scenes come closer: the queen, the night, the king's book, the four words, and His move
    lift = 1 + 0.95 * window(M["one"] + 0.2, M["hall"] + 0.1, 0.5, 0.4) + 0.45 * window(M["two"] + 0.2, M["three"], 0.4, 0.3) + 1.05 * window(M["page"] + 0.1, M["jew"] - 0.1, 0.5, 0.3) + 0.55 * window(M["vav"] + 0.2, M["four"], 0.4, 0.2) + 0.85 * window(M["grid"] + 2.2, M["name"] - 0.15, 0.5, 0.15) + 0.55 * window(M["last"] + 0.1, 63.9, 0.4, 0.2); score *= lift[:N, None]
    # held breaths: before the flood of light in the die, before the order, when the map is black, before checkmate, and when God seems silent
    hush = 1 - np.maximum.reduce([0.9 * window(M["book"] - 0.01, M["book"] + 0.10, 0.02, 0.25), 0.85 * window(7.42, M["map"] - 0.05, 0.12, 0.15), 0.6 * window(M["order"] - 0.06, M["order"] - 0.015, 0.03, 0.012), 0.88 * window(M["else"] + 0.12, M["else"] + 0.66, 0.55, 0.05), 0.7 * window(M["die"] + 0.62, M["die"] + 0.75, 0.05, 0.1), 0.7 * window(M["mate"] - 0.07, M["mate"] - 0.015, 0.03, 0.012), 0.6 * window(LETTERS[0] - 0.12, LETTERS[0] - 0.02, 0.10, 0.02)])[:N, None]; score *= hush
    fx *= 1 - 0.85 * window(M["else"] + 0.12, M["else"] + 0.62, 0.4, 0.04)[:N, None]; score *= 1 - 0.80 * window(M["dive"] + 1.08, M["last"] - 0.12, 0.06, 0.12)[:N, None]; fx *= 1 - 0.45 * window(M["dive"] + 1.15, M["last"] - 0.9, 0.2, 0.2)[:N, None]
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
