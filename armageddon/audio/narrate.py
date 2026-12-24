"""Speak the script in the channel's own narrator voice: Chatterbox's built-in voice, the same one as the map Shorts.

    pip install chatterbox-tts==0.1.7 torch==2.6.0 torchaudio==2.6.0     # Python 3.11
    python audio/narrate.py [ID ...]    # -> audio/takes/ID.wav, only the missing ones

About half a minute a line on a plain CPU. The chosen takes are kept in audio/takes; delete one to speak it again,
then run audio/hear.py to write its word times into audio/takes/words.json (audio/voice.py cuts and captions by them).
"""
import pathlib
import sys

OUT = pathlib.Path(__file__).resolve().parent / "takes"

# id: (seed, line)
LINES = {
    "A": (86, "Armageddon is a real place. It's right here."),
    "B": (85, "And this isn't a hill. It's twenty cities, one on top of another."),
    "C": (83, "Why here? Look at the map."),
    "D": (83, "Sea on one side. Desert on the other. And the road between them runs right past this hill."),
    "E": (72, "So the armies came. Pharaoh. The Crusaders. Napoleon. More than thirty battles."),
    "F": (85, "And in the last book of the Bible, the kings of the whole world gather here."),
    "G": (85, "But look up, at that ridge. That's Nazareth."),
    "H": (83, "This is the view Jesus grew up with."),
    "I": (83, "The Prince of Peace grew up looking at Armageddon."),
    "J": (83, "And in two thousand and five, a prisoner digging here hit a floor. One of the oldest churches ever found."),
    "K": (85, "And written in the stones: God, Jesus Christ."),
    "L": (85, "So who wins at Armageddon? The answer was already on the floor."),
}


def main():
    import torch
    import torchaudio
    from chatterbox.tts import ChatterboxTTS

    OUT.mkdir(parents=True, exist_ok=True)
    model = ChatterboxTTS.from_pretrained(device="cpu")
    for key in sys.argv[1:] or LINES:
        if (OUT / f"{key}.wav").exists():
            continue
        seed, line = LINES[key]
        torch.manual_seed(seed)
        torchaudio.save(str(OUT / f"{key}.wav"), model.generate(line, exaggeration=0.55, cfg_weight=0.35), model.sr)
        print("spoke", key, flush=True)


if __name__ == "__main__":
    main()
