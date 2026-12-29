"""The whole soundtrack on the clock in src/score.json: the music, the sound of everything that is seen, and the voice on top.

    python audio/soundtrack.py    # -> public/audio/mix.wav        (with public/audio/voice.wav, if there is one)

The name is a melody. A, G, L (la: the note A), O (do: the note C), E: A G A C E. In the wrong order, as the two mapmakers wrote their initials, it is
C G A, E A. One instrument copies what another has just played (that is what the story is about); the rival plays the same tune on a muted trumpet;
when the town is real, it sounds whole and warm for the first time; when the name is deleted, the notes go one after the other. The end leads into the beginning.
"""
import pathlib
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

import numpy as np
import soundfile as sf
from clock import SCORE, film
from instruments import SR, bandpass, env, highpass, lowpass, place, reverb, rng
from orchestra import GM, Kit, Part
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfiltfilt

GM.update(piano=0, rhodes=4, celesta=8, glock=9, vibes=11, marimba=12, nylon=24, jazz=26, clean=27, upright=32, cello=42, tremolo=44, pizz=45, harp=46, strings=48, slow=49, mute=59, horn=60, bassoon=70, clarinet=71, flute=73, square=80, warm=89)
ROOT = pathlib.Path(__file__).resolve().parent.parent
M, S, DUR, BEAT, SAID = SCORE["marks"], SCORE["stage"], SCORE["duration"], SCORE["beat"], SCORE["said"]
TAIL, N = 6, round(DUR * SR)
ease = lambda x: x * x * (3 - 2 * x)
TUNE = ("A4", "G4", "A4", "C5", "E5")

# ---- moments that the pictures set (lens/shots.h)
D_ = M["phone"] - M["flip"]; Q = D_ / 3.3
PAGES = [M["flip"] + x * Q for x in (0.42, 0.92, 1.33, 1.68, 1.99, 2.27, 2.52)]
FALLS = [M["fall"] + x + 0.30 for x in (0.10, 0.20, 0.28, 0.46, 0.66, 0.74, 0.86)]              # sign, lamp, near trees, house, trees, moon, sky
WIPED = [M["wipe"] + 0.14 * k for k in range(5)]
LIE, COIN_FALLS = M["flip"] - 0.28, M["dawn"] + 0.15


def _strips():
    """When each of the false streets curls away (the same numbers as in lens/shots.h: hf(k, 1602))."""
    n = np.fromfile(ROOT / "assets/london/strips.bin", np.int32, 1)[0]; u = np.random.default_rng(3).random(n); return np.sort(M["hundred"] - 0.55 + 2.0 * u ** 0.8)


def window(a, b, rise=0.15, fall=0.15):
    t = np.arange(N + TAIL * SR) / SR; return ease(np.clip((t - a + rise) / rise, 0, 1)) * ease(np.clip((b + fall - t) / fall, 0, 1))


def curve(*points):
    t = np.arange(N + TAIL * SR) / SR; x = np.array([p[0] for p in points], float); y = np.array([p[1] for p in points], float); i = np.clip(np.searchsorted(x, t, "right") - 1, 0, len(x) - 2); u = np.clip((t - x[i]) / (x[i + 1] - x[i]), 0, 1); return y[i] + (y[i + 1] - y[i]) * ease(u)


def buf(): return np.zeros((N + TAIL * SR, 2))


def circle(x):
    """What still rings after the end belongs to the beginning: the film runs in a circle."""
    y = x[:N].copy(); r = x[N:]; y[: len(r)] += r; return y


def secs(d): return np.arange(int(d * SR)) / SR


# ---------------------------------------------------------------- the music
CHORD = {"Am": "A2 C4 E4 G4", "D7": "D2 C4 F#4 A4", "F": "F2 C4 E4 A4", "E7": "E2 B3 D4 G#4", "Dm": "D2 C4 F4 A4", "C": "C3 C4 E4 G4", "G": "G2 B3 D4 G4", "Dm6": "D2 B3 F4 A4", "Am/G": "G2 C4 E4 A4", "F#o": "F#2 C4 E4 A4", "Am9": "A2 B3 C4 E4", "E7s": "E2 A3 D4 G4"}
WALKS = {"Am": "A2 C3 D3 E3", "D7": "D2 F#2 A2 C3", "F": "F2 A2 C3 A2", "E7": "E2 G#2 B2 D3", "Dm": "D2 F2 A2 F2", "C": "C2 E2 G2 A2", "G": "G2 B2 D3 B2", "Dm6": "D2 A2 B2 A2"}


