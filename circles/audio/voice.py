"""Lay the narrator's passages on the film's clock, whole, and write the caption timing.

    python audio/score.py && python audio/voice.py     # audio/takes -> public/audio/voice.wav, src/captions.json

The narrator is the channel's own: Chatterbox's built-in voice, exaggeration 0.55, cfg 0.35 (see narrate.py), with the channel's
"voice B" tone. A passage is never cut: he speaks it in one breath, and the pictures wait for him.
"""
import json
import pathlib
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, sosfiltfilt

SR = 48000
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
SCORE = json.loads((ROOT / "src" / "score.json").read_text())
TAKES = HERE / "takes"
HEARD = json.loads((TAKES / "words.json").read_text())
TONE = "highpass=f=50,lowshelf=g=6:f=170:w=0.7,equalizer=f=3200:t=q:w=1:g=1.5"
# "|" = new caption card, "*" = gold, "~" = written on the picture or in a title already: no caption
CARDS = {
    "A1": "~This ~warship ~weighs ~a ~hundred ~tons. | ~An ~old ~man ~lifted ~it | out of the sea. | ~With ~a ~drawing ~in ~the ~sand.",
    "B1": "~His ~name ~was ~Archimedes. | The man who shouted | ~Eureka.",
    "C1": "~In ~two ~hundred ~and ~thirteen ~BC, | *Rome came for his city. | ~With ~sixty ~warships.",
    "C2": "~They ~gave ~themselves ~five ~days. | ~He ~had ~been ~ready ~for ~years.",
    "D1": "First came the *stones. | Then, over the wall, | ~came ~a ~hand ~of ~iron.",
    "D2": "It took a ship by the *nose. | It stood it up on its *tail. | ~And ~it ~let ~go.",
    "E1": "After that, the Romans were | ~afraid ~of ~everything. | ~One ~little ~rope | hung over the wall, | and an army *ran *away.",
    "F1": "So Rome waited. | ~Eight ~months.",
    "F2": "Then one Roman | stood at the wall, | ~and ~counted ~the ~stones. | Now he knew | *how *high it was.",
    "G1": "They came on a *feast *night. | The city was *full *of *wine. | ~And ~the ~ladders ~fitted ~exactly.",
    "H1": "The general gave *one *order. | ~Nobody ~hurts ~the ~old ~man.",
    "I1": "A soldier found him | on the floor, *drawing. | He did not even look up. | He only said: | ~don't ~touch ~my ~circles.",
    "J1": "~A ~hundred ~and ~thirty-seven ~years ~later, | a Roman found his *grave, | under *thorns. | ~His ~own ~city ~had ~forgotten ~him.",
    "J2": "But his two shapes | were *still *there. | ~A ~ball, ~in ~a ~cylinder.",
    "K1": "If this was *informative, | ~then ~subscribe. | Rome had *sixty *warships. | ~He ~had ~one ~finger, ~and ~some ~sand.",
}
SOFT = {"K1": 5}                                               # these first words are spoken softly: they stay quieter than the rest


def load(name):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(TAKES / f"{name}.wav"), "-af", f"aresample={SR},{TONE}", "-ac", "1", "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def gentle_s(x, limit=0.085):
    """Holds back only the sharpest "s" sounds: the 4.3-10 kHz band, and only where it rises above `limit`."""
    band = sosfiltfilt(butter(2, [4300, 10000], "band", fs=SR, output="sos"), x); level = np.sqrt(sosfiltfilt(butter(1, 45, "low", fs=SR, output="sos"), band**2).clip(1e-9)); return x + band * (np.minimum(1, (limit / level) ** 0.75) - 1)


def main():
    n = round(SCORE["duration"] * SR); out = np.zeros(n); cards = []; ready = {}; last = []
    for take, a, b, at in SCORE["voice"]:
        if take not in ready:                                                        # one level for the whole passage, a slow and shallow hand on it
            x = load(take); env = np.sqrt(sosfilt(butter(1, 4, "low", fs=SR, output="sos"), x**2).clip(1e-9)); x = x * np.minimum(1, (np.maximum(env, 0.02) / 0.07) ** (1 / 2.2 - 1)); ready[take] = x * 0.16 / np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2))
            if take in SOFT:
                edge = int((HEARD[take][SOFT[take]][2] + 0.15) * SR); low = ready[take][:edge]; dark = sosfiltfilt(butter(1, 2600, "low", fs=SR, output="sos"), low); ready[take][:edge] = (0.45 * low + 0.55 * dark) * 0.80
        x = ready[take]; seg = x[int(a * SR) : int(b * SR) if b else None].copy(); r, f = int((0.012 if a else 0.004) * SR), int((0.05 if b else 0.02) * SR); seg[:r] *= np.linspace(0, 1, r); seg[-f:] *= np.linspace(1, 0, f); k = int(at * SR); m = min(len(seg), n - k); out[k : k + m] += seg[:m]
        words = [w for w in HEARD[take] if w[1] >= a - 0.12 and (not b or w[1] < b)]; first = HEARD[take].index(words[0]); i = 0
        for part in CARDS[take].split("|"):
            says = part.split(); here = [(s, HEARD[take][i + j]) for j, s in enumerate(says)]; i += len(says)
            if i - len(says) < first or i > first + len(words) or says[0].startswith("~"): continue
            card = [{"text": s.replace("*", ""), "gold": "*" in s, "at": round(at + w[1] - a, 3)} for s, w in here]; end = at + here[-1][1][2] - a
            cards.append({"from": card[0]["at"], "to": round(end + 0.30, 3), "words": card})
        assert i == len(HEARD[take]), f"{take}: the caption cards have {i} words, he says {len(HEARD[take])}"
        last.append((take, round(at + words[-1][2] - a, 2)))
    cards.sort(key=lambda c: c["from"])
    for c, d in zip(cards, cards[1:]): c["to"] = round(min(c["to"], d["from"] - 0.04), 3)
    cards[-1]["to"] = round(min(cards[-1]["to"], SCORE["duration"] - 0.02), 3)
    out = gentle_s(np.tanh(out * 1.05)); (ROOT / "public" / "audio").mkdir(parents=True, exist_ok=True); sf.write(ROOT / "public" / "audio" / "voice.wav", out, SR, subtype="PCM_16"); (ROOT / "src" / "captions.json").write_text(json.dumps(cards, indent=1) + "\n")
    spoken = [(w[1] + at - a, w[2] + at - a) for take, a, b, at in SCORE["voice"] for w in HEARD[take] if w[1] >= a - 0.12 and (not b or w[1] < b)]; gaps = sorted((round(q[0] - p[1], 2), round(p[1], 2)) for p, q in zip(sorted(spoken), sorted(spoken)[1:]))
    print("voice peak", round(float(np.abs(out).max()), 2), "|", len(cards), "caption cards | passages end", last, "| longest pauses", gaps[-4:])


if __name__ == "__main__":
    main()
