"""Cut the narration takes into phrases, lay them on the film's timeline, and write the caption timing.

    python audio/voice.py     # audio/takes/narrator/*.wav -> public/audio/voice.wav, src/captions.json

The narrator is the channel's own (Chatterbox's built-in voice, see narrate.py). Natural speed; only the pauses
between phrases move. To swap in new takes, replace the files and words.json, and update PHRASES and WORDS.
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

# take, from, to, placed at (seconds). A take that pauses is cut at the quietest spot and each part placed on its own
# shot: "On doorbells" and "Maybe" land on the city's cuts, "there's a plaque" on the plaque, "sing it" before the hour.
PHRASES = [
    ("A", 0.07, 1.86, 0.38),
    ("B", 0.05, 1.255, 4.35), ("B", 1.255, 2.17, 6.125), ("B", 2.17, 3.45, 7.58),
    ("C", 0.05, 1.835, 9.45), ("C", 1.835, 2.55, 12.55), ("D", 0.06, 0.52, 14.15),
    ("E", 0.0, 0.785, 28.55), ("E", 0.785, 2.58, 29.72), ("F", 0.05, 2.02, 32.0),
    ("G", 0.11, 1.555, 34.78), ("G", 1.555, 3.33, 36.85), ("H", 0.05, 1.185, 39.95), ("H", 1.185, 1.84, 41.45),
]
# captions: each phrase's words; "*" marks the gold ones, "|" starts a new card. The first take is the hook title.
# When each word starts comes from takes/narrator/words.json.
WORDS = [
    "You've heard it in *films. |", "On *doorbells. |", "Maybe even at your *school. |",
    "But inside this *tower, on a *wall… |", "there's a *plaque. |", "*Listen. |",
    "It's a *prayer. |", "It echoes *Psalm *37. |", "“None of his *steps shall *slide.” |",
    "Down *below, they argue. |", "Up *above… a *prayer rings out. |", "Next time you *hear *it… |", "*Sing *it.",
]
TAKES = HERE / "takes" / "narrator"
HEARD = json.loads((TAKES / "words.json").read_text())  # take -> [word, start]
TONE = "highpass=f=50,lowshelf=g=6:f=170:w=0.7,equalizer=f=3200:t=q:w=1:g=1.5"  # the channel's "voice B"


def load(name):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(TAKES / f"{name}.wav"), "-af", f"aresample={SR},{TONE}", "-ac", "1", "-f", "f32le", "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def main():
    takes = {k: load(k) for k in {p[0] for p in PHRASES}}
    out = np.zeros(int(SCORE["duration"] * SR))
    last = 0.0
    for take, a, b, at in PHRASES:
        seg = takes[take][int(a * SR) : int(b * SR)].copy()
        n = int(0.03 * SR)
        seg[:n] *= np.linspace(0, 1, n)
        seg[-n:] *= np.linspace(1, 0, n)
        env = np.sqrt(sosfilt(butter(1, 12, "low", fs=SR, output="sos"), seg**2).clip(1e-9))
        seg *= np.minimum(1, (env / 0.063) ** (1 / 3 - 1))  # 3:1 above -24 dBFS
        loud = seg[np.abs(seg) > 0.01]
        level = 0.125 if take == "D" else 0.16  # the whispered "Listen" stays a whisper
        seg *= level / np.sqrt(np.mean(loud**2))
        i = int(at * SR)
        assert at >= last - 0.001, f"{take} at {at} starts before the last phrase ends ({last:.2f})"
        last = at + b - a
        out[i : i + len(seg)] += seg
    out = np.tanh(out * 1.05)
    (ROOT / "public" / "audio").mkdir(parents=True, exist_ok=True)
    sf.write(ROOT / "public" / "audio" / "voice.wav", out, SR, subtype="PCM_16")

    cards, used = [], {}
    for (take, a, b, at), text in zip(PHRASES[1:], WORDS):  # the hook's words are the title
        heard = [t for _, t in HEARD[take] if a - 0.06 <= t < b - 0.06]
        words = [w for w in text.split() if w != "|"]
        assert len(heard) == len(words), f"{take}: '{text}' has {len(words)} words, {len(heard)} were heard"
        card = [{"text": w.replace("*", ""), "gold": "*" in w, "at": round(at + max(0, t - a), 3)}
                for w, t in zip(words, heard)]
        used[take] = used.get(take, 0) + len(words)
        cards.append({"from": card[0]["at"], "to": round(at + b - a, 3), "words": card})
    assert all(n == len(HEARD[take]) for take, n in used.items()), "some spoken words are not placed"
    for a, b in zip(cards, cards[1:]):  # a card is fully gone before the next one arrives
        a["to"] = round(min(a["to"] + 0.25, b["from"] - 0.07), 3)
    cards[-1]["to"] += 0.25
    (ROOT / "src" / "captions.json").write_text(json.dumps(cards, indent=1) + "\n")
    print("voice.wav peak", round(float(np.abs(out).max()), 2), "|", len(cards), "caption cards")
    for c in cards:
        print(f"  {c['from']:6.2f}-{c['to']:6.2f}", " ".join(w["text"] for w in c["words"]))


if __name__ == "__main__":
    main()
