"""Original procedural score for chapters 1-7 (no licensing issues).

Writes public/music/c1.mp3 ... c7.mp3 (and .wav masters, not committed), timed to src/data/episode_timeline.json,
so it re-times automatically when the narration (e.g. ElevenLabs) changes:
  python scripts/build_score_episode.py

Each chapter is a list of (beat_id, mood). A mood plays from just before that
beat until the next section starts, with crossfades. The bed is ducked under
the narration. All in D minor / D phrygian-dominant so sections join cleanly.
"""
import json, math, pathlib, subprocess, sys
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR = 48000
MUS = ROOT / "public/music"
SFX = ROOT / "public/sfx"
MUS.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(11)

SECTIONS = {
    "c1": [("c1_01", "pulse80"), ("c1_07", "drone"), ("c1_11", "night"), ("c1_15", "pulse90"), ("c1_21", "tension")],
    "c2": [("c2_01", "oud"), ("c2_11", "drone"), ("c2_12", "night"), ("c2_15", "ascent")],
    "c3": [("c3_01", "oud"), ("c3_06", "ascent"), ("c3_13", "hope"), ("c3_15", "lament")],
    "c4": [("c4_01", "drone"), ("c4_04", "pulse80"), ("c4_10", "hope"), ("c4_12", "pulse90"), ("c4_16", "tension"), ("c4_19", "clock")],
    "c5": [("c5_01", "lament"), ("c5_06", "night"), ("c5_14", "pulse90"), ("c5_23", "tension"), ("c5_26", "drone"), ("c5_28", "lament")],
    "c6": [("c6_01", "lament"), ("c6_05", "drone"), ("c6_10", "lament"), ("c6_14", "stop"), ("c6_15", "drone"), ("c6_16", "riser")],
    "c7": [("c7_01", "hope"), ("c7_03", "ascent"), ("c7_07", "drone"), ("c7_08", "stop"), ("c7_09", "pulse80"), ("c7_13", "hope")],
}

N_ = {n: 440 * 2 ** ((i - 9) / 12 + o - 4) for o in range(1, 7) for i, n0 in enumerate("C C# D Eb E F F# G Ab A Bb B".split()) for n in [f"{n0}{o}"]}
Dm = ["D3", "F3", "A3"]; Bb = ["Bb2", "D3", "F3"]; Gm = ["G2", "Bb2", "D3"]; Eb = ["Eb3", "G3", "Bb3"]
A7 = ["A2", "C#3", "E3"]; Dmaj = ["D3", "F#3", "A3"]; G = ["G2", "B2", "D3"]; Bm = ["B2", "D3", "F#3"]; A = ["A2", "C#3", "E3"]


def t_(d):
    return np.arange(int(d * SR)) / SR


def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)


def pad(notes, d, bright=900, det=0.3):
    t = t_(d)
    y = np.zeros(len(t))
    for n in notes:
        f = N_[n] if isinstance(n, str) else n
        for dd in (-det, det):
            y += np.sin(2 * np.pi * (f + dd) * t + rng.uniform(0, 6)) + 0.3 * np.sin(2 * np.pi * 2 * (f + dd) * t + rng.uniform(0, 6))
    y = lp(y, bright)
    a = min(1.6, d / 3)
    e = np.minimum(1, np.minimum(t / a, (d - t) / a)).clip(0, 1)
    return y * e / len(notes)


_pl = {}


def pluck(n, d=1.4, bright=0.55):
    key = (n, d, bright)
    if key not in _pl:
        f = N_[n]
        L = int(SR / f)
        buf = list(rng.uniform(-1, 1, L) * bright + lp(rng.uniform(-1, 1, L), 2000) * (1 - bright))
        out = np.zeros(int(d * SR))
        for i in range(len(out)):
            j = i % L
            out[i] = buf[j]
            buf[j] = 0.996 * 0.5 * (buf[j] + buf[(j + 1) % L])
        _pl[key] = out * np.exp(-np.linspace(0, 3, len(out)))
    return _pl[key]


def kick(a=1.0):
    t = t_(0.45)
    f = 70 * np.exp(-t * 20) + 40
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * a


def tick_snd():
    t = t_(0.05)
    return hp(rng.standard_normal(len(t)), 3000) * np.exp(-t * 120) * 0.5


def heart():
    out = np.zeros(int(0.9 * SR))
    for t0, a in ((0, 1.0), (0.24, 0.7)):
        t = t_(0.3)
        s = np.sin(2 * np.pi * (55 * np.exp(-t * 6) + 30) * t) * np.exp(-t * 14) * a
        i = int(t0 * SR)
        out[i:i + len(s)] += s
    return out


