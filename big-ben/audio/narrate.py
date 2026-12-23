"""Speak the script in the channel's own narrator voice: Chatterbox's built-in voice, the same one as the map Shorts.

    pip install chatterbox-tts==0.1.7 torch==2.6.0 torchaudio==2.6.0     # Python 3.11
    python audio/narrate.py [ID ...]    # -> audio/takes/narrator/ID.wav, only the missing ones

About a minute a line on a plain CPU. Takes already chosen are kept in audio/takes/narrator; delete one to speak it again.
After a new take, write its word times into words.json (audio/voice.py cuts and captions by them).
"""
import pathlib
import sys

OUT = pathlib.Path(__file__).resolve().parent / "takes" / "narrator"

# id: (seed, line)
LINES = {
    "A": (73, "This sound, has hidden words."),
    "B": (74, "You've heard it in films. On doorbells. Maybe even at your school."),
    "C": (75, "But inside this tower, on a wall, there's a plaque."),
    "D": (75, "Listen."),
    "E": (77, "It's a prayer. It echoes Psalm thirty-seven."),
    "F": (78, "None of his steps shall slide."),
    "G": (79, "Down below, they argue. Up above, a prayer rings out."),
    "H": (80, "Next time you hear it, sing it."),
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
