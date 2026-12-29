"""The narrator: one take of ElevenLabs "Magellan" (eleven_v4), laid out phrase by phrase in his own silences. Nothing is stretched, only pauses grow or shrink.
The last sentence of the take, "this line is perfectly straight", stands at the very beginning of the film: the end runs into the start in one breath.

    python3 audio/voice.py          -> audio/out/voice.wav (48 kHz, mono), src/score.json (when every phrase begins)
"""
import json, pathlib, subprocess
import numpy as np, soundfile as sf

HERE = pathlib.Path(__file__).resolve().parent; SR = 48000; END = 57.6                # 24 bars of 2.4 s: 100 beats a minute
# name, take, from, to (seconds in the take), begin (seconds in the film)
PHRASES = [("straight", 1, 52.02, 54.06, .04), ("believe", 1, 2.55, 3.19, 2.44), ("watch", 1, 3.56, 3.99, 3.52), ("flat", 1, 4.47, 5.82, 4.76), ("isnt", 1, 6.19, 7.22, 6.56), ("real", 1, 7.56, 10.52, 8.26),
           ("longest", 1, 10.90, 13.04, 11.66), ("from", 1, 13.35, 15.20, 14.10), ("far", 1, 15.44, 19.14, 16.22), ("karachi", 1, 19.54, 20.90, 20.32), ("slip", 1, 21.21, 23.56, 22.00), ("squeeze", 1, 23.86, 26.82, 24.66),
           ("then", 1, 27.33, 28.03, 28.10), ("nothing", 1, 28.28, 28.73, 29.06), ("ocean", 1, 29.17, 29.93, 30.70), ("halfway", 1, 30.15, 31.89, 31.68), ("posted", 1, 32.31, 34.87, 33.86), ("really", 1, 35.22, 36.98, 36.78),
           ("sure", 1, 37.30, 40.49, 38.86), ("shortcut", 1, 40.84, 42.70, 42.42), ("laptop", 1, 42.96, 45.55, 44.56), ("advice", 1, 45.88, 46.73, 47.50), ("dont", 1, 46.96, 48.02, 48.60), ("subscribe", 2, .14, 2.79, 50.66),
           ("next", 1, 48.39, 50.95, 53.86), ("remember", 1, 51.15, 51.72, 56.62)]
TAKES = {1: "magellan-1.mp3", 2: "magellan-soft-1.mp3"}; GAIN = {1: 0, 2: 2.6}            # the soft line stays softer than the rest


def read(name):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(HERE / "takes" / name), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


if __name__ == "__main__":
    takes = {k: read(v) for k, v in TAKES.items()}; out = np.zeros(int(END * SR)); pad = .030; n = int(pad * SR); fade = .5 - .5 * np.cos(np.linspace(0, np.pi, n))
    for name, k, a, b, t in PHRASES:
        x = takes[k][int((a - pad) * SR):int((b + pad) * SR)].copy() * 10 ** (GAIN[k] / 20); x[:n] *= fade; x[-n:] *= fade[::-1]
        i = int((t - pad) * SR); idx = (i + np.arange(len(x))) % len(out); out[idx] += x                             # what does not fit at the edge goes round to the other end
    (HERE / "out").mkdir(exist_ok=True); sf.write(HERE / "out" / "voice.wav", out.astype(np.float32), SR, subtype="FLOAT")
    marks = {"start": 0.0, **{p[0]: p[4] for p in PHRASES}, "end": END}; f = HERE.parent / "src" / "score.json"; old = json.loads(f.read_text()) if f.exists() else {}
    stage = {k: old.get("stage", {}).get(k, v) for k, v in marks.items()} if set(old.get("stage", {})) == set(marks) else dict(marks)
    f.write_text(json.dumps({"duration": END, "fps": 30, "marks": marks, "stage": stage}, indent=1) + "\n")
    gaps = [(PHRASES[i + 1][4] - (PHRASES[i][4] + PHRASES[i][3] - PHRASES[i][2])) for i in range(len(PHRASES) - 1)]; print("pauses", [round(g, 2) for g in gaps], "last", round(END + .04 - (56.62 + .57), 2))