def music():
    B = BEAT; b = lambda k: round(M[k] / B); T = lambda x: x * B; swing = lambda x: T(int(x) + (0.62 if x % 1 >= 0.5 else 0))
    P = {k: Part(k) for k in ("vibes", "clarinet", "mute", "upright", "pizz", "cello", "tremolo", "slow", "strings", "horn", "harp", "marimba", "glock", "nylon", "celesta", "flute", "bassoon", "piano", "rhodes", "clean", "square", "jazz", "warm")}; kit = Kit()
    def tune(p, at, step, loud, notes=TUNE, last=2.0, up=0):
        for i, n in enumerate(notes): P[p].note(n if not up else _up(n, up), at + i * step, step * (last if i == len(notes) - 1 else 0.95), loud + (8 if i == len(notes) - 1 else 0))
    def bass(beat, chord, n=4, loud=92):
        for i, x in enumerate(WALKS[chord].split()[:n]): P["upright"].note(x, T(beat + i), B * 0.92, loud - (0 if i % 2 == 0 else 8))
    def comp(p, beat, chord, at=(1.5, 3.5), loud=58, long=0.5):
        for x in at: P[p].chord(" ".join(CHORD[chord].split()[1:]), swing(beat + x), B * long, loud)
    def brushes(beat, n=4, loud=70, busy=False):
        for i in range(n):
            kit.note(40, T(beat + i), 0.5, loud * 0.55); kit.note(51, T(beat + i), 0.4, loud * 0.62)
            if i % 2: kit.note(38, T(beat + i), 0.3, loud * 0.95); kit.note(44, T(beat + i), 0.2, loud * 0.6)
            if i % 2 or busy: kit.note(51, swing(beat + i + 0.5), 0.3, loud * 0.48)
    # 1 dusk: the tune as in a dream, but its last note never comes; a low A; the spring is wound
    tune("vibes", 0.10, 0.34, 54, TUNE[:4], 1.6); P["cello"].note("A2", 0.0, 2.2, 58).swell(0, 2.2, 96, 30); P["upright"].note("A1", 0.95, 2.4, 70)
    P["tremolo"].chord("A2 E3 C4", 2.05, M["reveal"] - 2.0, 62).swell(2.05, M["reveal"], 24, 112); P["pizz"].chord("A2 E3 A3", M["reveal"], 0.4, 100); P["glock"].note("E6", M["reveal"] + 0.02, 1.0, 58)
    # 2 the filling station: bass and brushes; paper birds
    g, l = b("gas"), b("light")
    for k, x in enumerate(range(g, l, 4)):
        c = ("Am", "D7")[k % 2]; n = min(4, l - x); bass(x, c, n); brushes(x, n, 74, busy=k > 0); comp("vibes", x, c, (0.5, 2.5) if n == 4 else (0.5,), 54)
    tune("clarinet", T(g + 1), B / 2, 66); tune("clarinet", T(g + 4), B / 2, 72, ("C5", "A4", "G4", "A4", "D5")); P["slow"].chord("A3 C4 E4 A4", M["billions"] - 1.6, M["light"] - M["billions"] + 1.7, 72).swell(M["billions"] - 1.6, M["light"], 20, 116)
    for i in range(22): P["harp"].note(("A3", "C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6", "G6", "A6")[min(15, int(i * 0.75))], M["billions"] - 0.42 + i * 0.038, 1.2, 46 + i * 2)
    # 3 the light table: a canon. The second one copies the first
    s, e = b("light"), b("names"); C = ("F", "E7")
    line = [(0, "A4"), (0.5, "G4"), (1, "A4"), (1.5, "C5"), (2, "E5"), (3, "D5"), (3.5, "C5"), (4, "B4"), (4.5, "G#4"), (5, "B4"), (5.5, "D5"), (6, "E5"), (7, "C5"), (8, "A4")]
    for x, n in line:
        if s + x < e - 0.5: P["clarinet"].note(n, swing(s + x), B * 0.46, 74)
        if s + x + 2 < e - 0.3: P["vibes"].note(n, swing(s + x + 2), B * 0.7, 64)
        if s + x + 4 < e - 0.2: P["pizz"].note(n, swing(s + x + 4), 0.2, 58)
    for k, x in enumerate(range(s, e, 4)): bass(x, C[k % 2], min(4, e - x), 80); brushes(x, min(4, e - x), 56)
    for i, n in enumerate("A4 C5 D5 E5 G5 A5 C6 D6 E6".split()): P["vibes"].note(n, M["sheets"] + 0.40 + 0.185 * i, 0.9, 62 + 4 * i); P["harp"].note(n, M["sheets"] + 0.40 + 0.185 * i, 0.9, 54 + 4 * i)          # a tower of maps: a note for every floor
    # 4 two names: walking bass; then every letter is its note, and when they jump into place, so do the notes
    s, o = b("names"), b("o")
    for k, x in enumerate(range(s, o - 1, 4)): c = ("Am", "Dm")[k % 2]; n = min(4, o - 1 - x); bass(x, c, n, 88); brushes(x, n, 60); comp("jazz", x, c, (0.5, 2.5) if n > 2 else (0.5,), 50)
    P["bassoon"].line([("A2", T(s + 1)), ("G2", T(s + 1.5)), ("A2", T(s + 2)), ("C3", T(s + 2.5)), ("E3", T(s + 3)), (None, T(s + 4.6))], 66)
    for k, n in zip("ogle" + "a", ("C5", "G4", "A4", "E5", "A4")): P["marimba"].note(n, M[k] + 0.02, 0.8, 104); P["pizz"].note(_up(n, -12), M[k] + 0.02, 0.3, 88); P["glock"].note(_up(n, 12), M[k] + 0.02, 0.8, 44)
    P["tremolo"].chord("E3 B3 E4", M["a"] + 0.25, M["lock"] - M["a"] - 0.3, 60).swell(M["a"] + 0.25, M["lock"], 30, 112)
    for i in range(9): P["marimba"].note(("E4", "G4", "A4", "C5", "D5", "E5", "G5", "A5", "C6")[i], M["lock"] - 0.58 + i * 0.058, 0.12, 62 + 3 * i)
    for i, n in enumerate(TUNE): P["vibes"].note(n, M["lock"] + i * 0.062, 1.2, 92); P["marimba"].note(n, M["lock"] + i * 0.062, 0.5, 90); P["glock"].note(_up(n, 12), M["lock"] + i * 0.062, 1.0, 56)
    P["strings"].chord("A2 E3 A3 C4 E4", M["lock"] + 0.25, 0.42, 92); P["horn"].chord("A3 E4", M["lock"] + 0.25, 0.42, 78)
    # 5 ink, hills, an empty crossroads: the strings open
    a, z = M["cross"] + 0.10, M["wait"]; w = (z - a) / 3
    for k, (low, c) in enumerate((("F2 C3", "A3 C4 F4 A4"), ("C2 G2", "G3 C4 E4 G4"), ("G2 D3", "G3 B3 D4 G4"))): P["slow"].chord(c, a + k * w, w * 1.05, 82); P["cello"].chord(low, a + k * w, w * 1.05, 78)
    P["slow"].swell(a, a + 1.6, 40, 118).swell(a + 1.6, z - 1.2, 118, 74).swell(z - 1.2, z, 74, 0); P["cello"].swell(a, a + 1.4, 50, 112).swell(z - 1.4, z, 100, 0)
    for n, x, d in zip(("A4", "G4", "A4", "C5", "E5", "D5", "B4", "G4"), (0.15, 0.62, 0.94, 1.40, 2.02, 4.3, 5.0, 5.7), (0.45, 0.30, 0.45, 0.6, 2.1, 0.7, 0.7, 1.1)): P["horn"].note(n, a + x, d, 80); P["flute"].note(_up(n, 12), a + x, d, 54)
    for i in range(int((z - a - 1.5) / (B / 2))): P["harp"].note(("F3 C4 F4 A4 C5 A4 F4 C4", "C3 G3 C4 E4 G4 E4 C4 G3", "G3 D4 G4 B4 D5 B4 G4 D4")[min(2, int(i * B / 2 / w))].split()[i % 8], a + i * B / 2, 0.9, 50)
    # 6, 7 only a clock; then the same tune on somebody else's instrument
    a, z = M["glass"], M["snap"]; P["mute"].line([("A4", a + 1.05), ("G4", a + 1.40), ("A4", a + 1.62), ("C5", a + 1.98), ("E5", a + 2.42), (None, z - 0.02)], 84); P["mute"].swell(a + 2.42, z, 74, 124)
    P["tremolo"].chord("E3 G#3 D4", a + 0.4, z - a - 0.42, 58).swell(a + 0.4, z, 14, 124); P["cello"].note("E2", a + 0.4, z - a - 0.42, 70).swell(a + 0.4, z, 24, 118); [kit.note(38, z - 0.62 + 0.062 * i, 0.05, 26 + 7 * i) for i in range(10)]
    # 8 "we copied nothing": on tiptoe
    a, z = b("slide") - 1, b("race")
    for k, x in enumerate(range(a, z, 2)): c = ("Dm6", "E7")[k // 2 % 2]; W = WALKS[c].split(); P["pizz"].note(W[(k % 2) * 2], T(x), 0.2, 88); P["upright"].note(W[(k % 2) * 2], T(x), B * 0.7, 76); [P["pizz"].chord(" ".join(CHORD[c].split()[1:3]), T(x + 1), 0.15, 62) if x + 1 < z else None]
    P["bassoon"].line([("D3", T(a + 1.5)), ("F3", swing(a + 2)), ("E3", swing(a + 2.5)), ("D3", T(a + 3)), ("B2", swing(a + 3.5)), ("G#2", T(a + 4)), (None, T(a + 5))], 72, 0.6); [kit.note(37, T(x + 0.5), 0.1, 50) for x in range(a + 1, z)]
    # 9 the drive, twice as busy; it breaks off before the house
    a, z = M["race"], M["real"] - 0.78; h = B / 4; n = int((z - a) / h)
    for i in range(n):
        t, k = a + i * h, 0.55 + 0.45 * i / n; P["pizz"].note(("A3", "E4", "A4", "E4", "G3", "E4", "G4", "E4", "A3", "E4", "A4", "C5", "E5", "C5", "A4", "E4")[i % 16], t, 0.09, 88 * k)
        if i % 2 == 0: P["upright"].note(("A2", "A2", "C3", "A2", "D3", "A2", "D#3", "E3")[i // 2 % 8], t, h * 1.7, 100 * k + 10); kit.note(42, t, 0.1, 62 * k); kit.note(51, t, 0.1, 58 * k)
        if i % 4 == 2: kit.note(38, t, 0.1, 96 * k)
        if i % 4 == 0: kit.note(36, t, 0.1, 78 * k)
    tune("mute", a + 4 * h, 2 * h, 84); tune("clarinet", a + 5 * h, 2 * h, 74); tune("mute", a + 16 * h, h * 1.0, 90, up=3) if n > 21 else None; P["strings"].chord("A3 C4 E4", a, 0.25, 92); P["strings"].chord("A3 C4 E4 A4", a + 8 * h, 0.25, 96); P["tremolo"].chord("A3 D#4 F#4", z - 1.1, 1.1, 74).swell(z - 1.1, z, 40, 122)
    # 10 the town is real: the tune, whole and warm; its last note is the word
    a, z = M["real"], M["named"]; st = (z - a) / 4; end = M["porch"]
    for p, u, lo in (("horn", 0, 84), ("vibes", 12, 62), ("cello", -12, 76)): [P[p].note(_up(n, u), a + i * st, st * 1.02 if i < 4 else end - z + 0.4, lo) for i, n in enumerate(TUNE)]
    P["slow"].chord("F2 C3 A3 C4 E4", a, 2 * st, 84).chord("G2 D3 G3 B3 D4", a + 2 * st, 2 * st, 84).chord("C3 G3 C4 E4 G4", z, end - z + 0.5, 90).swell(a, a + 0.8, 56, 112); [P["harp"].note(x, z + 0.045 * i, 1.4, 62) for i, x in enumerate("C3 G3 C4 E4 G4 C5 E5 G5 C6".split())]
    # 11 the usual story: friendly
    s, e = b("porch"), b("deed"); C = ("C", "Am", "F", "G")
    for k, x in enumerate(range(s, e, 4)): c = C[k % 4]; n = min(4, e - x); bass(x, c, n, 82); brushes(x, n, 60); comp("nylon", x, c, (0.5, 1.5, 2.5, 3.5)[:n], 56, 0.4)
    for x, n, d in ((1, "E5", 0.45), (1.5, "D5", 0.4), (2, "C5", 0.8), (3, "G4", 0.45), (3.5, "A4", 0.4), (4, "C5", 1.2), (5.5, "A4", 0.4), (6, "G4", 0.45), (6.5, "A4", 0.4), (7, "C5", 0.45), (7.5, "D5", 0.4), (8, "E5", 1.6), (9.5, "G5", 0.4), (10, "E5", 0.8)):
        if s + x < e - 0.4: P["clarinet"].note(n, swing(s + x), B * d, 68)
    # 12 "suspects something else": a line that sinks by half tones; it breaks off before "never"
    a, z = M["deed"] + 0.45, M["dawn"] - 0.14; W = (z - a) / 5
    for k, (n, c) in enumerate((("A2", "C4 E4"), ("G2", "C4 E4"), ("F#2", "C4 E4"), ("F2", "C4 D4"), ("E2", "B3 D4"))):
        t = a + k * W; P["cello"].note(n, t, W * 1.02, 82); P["upright"].note(_up(n, -12) if n[0] in "AG" else n, t, W * 0.8, 84); P["vibes"].chord(c, t + W * 0.5, W * 0.6, 48); P["tremolo"].chord(c, t, W, 40 + 5 * k); P["bassoon"].note(_up(n, 12), t + W * 0.25, W * 0.5, 58)
        [kit.note(42, t + W * x / 4, 0.05, 40 + (8 if x == 2 else 0)) for x in range(4)]
    P["tremolo"].swell(a, M["shadow"], 40, 70).swell(M["shadow"], z, 70, 122); P["slow"].note("E6", M["shadow"], z - M["shadow"], 40).swell(M["shadow"], z, 10, 90)
    P["piano"].chord("A2 E3 B3 C4", SAID["never"][3] + 0.05, 2.0, 50); P["vibes"].note("E5", SAID["never"][3] + 0.35, 1.6, 44)
    # 13 seven decades, seven instruments; then the name is taken away, note by note
    for t, p, n, lo in zip(PAGES, ("clarinet", "mute", "vibes", "clean", "rhodes", "square", "piano"), ("A4 C5", "G4 C5", "A4 D5", "C5 E5", "D5 G5", "E5 A5", "G5 C6"), (76, 74, 76, 78, 80, 50, 78)): P[p].chord(n, t + 0.10, 0.34, lo)
    [P["upright"].note(n, PAGES[i] + 0.10, 0.22, 78) for i, n in enumerate(("F2", "G2", "A2", "B2", "C3", "D3", "E3"))]; a, z = M["phone"], M["wipe"]
    P["warm"].chord("C4 E4 G4 D5", a - 0.1, z - a + 0.75, 66).swell(a - 0.1, a + 0.5, 30, 92).swell(z, z + 0.7, 92, 0); [tune("celesta", a + 0.35, 0.28, 60)]
    for t, n in zip(WIPED, reversed(TUNE)): P["celesta"].note(n, t, 0.07, 84); P["pizz"].note(_up(n, -12), t, 0.07, 64)
    # 14 London: a pulse, and a small string for each street that goes
    a, z = M["atlas"], M["fold"]; P["warm"].chord("A2 E3 B3 C4 E4", a, (z - a) * 0.55, 62).chord("F2 C3 A3 C4 G4", a + (z - a) * 0.55, (z - a) * 0.47, 62).swell(a, a + 1.0, 20, 96).swell(z - 0.4, z, 96, 40); P["slow"].chord("A3 E4 B4", a + 0.6, z - a - 0.6, 44)
    for i in range(b("atlas") * 2, b("fold") * 2): P["upright"].note("A2" if i * B / 2 < a + (z - a) * 0.55 else "F2", i * B / 2, B * 0.4, 66); kit.note(42, i * B / 2, 0.05, 34 + 10 * (i % 2))
    r = np.random.default_rng(11); scale = "A3 C4 D4 E4 G4 A4 C5 D5 E5 G5 A5 C6 D6 E6".split()
    for t in _strips(): P["harp" if r.random() < 0.5 else "pizz"].note(scale[int(r.integers(2, 14))], float(t) + 0.12, 0.4, int(r.integers(44, 72)))
    # 15 one quiet bar
    a = M["fold"]; tune("vibes", a + 0.35, 0.36, 56, last=3.0); P["nylon"].chord("C3 G3 C4 E4", a + 0.35, 1.4, 54).chord("F2 C3 A3 C4", a + 1.79, 1.4, 52); P["glock"].note("C6", M["cover"] + 0.02, 1.0, 40)
    # 16 everything rises, and stops on an open chord; the first picture answers
    a, z = M["ring"], DUR - 0.34; h = (z - a) / 2; P["tremolo"].chord("D3 A3 C4 F4", a, h, 78).chord("E3 B3 D4 A4", a + h, h, 86).swell(a, z, 24, 126); P["slow"].chord("D2 A2 F4 C5", a, h, 76).chord("E2 B2 A4 D5", a + h, h, 88).swell(a, z, 26, 124); P["cello"].note("D2", a, h, 80).note("E2", a + h, h, 92).swell(a, z, 40, 124)
    step = 0.30; t = a + 0.35; k = 0; order = ("clarinet", "vibes", "pizz", "mute", "marimba", "horn", "flute", "celesta")
    while t < z - 0.10: P[order[k // 5 % 8]].note(_up(TUNE[k % 5], (0, 0, 5, 5, 7, 7, 12)[min(6, k // 5)]), t, step * 1.2, 66 + min(40, k)); t += step; step = max(0.085, step * 0.955); k += 1
    [P["harp"].note(x, z - 0.62 + 0.031 * i, 0.8, 50 + 2 * i) for i, x in enumerate("E3 A3 B3 D4 E4 A4 B4 D5 E5 A5 B5 D6 E6 A6 B6 D7 E7".split())]; [kit.note(38, z - 1.2 + 1.2 * i / 20, 0.05, 20 + 4 * i) for i in range(20)]

    mix = dict(vibes=(0.62, 0.25, 0.30), clarinet=(0.60, -0.25, 0.22), mute=(0.42, 0.2, 0.25), upright=(1.05, 0, 0.06), pizz=(0.72, -0.3, 0.24), cello=(0.62, 0.15, 0.24), tremolo=(0.46, -0.1, 0.30), slow=(0.60, 0, 0.34), strings=(0.62, 0, 0.26), horn=(0.62, -0.2, 0.36), harp=(0.74, 0.35, 0.30), marimba=(0.70, -0.15, 0.18), glock=(0.34, 0.3, 0.36),
               nylon=(0.75, 0.3, 0.16), celesta=(0.62, 0.15, 0.30), flute=(0.42, 0.3, 0.34), bassoon=(0.52, -0.3, 0.18), piano=(0.62, 0, 0.26), rhodes=(0.60, 0.2, 0.16), clean=(0.55, 0.25, 0.18), square=(0.20, 0.1, 0.16), jazz=(0.66, 0.3, 0.14), warm=(0.70, 0, 0.26))
    names = [k for k in P if P[k].events]
    with ThreadPoolExecutor(4) as pool: played = dict(zip(names + ["kit"], pool.map(lambda x: x.play(DUR + TAIL), [P[k] for k in names] + [kit])))
    dry, wet = buf(), buf()
    for k in names: g, pan, w = mix[k]; x = played[k]; x = x[:, :2] * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.41 * g; dry += x * (1 - w * 0.5); wet += x * w
    dry += played["kit"] * 0.62; wet += played["kit"] * 0.05; out = dry + reverb(wet, 2.2, 1.0)[: len(wet)] * 0.62
    stop = lambda t, back, low=0.02, quick=0.03: 1 - (1 - low) * window(t, back, quick, 0.35)                                    # the music is cut off: after the bang, before the house, before "never", when the name is gone
    out *= (stop(M["snap"] + 0.02, M["snap"] + 1.35, 0.03) * stop(M["real"] - 0.74, M["real"] - 0.20, 0.05, 0.08) * stop(M["dawn"] - 0.12, SAID["never"][3] - 0.10, 0.03) * stop(WIPED[-1] + 0.10, M["atlas"] - 0.15, 0.02, 0.10) * stop(DUR - 0.30, DUR + 0.2, 0.22, 0.05))[:, None]
    return circle(out)


def _up(n, k):
    """A note, k half tones higher."""
    S_ = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}; v = S_[n[0]] + n.count("#") + 12 * (int(n[-1]) + 1) + k; return ("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")[v % 12] + str(v // 12 - 1)


# ---------------------------------------------------------------- the sound of what is seen
def rush(d, lo, hi, peak=0.6, pan=(0, 0)):
    """Air rushing past: noise whose colour rises and falls."""
    n = int(d * SR); t = np.arange(n) / n; x = rng.standard_normal(n); out = np.zeros(n); steps = 28
    for k in range(steps):
        a, b = k * n // steps, (k + 1) * n // steps; c = lo * (hi / lo) ** np.exp(-((k / steps - peak) / 0.33) ** 2); out[a:b] = bandpass(x[max(0, a - 800) : b], c * 0.6, c * 1.7)[-(b - a) :]
    out *= np.where(t < peak, (t / peak) ** 2.2, ((1 - t) / (1 - peak)) ** 1.6); p = np.linspace(pan[0], pan[1], n); return np.stack([out * np.cos((p + 1) * np.pi / 4), out * np.sin((p + 1) * np.pi / 4)], 1) * 1.6


def burst(d, lo, hi, fall, attack=0.004):
    t = secs(d); return np.stack([bandpass(rng.standard_normal(len(t)), lo, hi) for _ in range(2)], 1) * (np.minimum(1, t / attack) * np.exp(-t * fall))[:, None]


def noise(d, lo, hi, order=2):
    n = int(d * SR); return np.stack([bandpass(rng.standard_normal(n + 2000), lo, hi, order)[2000:] for _ in range(2)], 1)


def slowly(n, speed, low=0.4):
    k = np.arange(int(n / SR * speed) + 4); y = rng.random(len(k)); return low + (1 - low) * np.interp(np.arange(n) / SR * speed, k, np.convolve(y, np.ones(2) / 2, "same"))


def knock(f=1900, d=0.09, size=1.0):
    t = secs(d); return size * (sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 60), (1.62, 0.6, 80), (2.41, 0.4, 110))) * 0.5 + bandpass(rng.standard_normal(len(t)), 700, 5200) * np.exp(-t * 140))


def stone(size=1.0, f=170):
    t = secs(0.55); return size * (np.sin(2 * np.pi * np.cumsum(f * 0.45 + f * np.exp(-t * 40)) / SR) * np.exp(-t * 14) + 0.7 * bandpass(rng.standard_normal(len(t)), 140, 1700) * np.exp(-t * 26))


def ring(f=1250, d=2.2, size=1.0):
    """A blow on metal: a long clear ring."""
    t = secs(d); return size * sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 2.0), (2.76, 0.55, 3.4), (5.4, 0.28, 6), (8.93, 0.12, 10))) * np.minimum(1, t / 0.002)


