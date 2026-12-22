"""Music of the Short from the owner's second track: its lift lands on the opened tomb.  Usage: music.py B.wav OUT.wav"""
import sys, json, numpy as np, soundfile as sf
from pathlib import Path
b, r = sf.read(sys.argv[1], dtype='float32', always_2d=True); C = json.load(open(Path(__file__).parent / 'cut.json')); n = round(C['total'] / C['fps'] * r); t = np.arange(n) / r
at = lambda l: next(s for s in C['shots'] if s['line'] == l)['s'] / C['fps']; k = max(0, round((60.4 - at(7)) * r)); x = b[k:k + n].copy(); assert len(x) == n
c0, c1 = at(6), at(7); db = np.interp(t, [0, c0 - .4, c0 + .5, c1 - .5, c1 + .1], [0, 0, -7, -7, 0]); x *= (10 ** (db / 20) * np.clip(t / .04, 0, 1) * np.clip((n / r - t) / .9, 0, 1))[:, None]
sf.write(sys.argv[2], x * .8, r, subtype='FLOAT'); print('music from', round(k / r, 2), 's')
