"""The whole soundtrack on the clock in src/score.json: one piece of music without a seam, the sounds of every scene, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

One pulse, 33 bars of four beats. Where there is gold, the music stands in the Lydian mode, the scale with the raised fourth that is named after this
country; where something falls, it is D minor. Croesus has a theme of horns; when his helmet is found again, a celesta remembers it. The last bar leads
into the first. The narrator is never covered: the music bows slowly, it does not jump.
"""
import json
import pathlib
import sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

import numpy as np
import soundfile as sf
from clock import SCORE, film, stage
from instruments import SR, bandpass, djembe, env, frame_drum, highpass, lowpass, place, pluck, reverb, rng, taiko
from orchestra import Part
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, fftconvolve, sosfiltfilt

ROOT = pathlib.Path(__file__).resolve().parent.parent
M, DUR, BEAT = SCORE["marks"], SCORE["duration"], SCORE["beat"]
TAIL = 6


AT = np.arange(34) * 4                                                          # the first beat of every bar
assert abs(DUR / BEAT - AT[-1]) < 1e-3
long = lambda b: 4
N = round(DUR * SR)
MIX_LEVEL = 0.815
ease = lambda x: x * x * (3 - 2 * x)


def window(a, b, rise=0.15, fall=0.15):
    """0 outside a..b, 1 inside, with smooth shoulders; one value per sample."""
    t = np.arange(N + TAIL * SR) / SR; return ease(np.clip((t - a + rise) / rise, 0, 1)) * ease(np.clip((b + fall - t) / fall, 0, 1))


def curve(*points):
    """A smooth line through (second, value)."""
    t = np.arange(N + TAIL * SR) / SR; x = np.array([p[0] for p in points], float); y = np.array([p[1] for p in points], float); i = np.clip(np.searchsorted(x, t, "right") - 1, 0, len(x) - 2); u = np.clip((t - x[i]) / (x[i + 1] - x[i]), 0, 1); return y[i] + (y[i + 1] - y[i]) * ease(u)


def buf():
    return np.zeros((N + TAIL * SR, 2))


def circle(x):
    """What still rings after the end belongs to the beginning: the film runs in a circle."""
    y = x[:N].copy(); r = x[N:]; y[: len(r)] += r; return y