def crickets(d):
    """Three insects that do not agree."""
    n = int(d * SR); out = np.zeros((n, 2)); t = np.arange(n) / SR
    for f, every, at, pan, g in ((4350, 0.62, 0.05, -0.6, 1.0), (4720, 0.71, 0.31, 0.5, 0.7), (3980, 0.83, 0.18, 0.1, 0.5)):
        x = np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 33 * t - 1.5)) ** 2 * ((t - at) % every < 0.24); x = lowpass(x, 9000); out[:, 0] += x * np.cos((pan + 1) * np.pi / 4) * g; out[:, 1] += x * np.sin((pan + 1) * np.pi / 4) * g
    return out


def paper(d, speed=16, lo=1100, hi=7600):
    """A sheet that is moved: a rustle with small cracks in it."""
    n = int(d * SR); x = noise(d, lo, hi) * (slowly(n, speed, 0.05) ** 1.8)[:, None]; cracks = np.zeros(n); k = rng.integers(0, max(1, n - 400), int(d * 46)); cracks[k] = rng.uniform(0.3, 1.0, len(k)); c = fftconvolve(cracks, np.exp(-secs(0.006) * 700) * rng.standard_normal(int(0.006 * SR)))[:n]; return x + bandpass(c, 1400, 9000)[:, None] * 1.4


