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
    "A": (85, "The Bible gives directions to the Garden of Eden."),
    "B": (85, "It names four rivers. Two are still on every map. The Tigris. And the Euphrates."),
    "C": (85, "The third may be the Karun, in Iran."),
    "D": (83, "But the fourth had vanished. No one could find it."),
    "E": (86, "Then a scientist studied Arabia from space. And under the sand, there it was. A dead river, up to five kilometres wide."),
    "F": (83, "Genesis says the lost river ran through a land of gold. And near the source of this one? An ancient gold mine, called the Cradle of Gold."),
    "G": (83, "Now put all four on one map. They meet here. Under the sea."),
    "H": (83, "Over eight thousand years ago, this sea was land. A green valley, fed by four rivers."),
    "I": (83, "Was it Eden? No one can prove it. But Genesis says the way in was shut. With a sword of fire."),
    "J": (85, "Now turn to the Bible's last page. The tree of life is back. And the gates never close."),
    "K": (85, "So who knows the way in? Jesus said: I am the way."),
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
