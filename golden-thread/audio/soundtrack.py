"""The whole soundtrack on the clock in src/score.json: orchestra, Indian instruments, drums, effects, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

One tune travels with the thread: a bamboo flute has it under Mount Everest, a sitar and hand drums carry it down the Ganges, the
drums of Kerala's temples send it out to sea on the horns, a reed bends it into the scale of the desert, a cello whispers it in the
house at Bethany, and the whole orchestra has it when the threads run out into the world.
Every time the needle goes through the silk (src/labels.json, "stitches", written by the picture program) a string is plucked.
Two moments have no music on purpose: the breath before the jar breaks, and the silver of Judas.
"""
import json
import pathlib
import sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

import numpy as np
import soundfile as sf
from instruments import SR, bandpass, djembe, env, highpass, lowpass, place, pluck, reverb, rng, taiko
from orchestra import Part
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfiltfilt

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCORE = json.loads((ROOT / "src" / "score.json").read_text())
M, DUR = SCORE["marks"], SCORE["duration"]
N = round(DUR * SR)
SCORE_LEVEL, FX_LEVEL, MIX_LEVEL = 0.52, 0.60, 0.95
soft = np.random.default_rng(41)

# ---------------------------------------------------------------- the same moments as in the pictures
ease = lambda x: x * x * (3 - 2 * x)
STITCHES = [(t, up) for t, up in json.loads((ROOT / "src" / "labels.json").read_text())["stitches"]["at"]]      # the needle: 1 comes up, 0 goes down
RIDE = [x for x in STITCHES if x[0] < M["ship"]]
RAIN = [M["jar"] + 0.75 + (M["map"] - M["jar"] - 1.20) * ((i + 0.5) / 300) ** 0.85 for i in range(300)]        # lens/cloth.h: three hundred coins fall round the jar
CRACK = M["breaks"] + 0.02
FLY = M["loop"] - 0.06                                        # the needle goes through the lens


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


# ---------------------------------------------------------------- hand drums and strings of India
def tabla(kind, loud=1.0):
    """The small drum rings on D; the big one bends upward under the heel of the hand."""
    t = secs(0.75)
    if kind == "ge": f = 74 + 46 * np.minimum(1, t / 0.16) * np.exp(-t * 2.2) + 60 * np.exp(-t * 60); return loud * (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6.2) + 0.25 * bandpass(rng.standard_normal(len(t)), 200, 900) * np.exp(-t * 70))
    if kind == "te": return loud * 0.75 * (bandpass(rng.standard_normal(len(t)), 500, 2600) * np.exp(-t * 62) + 0.5 * np.sin(2 * np.pi * 340 * t) * np.exp(-t * 48))
    f, parts = 293.66, ((1, 0.35, 9), (2, 1.0, 6.5), (3, 0.7, 9), (4, 0.35, 13), (5, 0.2, 18)) if kind == "na" else ((1, 0.8, 5), (2, 0.9, 5.5), (3, 0.3, 11))
    return loud * 0.55 * (sum(g * np.sin(2 * np.pi * f * m * t) * np.exp(-t * q) for m, g, q in parts) + 0.8 * highpass(rng.standard_normal(len(t)), 2500) * np.exp(-t * 160))


def chenda(loud=1.0, high=True):
    """The upright drum of Kerala, struck with sticks: dry, hard, very loud."""
    t = secs(0.32); f = 330 if high else 170; return loud * (np.sin(2 * np.pi * np.cumsum(f + 90 * np.exp(-t * 90)) / SR) * np.exp(-t * 26) + 0.5 * np.sin(2 * np.pi * f * 1.59 * t) * np.exp(-t * 34) + 0.9 * bandpass(rng.standard_normal(len(t)), 900, 5200) * np.exp(-t * 95))


def tanpura(a, b, gain=1.0, root=73.42):
    """Four strings, one after the other, without end: the ground everything stands on. The bridge makes them buzz."""
    out = buf(); t = a; k = 0
    while t < b:
        f = (root * 1.5, root * 2, root * 2, root)[k % 4]; d = 3.4; x = secs(d); y = sum(np.sin(2 * np.pi * f * m * (1 + 0.0004 * m) * x + m) * np.exp(-x * (0.55 + 0.05 * m)) * np.minimum(1, x * (4 + 1.1 * m)) / m ** 0.72 for m in range(1, 22)); place(out, y * env(len(y), 0.01, 0.5), t, 0.060 * gain, (-0.5, 0.35, -0.2, 0.5)[k % 4]); t += 0.36 if k % 4 != 3 else 0.52; k += 1
    return out * window(a, b, 0.05, 0.6)[:, None]


def groove(pattern, a, b, step, gain, swing=0.0):
    """Hand drums from a line of strokes: G deep, N ringing, T tin, k dry, . nothing. Capitals are strong."""
    out = buf(); i = 0; t = a
    while t < b - 0.02:
        c = pattern[i % len(pattern)]; g = gain * (1.0 if c.isupper() else 0.55) * rng.uniform(0.9, 1.08); at = t + (swing * step if i % 2 else 0)
        if c in "Gg": place(out, tabla("ge"), at, g * 1.15, 0.12)
        elif c in "Dd": place(out, tabla("ge"), at, g * 1.05, 0.12); place(out, tabla("na"), at, g * 0.9, -0.18)
        elif c in "Nn": place(out, tabla("na"), at, g * 0.9, -0.18)
        elif c in "Tt": place(out, tabla("tin"), at, g * 0.8, -0.18)
        elif c in "Kk": place(out, tabla("te"), at, g, -0.10)
        t += step; i += 1
    return out


