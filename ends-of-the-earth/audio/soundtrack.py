"""The film's whole soundtrack on the timing in src/score.json: score, effects, sea and the voice on top.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav

The singing is a synthesised choir. It is not, and is not presented as, the Tahitian Choir's recording.
"""
import json
import pathlib

import numpy as np
import soundfile as sf
from instruments import SR, bandpass, bell, brass, choir, djembe, drone, env, highpass, hz, lowpass, noise_riser, note, pad, place, pluck, reverb, rng, taiko
from scipy.signal import butter, sosfilt

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCORE = json.loads((ROOT / "src" / "score.json").read_text())
M, DUR = SCORE["marks"], SCORE["duration"]
N = int(DUR * SR)
T = np.arange(N) / SR


def buf():
    return np.zeros((N + 6 * SR, 2))


def sound(name, a=0.0, b=None, fade=0.02):
    x, _ = sf.read(ROOT / "audio" / "sounds" / f"{name}.wav", always_2d=True)
    x = x[int(a * SR) : int(b * SR) if b else None].copy()
    n = min(int(fade * SR), len(x) // 2)
    x[:n] *= np.linspace(0, 1, n)[:, None]
    x[-n:] *= np.linspace(1, 0, n)[:, None]
    return x


def bed(name, a, b, gain, fade_in=0.4, fade_out=0.6):
    """Loop a short recording under a stretch of film, crossfading the joins."""
    x = sound(name)
    lap = int(0.5 * SR)
    n = int((b - a) * SR)
    out = np.zeros((n + len(x), 2))
    x[:lap] *= np.sqrt(np.linspace(0, 1, lap))[:, None]
    x[-lap:] *= np.sqrt(np.linspace(1, 0, lap))[:, None]
    i = 0
    while i < n:
        out[i : i + len(x)] += x
        i += len(x) - lap
    return out[:n] * env(n, fade_in, fade_out)[:, None] * gain


def music():
    pads, voices, drums, low, lead = buf(), buf(), buf(), buf(), buf()
    chord = {"Dm": ["D3", "F3", "A3"], "Bb": ["Bb2", "D3", "F3"], "F": ["F3", "A3", "C4"], "C": ["C3", "E3", "G3"], "Gm": ["G2", "Bb2", "D3"], "A": ["A2", "C#3", "E3"], "D": ["D3", "F#3", "A3"], "G": ["G2", "B2", "D3"], "Bm": ["B2", "D3", "F#3"], "Dsus": ["D3", "G3", "A3"]}

    def hold(name, a, b, gain=0.5, cutoff=1100, sing=0.0, attack=0.5, octave=1):
        place(pads, pad(chord[name], b - a + 0.8, cutoff=cutoff, attack=attack, release=0.9), a, gain)
        if sing:
            up = [n[:-1] + str(int(n[-1]) + octave) for n in chord[name]]
            place(voices, choir(up, b - a + 0.7, attack=min(0.5, attack), release=0.9), a, sing)

    def pulse(a, b, step, gain=0.5, kind="kick", swell=0.0):
        t = a
        while t < b - 0.05:
            k = 1 + swell * (t - a) / (b - a)
            place(drums, taiko(1.0) if kind == "taiko" else djembe("bass"), t, gain * k)
            t += step

    # 1 the fall: a ticking low string under the question, faster as the ground comes up
    place(low, drone(hz(note("D1")) * 2, 3.4), 0, 0.30)
    hold("Dm", 0, 2.5, 0.42, 800, attack=0.05)
    for i, t in enumerate([0, 0.5, 1.0, 1.4, 1.75, 2.0, 2.2, 2.36]):
        place(drums, djembe("bass"), t, 0.45 + 0.05 * i)
    # 2 through the planet: a driving low pulse that climbs
    pulse(M["impact"], M["water"], 0.25, 0.42, swell=0.5)
    place(low, drone(hz(note("D1")), 2.9), M["impact"], 0.5)
    hold("Bb", M["impact"], 3.8, 0.45, 700, attack=0.1)
    hold("C", 3.8, M["water"], 0.5, 1500, attack=0.1)
    # 3 empty ocean: almost nothing
    hold("Dsus", M["burst"] + 0.3, M["climb"], 0.26, 700, attack=1.2)
    for t, n in ((7.12, "D5"), (7.8, "A4"), (8.75, "F4"), (9.7, "D4")):
        place(lead, bell(hz(note(n)), 2.2), t, 0.10, pan=0.2)
    # 4 the run to the island
    pulse(M["swoop"], M["island"], 0.4, 0.34, swell=0.6)
    for a, b, c in ((10.2, 12.0, "Dm"), (12.0, 13.6, "Bb"), (13.6, 15.65, "C")):
        hold(c, a, b, 0.48, 1100, attack=0.3)
    for a, b, c in ((15.65, 17.4, "F"), (17.4, 19.1, "C"), (19.1, 21.1, "Gm")):
        hold(c, a, b, 0.52, 1500, sing=0.22, attack=0.25)
    # 5 the village sings
    for i, (a, b, c) in enumerate(((21.1, 23.6, "Dm"), (23.6, 26.0, "Bb"), (26.0, 28.0, "F"), (28.0, 30.4, "C"), (30.4, 32.2, "Dm"), (32.2, 33.8, "A"))):
        hold(c, a, b, 0.42, 1200, sing=0.0 if i == 0 else 0.75, attack=0.35, octave=1)
    t, i = 23.4, 0
    while t < 32.0:  # a hand drum on the beat the rings of light go out on
        place(drums, djembe("bass"), t, 0.42)
        place(drums, djembe("tone"), t + 0.4, 0.13)
        place(drums, djembe("tone"), t + 0.6, 0.09)
        t += 0.8
    # 6 back through the glass planet
    pulse(M["glass"], M["arrive"], 0.28, 0.32, swell=0.9)
    hold("Bb", M["glass"], 35.0, 0.45, 900, attack=0.1)
    hold("C", 35.0, M["city"], 0.5, 2000, attack=0.1)
    # 7 Jerusalem
    hold("D", M["city"], 39.4, 0.62, 1500, sing=0.6, attack=0.05)
    hold("G", 39.4, 41.2, 0.5, 1200, sing=0.32)
    hold("Bm", 41.2, M["inCity"], 0.45, 1100, sing=0.25)
    for t, n in ((38.0, "D4"), (38.6, "F#4"), (39.4, "G4"), (40.2, "F#4"), (40.8, "E4"), (41.6, "D4")):
        place(lead, pluck(hz(note(n)), 1.6), t, 0.22, pan=0.25)
    for k, (key, c) in enumerate((("inCity", "D"), ("judaea", "G"), ("samaria", "Bm"), ("uttermost", "A"))):
        a = M[key]
        b = [M["judaea"], M["samaria"], M["uttermost"], M["closed"]][k]
        hold(c, a, b, 0.5 + 0.06 * k, 1200 + 500 * k, sing=0.35 + 0.18 * k, attack=0.08)
        place(drums, taiko(1.0), a, 0.55 + 0.12 * k)
    pulse(M["uttermost"], M["closed"], 0.35, 0.30, swell=1.4)
    place(low, brass(["D3", "A3", "D4"], 2.6), M["closed"], 0.55)
    hold("D", M["closed"], 51.6, 0.6, 1700, sing=0.6, attack=0.04)
    hold("Gm", 51.6, M["rewind"], 0.42, 900, attack=0.5)
    # 9 eighteen centuries, then the sea
    for a, b, c in ((53.8, 55.6, "Dm"), (55.6, 57.1, "Bb"), (57.1, 58.6, "C"), (58.6, 60.2, "Dm"), (60.2, 61.6, "Bb"), (61.6, 62.7, "F")):
        hold(c, a, b, 0.5, 1300, sing=0.18 if a > 58 else 0.0, attack=0.2)
    pulse(M["rewind"], M["sail"], 0.4, 0.34)
    pulse(M["sail"], M["tahiti"], 0.8, 0.42, "taiko")
    pulse(M["sail"] + 0.4, M["tahiti"], 0.4, 0.22)
    for k in ("rome", "britain", "tahiti"):
        place(drums, taiko(1.0), M[k], 0.6)
    # 10-11 the last leg, and the song
    for a, b, c in ((62.7, 64.9, "Gm"), (64.9, 66.3, "C")):
        hold(c, a, b, 0.42, 1000, attack=0.4)
    for a, b, c, s in ((66.3, 67.8, "F", 0.55), (67.8, 69.4, "Dm", 0.75), (69.4, 71.0, "Bb", 0.8), (71.0, 72.8, "F", 0.95)):
        hold(c, a, b, 0.42, 1300, sing=s, attack=0.3)
    t = M["choir"] + 0.1
    while t < 72.6:
        place(drums, djembe("bass"), t, 0.36)
        place(drums, djembe("tone"), t + 0.4, 0.10)
        t += 0.8
    # 12 out, and round again
    hold("Bb", 72.8, 74.9, 0.5, 1500, sing=0.35, attack=0.2)
    hold("C", 74.9, DUR + 0.2, 0.5, 1700, sing=0.35, attack=0.3)
    pulse(74.9, DUR, 0.35, 0.30, swell=0.6)
    dry = pads * 0.85 + low * 0.55 + lead
    wet = reverb(pads * 0.8 + voices * 1.9 + lead * 0.8, 3.0, 0.42) + reverb(drums, 1.6, 0.16) * 1.15
    out = dry * 0.35 + wet
    return highpass(out[:N], 32)


def effects():
    fx = buf()
    # the fall and the hit
    place(fx, sound("dive-whoosh", 0, 2.9), 0.0, 0.55)
    place(fx, noise_riser(1.5), 1.05, 0.10)
    place(fx, sound("boom-1"), M["impact"] - 0.02, 0.95)
    # rock and fire going past
    n = int((M["water"] - M["impact"] + 0.2) * SR)
    t = np.arange(n) / SR
    rush = np.stack([bandpass(rng.standard_normal(n), 90, 900) for _ in range(2)], 1) * (0.6 + 0.4 * np.sin(2 * np.pi * (3 + 3.5 * t) * t))[:, None] * env(n, 0.12, 0.25)[:, None]
    place(fx, rush, M["impact"], 0.34)
    place(fx, bed("deep-rumble", 0, M["water"] - M["impact"] + 0.4, 1.0, 0.05, 0.3), M["impact"], 0.75)
    for at, g, p in ((2.95, 0.3, -0.5), (3.35, 0.35, 0.5), (3.8, 0.42, -0.4), (4.25, 0.4, 0.5), (4.65, 0.35, 0)):
        place(fx, sound("flight-3"), at - 0.45, g, p)
    # water, then the surface
    place(fx, sound("deep-plunge"), M["water"] - 0.06, 0.95)
    place(fx, sound("deep-bubbles"), M["water"] + 0.12, 0.85)
    m = int(1.5 * SR)
    k = np.arange(m) / SR
    burst = np.stack([bandpass(rng.standard_normal(m), 500, 9000) for _ in range(2)], 1) * (np.exp(-k * 4.2) * np.minimum(1, k / 0.012))[:, None]
    place(fx, burst, M["burst"] - 0.03, 0.42)
    place(fx, lowpass(sound("boom-3"), 220), M["burst"] - 0.03, 0.5)
    # camera moves
    for name, at, g in (("flight-2", M["climb"] - 0.2, 0.7), ("dive-rush", M["swoop"] - 0.1, 0.8), ("flight-1", 12.2, 0.6), ("flight-4", 13.0, 0.5), ("flight-2", 26.0, 0.45), ("flight-4", M["away"], 0.7),
                        ("flight-2", M["arrive"] - 1.1, 0.6), ("flight-1", M["city"] + 0.05, 0.5), ("flight-3", M["inCity"] - 0.45, 0.55), ("flight-1", M["judaea"] - 0.5, 0.5), ("flight-2", M["uttermost"] - 0.3, 0.8),
                        ("flight-2", M["rewind"] - 0.1, 0.85), ("flight-3", M["sail"] - 0.4, 0.6), ("flight-1", 60.0, 0.4), ("flight-4", 64.6, 0.5), ("flight-2", M["cta"] + 0.1, 0.8)):
        place(fx, sound(name), at, g)
    # arrivals
    place(fx, sound("bloom-major"), M["rapa"] - 0.05, 0.6)
    place(fx, sound("rise"), M["chart"] - 1.45, 0.45)
    place(fx, sound("boom-2"), M["chart"], 0.5)
    place(fx, sound("rise"), M["city"] - 1.5, 0.6)
    place(fx, sound("finale-hit"), M["city"] - 0.02, 0.75)
    place(fx, sound("rise"), M["closed"] - 1.45, 0.6)
    place(fx, sound("boom-1"), M["closed"] + 0.1, 0.8)
    for i, key in enumerate(("inCity", "judaea", "samaria")):
        place(fx, reverb(np.stack([bell(hz(note(("D5", "F#5", "A5")[i])), 1.6)] * 2, 1), 1.8, 0.4), M[key], 0.22)
    for key in ("rome", "britain", "tahiti", "landfall"):
        place(fx, sound("boom-3"), M[key], 0.35)
    place(fx, noise_riser(1.6), DUR - 1.65, 0.07)
    # the sea
    fx = fx[:N]
    for a, b, g in ((M["burst"] + 0.1, 10.4, 0.9), (12.2, 23.0, 0.55), (23.0, 32.2, 0.42), (65.9, 73.1, 0.55)):
        place(fx, bed("waves", 0, b - a, 1.0, 0.5, 0.7), a, g)
    for a, b, g in ((6.6, 10.6, 0.35), (12.0, 16.0, 0.35), (36.6, 43.0, 0.30), (58.6, 62.6, 0.35)):
        place(fx, bed("wind", 0, b - a, 1.0, 0.6, 0.8), a, g)
    # rigging and canvas under the ship
    for at in (58.8, 59.7, 60.7):
        c = int(0.5 * SR)
        u = np.arange(c) / SR
        creak = lowpass(np.sign(np.sin(2 * np.pi * np.cumsum(46 + 22 * np.sin(u * 9)) / SR)) * 0.3, 700) * np.sin(np.pi * u / 0.5) ** 2
        place(fx, creak, at, 0.10, pan=0.3)
    return fx


def main():
    voice, _ = sf.read(ROOT / "public" / "audio" / "voice.wav")
    score, fx = music(), effects()
    level = np.sqrt(sosfilt(butter(1, 5, "low", fs=SR, output="sos"), voice**2).clip(0))
    talk = np.clip(level / 0.05, 0, 1)
    talk = np.maximum.reduce([np.roll(talk, -int(s * SR)) for s in (0, 0.04, 0.08)])
    talk = sosfilt(butter(1, 3.5, "low", fs=SR, output="sos"), talk).clip(0, 1)
    score *= 0.155 / np.sqrt(np.mean(score**2))
    parts = {"score": score * (1 - 0.56 * talk)[:, None], "effects": fx * 1.2 * (1 - 0.42 * talk)[:, None], "voice": np.stack([voice * 1.3] * 2, 1)}
    mix = np.tanh(sum(parts.values()) * 0.95)
    edge = int(0.10 * SR)
    mix[-edge:] *= np.linspace(1, 0, edge)[:, None]
    mix *= 0.85 / np.abs(mix).max()
    sf.write(ROOT / "public" / "audio" / "mix.wav", mix, SR, subtype="PCM_16")
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9)
    for a in range(0, int(DUR), 7):
        s = slice(a * SR, min(N, (a + 7) * SR))
        print(f"{a:3d}s  " + "  ".join(f"{k} {db(v[s]):6.1f}" for k, v in parts.items()) + f"  mix {db(mix[s]):6.1f}")


if __name__ == "__main__":
    main()
