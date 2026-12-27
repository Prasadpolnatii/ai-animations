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

# scene: the takes he is told with (":8" = only the first eight words, ":12-" = all from the twelfth on), and how long he rests after a sentence, in seconds (his own rest, if that is longer)
STORY = {
    # the end of the film and its beginning are one breath: the film runs in a circle
    "A": (["A1-112", "A4-160"], {"subscribe.": .60, "wall.": .45, "it.": .40}),
    "B": (["B1-104", "B4-105", "B5-101", "B3-89"], {"Babylon.": 1.05, "temple.": .60, "wall.": .55, "them.": .45, "shaking.": .90, "kingdom.": .60, "Third?": .55}),
    "C": (["C4-125", "C5-147", "C2-114", "C3-101"], {"Bible.": 1.05, "clay.": .60, "son.": .50, "desert.": .60, "first.": .45, "second.": .45}),
    "D": (["D1-86:8", "D4-211", "D2-116"], {"writing?": .45, "it.": .65, "Counted.": .45, "Weighed.": .45, "Divided.": .75, "light.": .60}),
    "E": (["E2-215", "E3-204"], {"room.": .50, "says.": .60, "fell.": .55}),
}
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


SAME = {"2,000": "two thousand", "1,000": "a thousand", "10": "ten", "4": "four", "wade": "weighed", "weighed": "weighed"}          # he says it so, speech-to-text writes it so


def words_of(line, found):
    """The words as they are written, with the times at which they were heard. None if he said something else."""
    heard_, flat = [], []
    for w in found:                                                                  # "2" and ",000" are one word
        if heard_ and w[0].startswith(","):
            heard_[-1] = [heard_[-1][0] + w[0], heard_[-1][1], w[2]]
        else:
            heard_.append(list(w))
    for w, a, b in heard_:
        said = SAME.get(w.lower().strip(".,?! "), "").split() or [w]
        n, at = sum(map(len, said)), a
        for q in said:
            flat.append([q, round(at, 3), round(at + (b - a) * len(q) / n, 3)])
            at += (b - a) * len(q) / n
    said = line.replace("...", ".").split()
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


def part(name, span=""):
    """A chosen take: its spectrogram and its words, or some of them: "D1-86:8" the first eight, "E1-96:12-" all from the twelfth on."""
    words = json.loads((TAKES / "parts" / f"{name}.json").read_text())["words"]
    a, _, b = span.rpartition("-") if "-" in span else ("", "", span)
    a, b = int(a or 0), int(b) if b else len(words)
    return edges(np.load(TAKES / "parts" / f"{name}.npy").astype("f"), words[a:b], words[a - 1][2] if a else 0.0, words[b][1] if b < len(words) else 1e9)


def join(parts, waits):
    """The passages of one scene, equally loud, with a rest of true quiet between them."""
    level = lambda m: np.median(np.sort(np.log(np.exp(m).mean(0) + 1e-9))[-m.shape[1] // 2 :])
    middle = np.mean([level(m) for m, _ in parts])
    out, words = [], []
    for m, w in parts:
        if out:
            n = round(waits[words[-1][0]] * FPS)
            quiet = np.stack([x[:, np.argsort(x.mean(0))[:4]].mean(1) for x, _ in parts], 1).min(1)
            gap = np.repeat(quiet[:, None], n, 1)
            ramp = np.linspace(0, 1, 5)[1:-1]
            gap[:, :3] = out[-1][:, -1:] * (1 - ramp) + gap[:, :3] * ramp
            gap[:, -3:] = m[:, :1] * ramp + gap[:, -3:] * (1 - ramp)
            out.append(gap)
        at = sum(x.shape[1] for x in out) / FPS
        out.append(m + (middle - level(m)))
        words += [[t, round(a + at, 3), round(b + at, 3)] for t, a, b in w]
    return np.concatenate(out, 1), words


def rest(mel, words, waits):
    """Lengthens the rests inside a passage where he hardly breathes. Returns the spectrogram, and when each word is spoken now."""
    n = mel.shape[1]
    loud = np.log(np.exp(mel).mean(0) + 1e-9)
    loud = np.convolve(np.pad(loud, 1, mode="edge"), np.ones(3) / 3, "valid")
    top = np.percentile(loud, 90)
    hush = mel[:, np.argsort(loud)[: max(3, n // 60)]].mean(1)
    mel = mel.copy()
    pace = np.ones(n)                                                              # how many columns each one becomes: one, except in the quiet
    for i, (w, _, end) in enumerate(words[:-1]):
        want = waits.get(w, 0)
        if not want:
            continue
        a, b = int((end - .16) * FPS), int((words[i + 1][1] + .16) * FPS)            # the pause is somewhere between these two words
        a, b = max(0, a), min(n, b)
        low = loud[a:b].min()
        still = np.flatnonzero(loud[a:b] < max(low + 1.1, top - 6.5)) + a
        k = a + int(loud[a:b].argmin())
        if low > top - 4.4:                                                          # he did not stop here: a pause would sound like a cut
            print(f"      {w:12s} flows on   (quietest {low - top:.1f})")
            continue
        lo = hi = k
        while lo - 1 in still: lo -= 1
        while hi + 1 in still: hi += 1
        span = hi - lo + 1
        core = slice(lo + (1 if span > 4 else 0), hi + 1 - (1 if span > 4 else 0))
        if span / FPS < want:
            ramp = np.minimum(1, np.minimum(np.arange(core.stop - core.start) + 1, np.arange(core.stop - core.start, 0, -1)) / 2.5)
            mel[:, core] = mel[:, core] * (1 - ramp) + hush[:, None] * ramp          # the quiet between two sentences is truly quiet
            pace[core] = max(1.0, (want * FPS - (span - (core.stop - core.start))) / (core.stop - core.start))
        print(f"      {w:12s} rest {span / FPS:.2f} -> {max(want, span / FPS):.2f} s   (quietest {low - top:.1f})")
    at = np.r_[0, np.cumsum(pace)]
    new = np.arange(int(at[-1])) + .5
    old = np.interp(new, at, np.arange(n + 1)) - .5
    i = np.clip(np.floor(old).astype(int), 0, n - 2)
    f = np.clip(old - i, 0, 1)
    moved = [[w, round(float(np.interp(a * FPS, np.arange(n + 1), at)) / FPS, 3), round(float(np.interp(b * FPS, np.arange(n + 1), at)) / FPS, 3)] for w, a, b in words]
    return mel[:, i] * (1 - f) + mel[:, i + 1] * f, moved


def main():
    import soundfile as sf

    model = voice()
    for key in sys.argv[1:] or list(STORY):
        names, waits = STORY[key]
        parts = [part(*n.split(":")) for n in names]
        mel, words = rest(*join(parts, waits), waits)
        wave, rate = sound(model, mel)
        (TAKES / f"{key}-told.json").write_text(json.dumps(words))
        wave = model.watermarker.apply_watermark(wave, sample_rate=rate)
        sf.write(TAKES / f"{key}.wav", wave, rate)
        print(key, f"{len(wave) / rate:.2f} s", flush=True)


if __name__ == "__main__":
    main()
