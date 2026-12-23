"""The film's whole soundtrack, synthesised, on the timing in src/score.json.

    python audio/voice.py && python audio/soundtrack.py    # -> public/audio/mix.wav
"""
import json

import numpy as np
import soundfile as sf
from bells import NOTE, SR, band, bell, put, rain, rng, space, tick, whoosh
from scipy.signal import butter, sosfilt
from voice import ROOT

SCORE = json.loads((ROOT / "src" / "score.json").read_text())
DUR, SHOT = SCORE["duration"], SCORE["shots"]
N = int(DUR * SR)
T = np.arange(N) / SR


def gate(a, b, fade_in=0.25, fade_out=0.35):
    """1 between a and b, with soft edges."""
    return np.clip((T - a) / fade_in + 0.5, 0, 1) * np.clip((b - T) / fade_out + 0.5, 0, 1)


def noise(n=N):
    return rng.normal(0, 1, n)


def chime():
    """The bells far above the street: quarter bells for the tune, then Big Ben itself."""
    dry = np.zeros(N + 8 * SR)

    def ring(name, at, gain, size=1.0, dur=7.0):
        b = bell(NOTE[name], dur, size) * gain
        i = int(at * SR)
        n = min(len(b), len(dry) - i)
        dry[i : i + n] += b[:n]

    hook = SCORE["phrases"][0]["notes"]
    for name, at in zip(hook, SCORE["hookNotes"]):
        ring(name, at, 1.0)
    for p in SCORE["phrases"]:
        for name, at in zip(p["notes"], p["at"]):
            ring(name, at, 1.12)
    # far away over Parliament, under "a prayer rings out"
    far = np.zeros_like(dry)
    keep, dry = dry, far
    for name, at in zip(SCORE["phrases"][1]["notes"], (37.6, 38.25, 38.9, 39.55)):
        ring(name, at, 0.26)
    far = band(dry, 200, 2600)
    dry = keep
    ring("E3", SCORE["strike"], 2.3, size=1.9, dur=8.0)
    near = space(dry, 2.8, 0.30)
    return (near + space(far, 4.0, 1.0, seed=8))[:N]


def city():
    """Traffic hiss on a wet bridge, passing cars and a low hum."""
    out = np.zeros((N, 2))
    env = gate(*SHOT["city"], 0.3, 0.2)
    for ch in range(2):
        out[:, ch] = (band(noise(), 250, 2200) * 0.045 + band(noise(), 40, 140) * 0.10) * env
    for at, pan in ((4.6, 0.2), (6.1, 0.8), (7.6, 0.35)):
        x = np.exp(-(((T - at) / 0.55) ** 2))
        car = band(noise(), 300, 1700) * x * 0.13
        out += np.stack([car * (1 - pan), car * pan], 1)
    return out


def gears():
    """The going train: a heavy tick each time the wheels step, over a room hum."""
    out = np.zeros((N, 2))
    a, b = SHOT["gears"][0], SHOT["plaque"][1]
    for k, at in enumerate(np.arange(a + 0.25, b - 0.2, 0.9)):
        put(out, tick(), at, 0.62 if at < SHOT["gears"][1] else 0.22)
        put(out, band(tick(), 900, None), at + 0.06, 0.28 if at < SHOT["gears"][1] else 0.1)
    hum = (np.sin(2 * np.pi * 55 * T) + 0.5 * np.sin(2 * np.pi * 110.4 * T)) * 0.022 + band(noise(), 70, 320) * 0.03
    out += (hum * gate(a, b, 0.2, 0.3))[:, None]
    return out


def pad():
    """A quiet bed: open fifths on E that warm to E major when the prayer is named, and resolve on the strike."""
    out = np.zeros((N, 2))
    chords = [(4.0, 15.2, ("E2", "B2", "E3"), 0.6), (15.0, 28.6, ("E2", "B2"), 0.35),
              (28.2, 34.8, ("E2", "B2", "G#3", "E3"), 1.0), (34.4, 39.8, ("C#2", "G#2", "E3"), 0.8),
              (39.4, 42.9, ("B1", "F#2", "D#3"), 0.9), (42.6, 45.6, ("E2", "B2", "G#3", "E3"), 1.0)]
    semis = {"C": -9, "D": -7, "E": -5, "F": -4, "G": -2, "A": 0, "B": 2}
    for a, b, names, gain in chords:
        env = gate(a, b, 1.4, 1.2) * gain
        for name in names:
            f = 440 * 2 ** ((semis[name[0]] + ("#" in name) + 12 * (int(name[-1]) - 4)) / 12)
            for ch, det in enumerate((0.9985, 1.0015)):
                v = sum(np.sin(2 * np.pi * f * det * h * T + h) / h**1.7 for h in range(1, 6))
                v *= 1 + 0.25 * np.sin(2 * np.pi * (0.13 + 0.03 * ch) * T + f)
                out[:, ch] += v * env * 0.020
    return out


def main():
    voice, _ = sf.read(ROOT / "public" / "audio" / "voice.wav")
    outside = gate(0, SHOT["gears"][0], 0.01, 0.25) + 0.30 * gate(*SHOT["bells"]) + 0.55 * gate(SHOT["parliament"][0], DUR + 1)
    outside += 0.10 * gate(SHOT["gears"][0], SHOT["plaque"][1])
    beds = rain(DUR)[:N] * 0.8 * outside[:, None] + city() + gears() + pad()
    beds += (band(noise(), 200, 900) * 0.012 * gate(*SHOT["page"]))[:, None]
    fx = np.zeros((N, 2))
    put(fx, tick(), 0.0, 0.40)
    put(fx, tick(), 2.0, 0.22)
    put(fx, whoosh(), 0.35, 0.9)
    put(fx, whoosh(1.1), SHOT["gears"][0] - 0.75, 2.6)
    put(fx, whoosh(1.0), SHOT["bells"][0] - 0.6, 1.4)
    put(fx, whoosh(0.9), SHOT["parliament"][0] - 0.5, 1.4)
    put(fx, tick(), SCORE["strike"] - 0.07, 0.9)
    bells = chime()

    # the voice leads: beds and bells step back while it speaks
    env = np.sqrt(sosfilt(butter(1, 5, "low", fs=SR, output="sos"), voice**2).clip(0))
    speaking = np.clip(env / 0.05, 0, 1)
    speaking = np.maximum.accumulate(speaking[::-1].reshape(-1, 48).max(1).repeat(48)[::-1].reshape(1, -1), 0)[0]
    speaking = sosfilt(butter(1, 4, "low", fs=SR, output="sos"), speaking).clip(0, 1)
    mix = beds * (1 - 0.45 * speaking)[:, None] + bells * (1 - 0.62 * speaking)[:, None] + fx
    mix += (voice * 1.25)[:, None]
    mix[-int(0.12 * SR) :] *= np.linspace(1, 0, int(0.12 * SR))[:, None]
    mix = np.tanh(mix * 1.05)
    mix *= 0.85 / np.abs(mix).max()
    sf.write(ROOT / "public" / "audio" / "mix.wav", mix, SR, subtype="PCM_16")
    for name, (a, b) in SHOT.items():
        seg = mix[int(a * SR) : int(b * SR)]
        print(f"{name:11s} rms {20 * np.log10(np.sqrt(np.mean(seg**2))):6.1f} dB  peak {np.abs(seg).max():.2f}")


if __name__ == "__main__":
    main()
