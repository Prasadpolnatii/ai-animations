"""Voice-led cut of the Jerusalem film. Usage (tts-venv, from video/): timeline.py WORK [SECONDS]
WORK/vo and WORK/vo2 hold vo.wav, lines.json, words.json (scripts script.json, script2.json).
Writes WORK/cut.txt (shot frames, read by film.cpp), WORK/voice.wav, WORK/film.ass (titles + captions) and jerusalem/timeline.json."""
import sys, json, re, difflib, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
W = Path(sys.argv[1]); TARGET = float(sys.argv[2]) if len(sys.argv) > 2 else 360; here = Path(__file__).parent; FPS = 24; SR = 48000
A = [l['text'] for l in json.load(open(here.parent / 'assets/jerusalem/script.json'))['lines']]; B = [l['text'] for l in json.load(open(here.parent / 'assets/jerusalem/script2.json'))['lines']]
b = lambda i: ('b', i)
CUT = [('01_dawn', [0, 1]), ('02_city', [2, 3]), ('03_gold', [4]), ('04_fire', [5]), ('05_snow', [6, b(1)]), ('06_wept', [7, b(2)]), ('07_lane', [8, b(0)]), ('08_roofs', [9]), ('09_pilgrims', [10]), ('10_boy', [11, b(3)]), ('11_market', [12, b(4)]), ('12_goods', [13]), ('13_stairs', [14]), ('14_bath', [15]), ('15_climb', [16]), ('16_court', [17, b(5)]), ('17_stoa', [18, b(6)]), ('18_tables', [19, b(7)]), ('19_fence', [20, b(8)]), ('20_widow', [21, b(9)]), ('21_steps', [22]), ('22_house', [23, b(10)]), ('23_curtain', [24, b(11)]), ('24_stones', [25]), ('25_pool', [26, b(12)]), ('26_washed', [27]), ('27_lamps', [28]), ('28_room', [29, b(13)]), ('29_kidron', [30, b(14)]), ('30_prayer', [31]), ('31_gone', [32, b(15)]), ('32_words', [33, 34]), ('33_end', [35])]
LEAD = {'01_dawn': .5, '27_lamps': 1.6, '30_prayer': 1.4, '32_words': 1.4, '16_court': 1.2}; TAIL = {'01_dawn': 1.6, '16_court': 1.6, '26_washed': 2.2, '28_room': 1.8, '30_prayer': 3.2, '31_gone': 2.4, '32_words': 2.4, '33_end': 4.5}
# shot: (place, label, source)
T = {'01_dawn': ('Jerusalem', 'AROUND AD 30', 'seen from the Mount of Olives'), '03_gold': ('The Temple', 'HISTORY', 'Josephus, Jewish War 5.222'), '05_snow': ('“Like a mountain covered with snow”', 'HISTORY', 'Josephus, War 5.223  ·  John 2:20'), '06_wept': ('The Mount of Olives', 'SCRIPTURE', 'Luke 19:37–41'), '07_lane': ('The city streets', 'RECONSTRUCTION', 'houses and lanes are imagined'), '10_boy': ('Jesus at twelve', 'SCRIPTURE', 'Luke 2:41–47'), '11_market': ('The street below the wall', 'ARCHAEOLOGY', 'paved street, shops and Robinson’s Arch'), '13_stairs': ('The southern stairs', 'ARCHAEOLOGY', 'found in digs beside the Temple Mount'), '14_bath': ('Stone baths', 'ARCHAEOLOGY', 'used for washing before worship'), '16_court': ('The great court', 'HISTORY', 'the Temple Mount of Herod’s time'), '17_stoa': ('The Royal Stoa', 'HISTORY', 'Josephus, Antiquities 15.413–414'), '18_tables': ('The money changers', 'SCRIPTURE', 'Matthew 21:12–13'), '19_fence': ('The warning stones', 'ARCHAEOLOGY', 'one was found in 1871'), '20_widow': ('The widow’s two coins', 'SCRIPTURE', 'Mark 12:41–44'), '21_steps': ('Fifteen curved steps', 'TRADITION', 'Mishnah, Middot 2:5'), '22_house': ('The Sanctuary', 'HISTORY', 'Josephus, War 5.207'), '23_curtain': ('The curtain', 'SCRIPTURE', 'Matthew 27:51  ·  Hebrews 9:7'), '24_stones': ('“Not one stone”', 'SCRIPTURE', 'Mark 13:1–2'), '25_pool': ('The Pool of Siloam', 'SCRIPTURE', 'John 9:1–7  ·  steps found in 2004'), '28_room': ('The upstairs room', 'SCRIPTURE', 'Luke 22:12, 19'), '29_kidron': ('The Kidron Valley', 'SCRIPTURE', 'Matthew 26:30  ·  John 18:1'), '30_prayer': ('Gethsemane', 'SCRIPTURE', 'Luke 22:41–42'), '31_gone': ('AD 70', 'HISTORY', 'Josephus, War 6–7'), '32_words': ('“My words will never pass away”', 'SCRIPTURE', 'Matthew 24:35')}
def load(d):
    out = d / 'vo_eq.wav'
    if not out.exists(): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d / 'vo.wav', '-af', 'lowshelf=g=6:f=170:w=0.7,equalizer=f=3200:t=q:w=1:g=1.5,loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', out], check=True)
    a, sr = sf.read(out); assert sr == SR; return a if a.ndim == 1 else a.mean(1), json.load(open(d / 'lines.json')), json.load(open(d / 'words.json'))