# ---------------------------------------------------------------- the orchestra
def orchestra():
    p = {k: Part(k) for k in ("strings", "tremolo", "cello", "bass", "pizz", "horns", "trombones", "tuba", "trumpet", "choir", "oohs", "reed", "bansuri", "harp", "timpani", "taiko", "bells", "glock", "celesta", "violins", "slow_strings", "santur", "ney", "shanai", "sitar", "koto")}
    low = lambda names, a, d, v=100: (p["trombones"].chord(names, a, d, v), p["tuba"].note(names.split()[0], a, d, v))
    drum = lambda t, v=110, k="D2": (p["taiko"].note(k, t, 0.5, v), p["taiko"].note("A1", t, 0.5, v * 0.8))
    run = lambda part, names, a, step, v=84, last=0.6: part.line([(k, a + step * j) for j, k in enumerate(names.split())] + [(None, a + step * len(names.split()) + last)], v)
    def tune(part, text, a, beat, v=100, up=0, legato=1.0):     # "A4:1 D5:1.5 ...", lengths in beats, "-" is a rest; gives back when it ends
        t, line = a, []
        for w in text.split(): n, b = w.split(":"); line.append((None if n == "-" else n[:-1] + str(int(n[-1]) + up), t)); t += float(b) * beat
        part.line(line + [(None, t)], v, legato); return t
    q = M

    # 1 under the highest mountain: a flute, and the mountain grows
    p["bass"].note("D2", 0.0, 2.7, 84); p["slow_strings"].chord("D3 A3 D4", 0.0, 2.6, 62).swell(0.0, 2.6, 52, 118); p["timpani"].note("D2", 0.0, 1.4, 104)
    p["bansuri"].line([("A5", 0.10), ("B5", 0.40), ("A5", 0.52), ("F#5", 0.78), ("E5", 1.12), ("F#5", 1.30), ("A5", 1.52), ("D6", 1.80), (None, 2.62)], 108); p["santur"].line([("D5", 0.02), ("A5", 0.20), ("D6", 0.38), (None, 1.6)], 70)
    p["tremolo"].chord("D4 A4 D5", 1.05, 1.62, 86).swell(1.05, 2.62, 18, 124); p["horns"].chord("D3 A3 D4", 1.55, 1.10, 92).swell(1.55, 2.60, 40, 120); p["choir"].chord("A3 D4 F#4", 1.8, 0.85, 84).swell(1.8, 2.6, 30, 110); run(p["violins"], "D5 F#5 A5 D6 F#6 A6", 2.32, 0.055, 92, 0.05)
    # 2 one word in an old book turns to gold
    a = q["page"]; p["harp"].line([(n, a + 0.02 + 0.075 * j) for j, n in enumerate("G2 D3 B3 D4 F#4 A4 B4 D5".split())] + [(None, a + 1.9)], 78); p["slow_strings"].chord("G2 D3 B3 F#4", a, 1.05, 66).chord("A2 E3 C#4 A4", a + 1.05, 0.92, 72); p["bass"].line([("G1", a), ("A1", a + 1.05), (None, a + 2.0)], 70)
    p["bansuri"].line([("B5", a + 0.30), ("A5", a + 0.62), ("F#5", a + 0.86), ("E5", a + 1.14), (None, a + 1.85)], 90); [p["celesta"].note(n, a + 1.10 + 0.10 * j, 1.0, 84) for j, n in enumerate("E5 A5 C#6 E6".split())]; p["bells"].note("A5", a + 1.40, 1.4, 60)
    # 3 a jar in a rain of silver: the drums begin
    a, b, s = q["jar"], q["map"], 0.125; [p["santur"].note(n, a + s * j, 0.5, 76 + 10 * (j % 4 == 0)) for j, n in enumerate(("D4 A4 D5 E5 F#5 E5 D5 A4 " * 2 + "C4 G4 D5 E5 F#5 E5 D5 G4 " + "B3 G4 B4 D5 E5 D5 C#5 A4").split())]
    p["pizz"].line([("D3", a), ("D3", a + 4 * s), ("A2", a + 6 * s), ("D3", a + 8 * s), ("D3", a + 12 * s), ("A2", a + 14 * s), ("C3", a + 16 * s), ("C3", a + 20 * s), ("G2", a + 22 * s), ("G2", a + 24 * s), ("A2", a + 28 * s), (None, a + 32 * s)], 92); p["bass"].line([("D2", a), ("C2", a + 16 * s), ("G1", a + 24 * s), ("A1", a + 28 * s), (None, b)], 82)
    p["slow_strings"].chord("D3 A3 F#4", a, 16 * s, 56).chord("C3 G3 E4", a + 16 * s, 8 * s, 60).chord("B2 G3 D4", a + 24 * s, 4 * s, 66).chord("A2 E3 C#4", a + 28 * s, 4 * s, 72); p["sitar"].line([("D5", a + 1.98), ("E5", a + 2.24), ("F#5", a + 2.49), ("A5", a + 2.74), ("G5", a + 3.12), ("F#5", a + 3.24), ("E5", a + 3.5), (None, b)], 100)
    p["tremolo"].chord("A3 E4 A4", b - 0.75, 0.75, 84).swell(b - 0.75, b, 24, 124); run(p["violins"], "A4 C#5 E5 A5 C#6 E6 A6", b - 0.36, 0.05, 92, 0.02); [drum(b - 0.5 + 0.125 * j, 70 + 12 * j) for j in range(4)]
    # 4 the whole map, seen for the first time
    a, b = q["map"], q["needle"]; low("D2 A2", a, 1.75, 108); drum(a, 122); p["strings"].chord("D3 A3 D4 F#4 A4", a, 1.05, 106).chord("G2 D3 B3 D4 G4", a + 1.05, 1.05, 100).chord("B2 F#3 D4 F#4", a + 2.1, 1.0, 88).chord("A2 E3 A3 D4", a + 3.1, 1.05, 80); p["choir"].chord("D4 F#4 A4", a, 1.05, 104).chord("D4 G4 B4", a + 1.05, 1.05, 100).chord("D4 F#4 B4", a + 2.1, 1.0, 78)
    p["horns"].line([("A3", a + 0.02), ("D4", a + 0.35), ("E4", a + 0.70), ("F#4", a + 1.05), ("G4", a + 1.40), ("B4", a + 1.75), ("A4", a + 2.1), (None, a + 3.1)], 112); p["bass"].line([("D2", a), ("G1", a + 1.05), ("B1", a + 2.1), ("A1", a + 3.1), (None, b + 0.1)], 92); [p["harp"].note(n, a + 2.1 + 0.131 * j, 1.2, 62) for j, n in enumerate("B2 F#3 B3 D4 F#4 B4 D5 F#5 A2 E3 A3 D4 E4 A4".split())]; p["bansuri"].line([("F#5", a + 2.30), ("E5", a + 2.75), ("D5", a + 3.10), ("E5", a + 3.55), (None, b)], 88)
    # 5 follow the thread: a stitch, a note; they come faster and faster
    a, g, b, e = q["needle"], q["ganges"], q["ship"], 0.1385; scale = "D5 A4 F#5 D5 A5 F#5 B5 A5 D6 B5 A5 F#5 E5 A5 G5 E5 D5 B4 G4 B4 D5 E5 G5 B5 A5 F#5 A5 D6 E6 D6 B5 A5 F#5 A5 B5 D6 E6 F#6 D6 E6 F#6 A6 F#6 A6".split()
    for j, (t, up) in enumerate(RIDE): p["santur"].note(scale[j % len(scale)], t, 0.7, 92 if up else 74); (p["koto"].note(scale[j % len(scale)][:-1] + str(int(scale[j % len(scale)][-1]) - 1), t, 0.5, 70) if up else None)
    p["slow_strings"].chord("D3 A3 D4", a + 0.2, g - a - 0.2, 58); p["bass"].line([("D2", a + 0.2), ("D2", g), ("C2", g + 8 * e), ("G1", g + 16 * e), ("A1", g + 24 * e), (None, b)], 88)
    tune(p["sitar"], "A4:1 B4:1 D5:2 E5:1 F#5:3 | E5:1 D5:1 E5:2 G5:1 E5:3 | D5:1 E5:1 G5:2 B5:1 A5:1 G5:1 E5:1 | F#5:1 E5:1 F#5:1 A5:3".replace("| ", ""), g + 0.02, e, 108); tune(p["strings"], "D4:8 E4:8 G4:8 A4:6", g, e, 84); p["strings"].chord("F#3 A3", g, 8 * e, 74).chord("G3 C4", g + 8 * e, 8 * e, 80).chord("B3 D4", g + 16 * e, 8 * e, 88).chord("C#4 E4", g + 24 * e, 6 * e, 98).swell(g, b, 56, 124)
    a = 17.20; p["shanai"].line([("D5", a), ("E5", a + 0.14), ("F#5", a + 0.28), ("A5", a + 0.42), ("G5", a + 0.84), ("F#5", a + 0.95), ("E5", a + 1.06), ("F#5", a + 1.2), (None, a + 1.42)], 92); p["trombones"].chord("A2 E3", b - 0.7, 0.7, 84).swell(b - 0.7, b, 40, 124)
    # 6 the monsoon turns: the same tune on the open sea
    a, h, e = b + 0.30, q["hold"], 0.196; p["strings"].chord("D3 A3 D4 F#4", a, 6 * e, 108).chord("B2 F#3 D4 F#4", a + 6 * e, 6 * e, 104).chord("G2 D3 B3 G4", a + 12 * e, 4 * e, 108).chord("A2 E3 C#4 A4", a + 16 * e, 5.6 * e, 110); p["bass"].line([("D2", a), ("B1", a + 6 * e), ("G1", a + 12 * e), ("A1", a + 16 * e), (None, h - 0.3)], 98); tune(p["horns"], "A3:1 D4:1.5 E4:.5 F#4:3 E4:1 D4:1 F#4:1 B4:3 A4:1 G4:1 B4:2 A4:4", a, e, 116); tune(p["trumpet"], "-:6 B4:2 C#5:1 D5:3 E5:2 D5:2 C#5:2 E5:2.6", a, e, 88)
    low("D1 D2", a, 0.9, 112); drum(a, 120); [drum(a + 3 * e * j, 96 - 8 * (j % 2), "D2" if j % 2 == 0 else "G1") for j in range(1, 7)]; p["choir"].chord("D4 F#4 A4", a, 6 * e, 96).chord("D4 F#4 B4", a + 6 * e, 6 * e, 98).chord("D4 G4 B4", a + 12 * e, 4 * e, 104).chord("C#4 E4 A4", a + 16 * e, 5 * e, 108); arp = "D4 F#4 A4 D5 A4 F#4 B3 D4 F#4 B4 F#4 D4 G3 B3 D4 G4 A3 C#4 E4 A4 C#5".split(); [p["harp"].note(n, a + e * j, 0.6, 72) for j, n in enumerate(arp)]; [p["violins"].note(n[:-1] + str(int(n[-1]) + 1), a + e * j, e * 0.9, 78) for j, n in enumerate(arp)]; run(p["violins"], "E6 C#6 A5 E5 C#5 A4 E4 C#4", h - 0.52, 0.052, 96, 0.05)
    # 7 below deck: papers that nobody should still have
    a, b = h, q["sands"]; p["bass"].note("B1", a, 2.0, 64); p["bass"].note("G1", a + 2.05, 1.1, 64); p["bass"].note("A1", a + 3.15, 1.05, 66); p["slow_strings"].chord("B2 F#3 D4", a + 0.1, 1.95, 52).chord("G2 D3 B3", a + 2.05, 1.1, 58).chord("A2 E3 C#4", a + 3.15, 1.05, 64); [p["harp"].note(n, a + 0.10 + 0.2565 * j, 1.0, 66) for j, n in enumerate("B3 F#4 B4 D5 C#5 F#4 B4 A4 G3 D4 G4 B4 A3 E4 A4 C#5".split())]; p["reed"].line([("D4", a + 0.62), ("E4", a + 1.12), ("F#4", a + 1.38), ("E4", a + 1.88), ("D4", a + 2.10), ("B3", a + 2.62), (None, a + 3.1)], 88); p["celesta"].line([("D5", a + 2.62), ("G5", a + 2.88), ("B5", a + 3.14), ("A5", a + 3.40), ("E5", a + 3.66), (None, b)], 76)
    # 8 sand: the tune bends
    a, b = q["sands"] + 0.05, q["bethany"]; p["ney"].line([("A4", a + 0.10), ("D5", a + 0.34), ("Eb5", a + 0.62), ("F#5", a + 0.84), ("G5", a + 1.24), ("F#5", a + 1.38), ("Eb5", a + 1.52), ("F#5", a + 1.68), ("Eb5", a + 2.02), ("D5", a + 2.18), (None, a + 3.05)], 112); p["slow_strings"].chord("D3 A3 D4", a, b - a, 58); p["cello"].line([("D2", a), ("Eb2", a + 1.50), ("D2", a + 1.95), (None, b)], 78); [p["sitar"].note(n, a + 0.1875 * j, 0.3, 62) for j, n in enumerate("D3 A3 D4 A3 Eb4 D4 A3 D4 D3 A3 F#4 Eb4 D4 A3 D4 A3".split())]
    # 9 one evening, a small house
    a, k = b, q["takes"]; p["slow_strings"].chord("D3 A3 F4", a, 1.05, 56).chord("Bb2 F3 D4", a + 1.05, 0.95, 58).chord("G2 D3 Bb3", k, 1.25, 52); p["bass"].line([("D2", a), ("Bb1", a + 1.05), ("G1", k), (None, k + 1.3)], 60); [p["harp"].note(n, a + 0.158 * j, 1.2, 60) for j, n in enumerate("D3 A3 D4 F4 A4 D5 Bb2 F3 Bb3 D4 F4 Bb4".split())]; p["cello"].line([("A3", a + 0.70), ("D4", a + 1.02), ("E4", a + 1.40), ("F4", a + 1.62), ("E4", k + 0.10), ("D4", k + 0.42), ("Bb3", k + 0.74), ("A3", k + 1.10), (None, k + 1.62)], 100)
    p["tremolo"].chord("A3 D4 Eb4", k + 1.15, CRACK - k - 1.22, 78).swell(k + 1.15, CRACK - 0.08, 10, 96)
    # 10 it breaks: one note of glass, then nothing for a long moment
    a = CRACK; p["bells"].chord("D5 A5", a + 0.02, 2.6, 84); p["glock"].chord("D6 A6", a + 0.03, 2.4, 66); low("D1 D2", a, 0.5, 118); drum(a, 124); p["violins"].note("A6", a + 0.45, 1.5, 44); p["violins"].note("D6", a + 0.80, 1.2, 40); p["oohs"].chord("D4 A4", a + 0.75, 1.0, 52)
    # 11 and she pours all of it: the tune at last, warm and slow
    a, s = q["pour"] + 0.05, q["smell"]; e = 0.232; p["slow_strings"].chord("G2 D3 B3 D4", a, 4 * e, 72).chord("F#2 D3 A3 D4", a + 4 * e, 4 * e, 74).swell(a, s, 58, 92); p["bass"].line([("G1", a), ("F#1", a + 4 * e), (None, s)], 72); tune(p["cello"], "A3:1 D4:1.5 E4:.5 F#4:2 E4:1 D4:1 B3:1.1", a, e, 112); [p["harp"].note(n, a + e / 2 * j, 1.0, 58) for j, n in enumerate("G2 D3 G3 B3 D4 G4 B4 D5 F#2 D3 A3 D4 F#4 A4 D5 F#5".split())]
    a, c = s, q["coins"]; e = 0.355; p["strings"].chord("E3 B3 G4 B4", a, 2 * e, 84).chord("G2 D3 B3 G4 B4", a + 2 * e, 2 * e, 94).chord("D3 A3 F#4 A4 D5", a + 4 * e, 2 * e, 104).chord("A2 E3 C#4 E4 A4", a + 6 * e, 1.6 * e, 96).swell(a, a + 5 * e, 62, 124); p["bass"].line([("E2", a), ("G1", a + 2 * e), ("D2", a + 4 * e), ("A1", a + 6 * e), (None, c - 0.3)], 88); p["choir"].chord("B3 E4 G4", a, 2 * e, 76).chord("B3 D4 G4", a + 2 * e, 2 * e, 90).chord("A3 D4 F#4 A4", a + 4 * e, 2 * e, 106).chord("A3 C#4 E4", a + 6 * e, 1.5 * e, 84)
    tune(p["violins"], "B4:.5 D5:.5 G5:1 A5:.5 B5:1 A5:.5 F#5:.75 A5:.25 D6:1.5 C#6:.5 E5:1", a, e, 104); tune(p["horns"], "-:2 D4:1 G4:1 F#4:1 A4:1 E4:1.4", a, e, 92); [p["harp"].note(n, a + e / 4 * j, 0.9, 62) for j, n in enumerate("E3 B3 E4 G4 B4 G4 E4 B3 G2 D3 B3 D4 G4 B4 D5 G5 D3 A3 D4 F#4 A4 D5 F#5 A5 A2 E3 A3 C#4".split())]; [p["celesta"].note(n, a + 1.0 + 0.11 * j, 0.8, 58) for j, n in enumerate("D6 F#6 A6 E6 D6 B5 A5 F#6 D6 A6 E6 B5 D6".split())]
    # 12 one man counts: no music, only a cold floor of sound; it drops when the price is named
    a, t = c, q["thirty"]; p["bass"].chord("D2 Eb2", a + 0.4, t - a - 0.3, 46); p["cello"].chord("D2 A2", t + 0.95, 1.4, 60); low("D1 D2", 46.42, 0.7, 104); drum(46.42, 116); p["tremolo"].chord("D3 Eb3 A3", 46.42, q["globe"] - 46.42, 84).swell(46.42, q["globe"], 22, 120); run(p["violins"], "D4 F#4 A4 D5 F#5 A5 D6 F#6", q["globe"] - 0.44, 0.055, 92, 0.02)
    # 13 the whole world: everybody plays
    a, b, e = q["globe"] + 0.05, q["heard"], 0.2925; bars = (("D3 A3 D4 F#4 A4", "D4 F#4 A4 D5", "D2"), ("B2 F#3 D4 F#4 B4", "D4 F#4 B4", "B1"), ("G2 D3 B3 D4 G4", "D4 G4 B4", "G1"), ("A2 E3 C#4 E4 A4", "C#4 E4 A4 C#5", "A1"))
    for j, (st, ch, ba) in enumerate(bars): t = a + 4 * e * j; p["strings"].chord(st, t, 4 * e, 102 + 4 * j); p["choir"].chord(ch, t, 4 * e, 100 + 6 * j); p["bass"].note(ba, t, 4 * e, 98); p["trombones"].chord(" ".join(st.split()[:2]), t, 3.6 * e, 84 + 5 * j)
    tune(p["horns"], "A3:1 D4:1.5 E4:.5 F#4:1 F#4:1 E4:1 D4:1 F#4:1 B4:2 A4:1 G4:1 A4:1.5 B4:.5 C#5:2", a, e, 118); tune(p["trumpet"], "-:4 -:2 F#4:1 A4:1 D5:2 C#5:1 B4:1 E5:1.5 D5:.5 E5:2", a, e, 102); tune(p["violins"], "A4:1 D5:1.5 E5:.5 F#5:1 F#5:1 E5:1 D5:1 F#5:1 B5:2 A5:1 G5:1 A5:1.5 B5:.5 C#6:2", a, e, 104)
    low("D1 D2 A2", a, 1.1, 118); drum(a, 126); [drum(a + 2 * e * j, 92 + 3 * j, "D2" if j % 2 == 0 else "G1") for j in range(1, 8)]; [drum(b - 0.44 + 0.11 * j, 84 + 10 * j) for j in range(4)]; tune(p["sitar"], "D5:.5 A4:.5 D5:.5 E5:.5 F#5:.5 E5:.5 D5:.5 A4:.5 B4:.5 F#4:.5 B4:.5 D5:.5 F#5:.5 D5:.5 B4:.5 F#4:.5 G4:.5 D5:.5 G5:.5 B5:.5 G5:.5 D5:.5 B4:.5 G4:.5 A4:.5 E5:.5 A5:.5 C#6:.5 A5:.5 E5:.5 C#5:.5 A4:.5", a, e, 84)
    # 14 "you just heard it": the last stitch comes toward us
    a, f = b, FLY; p["strings"].chord("D3 A3 D4 A4 D5", a, 0.62, 104); p["choir"].chord("D4 A4 D5", a, 0.62, 104); drum(a, 118); low("D1 D2", a, 0.5, 108); p["slow_strings"].chord("G2 D3 B3 D4 A4", a + 0.62, f - a - 0.66, 70).swell(a + 0.6, f, 48, 112); p["bansuri"].line([("A5", a + 0.72), ("B5", a + 0.98), ("D6", a + 1.20), (None, f)], 92); p["tremolo"].chord("G4 A4 D5", a + 0.7, f - a - 0.74, 76).swell(a + 0.7, f - 0.03, 20, 122)
    # 15 home again, beside the mountain: the flute closes the seam and opens it
    a = q["loop"]; p["timpani"].note("D2", a, 1.6, 104); p["bass"].line([("D2", a), ("G1", a + 1.52), ("A1", a + 2.52), ("D2", a + 3.50), (None, DUR)], 74); p["slow_strings"].chord("D3 A3 F#4", a, 1.52, 64).chord("G2 D3 B3 E4", a + 1.52, 1.0, 64).chord("A2 E3 C#4", a + 2.52, 0.98, 66).chord("D3 A3 D4 F#4", a + 3.50, DUR - a - 3.50, 70); [p["santur"].note(n, a + 0.10 + 0.127 * j, 0.7, 62 + 8 * (j % 4 == 0)) for j, n in enumerate("D4 A4 D5 F#5 A5 F#5 D5 A4 D5 E5 F#5 A5 G4 B4 D5 E5 G5 E5 D5 B4 A4 C#5 E5 A5 E5 C#5 A4 C#5 D5 F#5 A5 D6".split())]
    p["bansuri"].line([("F#5", a + 0.20), ("E5", a + 0.58), ("D5", a + 0.80), ("E5", a + 1.20), ("G5", a + 1.52), ("F#5", a + 1.90), ("E5", a + 2.52), ("A5", a + 2.95), ("F#5", a + 3.50), (None, a + 4.7)], 92); [p["celesta"].note(n, a + 3.55 + 0.12 * j, 1.2, 66) for j, n in enumerate("D5 F#5 A5 D6".split())]; p["horns"].chord("D3 A3 D4", a + 3.5, DUR - a - 3.5, 74).swell(a + 3.5, DUR, 40, 92)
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
    s = orchestra(); q = M; seat = dict(strings=(-0.15, 1.25), tremolo=(0.2, 1.1), cello=(0.35, 1.5), bass=(0.3, 2.6), pizz=(0.1, 1.35), horns=(-0.35, 1.2), trombones=(0.3, 1.2), tuba=(0.15, 1.7), trumpet=(0.25, 0.8), choir=(0, 1.55), oohs=(0, 1.05), reed=(-0.1, 1.7), bansuri=(-0.12, 1.75), harp=(-0.4, 1.35), timpani=(0.05, 2.4), taiko=(0, 2.3), bells=(0.1, 1.5), glock=(0.2, 1.0), celesta=(0.25, 1.6), violins=(-0.4, 1.35), slow_strings=(0, 1.6), santur=(-0.25, 1.75), ney=(0.05, 2.0), shanai=(0.3, 0.55), sitar=(0.25, 1.75), koto=(0.1, 1.3))
    dry, hall, velvet = buf(), buf(), buf(); held = np.maximum.reduce([window(q["map"], q["map"] + 3, 0.1, 0.2), window(q["ship"] + 0.3, q["hold"], 0.1, 0.2), window(q["smell"], q["coins"], 0.3, 0.3), window(q["globe"], q["loop"], 0.1, 0.3)])[:, None]
    for k, x in s.items():
        pan, g = seat[k]; y = np.zeros_like(dry); y[: len(x)] = spread(x, pan)[: len(dry)] * g
        if k in ("violins", "strings", "tremolo", "choir"): y = highpass(y, 120)
        if k == "shanai": y = lowpass(y, 3600)
        far = 0.30 if k in ("taiko", "timpani", "bass", "tuba", "pizz") else 0.70 if k in ("ney", "bansuri", "bells", "glock", "shanai") else 0.36 if k in ("santur", "sitar", "koto") else 0.52
        if k in ("horns", "trombones", "tuba", "trumpet"): velvet += mellow(y) * held; y = y * (1 - held)      # long notes on headphones: less edge, more room
        if k in ("strings", "violins", "choir"): y = y - 0.34 * sosfiltfilt(butter(2, [1900, 4600], "band", fs=SR, output="sos"), y, axis=0) * held; velvet += lowpass(y, 2600) * held * 0.10
        dry += y * (1 - far); hall += y * far
    hands = buf(); e = 0.1385                                               # hand drums: silver rain, the ride, the desert, the whole world
    hands += groove("D.k.n.k.G.kkn.k.", q["jar"], q["map"] - 0.5, 0.125, 0.50); hands += groove("D.kkn.kgG.kkn.kk", q["ganges"], 17.08, e / 2 * 1.0, 0.46); hands += groove("G..k..g.k.n.", q["sands"] + 0.05, q["bethany"] - 0.2, 0.125, 0.44); hands += groove("D.kkn.kgG.kkN.kk", q["globe"] + 0.05, q["heard"], 0.14625, 0.60)
    t, j = 17.08, 0
    while t < q["ship"] + 0.02: place(hands, chenda(1.0, j % 4 != 0), t, (0.20 + 0.30 * (t - 17.0) / 1.5) * (1.0 if j % 4 == 0 else 0.62), 0.5 if j % 2 else -0.5); t += e / 2; j += 1            # the festival drums of Kerala
    for j in range(16): place(hands, chenda(1.0, j % 4 != 0), q["globe"] + 0.05 + 0.2925 * (j + 0.5 * (j % 3 == 2)), 0.20, 0.55 if j % 2 else -0.55)
    ground = tanpura(0.0, q["page"] + 0.2, 1.25) + tanpura(q["jar"], q["map"], 0.55) + tanpura(q["needle"] - 0.3, q["ganges"] + 1.0, 0.9) + tanpura(q["loop"] - 0.02, DUR + 0.8, 1.15)
    deep = buf()                                                           # our own big drum doubles the orchestra's
    for t, v in [(0.0, 1.3), (q["map"], 1.9), (q["map"] + 1.05, 0.8), (RIDE[0][0], 0.7), (q["ship"] + 0.30, 1.8), (q["ship"] + 1.48, 0.9), (q["ship"] + 2.65, 0.9), (CRACK, 2.0), (q["smell"] + 1.42, 1.1), (46.42, 1.7), (q["globe"] + 0.05, 2.1), (q["globe"] + 1.22, 1.1), (q["globe"] + 2.39, 1.1), (q["globe"] + 3.56, 1.3), (q["heard"], 1.7), (q["loop"], 1.0)]: place(deep, taiko(1.0), t, 0.9 * v)
    for t, L, v in ((q["map"], 1.6, 0.7), (q["ship"] + 0.30, 1.1, 0.5), (46.42, 1.0, 0.7), (q["globe"] + 0.05, 1.7, 0.9), (q["heard"], 0.7, 0.6)):      # the sound of something enormous
        x = secs(L); f = 36.71; b = sum(np.sign(np.sin(2 * np.pi * f * k * x * (1 + 0.002 * j))) / k ** 1.1 for k in (1, 2, 3) for j in (-1, 1)); b = lowpass(b, 900) * (0.35 + 0.65 * np.exp(-x * 2.2)) * env(len(x), 0.012, 0.6); place(deep, np.tanh(b * 0.8), t, 0.34 * v)
    for a, b, d in ((q["takes"] + 0.2, CRACK - 0.35, 0.80), (CRACK + 0.9, q["pour"], 0.92), (q["coins"] + 2.3, q["thirty"] - 0.1, 0.86)):                    # a heartbeat under the quiet parts
        t = a
        while t < b: place(deep, djembe("bass"), t, 0.36); place(deep, djembe("bass"), t + 0.19, 0.20); t += d
    return dry * 0.95 + reverb(hall, 3.6, 0.64) + reverb(deep, 1.8, 0.18) * 0.95 + reverb(hands, 1.3, 0.22) * 0.85 + reverb(ground, 2.2, 0.3) + velvet * 0.608 + big_room(velvet) * 0.252