def sound(name, a=0.0, b=None, fade=0.02, rate=1.0, back=False):
    x, _ = sf.read(ROOT / "audio" / "sounds" / f"{name}.wav", always_2d=True); x = x[int(a * SR) : int(b * SR) if b else None].copy()
    if rate != 1.0:
        t = np.arange(int(len(x) / rate)) * rate; x = np.stack([np.interp(t, np.arange(len(x)), x[:, c]) for c in range(2)], 1)
    n = min(int(fade * SR), len(x) // 2); x[:n] *= np.linspace(0, 1, n)[:, None]; x[-n:] *= np.linspace(1, 0, n)[:, None]; return x[::-1] if back else x


def secs(d):
    return np.arange(int(d * SR)) / SR


# ---------------------------------------------------------------- the music
ROOTS = "D Bb D E D E B A G D Bb G D Eb A D Bb Eb G D F Eb D Bb A D F C G D E D A".split()                 # one harmony a bar
KIND = "m M M M M M m M m m M m m M M m M M m m M M m M M m M M m M M M M".split()
STEP = {"C": 0, "D": 2, "Eb": 3, "E": 4, "F": 5, "G": 7, "A": 9, "Bb": 10, "B": 11}
ROCK, GRASS = 2.32, 3.95                                                        # the helmet meets the rock, and the ground (lens/citadel.h)
HIT, KING = M["strike"], M["own"] + 0.82                                        # the hammer; the king's own coin lies
SLIP = M["drop"] + 0.98                                                         # it leaves the edge
MID = M["fell"] + 0.47 * (M["later"] - M["fell"]); LION = M["fell"] + 0.82 * (MID - M["fell"])           # the golden lion meets the ground
WINGS = M["letter"] - 0.60                                                      # the vulture leaves


def tones(bar, low=48):
    """Root, third, fifth of a bar, as piano keys from `low` upward."""
    r = STEP[ROOTS[bar % 33]]; k = low + (r - low) % 12; return k, k + (3 if KIND[bar % 33] == "m" else 4), k + 7


def music():
    names = "cello pizz slow_strings strings tremolo bass horns trombones tuba choir oohs harp santur oud ney reed violins timpani taiko bells celesta glock".split()
    p = {k: Part(k) for k in names}; p.update(cello2=Part("cello"), harp2=Part("harp"), slow2=Part("slow_strings"), pizz2=Part("pizz"))
    T = lambda bar, beat=0.0: (AT[bar] + beat) * BEAT
    bar_at = lambda t: min(32, int(t / (4 * BEAT) + 1e-6))
    quiet = lambda t: ROCK + 1.75 <= t < M["sardis"] - 0.15 or SLIP - 0.12 <= t < M["down"] - 0.05 or M["wake"] - 0.10 <= t < M["thief"] - 0.05 or M["eyes"] - 0.1 <= t < M["eyes"] + 0.75

    def tune(part, text, at, v=84, up=0, legato=0.98):
        """A melody from second `at`; "|" between its bars."""
        out, t = [], at
        for w in text.replace("|", " ").split():
            n, b = w.split(":"); out.append((None if n == "-" else n[:-1] + str(int(n[-1]) + up), t)); t += float(b) * BEAT
        part.line(out + [(None, t)], v, legato)

    # 1 the pulse, in eighth notes: who plays it changes with the scene
    loud = curve((0, 88), (2.2, 92), (4.0, 50), (5.0, 58), (7.4, 78), (9.6, 74), (11.5, 58), (13.3, 78), (13.6, 90), (16, 80), (18.3, 70), (20.4, 56), (23.7, 70), (24, 92), (27.6, 98), (28.5, 60), (29.2, 74), (31.4, 86), (33.8, 58), (36.5, 50), (39, 74), (41.7, 86), (42, 46), (44.1, 56), (44.3, 90), (47.2, 96), (48.6, 84), (50.8, 66), (52.2, 84), (52.6, 44), (55, 54), (56.2, 48), (58.9, 56), (61.4, 62), (63.8, 38), (65.8, 46), (67.4, 70), (69.1, 74), (71, 58), (73.7, 60), (75.3, 48), (77.4, 42), (80.4, 46), (81.3, 62), (83.3, 92))
    for h in range(round(DUR / (BEAT / 2))):
        t = h * BEAT / 2; bar, i = h // 8, h % 8
        if quiet(t): continue
        r, th, f = tones(bar, 38); k = (r, f, r + 12, f, r, f, th + 12, f)[i]; v = loud[int(t * SR)] * (1.12 if i == 0 else 1.0 if i % 2 == 0 else 0.84) * rng.uniform(0.95, 1.05); R, TH, F_ = tones(bar, 57); q = (R, F_, R + 12, TH + 12, F_ + 12, TH + 12, R + 12, F_)[i]
        war = M["attack"] - 0.1 <= t < M["own"] or M["gates"] <= t < M["cliff"] or M["path"] <= t < LION; tip = M["drop"] <= t < M["watch"]; night = M["later"] + 1.5 <= t < M["letter"] or M["thief"] <= t < M["read"]; soft = M["letter"] <= t < M["wake"] or t >= M["whose"] or M["river"] <= t < M["coins"]
        if war or t < ROCK or M["strike"] <= t < M["toss"] or M["read"] + 1.5 <= t < M["found"] or t > M["eyes"]: p["cello"].note(k, t + rng.uniform(0, 0.006), BEAT * 0.40, v)
        if tip and M["down"] <= t: [p[n].note((q + 12 if t > M["back"] else q + 24 - i) + u, t + e, BEAT * 0.2, v * g) for n, u, g in (("pizz", 0, 1.0), ("pizz2", -12, 0.8)) for e in (0, BEAT / 4)]
        elif tip or night: (p["pizz"].note((r + 12, None, None, f + 12, None, r + 12, th + 12, None)[i], t, BEAT * 0.4, v * 0.95) if i in (0, 3, 5, 6) else None)
        elif M["toss"] <= t < M["attack"]: p["santur"].note(q + (12 if i % 4 == 3 else 0), t, BEAT * 0.9, v * 0.9); p["pizz"].note(k, t, BEAT * 0.3, v * 0.6)
        elif not war and t > ROCK: p["harp"].note(q, t, BEAT * 1.2, v * 0.86); (p["harp2"].note(q + 12, t, BEAT, v * 0.55) if i % 2 == 0 and soft else None)
        if M["later"] <= t < M["later"] + 1.45: [p[n].note(q + 12 * u + 2 * (e % 2), t + e * BEAT / 8, BEAT * 0.12, 62 + 6 * e) for e in range(4) for n, u in (("violins", 1), ("glock", 1))]                # days and nights
    # 2 long strings: one harmony grows out of the other
    sw = ((0, 92), (2.2, 100), (2.9, 60), (4.2, 44), (5.0, 56), (7.4, 88), (9.4, 78), (11.5, 58), (13.4, 86), (13.6, 104), (16.5, 84), (18.3, 70), (20.4, 58), (23.6, 82), (24, 90), (27.6, 100), (28.6, 50), (29.1, 66), (31.4, 90), (33.8, 58), (36.6, 46), (SLIP - 0.05, 40), (SLIP + 0.1, 16), (M["down"], 40), (41.7, 72), (41.9, 56), (44.1, 84), (47.2, 100), (LION, 108), (50.6, 60), (52.2, 80), (52.7, 42), (55, 52), (56.3, 58), (59, 74), (61.3, 82), (61.55, 26), (63.7, 24), (65.7, 46), (67.6, 88), (69.1, 74), (71.5, 56), (73.8, 80), (75.4, 64), (77.4, 56), (80.4, 60), (81.4, 72), (DUR, 98))
    for name in ("slow_strings", "slow2", "strings", "bass"):
        for (a, x), (b, y) in zip(sw, sw[1:]): p[name].swell(a, b, x, y)
    for b in range(33):
        r, th, f = tones(b, 50); d = 4 * BEAT * 1.06; a, e = T(b), T(b) + d
        [p["slow_strings"].note(k, a, e - a, 74) for k in (r, f, r + 12)]; [p["slow2"].note(k, a, e - a, 66) for k in (th + 12, f + 12)]
        low = 38 if b in (2, 3, 4, 5, 29, 30, 31) else tones(b, 28)[0]                                      # under the gold a D stays, whatever stands on it: that is the Lydian colour
        p["bass"].note(low, a, e - a, 82)
        if b in (0, 2, 3, 5, 6, 10, 12, 18, 19, 26, 27, 29, 32): [p["strings"].note(k, a, e - a, 72) for k in (r + 12, th + 12, f + 12, r + 24)]
    # 3 the fall: a line that tumbles down, two blows
    fall = (93, 92, 89, 86, 84, 81, 80, 77, 74, 72, 69, 68, 65, 62, 60, 57)
    [p[n].note(k + u, 0.06 + (ROCK - 0.1) * (1 - (1 - j / 16) ** 0.62), 0.30, v) for j, k in enumerate(fall) for n, u, v in (("violins", 0, 92), ("harp", 0, 84), ("cello2", -24, 80))]
    for t, b, v in ((0.0, 0, 104), (ROCK, 0, 118)): [p[n].note(k, t, 1.9, v * g) for n, low, g in (("trombones", 43, 0.95), ("horns", 50, 0.85), ("tuba", 31, 1.0)) for k in tones(b, low)[:: 1 if n != "tuba" else 3]]
    [p["choir"].note(k, 0, ROCK, 78) for k in tones(0, 57)]; [p["oohs"].note(k, GRASS + 0.1, M["sardis"] - GRASS, 66) for k in (62, 65, 70)]; [p["bells"].note(k, A1 + e, 2.4, v) for k, e, v in ((74, 0, 60), (81, 0.05, 44))]
    # 4 the king's theme, in the Lydian mode
    king = "D4:1 A4:1 G#4:.5 A4:.5 B4:1 | C#5:1.5 B4:.5 G#4:1 E4:1"; tune(p["horns"], king, T(2, 1), 84); tune(p["violins"], king, T(2, 1), 66, 1); [p["trombones"].note(k, T(3), 3.6 * BEAT, 62) for k in tones(3, 43)]; [p["choir"].note(k, T(3), 3.8 * BEAT, 70) for k in tones(3, 57)]; drums = []
    [p["harp"].note(k, M["sardis"] + 0.1 + 0.085 * j, 1.2, 60 + 2 * j) for j, k in enumerate((50, 54, 57, 62, 64, 68, 69, 74, 76, 80, 81, 86, 88, 92, 93))]
    # 5 the river: drops of gold
    [p[n].note(k + u, M["river"] + 0.05 + 0.14 * j, 1.6, v) for j, k in enumerate((86, 81, 90, 88, 83, 93, 86, 90, 80, 88, 92, 85)) for n, u, v in (("celesta", 0, 70), ("santur", -12, 58), ("glock", 0, 34))]
    # 6 the blow of the hammer, and the world lies there in gold
    [p["tremolo"].swell(a, b, x, y) for a, b, x, y in ((M["coins"], HIT, 30, 104), (HIT, HIT + 0.4, 104, 30))]; [p["tremolo"].note(k, M["coins"] + 0.2, HIT - M["coins"] - 0.2, 80) for k in (62, 68, 69, 74)]
    for n, low, v in (("trombones", 43, 104), ("horns", 50, 100), ("choir", 57, 96), ("strings", 62, 100)): [p[n].note(k, HIT, 2.6, v) for k in tones(4, low)]
    p["tuba"].note(26, HIT, 2.8, 112); [p["bells"].note(k, HIT + 0.02, 3.5, 88) for k in (74, 81, 86)]
    wide = "D4:1 A4:1.5 G#4:.5 A4:1 | B4:1 F#4:1 D5:1.5 C#5:.5 | A4:2"; tune(p["horns"], wide, T(5, 2.2), 86); tune(p["violins"], wide, T(5, 2.2), 80, 1); tune(p["cello2"], "D3:2 E3:2 | B2:2 F#3:2 | A2:2", T(5, 2.2), 74)
    # 7 the toss: a question that turns in the air
    [p["celesta"].note(k, M["toss"] + 0.05 + 0.115 * j, 0.9, 66 - 0.8 * j) for j, k in enumerate((81, 85, 88, 93, 88, 85, 81, 88, 93, 97, 93, 88, 85, 93, 88, 81))]; tune(p["ney"], "D5:1.5 Bb4:.5 G4:1 A4:1 | Bb4:2 A4:2", T(8, 0.3), 66); [p["choir"].note(k, C2, 3.0, 66) for k in tones(8, 57)]; [p["trombones"].note(k, C2 + 1.15, 1.6, 74) for k in tones(8, 43)]
    # 8 the war of the coins: a march that runs into its own fall
    ost = "D3:.5 D3:.5 F3:.5 D3:.5 G3:.5 F3:.5 A3:.5 G3:.5 | "; tune(p["cello2"], ost + "Bb3:.5 Bb3:.5 A3:.5 Bb3:.5 F3:.5 D3:.5 Bb2:.5 A2:.5", T(9, 1.9), 94, legato=0.7); tune(p["horns"], "D4:1 F4:1 A4:1 D5:1", T(9, 1.9), 92); [p["trombones"].note(k, T(9, x), BEAT * 0.42, 84 if x % 1 == 0 else 66) for x in (1.9, 2.4, 2.9, 3.4, 3.9, 4.4, 4.9) for k in tones(9, 43)]
    down = M["empire"] + 0.22; steps = 34; [p[n].note(k + u, down + (KING - down) * j / steps, 0.12, v + 0.8 * j) for j in range(steps) for k in (98 - round(1.25 * j),) for n, u, v in (("glock", 0, 40), ("violins", -12, 60), ("santur", -12, 58))]
    [p[n].note(k, KING, 2.0, v) for n, low, v in (("trombones", 43, 112), ("horns", 50, 100)) for k in tones(11, low)]; p["tuba"].note(31, KING, 2.2, 114)
    # 9 the Persians: reeds and drums; over the city; then only wind
    tune(p["reed"], "D4:.75 Eb4:.25 D4:.5 F4:.5 Eb4:1 D4:1 | A4:.75 Bb4:.25 A4:.5 G4:.5 F4:.5 Eb4:.5 D4:1", T(11, 2.2), 80); [p["tuba"].note(k, t, 2.2, 82) for k, t in ((26, T(12)), (27, T(13)))]; [p["horns"].note(k, M["cliff"], 1.9, 86) for k in tones(12, 50)]; [p["tremolo"].note(k, M["nobody"], M["drop"] - M["nobody"], 58) for k in (81, 85)]; [p["tremolo"].swell(M["nobody"], M["drop"], 34, 62)]
    # 10 on tiptoe; it slips; down and up again
    tune(p["reed"], "D4:.5 -:.5 F4:.5 -:.5", M["drop"] + 0.05, 58, legato=0.5); [p[n].note(k, SLIP + 0.02 + 0.045 * j, 0.2, 84 - 2 * j) for j, k in enumerate((98, 97, 94, 93, 90, 89, 86, 85, 82, 81, 78, 77, 74, 73, 70, 69)) for n in ("harp", "violins")]; p["celesta"].note(93, M["picked"] + 0.31, 1.4, 86); p["glock"].note(93, M["picked"] + 0.31, 1.4, 60)
    # 11 somebody watches
    [p["tremolo"].note(k, M["watch"], M["path"] - M["watch"], 70) for k in (51, 52, 58)]; p["tremolo"].swell(M["watch"], M["path"], 30, 98); [p["violins"].note(k, M["watch"] + 0.05, M["path"] - M["watch"] - 0.1, 44) for k in (93, 94)]; p["tuba"].note(27, M["watch"], 2.2, 88)
    # 12 the same path; the city falls
    tune(p["horns"], "D4:.5 D4:.5 F4:1 Eb4:.5 D4:.5 G4:1 | Bb4:1 A4:.5 G4:.5", M["path"] + 0.05, 96); tune(p["cello2"], "D3:.5 D3:.25 D3:.25 F3:.5 D3:.5 Eb3:.5 D3:.25 D3:.25 G3:.5 D3:.5 | Bb3:.5 Bb3:.25 A3:.25 G3:.5 F3:.5", M["path"] + 0.05, 98, legato=0.7); [p["trombones"].note(k, M["fell"], LION - M["fell"], 88) for k in tones(18, 43)]; [p["choir"].note(k, M["fell"], LION - M["fell"], 92) for k in tones(18, 57)]
    [p[n].note(k, LION, 2.3, v) for n, low, v in (("trombones", 43, 114), ("horns", 50, 104), ("strings", 62, 104), ("choir", 57, 92)) for k in tones(19, low)]; p["tuba"].note(26, LION, 2.4, 118); tune(p["cello2"], "D4:1 C4:.5 Bb3:.5 A3:1.5", MID + 0.1, 84)
    # 13 three hundred years; a flute in the night
    tune(p["ney"], "F4:1 A4:.5 G4:.5 F4:1 | Eb4:1.5 D4:.5 C4:1", M["later"] + 1.6, 62); [p["bass"].note(27, t, 1.2, 70) for t in (M["same"], M["mistake"])]; [p[n].note(k, M["mistake"] + 0.30, 1.2, v) for n, k, v in (("trombones", 39, 92), ("trombones", 46, 88), ("horns", 51, 80), ("tuba", 27, 100))]; [p["tremolo"].note(k, WINGS, 0.62, 86) for k in (75, 81, 82)]
    # 14 the letter: seven lamps, seven notes
    [p[n].note(k + u, M["letter"] - 0.05 + 0.17 * j, 2.4, v) for j, k in enumerate((74, 77, 81, 82, 86, 89, 93)) for n, u, v in (("celesta", 0, 74), ("harp", -12, 72), ("bells", -12, 30))]; [p["oohs"].note(k, M["letter"], M["wake"] - M["letter"] - 0.15, 72) for k in (62, 65, 69)]; tune(p["cello2"], "D4:1.5 F4:.5 A4:1 G4:1 | F4:1 D4:1 Bb3:1 C4:1", M["letter"] + 0.15, 78); tune(p["violins"], "A4:2 | Bb4:1 D5:1 E5:1.5", M["book"] - 0.1, 66)
    # 15 "wake up": one bell; then nothing but breath
    [p["bells"].note(k, M["wake"] + 0.08, 3.6, v) for k, v in ((57, 104), (69, 92), (76, 60))]; p["timpani"].note("A1", M["wake"] + 0.08, 1.2, 96); [p["trombones"].note(k, M["wake"] + 0.08, 1.4, 86) for k in tones(24, 43)]
    [p["tremolo"].note(k, M["thief"], M["read"] - M["thief"], 54) for k in (62, 63)]; p["tremolo"].swell(M["thief"], M["read"], 26, 92); [p["pizz"].note(k, t, 0.3, 96) for t in (M["thief"] + 0.52, M["thief"] + 1.05) for k in (38, 50)]
    # 16 reading it there: the harmony opens when the eyes go up to the cliff
    up_ = M["read"] + 1.45; [p[n].note(k, up_, M["dig"] - up_, v) for n, low, v in (("horns", 48, 90), ("trombones", 41, 82), ("choir", 60, 90)) for k in tones(27, low)]; p["tuba"].note(24, up_, 1.8, 92); tune(p["violins"], "E5:.5 G5:.5 C6:2", up_, 86); [p["harp"].note(k, up_ - 0.55 + 0.05 * j, 1.0, 72) for j, k in enumerate((48, 52, 55, 60, 64, 67, 72, 76, 79, 84, 88))]
    # 17 down into the earth; the celesta remembers the king's theme
    tune(p["cello2"], "G3:1 A3:1 Bb3:1 D4:1", M["dig"] + 0.6, 74); [p[n].note(k, M["found"] + 0.05, 3.0, v) for n, low, v in (("choir", 57, 74), ("strings", 62, 78)) for k in tones(29, low)]; [p["harp"].note(k, M["found"] + 0.05 * j, 1.6, 74) for j, k in enumerate((50, 57, 62, 66, 69, 74, 78, 81, 86))]
    slow = "D4:1 A4:1 G#4:.5 A4:.5 B4:1 | C#5:1.5 B4:.5 G#4:1 E4:1"; tune(p["celesta"], slow, M["whose"] + 0.15, 74, 1); tune(p["harp2"], slow, M["whose"] + 0.15, 60); tune(p["ney"], "A4:2 F#4:2", M["like"] + 0.2, 46)
    # 18 the eye opens, and the last bar leads into the first
    ey = M["eyes"] + 0.75; [p["tremolo"].note(k, ey, DUR - ey, 72) for k in (69, 73, 76)]; p["tremolo"].swell(ey, DUR, 28, 104); [p["horns"].note(k, T(32), 4 * BEAT, 80) for k in tones(32, 50)]; p["horns"].swell(T(32), DUR, 40, 104); [p[n].note(k, DUR - 0.62 + 0.052 * j, 0.2, 62 + 3 * j) for j, k in enumerate((69, 73, 76, 81, 85, 88, 93, 97, 100, 105, 109, 112)) for n in ("harp", "violins") if k < 106]
    # 19 drums
    drum = lambda t, v, k="D2": (p["taiko"].note(k, t, 0.6, v), p["taiko"].note("A1", t, 0.6, v * 0.8))
    for t, v in ((0.0, 118), (ROCK, 127), (GRASS, 84), (T(3), 84), (HIT, 127), (T(6), 84), (M["attack"] + 0.02, 108), (KING, 124), (M["gates"], 96), (M["cliff"] + 0.02, 104), (M["path"] + 0.03, 114), (M["fell"], 110), (LION, 127), (M["same"], 78), (M["mistake"] + 0.30, 104), (M["mistake"] + 0.52, 84), (M["wake"] + 0.08, 100), (up_, 108), (M["dig"] + 0.05, 92), (M["found"] + 0.05, 74)): drum(t, v)
    for a, b, pat in ((M["attack"] + BEAT / 2, M["own"], (84, 0, 62, 72)), (M["gates"] + BEAT / 2, M["cliff"], (80, 46, 66, 50)), (M["path"] + BEAT / 2, M["fell"], (96, 58, 80, 70))):
        for h in range(int((b - a) / (BEAT / 2))): (drum(a + h * BEAT / 2, pat[h % 4]) if pat[h % 4] else None)
    for b in range(33):
        for beat, g in ((0, 1.0), (0.36, 0.62), (2, 0.86), (2.36, 0.52)):
            t = T(b, beat); v = (84 if b == 0 else 0 if b == 1 else 56 if b < 4 else 0 if b == 4 else 70 if b < 7 else 44 if b < 9 else 82 if b < 11 else 0 if b == 11 else 70 if b < 13 else 40 if b < 14 else 0 if b < 17 else 0 if b == 17 else 86 if b < 19 else 60 if b < 20 else 42 if b < 22 else 0 if b < 23 else 40 if b < 24 else 0 if b < 26 else 58 if b < 28 else 44 if b < 30 else 0 if b < 32 else 64) * g
            if v and not quiet(t): p["timpani"].note("D2" if ROOTS[b] not in ("A", "E") else "A1", t, 0.7, v)
    for j in range(8): drum(DUR - 0.80 + j * 0.10, 34 + 9 * j)
    lengths = N / SR + TAIL; keys = list(p)
    with ThreadPoolExecutor(4) as pool: played = dict(zip(keys, pool.map(lambda k: p[k].play(lengths), keys)))
    mixd = dict(cello=.92, cello2=.95, pizz=.95, pizz2=.70, slow_strings=.62, slow2=.50, strings=.42, tremolo=.36, bass=.80, horns=.68, trombones=.54, tuba=.64, choir=.60, oohs=.56, harp=.85, harp2=.45, santur=.44, oud=.66, ney=.62, reed=.56, violins=.46, timpani=.80, taiko=.92, bells=.46, celesta=.66, glock=.26)
    pan = dict(cello=.18, cello2=-.10, pizz=-.25, pizz2=.3, slow_strings=-.15, slow2=.2, strings=0, tremolo=-.3, bass=.1, horns=-.3, trombones=.3, tuba=.2, choir=0, oohs=0, harp=-.35, harp2=.4, santur=.35, oud=-.2, ney=.1, reed=-.12, violins=-.35, timpani=0, taiko=0, bells=.2, celesta=-.2, glock=.3)
    dry = buf()
    for k in keys: y = played[k]; w = np.array([np.sqrt(1 - max(0, pan[k])), np.sqrt(1 + min(0, pan[k]))]); m = min(len(y), len(dry)); dry[:m] += y[:m] * w * mixd[k]
    dry += hand_drums(); wet = reverb(dry, 3.4, 1.0); m = min(len(wet), len(dry)); out = dry; out[:m] = dry[:m] * 0.80 + wet[:m] * 0.34; return circle(out)


A1, C2 = SCORE["said"]["A1"][12] + 0.1, SCORE["said"]["C2"][3]


def hand_drums():
    """Frame drums: with the Persians, and on the path."""
    out = buf()
    for a, b, g in ((M["gates"], M["cliff"] + 1.2, 0.30), (M["path"], M["fell"], 0.30), (M["down"], M["watch"], 0.20)):
        for i in range(int((b - a) / (BEAT / 4))):
            c = "D.t.t.D.D.t.tkt."[i % 16]; t = a + i * BEAT / 4; u = min(1, (t - a) / 0.6 + 0.45) * min(1, (b - t) / 0.9 + 0.25)          # it comes and goes, it is never switched
            if c == "D": place(out, djembe("bass"), t, g * u, 0.1)
            elif c == "t": place(out, djembe("tone"), t, g * u * 0.55, -0.2)
            elif c == "k": place(out, djembe("slap"), t, g * u * 0.5, 0.25)
    return out


# ---------------------------------------------------------------- the sounds of things
def rush(d, lo, hi, peak=0.6, pan=(0, 0)):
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


def fire(a, b, gain):
    out = buf(); d = b - a; place(out, noise(d, 90, 620) * (slowly(int(d * SR), 9, 0.3) * env(int(d * SR), 0.2, 0.2))[:, None], a, gain * 0.7)
    for _ in range(int(d * 26)): t = secs(0.03); place(out, bandpass(rng.standard_normal(len(t)), 900, 6000) * np.exp(-t * rng.uniform(120, 420)), a + d * rng.random(), gain * rng.uniform(0.3, 2.4), rng.uniform(-0.3, 0.3))
    return out


def hum(d, f=55.0):
    t = secs(d); return np.stack([sum(g * np.sin(2 * np.pi * f * m * (1 + 0.0007 * s) * t + s) for m, g in ((1, 1), (2, 0.35), (3, 0.12), (1.5, 0.25))) for s in (-1, 1)], 1)



def knock(f=1900, d=0.09, size=1.0):
    """Glazed brick on glazed brick."""
    t = secs(d); return size * (sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 60), (1.62, 0.6, 80), (2.41, 0.4, 110))) * 0.5 + bandpass(rng.standard_normal(len(t)), 700, 5200) * np.exp(-t * 140))