main, extra, redo = load(W / 'vo'), load(W / 'vo2'), load(W / 'vo3_5'); REDO = {6: 0, 8: 1}  # clean retakes of two extra lines
NUM = {'thousand': '000', 'two': '2', 'twelve': '12', 'thirty': '30', 'twenty': '20', 'fifteen': '15', 'forty': '40', 'forty-six': '46', 'three': '3', 'one': '1', 'eighteen': '1871', 'four': '4'}
nz = lambda w: (lambda x: NUM.get(x, x))(re.sub(r"[^a-z0-9'-]", '', w.lower().replace('’', "'")))
def line(k):
    (a, L, Wd), txt = (extra, B[k[1]]) if isinstance(k, tuple) else (main, A[k]); n = k[1] if isinstance(k, tuple) else k; ((a, L, Wd), n) = (redo, REDO[n]) if isinstance(k, tuple) and n in REDO else ((a, L, Wd), n); l = L[n]; s, e = l['start_ms'] / 1000, l['end_ms'] / 1000
    x = a[int(s * SR):int(e * SR)].copy(); en = np.convolve(np.abs(x), np.ones(960) / 960, 'same'); on = np.flatnonzero(en > .006); p, q = max(0, on[0] - 1200), min(len(x), on[-1] + 4800); x = x[p:q]; x[:480] *= np.linspace(0, 1, 480); x[-1920:] *= np.linspace(1, 0, 1920)
    off = s + p / SR; ws = [w for w in Wd if s - .12 <= w['s'] / 1000 < e + .05]; Tk = txt.split(); t = [None] * len(Tk)
    for m in difflib.SequenceMatcher(None, [nz(w) for w in Tk], [nz(w['w']) for w in ws], autojunk=False).get_matching_blocks():
        for i in range(m.size): t[m.a + i] = max(0, ws[m.b + i]['s'] / 1000 - off)
    miss = [Tk[i] for i in range(len(Tk)) if t[i] is None]; ks = [i for i in range(len(Tk)) if t[i] is not None]; dur = len(x) / SR
    t = np.maximum.accumulate(np.clip(np.interp(range(len(Tk)), [-1] + ks + [len(Tk)], [-.2] + [t[i] for i in ks] + [dur]), 0, None)); return x, dur, Tk, t, miss
Ls = {n: [line(k) for k in ks] for n, ks in CUT}; GAP = .45
base = sum(LEAD.get(n, .55) + sum(l[1] for l in ls) + GAP * (len(ls) - 1) + TAIL.get(n, .8) for n, ls in Ls.items()); pad = max(0, (TARGET - base) / len(CUT)); print('speech', round(sum(l[1] for ls in Ls.values() for l in ls), 1), 'base', round(base, 1), 'extra per shot', round(pad, 2))
sc, place, t0 = [], [], 0
for n, ls in Ls.items():
    t = LEAD.get(n, .55) + pad * .3; v = []; words = []
    for x, dur, Tk, tw, miss in ls:
        place.append((t0 / FPS + t, x)); v.append([round(t, 3), round(t + dur, 3)]); words.append([[w, round(float(t + q), 3)] for w, q in zip(Tk, tw)]); t += dur + GAP + pad * .2 * (len(ls) > 1)
        if len(miss) > 1: print(n, 'interpolated:', miss)
    fr = round((t - GAP + TAIL.get(n, .8) + pad * (.7 - .2 * (len(ls) > 1))) * FPS); sc.append(dict(id=n, s=t0, e=t0 + fr, v=v, words=words)); t0 += fr
