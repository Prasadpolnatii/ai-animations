"""The narrator: the channel's own voice (Chatterbox's built-in one, exaggeration 0.55, cfg 0.35), at his own speed.

    pip install chatterbox-tts==0.1.7 torch==2.6.0 torchaudio==2.6.0 faster-whisper soundfile     # Python 3.11
    python audio/cast.py draw audio/takes/parts B1:85 ...     # the model speaks a passage; many takes, the best is chosen (cast.py)
    python audio/narrate.py [ID ...]                          # the chosen takes become the story -> audio/takes/ID.wav

He is never drawn out or hurried: every word keeps the speed at which it was spoken. (An earlier version of this film made him 1.3 times
slower. It sounded like a film in slow motion, and a listener noticed at once.) The passages of a scene are laid together in the picture
of the speech, the mel spectrogram, 50 columns a second, with real rests between them, and go through the vocoder in one piece: the
sound of the room never stops, and nothing is cut.
"""
import json
import pathlib
import re
import sys

import numpy as np

TAKES = pathlib.Path(__file__).resolve().parent / "takes"
FPS = 50                                      # columns of the mel spectrogram in a second

plain = lambda s: re.sub(r"[^a-z0-9' ]", " ", s.lower().replace("-", " ")).split()


def voice():
    from chatterbox.tts import ChatterboxTTS
    return ChatterboxTTS.from_pretrained(device="cpu")


def sound(model, mel):
    """The vocoder: from the picture of the speech to the speech."""
    import torch
    with torch.inference_mode():
        wave, _ = model.s3gen.hift_inference(torch.from_numpy(mel.astype("f"))[None], None)
        wave[:, : len(model.s3gen.trim_fade)] *= model.s3gen.trim_fade
    return wave.squeeze(0).cpu().numpy(), model.sr


def draw(model, text, seed, exaggeration=0.55, cfg=0.35):
    import torch
    import torch.nn.functional as F
    from chatterbox.models.s3tokenizer import drop_invalid_tokens
    from chatterbox.tts import punc_norm

    torch.manual_seed(seed)
    conds = model.conds.t3
    conds.emotion_adv = exaggeration * torch.ones(1, 1, 1)
    t3 = model.t3
    ids = model.tokenizer.text_to_tokens(punc_norm(text)).to("cpu")
    ids = F.pad(F.pad(torch.cat([ids, ids], 0), (1, 0), value=t3.hp.start_text_token), (0, 1), value=t3.hp.stop_text_token)
    with torch.inference_mode():
        tokens = t3.inference(t3_cond=conds, text_tokens=ids, max_new_tokens=1000, temperature=0.8, cfg_weight=cfg, repetition_penalty=1.2, min_p=0.05, top_p=1.0)[0]
        tokens = drop_invalid_tokens(tokens)
        mel = model.s3gen.flow_inference(tokens[tokens < 6561], ref_dict=model.conds.gen, finalize=True).to(dtype=model.s3gen.dtype)
    return mel[0].cpu().numpy()


def settle(words, x, rate, quiet=-44.0, least=0.05):
    """Speech-to-text puts the end of a word too early now and then: every real silence is measured, and the words beside it are moved to where the
    sound truly stops and starts."""
    if len(words) < 2:
        return words
    hop = int(0.005 * rate); level = 20 * np.log10(np.sqrt(np.convolve(x**2, np.ones(4 * hop) / (4 * hop), "same")[::hop]) + 1e-9); still = level < quiet; words = [list(w) for w in words]; runs, i = [], 0
    while i < len(still):
        j = i
        while j < len(still) and still[j]: j += 1
        if j > i and (j - i) * 0.005 >= least: runs.append((i * 0.005, j * 0.005))
        i = max(j, i + 1)
    for a, b in runs:
        if a < 0.02: words[0][1] = round(b, 3); continue
        if b > len(x) / rate - 0.03: words[-1][2] = round(a, 3); continue
        if a > words[-1][1] + 0.08: continue                       # the little stop before the last "k" or "t" belongs to the word
        k = min(range(len(words) - 1), key=lambda n: abs((words[n][2] + words[n + 1][1]) / 2 - (a + b) / 2)); edge = (words[k][2] + words[k + 1][1]) / 2
        if a - 0.35 < edge < b + 0.35 and b - a > 0.05: words[k][2], words[k + 1][1] = round(a, 3), round(b, 3)
    for w in words: w[2] = max(w[2], w[1] + 0.05)
    return words