class Bus:
    def __init__(self, d):
        self.n = int(d * SR)
        self.x = np.zeros((self.n, 2))

    def add(self, sig, at, g=1.0, pan=0.0):
        i = int(at * SR)
        if i >= self.n or i + len(sig) <= 0:
            return
        if i < 0:
            sig, i = sig[-i:], 0
        if sig.ndim == 1:
            sig = np.stack([sig * (1 - max(0, pan)), sig * (1 + min(0, pan))], axis=1)
        j = min(self.n, i + len(sig))
        self.x[i:j] += sig[: j - i] * g


def render_mood(mood, d, bpm_seed=0):
    """Return a stereo section of length d seconds."""
    b = Bus(d + 2.0)
    D = d + 2.0
    if mood == "stop":
        return b.x
    if mood == "drone":
        b.add(pad(["D2", "A2", "D3"], D, 500), 0, 0.6)
        b.add(pad(["A4"], D, 2200, 0.8), 0, 0.08)
    elif mood in ("pulse80", "pulse90"):
        bpm = 80 if mood == "pulse80" else 90
        bt = 60 / bpm
        prog_ = [Dm, Bb, Gm, A7] if mood == "pulse80" else [Dm, Eb, Dm, A7]
        t, k = 0.0, 0
        while t < D:
            b.add(pad(prog_[k % 4], bt * 4 + 1.2, 1200), t, 0.45)
            t += bt * 4
            k += 1
        t, k = 0.0, 0
        while t < D:
            b.add(kick(0.55 if k % 4 == 0 else 0.35), t)
            if mood == "pulse90" and k % 2 == 1:
                b.add(tick_snd(), t, 0.25, pan=0.4)
            t += bt
            k += 1
        b.add(pad(["D2"], D, 300), 0, 0.35)
    elif mood == "oud":
        b.add(pad(["D2", "A2"], D, 400), 0, 0.45)
        motif = ["D3", "Eb3", "F#3", "G3", "A3", "G3", "F#3", "Eb3", "D3", "A2", "D3", "Eb3", "D3", "C3", "Bb2", "A2"]
        step = 60 / 92 / 2
        t, i = 0.4, 0
        while t < D - 0.5:
            b.add(pluck(motif[i % len(motif)], 1.2, 0.6), t, 0.30 if i % 2 == 0 else 0.2, pan=0.25 if i % 2 else -0.25)
            t += step
            i += 1
        t = 0.0
        while t < D:  # frame drum
            b.add(kick(0.25), t)
            b.add(kick(0.15), t + step * 3)
            t += step * 8
    elif mood == "night":
        b.add(pad(["D2", "Ab2", "D3"], D, 350), 0, 0.6)
        t = 0.5
        while t < D:
            b.add(heart(), t, 0.5)
            t += 1.15
        notes = ["A4", "Bb4", "D5", "F4"]
        t, i = 2.0, 0
        while t < D:
            b.add(pluck(notes[i % 4], 2.4, 0.3), t, 0.12, pan=(-0.5 if i % 2 else 0.5))
            t += 3.7
            i += 1
    elif mood == "lament":
        chords = [Dm, Gm, Bb, A7]
        t, k = 0.0, 0
        while t < D:
            b.add(pad(chords[k % 4], 7.5, 800), t, 0.5)
            t += 6.0
            k += 1
        mel = ["A3", "D4", "F4", "E4", "D4", "C#4", "D4", "A3"]
        t, i = 1.5, 0
        while t < D:
            b.add(pluck(mel[i % len(mel)], 2.6, 0.35), t, 0.18)
            t += 1.5
            i += 1
    elif mood == "ascent":
        chords = [Dm, Bb, ["C3", "E3", "G3"], A7]
        bt = 60 / 96
        t, k = 0.0, 0
        while t < D:
            b.add(pad(chords[k % 4], bt * 4 + 1.0, 900 + 900 * min(1, t / D)), t, 0.4)
            arp = chords[k % 4] + [chords[k % 4][0].replace("2", "4").replace("3", "4")]
            for j in range(8):
                n = arp[j % 4]
                n = n[:-1] + str(int(n[-1]) + 1)
                b.add(pluck(n, 0.9, 0.7), t + j * bt / 2, 0.12 + 0.1 * min(1, t / D), pan=-0.3 if j % 2 else 0.3)
            t += bt * 4
            k += 1
        t = 0.0
        while t < D:
            b.add(kick(0.3 + 0.3 * min(1, t / D)), t)
            t += bt * (2 if t < D * 0.5 else 1)
    elif mood == "hope":
        chords = [Dmaj, G, Bm, A]
        t, k = 0.0, 0
        while t < D:
            b.add(pad(chords[k % 4], 6.5, 1500), t, 0.45)
            for j, n in enumerate(chords[k % 4]):
                b.add(pluck(n[:-1] + str(int(n[-1]) + 1), 2.0, 0.5), t + 0.5 + j * 0.45, 0.15)
            t += 5.0
            k += 1
    elif mood == "tension":
        b.add(pad(["D2", "Eb3", "A3"], D, 1400), 0, 0.5)
        b.add(pad(["Eb5", "D5"], D, 4000, 1.5), 0, 0.06)
        t = 0.0
        while t < D:
            b.add(kick(0.6), t)
            t += 0.6 if t < D * 0.6 else 0.3
    elif mood == "clock":
        b.add(pad(["D2", "A2"], D, 400), 0, 0.5)
        t, k = 0.0, 0
        while t < D:
            b.add(tick_snd(), t, 0.7 if k % 2 == 0 else 0.45, pan=0.3 if k % 2 else -0.3)
            if k % 4 == 0:
                b.add(kick(0.35), t)
            t += 0.5
            k += 1
    elif mood == "riser":
        b.add(pad(["D2", "A2", "D3", "F3"], D, 700), 0, 0.5)
        r = sf.read(SFX / "riser.wav")[0]
        if r.ndim == 1:
            r = np.stack([r, r], 1)
        if len(r) / SR > d:
            r = r[-int(d * SR):]
        # pad.  resample to SR if needed
        b.add(r, max(0, d - len(r) / SR), 0.5)
    else:
        raise ValueError(mood)
    return b.x