def wings(d, points):
    """Many maps that beat like birds. points: [(second, beats per second), ...]"""
    n = int(d * SR); out = np.zeros((n, 2)); t = 0.0; x, y = zip(*points)
    while t < d - 0.09:
        r = np.interp(t, x, y); t += rng.exponential(1 / max(r, 0.5)); a = int(t * SR); m = int(rng.uniform(0.035, 0.075) * SR)
        if a + m >= n: break
        w = bandpass(rng.standard_normal(m), rng.uniform(260, 900), rng.uniform(2200, 6500)) * np.sin(np.linspace(0, np.pi, m)) ** 2 * rng.uniform(0.25, 1.0); p = rng.uniform(-0.9, 0.9); out[a : a + m, 0] += w * np.cos((p + 1) * np.pi / 4); out[a : a + m, 1] += w * np.sin((p + 1) * np.pi / 4)
    return out


def coil(d=1.6, f=310, size=1.0, deep=0.05):
    """A strong spring that sings after a blow."""
    t = secs(d); w = 1 + deep * np.sin(2 * np.pi * 23 * t) * np.exp(-t * 5); ph = 2 * np.pi * np.cumsum(f * w) / SR; return size * sum(g * np.sin(ph * m + m) * np.exp(-t * k) for m, g, k in ((1, 1, 4), (2.31, 0.7, 5), (3.92, 0.5, 6), (6.1, 0.35, 8), (9.4, 0.2, 11))) * np.minimum(1, t / 0.0015)


