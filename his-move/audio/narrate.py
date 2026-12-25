"""Speak the script in the channel's own narrator voice: Chatterbox's built-in voice, the same one as the map Shorts.

    pip install chatterbox-tts==0.1.7 torch==2.6.0 torchaudio==2.6.0     # Python 3.11
    python audio/narrate.py [ID ...]    # -> audio/takes/ID.wav, only the missing ones

About half a minute a line on a plain CPU. The chosen takes are kept in audio/takes; delete one to speak it again,
then run audio/hear.py to write its word times into audio/takes/words.json (audio/voice.py cuts and captions by them).
"""
import pathlib
import sys

OUT = pathlib.Path(__file__).resolve().parent / "takes"

# id: (seed, line[, seconds of it that are used])
LINES = {
    "A": (85, "He rolled dice, to choose the day a whole nation would die."),
    "B": (85, "This is in the Bible. In a book that never mentions God. Not once."),
    "C": (85, "The board: Persia. One hundred and twenty-seven provinces, from India to Ethiopia.", 1.36),
    "D": (85, "His order goes out to all of them. One day. Every Jew.", 1.40),
    "Q": (86, "On one day, every Jew, young and old, must die."),
    "E": (85, "But someone else is playing."),
    "F": (85, "Move one. An orphan girl becomes queen. Nobody knows that she is Jewish."),
    "G": (85, "Walk in to the king uninvited, and you die. She walks in."),
    "H": (85, "Move two. That same night, the king can't sleep."),
    "I": (85, "Move three. He asks for a book. And it opens on the man who once saved his life. A Jew."),
    "J": (85, "Move four. Who walks in, at that very moment? The man with the dice."),
    "K": (85, "One day later, he falls into his own trap. Checkmate."),
    "L": (85, "Four moves. And nobody saw the player. Now look from above."),
    "M": (85, "Four words the queen said, in Hebrew. The first letters spell the name of God."),
    "N": (85, "Never mentioned. Never missing."),
    "P": (85, "One hundred and twenty-seven provinces. From India. All the way to Ethiopia."),
    "O": (85, "When God seems silent, it may be His move."),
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
        seed, line, *used = LINES[key]
        torch.manual_seed(seed)
        wave = model.generate(line, exaggeration=0.55, cfg_weight=0.35)
        torchaudio.save(str(OUT / f"{key}.wav"), wave[:, : round(used[0] * model.sr)] if used else wave, model.sr)
        print("spoke", key, flush=True)


if __name__ == "__main__":
    main()