out = np.zeros(int(t0 / FPS * SR) + 1)
for p, x in place: a = int(p * SR); out[a:a + len(x)] += x
sf.write(W / 'voice.wav', out, SR); json.dump(dict(fps=FPS, scenes=sc), open(here / 'timeline.json', 'w'), separators=(',', ':')); open(W / 'cut.txt', 'w').write(''.join(f"{s['id']} {s['e'] - s['s']}\n" for s in sc))
# ---- titles and captions
ts = lambda x: f'{int(x // 3600)}:{int(x // 60) % 60:02d}:{x % 60:05.2f}'; ev = []; add = lambda l, a, z, st, tx: ev.append(f'Dialogue: {l},{ts(a)},{ts(z)},{st},,0,0,0,,{tx}')
COL = {'SCRIPTURE': '&H5FC3F2&', 'HISTORY': '&HF0C89A&', 'ARCHAEOLOGY': '&HA5D9A0&', 'TRADITION': '&HD9A8D9&', 'RECONSTRUCTION': '&HD8D8D8&', 'AROUND AD 30': '&H5FC3F2&'}
tl = lambda g: len(' '.join(q[0] for q in g))
def split(g, most=64):
    """A clause stays on one caption if it fits the line; a longer one breaks before the joining word nearest its middle, never leaving a stray word."""
    if tl(g) <= most: return [g]
    J = ('and', 'but', 'that', 'with', 'from', 'out', 'who', 'when', 'to', 'in', 'of')
    k = [i for i in range(2, len(g) - 2) if g[i][0].lower() in J and g[i - 1][0].lower() not in J] or [len(g) // 2]
    i = min(k, key=lambda i: abs(tl(g[:i]) - tl(g[i:]))); return split(g[:i], most) + split(g[i:], most)
for s in sc:
    a, z = s['s'] / FPS, s['e'] / FPS
    if s['id'] in T:
        h, lab, src = T[s['id']]; x = a + (s['v'][1][0] - .1 if s['id'] == '01_dawn' else .5); y = min(z - .35, x + 6.2); big = s['id'] in ('01_dawn', '31_gone')
        add(1, x, y, 'Place', r'{\fad(500,400)\move(110,172,96,172,0,900)' + (r'\fs104' if big else '') + '}' + h)
        add(1, x + .2, y, 'Src', r'{\fad(500,400)\pos(100,' + ('286' if big else '252') + r')\1c' + COL[lab] + '}' + lab + r'{\1c&HFFFFFF&}   ' + src)
    for (va, vz), ws in zip(s['v'], s['words']):
        grp, cur = [], []
        for i, (w, t) in enumerate(ws):
            cur.append((w, t)); L = tl(cur); rest = len(ws) - i - 1
            if re.search(r'[.?!]$', w) or (re.search(r'[,:]$', w) and L > 22 and rest > 1): grp.append(cur); cur = []
        if cur: grp.append(cur)
        grp = [p for g in grp for p in split(g)]
        for i, g in enumerate(grp):
            q0 = a + g[0][1] - .06; q1 = a + (grp[i + 1][0][1] - .06 if i + 1 < len(grp) else vz + .35); add(0, max(a, q0), min(z - .04, q1), 'Cap', r'{\fad(90,70)}' + ' '.join(w for w, _ in g))
open(W / 'film.ass', 'w').write('''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Place,Playfair Display,70,&H00FFFFFF,&H00FFFFFF,&H64000000,&H78000000,-1,0,0,0,100,100,0,0,1,2,3,7,96,96,96,1
Style: Src,Barlow Condensed SemiBold,36,&H00FFFFFF,&H00FFFFFF,&H64000000,&H78000000,0,0,0,0,100,100,1.5,0,1,2,2,7,100,96,96,1
Style: Cap,Inter SemiBold,44,&H00FFFFFF,&H00FFFFFF,&H50000000,&H78000000,0,0,0,0,100,100,0,0,1,3,2,2,160,160,42,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
''' + '\n'.join(ev) + '\n')
print('frames', t0, 'sec', round(t0 / FPS, 1), len(ev), 'text events')