def bang():
    """The trap: steel on wood on paper."""
    t = secs(1.2); x = 1.5 * np.sin(2 * np.pi * np.cumsum(62 + 130 * np.exp(-t * 34)) / SR) * np.exp(-t * 9) + 1.4 * bandpass(rng.standard_normal(len(t)), 300, 6500) * np.exp(-t * 55) + 0.8 * bandpass(rng.standard_normal(len(t)), 90, 900) * np.exp(-t * 16); k = knock(880, 0.2, 1.6); x[: len(k)] += k; return np.tanh(x * 1.1)


def engine(d, speed):
    """An old six-cylinder from inside. speed(t): 0 to 1."""
    t = secs(d); v = np.array([speed(x) for x in np.linspace(0, d, 200)]); v = np.interp(t, np.linspace(0, d, 200), v); f = 26 + 44 * v; ph = 2 * np.pi * np.cumsum(f) / SR; x = sum(g * np.sin(ph * m + m * m) for m, g in ((1, 0.8), (2, 1.0), (3, 0.9), (4, 0.5), (6, 0.45), (9, 0.2), (12, 0.12))); x = lowpass(np.tanh(x * 0.8) * (0.8 + 0.2 * np.sin(ph * 0.5)), 1100) * (0.35 + 0.65 * v); road = noise(d, 160, 1500) * (v**1.5)[:, None]; return x[:, None] * 0.55 + road * 0.8


def birds(d, count=9):
    out = np.zeros((int(d * SR), 2))
    for _ in range(count):
        a = rng.uniform(0.0, max(0.05, d - 0.5)); f0 = rng.uniform(2700, 4300); pan = rng.uniform(-0.8, 0.8)
        for k in range(int(rng.integers(2, 5))): m = rng.uniform(0.05, 0.11); t = secs(m); f = f0 * (1 + rng.uniform(-0.15, 0.3) * np.sin(np.pi * t / m)); place(out, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / m) ** 1.4, a + k * 0.13, rng.uniform(0.3, 1.0), pan)
    return out


def dollar():
    """A silver coin: it strikes the table, spins, tires, totters ever faster, and lies."""
    a, f, z = M["coin"], COIN_FALLS, LIE; out = buf(); place(out, ring(2950, 1.3), a, 0.8); place(out, knock(3300, 0.05), a, 0.7); [place(out, ring(2950, 0.4), a + x, g) for x, g in ((0.17, 0.35), (0.29, 0.2), (0.38, 0.12))]
    d = f - a; t = secs(d); w = 17 * t - 0.55 * t * t * np.clip(t / 8, 0, 1) ** 2; hum = noise(d, 2400, 7800)[:, 0] * (0.25 + 0.75 * np.abs(np.sin(w)) ** 3) * np.clip(t / 0.3, 0, 1) * 0.35; tone = sum(np.sin(2 * np.pi * q * t) * g for q, g in ((2950, 0.5), (4710, 0.35), (7630, 0.15))) * (0.2 + 0.8 * np.abs(np.sin(w)) ** 2) * 0.16; place(out, hum + tone, a, 0.55)
    t, k = f, 0
    while t < z - 0.004: u = (t - f) / (z - f); rate = 5.5 + 46 * u**2.2; place(out, knock(2700 + 500 * u, 0.045, 0.75) + 0.25 * ring(3100 + 380 * u, 0.045), t, 0.42 * (1 - 0.55 * u), 0.12 * (-1) ** k); t += 1 / rate; k += 1
    place(out, knock(2200, 0.06), z, 0.5); return out


def tear(d=0.44):
    t = secs(d); n = len(t); teeth = (rng.random(n) < np.interp(t, [0, d * 0.7, d], [120, 900, 300]) / SR).astype(float); x = fftconvolve(teeth * rng.uniform(0.5, 1.5, n), np.exp(-secs(0.010) * 520) * rng.standard_normal(int(0.010 * SR)))[:n]; return np.stack([bandpass(x, 500, 6200), bandpass(np.roll(x, 60), 600, 5800)], 1) * 1.7 + burst(d, 900, 6000, 3.0, 0.02) * 0.6


def flick(d=0.24, up=True):
    """A page is turned."""
    n = int(d * SR); t = np.arange(n) / n; x = rush(d, 700 if up else 4200, 5200 if up else 900, 0.62)[:n]; return x * 1.2 + paper(d, 40)[:n] * (np.sin(np.pi * t) ** 1.5)[:, None] * 0.7


def puff(size=1.0, f=95):
    """A card falls flat: air, and a little weight."""
    t = secs(0.45); return size * (np.sin(2 * np.pi * np.cumsum(f * 0.6 + f * np.exp(-t * 45)) / SR) * np.exp(-t * 20) * 0.8 + bandpass(rng.standard_normal(len(t)), 160, 2600) * np.exp(-t * 30) + 0.35 * bandpass(rng.standard_normal(len(t)), 90, 500) * np.exp(-t * 9))


def curl():
    d = rng.uniform(0.10, 0.20); return rush(d, rng.uniform(900, 1700), rng.uniform(4200, 7800), 0.7)


def hum(d):
    """A city from above, at night."""
    n = int(d * SR); x = noise(d, 70, 420) * slowly(n, 0.9, 0.5)[:, None] + noise(d, 420, 1500) * (slowly(n, 1.4, 0.05) ** 2)[:, None] * 0.35; return x


