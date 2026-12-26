"""Speak the script in the channel's own narrator voice (Chatterbox's built-in one), in long passages, so that one sentence flows into the next.

    pip install chatterbox-tts==0.1.7 torch==2.6.0 torchaudio==2.6.0 faster-whisper soundfile     # Python 3.11
    python audio/narrate.py draw [ID[:SEED] ...]     # the model speaks -> audio/takes/ID.npy (its picture of the speech) and ID-words.json
    python audio/narrate.py tell [ID ...]            # calmer, with real pauses -> audio/takes/ID.wav
    python audio/narrate.py mend C                   # one sentence of a told passage, spoken anew in another take of the same passage

The model speaks faster than a story should be told (3.5 words a second). So its picture of the speech (the mel spectrogram, 50 columns
a second) is drawn out before the vocoder turns it into sound, the way a person slows down: vowels and pauses grow, consonants
stay crisp. The voice and its melody stay the same, and nothing is cut: a passage is one breath from its first word to its last.
"""
import json
import pathlib
import re
import sys

import numpy as np

TAKES = pathlib.Path(__file__).resolve().parent / "takes"
SLOWER = 1.30                                 # how much longer the words themselves become
FPS = 50                                      # columns of the mel spectrogram in a second

# id: (seed, passage, how long he waits after each sentence or phrase that ends in one of . ? ! , in seconds; 0: as he does himself)
LINES = {
    # the end of the film and its beginning are one take: the film runs in a circle
    "A": (87, "Please like, share, and subscribe. And the next time somebody tells you, the writing is on the wall. Everybody says it. But what did it say?", {"subscribe.": .40, "you,": .43, "wall.": .54, "it.": .40}),
    "B": (88, "The last night of Babylon. A thousand guests drink from golden cups, stolen from God's temple. Then a hand appears, and writes four words on the wall. Nobody can read them. The king is shaking. Read this, he says, and you will be third in my kingdom. Third? Why not second?", {"Babylon.": .54, "cups,": .30, "temple.": .61, "appears,": .32, "wall.": .54, "them.": .43, "shaking.": .54, "kingdom.": .61, "Third?": .50}),
    "C": (87, "For two thousand years, nobody found this king outside the Bible. Then his name came out of the ground, written in clay. He was only the son. The real king, his father, spent ten years in the desert. So the father was first. The son was second. Third was all he could give.", {"years,": .30, "Bible.": .54, "ground,": .30, "clay.": .58, "son.": .54, "desert.": .61, "first.": .43, "second.": .47}),
    "D": (87, "And the writing? Only Daniel could read it. Counted. Counted. Weighed. Divided. God had weighed him, and he was too light. That same night, an army walked in, under the wall.", {"writing?": .43, "it.": .61, "Counted.": .43, "Weighed.": .43, "Divided.": .65, "him,": .30, "light.": .65, "night,": .30, "in,": .30}),
    "E": (87, "They found that room. White plaster walls, just as the Bible says. The wall fell. The words did not.", {"room.": .50, "walls,": .30, "says.": .61, "fell.": .54}),
}
# passage: (the other take, the first and the last word of the sentence that comes from it). C was first recorded with "...was far away in
# the desert", which is not true for that night: Nabonidus had come back some four years earlier.
MEND = {"C": ("C-87", 27, 37)}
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


def heard(path):
    """Each word with its start and end in seconds."""
    from faster_whisper import WhisperModel
    heard.model = getattr(heard, "model", None) or WhisperModel("small.en", device="cpu", compute_type="int8")
    parts, _ = heard.model.transcribe(str(path), language="en", word_timestamps=True, beam_size=5)
    return [[w.word.strip(), round(w.start, 3), round(w.end, 3)] for p in parts for w in p.words]


def words_of(line, found):
    """The words as they are written, with the times at which they were heard."""
    said = line.split()
    if [p for w in found for p in plain(w[0])] != plain(line) or len(found) != len(said):
        return None
    return [[a, b[1], b[2]] for a, b in zip(said, found)]