def stone(size=1.0, f=170):
    """Something heavy lands."""
    t = secs(0.55); return size * (np.sin(2 * np.pi * np.cumsum(f * 0.45 + f * np.exp(-t * 40)) / SR) * np.exp(-t * 14) + 0.7 * bandpass(rng.standard_normal(len(t)), 140, 1700) * np.exp(-t * 26))


def gold(f=1250, d=2.2, size=1.0):
    """Struck gold: a long pure ring."""
    t = secs(d); return size * sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 2.0), (2.76, 0.55, 3.4), (5.4, 0.28, 6), (8.93, 0.12, 10))) * np.minimum(1, t / 0.002)


def murmur(d, fear=0.0):
    """A thousand people: hundreds of small pieces of speech, none of them a word."""
    v = [sf.read(ROOT / "audio" / "takes" / f"{k}.wav")[0] for k in ("C1", "D1", "E1")]; out = np.zeros((int(d * SR) + SR, 2)); dice = np.random.default_rng(5)
    for _ in range(int(d * 95)):
        x = v[dice.integers(3)]; n = int(dice.uniform(0.10, 0.34) * 24000); a = dice.integers(0, len(x) - n); rate = dice.uniform(0.62, 1.55 + 0.35 * fear) * 0.5; g = x[a : a + n] * np.hanning(n); g = np.interp(np.arange(int(n / rate)) * rate, np.arange(n), g); k = int(dice.uniform(0, d) * SR); m = min(len(g), len(out) - k); pan_ = dice.uniform(0.15, 0.85); out[k : k + m] += (g[::-1] if dice.random() < 0.5 else g)[:m, None] * np.array([1 - pan_, pan_]) * dice.uniform(0.3, 1)
    return np.stack([bandpass(out[:, c], 170, 2300 + 900 * fear) for c in range(2)], 1)[: int(d * SR)] * 0.55


