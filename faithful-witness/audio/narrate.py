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
    "A": (85, "Twelve men have walked on me."),
    "B": (85, "But I saw a man, walk on water."),
    "C": (85, "The Bible calls me, the faithful witness in the sky."),
    "D": (85, "So turn off your lights. And see what I saw."),
    "E": (85, "I saw a whole nation walk out of Egypt, in one night."),
    "F": (85, "Passover is always a full moon."),
    "G": (86, "One day, a man looked up at me, and shouted: Stop!"),
    "H": (85, "So I stopped."),
    "I": (85, "One night, over Bethlehem, I was not the brightest light."),
    "J": (85, "Then, Passover again. Full moon, again."),
    "K": (86, "He knelt between the olive trees. His friends fell asleep. I stayed awake."),
    "L": (85, "The next day, the sun went dark."),
    "M": (85, "Some call it an eclipse. But it wasn't me. At full moon, I am on the other side of the Earth."),
    "N": (85, "And on Sunday, still in the dark, he walked out of his grave."),
    "O": (85, "Nobody saw it. I did."),
    "P": (85, "I have no light of my own. I only reflect what I saw. That is all a witness does."),
    "Q": (85, "Look up tonight. I'm still telling it."),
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
