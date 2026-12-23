"""Speak the script in the channel's own narrator voice: Chatterbox's built-in voice, the same one as the map Shorts.

    pip install chatterbox-tts==0.1.7 torch==2.6.0 torchaudio==2.6.0     # Python 3.11
    python audio/narrate.py [ID ...]    # -> audio/takes/narrator/ID.wav, only the missing ones

About a minute a line on a plain CPU. Takes already chosen are kept in audio/takes/narrator; delete one to speak it again.
After a new take, write its word times into words.json (audio/voice.py cuts and captions by them).
"""
import pathlib
import sys

OUT = pathlib.Path(__file__).resolve().parent / "takes" / "narrator"

# id: (seed, line). Spelled for the ear: "hee-meh-nay" is himene.
LINES = {
    "A1": (76, "If you dug a hole, right here."),
    "A2": (77, "Straight down, through the centre of the Earth. You'd come out, here."),
    "B": (73, "Nothing. No land. No people. Just ocean."),
    "C": (74, "The closest humans are four hundred and sixty kilometres away. On this."),
    "D": (79, "Rapa. Four hundred and fifty people. No airport. A ship, every couple of months."),
    "E": (76, "But in nineteen ninety-three, their choir had the number one world album in America."),
    "F": (77, "They call that kind of singing hee-meh-nay. It comes from the English word, hymn."),
    "G1": (82, "So, who brought hymns out here?"),
    "G2": (82, "Go back, to the other end of the hole. It's Jerusalem."),
    "H": (79, "On a hill beside this city, Jesus told his followers they would be his witnesses."),
    "I": (80, "In Jerusalem, in all Judea, in Samaria, and unto the uttermost part of the earth."),
    "J": (81, "From Jerusalem, this is it. There is almost nowhere further to go."),
    "K": (86, "It took nearly eighteen hundred years. Rome. Britain. Then one ship. Seven months at sea, to Tahiti."),
    "L": (87, "And the ones who stayed on Rapa, to teach? They were not British. They were Tahitian."),
    "M": (84, "He said, the uttermost part of the earth. They're still singing there."),
    "N": (89, "So, where would your hole come out?"),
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