def scratch(d):
    """A finger goes through plaster."""
    n = int(d * SR); return noise(d, 700, 5200) * (slowly(n, 17, 0.10) ** 1.6)[:, None] + noise(d, 160, 700) * (slowly(n, 9, 0.2))[:, None] * 0.8


def heart(size=1.0):
    t = secs(0.42); one = lambda s: np.where(t > s, np.sin(2 * np.pi * np.cumsum(46 + 40 * np.exp(-np.maximum(0, t - s) * 45)) / SR) * np.exp(-np.maximum(0, t - s) * 17), 0); return size * (one(0) + 0.7 * one(0.19))


def splash(size=1.0):
    t = secs(1.3); return size * (bandpass(rng.standard_normal(len(t)), 260, 6200) * np.exp(-t * 7) * np.minimum(1, t / 0.008) + np.sin(2 * np.pi * np.cumsum(300 * np.exp(-t * 9) + 70) / SR) * np.exp(-t * 11) * 0.8 + 0.5 * bandpass(rng.standard_normal(len(t)), 900, 4200) * np.exp(-((t - 0.32) / 0.16) ** 2))


def creak(d, f=95, size=1.0):
    """Old timber under a heavy load: it sticks and slips."""
    t = secs(d); n = len(t); rate = f * (0.35 + 0.65 * np.interp(t, np.linspace(0, d, 9), rng.uniform(0.3, 1.0, 9))); ph = np.cumsum(rate) / SR; saw_ = 1 - 2 * (ph % 1); x = bandpass(saw_ ** 5, 180, 2600) + 0.6 * bandpass(saw_ ** 3, 420, 900); return size * x * np.sin(np.pi * np.minimum(1, t / d)) ** 0.6