def effects():
    """Every sound belongs to something seen (lens/*.h)."""
    out = buf(); put = lambda a, x, g, pan=0.0: place(out, x, max(0.0, a), g, pan)
    whoosh = lambda a, d, lo, hi, peak=0.6, g=0.3, pan=(0, 0): put(a, rush(d, lo, hi, peak, pan), g)
    def bed(a, b, x, g, rise=0.3, fall=0.3): a0 = max(0.0, a - rise); d = b + fall - a0; put(a0, x(d) * env(int(d * SR), min(rise, 0.02 if a - rise < 0 else rise), fall)[:, None], g)
    wind = lambda d: noise(d, 140, 900) * slowly(int(d * SR), 1.2, 0.3)[:, None] + noise(d, 900, 2600) * (slowly(int(d * SR), 1.9, 0.05) ** 2)[:, None] * 0.35; room = lambda d: noise(d, 80, 420)
    # 1 dusk with crickets; the town is flat: they stop dead, card creaks, the camera flies behind the scenery
    bed(0.0, 0.92, crickets, 0.075, 0.0, 0.03); bed(0.0, 0.9, room, 0.02, 0, 0.2); [put(t, knock(f, 0.05), 0.12, p) for t, f, p in ((0.95, 900, 0.3), (1.02, 1250, -0.2))]; put(0.86, paper(0.7), 0.13, 0.3); whoosh(0.35, 1.5, 180, 2200, 0.62, 0.20, (0.6, -0.4)); whoosh(1.7, 1.6, 160, 1800, 0.55, 0.17, (-0.5, 0.5)); put(2.0, paper(0.6), 0.07, -0.4); bed(1.0, M["gas"], room, 0.012, 0.3, 0.1)
    whoosh(2.95, 1.7, 140, 2400, 0.82, 0.24, (0.3, 0)); put(M["reveal"] - 0.15, coil(2.0, 240, 0.7, 0.09), 0.10, 0.2); put(M["reveal"] - 0.02, stone(0.7, 130), 0.24)
    # 2 the filling station: the lamp, the pump, the rack; then all the maps fly
    a, z = M["gas"], M["light"]; put(a - 0.02, ring(1960, 1.4), 0.07); put(a + 0.02, ring(2470, 1.2), 0.04); whoosh(a - 0.05, 0.5, 300, 3000, 0.45, 0.22); bed(a + 0.1, a + 2.2, lambda d: np.stack([np.sin(2 * np.pi * 120 * secs(d)) + 0.4 * np.sin(2 * np.pi * 240 * secs(d))] * 2, 1), 0.007, 0.1, 0.5); put(a + 0.90, flick(0.22), 0.24, 0.3)
    d = z - a - 1.0; put(a + 1.0, wings(d, [(0, 6), (0.7, 40), (1.5, 110), (3.0, 190), (d, 260)]) * env(int(d * SR), 0.2, 0.25)[:, None], 0.27); bed(a + 1.9, z, wind, 0.075, 0.6, 0.2); whoosh(a + 1.35, 1.8, 120, 2600, 0.55, 0.38, (0, 0.2)); whoosh(M["billions"] - 0.8, 1.7, 90, 1500, 0.55, 0.26)
    whoosh(z - 0.60, 0.70, 500, 5600, 0.86, 0.36, (-0.5, 0.0)); put(z - 0.50, paper(0.55, 34), 0.22, -0.2); put(z + 0.02, puff(0.8, 120), 0.30)
    # 3 sheets slide over the light table; at the end they clap together
    bed(z + 0.1, M["names"], room, 0.010, 0.2, 0.05); put(z + 0.22, paper(1.7, 12) * np.linspace(1, 0.1, int(1.7 * SR))[:, None], 0.11, 0.4); whoosh(z + 0.2, 1.7, 700, 2600, 0.35, 0.09, (0.8, 0))
    for k in range(9): t = M["sheets"] - 0.10 + 0.185 * k; whoosh(t, 0.62, 500, 3600, 0.45, 0.17, (0.9 * (-1) ** k, 0)); put(t + 0.50, puff(0.35 + 0.03 * k, 150 - 6 * k), 0.17, 0.2 * (-1) ** k)
    t = M["names"] - 0.12; whoosh(t - 0.32, 0.34, 300, 5200, 0.92, 0.34); [put(t - 0.09 + 0.010 * i, puff(0.4, 160 - 6 * i), 0.10) for i in range(9)]; put(t, stone(0.9, 210), 0.40); put(t, burst(0.35, 500, 7000, 14), 0.26); put(t, ring(1650, 0.5), 0.05)
    # 4 names; five blocks jump up, whirl, lock; the row is the stamp
    bed(t + 0.2, M["cross"] - 0.1, room, 0.010, 0.2, 0.05); [put(x, noise(0.2, 1500, 6500) * env(int(0.2 * SR), 0.03, 0.12)[:, None], 0.035, p) for x, p in ((t + 0.7, -0.3), (t + 1.2, 0.2))]; whoosh(t + 1.55, 1.0, 200, 1800, 0.5, 0.16)
    for i in range(5): x = film(SCORE["stage"]["names"] + 0.20 + 0.30 * i); put(x - 0.004, knock(1240 - 95 * i, 0.12, 1.35), 0.17 + 0.035 * i, -0.15); put(x, stone(0.45, 190 - 14 * i), 0.10 + 0.03 * i, -0.1); whoosh(x - 0.20, 0.21, 500, 2400, 0.92, 0.05 + 0.012 * i)          # the blocks fall into the sheet: office::lands in lens/shots.h
    for k, f in zip("ogle" + "a", (1180, 1040, 1100, 1260, 1000)): put(M[k] - 0.01, knock(f, 0.10, 1.2), 0.20, -0.2); put(M[k], stone(0.5, 180), 0.15, -0.2); put(M[k] + 0.16, knock(f * 0.8, 0.06), 0.09, -0.2)
    [put(M["o"] - 0.95 + 0.13 * i + 0.16, knock(760 + 60 * i, 0.05), 0.11, -0.2) for i in range(5)]
    whoosh(M["lock"] - 0.66, 0.58, 300, 3000, 0.55, 0.20, (-0.5, 0.3)); [put(M["lock"] - 0.05 + 0.022 * i, knock(900 + 120 * i, 0.08, 1.1), 0.20, -0.3 + 0.15 * i) for i in range(5)]; put(M["lock"] + 0.02, stone(0.7, 130), 0.24)
    c = M["cross"]; whoosh(c - 0.46, 0.50, 180, 2600, 0.92, 0.40); put(c + 0.03, stone(1.8, 92), 0.36); put(c + 0.03, puff(1.6, 80), 0.26); put(c + 0.16, noise(0.35, 900, 4200) * env(int(0.35 * SR), 0.05, 0.25)[:, None], 0.05)
    # 5 up from the wet ink; the hills rise in layers; trees unfold; a ball of paper rolls through
    whoosh(c + 0.25, 1.9, 140, 2200, 0.62, 0.40); bed(c + 0.9, M["wait"] - 0.05, wind, 0.085, 0.8, 0.06); put(c + 0.42, paper(1.5, 14, 500, 5200), 0.17); [put(c + 0.45 + 0.10 * i, puff(0.3, 130), 0.09, rng.uniform(-0.6, 0.6)) for i in range(14)]
    [put(c + 2.05 + rng.random() ** 0.7 * 1.2, puff(0.25, rng.uniform(170, 300)), 0.07, rng.uniform(-0.8, 0.8)) for _ in range(46)]; whoosh(c + 1.9, 1.1, 200, 2000, 0.5, 0.20); [put(c + 2.5 + 0.604 * i, paper(0.16, 40, 900, 6000) * env(int(0.16 * SR), 0.004, 0.12)[:, None], 0.20, -0.6 + 0.25 * i) for i in range(1, 6)]; whoosh(c + 4.4, 2.6, 130, 1300, 0.5, 0.17)
    # 6 nothing but a clock
    a, z = M["wait"], M["glass"]; T_ = [x for x in np.arange(a + 0.08, z + 0.2, 0.5)]; [put(x, knock(2500 if i % 2 else 2050, 0.05), 0.24, 0.15) for i, x in enumerate(T_)]; [put(x, knock(620, 0.05), 0.08, 0.15) for x in T_]; bed(a, z, room, 0.008, 0.05, 0.1)
    # 7 the lens glides over the rival's map; the spring creaks; the bang
    z = M["snap"]; put(M["glass"] + 0.0, paper(2.2, 9, 1800, 8200) * env(int(2.2 * SR), 0.1, 0.8)[:, None], 0.050); put(M["glass"] + 0.05, sum(np.sin(2 * np.pi * f * secs(2.5)) for f in (3170, 3185)) * env(int(2.5 * SR), 0.4, 1.4) * 0.5, 0.010); put(M["glass"] + 2.35, ring(3400, 0.9), 0.05); [put(z + x, knock(f, 0.07), g, 0.1) for x, f, g in ((-0.95, 700, 0.05), (-0.55, 760, 0.07), (-0.25, 820, 0.10))]; bed(M["glass"], z - 0.1, room, 0.010, 0.1, 0.05)
    whoosh(z - 0.17, 0.17, 600, 6500, 0.95, 0.34); put(z - 0.15, coil(0.2, 420, 0.8, 0.1), 0.20); put(z, bang(), 1.30); put(z, coil(2.0, 268, 1.0, 0.06), 0.34, 0.2); put(z + 0.004, ring(1430, 1.2), 0.08); [put(z + 0.10 + x, paper(0.14, 50), g, p) for x, g, p in ((0.02, 0.10, -0.4), (0.12, 0.08, 0.5), (0.25, 0.05, 0.1))]; [put(z + x, stone(g, 160), 0.24) for x, g in ((0.092, 0.7), (0.185, 0.4), (0.277, 0.2))]
    # 8 the map is pulled out; the lamp goes off
    a = M["slide"]; put(a - 0.05, paper(1.45, 11, 700, 6500) * env(int(1.45 * SR), 0.15, 0.4)[:, None], 0.20, 0.0); whoosh(a - 0.05, 1.5, 300, 1900, 0.45, 0.16); whoosh(a + 1.2, 1.5, 200, 1600, 0.6, 0.18); put(M["race"] - 0.36, knock(1500, 0.05), 0.20, -0.3); put(M["race"] - 0.33, knock(980, 0.05), 0.14, -0.3)
    # 9 the drive
    a, z = M["race"], M["real"]; D = z - a; speed = lambda x: np.interp(x, [0, 0.35, D * 0.68, D * 0.86, D + 0.1, D + 0.6], [0.35, 0.9, 1.0, 0.45, 0.10, 0.0]); put(a - 0.12, engine(D + 0.7, lambda x: speed(x - 0.12)) * env(int((D + 0.7) * SR), 0.12, 0.35)[:, None], 0.30); bed(a, z - 1.1, wind, 0.085, 0.1, 0.5)
    x = a + 0.15
    while x < z - 0.9: whoosh(x - 0.10, 0.24, 260, 2400, 0.5, rng.uniform(0.10, 0.22), (-0.2, -0.9) if rng.random() < 0.5 else (0.2, 0.9)); x += rng.uniform(0.10, 0.22)
    put(z - 1.05, noise(1.1, 900, 4600) * (np.linspace(1, 0, int(1.1 * SR)) ** 1.3 * slowly(int(1.1 * SR), 40, 0.3))[:, None], 0.085); put(z + 0.02, stone(0.35, 90), 0.18); [put(z + 0.2 + t, knock(f, 0.05), 0.035, 0.2) for t, f in ((0.35, 1700), (0.62, 1650), (1.05, 1600))]
    # 10 morning; a jump to the name
    b = M["porch"]; bed(z - 0.75, b, lambda d: birds(d, 9), 0.050, 0.3, 0.2); bed(z - 0.6, b, wind, 0.024, 0.4, 0.2); whoosh(M["named"] - 0.14, 0.5, 240, 3400, 0.6, 0.30); put(M["named"] + 0.30, stone(0.5, 120), 0.18)
    # 11 the porch
    z = M["deed"]; put(b, burst(0.2, 1200, 7000, 22), 0.08); put(b + 0.1, paper(0.8, 7), 0.05, 0.2); bed(b + 0.1, z - 0.05, lambda d: birds(d, 14), 0.030, 0.3, 0.05); bed(b + 0.1, z - 0.05, wind, 0.018, 0.4, 0.05); [put(x, noise(0.35, 90, 420) * env(int(0.35 * SR), 0.05, 0.2)[:, None], 0.10) for x in (b + 2.3, b + 3.1)]; put(b + 2.35, knock(420, 0.12), 0.10, 0.2); whoosh(b + 3.0, 1.5, 200, 1500, 0.5, 0.17)
    # 12 the story tears; the deed; the dollar; shadows; daylight
    put(z - 0.02, tear(0.46), 0.26); whoosh(z, 0.6, 300, 2600, 0.4, 0.18); bed(z + 0.3, M["dawn"] - 0.02, room, 0.016, 0.3, 0.03); put(z + 0.9, paper(0.7, 9), 0.045); out[:] += dollar() * 0.30
    a = M["shadow"]; whoosh(a - 0.65, 1.7, 90, 700, 0.55, 0.24, (-0.6, 0)); whoosh(a + 0.4, M["down"] - a - 0.35, 70, 420, 0.9, 0.24); put(M["down"], stone(1.0, 84), 0.40, 0.2); put(M["down"], knock(520, 0.10), 0.14, 0.2); whoosh(M["down"] + 0.2, 1.2, 80, 600, 0.4, 0.14, (0.2, 0.8))
    t = M["dawn"]; bed(t - 0.55, t - 0.02, lambda d: np.stack([np.sign(np.sin(2 * np.pi * 100 * secs(d))) * slowly(int(d * SR), 24, 0.0)] * 2, 1), 0.006, 0.05, 0.01); put(t, knock(1350, 0.07), 0.26, -0.3); bed(t + 0.15, M["flip"], lambda d: birds(d, 5), 0.030, 0.3, 0.1); bed(t + 0.1, M["flip"], wind, 0.020, 0.3, 0.1)
    # 13 seven maps are turned; the telephone; the name goes; the town falls flat, card by card
    t = M["flip"]; whoosh(t - 0.04, 0.44, 300, 3200, 0.5, 0.20); [(put(x, flick(0.26 - 0.012 * i), 0.24, 0.25 * (-1) ** i), put(x + 0.19, puff(0.35, 150), 0.10)) for i, x in enumerate(PAGES)]; put(M["phone"] + 0.05, ring(1318, 0.7), 0.030); put(M["phone"] + 0.17, ring(1760, 0.8), 0.030)
    [(put(x, knock(1900 - 90 * i, 0.03), 0.26), put(x, stone(0.12, 220), 0.16)) for i, x in enumerate(WIPED)]; whoosh(M["wipe"] + 0.48, 0.26, 900, 4200, 0.7, 0.10); whoosh(M["fall"] - 0.40, 0.44, 90, 900, 0.9, 0.36)
    f = M["fall"]; bed(f, f + 0.28, crickets, 0.050, 0.02, 0.02); [(whoosh(x - 0.24, 0.26, 200, 1700, 0.9, 0.13 + 0.03 * i, (0.2, -0.2)), put(x, puff(g, h), 0.42, p)) for i, (x, g, h, p) in enumerate(zip(FALLS, (0.8, 0.6, 1.0, 1.7, 1.2, 0.4, 2.0), (120, 170, 110, 72, 92, 240, 58), (-0.5, 0.5, 0.3, 0, -0.2, -0.3, 0)))]; put(FALLS[-1] + 0.12, coil(0.9, 250, 0.4, 0.05), 0.05)
    # 14 London by night; the lamp comes on; a hundred streets curl up and go
    a, z = M["atlas"], M["fold"]; whoosh(a - 0.1, 1.3, 110, 1500, 0.35, 0.24); bed(a + 0.1, z - 0.1, hum, 0.060, 0.3, 0.1); put(a + 1.02, knock(1450, 0.05), 0.18, -0.3); whoosh(a + 1.1, 2.0, 130, 1300, 0.55, 0.17, (0.4, -0.3)); [(put(float(t), curl(), rng.uniform(0.035, 0.095), rng.uniform(-0.85, 0.85)), put(float(t) - 0.35 - 0.4 * rng.random(), knock(rng.uniform(1700, 3000), 0.02), 0.035, rng.uniform(-0.8, 0.8))) for t in _strips()]
    # 15 the map is folded
    whoosh(z - 0.12, 0.34, 300, 4200, 0.5, 0.26, (0.2, -0.2)); bed(z + 0.1, M["ring"], room, 0.009, 0.2, 0.1); put(z + 0.05, paper(1.05, 13, 700, 6800) * env(int(1.05 * SR), 0.1, 0.25)[:, None], 0.17, 0.4); put(z + 1.12, puff(0.9, 110), 0.22, -0.2); put(z + 1.0, paper(1.0, 13, 700, 6800) * env(int(1.0 * SR), 0.1, 0.2)[:, None], 0.16, 0.1); put(z + 2.03, puff(1.1, 100), 0.28); put(z + 2.10, noise(0.3, 900, 5000) * env(int(0.3 * SR), 0.06, 0.15)[:, None], 0.05)
    # 16 torn; the pieces whirl; they find their places; crickets again
    a = M["ring"]; put(a - 0.02, tear(0.5), 0.22); d = DUR - a - 0.5; put(a + 0.05, wings(d, [(0, 70), (1.5, 90), (3.0, 46), (d, 8)]) * env(int(d * SR), 0.15, 0.6)[:, None], 0.17); whoosh(a, 2.4, 140, 1700, 0.4, 0.30, (-0.7, 0.7)); whoosh(a + 1.8, 2.4, 140, 1500, 0.5, 0.24, (0.7, -0.5)); [put(a + 2.6 + (DUR - a - 3.4) * (i / 26) ** 0.9, puff(0.35, rng.uniform(110, 260)), 0.13, rng.uniform(-0.5, 0.5)) for i in range(27)]; whoosh(DUR - 1.5, 1.25, 120, 2400, 0.92, 0.26); put(DUR - 0.28, puff(0.8, 100), 0.26); bed(DUR - 0.22, DUR, crickets, 0.05, 0.05, 0.0)
    return circle(out)