def heard(path):
    """Each word with its start and end in seconds."""
    import soundfile as sf
    from faster_whisper import WhisperModel
    heard.model = getattr(heard, "model", None) or WhisperModel("small.en", device="cpu", compute_type="int8")
    parts, _ = heard.model.transcribe(str(path), language="en", word_timestamps=True, beam_size=5)
    wave, rate = sf.read(path)
    return settle([[w.word.strip(), round(w.start, 3), round(w.end, 3)] for p in parts for w in p.words], wave, rate)


# Numbers come back from speech-to-text as digits, and it writes "math" for "maths". The printed script is never changed.
SAME = {"1947": "nineteen forty-seven", "50": "fifty", "2600": "two thousand six hundred", "900": "nine hundred", "11": "eleven", "david": "david's", "4": "four", "qubits": "cubits", "6": "six", "centimeters": "centimeters", "nine-tenths": "nine tenths", "nine-tenth": "nine tenths", "bnegev": "the negev", "120": "a hundred and twenty", "2000": "two thousand", "1900": "nineteen hundred", "1000": "a thousand", "1,000": "a thousand", "1": "one", "2": "two", "3": "three", "9": "nine", "10ths": "tenths", "9/10": "nine tenths", "naftali": "naphtali", "naftalie": "naphtali", "naphthali": "naphtali", "nephtali": "naphtali", "naftaly": "naphtali", "manassa": "manasseh", "manasse": "manasseh", "manassah": "manasseh", "manasses": "manasseh", "menasseh": "manasseh", "ephram": "ephraim", "efraim": "ephraim", "ephriam": "ephraim", "efram": "ephraim", "zohar": "zoar", "zoer": "zoar", "zor": "zoar", "zour": "zoar", "gilliad": "gilead", "giliad": "gilead", "gillead": "gilead", "negeb": "negev", "neggev": "negev", "tabur": "tabor", "taber": "tabor", "tabore": "tabor", "neebo": "nebo", "nebo": "nebo", "gideon": "gilead"}
PAIRS = {("a", "hundred"): None}
NAMES = ("Nebo", "Tabor", "Naphtali", "Manasseh", "Ephraim", "Zoar", "Gilead", "Negev")                        # names speech-to-text does not know: whatever stands in their place is taken for them


def words_of(line, found):
    """The words as they are written, with the times at which they were heard. None if he said something else."""
    heard_, flat = [], []
    for w in found:                                                                  # "2" and ",000" are one word
        if heard_ and w[0].startswith(","):
            heard_[-1] = [heard_[-1][0] + w[0], heard_[-1][1], w[2]]
        elif heard_ and w[0].startswith("-"):                                        # "seventy" and "-six" too
            heard_[-1] = [heard_[-1][0] + w[0], heard_[-1][1], w[2]]
        else:
            heard_.append(list(w))
    for w, a, b in heard_:
        said = SAME.get(w.lower().replace(",", "").strip(".?!:; "), "").split() or [w]
        n, at = sum(map(len, said)), a
        for q in said:
            flat.append([q, round(at, 3), round(at + (b - a) * len(q) / n, 3)])
            at += (b - a) * len(q) / n
    for i in range(len(flat) - 2, -1, -1):
        both = PAIRS.get(tuple(plain(flat[i][0] + " " + flat[i + 1][0])))
        if both:
            flat[i:i + 2] = [[both, flat[i][1], flat[i + 1][2]]]
    said = line.split()
    for k, w in enumerate(said):                                                      # a name between two words that are right
        if w.strip(".,:;?!") in NAMES:
            before, after = [plain(q)[0] for q in said[:k]], [plain(q)[0] for q in said[k + 1:]]
            got = [(plain(q[0]) or ["-"])[0] for q in flat]
            if len(got) > len(before) + len(after) and got[:len(before)] == before and (not after or got[-len(after):] == after):
                rest_ = flat[len(before):len(flat) - len(after)]
                flat = flat[:len(before)] + [[w, rest_[0][1], rest_[-1][2]]] + flat[len(flat) - len(after):]
    if [p for w in flat for p in plain(w[0])] != plain(line) or len(flat) != len(said):
        return None
    return [[a, b[1], b[2]] for a, b in zip(said, flat)]