# ---------------------------------------------------------------- effects
def swish(d, lo, hi, peak=0.6, pan=(0, 0)):
    """Air rushing past: noise whose colour rises and falls."""
    n = int(d * SR); t = np.arange(n) / n; x = rng.standard_normal(n); out = np.zeros(n); steps = 28
    for k in range(steps):
        a, b = k * n // steps, (k + 1) * n // steps; c = lo * (hi / lo) ** np.exp(-((k / steps - peak) / 0.33) ** 2); out[a:b] = bandpass(x[max(0, a - 800) : b], c * 0.6, c * 1.7)[-(b - a) :]
    out *= np.where(t < peak, (t / peak) ** 2.2, ((1 - t) / (1 - peak)) ** 1.6); p = np.linspace(pan[0], pan[1], n); return np.stack([out * np.cos((p + 1) * np.pi / 4), out * np.sin((p + 1) * np.pi / 4)], 1) * 1.6


def burst(d, lo, hi, fall, attack=0.004):
    t = secs(d); return np.stack([bandpass(rng.standard_normal(len(t)), lo, hi) for _ in range(2)], 1) * (np.minimum(1, t / attack) * np.exp(-t * fall))[:, None]


def shimmer(a, b, count, gain, lo=2600, hi=7200):
    """Tiny bright sparks of sound: gold dust."""
    out = buf()
    for _ in range(count): x = secs(0.5); f = rng.uniform(lo, hi); place(out, (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(2 * np.pi * f * 2.41 * x)) * np.exp(-x * rng.uniform(9, 22)), a + (b - a) * rng.random(), gain * rng.uniform(0.2, 1), rng.uniform(-0.9, 0.9))
    return out


