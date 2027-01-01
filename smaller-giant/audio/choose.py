"""The chosen takes, cut to where he speaks.      python3 audio/choose.py TAKES_DIR A1-99 A2-99 ...      # -> audio/takes/KEY.wav, KEY-told.json (words with their times)"""
import json, pathlib, sys
import numpy as np, soundfile as sf
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import narrate
LINES = json.loads((pathlib.Path(__file__).resolve().parent / 'casting.json').read_text())['passages']
SRC = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parent / "takes"; OUT.mkdir(exist_ok=True)
for n in sys.argv[2:]:
    t = json.loads((SRC / f"{n}.json").read_text()); x, sr = sf.read(SRC / f"{n}.wav"); w = t["words"] if t["ok"] else narrate.words_of(LINES[t["key"]], t["words"]); h = sr // 100; e = np.sqrt(np.convolve(x**2, np.ones(2 * h) / (2 * h), "same")[::h] + 1e-12); loud = np.flatnonzero(e > .035 * np.percentile(e, 97))
    a = max(0.0, min(w[0][1], loud[0] / 100) - .05); b = min(len(x) / sr, max(w[-1][2], loud[-1] / 100) + .16); key = n.split("-")[0]; y = x[int(a * sr):int(b * sr)].copy(); f = int(.012 * sr); y[:f] *= np.linspace(0, 1, f); y[-3 * f:] *= np.linspace(1, 0, 3 * f)
    sf.write(OUT / f"{key}.wav", y, sr); (OUT / f"{key}-told.json").write_text(json.dumps([[q, round(max(0, s - a), 3), round(min(b, z) - a, 3)] for q, s, z in w]) + "\n"); print(key, n, f"{b - a:.2f} s", end=" | ")
print()