def iron(f=420, d=1.4, size=1.0):
    """A blow on heavy iron."""
    t = secs(d); return size * (sum(g * np.sin(2 * np.pi * f * m * t + m) * np.exp(-t * k) for m, g, k in ((1, 1, 5), (1.71, 0.8, 6), (2.43, 0.6, 8), (3.86, 0.5, 10), (5.2, 0.35, 14))) * 0.4 + bandpass(rng.standard_normal(len(t)), 900, 6000) * np.exp(-t * 60))


def chain(d, count):
    """Links that run over each other."""
    x = np.zeros(int((d + 0.5) * SR))
    for _ in range(count): y = iron(rng.uniform(900, 2100), 0.16, rng.uniform(0.15, 0.6)); k = int(rng.uniform(0, d) * SR); x[k : k + len(y)] += y[: len(x) - k]
    return x


def oars(size=1.0):
    """Ninety oars go into the water together, and come out."""
    d = 1.25; t = secs(d); return size * (bandpass(rng.standard_normal(len(t)), 220, 3400) * (np.exp(-((t - 0.16) / 0.10) ** 2) + 0.45 * np.exp(-((t - 0.74) / 0.16) ** 2)) + 0.5 * bandpass(rng.standard_normal(len(t)), 60, 260) * np.exp(-((t - 0.20) / 0.14) ** 2))


def helmet(size=1.0, f=1180, d=1.6):
    """Thin iron and bronze on stone: bright, a little out of tune."""
    t = secs(d); return size * (sum(g * np.sin(2 * np.pi * f * m * t + 2 * m) * np.exp(-t * k) for m, g, k in ((1, 1, 6), (1.47, 0.8, 7), (2.09, 0.55, 9), (2.86, 0.5, 11), (3.97, 0.3, 15), (5.31, 0.2, 20))) * 0.36 + bandpass(rng.standard_normal(len(t)), 1400, 9000) * np.exp(-t * 70) * 0.8)


def flap(size=1.0):
    """One beat of great wings."""
    t = secs(0.34); return size * (bandpass(rng.standard_normal(len(t)), 90, 900) * np.exp(-((t - 0.12) / 0.06) ** 2) + 0.5 * bandpass(rng.standard_normal(len(t)), 900, 4200) * np.exp(-((t - 0.15) / 0.05) ** 2))


def bristles(d=0.26):
    """A brush over dry earth."""
    t = secs(d); return bandpass(rng.standard_normal(len(t)), 2200, 9500) * np.sin(np.pi * np.minimum(1, t / d)) ** 0.8 * (0.6 + 0.4 * rng.random(len(t))) + 0.25 * bandpass(rng.standard_normal(len(t)), 500, 1800) * np.sin(np.pi * t / d)


def rustle(d):
    """Papyrus that is rolled out: small cracks in a dry whisper."""
    n = int(d * SR); x = noise(d, 1500, 8200) * (slowly(n, 13, 0.08) ** 1.7)[:, None] * 0.7
    for _ in range(int(d * 55)): t = secs(0.02); place(x, bandpass(rng.standard_normal(len(t)), 1800, 9000) * np.exp(-t * rng.uniform(180, 420)), rng.uniform(0, d - 0.03), rng.uniform(0.3, 1.6), rng.uniform(-0.4, 0.4))
    return x


def crickets(d):
    n = int(d * SR); t = np.arange(n) / SR; return noise(d, 4200, 5200) * (0.35 + 0.65 * (np.sin(2 * np.pi * 14 * t) > 0.2) * slowly(n, 3, 0.2))[:, None]