def noise(d, lo, hi, order=2):
    n = int(d * SR); return np.stack([bandpass(rng.standard_normal(n + 2000), lo, hi, order)[2000:] for _ in range(2)], 1)


def slowly(n, speed, low=0.4):
    """A slow swell that never repeats, between `low` and 1."""
    k = np.arange(int(n / SR * speed) + 4); y = rng.random(len(k)); return low + (1 - low) * np.interp(np.arange(n) / SR * speed, k, np.convolve(y, np.ones(2) / 2, "same") * 1.0)


def sea(d, storm=1.0):
    """Open water: deep rolling, breaking crests, spray."""
    n = int(d * SR); return noise(d, 40, 260) * (slowly(n, 1.1, 0.35) * 1.7)[:, None] + noise(d, 260, 1500) * (slowly(n, 1.7, 0.15) ** 1.5 * 0.85 * storm)[:, None] + noise(d, 1800, 6500) * (slowly(n, 2.6, 0.02) ** 2.2 * 0.55 * storm)[:, None]


def footfall(size=1.0, wet=0.0):
    t = secs(0.20); x = np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-t * 60)) / SR) * np.exp(-t * 34) * 0.9 + bandpass(rng.standard_normal(len(t)), 260, 2100) * np.exp(-t * 42) * np.minimum(1, t / 0.006) * 0.9
    return size * (x + wet * bandpass(rng.standard_normal(len(t)), 900, 4200) * np.exp(-t * 24) * 0.8)