def edges(mel, words, before=0.0, after=1e9):
    """A take without the silence around it; its words count from its first sound. `before` and `after`: where the words end and begin that are not wanted."""
    loud = np.log(np.exp(mel).mean(0) + 1e-9)
    on = np.flatnonzero(loud > np.percentile(loud, 90) - 5.5)
    first, last = max(words[0][1] - .22, (before + words[0][1]) / 2), min(words[-1][2] + .28, (words[-1][2] + after) / 2)
    on = on[(on >= first * FPS) & (on <= last * FPS)]
    a, b = max(0, on[0] - 3), min(mel.shape[1], on[-1] + 6)
    return mel[:, a:b], [[w, round(max(x, a / FPS) - a / FPS, 3), round(min(y, b / FPS) - a / FPS, 3)] for w, x, y in words]


def rest(mel, words, waits):
    """Insert whole silent mel columns between sentences. Never resample a column of speech."""
    words = [list(w) for w in words]
    ends = [i for i,w in enumerate(words[:-1]) if w[0].endswith((".", "!", "?"))]
    assert len(ends) <= len(waits)
    loud = mel.mean(axis=0)
    quiet = mel[:, np.argsort(loud)[:4]].mean(axis=1, keepdims=True)
    for i, minimum in reversed(list(zip(ends, waits))):
        a,b = words[i][2], words[i+1][1]
        n = int(np.ceil((minimum - (b-a))*FPS - 1e-6))
        if n <= 0:
            continue
        lo,hi = int(np.ceil(a*FPS)), int(np.floor(b*FPS))
        if hi <= lo:
            raise ValueError(f"No usable pause after {words[i][0]}")
        at = lo + int(loud[lo:hi].argmin())
        gap = np.repeat(quiet, n, axis=1)
        ramp = np.minimum(1, np.minimum(np.arange(n)+1, np.arange(n,0,-1))/3)
        gap = ramp*gap + (1-ramp)*mel[:,at:at+1]
        mel = np.concatenate([mel[:,:at], gap, mel[:,at:]], axis=1).astype("f")
        for word in words[i+1:]:
            word[1:] = [round(t + n/FPS, 3) for t in word[1:]]
    return mel, words


def level_sentences(wave, sr, words):
    from cast import sentences
    points, gains = [], []
    for sentence in sentences(words):
        a,b = sentence[0][1], sentence[-1][2]
        rms = np.sqrt(np.mean(wave[round(sr*a):round(sr*b)]**2))
        points.extend([a,b])
        gains.extend([.075/rms]*2)
    wave = wave * np.interp(np.arange(len(wave))/sr, points, gains)
    return wave / max(1, np.max(abs(wave))/.98)


def main():
    import soundfile as sf
    from cast import ORDER
    chosen = json.loads((TAKES/"selected.json").read_text())
    model = voice()
    for key in sys.argv[1:] or ORDER["passages"]:
        name = chosen[key]
        data = json.loads((TAKES/"parts"/f"{name}.json").read_text())
        assert data["ok"] and data["key"] == key
        assert [w[0] for w in data["words"]] == ORDER["passages"][key].split()
        original = np.load(TAKES/"parts"/f"{name}.npy").astype("f")
        mel,words = rest(*edges(original,data["words"]), ORDER["rests"][key])
        wave, rate = sound(model, mel)
        wave = model.watermarker.apply_watermark(wave, sample_rate=rate)
        sf.write(TAKES/f"{key}.wav", level_sentences(wave,rate,words), rate)
        (TAKES/f"{key}-told.json").write_text(json.dumps(words)+"\n")
        print(key, name, f"{len(wave) / rate:.2f} s", flush=True)


if __name__ == "__main__":
    main()