def effects():
    """Every sound belongs to something seen (lens/*.h)."""
    out = buf(); put = lambda a, x, g, pan=0.0: place(out, x, max(0.0, a), g, pan)
    whoosh = lambda a, d, lo, hi, peak=0.6, g=0.3, pan=(0, 0): put(a, rush(d, lo, hi, peak, pan), g)
    bed = lambda a, b, x, g, rise=0.4, fall=0.4: put(a - rise, x(b + fall - a + rise) * env(int((b + fall - a + rise) * SR), rise, fall)[:, None], g) if a - rise >= 0 else put(0.0, x(b + fall) * env(int((b + fall) * SR), 0.02, fall)[:, None], g)
    wind = lambda d: noise(d, 140, 900) * slowly(int(d * SR), 1.2, 0.3)[:, None] + noise(d, 900, 2600) * (slowly(int(d * SR), 1.9, 0.05) ** 2)[:, None] * 0.35
    pour = lambda d: noise(d, 700, 6500) * (slowly(int(d * SR), 9, 0.35))[:, None] + noise(d, 160, 700) * 0.4
    crackle = lambda j, n, a, d, f0, f1, g: [put(a + d * rng.random(), knock(rng.uniform(f0, f1), 0.07), g * rng.uniform(0.3, 1.2), rng.uniform(-0.8, 0.8)) for _ in range(n)]
    # 1 the fall
    put(0.0, sound("boom-1", 0, 2.4, 0.6), 0.46); put(0.0, helmet(0.5, 900, 1.2), 0.16); whoosh(0.05, ROCK + 0.05, 130, 3400, 0.96, 0.62, (-0.2, 0.2)); bed(0.0, 5.0, wind, 0.10, 0, 0.5)
    for j in range(7): t = 0.55 + 1.72 * (j / 7) ** 0.72; put(t, rush(0.16, 300, 2600, 0.5), 0.10 + 0.03 * j, 0.4 * (-1) ** j)
    put(ROCK, helmet(1.0, 1180, 1.7), 0.62); put(ROCK, stone(1.1, 110), 0.56); put(ROCK + 0.01, sound("boom-2", 0, 1.8, 0.6), 0.44); put(ROCK + 0.03, burst(0.7, 500, 5200, 9), 0.26); whoosh(ROCK + 0.15, 1.35, 120, 2400, 0.9, 0.40, (0.3, -0.1)); crackle(0, 26, ROCK + 0.05, 1.1, 300, 1400, 0.10)
    put(3.72, stone(0.9, 130), 0.40); put(3.72, helmet(0.8, 1040, 1.2), 0.40); [put(t, helmet(g, f, 1.1), 0.40, x) for t, g, f, x in ((GRASS, 0.75, 1210, 0.1), (4.28, 0.5, 1330, -0.1), (4.48, 0.34, 1260, 0.05))]; [put(4.55 + 0.085 * j * (1 - 0.012 * j), helmet(0.20 * 0.82 ** j, 1500 + 30 * j, 0.3), 0.36) for j in range(12)]
    # 2 up to the king
    S_, R = M["sardis"], M["river"]; whoosh(S_ - 0.12, 2.2, 90, 2600, 0.45, 0.52, (0, 0.2)); whoosh(S_ + 1.7, 2.3, 90, 1500, 0.55, 0.36, (0.4, -0.3)); bed(S_, R - 0.3, wind, 0.085, 0.3, 0.5); put(R - 1.0, gold(660, 2.4), 0.07); put(R - 0.98, gold(990, 2.0), 0.05, 0.2)
    # 3 under water
    C = M["coins"]; put(R - 0.06, splash(1.2), 0.42); bed(R, C - 0.05, lambda d: noise(d, 60, 420) * 1.3 + noise(d, 420, 1100) * (slowly(int(d * SR), 6, 0.1) ** 2)[:, None] * 0.7, 0.32, 0.1, 0.25); out += shimmer(R + 0.1, C + 0.1, 150, 0.050, 2400, 7800)
    for _ in range(20): put(R + 1.7 * rng.random(), (lambda f: np.sin(2 * np.pi * np.cumsum(f * (1 + 0.9 * np.exp(-secs(0.10) * 50))) / SR) * np.exp(-secs(0.10) * 46))(rng.uniform(380, 1200)), 0.08 * rng.uniform(0.3, 1.2), rng.uniform(-0.7, 0.7))
    # 4 the mint
    bed(C - 0.05, C + 0.75, lambda d: noise(d, 90, 520) + noise(d, 2600, 8200) * 0.35, 0.24, 0.15, 0.4); bed(C + 0.3, HIT - 0.1, lambda d: noise(d, 3000, 8800) * (slowly(int(d * SR), 20, 0.1) ** 2)[:, None], 0.060, 0.2, 0.2); whoosh(HIT - 0.55, 0.56, 70, 1900, 0.98, 0.62)
    put(HIT, sound("boom-3", 0, 3.2, 0.8), 0.72); put(HIT, iron(260, 2.4), 0.62); put(HIT + 0.005, iron(612, 1.8), 0.34); put(HIT, stone(1.3, 80), 0.60); put(HIT + 0.02, gold(523, 4.0), 0.16); put(HIT + 0.02, gold(784, 3.4), 0.10, 0.2); bed(HIT + 0.03, HIT + 0.5, lambda d: noise(d, 4000, 9500), 0.10, 0.02, 0.6)
    bed(HIT + 0.5, HIT + 1.5, pour, 0.15, 0.2, 0.5); whoosh(HIT + 0.4, 1.5, 120, 1700, 0.5, 0.30, (-0.4, 0.4)); X = M["more"]; whoosh(X - 0.15, 1.4, 110, 2100, 0.5, 0.36, (0.3, -0.5)); whoosh(X + 1.3, 1.9, 100, 1500, 0.5, 0.28, (-0.6, 0.5))
    # 5 the toss
    O, A = M["toss"], M["attack"]; put(O - 0.02, gold(1318, 3.0), 0.26); put(O, helmet(0.4, 2100, 0.6), 0.16); whoosh(O - 0.05, 0.9, 200, 4200, 0.35, 0.36)
    for j in range(9): t = O + 0.28 + 0.52 * j; (put(t, rush(0.42, 240, 1900 + 60 * j, 0.5, (0.5 * (-1) ** j, -0.5 * (-1) ** j)), 0.20), put(t + 0.2, gold(1760 + 40 * (j % 3), 0.8), 0.022)) if t < A - 0.4 else None
    whoosh(A - 0.42, 0.55, 160, 3600, 0.95, 0.46)
    # 6 the army of coins, and its fall
    E, W = M["empire"], M["own"]; roll = lambda d: noise(d, 900, 5200) * (0.55 + 0.45 * np.sin(2 * np.pi * 21 * np.arange(int(d * SR)) / SR))[:, None] + noise(d, 200, 700) * 0.6; bed(A - 0.05, E - 0.1, roll, 0.10, 0.2, 0.2)
    for _ in range(70): u = rng.random(); put(A + (E - A + 0.1) * u, gold(rng.uniform(1300, 3200), 0.5), 0.034 * rng.uniform(0.3, 1.4), 0.8 * (1 - 2 * u) + rng.uniform(-0.2, 0.2))
    n = 82; first = E + 0.22; step = (W + 0.22 - first) / (n - 1)
    for i in range(n): u = i / (n - 1); near = 0.35 + 0.9 * np.exp(-((i - 3) / 9) ** 2) + 0.75 * u**3; put(first + step * i + 0.13, gold(1500 + 500 * np.sin(i * 2.4), 0.30, 1.0), 0.075 * near, 0.6 - 0.9 * u); put(first + step * i + 0.13, knock(1700 + 300 * np.sin(i * 1.7), 0.05), 0.10 * near, 0.6 - 0.9 * u)
    whoosh(W + 0.15, 0.70, 90, 1700, 0.96, 0.52); put(KING, gold(392, 3.2), 0.30); put(KING, gold(587, 2.8), 0.16, 0.1); put(KING, stone(1.4, 62), 0.70); put(KING, sound("boom-1", 0, 2.4, 0.6), 0.56); [put(KING + 0.10 + 0.075 * j * (1 - 0.01 * j), gold(420 + 10 * j, 0.3, 0.7 * 0.8 ** j), 0.16) for j in range(9)]
    # 7 at the gates, over the city, down its other side
    G, Q, B = M["gates"], M["cliff"], M["nobody"]; bed(G, Q, lambda d: murmur(d), 0.20, 0.15, 0.6); out[:] += fire(G, Q + 0.2, 0.05); [put(G + 0.1 + 0.55 * j, footfall(1.4), 0.20, 0.3 * (-1) ** j) for j in range(5)]; [put(G + 2.2 * rng.random(), helmet(0.35, rng.uniform(900, 1700), 0.4), 0.10 * rng.uniform(0.4, 1.2), rng.uniform(-0.8, 0.8)) for _ in range(12)]
    whoosh(Q - 0.55, 1.9, 80, 2800, 0.55, 0.62, (0, 0)); whoosh(Q + 0.9, 1.9, 80, 1500, 0.5, 0.40, (0.6, -0.4)); D, J, P_, K = M["drop"], M["down"], M["picked"], M["back"]; bed(Q + 1.2, D, wind, 0.13, 0.5, 0.3); whoosh(B + 0.4, 2.2, 70, 900, 0.6, 0.24, (-0.4, 0.3))
    # 8 it slips
    bed(D, J, wind, 0.075, 0.2, 0.2); put(D + 0.38, scratch(0.58) * env(int(0.58 * SR), 0.2, 0.05)[:, None], 0.20, -0.1); put(SLIP - 0.12, helmet(0.4, 1250, 0.7), 0.24, -0.1); put(SLIP + 0.05, helmet(0.55, 1120, 0.9), 0.26, -0.1); whoosh(SLIP + 0.05, 1.25, 120, 2600, 0.35, 0.46, (0, 0.1)); [put(SLIP + 0.75 + 0.28 * j, helmet(0.5 * 0.62**j, 1180 + 60 * j, 0.8), 0.20 * 0.75**j) for j in range(3)]
    W_ = M["watch"]
    for a, b, g in ((J, P_, 0.30), (K, W_, 0.30)):
        for j in range(int((b - a) * 9)): put(a + j / 9.0, footfall(1.0), g * rng.uniform(0.7, 1.1), 0.25 * (-1) ** j); (put(a + j / 9.0 + 0.04, knock(rng.uniform(300, 900), 0.09), 0.13 * rng.uniform(0.4, 1.2), rng.uniform(-0.5, 0.5)) if j % 2 else None)
    whoosh(J - 0.05, 0.9, 120, 2200, 0.4, 0.34, (0.4, -0.4)); whoosh(K - 0.05, 1.3, 120, 2400, 0.7, 0.34, (-0.4, 0.4)); bed(P_, K, lambda d: noise(d, 2600, 7600) * (slowly(int(d * SR), 9, 0.1) ** 2)[:, None], 0.05, 0.1, 0.1); put(P_ + 0.31, helmet(0.45, 1420, 0.9), 0.26); whoosh(P_ + 0.36, 0.5, 200, 2200, 0.7, 0.20)
    # 9 an eye
    H = M["path"]; bed(W_ + 0.02, H - 0.05, lambda d: noise(d, 2600, 8000) * (slowly(int(d * SR), 2.4, 0.1) ** 1.6)[:, None], 0.040, 0.05, 0.1); [put(W_ + 0.12 + 0.74 * j, heart(1.0 + 0.12 * j), 0.60) for j in range(3)]; whoosh(H - 0.75, 0.8, 90, 2600, 0.97, 0.36)
    # 10 the same path
    F, L = M["fell"], M["later"]
    for j in range(int((F - H) * 15)): put(H + j / 15.0 + rng.uniform(0, 0.03), footfall(0.9), 0.17 * rng.uniform(0.5, 1.2), rng.uniform(-0.8, 0.8)); (put(H + j / 15.0, knock(rng.uniform(260, 1000), 0.09), 0.10 * rng.uniform(0.3, 1.2), rng.uniform(-0.8, 0.8)) if j % 3 == 0 else None)
    [put(H + 2.9 * rng.random(), helmet(0.3, rng.uniform(800, 1700), 0.4), 0.09, rng.uniform(-0.8, 0.8)) for _ in range(12)]; whoosh(H - 0.05, 2.9, 90, 1700, 0.75, 0.32, (-0.4, 0.3)); bed(F, L - 0.2, lambda d: murmur(d, 1), 0.40, 0.2, 0.5); out[:] += fire(F, L, 0.13); bed(F, L, lambda d: noise(d, 60, 380) * slowly(int(d * SR), 5, 0.4)[:, None], 0.20, 0.1, 0.5)
    put(F + 0.25, creak(1.0, 58), 0.42); put(F + 0.40, chain(0.5, 18), 0.08); whoosh(LION - 0.95, 1.0, 60, 1500, 0.97, 0.56); put(LION, sound("boom-3", 0, 3.4, 0.8), 0.86); put(LION, stone(1.6, 55), 0.80); put(LION, gold(233, 3.2), 0.24); put(LION + 0.01, iron(180, 2.2), 0.34); put(LION + 0.03, burst(1.6, 160, 5200, 3.2, 0.02), 0.34); crackle(0, 30, LION + 0.05, 1.0, 240, 1100, 0.12)
    whoosh(MID - 0.05, 2.0, 90, 1700, 0.45, 0.38, (0, 0.2))
    # 11 three hundred years, and the night
    for j in range(4): whoosh(L + 0.02 + 0.40 * j, 0.62, 130, 2100 + 300 * j, 0.5, 0.36, (-0.7, 0.7))
    N1, SM, MI, LE = L + 1.45, M["same"], M["mistake"], M["letter"]; whoosh(N1 - 0.2, 1.6, 80, 1300, 0.5, 0.34, (0.2, -0.4)); bed(N1 + 0.2, LE - 0.2, crickets, 0.024, 0.5, 0.2); bed(N1, LE - 0.1, wind, 0.055, 0.5, 0.2)
    croak = lambda f: (lambda t: bandpass(np.sign(np.sin(2 * np.pi * f * t)) * (0.5 + 0.5 * np.sin(2 * np.pi * 27 * t)), 300, 2200) * np.sin(np.pi * t / 0.42) ** 0.8)(secs(0.42)); put(SM - 0.55, croak(150), 0.050, -0.4); put(SM + 0.45, croak(172), 0.040, 0.4)
    for k in range(2): t = MI + 0.30 + 0.22 * k; whoosh(t - 0.5, 0.52, 90, 1100, 0.95, 0.22, (0.3 * k, 0.3 * k)); put(t, stone(0.9, 150), 0.52 - 0.18 * k, 0.35 * k); put(t, knock(420, 0.2), 0.34 - 0.10 * k, 0.35 * k); put(t + 0.05, knock(510, 0.12), 0.16, 0.35 * k)
    for j in range(5): put(WINGS + 0.02 + 0.15 * j, flap(0.8 + 0.25 * j), 0.40 + 0.10 * j, 0.15 * (-1) ** j)
    for i in range(7): [put(WINGS + 0.06 + 0.05 * i + 0.21 * j, flap(0.6), 0.16 * (1 - 0.1 * j), rng.uniform(-0.8, 0.8)) for j in range(4)]
    whoosh(WINGS + 0.10, 0.75, 110, 2600, 0.72, 0.52, (-0.1, 0.1))
    # 12 the letter
    BK, WK = M["book"], M["wake"]; bed(LE, BK - 0.35, rustle, 0.20, 0.12, 0.35); bed(LE, BK - 0.3, lambda d: noise(d, 140, 620) * slowly(int(d * SR), 7, 0.4)[:, None], 0.12, 0.1, 0.4); [put(LE - 0.28 + a, rush(0.30, 240, 1700, 0.25), 0.20, x) for a, x in ((0.0, -0.5), (0.10, -0.6), (0.20, -0.3), (0.30, 0.1), (0.40, 0.4), (0.50, 0.6))]; out[:] += fire(LE, WK, 0.018); whoosh(LE + 1.3, 1.7, 80, 1100, 0.5, 0.20, (-0.4, 0.3)); whoosh(BK + 0.3, 1.9, 70, 900, 0.5, 0.24, (0.2, -0.3))
    # 13 wake up
    TH = M["thief"]; put(WK + 0.02, burst(0.9, 260, 6400, 6, 0.03), 0.30); put(WK + 0.08, sound("boom-2", 0, 1.9, 0.8), 0.36); out[:] += fire(WK, TH, 0.050); bed(WK, TH, lambda d: noise(d, 70, 420) * slowly(int(d * SR), 8, 0.4)[:, None], 0.09, 0.05, 0.1)
    # 14 like a thief
    RD = M["read"]; bed(TH, RD - 0.05, crickets, 0.026, 0.05, 0.1); breath = lambda: noise(0.85, 260, 1500) * (np.sin(np.pi * np.linspace(0, 1, int(0.85 * SR))) ** 1.6)[:, None]; put(TH + 0.02, breath(), 0.10, -0.4); put(TH + 1.15, breath(), 0.10, -0.4)
    for a, g in ((0.52, 1.0), (1.05, 0.9)): put(TH + a, footfall(1.2), 0.62 * g, 0.2); put(TH + a, bandpass(rng.standard_normal(int(0.12 * SR)), 700, 5200) * np.exp(-secs(0.12) * 40), 0.34 * g, 0.2); put(TH + a + 0.08, scratch(0.18) * env(int(0.18 * SR), 0.02, 0.1)[:, None], 0.12, 0.2)
    bed(TH + 1.35, RD - 0.1, lambda d: noise(d, 500, 2600) * slowly(int(d * SR), 6, 0.2)[:, None], 0.06, 0.1, 0.1); [put(TH + 0.30 + 0.72 * j, heart(0.8), 0.30) for j in range(3)]
    # 15 read aloud
    DG = M["dig"]; bed(RD, RD + 1.2, rustle, 0.12, 0.05, 0.4); bed(RD, DG, wind, 0.045, 0.1, 0.3); bed(RD + 1.2, DG - 0.1, lambda d: murmur(d), 0.11, 0.6, 0.3); whoosh(RD + 0.95, 1.6, 80, 1500, 0.5, 0.32); chirp = lambda f: np.concatenate([np.sin(2 * np.pi * np.cumsum(f * (1 + 0.16 * np.sin(np.pi * secs(0.07) / 0.07))) / SR) * np.hanning(int(0.07 * SR)) for _ in range(3)]); [put(RD + a, chirp(f), 0.030, x) for a, f, x in ((0.25, 3400, -0.6), (0.8, 3900, 0.7), (2.6, 3300, -0.4))]; [put(RD + 1.95 + 0.12 * j, footfall(0.7), 0.16, rng.uniform(-0.6, 0.6)) for j in range(9)]
    # 16 1987
    FD, WH, Y, Z = M["found"], M["whose"], M["eyes"], DUR; whoosh(DG - 0.12, 2.1, 70, 2200, 0.42, 0.56, (0, 0)); bed(DG + 0.3, WH - 0.2, lambda d: noise(d, 5200, 6800) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 37 * np.arange(int(d * SR)) / SR)))[:, None] * slowly(int(d * SR), 1.4, 0.4)[:, None], 0.014, 0.4, 0.5); [put(DG + 1.3 + 0.24 * j, scratch(0.18) * env(int(0.18 * SR), 0.03, 0.08)[:, None], 0.13, 0.4) for j in range(4)]
    t = DG + 2.10; j = 0
    while t < FD + 0.15: put(t, bristles(0.27), 0.30, 0.30 * (-1) ** j); (put(t + 0.12, knock(rng.uniform(900, 2600), 0.05), 0.05, rng.uniform(-0.4, 0.4)) if j % 2 else None); t += np.pi / 9.2; j += 1
    put(FD + 0.10, bristles(0.45), 0.34, 0.2); out += shimmer(FD + 0.05, FD + 1.7, 90, 0.034, 2400, 7600); put(FD + 0.12, helmet(0.35, 980, 1.6), 0.16)
    # 17 alone in the light; for a while it is new again
    bed(WH, Y - 0.2, lambda d: noise(d, 60, 260) * slowly(int(d * SR), 0.8, 0.4)[:, None], 0.075, 0.4, 0.4); out += shimmer(WH + 0.5, WH + 1.5, 120, 0.045, 2600, 8000); put(WH + 0.75, helmet(0.5, 1180, 2.0), 0.13); put(WH + 0.72, gold(1175, 2.4), 0.05, 0.2); whoosh(WH + 0.45, 0.9, 300, 3800, 0.6, 0.16, (-0.5, 0.5)); whoosh(Y - 1.55, 0.9, 200, 1900, 0.4, 0.12, (0.5, -0.5))
    # 18 the eye, and through it back to the beginning
    whoosh(Y - 0.12, 0.8, 70, 900, 0.4, 0.26); [put(Y + 0.10 + 0.68 * k, heart(0.9 + 0.12 * k), 0.50) for k in range(4)]; whoosh(Y + 0.62, 0.55, 200, 2600, 0.6, 0.20); put(Z - 1.35, sound("rise", 0.4, 1.75, 0.1), 0.18); put(Z - 1.25, rush(1.27, 80, 3000, 0.985), 0.60)
    return circle(out)