def crickets(a, b, gain):
    out = buf()
    for f, rate, pan in ((4350, 2.1, -0.6), (4720, 1.7, 0.5), (4050, 2.6, 0.15)):
        t = secs(b - a); chirp = (np.sin(2 * np.pi * rate * t + f) > 0.2) * (0.5 + 0.5 * np.sin(2 * np.pi * 31 * t)); place(out, np.sin(2 * np.pi * f * t) * lowpass(chirp.astype(float), 120) * env(len(t), 0.3, 0.3), a, gain, pan)
    return out


def fire(a, b, gain):
    out = buf(); d = b - a; place(out, noise(d, 90, 620) * (slowly(int(d * SR), 9, 0.3) * env(int(d * SR), 0.2, 0.2))[:, None], a, gain * 0.7)
    for _ in range(int(d * 26)): t = secs(0.03); place(out, bandpass(rng.standard_normal(len(t)), 900, 6000) * np.exp(-t * rng.uniform(120, 420)), a + d * rng.random(), gain * rng.uniform(0.3, 2.4), rng.uniform(-0.3, 0.3))
    return out


def hum(d, f=55.0):
    t = secs(d); return np.stack([sum(g * np.sin(2 * np.pi * f * m * (1 + 0.0007 * s) * t + s) for m, g in ((1, 1), (2, 0.35), (3, 0.12), (1.5, 0.25))) for s in (-1, 1)], 1)