def reverb(x):
    ir_t = t_(2.4)
    ir = rng.standard_normal((len(ir_t), 2)) * np.exp(-ir_t * 2.6)[:, None]
    ir = np.stack([lp(ir[:, 0], 5000), lp(ir[:, 1], 5000)], 1)
    wet = np.stack([fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], axis=1)
    wet *= (np.max(np.abs(x)) + 1e-9) / (np.max(np.abs(wet)) + 1e-9)
    return x * 0.78 + wet * 0.4


def build(ch):
    tl = json.loads((ROOT / "src/data/episode_timeline.json").read_text())
    c = next(c for c in tl["chapters"] if c["id"] == ch)
    beats = {b["id"]: b for b in c["beats"]}
    total = c["dur"]
    secs = SECTIONS[ch]
    starts = [0.0 if i == 0 else beats[bid]["start"] - 0.35 for i, (bid, _) in enumerate(secs)]
    out = Bus(total)
    XF = 1.4
    for i, (bid, mood) in enumerate(secs):
        a = starts[i]
        e = starts[i + 1] if i + 1 < len(secs) else total
        sec = render_mood(mood, e - a + XF)
        n = len(sec)
        fade = np.ones(n)
        fi = int((0.08 if i else 2.5) * SR)  # chapter fades in under the card
        fade[:fi] = np.linspace(0, 1, fi)
        fo_at = int((e - a) * SR)
        fo = int(XF * SR)
        fade[fo_at: fo_at + fo] = np.linspace(1, 0, len(fade[fo_at: fo_at + fo]))
        fade[fo_at + fo:] = 0
        if mood == "stop":
            continue
        out.add(sec * fade[:, None], a)
    x = reverb(out.x)
    # Hard silences for "stop" sections.
    for i, (bid, mood) in enumerate(secs):
        if mood == "stop":
            a = int(starts[i] * SR)
            e = int((starts[i + 1] if i + 1 < len(secs) else total) * SR)
            ramp = min(int(0.25 * SR), max(0, e - a))
            x[a:a + ramp] *= np.linspace(1, 0, ramp)[:, None]
            x[a + ramp:e] = 0
    # Duck under narration.
    duck = np.ones(out.n)
    for bb in c["beats"]:
        i, j = int(bb["start"] * SR), int((bb["start"] + bb["dur"]) * SR)
        duck[max(0, i - int(0.12 * SR)): j] = 0.5
    duck = lp(lp(duck, 4, order=1), 4, order=1)
    x *= duck[:, None]
    tail = np.minimum(1, (total - t_(total)) / 2.5).clip(0, 1)
    x[: len(tail)] *= tail[:, None]
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.8
    sf.write(MUS / f"{ch}.wav", x.astype(np.float32), SR, subtype="PCM_16")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(MUS / f"{ch}.wav"), "-c:a", "libmp3lame", "-b:a", "192k", str(MUS / f"{ch}.mp3")], check=True)
    print(ch, round(total, 1), "s", [m for _, m in secs])


if __name__ == "__main__":
    for ch in sys.argv[1:] or list(SECTIONS):
        build(ch)