def follow(x, seconds):
    """Loudness over time."""
    n = int(seconds * SR); return np.sqrt(uniform_filter1d(x**2, n).clip(1e-12))


def make_room(voice, bed, clear=11.0):
    """The music bows to the narrator, slowly: it begins to go down a little before he speaks, stays down through his short breaths and
    comes back over more than a second, so that nobody hears it move. Only the part of the sound where words live is touched."""
    low = sosfiltfilt(butter(2, 220, "low", fs=SR, output="sos"), bed, axis=0); high = sosfiltfilt(butter(2, 5600, "high", fs=SR, output="sos"), bed, axis=0); mid = bed - low - high
    speech = follow(sosfiltfilt(butter(2, [350, 4500], "band", fs=SR, output="sos"), voice), 0.5); speech = maximum_filter1d(speech, int(1.1 * SR)); talk = np.clip((speech - 0.010) / 0.035, 0, 1)
    need = np.clip(speech / (follow(mid.mean(1), 0.45) * 10 ** (clear / 20)), 0.22, 1); gain = 1 - talk * (1 - need); gain = minimum_filter1d(gain, int(0.30 * SR)); gain = np.exp(sosfiltfilt(butter(1, 0.75, "low", fs=SR, output="sos"), np.log(np.r_[gain[::-1][: 4 * SR][::-1], gain, gain[: 4 * SR]])))[4 * SR : -4 * SR].clip(0.2, 1)
    quick = np.clip(speech / (follow(mid.mean(1), 0.08) * 10 ** ((clear - 4) / 20)), 0.35, 1); quick = sosfiltfilt(butter(1, 6, "low", fs=SR, output="sos"), 1 - talk * (1 - np.minimum(1, quick / gain))).clip(0.35, 1)          # a single loud blow may not cover a word
    return low * (1 - 0.18 * talk)[:, None] + mid * (gain * quick)[:, None] + high * np.sqrt(gain)[:, None]


