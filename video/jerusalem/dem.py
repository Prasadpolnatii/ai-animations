"""Real elevation around Jerusalem -> raw float grids for the C++ tracer.  Usage: dem.py heights.json OUTDIR"""
import sys, json, gzip, base64, numpy as np
g = json.load(open(sys.argv[1]))
for name, k in (('near', 4), ('far', 3)):
    x, y, w, h, d, s = g[k]; a = (np.frombuffer(gzip.decompress(base64.b64decode(s)), '<u2').reshape(h, w) >> 1).astype('f4') - 5000
    with open(f'{sys.argv[2]}/{name}.dem', 'wb') as f: np.array([x, y, w, h, d], 'f4').tofile(f); a.tofile(f)