def silver(size=1.0, bright=1.0):
    """A coin on wood, or on other coins."""
    d = 0.16 + 0.34 * size; t = secs(d); f = rng.uniform(3300, 5200) / size ** 0.35; x = sum(g * np.sin(2 * np.pi * f * m * t + rng.uniform(0, 6)) * np.exp(-t * k / size ** 0.5) for m, g, k in ((1, 1, 16), (1.47, 0.8, 21), (2.09, 0.55, 28), (2.76, 0.35, 40)))
    return bright * x * 0.5 + bandpass(rng.standard_normal(len(t)), 700, 3000) * np.exp(-t * 170) * 0.55


def coin_roll(d, f0=5.0, f1=34.0):
    """A coin that spins on its edge and falls flat: quicker and quicker, then still."""
    t = secs(d); rate = f0 * (f1 / f0) ** (t / d) ** 1.6; ph = 2 * np.pi * np.cumsum(rate) / SR; hit = np.maximum(0, np.sin(ph)) ** 10; ring = sum(g * np.sin(2 * np.pi * f * t) for f, g in ((3920, 1), (5710, 0.6), (8130, 0.3)))
    return (ring * 0.35 + bandpass(rng.standard_normal(len(t)), 900, 5200) * 0.6) * hit * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.03)


def silk(up, size=1.0):
    """The needle goes through: a small tight thud of stretched cloth, and the thread that runs after it."""
    t = secs(0.24); tap = np.sin(2 * np.pi * np.cumsum((210 if up else 150) + 160 * np.exp(-t * 70)) / SR) * np.exp(-t * 40); run = bandpass(rng.standard_normal(len(t)), 1800, 6800) * np.sin(np.pi * np.minimum(1, t / 0.2)) ** 1.5 * (0.6 + 0.4 * np.sin(2 * np.pi * 95 * t)); return size * (tap * 0.9 + run * 0.30)


def steel(d=0.9, f=2650):
    """Light runs along a needle."""
    t = secs(d); return sum(g * np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) for m, g, k in ((1, 1, 6), (2.32, 0.5, 9), (4.25, 0.25, 13))) * np.minimum(1, t / 0.004)


def page(d=0.5):
    """An old leaf of paper is turned."""
    n = int(d * SR); t = np.arange(n) / n; x = noise(d, 900, 7000) * (np.sin(np.pi * t) ** 1.4 * (0.35 + 0.65 * slowly(n, 38, 0.0)))[:, None]; return x * 0.8


def crack():
    """Alabaster gives way: one hard snap, splinters after it."""
    out = np.zeros((int(1.6 * SR), 2)); t = secs(0.5); snap = highpass(rng.standard_normal(len(t)), 900) * np.exp(-t * 95) * 1.6 + np.sin(2 * np.pi * np.cumsum(980 * np.exp(-t * 14) + 240) / SR) * np.exp(-t * 26) * 0.9 + sum(g * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, g, k in ((1870, 0.5, 19), (2930, 0.4, 24), (4410, 0.25, 30))); snap = lowpass(snap, 15000) * np.minimum(1, t / 0.0006); place(out, snap, 0.0, 0.92); place(out, snap[: int(0.25 * SR)], 0.022, 0.55, 0.4)
    for _ in range(34): x = secs(0.12); f = rng.uniform(1600, 5200); place(out, (np.sin(2 * np.pi * f * x) + 0.5 * np.sin(2 * np.pi * f * 1.7 * x)) * np.exp(-x * rng.uniform(30, 70)), 0.05 + 1.1 * rng.random() ** 1.7, rng.uniform(0.05, 0.28), rng.uniform(-0.8, 0.8))
    return out


def touch(size=1.0):
    """A fingertip on polished stone."""
    t = secs(0.09); return size * (np.sin(2 * np.pi * np.cumsum(190 + 210 * np.exp(-t * 120)) / SR) * np.exp(-t * 62) + 0.45 * bandpass(rng.standard_normal(len(t)), 700, 3200) * np.exp(-t * 130))


def stone_falls(size=0.5):
    """A piece of alabaster on a floor of beaten earth and stone."""
    t = secs(0.34); return sum(g * np.sin(2 * np.pi * f * t + f) * np.exp(-t * k) for f, g, k in ((1240, 0.7, 34), (2070, 0.5, 42), (3310, 0.3, 55))) + bandpass(rng.standard_normal(len(t)), 260, 2600) * np.exp(-t * 60) * 1.1 + np.sin(2 * np.pi * np.cumsum(90 + 90 * np.exp(-t * 60)) / SR) * np.exp(-t * 26) * size


def oil(d):
    """Thick oil from a wide neck: low, round, unhurried."""
    n = int(d * SR); out = np.zeros((n, 2)); base = noise(d, 160, 720) * (slowly(n, 5, 0.45))[:, None] * 0.35; out += base
    for _ in range(int(d * 11)): x = secs(0.16); f = rng.uniform(230, 520); place(out, np.sin(2 * np.pi * np.cumsum(f * (1 + 0.9 * x / 0.16)) / SR) * np.sin(np.pi * x / 0.16) ** 1.5, rng.uniform(0, d - 0.2), rng.uniform(0.10, 0.34), rng.uniform(-0.3, 0.3))
    return out


def creak(d=0.7, f=70):
    t = secs(d); r = f * (1 + 0.5 * np.sin(2 * np.pi * 0.9 * t + 1)); return bandpass(np.maximum(0, np.sin(2 * np.pi * np.cumsum(r) / SR)) ** 24 * 3 + 0.02 * rng.standard_normal(len(t)), 260, 1700) * np.sin(np.pi * t / d) ** 1.3


def camel_bell():
    t = secs(1.1); return sum(g * np.sin(2 * np.pi * 612 * m * t) * np.exp(-t * k) for m, g, k in ((1, 1, 5), (2.03, 0.6, 7), (2.94, 0.45, 9), (4.4, 0.25, 13)))


