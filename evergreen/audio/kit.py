"""A tiny offline mixing kit: load, cut, filter, re-pitch, place on a timeline, add a hall, master.
Everything is float64 stereo at 48 kHz, shape (n, 2). Times are seconds of film, gains are dB."""
import os, re, subprocess
import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-map", "0:a", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)


def level(x, db=-20.0):
    """Scale so the loud passages sit at `db` RMS: every gain in a mix is then comparable."""
    w = min(SR // 10, len(x)); e = np.sqrt((x[: len(x) // w * w] ** 2).mean(1).reshape(-1, w).mean(1))
    return x * (10 ** (db / 20) / max(np.percentile(e, 90), 1e-6))


_cache = {}


def sfx(name, a=None, b=None):
    """A sound effect, or the part of it between a and b seconds, levelled on its own."""
    if name not in _cache: _cache[name] = load(f"{HERE}/sfx/{name}.mp3")
    x = _cache[name]
    return level(x[int((a or 0) * SR): None if b is None else int(b * SR)])


def rate(x, r):                             # tape speed: pitch and tempo together
    i = np.arange(0, len(x) - 1, r); k = i.astype(int); f = (i - k)[:, None]; return x[k] * (1 - f) + x[k + 1] * f


def semis(n, cents=0.0): return 2 ** ((n + cents / 100) / 12)


def tame(x, lim):  # round off stray peaks (a fire pop) without touching the body of the sound
    return np.tanh(x / lim) * lim
def lp(x, fc):                              # zero-phase low-pass in the frequency domain
    m = len(x); X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(m, 1 / SR); return np.fft.irfft(X / (1 + (f / fc) ** 4)[:, None], m, axis=0)


def hp(x, fc): return x - lp(x, fc)


def pan(x, p):                              # p in -1..1, a number or one value per sample
    a = (np.asarray(p) + 1) * np.pi / 4; return x * np.stack([np.cos(a), np.sin(a)], -1) * 1.414


def conv(x, h):
    n = len(x) + len(h) - 1; m = 1 << int(np.ceil(np.log2(n)))
    return np.fft.irfft(np.fft.rfft(x, m, axis=0) * np.fft.rfft(h, m, axis=0), m, axis=0)[:n]


def hall(t60, bright, seed=12):
    n = int(t60 * SR); t = np.arange(n) / SR; h = np.random.default_rng(seed).standard_normal((n, 2)) * (10 ** (-3 * t / t60))[:, None]
    h[: int(.012 * SR)] = 0; h = lp(h, bright); return h / np.sqrt((h ** 2).sum(0)).mean()


def loop(x, dur, xf=SR // 4):               # seamless repeat with a cross-fade at the joint
    y = x[: len(x) - xf].copy(); r = np.linspace(0, 1, xf)[:, None]; y[:xf] = x[:xf] * r + x[len(x) - xf:] * (1 - r)
    return np.tile(y, (int(np.ceil(dur * SR / len(y))), 1))[: int(dur * SR)]


def onset(x):
    """Seconds until the first real attack: lets a cue be placed by its hit, not by its file start."""
    w = SR // 200; e = np.sqrt((x[: len(x) // w * w] ** 2).mean(1).reshape(-1, w).mean(1)); return int(np.argmax(e > 0.45 * e.max())) * w / SR


class Mixer:
    def __init__(self, dur):
        self.n = int(dur * SR); self.dry = np.zeros((self.n, 2)); self.wet = np.zeros((self.n, 2))

    def put(self, x, t, g=0.0, send=0.0, fi=0.005, fo=0.05):
        """Place x at time t. send = how much of it goes to the hall."""
        x = x * 10 ** (g / 20); n = len(x); a, b = min(n, max(1, int(fi * SR))), min(n, max(1, int(fo * SR)))
        x[:a] *= np.linspace(0, 1, a)[:, None]; x[n - b:] *= np.linspace(1, 0, b)[:, None]
        i = int(round(t * SR)); j = max(0, -i); i = max(0, i); m = min(n - j, self.n - i)
        if m > 0: self.dry[i:i + m] += x[j:j + m]; self.wet[i:i + m] += x[j:j + m] * send

    def hit(self, x, t, *a, **k): self.put(x, t - onset(x), *a, **k)         # its attack lands on t

    def bed(self, x, pts, g=0.0, send=0.0):
        """A looped texture whose level follows (time, 0..1) points; it sounds from the first point to the last."""
        t0, t1 = pts[0][0], pts[-1][0]; y = loop(x, t1 - t0); t = t0 + np.arange(len(y)) / SR
        self.put(y * np.interp(t, *zip(*pts))[:, None], t0, g, send, .004, .004)

    def out(self, room, amount): return self.dry + conv(self.wet, room)[: self.n] * amount


def curve(n, pts): return 10 ** (np.interp(np.arange(n) / SR, *zip(*pts)) / 20)[:, None]       # automation in dB


def ff(x, af, *o):
    return subprocess.run(["ffmpeg", "-hide_banner", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", af, *o],
                          input=x.astype(np.float32).tobytes(), capture_output=True, check=True)


def lufs(x): return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", ff(x, "ebur128", "-f", "null", "-").stderr.decode())[-1])


def master(x, path, target):
    """Bring the mix to `target` LUFS under a 4x oversampled limiter and write 24-bit WAV."""
    lim = "aresample=192000,alimiter=limit=0.82:attack=4:release=120:level=0"; g = target - lufs(x)
    for _ in range(3):                      # the limiter costs a little loudness: measure it and make it up
        y = np.frombuffer(ff(x * 10 ** (g / 20), lim, "-ar", str(SR), "-f", "f32le", "-").stdout, np.float32).reshape(-1, 2); e = target - lufs(y)
        if abs(e) < .15: break
        g += e
    print("gain %.1f dB, loudness %.1f LUFS, peak %.2f" % (g, lufs(y), np.abs(y).max())); ff(y[: len(x)], "anull", "-c:a", "pcm_s24le", path)
