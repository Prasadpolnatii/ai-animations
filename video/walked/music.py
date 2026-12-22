"""The owner's two Flow Music tracks joined into one film-length track.  Usage: music.py A.wav B.wav OUT.wav
A runs from the start; B enters at the Jerusalem chapter so that its lift (60.4 s in) lands on the empty tomb (254.7 s) and its last chord on the last frame."""
import sys, json, numpy as np, soundfile as sf
a, r = sf.read(sys.argv[1], dtype='float32', always_2d=True); b, r2 = sf.read(sys.argv[2], dtype='float32', always_2d=True); assert r == r2 == 48000
T = json.load(open('walked/timeline.json')); n = round(T['scenes'][48]['e'] / T['fps'] * r); t = np.arange(n) / r; AT = 194.3
x = np.zeros((n, 2), 'f'); m = min(len(a), n); x[:m] = a[:m]; x *= np.cos(np.clip((t - AT) / 4.0, 0, 1) * np.pi / 2)[:, None]
i = round(AT * r); m = min(len(b), n - i); y = np.zeros((n, 2), 'f'); y[i:i + m] = b[:m]; y *= np.sin(np.clip((t - AT) / 1.2, 0, 1) * np.pi / 2)[:, None]
c0, c1 = (T['scenes'][40][k] / T['fps'] for k in 'se')
db = np.interp(t, [0, 5, 10, c0 - 1.0, c0 + 1.2, c1 - 1.6, c1 + .3], [5, 3, 0, 0, -6, -6, 0])          # quiet opening lifted, near silence at the cross
z = (x + y) * (10 ** (db / 20))[:, None] * np.clip((n / r - t) / 1.2, 0, 1)[:, None]
sf.write(sys.argv[3], z.astype('f') * .8, r, subtype='FLOAT'); print('music', round(n / r, 2), 's')
