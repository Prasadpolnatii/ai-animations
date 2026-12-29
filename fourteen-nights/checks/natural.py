"""Does the narrator sound like a person, and does he take his time?     python checks/natural.py

Pace: letters a second inside the sentences, the rests left out. In all films of the channel it is 13 to 16.5; twenty sounds hurried.
Naturalness: rated from 1 to 5 by UTMOS, a program that was trained on what listeners said (https://github.com/tarepan/SpeechMOS). The channel's
films have 4.2 to 4.5. A voice drawn out to 1.3 times its length had 3.6 to 3.75, and people noticed.
    pip install torch torchaudio soundfile; SPEECHMOS=folder of a downloaded copy, with utmos22.pt beside the code (else torch.hub fetches it)
"""
import json, os, pathlib, sys
import numpy as np, soundfile as sf, torch

sys.dont_write_bytecode = True
R = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(R / "audio"))
from cast import pace

if os.environ.get("SPEECHMOS"):
    d = pathlib.Path(os.environ["SPEECHMOS"]); sys.path.insert(0, str(d)); from speechmos.utmos22.strong.model import UTMOS22Strong
    rate = UTMOS22Strong(); rate.load_state_dict(torch.load(d / "utmos22.pt", map_location="cpu", weights_only=True)); rate.eval()
else:
    rate = torch.hub.load("tarepan/SpeechMOS:v1.2.0", "utmos22_strong", trust_repo=True)
W = json.loads((R / "audio/takes/words.json").read_text()); good = True
for k, words in W.items():
    x, sr = sf.read(R / f"audio/takes/{k}.wav")
    with torch.inference_mode(): m = float(rate(torch.from_numpy(x.astype("f"))[None], sr))
    p = pace(words); ok = p <= 16.8 and m >= 4.2; good &= ok
    rests = [round(b[1] - a[2], 2) for a, b in zip(words, words[1:]) if a[0][-1] in ".?!"]
    print(f"{k}  {p:.1f} letters a second, naturalness {m:.2f}, {f'rests between sentences {min(rests)} to {max(rests)} s' if rests else 'one sentence'}  {'ok' if ok else 'NOT GOOD ENOUGH'}")
sys.exit(0 if good else 1)
