"""Cut the narration into phrases, lay them on the film's timeline, and write the caption timing.

    python audio/voice.py     # audio/takes/story.mp3 -> public/audio/voice.wav, src/captions.json

Natural speed; only the pauses between phrases move. Phrase times live in src/score.json.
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

# Words with their start time in the take. "*" = gold, "|" = new card. The opening line and "It's Jerusalem"
# are titles on the picture, so they are left out here (one text on screen at a time).
WORDS = """*Straight@2.32 *down,@2.60 | through@3.02 the@3.40 *centre@3.58 | of@3.82 the@4.08 *Earth,@4.20 | you'd@5.12 come@5.38 out@5.54 *here.@5.72
| *Nothing.@6.66 | No@7.38 *land.@7.64 | No@8.34 *people.@8.54 | Just@9.34 *ocean.@9.56
| The@10.38 *closest@10.50 *humans@10.84 | are@11.28 *460@11.58 kilometres@12.58 away.@13.16 | On@14.08 *this.@14.24
| 450@15.88 *people.@16.32 | *No@17.68 *airport.@17.90 | A@18.70 *ship@18.86 | every@19.04 couple@19.42 of@19.66 *months.@19.86
| But@20.60 in@20.80 *1993,@20.94 | their@22.34 *choir@22.56 had@22.92 the@23.18 | *number@23.42 *one@23.60 world@24.04 album@24.42 | in@24.76 *America.@24.96
| They@25.40 call@25.94 that@26.14 kind@26.34 | of@26.52 *singing@26.70 *himene.@27.10 | It@28.22 comes@28.36 from@28.52 the@28.72 | English@28.84 word@29.10 *hymn.@29.52
| So@30.46 *who@30.62 brought@30.88 | *hymns@31.12 out@31.74 *here?@32.06 | Go@33.06 back@33.22 to@33.38 the@33.52 | *other@33.64 *end@33.78 of@33.96 the@34.08 hole.@34.20
| On@36.34 a@36.36 *hill@36.50 | beside@36.68 this@37.10 *city,@37.34 | *Jesus@38.02 told@38.16 | his@38.50 followers@38.70 | they@39.14 would@39.40 be@39.54 | his@39.74 *witnesses.@39.94
| “In@41.04 *Jerusalem,@41.06 | in@42.02 all@42.10 *Judaea,@42.36 | in@43.24 *Samaria,@43.34 | and@44.14 unto@44.28 the@44.54 | *uttermost@44.78 part@45.30 | of@45.64 the@45.86 *earth.”@46.00
| From@46.76 *Jerusalem,@46.98 | *this@47.98 is@48.26 it.@48.48 | There@49.30 is@49.46 almost@49.58 | *nowhere@49.92 further@50.46 to@50.76 go.@51.04
| It@51.34 took@51.82 | nearly@52.04 *1,800@52.42 *years.@53.12 | *Rome.@54.72 | *Britain.@55.26 | Then@55.86 *one@55.98 *ship.@56.26 | *Seven@56.86 *months@57.18 at@57.44 sea,@57.66 | to@58.20 *Tahiti.@58.30
| And@59.06 the@59.24 ones@59.32 | who@59.50 stayed@59.66 on@59.88 *Rapa@60.06 | to@60.40 *teach?@60.54 | They@61.24 weren't@61.48 *British.@61.74 | They@62.48 were@62.58 *Tahitian.@62.66
| He@63.58 said,@63.78 | the@64.24 *uttermost@64.64 part@65.22 | of@65.54 the@65.70 *earth.@65.82 | They're@66.68 *still@66.86 | *singing@67.04 *there.@67.32
| So@68.06 where@68.46 would@69.04 | *your@69.22 hole@69.44 | *come@69.70 *out?@69.88"""


def main():
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(HERE / "takes" / "story.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], check=True, capture_output=True).stdout
    take = sosfilt(butter(2, 75, "high", fs=SR, output="sos"), np.frombuffer(raw, np.float32).astype(float))
    out = np.zeros(int(SCORE["duration"] * SR))
    last = 0
    for a, b, at in SCORE["voice"]:
        assert at >= last - 0.001, f"the phrase at {at} starts before the last one ends ({last:.2f})"
        seg = take[int(a * SR) : int(b * SR)].copy()
        n = int(0.03 * SR)
        seg[:n] *= np.linspace(0, 1, n)
        seg[-n:] *= np.linspace(1, 0, n)
        env = np.sqrt(sosfilt(butter(1, 12, "low", fs=SR, output="sos"), seg**2).clip(1e-9))
        seg *= np.minimum(1, (env / 0.063) ** (1 / 3 - 1))  # 3:1 above -24 dBFS
        loud = seg[np.abs(seg) > 0.01]
        seg *= 0.16 / np.sqrt(np.mean(loud**2))
        i = int(at * SR)
        out[i : i + len(seg)] += seg[: len(out) - i]
        last = at + b - a
    out = np.tanh(out * 1.05)
    (ROOT / "public" / "audio").mkdir(parents=True, exist_ok=True)
    sf.write(ROOT / "public" / "audio" / "voice.wav", out, SR, subtype="PCM_16")

    def phrase(t):
        return next((a, b, at) for a, b, at in SCORE["voice"] if a - 0.06 <= t <= b)

    cards = []
    for card in WORDS.replace("\n", " ").split("|"):
        words = []
        for w in card.split():
            text, t = w.split("@")
            a, _, at = phrase(float(t))
            words.append({"text": text.replace("*", ""), "gold": "*" in text, "at": round(max(at, float(t) - a + at), 3)})
        a, b, at = phrase(float(card.split()[-1].split("@")[1]))
        cards.append({"from": words[0]["at"], "to": round(b - a + at, 3), "words": words})
    for a, b in zip(cards, cards[1:]):  # a card is fully gone before the next one arrives
        a["to"] = round(min(a["to"] + 0.3, b["from"] - 0.05), 3)
    cards[-1]["to"] = SCORE["duration"] - 1.2
    (ROOT / "src" / "captions.json").write_text(json.dumps(cards, indent=1) + "\n")
    short = [" ".join(w["text"] for w in c["words"]) for c in cards if c["to"] - c["from"] < 0.28]
    print("voice peak", round(float(np.abs(out).max()), 2), "|", len(cards), "caption cards | last word ends", round(last, 2), "| too short:", short)


if __name__ == "__main__":
    main()