def follow(x, seconds):
    n = int(seconds * SR); return np.sqrt(uniform_filter1d(x**2, n).clip(1e-12))


def make_room(voice, bed, clear=11.0):
    """The music bows to the narrator, slowly: it begins to go down a little before he speaks, stays down through his short breaths and
    comes back over more than a second, so that nobody hears it move. Only the part of the sound where words live is touched."""
    if not np.abs(voice).max(): return bed
    low = sosfiltfilt(butter(2, 220, "low", fs=SR, output="sos"), bed, axis=0); high = sosfiltfilt(butter(2, 5600, "high", fs=SR, output="sos"), bed, axis=0); mid = bed - low - high
    words = sosfiltfilt(butter(2, [350, 4500], "band", fs=SR, output="sos"), voice); word = maximum_filter1d(follow(words, 0.10), int(0.24 * SR)); speech = follow(words, 0.5); speech = maximum_filter1d(speech, int(1.1 * SR)); talk = np.clip((speech - 0.010) / 0.035, 0, 1)
    need = np.clip(speech / (follow(mid.mean(1), 0.45) * 10 ** (clear / 20)), 0.22, 1); gain = 1 - talk * (1 - need); gain = minimum_filter1d(gain, int(0.30 * SR)); gain = np.exp(sosfiltfilt(butter(1, 0.75, "low", fs=SR, output="sos"), np.log(np.r_[gain[::-1][: 4 * SR][::-1], gain, gain[: 4 * SR]])))[4 * SR : -4 * SR].clip(0.2, 1)
    quick = np.clip(word / (follow(mid.mean(1), 0.06) * 10 ** ((clear - 2) / 20)) / gain, 0.22, 1); quick = sosfiltfilt(butter(1, 7, "low", fs=SR, output="sos"), 1 - np.clip((word - 0.010) / 0.03, 0, 1) * (1 - quick)).clip(0.22, 1)          # no single blow may cover a word
    return low * (1 - 0.18 * talk)[:, None] + mid * (gain * quick)[:, None] + high * np.sqrt(gain)[:, None]