def shape(mel, words, waits, slower=SLOWER):
    """Draws the speech out in time. Returns the new spectrogram, and when each word is spoken now."""
    n = mel.shape[1]
    loud = np.log(np.exp(mel).mean(0) + 1e-9)
    loud = np.convolve(np.pad(loud, 1, mode="edge"), np.ones(3) / 3, "valid")
    top = np.percentile(loud, 90)
    change = np.r_[0, np.abs(np.diff(mel, axis=1)).mean(0)]
    change = np.convolve(np.pad(np.maximum(change, np.r_[change[1:], 0]), 1, mode="edge"), [.25, .5, .25], "valid")
    steady = np.clip(1.6 - change / np.median(change[loud > top - 3.5]), .25, 1.25)
    hush = mel[:, np.argsort(loud)[: max(3, n // 60)]].mean(1)
    mel = mel.copy()
    pace = 1 + (slower - 1) * steady / steady[loud > top - 3.5].mean()                 # how many new columns each old one becomes
    for i, (w, _, end) in enumerate(words[:-1]):
        want = waits.get(w, 0)
        if not want:
            continue
        a, b = int((end - .16) * FPS), int((words[i + 1][1] + .16) * FPS)                # the pause is somewhere between these two words
        a, b = max(0, a), min(n, b)
        low = loud[a:b].min()
        still = np.flatnonzero(loud[a:b] < max(low + 1.1, top - 6.5)) + a
        k = a + int(loud[a:b].argmin())
        if low > top - 4.4:                                                      # he did not stop here: a pause would sound like a cut
            print(f"      {w:12s} flows on   (quietest {low - top:.1f})")
            continue
        lo = hi = k
        while lo - 1 in still: lo -= 1
        while hi + 1 in still: hi += 1
        span = hi - lo + 1
        core = slice(lo + (1 if span > 4 else 0), hi + 1 - (1 if span > 4 else 0))
        ramp = np.minimum(1, np.minimum(np.arange(core.stop - core.start) + 1, np.arange(core.stop - core.start, 0, -1)) / 2.5)
        mel[:, core] = mel[:, core] * (1 - ramp) + hush[:, None] * ramp                  # the quiet between two sentences is truly quiet
        pace[core] = max(1.0, (want * FPS - (span - (core.stop - core.start))) / (core.stop - core.start))
        print(f"      {w:12s} pause {span / FPS:.2f} -> {want:.2f} s   (quietest {low - top:.1f})")
    at = np.r_[0, np.cumsum(pace)]
    new = np.arange(int(at[-1])) + .5
    old = np.interp(new, at, np.arange(n + 1)) - .5
    i = np.clip(np.floor(old).astype(int), 0, n - 2)
    f = np.clip(old - i, 0, 1)
    moved = [[w, round(float(np.interp(a * FPS, np.arange(n + 1), at)) / FPS, 3), round(float(np.interp(b * FPS, np.arange(n + 1), at)) / FPS, 3)] for w, a, b in words]
    return mel[:, i] * (1 - f) + mel[:, i + 1] * f, moved


def mend(key):
    """Puts the new sentence between the two pauses round the old one. Both end at the same moment, so everything after it stays where it was."""
    import soundfile as sf
    other, first, last = MEND[key]
    (x, rate), (y, _) = sf.read(TAKES / f"{key}.wav"), sf.read(TAKES / f"{other}.wav")
    old, new = (json.loads((TAKES / f"{k}-told.json").read_text()) for k in (key, other))
    level = lambda v: np.sqrt(np.convolve(v**2, np.ones(rate // 50) / (rate // 50), "same"))
    speech = lambda v: np.sqrt(np.mean(v[level(v) > .02] ** 2))
    def quiet(v, a, b):                                                                    # where the pause between two words really is quiet
        q = np.flatnonzero(level(v[int(a * rate): int(b * rate)]) < .0035) + int(a * rate)
        return q[0], q[-1]
    a, _ = quiet(x, old[first - 1][2], old[first][1]); _, b = quiet(x, old[last][2], old[last + 1][1])
    _, c = quiet(y, new[first - 1][2], new[first][1]); d, _ = quiet(y, new[last][2], new[last + 1][1])
    clip = y[c:d] * speech(x) / speech(y); fade = np.linspace(0, 1, rate // 100); clip[: len(fade)] *= fade; clip[-len(fade):] *= fade[::-1]
    shift = old[last][2] - new[last][2]; at = c + round(shift * rate)
    assert at > a and at + len(clip) < b, f"{key}: the new sentence does not fit between the pauses ({at - a}, {b - at - len(clip)})"
    x[a - len(fade): a] *= fade[::-1]; x[b: b + len(fade)] *= fade; x[a:b] = 0; x[at: at + len(clip)] = clip
    words = old[:first] + [[w, round(s + shift, 3), round(e + shift, 3)] for w, s, e in new[first: last + 1]] + old[last + 1:]
    sf.write(TAKES / f"{key}.wav", x, rate); (TAKES / f"{key}-told.json").write_text(json.dumps(words))
    print(key, " ".join(w for w, _, _ in words[first: last + 1]), f"| {old[last][2] - old[first][1]:.2f} s -> {new[last][2] - new[first][1]:.2f} s | pauses before {words[first][1] - words[first - 1][2]:.2f}, after {words[last + 1][1] - words[last][2]:.2f}")


def main():
    import soundfile as sf

    mode, ids = sys.argv[1], sys.argv[2:] or list(LINES)
    TAKES.mkdir(parents=True, exist_ok=True)
    if mode == "mend":
        for key in ids: mend(key)
        return
    model = voice()
    for key in ids:
        key, _, seed = key.partition(":")
        first, line, waits = LINES[key]
        name = f"{key}-{seed}" if seed else key
        if mode == "draw":
            mel = draw(model, line, int(seed or first))
            np.save(TAKES / f"{name}.npy", mel.astype(np.float16))
            wave, rate = sound(model, mel)
            sf.write(TAKES / f"{name}-fast.wav", wave, rate)
            found = heard(TAKES / f"{name}-fast.wav")
            words = words_of(line, found)
            print(name, f"{len(wave) / rate:.2f} s", "ok" if words else "CHECK " + " ".join(w[0] for w in found), flush=True)
            (TAKES / f"{name}-words.json").write_text(json.dumps(words or found))
        else:
            slow, words = shape(np.load(TAKES / f"{name}.npy").astype("f"), json.loads((TAKES / f"{name}-words.json").read_text()), waits)
            wave, rate = sound(model, slow)
            (TAKES / f"{name}-told.json").write_text(json.dumps(words))
            wave = model.watermarker.apply_watermark(wave, sample_rate=rate)
            sf.write(TAKES / f"{name}.wav", wave, rate)
            print(name, f"{len(wave) / rate:.2f} s, {len(line.split()) / (len(wave) / rate):.2f} words a second", flush=True)


if __name__ == "__main__":
    main()
