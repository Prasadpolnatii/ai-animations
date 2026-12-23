"""Cut the narration takes into phrases, lay them on the film's timeline, and write the caption timing.

    python audio/voice.py     # audio/takes/*.mp3 -> public/audio/voice.wav, src/captions.json

Natural speed; only the pauses between phrases move. To swap in new takes, replace the files and
update PHRASES and WORDS (cut points come from the quietest spots in the waveform).
"""
import json
import pathlib
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
SCORE = json.loads((ROOT / "src" / "score.json").read_text())

# take, from, to, placed at (seconds)
PHRASES = [
    ("hook", 0.17, 1.10, 0.38), ("hook", 1.46, 2.46, 1.42),
    ("story", 0.10, 4.70, 4.35), ("story", 5.64, 8.24, 9.45), ("story", 8.58, 9.56, 12.55), ("story", 10.06, 10.62, 14.15),
    ("story", 11.60, 12.52, 28.55), ("story", 12.84, 14.62, 29.85), ("story", 14.92, 16.78, 31.95),
    ("story", 17.76, 19.44, 34.75), ("story", 19.84, 22.04, 36.85), ("story", 22.96, 24.10, 39.90), ("story", 24.46, 25.04, 41.45),
]
# captions: words in the take with their start times; "*" marks the gold ones, "|" starts a new card
WORDS = """You've@.18 heard@.40 it@.52 in@.64 *films.@.88 | On@1.92 *doorbells.@2.08 | Maybe@3.36 even@3.68 at@3.92 your@4.08 *school.@4.24
| But@5.72 inside@6.02 this@6.44 *tower,@6.72 | on@7.40 a@7.52 *wall…@7.72 | there's@8.64 a@8.84 *plaque.@8.96 | *Listen.@10.14
| It's@11.68 a@11.84 *prayer.@12.00 | It@12.92 echoes@13.08 *Psalm@13.52 *37.@13.84 | “None@15.02 of@15.32 his@15.44 *steps@15.76 shall@16.08 *slide.”@16.44
| Down@17.84 *below,@18.06 they@18.74 argue.@18.94 | Up@19.92 *above…@20.08 | a@20.90 *prayer@21.02 rings@21.40 out.@21.66
| Next@23.06 time@23.36 you@23.58 *hear@23.70 *it…@23.86 | *Sing@24.54 *it.@24.72"""


def load(name):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(HERE / "takes" / f"{name}.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         check=True, capture_output=True).stdout
    return sosfilt(butter(2, 75, "high", fs=SR, output="sos"), np.frombuffer(raw, np.float32).astype(float))


def main():
    takes = {k: load(k) for k in {p[0] for p in PHRASES}}
    out = np.zeros(int(SCORE["duration"] * SR))
    for take, a, b, at in PHRASES:
        seg = takes[take][int(a * SR) : int(b * SR)].copy()
        n = int(0.03 * SR)
        seg[:n] *= np.linspace(0, 1, n)
        seg[-n:] *= np.linspace(1, 0, n)
        env = np.sqrt(sosfilt(butter(1, 12, "low", fs=SR, output="sos"), seg**2).clip(1e-9))
        seg *= np.minimum(1, (env / 0.063) ** (1 / 3 - 1))  # 3:1 above -24 dBFS
        loud = seg[np.abs(seg) > 0.01]
        level = 0.125 if (take, a) == ("story", 10.06) else 0.16  # the whispered "Listen" stays a whisper
        seg *= level / np.sqrt(np.mean(loud**2))
        i = int(at * SR)
        out[i : i + len(seg)] += seg
    out = np.tanh(out * 1.05)
    (ROOT / "public" / "audio").mkdir(parents=True, exist_ok=True)
    sf.write(ROOT / "public" / "audio" / "voice.wav", out, SR, subtype="PCM_16")

    def on_film(t):
        for take, a, b, at in PHRASES:
            if take == "story" and a - 0.02 <= t <= b:
                return round(t - a + at, 3)
        raise ValueError(f"{t} is not inside a phrase")

    def phrase_end(t):
        return next(round(b - a + at, 3) for take, a, b, at in PHRASES if take == "story" and a - 0.02 <= t <= b)

    cards = []
    for card in WORDS.replace("\n", " ").split("|"):
        words = []
        for w in card.split():
            text, t = w.split("@")
            words.append({"text": text.lstrip("*"), "gold": text.startswith("*"), "at": on_film(float(t))})
        cards.append({"from": words[0]["at"], "to": phrase_end(float(card.split()[-1].split("@")[1])), "words": words})
    for a, b in zip(cards, cards[1:]):  # a card is fully gone before the next one arrives
        a["to"] = round(min(a["to"] + 0.25, b["from"] - 0.07), 3)
    cards[-1]["to"] += 0.25
    (ROOT / "src" / "captions.json").write_text(json.dumps(cards, indent=1) + "\n")
    print("voice.wav peak", round(float(np.abs(out).max()), 2), "|", len(cards), "caption cards")
    for c in cards:
        print(f"  {c['from']:6.2f}-{c['to']:6.2f}", " ".join(w["text"] for w in c["words"]))


if __name__ == "__main__":
    main()
