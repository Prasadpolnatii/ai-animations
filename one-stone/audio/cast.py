"""Casting: the narrator speaks every passage many times, and the calmest clear take is chosen. Nothing is slowed down afterwards.

    python audio/cast.py plan 20                       # the takes of audio/casting.json, shared out among 20 computers (JSON)
    python audio/cast.py draw OUT B1:85 B1:86 ...      # OUT/B1-85.npy (the picture of the speech), .wav, .json (words, pace)
    python audio/cast.py list OUT                      # all takes, the calmest first

The voice model hurries when a passage is long: above thirty words it speaks 20 letters a second inside the sentences, in all earlier
films of the channel it was 13 to 16. So a passage is two or three sentences that belong together, and there are many takes of each.
"""
import json
import os
import pathlib
import re
import sys
import time

import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
CASTING = pathlib.Path(os.environ.get("CASTING", HERE / "casting.json"))
ORDER = json.loads(CASTING.read_text()) if CASTING.exists() else {"passages": {}, "seeds": []}
letters = lambda w: len(re.sub(r"[^a-z0-9']", "", w.lower()))


def sentences(words):
    s = []
    for w in words:
        s.append(w)
        if re.search(r"[.?!]$", w[0]):
            yield s
            s = []
    if s:
        yield s


def pace(words):
    """Letters a second inside the sentences, the rests between them left out."""
    said = [(sum(letters(w[0]) for w in s), s[-1][2] - s[0][1]) for s in sentences(words)]
    return sum(a for a, _ in said) / max(0.1, sum(b for _, b in said))


def draw(out, jobs):
    import soundfile as sf
    import narrate

    out.mkdir(parents=True, exist_ok=True)
    model = narrate.voice()
    for job in jobs:
        key, seed = job.split(":")
        name, line, t0 = f"{key}-{seed}", ORDER["passages"][key], time.time()
        if (out / f"{name}.json").exists():
            continue
        manner = ORDER["soft"][int(seed) // 1000 - 1] if int(seed) >= 1000 else (0.55, 0.35)       # 85: the narrator as always; 1085, 2085 ...: softly
        said = line
        for a, b in (ORDER.get("say", {}).items() if int(seed) % 2 else ()):                       # every other take reads a hard name as it sounds
            said = said.replace(a, b)
        mel = narrate.draw(model, said, int(seed), *manner)
        wave, rate = narrate.sound(model, mel)
        np.save(out / f"{name}.npy", mel.astype(np.float16))
        sf.write(out / f"{name}.wav", wave, rate)
        found = narrate.heard(out / f"{name}.wav")
        words = narrate.words_of(line, found)
        (out / f"{name}.json").write_text(json.dumps({"name": name, "key": key, "ok": bool(words), "seconds": round(len(wave) / rate, 2), "pace": round(pace(words or found), 1), "words": words or found}))
        print(f"{name:8s} {len(wave) / rate:5.2f} s  {pace(words or found):4.1f} letters a second  {'ok' if words else 'CHECK ' + ' '.join(w[0] for w in found)}  ({time.time() - t0:.0f} s)", flush=True)


def main():
    mode = sys.argv[1]
    if mode == "plan":
        extra = ORDER.get("extra", {})                                                              # "extra": passages with seeds of their own (softly spoken)
        jobs = [f"{k}:{s}" for k, seeds in ORDER["cast"].items() for s in seeds] if ORDER.get("cast") else [f"{k}:{s}" for s in ORDER["seeds"] for k in ORDER["passages"] if k not in extra] + [f"{k}:{s}" for k, v in extra.items() for s in v]       # "cast": only these
        n = min(int(sys.argv[2]), len(jobs))
        print(json.dumps([{"n": f"{i:02d}", "takes": " ".join(jobs[i::n])} for i in range(n)]))
    elif mode == "draw":
        draw(pathlib.Path(sys.argv[2]), sys.argv[3:])
    else:
        takes = [json.loads(f.read_text()) for f in pathlib.Path(sys.argv[2]).glob("*.json")]
        for key in ORDER["passages"]:
            print(key, ORDER["passages"][key])
            for t in sorted((t for t in takes if t["key"] == key), key=lambda t: t["pace"]):
                print(f"   {t['name']:8s} {t['seconds']:5.2f} s  {t['pace']:4.1f}  {'' if t['ok'] else 'CHECK ' + ' '.join(w[0] for w in t['words'])}")


if __name__ == "__main__":
    main()