def effects():
    out = buf(); q = M; put = lambda a, x, g, pan=0.0: place(out, x, max(0.0, a), g, pan); fly = lambda n, a, g, rate=1.0, cut=None: place(out, sound(f"flight-{n}", 0, cut, 0.05, rate), a, g)
    # 1 wind at the top of the world; the mountain rises behind the flower
    put(0, sound("wind", 1, 4.0, 0.03), 0.50); put(0, sound("boom-2", 0, 1.8, 0.4), 0.50); put(0.9, sound("deep-rumble", 0, 1.95, 0.25) * np.linspace(0.1, 1, int(1.95 * SR))[:, None], 0.75); put(1.15, swish(1.5, 90, 900, 0.92), 0.55); out[: int(2.75 * SR)] += (noise(2.75, 2200, 6800) * (slowly(int(2.75 * SR), 3.5, 0.0) ** 2)[:, None] * 0.035)
    put(q["page"] - 0.36, swish(0.62, 260, 4600, 0.60), 0.66)
    # 2 the page
    a = q["page"]; put(a - 0.05, page(0.55), 0.50, 0.1); put(a + 0.42, page(0.30), 0.16, -0.3); out += shimmer(a + 1.0, a + 1.95, 40, 0.055, 2600, 6800); put(q["jar"] - 0.34, swish(0.58, 200, 4200, 0.62), 0.66)
    # 3 three hundred coins
    a = q["jar"]; put(a - 0.02, sound("boom-1", 0, 1.4, 0.4), 0.42)
    for j, t in enumerate(RAIN):
        if j % 2 == 0 or j < 30: near = 1.0 if j % 7 == 0 else 0.55; put(t, silver(rng.uniform(0.35, 1.2)), 0.125 * near * rng.uniform(0.6, 1.2), rng.uniform(-0.9, 0.9))
    put(a + 1.15, swish(1.0, 140, 1900, 0.6, (-0.6, 0.6)), 0.42); put(q["map"] - 0.42, swish(0.60, 160, 5200, 0.72), 0.75)
    # 4 the map: we rise and rise
    a = q["map"]; put(a, sound("boom-3", 0, 2.6), 0.72); put(a + 0.05, swish(1.95, 110, 1500, 0.38, (0.4, -0.4)), 0.62); fly(1, a + 0.15, 0.42, 0.9); put(a + 1.0, sound("wind", 5, 8.6, 0.7), 0.20)
    for t in (10.12, 11.32): put(t, silk(1, 1.2), 0.30, 0.3 if t < 11 else -0.4); put(t + 0.02, steel(0.7, 1760), 0.035)
    put(q["needle"] - 0.42, swish(0.60, 240, 4200, 0.70), 0.58); put(q["needle"] - 0.02, steel(1.4, 2350), 0.10, -0.2)
    # 5 the ride: every stitch is heard
    for j, (t, up) in enumerate(STITCHES): sea_ = t > q["sands"]; put(t, silk(up, 1.0 if j > 2 else 1.7), (0.34 if j > 2 else 0.60) * (0.7 if sea_ else 1), 0.35 * (-1) ** j); (put(t, steel(0.5, 2650 + 130 * (j % 5)), 0.022, 0.35 * (-1) ** j) if up else None)
    for t, g, pan in ((q["ganges"] + 0.15, 0.36, (-0.7, 0.7)), (15.6, 0.42, (0.7, -0.7)), (16.75, 0.46, (-0.8, 0.8)), (17.65, 0.46, (0.7, -0.6))): put(t - 0.4, swish(0.95, 180, 2600, 0.52, pan), g)
    a = q["ganges"] + 1.0; put(a, sea(q["ship"] - a + 0.1, 0.5) * env(int((q["ship"] - a + 0.1) * SR), 0.8, 0.1)[:, None], 0.13)
    # 6 into the picture: a real ship on a real sea
    a, h = q["ship"], q["hold"]; put(a - 0.10, swish(0.92, 150, 5600, 0.78), 0.80); put(a + 0.30, sea(h - a - 0.30, 1.1) * env(int((h - a - 0.30) * SR), 0.10, 0.22)[:, None], 0.40); put(a + 0.30, sound("boom-3", 0, 2.0), 0.55); put(a + 0.30, sound("wind", 0, 3.6, 0.2), 0.34)
    for t, g in ((a + 0.62, 0.62), (a + 1.75, 0.40), (a + 2.9, 0.34)): x = secs(0.32); put(t, bandpass(rng.standard_normal(len(x)), 90, 900) * np.exp(-x * 14) * (0.5 + 0.5 * np.sin(2 * np.pi * 21 * x)), g, 0.3)                                    # the sail fills
    for t in (a + 1.0, a + 2.2, a + 3.4): put(t, creak(0.8, 62), 0.16, rng.uniform(-0.5, 0.5))
    put(a + 1.05, swish(1.35, 130, 2100, 0.45, (0.8, -0.3)), 0.55); put(h - 0.62, swish(0.74, 260, 5800, 0.82), 0.85); put(h - 0.02, sound("boom-2", 0, 1.2, 0.4), 0.55)
    # 7 below deck
    a, b = h, q["sands"]; put(a, lowpass(sea(b - a, 0.6), 420) * env(int((b - a) * SR), 0.05, 0.3)[:, None], 0.30)
    for t, f in ((a + 0.35, 58), (a + 1.45, 71), (a + 2.35, 52), (a + 3.3, 66)): put(t, creak(0.95, f), 0.20, rng.uniform(-0.6, 0.6))
    put(a + 0.12, page(0.34), 0.20); put(a + 1.70, page(0.42), 0.16, 0.3); put(b - 0.44, swish(0.72, 180, 3600, 0.64), 0.66)
    # 8 the desert from above
    a, b = q["sands"], q["bethany"]; put(a - 0.1, sound("wind", 3, 3 + b - a + 0.3, 0.3), 0.42); put(a, noise(b - a, 2600, 7600) * (slowly(int((b - a) * SR), 2.2, 0.05) ** 2 * env(int((b - a) * SR), 0.2, 0.4))[:, None], 0.055); put(a + 0.15, swish(1.5, 90, 900, 0.4, (-0.4, 0.4)), 0.42)
    for j in range(9): put(a + 0.45 + 0.27 * j, camel_bell(), 0.030 * (1.2 - 0.08 * j), 0.6 * (-1) ** j); put(a + 0.40 + 0.27 * j, footfall(0.7), 0.10, 0.3 * (-1) ** j)
    put(b - 1.05, swish(0.85, 200, 3800, 0.55, (0.5, -0.5)), 0.52)
    # 9 the house in the evening
    a, k = b, q["takes"]; out += crickets(a + 0.2, k + 0.25, 0.040); put(a + 0.65, swish(1.15, 150, 3200, 0.80), 0.52); out += fire(k, q["coins"] - 0.6, 0.075); put(k, hum(CRACK - k, 61.7) * env(int((CRACK - k) * SR), 0.5, 0.04)[:, None], 0.050)
    for t in (k + 0.55, k + 1.65): x = secs(0.85); put(t, bandpass(rng.standard_normal(len(x)), 300, 1200) * np.sin(np.pi * x / 0.85) ** 2, 0.050, -0.2)                        # she breathes in
    put(k + 0.48, noise(0.55, 500, 3600) * (np.sin(np.pi * np.arange(int(0.55 * SR)) / (0.55 * SR)) ** 2 * slowly(int(0.55 * SR), 30, 0.3))[:, None], 0.10, 0.2)                   # her sleeve, as the hand goes up
    for j in range(4): put(k + 1.46 + 0.055 * j, touch(1.0 - 0.1 * j), 0.30, 0.15)                                    # four fingers close round the neck, the little one first
    for t, g in ((CRACK - 0.50, 0.05), (CRACK - 0.30, 0.09), (CRACK - 0.17, 0.13)): put(t, creak(0.20, 240), g, 0.05)     # the stone begins to give
    put(CRACK - 0.60, swish(0.60, 120, 3000, 0.97), 0.42)
    # 10 the crack, slowed down
    put(CRACK, crack(), 0.95); put(CRACK, sound("boom-1", 0, 2.4, 0.6), 0.85); put(CRACK, sound("finale-hit", 0, 1.3, 0.6), 0.45); out += shimmer(CRACK + 0.08, q["pour"], 80, 0.050, 2400, 7600); put(CRACK + 0.30, hum(1.3, 41.2) * env(int(1.3 * SR), 0.25, 0.4)[:, None], 0.12)
    for dt, pan in ((0.35, -0.6), (0.72, 0.5), (1.12, -0.3)): put(CRACK + dt, swish(0.42, 300, 2200, 0.5, (pan, -pan)), 0.24)
    for t, g in ((36.36, 0.52), (36.53, 0.26), (36.64, 0.15), (36.71, 0.09)): put(t, stone_falls(g * 1.4), g, 0.45)              # the broken neck lands on the floor
    for j in range(3): put(q["pour"] - 0.06 + 0.05 * j, touch(0.8), 0.20, 0.3)
    # 11 oil, and the smell of it in every corner
    a, s, c = q["pour"], q["smell"], q["coins"]; put(a + 0.10, oil(s - a + 0.5) * env(int((s - a + 0.5) * SR), 0.15, 0.6)[:, None], 0.40); put(s - 0.34, swish(0.55, 300, 6400, 0.72), 0.55); put(s, burst(1.1, 200, 6000, 3.6, 0.02), 0.26); put(s, sound("boom-2", 0, 1.6, 0.6), 0.40); put(s + 0.05, swish(1.4, 140, 1700, 0.4, (-0.6, 0.6)), 0.42); out += shimmer(s - 0.3, c - 0.5, 210, 0.050, 2600, 8000); put(s + 1.2, swish(1.3, 120, 1500, 0.55, (0.5, -0.5)), 0.40); out += crickets(s + 1.5, c, 0.046)
    # 12 silver on wood, and nothing else
    a, t0, g = c, q["thirty"], q["globe"]; put(a - 0.10, swish(0.30, 300, 4200, 0.6), 0.42); put(a, hum(t0 - a, 36.7) * env(int((t0 - a) * SR), 0.6, 0.3)[:, None], 0.10)
    for t in sorted(a - 0.10 + 1.45 * rng.random(150) ** 0.8 + 0.45): put(t, silver(rng.uniform(0.3, 1.1)), 0.105 * rng.uniform(0.4, 1.3), rng.uniform(-0.9, 0.9))
    put(a + 0.05, noise(1.9, 1400, 6000) * (slowly(int(1.9 * SR), 24, 0.2) * env(int(1.9 * SR), 0.15, 0.6))[:, None], 0.075); put(a + 1.90, coin_roll(1.15), 0.12, 0.25)
    put(t0 + 0.08, swish(0.95, 260, 4600, 0.45, (-0.6, 0.9)), 0.62)
    for t in sorted(t0 + 0.10 + 0.95 * rng.random(110)): put(t, silver(rng.uniform(0.3, 0.9)), 0.100 * rng.uniform(0.3, 1.2), 0.95 * min(1, (t - t0) * 1.2) - 0.1)
    for j in range(30): put(t0 + 0.92 + 0.030 * j + 0.02 * rng.random(), silver(rng.uniform(0.6, 1.3)), 0.075, rng.uniform(-0.6, 0.6))
    put(46.42, sound("boom-1", 0, 1.8, 0.4), 0.80); put(g - 0.78, coin_roll(0.80, 9, 60), 0.16); put(g - 0.60, swish(0.72, 160, 5600, 0.86), 0.82); put(g - 0.70, steel(1.2, 1980), 0.045)
    # 13 the threads run out into the world
    a, b = g, q["heard"]; put(a, sound("boom-3", 0, 2.8), 0.85); put(a, sound("finale-hit", 0, 2.0, 0.4), 0.55); fly(3, a + 0.45, 0.42, 1.1)
    for j in range(52): t = a + 0.55 + 1.4 * (j / 52) ** 0.9; put(t, swish(0.42, 700, 5200, 0.35, (0, 0.9 * np.sin(j * 2.4))), 0.085); put(t + 0.75 + 0.6 * rng.random(), steel(0.6, float(rng.choice([1174.7, 1480, 1760, 2349.3, 2637, 2960]))), 0.030, 0.9 * np.sin(j * 2.4))
    put(a + 1.0, swish(2.1, 110, 1500, 0.5, (0.6, -0.6)), 0.52)
    # 14 the needle turns round and comes through the glass
    f = FLY; put(b - 0.05, steel(1.8, 2100), 0.075); put(b + 0.10, swish(f - b, 150, 6200, 0.97, (0.7, 0.0)), 0.72); put(f - 0.02, silk(0, 2.6), 0.62); put(f - 0.02, sound("boom-1", 0, 2.0, 0.5), 0.70); put(f, sound("rise", 0.2, 0.9, 0.05), 0.20); put(f + 0.03, steel(1.6, 2900), 0.085)
    # 15 wind again: the circle closes
    a = q["loop"]; put(a + 0.02, sound("wind", 0, DUR - a - 0.02, 0.35), 0.40); out += shimmer(a + 0.05, a + 1.3, 40, 0.045, 2400, 6400)
    for t in (56.72, 57.52): put(t, silk(1, 1.2), 0.26, 0.2); put(t + 0.02, steel(0.6, 2350), 0.030)
    put(DUR - 0.62, swish(0.62, 90, 1100, 0.98), 0.34)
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