def main():
    voice, _ = sf.read(ROOT / "public" / "audio" / "voice.wav"); pool = ProcessPoolExecutor(2); a, b = pool.submit(effects), pool.submit(music); fx, score = a.result(), b.result(); pool.shutdown(); score = highpass(score, 30); fx = highpass(fx, 28); voice = voice * 1.42
    # quiet scenes come nearer, loud ones step back a little: a slow hand on the fader, never a jump
    around = lambda x, d: np.sqrt(sosfiltfilt(butter(1, 1 / d, "low", fs=SR, output="sos"), np.concatenate([x[-8 * SR :], x, x[: 8 * SR]]).mean(1) ** 2)[8 * SR : -8 * SR].clip(1e-10)); level = around(score, 2.4); score = score * ((0.080 / level) ** 0.60).clip(0.4, 4.5)[:, None] * 1.15; level = around(fx, 3.0); fx = fx * ((0.055 / level) ** 0.30).clip(0.6, 2.2)[:, None] * 0.85
    hush = 1 - 0.80 * window(SLIP - 0.03, M["down"] - 0.12, 0.05, 0.25)[:N] - 0.55 * window(M["wake"] + 0.9, M["thief"] - 0.05, 0.7, 0.2)[:N]; score = score * hush[:, None]          # when it slips, the music holds its breath
    both = make_room(voice, score + fx); parts = {"bed": both, "voice": np.stack([voice] * 2, 1)}
    mix = np.tanh(sum(parts.values()) * 0.92) * MIX_LEVEL; assert np.abs(mix).max() < 0.96, np.abs(mix).max(); sf.write(ROOT / "public" / "audio" / "mix.wav", mix, SR, subtype="PCM_16")
    if "--parts" in sys.argv:
        (ROOT / "out").mkdir(exist_ok=True); sf.write(ROOT / "out" / "music.wav", score, SR, subtype="FLOAT"); sf.write(ROOT / "out" / "fx.wav", fx, SR, subtype="FLOAT")
        for k, v in parts.items(): sf.write(ROOT / "out" / f"{k}.wav", v, SR, subtype="FLOAT")
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9); cuts = sorted(M.values()); names = {v: k for k, v in M.items()}
    for a, b in zip(cuts, cuts[1:]):
        s = slice(int(a * SR), int(b * SR)); print(f"{names.get(a, 'start'):8s}{a:5.1f}  music {db(score[s]):6.1f}  effects {db(fx[s]):6.1f}  " + "  ".join(f"{k} {db(v[s]):6.1f}" for k, v in parts.items()) + f"  mix {db(mix[s]):6.1f}")


if __name__ == "__main__":
    main()
