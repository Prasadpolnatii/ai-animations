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
    "A": (72, "Under this building, they found twelve skeletons."),
    "B": (73, "One was still holding a cup. Right where Indiana Jones found the Holy Grail."),
    "C": (74, "And nobody built this. It was carved. From the top, down."),
    "D": (83, "The way in? A crack, in the mountain."),
    "E": (76, "So who was it for? Most likely, a king. Aretas."),
    "F": (85, "Now open a Bible. His name is in it."),
    "G": (86, "Far to the north, in Damascus, his governor was hunting one man."),
    "H": (83, "Every gate was guarded. Day and night."),
    "I": (84, "There was only one way out. A window, high in the wall."),
    "J": (85, "So his friends put him in a basket, and let him down, in the dark."),
    "K": (82, "That man was Paul. Thirteen books of the Bible carry his name."),
    "L": (87, "The king got all of this. But the Bible remembers him for one thing. The man he couldn't catch."),
    "M": (88, "Would you have got in the basket?"),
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