def limit(x, top):
    """Holds back only the short peaks, a few thousandths of a second ahead."""
    n = int(0.006 * SR); g = np.minimum(1, top / maximum_filter1d(np.abs(x).max(1), 2 * n + 1).clip(1e-9)); w = np.hanning(2 * n + 1); g = fftconvolve(minimum_filter1d(g, n), w / w.sum(), "same"); slow = np.exp(-1 / (0.09 * SR)); y = np.empty_like(g); v = 1.0
    for i in range(0, len(g), 48): v = min(1 - (1 - v) * slow**48, g[i : i + 48].min()); y[i : i + 48] = v
    return x * np.minimum(g, uniform_filter1d(y, 480))[:, None]


def loudness(x):
    p = ROOT / "out" / "measure.wav"; p.parent.mkdir(exist_ok=True); sf.write(p, x, SR, subtype="FLOAT"); t = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(p), "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr; p.unlink(); return float(t.split("I:")[-1].split("LUFS")[0])


def main():
    f = ROOT / "public" / "audio" / "voice.wav"; voice = sf.read(f)[0][:N] if f.exists() else np.zeros(N); voice = np.pad(voice, (0, N - len(voice)))
    with ProcessPoolExecutor(2) as pool: a, b = pool.submit(effects), pool.submit(music); fx, score = a.result(), b.result()
    score = highpass(score, 30); fx = highpass(fx, 28); voice = voice * 1.9
    # quiet scenes come nearer, loud ones step back a little: a slow hand on the fader, never a jump
    around = lambda x, d: np.sqrt(sosfiltfilt(butter(1, 1 / d, "low", fs=SR, output="sos"), np.concatenate([x[-8 * SR :], x, x[: 8 * SR]]).mean(1) ** 2)[8 * SR : -8 * SR].clip(1e-10)); level = around(score, 2.4); score = score * ((0.080 / level) ** 0.50).clip(0.4, 3.0)[:, None] * 1.45; level = around(fx, 3.0); fx = fx * ((0.055 / level) ** 0.30).clip(0.6, 2.0)[:, None] * 1.10
    both = make_room(voice, score + fx); parts = {"bed": both, "voice": np.stack([voice] * 2, 1)}
    raw, gain = np.tanh(sum(parts.values()) * 0.92), 1.0
    for _ in range(4): mix = limit(raw * gain, 0.745); gain *= 10 ** ((-15.1 - loudness(mix)) / 20)          # as loud as the other films, the peaks held
    mix = mix * (1 - 0.24 * window(M["snap"] - 0.004, M["snap"] + 0.05, 0.004, 0.08)[:N])[:, None]          # the bang: AAC adds up to 2 dB to so sharp a blow
    assert np.abs(mix).max() < 0.78, np.abs(mix).max(); (ROOT / "public" / "audio").mkdir(exist_ok=True); sf.write(ROOT / "public" / "audio" / "mix.wav", mix, SR, subtype="PCM_16")
    if "--parts" in sys.argv:
        (ROOT / "out").mkdir(exist_ok=True); sf.write(ROOT / "out" / "music.wav", score, SR, subtype="FLOAT"); sf.write(ROOT / "out" / "fx.wav", fx, SR, subtype="FLOAT")
        for k, v in parts.items(): sf.write(ROOT / "out" / f"{k}.wav", v, SR, subtype="FLOAT")
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9); cuts = sorted(M.values()); names = {v: k for k, v in M.items()}
    for a, b in zip(cuts, cuts[1:]):
        s = slice(int(a * SR), int(b * SR)); print(f"{names.get(a, 'start'):8s}{a:5.1f}  music {db(score[s]):6.1f}  effects {db(fx[s]):6.1f}  " + "  ".join(f"{k} {db(v[s]):6.1f}" for k, v in parts.items()) + f"  mix {db(mix[s]):6.1f}")


if __name__ == "__main__":
    main()
