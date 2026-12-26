"""Lay the channel narrator's takes on the film's timeline, and write the caption timing.

    python audio/voice.py     # audio/takes/*.wav + words.json -> public/audio/voice.wav, src/captions.json

The narrator is the channel's own: Chatterbox's built-in voice, exaggeration 0.55, cfg 0.35 (see narrate.py),
with the channel's "voice B" tone. Natural speed; only the pauses between phrases move.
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
HEARD = json.loads((TAKES / "words.json").read_text())  # take -> [word, start, end]
TONE = "highpass=f=50,lowshelf=g=6:f=170:w=0.7,equalizer=f=3200:t=q:w=1:g=1.5"


def load(name):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(TAKES / f"{name}.wav"), "-af", f"aresample={SR},{TONE}", "-ac", "1", "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def quietest(x, a, b):
    """The quietest moment between two words, in seconds: the place to cut."""
    a, b = max(0.0, a), min(len(x) / SR, b)
    if b - a < 0.02:
        return (a + b) / 2
    n = int(0.012 * SR)
    level = np.convolve(x[int(a * SR) : int(b * SR)] ** 2, np.ones(n) / n, "same")
    return a + int(level.argmin()) / SR


def room_tone(x, gain, seconds, spare):
    """The recording's own background, stretched: tiny overlapping pieces of the quiet right after the last word."""
    dice, grain = np.random.default_rng(3), int(0.03 * SR); hop = grain // 4
    level = np.convolve(x**2, np.ones(grain) / grain, "valid")
    calm = np.flatnonzero((level > 1e-6) & (level < 2.2e-5))  # hiss, but no voice and no dead silence
    if len(calm) < 0.04 * SR:  # too little of it here: borrow from the rest of the take
        return room_tone(spare, gain, seconds, spare)
    out = np.zeros(int(seconds * SR) + grain)
    for i in range(0, len(out) - grain, hop):
        k = dice.choice(calm)
        out[i : i + grain] += x[k : k + grain] * np.hanning(grain) * dice.choice([-1, 1])
    out = out[: int(seconds * SR)]
    return out * gain * np.sqrt(np.median(level[calm])) / np.sqrt(np.mean(out**2))


def gentle_s(x, limit=0.085):
    """Holds back only the sharpest "s" sounds: the 4.3-10 kHz band, and only where it rises above `limit`."""
    band = sosfiltfilt(butter(2, [4300, 10000], "band", fs=SR, output="sos"), x); level = np.sqrt(sosfiltfilt(butter(1, 45, "low", fs=SR, output="sos"), band**2).clip(1e-9)); return x + band * (np.minimum(1, (limit / level) ** 0.75) - 1)


