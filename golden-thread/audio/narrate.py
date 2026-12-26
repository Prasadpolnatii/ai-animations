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
    "A": (85, "This flower grows right beside Mount Everest."),
    "B": (85, "And it is in your Bible."),
    "C": (85, "Its name is nard. One jar of its oil, cost a whole year of work."),
    "D": (85, "So how did it get from the roof of the world, to a small house near Jerusalem?"),
    "E": (86, "Follow the golden thread."),
    "F": (85, "It went down the Ganges, around India, to a harbour in Kerala."),
    "G": (85, "There, ships waited until the monsoon turned, and carried them across the ocean."),
    "H": (85, "We still have the papers of one of those ships. It carried sixty boxes of nard."),
    "I": (85, "Then, camels took it through the desert."),
    "J": (85, "And one evening, in that small house, a woman took her jar. She did not open it. She broke it."),
    "K": (85, "She poured all of it on Jesus. And the whole house was filled with the smell."),
    "L": (85, "One man only saw the price: three hundred silver coins. Soon after, he sold Jesus for thirty."),
    "M": (85, "But Jesus said: Wherever this good news is told, in the whole world, people will tell what she did."),
    "N": (85, "And you just heard it."),
    "O": (85, "Please like, share, and subscribe."),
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
