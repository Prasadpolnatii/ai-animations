"""The whole soundtrack on the clock in src/score.json: one piece of music without a seam, the sounds of every scene, and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

One pulse, 34 bars of four beats. The melody goes up, turns round and comes back to its first note: a circle. It is a march for the
fleet, a dance for the feast, a reed flute at the grave. The pulse stops twice only: when the ship falls, and after "my circles".
The last bar leads into the first. The narrator is never covered: the music bows slowly, it does not jump.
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


AT = np.arange(35) * 4                                                          # the first beat of every bar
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
ROOTS = "D Bb F C D G D Bb C D Eb G A D D A D G A D C Bb F D Bb G D D Bb F C Bb G A".split()                 # one harmony a bar
KIND = "m M M M M m m M M m M m M m m M m m M m M M M m M m m m M M M M m M".split()
STEP = {"C": 0, "D": 2, "Eb": 3, "E": 4, "F": 5, "G": 7, "A": 9, "Bb": 10}
Q = SCORE["stage"]
FALLS, HITS, STOPS, WAKES = M["drop"] - 0.06, film(Q["drop"] + 2.42), SCORE["said"]["I1"][20] + 0.62, M["thorns"] - 0.15


def tones(bar, low=48):
    """Root, third, fifth of a bar, as piano keys from `low` upward."""
    r = STEP[ROOTS[bar % 34]]; k = low + (r - low) % 12; return k, k + (3 if KIND[bar % 34] == "m" else 4), k + 7


def courses():
    """When the light reaches each course of stones that he counts (the same as in lens/siege.h)."""
    K, F = Q["count"], Q["feast"]; u = np.linspace(0, 1, 4001); x = np.clip((u - 0.36) / 0.57, 0, 1); c = np.where(u < 0.10, 0, np.where(u < 0.36, 2.0 + np.floor(3 * (u - 0.10) / 0.26 + 1e-9), 5.5 + 16.5 * x * x * (3 - 2 * x)))
    return [film(K + (F - K) * u[np.argmax(c >= n)]) for n in range(2, 22)]


def furrows():
    """When each of the eight lines of the sundial is drawn (lens/circles.h)."""
    return [film(Q["wait"] + (Q["count"] - Q["wait"]) * ((i + 0.3) / 8 + 0.02) / 1.10) for i in range(8)]


def ladders():
    return [film(Q["feast"] + 4.55 + 0.16 * i) for i in range(9)]


def music():
    names = "cello pizz slow_strings strings tremolo bass horns trombones tuba choir oohs harp santur oud ney reed violins timpani taiko bells celesta glock".split()
    p = {k: Part(k) for k in names}; p.update(cello2=Part("cello"), harp2=Part("harp"), slow2=Part("slow_strings"), pizz2=Part("pizz"))
    T = lambda bar, beat=0.0: (AT[bar] + beat) * BEAT
    quiet = lambda t: FALLS <= t < HITS - 0.02 or STOPS <= t < WAKES

    def tune(part, text, bar, beat=0.0, v=84, up=0, legato=0.98):
        """A melody, "|" between its bars."""
        out, t = [], T(bar, beat)
        for w in text.replace("|", " ").split():
            n, b = w.split(":"); out.append((None if n == "-" else n[:-1] + str(int(n[-1]) + up), t)); t += float(b) * BEAT
        part.line(out + [(None, t)], v, legato)

    # 1 the pulse: eighth notes; who plays them changes with the scene
    loud = curve((0, 84), (2.6, 86), (4.6, 66), (6.5, 62), (9.2, 58), (11.4, 64), (13, 70), (15.6, 80), (18.2, 82), (20.9, 74), (23.5, 78), (26, 82), (28.7, 88), (31.3, 94), (33.9, 60), (38.3, 62), (38.7, 92), (40.4, 72), (41.2, 50), (43.5, 54), (45, 62), (47.5, 86), (49.4, 68), (53, 74), (54.2, 88), (56.2, 58), (60.3, 52), (66.5, 46), (70, 40), (73, 50), (75.6, 60), (78.2, 78), (80.6, 72), (81.3, 44), (83.6, 48), (84.6, 66), (DUR, 88))
    for h in range(round(DUR / (BEAT / 2))):
        t = h * BEAT / 2; bar, i = h // 8, h % 8
        if quiet(t): continue
        r, th, f = tones(bar, 38); k = (r, r, f, r, r + 12, r, f, r)[i]; v = loud[int(t * SR)] * (1.12 if i == 0 else 1.0 if i % 2 == 0 else 0.84) * rng.uniform(0.95, 1.05); R, TH, F = tones(bar, 57); q = (R, F, R + 12, TH + 12, F + 12, TH + 12, R + 12, F)[i]          # this one goes up and comes back: the circle
        rope, feast = M["rope"] <= t < M["count"], M["feast"] - 0.1 <= t < M["order"]
        if t < M["finger"] or M["map"] <= t < FALLS or M["count"] <= t < M["feast"] or t >= M["sand"] - 0.2: p["cello"].note(k, t + rng.uniform(0, 0.006), BEAT * 0.40, v)
        if rope and not (HITS < t < T(13)):
            if t < film(Q["rope"] + 4.95): (p["pizz"].note((r + 12, None, th + 12, None, f + 12, f + 11, f + 12, None)[i], t, BEAT * 0.4, v * 1.05) if i in (0, 2, 4, 5, 6) else None)
            elif t < M["wait"]: [p[n].note(x + u, t + e, BEAT * 0.22, v * g) for n, u, g in (("pizz", 0, 1.0), ("pizz2", 12, 0.8), ("cello", -24, 0.9)) for e, x in ((0, q), (BEAT / 4, R + (12 if i % 2 else 7)))]          # they run
            else: p["pizz"].note(k + 12, t, BEAT * 0.4, v * 0.8)
        elif feast: p["pizz"].note(k + 12, t, BEAT * 0.4, v * 0.85)
        elif not rope: p["harp"].note(q, t, BEAT * 1.2, v * (0.84 if t < M["fleet"] or t > M["order"] else 0.60)); (p["harp2"].note(q + 12, t, BEAT, v * 0.55) if i % 2 == 0 and (M["eureka"] <= t < M["map"] or t > M["thorns"]) else None)
    # 2 long strings: one harmony grows out of the other
    sw = ((0, 82), (2.4, 88), (4.6, 62), (6.6, 66), (9.3, 72), (11.4, 66), (14, 76), (16.8, 86), (19.4, 76), (21.7, 70), (24, 78), (27, 84), (31.3, 96), (FALLS + 0.10, 26), (HITS, 40), (34, 50), (38.4, 56), (38.8, 80), (40.6, 60), (43.5, 58), (47.4, 88), (49.4, 58), (53.4, 66), (54.4, 84), (56, 62), (59, 72), (60.4, 56), (65.4, 62), (STOPS - 0.05, 40), (STOPS + 0.25, 5), (WAKES, 6), (71, 52), (75.6, 66), (78.6, 94), (80.7, 84), (81.4, 48), (83.8, 52), (86, 68), (DUR, 88))
    for name in ("slow_strings", "slow2", "strings", "bass"):
        for (a, x), (b, y) in zip(sw, sw[1:]): p[name].swell(a, b, x, y)
    for b in range(34):
        r, th, f = tones(b, 50); d = 4 * BEAT * 1.06; a, e = T(b), T(b) + d
        if b == 12: e = FALLS
        if b == 25: e = STOPS
        if b == 26: a = WAKES
        if e - a < 0.3: continue
        [p["slow_strings"].note(k, a, e - a, 74) for k in (r, f, r + 12)]; [p["slow2"].note(k, a, e - a, 66) for k in (th + 12, f + 12)]
        if not 13 <= b <= 14: p["bass"].note(tones(b, 28)[0], a, e - a, 82)
        if b in (0, 1, 7, 8, 11, 18, 30, 33): [p["strings"].note(k, a, e - a, 72) for k in (r + 12, th + 12, f + 12, r + 24)]
    # 3 the hook: the ship in the air
    tune(p["horns"], "D4:1 A4:1 D5:1.5 C5:.5 | Bb4:1 F4:1 D5:1.5", 0, 0, 86); tune(p["violins"], "D5:1 A5:1 D6:1.5 C6:.5 | Bb5:1 F5:1 D6:1.5", 0, 0, 74); [p["trombones"].note(k, T(b), 4 * BEAT * 0.95, 72) for b in (0, 1) for k in tones(b, 43)]; [p["choir"].note(k, T(b), 4 * BEAT, 74) for b in (0, 1) for k in tones(b, 57)]
    # 4 the old man: a reed flute, then gold and water
    tune(p["ney"], "A4:1 F4:1 A4:1 C5:1 | E5:1 G4:1 C5:1 D5:1 | F#5:1.5 E5:.5 D5:2", 2, 0, 76)
    fall = film(Q["eureka"] + 0.62); [p[n].note(k + u, fall + 0.055 * j, 2.2, v * (1 - 0.06 * j)) for j, k in enumerate((74, 78, 81, 86, 90, 93)) for n, u, v in (("celesta", 0, 84), ("bells", 0, 60), ("harp", -12, 82))]; [p["choir"].note(k, T(4), 4 * BEAT, 72) for k in tones(4, 57)]
    # 5 the map, the fleet: the circle becomes a march
    march = "D4:1 G4:1 A4:1 Bb4:1 | A4:1.5 G4:.5 F4:1 D4:1 | D4:1 F4:1 Bb4:1 D5:1 | C5:1.5 D5:.5 E5:2"; tune(p["cello2"], "D3:1 G3:1 A3:1 Bb3:1", 5, 0, 84); tune(p["horns"], march, 5, 0, 74); tune(p["violins"], "- - | ".replace("- -", "-:4") + march.split("|", 1)[1], 5, 0, 66, 1)
    [p["trombones"].note(k, T(b, x), BEAT * 0.42, 74 if x % 1 == 0 else 58) for b in (6, 7, 8) for x in (0, 1, 1.5, 2, 3, 3.5) for k in tones(b, 43)]; [p["tuba"].note(tones(b, 31)[0], T(b, x), BEAT * 0.8, 78) for b in (6, 7, 8) for x in (0, 2)]
    # 6 the hand of iron: steps upward in the dark
    for b in (9, 10, 11): [p["trombones"].note(k, T(b), 4 * BEAT * 0.98, 66 + 6 * (b - 9)) for k in tones(b, 40)]; p["tuba"].note(tones(b, 28)[0], T(b), 4 * BEAT * 0.98, 82)
    tune(p["horns"], "D4:3 E4:1 | Eb4:3 F4:1 | G4:2 Bb4:2", 9, 0, 82); tune(p["cello2"], "D3:.5 D3:.5 Eb3:.5 D3:.5 D3:.5 F3:.5 Eb3:.5 D3:.5 | Eb3:.5 Eb3:.5 F3:.5 Eb3:.5 Eb3:.5 G3:.5 F3:.5 Eb3:.5 | G3:.5 G3:.5 A3:.5 G3:.5 Bb3:.5 A3:.5 Bb3:.5 C4:.5", 9, 0, 88, legato=0.7)
    [p["tremolo"].swell(a, b, x, y) for a, b, x, y in ((M["hand"], M["nose"], 40, 74), (M["nose"], FALLS, 74, 108), (FALLS, FALLS + 0.7, 108, 40), (FALLS + 0.7, HITS, 40, 84))]; [p["tremolo"].note(k, a, b - a, 74) for k, a, b in ((74, M["hand"], M["nose"]), (75, M["nose"], M["tail"]), (79, M["tail"], FALLS), (82, M["tail"], FALLS), (93, FALLS - 0.1, HITS))]
    [p["choir"].note(k, T(11), FALLS - T(11), 84) for k in tones(11, 57)]
    # 7 the rope: on tiptoe, and then they run
    tune(p["reed"], "D4:.5 -:.5 F4:.5 -:.5 A4:.5 G#4:.5 A4:.5 -:.5 | D5:.5 -:1 C5:.5 A4:.5 -:.5 F4:.5 -:.5", 13, 0, 78, legato=0.6); run = film(Q["rope"] + 4.95); [p[n].note(k + u, run + j * BEAT / 4, BEAT * 0.2, v) for j, k in enumerate((86, 84, 82, 81, 79, 77, 76, 74, 86, 85, 82, 81, 79, 77, 76, 73)) if run + j * BEAT / 4 < M["wait"] for n, u, v in (("glock", 0, 50), ("violins", 0, 80), ("violins", -12, 72))]
    # 8 eight months, eight notes
    [p[n].note(k + u, t, 2.0, v) for t, k in zip(furrows(), (86, 84, 81, 79, 77, 76, 74, 69)) for n, u, v in (("celesta", 0, 84), ("harp", -12, 78), ("bells", -12, 44))]
    # 9 he counts the stones: every course a step higher
    scale = [55 + 12 * (j // 7) + (0, 2, 3, 5, 7, 8, 11)[j % 7] for j in range(20)]; [p[n].note(k + u, t, 0.5, v) for t, k in zip(courses(), scale) for n, u, v in (("pizz", 0, 92), ("harp", 12, 78), ("santur", 12, 54))]
    tune(p["horns"], "G4:2 A4:1 Bb4:1 | C#5:3", 17, 0, 74); [p["choir"].note(k, T(18), 3.2 * BEAT, 72) for k in tones(18, 57)]
    # 10 the feast: lute and dulcimer; then something climbs
    dance = "D4:.5 F4:.25 G4:.25 A4:.5 Bb4:.5 A4:.5 G4:.5 F4:.5 E4:.5 | G4:.5 E4:.25 F4:.25 G4:.5 A4:.5 G4:.5 E4:.5 F4:.5 D4:.5"; tune(p["oud"], dance, 19, 0, 84, legato=0.9); tune(p["santur"], dance, 19, 0, 58, 1, 0.9); tune(p["reed"], "A4:1.5 G4:.5 F4:1 E4:1 | E4:2", 19, 0, 60)
    for j in range(7): p["trombones"].note(38 + j // 2, T(20, 1.0 + j / 4 * 1.0), 0.24, 48 + 7 * j); p["tuba"].note(26 + j // 2, T(20, 1.0 + j / 4), 0.24, 50 + 7 * j)
    for j, t in enumerate(ladders()[:5]): [p["trombones"].note(k, t, 0.35 if j else 1.2, 96 - 8 * j) for k in tones(21, 43)]
    # 11 the general
    tune(p["horns"], "C4:1 F4:1 G4:1 A4:1 | A4:1.5 G4:.5 F4:1 D4:1", 22, 0, 72); tune(p["cello2"], "F3:2 C4:2 | D4:3", 22, 0, 66)
    # 12 the last night: one cello
    tune(p["cello2"], "D4:2 F4:1 E4:1 | D4:3 C4:1 | Bb3:2.4", 23, 0, 74)
    # 13 the grave: the flute remembers
    p["ney"].swell(M["thorns"], M["shapes"], 78, 96); tune(p["ney"], "A4:1 D5:1 E5:1 F5:1 | E5:1 D5:1 C5:1 D5:1 | C5:2", 27, 0, 78); p["cello2"].note(38, WAKES, T(28) - WAKES, 56)
    glory = "C5:1 F5:1 G5:1 A5:1 | G5:1.5 F5:.5 E5:1 C5:1 | D5:2"; tune(p["violins"], glory, 29, 0, 88); tune(p["violins"], glory, 29, 0, 78, 1); tune(p["horns"], glory, 29, 0, 82, -1); [p["choir"].note(k, T(b), 4 * BEAT, v) for b, v in ((29, 52), (30, 82)) for k in tones(b, 57)]; [p["trombones"].note(k, T(30), 4 * BEAT * 0.97, 66) for k in tones(30, 45)]; [p[n].swell(T(29), T(30), 40, 96) for n in ("violins", "horns")]; [p[n].swell(T(30), T(31), 96, 74) for n in ("violins", "horns")]          # it grows out of the flute
    # 14 softly; then the pulse comes back and leads into the beginning
    [p["celesta"].note(k, T(31, 0.5 + 0.5 * j), 1.6, 60) for j, k in enumerate((82, 86, 89, 86, 82, 77))]; tune(p["cello2"], "G3:1 D3:1 G3:1 A3:1 | C#4:1 A3:1 C#4:1 E4:1", 32, 0, 78); tune(p["horns"], "Bb4:2 A4:1 G4:1 | A4:4", 32, 0, 70); [p[n].swell(T(32), T(33), a, b) for n, a, b in (("horns", 30, 78), ("cello2", 44, 88))]; [p["strings"].swell(T(33), DUR, 62, 100)]
    # 15 drums
    drum = lambda t, v, k="D2": (p["taiko"].note(k, t, 0.6, v), p["taiko"].note("A1", t, 0.6, v * 0.8))
    for b in range(34):
        for beat, g in ((0, 1.0), (0.36, 0.62), (2, 0.86), (2.36, 0.52)):
            t = T(b, beat); v = (76 if b < 2 else 44 if b < 5 else 66 if b < 9 else 80 if b < 12 else 0 if b < 16 else 40 if b < 17 else 60 if b < 19 else 48 if b < 22 else 40 if b < 26 else 0 if b < 28 else 46 if b < 30 else 66 if b < 31 else 0 if b < 32 else 62) * g
            if v and not quiet(t): p["timpani"].note("D2" if ROOTS[b] not in ("A", "C") else "A1", t, 0.7, v)
    for t, v in ((0.0, 118), (T(1), 96), (M["finger"], 74), (fall, 70), (T(5), 84), (T(6), 96), (M["fleet"], 112), (T(8), 92), (M["stones"], 104), (M["hand"], 112), (film(Q["nose"] + 0.62), 120), (M["tail"], 112), (FALLS, 108), (HITS, 127), (M["count"], 66), (T(18), 96), (M["feast"], 70), (ladders()[0], 122), (M["order"], 70), (film(Q["foot"] + 0.42), 88), (T(30), 104), (T(33), 88)): drum(t, v)
    for h in range(round(T(6) / (BEAT / 2)), round(T(9) / (BEAT / 2))): drum(h * BEAT / 2, (82, 50, 64, 54)[h % 4])                      # the oars and the march
    for h in range(round(T(9) / (BEAT / 2)), int(FALLS / (BEAT / 2))): drum(h * BEAT / 2, (88, 0, 60, 66)[h % 4] or 1)
    for j in range(8): drum(T(33, 2 + j / 4), 40 + 8 * j)
    lengths = N / SR + TAIL; keys = list(p)
    with ThreadPoolExecutor(4) as pool: played = dict(zip(keys, pool.map(lambda k: p[k].play(lengths), keys)))
    mixd = dict(cello=.92, cello2=.95, pizz=.95, pizz2=.70, slow_strings=.62, slow2=.50, strings=.42, tremolo=.34, bass=.80, horns=.66, trombones=.52, tuba=.62, choir=.60, oohs=.50, harp=.85, harp2=.45, santur=.42, oud=.66, ney=.62, reed=.58, violins=.46, timpani=.80, taiko=.92, bells=.40, celesta=.62, glock=.26)
    pan = dict(cello=.18, cello2=-.10, pizz=-.25, pizz2=.3, slow_strings=-.15, slow2=.2, strings=0, tremolo=-.3, bass=.1, horns=-.3, trombones=.3, tuba=.2, choir=0, oohs=0, harp=-.35, harp2=.4, santur=.35, oud=-.2, ney=.1, reed=-.12, violins=-.35, timpani=0, taiko=0, bells=.2, celesta=-.2, glock=.3)
    dry = buf()
    for k in keys: y = played[k]; w = np.array([np.sqrt(1 - max(0, pan[k])), np.sqrt(1 + min(0, pan[k]))]); m = min(len(y), len(dry)); dry[:m] += y[:m] * w * mixd[k]
    dry += hand_drums(); wet = reverb(dry, 3.4, 1.0); m = min(len(wet), len(dry)); out = dry; out[:m] = dry[:m] * 0.80 + wet[:m] * 0.34; return circle(out)


def hand_drums():
    """Frame drums: on the way with the fleet, and at the feast."""
    out = buf()
    for a, b, g in ((AT[5] * BEAT, M["stones"], 0.26), (M["feast"], M["order"], 0.30)):
        for i in range(int((b - a) / (BEAT / 4))):
            c = "D.t.t.D.D.t.tkt."[i % 16]; t = a + i * BEAT / 4; u = min(1, (t - a) / 0.95 + 0.35) * min(1, (b - t) / 1.25 + 0.25)          # it comes and goes, it is never switched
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


def effects():
    """Every sound belongs to something seen, so all times here are moments of the stage; film() says when they are heard (audio/clock.py)."""
    out = buf(); q = Q; span = lambda a, d: max(0.02, film(a + d) - film(a)); put = lambda a, x, g, pan=0.0: place(out, x(a) if callable(x) else x, max(0.0, film(a)), g, pan)
    swish = lambda d, *c, **k: lambda a: rush(span(a, d), *c, **k)                 # a sound that lasts as long as its movement: it is made when it is known where it begins
    bed = lambda a, b, x, g, rise=0.4, fall=0.4: (lambda s, e_: place(out, x(e_ - s) * env(int((e_ - s) * SR), max(0.02, film(a) - s), max(0.02, e_ - film(b)))[:, None], s, g))(max(0.0, film(a - rise)), film(b + fall))
    pour = lambda d: noise(d, 700, 6500) * (slowly(int(d * SR), 9, 0.35))[:, None] + noise(d, 160, 700) * 0.4
    # 1 a warship in the air: it begins at the end of the film already
    G = q["finger"]; e0 = DUR - 0.75; x = sea(0.75 + film(G) + 0.3, 0.5) * 0.30 + pour(0.75 + film(G) + 0.3) * 0.16; x *= env(len(x), 0.7, 0.5)[:, None]; k = int(0.75 * SR); place(out, x[:k], e0, 1.0); m = len(x) - k; out[:m] += x[k:]
    put(0.0, sound("boom-1", 0, 2.6, 0.6), 0.50); put(0.02, iron(230, 2.2), 0.30, 0.1); put(0.05, chain(1.1, 26), 0.10, 0.15); put(0.2, creak(1.5, 80), 0.20, -0.1); put(1.6, creak(1.3, 110), 0.16, 0.2); put(3.0, creak(1.1, 70), 0.15, -0.2)
    put(1.0, swish(1.7, 90, 1700, 0.6, (-0.3, 0.3)), 0.40); put(3.5, swish(1.9, 110, 3200, 0.86, (0.2, 0)), 0.60); put(G - 0.10, splash(0.8), 0.24)
    # 2 the finger in the sand
    N_, E, P_ = q["name"], q["eureka"], q["map"]; bed(G + 0.05, G + 1.9, scratch, 0.20, 0.10, 0.25); put(G + 0.9, swish(1.7, 80, 1100, 0.6), 0.26); put(N_ - 0.3, swish(0.7, 140, 1900, 0.6), 0.26); bed(G, E - 0.1, lambda d: noise(d, 3600, 7200) * (slowly(int(d * SR), 14, 0.2) ** 2)[:, None], 0.020, 0.3, 0.3)
    # 3 the golden crown
    h = E + 0.62; put(E - 0.20, swish(0.9, 200, 4200, 0.9), 0.34); put(h, splash(1.0), 0.62); put(h + 0.02, gold(620, 2.4), 0.10); put(h + 0.05, gold(988, 2.0), 0.06, 0.2)
    for j in range(22): put(h + 0.25 + 1.5 * rng.random() ** 1.5, (lambda f: np.sin(2 * np.pi * np.cumsum(f * (1 + 0.9 * np.exp(-secs(0.10) * 50))) / SR) * np.exp(-secs(0.10) * 46))(rng.uniform(700, 1900)), 0.07 * rng.uniform(0.3, 1.2), rng.uniform(-0.7, 0.7))
    bed(h + 0.35, P_ - 0.1, pour, 0.045, 0.3, 0.3)
    # 4 the map: a line, water runs in, mountains rise, letters stand up
    F = q["fleet"]; bed(P_ + 0.1, P_ + 2.0, scratch, 0.20, 0.10, 0.2); bed(P_ + 0.5, P_ + 3.6, pour, 0.17, 0.5, 0.9); put(P_ + 0.7, sound("deep-rumble", 0, 3.0, 0.8), 0.34); put(P_ + 1.5, swish(1.9, 90, 1300, 0.55, (-0.4, 0.4)), 0.34)
    for a, b in ((2.15, -0.3), (3.15, 0.35)): [put(P_ + a + 0.62 * j / 6, stone(0.35, 150), 0.24, b + 0.05 * j) for j in range(6)]
    bed(P_ + 2.4, F, lambda d: sea(d, 0.5), 0.16, 0.5, 0.3); put(P_ + 3.4, swish(1.3, 260, 2200, 0.4, (0.5, -0.5)), 0.16); put(F - 1.5, swish(1.6, 110, 3400, 0.9), 0.58)
    # 5 the fleet
    R, O = q["ready"], q["stones"]; bed(F, q["rope"] - 0.35, lambda d: sea(d, 0.8), 0.27, 0.1, 0.2)
    for j in range(int(F / 1.9), int(q["nose"] / 1.9) + 1): a = 1.9 * j + 0.30; (put(a, oars(1.0 if a < R else 0.6), 0.34, -0.1), put(a - 0.05, knock(230, 0.16), 0.24), put(a + 0.1, creak(0.8, 120), 0.06, 0.3)) if a > F - 0.2 else None
    put(F + 0.1, swish(1.5, 100, 1900, 0.5, (-0.6, 0.6)), 0.34); put(F + 2.0, swish(1.4, 120, 2100, 0.5, (0.5, -0.4)), 0.32)
    for r in range(2):
        for i in range(-4, 5): put(R + 1.55 + 0.055 * abs(i - 0.5 * r + 1.5) + 0.16 * r, knock(rng.uniform(380, 620), 0.14, 1.0), 0.30 * rng.uniform(0.6, 1.1), 0.18 * i)
    # 6 stones, bolts
    H = q["hand"]
    for i in range(9): a = O + 0.10 + 0.32 * i; put(a, stone(0.9, 120), 0.40 if i == 0 else 0.22, rng.uniform(-0.6, 0.6)); put(a, creak(0.25, 200), 0.10); put(a + 0.05, swish(1.3, 160, 1500, 0.35, (rng.uniform(-0.5, 0.5), 0)), 0.26 if i < 3 else 0.12); put(a + 2.05, splash(0.9), 0.24, rng.uniform(-0.7, 0.7))
    for i in range(26): put(O + 0.7 + 0.075 * i, swish(0.30, 900, 5200, 0.3, (rng.uniform(-0.8, 0.8), 0)), 0.055)
    # 7 the hand of iron
    N1, T1, D = q["nose"], q["tail"], q["drop"]; put(H - 0.05, creak(1.7, 62), 0.46, 0.1); put(H + 0.1, sound("deep-rumble", 0, 2.2, 0.6), 0.44); put(H + 0.3, chain(1.5, 60), 0.16, 0.1); put(H + 0.15, swish(1.5, 70, 900, 0.75), 0.42); put(H + 1.5, iron(180, 1.8), 0.28)
    put(N1 - 0.5, chain(0.9, 34), 0.16); put(N1 + 0.60, iron(150, 2.6), 0.62); put(N1 + 0.62, stone(1.2, 70), 0.60); put(N1 + 0.63, knock(320, 0.3), 0.40); put(N1 + 0.64, sound("boom-2", 0, 1.8, 0.5), 0.44)
    bed(N1 + 0.8, D + 0.2, pour, 0.20, 0.3, 0.5); [put(N1 + 0.9 + 0.62 * j, creak(rng.uniform(0.7, 1.2), rng.uniform(55, 105)), 0.30, rng.uniform(-0.4, 0.4)) for j in range(7)]; bed(T1 - 0.3, D + 0.1, lambda d: murmur(d, 1), 0.34, 0.4, 0.3); put(T1 + 1.45, swish(1.5, 100, 1700, 0.5, (0.5, -0.5)), 0.34)
    for j in range(26): put(T1 + 0.2 + 2.4 * rng.random(), knock(rng.uniform(260, 900), 0.10), 0.10 * rng.uniform(0.3, 1.2), rng.uniform(-0.8, 0.8))
    # 8 it lets go
    put(D + 0.08, iron(300, 2.4), 0.46); put(D + 0.10, chain(0.7, 30), 0.16); put(D + 0.35, sound("rise", 0, 2.0, 0.1), 0.16); put(D + 0.4, swish(2.05, 60, 1500, 0.95), 0.74); w = D + 2.42; put(w, sound("boom-3", 0, 3.4, 0.8), 0.80); put(w, stone(1.4, 60), 0.70); put(w, splash(1.6), 0.80); put(w + 0.02, burst(2.4, 160, 7600, 2.0, 0.02), 0.52)
    # 9 one little rope
    A, W, S_ = q["rope"], q["wait"], q["rope"] + 4.95; bed(A + 0.2, W + 0.1, lambda d: noise(d, 160, 1100) * slowly(int(d * SR), 1.3, 0.3)[:, None], 0.060, 0.2, 0.3); bed(A + 0.3, A + 2.4, lambda d: murmur(d), 0.13, 0.3, 0.8); put(A + 1.5, swish(1.7, 90, 1100, 0.55), 0.30); [put(A + a, creak(0.9, 150), 0.12, -0.05) for a in (3.0, 4.1)]; put(S_ - 0.06, swish(0.34, 260, 2600, 0.4), 0.26); put(S_, creak(0.4, 230), 0.16)
    bed(S_ + 0.15, W - 0.1, lambda d: murmur(d, 1), 0.50, 0.08, 0.5)
    for j in range(130): u = rng.random() ** 1.3; put(S_ + 0.12 + 1.7 * u, (gold(rng.uniform(500, 1500), 0.35, 0.8) if j % 3 == 0 else knock(rng.uniform(240, 760), 0.13)), 0.075 * (1.15 - 0.6 * u) * rng.uniform(0.4, 1.3), rng.uniform(-0.9, 0.9))
    for j in range(150): put(S_ + 0.35 + 1.75 * rng.random(), footfall(1.0), 0.13 * rng.uniform(0.3, 1.1), rng.uniform(-0.9, 0.9))
    # 10 eight months of shadows
    K = q["count"]; put(W - 0.1, swish(1.7, 70, 900, 0.5, (-0.7, 0)), 0.30); put(W + 1.4, swish(1.7, 70, 900, 0.5, (0, 0.7)), 0.28)
    for t in furrows(): place(out, scratch(0.26) * env(int(0.26 * SR), 0.02, 0.12)[:, None], t, 0.24); place(out, knock(1500, 0.05), t, 0.05)
    # 11 stone after stone
    for j, t in enumerate(courses()): place(out, stone(0.6, 130 + 9 * j), t, 0.40 if j < 3 else 0.22, 0.0); place(out, knock(900 + 70 * j, 0.07), t, 0.10)
    X = q["feast"]; put(K + 2.0, swish(3.3, 70, 1500, 0.75), 0.38); bed(K, X - 0.1, lambda d: noise(d, 200, 900) * slowly(int(d * SR), 1.4, 0.3)[:, None], 0.050)
    # 12 the night of wine; ladders
    Y = q["order"]; bed(X, q["circles"] - 0.2, lambda d: noise(d, 4200, 5200) * (0.35 + 0.65 * (np.sin(2 * np.pi * 14 * np.arange(int(d * SR)) / SR) > 0.2) * slowly(int(d * SR), 3, 0.2))[:, None], 0.022, 0.2, 0.3); bed(X, X + 3.4, lambda d: murmur(d), 0.12, 0.2, 0.9); out += fire(film(X), film(q["circles"] - 0.1), 0.040)
    for t in np.sort(X + 0.2 + 2.6 * rng.random(9)): put(t, gold(rng.uniform(1500, 3000), 0.8), 0.020 * rng.uniform(0.5, 1.5), rng.uniform(-0.9, 0.9))
    snore = lambda: bandpass(rng.standard_normal(int(1.0 * SR)), 90, 520) * np.sin(np.pi * np.linspace(0, 1, int(1.0 * SR))) ** 1.5 * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 31 * secs(1.0)))); put(X + 0.45, snore(), 0.17, -0.3); put(X + 1.95, snore(), 0.17, -0.3)
    put(X + 2.3, swish(1.8, 90, 1500, 0.65), 0.36); L_ = X + 4.55
    for i in range(9): put(L_ + 0.16 * i - 1.0, swish(1.0, 90, 1000, 0.92), 0.26 if i == 0 else 0.10, 0.25 * ((i & 1) * 2 - 1) * (i > 0)); put(L_ + 0.16 * i, stone(1.0, 150), 0.62 if i == 0 else 0.26, 0.2 * ((i & 1) * 2 - 1) * (i > 0)); put(L_ + 0.16 * i, knock(420, 0.2), 0.34 if i == 0 else 0.16)
    for j in range(16): put(L_ + 0.5 + 0.12 * j, knock(rng.uniform(300, 520), 0.09), 0.11 * rng.uniform(0.6, 1.2), rng.uniform(-0.4, 0.4))
    put(Y - 0.15, swish(0.8, 120, 1700, 0.6), 0.24)
    # 13 the last night
    C, Z, B = q["circles"], q["foot"], q["dark"]; put(C - 0.25, swish(1.0, 100, 1500, 0.5), 0.26); out += fire(film(C), film(Z + 0.6), 0.022); talk = SCORE["said"]["I1"][20] + 0.55; place(out, scratch(talk - M["circles"]) * env(int((talk - M["circles"]) * SR), 0.2, 0.15)[:, None], M["circles"], 0.13)
    for j in range(5): put(C + 0.05 + 0.42 * j, footfall(1.0), 0.30 + 0.05 * j, 0.3 - 0.05 * j); put(C + 0.09 + 0.42 * j, chain(0.12, 7), 0.045, 0.3)
    put(Z + 0.42, stone(1.0, 72), 0.62); put(Z + 0.42, bandpass(rng.standard_normal(int(0.5 * SR)), 900, 6200) * np.exp(-secs(0.5) * 11), 0.34); put(Z + 0.42, footfall(1.3), 0.60); put(Z + 0.75, bandpass(rng.standard_normal(int(0.4 * SR)), 300, 1600) * np.exp(-secs(0.4) * 9), 0.16)
    V = q["thorns"]; bed(B + 0.4, V + 0.6, lambda d: noise(d, 2600, 8000) * (slowly(int(d * SR), 2.4, 0.1) ** 1.6)[:, None] + noise(d, 120, 500) * 0.5, 0.085, 0.5, 0.8)
    # 14 the thorns
    U = q["shapes"]; bed(V + 0.2, U - 0.3, lambda d: noise(d, 200, 1500) * slowly(int(d * SR), 1.1, 0.3)[:, None], 0.060, 0.5, 0.8)
    for j in range(60): u = rng.random(); put(V + 0.5 + 3.4 * u, bandpass(rng.standard_normal(int(0.09 * SR)), 900, 6800) * np.exp(-secs(0.09) * 50), 0.13 * rng.uniform(0.3, 1.3), rng.uniform(-0.8, 0.8))
    [put(V + a, creak(0.7, 190), 0.10, b) for a, b in ((0.8, -0.4), (1.6, 0.4), (2.6, 0.0))]
    chirp = lambda f: np.concatenate([np.sin(2 * np.pi * np.cumsum(f * (1 + 0.16 * np.sin(np.pi * secs(0.07) / 0.07))) / SR) * np.hanning(int(0.07 * SR)) for _ in range(3)]); [put(V + a, chirp(f), 0.030, b) for a, f, b in ((2.2, 3400, -0.6), (3.9, 3900, 0.7), (5.4, 3300, -0.4), (6.3, 4100, 0.5))]
    # 15 the ball becomes gold, light runs round it
    I = q["like"]; put(U + 0.85, gold(587, 3.2), 0.10); put(U + 0.9, gold(880, 2.8), 0.07, 0.2); out += shimmer(film(U + 0.8), film(U + 3.2), 130, 0.050, 2400, 7600); put(U + 0.95, swish(0.9, 300, 3600, 0.5, (-0.5, 0.5)), 0.18); put(U + 1.95, swish(0.9, 300, 3600, 0.5, (0.5, -0.5)), 0.18); put(U + 2.0, gold(1175, 2.2), 0.05, -0.2)
    # 16 written with a finger; and the drawing turns into the ship again
    J = q["sand"]; put(I - 0.25, swish(0.9, 120, 1700, 0.5), 0.22); bed(I, I + 1.9, scratch, 0.15, 0.1, 0.15); bed(J + 0.1, J + 2.3, scratch, 0.15, 0.15, 0.2); put(J + 0.6, swish(2.6, 70, 1100, 0.6), 0.28); put(q["end"] - 1.35, swish(1.4, 90, 2600, 0.97), 0.55); put(q["end"] - 1.3, sound("rise", 0.6, 2.0, 0.1), 0.14)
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
    hush = window(0, STOPS, 0.01, 0.45)[:N] + window(WAKES + 1.5, DUR + 1, 1.5, 0.01)[:N]; score = score * np.clip(hush, 0.03, 1)[:, None]          # after "my circles" nobody plays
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
