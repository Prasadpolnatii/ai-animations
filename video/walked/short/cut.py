"""Edit of the vertical Short, timed to the voice.  Usage (tts-venv): cut.py VO_DIR  -> cut.js, cut.json, VO_DIR/voice.wav
VO_DIR needs vo_eq.wav, lines.json, words.json."""
import sys, json, re, difflib
from pathlib import Path
import numpy as np, soundfile as sf
vo = Path(sys.argv[1]); here = Path(__file__).parent; FPS, SR = 30, 48000
script = [l['text'] for l in json.load(open(here / 'script.json'))['lines']]
# per line: lead, tail (s), transition in, shots [film scene, from, to, zoom, share]
E = [(.10, .30, '', [[0, .245, .97, 800, 1]]),
     (.22, .90, 'flash', [[1, .33, .985, 820, 1]]),
     (.22, .60, 'whip', [[13, .035, .93, 860, 1]]),
     (.25, .55, 'flash', [[17, .02, .575, 800, 1]]),
     (.25, .50, 'whip', [[29, .455, .97, 1010, 1]]),
     (.25, .75, 'dip', [[34, .425, .98, 900, 1]]),
     (.35, 1.05, 'dip', [[40, .47, .90, 930, 1]]),
     (.30, .80, 'flash', [[41, .06, .86, 860, 1]]),
     (.25, 1.70, 'flash', [[46, .60, .97, 800, .36], [47, .56, .93, 900, .64]])]
a, sr = sf.read(vo / 'vo_eq.wav'); assert sr == SR; a = a if a.ndim == 1 else a.mean(1); L = json.load(open(vo / 'lines.json')); Wd = json.load(open(vo / 'words.json'))
NUM = {'forty-seven': '47', 'four': '4', 'one': '1', 'five': '5', 'thousands': '1000s'}
nz = lambda w: (lambda x: NUM.get(x, x))(re.sub(r"[^a-z0-9'-]", '', w.lower().replace('’', "'")))
shots, words, place, t0 = [], [], [], 0
for i, (lead, tail, tr, sh) in enumerate(E):
    l = L[i]; s, e = l['start_ms'] / 1000, l['end_ms'] / 1000; x = a[int(s * SR):int(e * SR)].copy(); on = np.flatnonzero(np.convolve(np.abs(x), np.ones(960) / 960, 'same') > .006)
    p, q = max(0, on[0] - 1200), min(len(x), on[-1] + 4800); x = x[p:q]; x[:480] *= np.linspace(0, 1, 480); x[-1920:] *= np.linspace(1, 0, 1920); off = s + p / SR; d = len(x) / SR
    ws = [w for w in Wd if s - .12 <= w['s'] / 1000 < e + .05]; T = script[i].split(); t = [None] * len(T)
    for m in difflib.SequenceMatcher(None, [nz(w) for w in T], [nz(w['w']) for w in ws], autojunk=False).get_matching_blocks():
        for k in range(m.size): t[m.a + k] = max(0, ws[m.b + k]['s'] / 1000 - off)
    if None in t: print(i, 'interpolated', [T[k] for k in range(len(T)) if t[k] is None])
    ks = [k for k in range(len(T)) if t[k] is not None]; t = np.maximum.accumulate(np.interp(range(len(T)), [-1] + ks + [len(T)], [-.2] + [t[k] for k in ks] + [d]))
    n = round((lead + d + tail) * FPS); f = t0
    for j, (sc, v0, v1, z, share) in enumerate(sh):
        g = t0 + n if j == len(sh) - 1 else f + round(n * share); shots.append(dict(i=sc, s=f, e=g, v0=v0, v1=v1, z=z, tr=tr if j == 0 else 'fade', line=i)); f = g
    skip = 0
    if 0 < i < 8:                                   # the place name is the title, captions start after it
        while not T[skip].endswith('.'): skip += 1
        skip += 1
    words.append([[w, round(t0 / FPS + lead + float(q), 3)] for w, q in list(zip(T, t))[skip:]]); place.append((t0 / FPS + lead, x)); t0 += n
out = np.zeros(round(t0 / FPS * SR))
for p, x in place: k = round(p * SR); x = x[:len(out) - k]; out[k:k + len(x)] += x
sf.write(vo / 'voice.wav', out, SR); C = dict(fps=FPS, total=t0, shots=shots, words=words, voice=[[round(p, 2), round(p + len(x) / SR, 2)] for p, x in place])
json.dump(C, open(here / 'cut.json', 'w'), separators=(',', ':')); (here / 'cut.js').write_text('const CUT=' + json.dumps(C) + ';\n'); print('frames', t0, 'sec', round(t0 / FPS, 2), [round(s['s'] / FPS, 2) for s in shots])