def main():
    out = np.zeros(round(SCORE["duration"] * SR))
    cards, last, used, sound, before_gain, before_end = [], 0.0, {}, {}, 1.0, 0.0
    for take, at, text in SCORE["voice"]:
        # "*" = gold, "|" = new caption card, a card with a leading "~" = spoken but already written on the picture,
        # "&" before that = the room tone runs on from the phrase before, so no gap can be heard
        joined, text = text.startswith("&"), text.lstrip("&")
        x = sound.setdefault(take, load(take))
        words = [w for w in text.replace("~", "").split() if w != "|"]
        i = used.get(take, 0)
        heard = HEARD[take][i : i + len(words)]
        used[take] = i + len(words)
        assert len(heard) == len(words), f"{take}: '{text}' has more words than were heard"
        before = HEARD[take][i - 1][2] if i else heard[0][1] - 0.16
        rest = HEARD[take][i + len(words) :]
        a = quietest(x, before - 0.03, heard[0][1] + 0.02)
        b = quietest(x, heard[-1][2] - 0.02, rest[0][1] + 0.02) if rest else min(len(x) / SR, heard[-1][2] + 0.30)
        a, b = max(a, heard[0][1] - 0.12), min(b, heard[-1][2] + 0.22)  # a cut inside a long pause leaves the pause out
        for cut, outside, inner in ((a, a - 0.02, i > 0), (b, b + 0.002, bool(rest))):  # speech-to-text times can be off by a syllable: a fading s may be trimmed, a word may not be split
            left_out = x[int(outside * SR) : int((outside + 0.018) * SR)]
            assert not inner or np.sqrt(np.mean(left_out**2)) < 0.06, f"{take}: '{text}' is cut while he is still speaking, at {cut:.2f} s of the take"
        assert at >= last - 0.001, f"'{text}' at {at} starts before the last phrase ends ({last:.2f})"
        seg = x[int(a * SR) : int(b * SR)].copy()
        n = int(0.03 * SR)
        seg[:n] *= np.linspace(0, 1, n)
        seg[-n:] *= np.linspace(1, 0, n)
        env = np.sqrt(sosfilt(butter(1, 12, "low", fs=SR, output="sos"), seg**2).clip(1e-9))
        seg *= np.minimum(1, (env / 0.063) ** (1 / 3 - 1))  # 3:1 above -24 dBFS
        gain = 0.16 / np.sqrt(np.mean(seg[np.abs(seg) > 0.01] ** 2))
        seg *= gain
        k = int(at * SR)
        out[k : k + len(seg)] += seg[: len(out) - k]
        if joined:
            start, stop = before_end - 0.10, at + 0.06
            tone = room_tone(x[int((before - 0.1) * SR) : int(heard[0][1] * SR)], (before_gain + gain) / 2, stop - start, x)
            m = int(0.07 * SR)
            tone[:m] *= np.sin(np.linspace(0, np.pi / 2, m))
            tone[-m:] *= np.cos(np.linspace(0, np.pi / 2, m))
            out[int(start * SR) : int(start * SR) + len(tone)] += tone
        before_gain, before_end = gain, at + b - a
        last = at + b - a
        spoken = iter(heard)
        for part in text.split("|"):
            if part.strip().startswith("~"):
                first = [next(spoken) for _ in part.split()][0]                      # these words stand on the picture: the caption before them makes room
                if cards and cards[-1]["to"] > first[1] - a + at: cards[-1]["to"] = round(max(cards[-1]["from"] + 0.3, first[1] - a + at + 0.12), 3); cards[-1]["held"] = True
                continue
            card = [{"text": w.replace("*", ""), "gold": "*" in w, "at": round(max(at, next(spoken)[1] - a + at), 3)} for w in part.split()]
            cards.append({"from": card[0]["at"], "to": round(last, 3), "words": card})
    for take, n in used.items():
        assert n == len(HEARD[take]), f"{take}: {len(HEARD[take]) - n} spoken words are not placed"
    out = gentle_s(np.tanh(out * 1.05))
    (ROOT / "public" / "audio").mkdir(parents=True, exist_ok=True)
    sf.write(ROOT / "public" / "audio" / "voice.wav", out, SR, subtype="PCM_16")
    for a, b in zip(cards, cards[1:]):  # a card is fully gone before the next one arrives
        a["to"] = round(min(a["to"] + (0.0 if a.pop("held", False) else 0.3), b["from"] - 0.05), 3)
    cards[-1].pop("held", None)
    cards[-1]["to"] = round(cards[-1]["to"] + 0.3, 3)
    scenes = [SCORE["marks"][k] for k in ("lake", "disc", "sand", "sea", "hail", "night", "garden", "noon", "align", "tomb", "dawn", "look", "print", "end")]
    for c in cards:                                      # a caption leaves with its scene, unless its words are still being said
        cut = next((x for x in scenes if c["from"] < x < c["to"]), None)
        if cut and cut >= c["words"][-1]["at"] + 0.30: c["to"] = round(cut - 0.03, 3)
    (ROOT / "src" / "captions.json").write_text(json.dumps(cards, indent=1) + "\n")
    short = [" ".join(w["text"] for w in c["words"]) for c in cards if c["to"] - c["from"] < 0.28]
    print("voice peak", round(float(np.abs(out).max()), 2), "|", len(cards), "caption cards | last word ends", round(last, 2), "| too short:", short)


if __name__ == "__main__":
    main()