def main():
    voice, _ = sf.read(ROOT / "public" / "audio" / "voice.wav"); pool = ProcessPoolExecutor(2); a, b = pool.submit(effects), pool.submit(music); fx, score = a.result()[:N], b.result()[:N]; pool.shutdown(); score = highpass(score, 30); fx = highpass(fx, 28); voice = voice * 1.42
    score *= SCORE_LEVEL; fx *= FX_LEVEL; q = M
    # the quiet scenes come closer
    lift = 1 + 0.35 * window(q["page"] + 0.1, q["jar"] - 0.1, 0.2, 0.2) + 0.65 * window(q["hold"] + 0.1, q["sands"] - 0.1, 0.4, 0.3) - 0.12 * window(q["sands"] + 0.1, q["bethany"], 0.3, 0.3) + 0.30 * window(q["jar"], q["map"] - 0.1, 0.1, 0.2) + 0.45 * window(q["needle"], q["ship"], 0.2, 0.2) + 0.90 * window(q["bethany"] + 0.1, q["breaks"] - 0.2, 0.4, 0.1) + 0.55 * window(q["pour"], q["smell"], 0.3, 0.4) + 0.45 * window(q["loop"] + 0.3, DUR - 0.4, 0.4, 0.4); score *= lift[:N, None]
    # held breaths: before the map opens, before the jar breaks, before the world
    hush = 1 - np.maximum.reduce([0.75 * window(q["map"] - 0.06, q["map"] - 0.012, 0.03, 0.01), 0.97 * window(CRACK - 0.20, CRACK - 0.02, 0.10, 0.01), 0.88 * window(CRACK + 0.10, CRACK + 0.40, 0.10, 0.5), 0.80 * window(q["globe"] - 0.05, q["globe"] + 0.04, 0.04, 0.01), 0.75 * window(FLY - 0.05, FLY - 0.005, 0.03, 0.01)])[:N, None]; score *= hush
    fx *= 1 - 0.85 * window(CRACK - 0.12, CRACK - 0.012, 0.08, 0.006)[:N, None]
    both = make_room(voice, score + fx, 13.0); parts = {"bed": both, "voice": np.stack([voice] * 2, 1)}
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
