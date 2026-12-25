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
    "A": (85, "One hundred and eighty-five thousand soldiers. Against one prayer."),
    "B": (85, "They came from Nineveh, and forty-six cities had already fallen."),
    "C": (85, "Next: Jerusalem. Its king, Hezekiah, had one big problem. The water was outside the walls."),
    "D": (72, "So he cut a tunnel through solid rock. Two teams, from both ends, in the dark."),
    "E": (86, "Then, through the rock, they heard a voice. And the water came in."),
    "F": (72, "Then the army came, with a message: Your God can't save you."),
    "G": (72, "Hezekiah laid that message before God. And he prayed."),
    "H": (86, "That night, the angel of the Lord went out. By morning, it was over."),
    "I": (74, "The king went home to Nineveh. There, he left his own record. Forty-six cities, taken. But Jerusalem? He never says he took it."),
    "J": (83, "And that tunnel? You can still walk through it."),
    "K": (86, "Seven hundred years later, Jesus sent a blind man to wash in its water. He came back seeing."),
    "M": (85, "Surrounded tonight? God only needed one night."),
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
