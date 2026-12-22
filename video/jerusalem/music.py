"""The owner's five Flow Music tracks joined into one film-length track.  Usage (from video/): music.py DIR OUT.wav   (DIR holds 1a.wav 2.wav 3.wav 4.wav 5.wav)
Offsets put each track's own turning points on the picture (film seconds):
 1 Ancient Sunrise   first flute note on the first frame, swell on the sunlit gold (26 s), cello as Jesus weeps (54 s)
 2 Ancient Steps     enters with the lane (65.3), soft for the boy in the Temple (95-108), full in the market (108)
 3 Temple Majesty    opens the great court (150.8), its peak under the sanctuary (225-234), quiet at the curtain
 4 Lamplit Shadows   first note as the blind man comes to Siloam, last note as Jesus prays
 5 Hope Rekindled    grows out of the prayer, lifts on "my words will never pass away", last chord on the last frame"""
import sys, json, numpy as np, soundfile as sf
d, out = sys.argv[1:3]; T = json.load(open('jerusalem/timeline.json')); r = 48000; n = round(T['scenes'][-1]['e'] / T['fps'] * r); z = np.zeros((n, 2))
#        file  offset  fade-in(start,len)  fade-out(start,len)
for f, off, fi, fo in (('1a', -1.3, (0, .05), (63.6, 3.2)), ('2', 64.6, (64.6, 1.2), (149.4, 3.6)), ('3', 151.0, (151.0, .3), (256.5, 3.2)), ('4', 256.75, (260.5, .4), (315.5, 3.0)), ('5', 317.9, (317.9, 2.0), (357.2, 2.3))):
    x, q = sf.read(f'{d}/{f}.wav', always_2d=True); assert q == r; i = round(off * r); a = max(0, -i); m = min(len(x) - a, n - max(0, i)); t = (max(0, i) + np.arange(m)) / r
    g = np.sin(np.clip((t - fi[0]) / fi[1], 0, 1) * np.pi / 2) * np.cos(np.clip((t - fo[0]) / fo[1], 0, 1) * np.pi / 2); z[max(0, i):max(0, i) + m] += x[a:a + m] * g[:, None]
sf.write(out, (z * .8).astype('f'), r, subtype='FLOAT'); print('music', round(n / r, 2), 's')
