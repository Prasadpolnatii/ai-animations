"""Voice-led timeline. Usage (tts-venv): timeline.py VO_DIR [ALT_DIR IDX=ALTLINE ...]
VO_DIR: vo_eq.wav (mastered narration), lines.json, words.json (tools/words.py). Alternate takes come from ALT_DIR (same three files).
Writes walked/timeline.json (frames + word times relative to the scene) and VO_DIR/voice.wav (48 kHz, every line placed in its scene)."""
import sys, json, re, difflib
from pathlib import Path
import numpy as np, soundfile as sf
vo = Path(sys.argv[1]); here = Path(__file__).parent; FPS = 24
script = [l['text'] for l in json.load(open(here.parent / 'assets/walked/script.json'))['lines']]
LEAD = {0: .7, 48: 1.3, 40: 1.0, 41: 1.2}; TAIL = {0: 2.6, 1: 2.0, 13: 2.6, 25: 2.1, 29: 2.2, 40: 3.4, 41: 2.6, 42: 1.9, 44: 2.0, 47: 3.4, 48: 5.2}; MIN = 5.6
def load(d): d = Path(d); a, sr = sf.read(d / 'vo_eq.wav'); assert sr == 48000; return a if a.ndim == 1 else a.mean(1), json.load(open(d / 'lines.json')), json.load(open(d / 'words.json'))
main = load(vo); alt = load(sys.argv[2]) if len(sys.argv) > 2 else None; swap = dict(map(int, x.split('=')) for x in sys.argv[3:])
NUM = {'forty-seven': '47', 'four': '4', 'one': '1', 'forty': '40', 'ten': '10', 'thousand': '000', 'twenty-eight': '28', 'twenty': '20'}
nz = lambda w: (lambda x: NUM.get(x, x))(re.sub(r"[^a-z0-9'-]", '', w.lower().replace('’', "'")))
def line(i):
    a, L, Wd = (alt if i in swap else main); l = L[swap.get(i, i)]; s, e = l['start_ms'] / 1000, l['end_ms'] / 1000
    x = a[int(s * 48000):int(e * 48000)].copy(); en = np.convolve(np.abs(x), np.ones(960) / 960, 'same'); on = np.flatnonzero(en > .006); p, q = max(0, on[0] - 1200), min(len(x), on[-1] + 4800); x = x[p:q]
    f = 480; x[:f] *= np.linspace(0, 1, f); x[-f * 4:] *= np.linspace(1, 0, f * 4); off = s + p / 48000; dur = len(x) / 48000
    ws = [w for w in Wd if s - .12 <= w['s'] / 1000 < e + .05]; T = script[i].split(); A, B = [nz(w) for w in T], [nz(w['w']) for w in ws]; t = [None] * len(T)
    for m in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks():
        for k in range(m.size): t[m.a + k] = max(0, ws[m.b + k]['s'] / 1000 - off)
    miss = [T[k] for k in range(len(T)) if t[k] is None]; ks = [k for k in range(len(T)) if t[k] is not None]
    t = np.interp(range(len(T)), [-1] + ks + [len(T)], [-.2] + [t[k] for k in ks] + [dur]); t = np.maximum.accumulate(np.clip(t, 0, None)); return x, dur, T, t, miss
sc, place, t0 = [], [], 0
for i in range(len(script)):
    x, dur, T, t, miss = line(i); lead = LEAD.get(i, .55); n = max(MIN, lead + dur + TAIL.get(i, 1.45)); n = round(n * FPS)
    skip = 0
    if 0 < i < 48:
        while not T[skip].endswith('.'): skip += 1
        skip += 1
    sc.append(dict(s=t0, e=t0 + n, v=[round(lead, 2), round(lead + dur, 2)], words=[[w, round(float(lead + q), 2)] for w, q in list(zip(T, t))[skip:]])); place.append((t0 / FPS + lead, x)); t0 += n
    if miss: print(i, 'interpolated:', miss)
out = np.zeros(int(t0 / FPS * 48000) + 1)
for p, x in place: a = int(p * 48000); out[a:a + len(x)] += x
sf.write(vo / 'voice.wav', out, 48000); json.dump(dict(fps=FPS, scenes=sc), open(here / 'timeline.json', 'w'), separators=(',', ':'))
print('frames', t0, 'sec', round(t0 / FPS, 1), 'voice share', round(sum(len(x) for _, x in place) / 48000 / (t0 / FPS), 2))
