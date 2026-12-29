"""The narrator: takes of ElevenLabs "Magellan" (eleven_v4), cut in his own silences and laid on the clock of the film. Nothing is stretched, only rests grow or shrink.

    python3 audio/voice.py audio/takes/magellan-1.mp3 [another take ...]      -> audio/takes/words.json, public/audio/voice.wav

Every take holds the whole text of audio/narration.py and, at its end, once more "this town does not exist": that one stands at the start of the film, so that
the end runs into the beginning in one breath. With several takes every line comes from the take in which it is understood best and flows best.
Needs faster-whisper (small.en) for the times of the words, unless NAME.mp3.eleven.json holds the ones ElevenLabs gave: [[word, from, to, 1], ...].

    python3 audio/voice.py --upto set audio/takes/magellan-part-1.mp3      a take that ends before the line "set": from there on the estimated times stay
"""
import difflib, json, pathlib, re, subprocess, sys
import numpy as np, soundfile as sf
from narration import HERE, LINES

SR, BAR, PAD, FIRST = 48000, 2.5, .030, .20
SAY = {"o": "oh", "g": "gee", "l": "el", "e": "ee", "a": "ay", "1930": "nineteenthirty", "2014": "twentyfourteen", "agloe": "aglow", "hundred": "hundred"}
bare = lambda w: re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))


def read(name):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(name), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout; return np.frombuffer(raw, np.float32).astype(np.float64)


def heard(name):
    f = pathlib.Path(str(name) + ".eleven.json")
    if f.exists(): return json.loads(f.read_text())
    f = pathlib.Path(str(name) + ".heard.json")
    if not f.exists():
        from faster_whisper import WhisperModel
        s, _ = WhisperModel("small.en", device="cpu", compute_type="int8").transcribe(str(name), word_timestamps=True, beam_size=5, initial_prompt="Agloe. O, G, L. E, A. Agloe, New York.", condition_on_previous_text=False)
        f.write_text(json.dumps([[w.word.strip(), round(w.start, 3), round(w.end, 3), round(w.probability, 3)] for q in s for w in q.words]))
    return json.loads(f.read_text())


def match(want, got):
    """For every expected word the times of what was heard: the cheapest way through both lists; one word may have been heard as several."""
    sound = lambda w: SAY.get(w, w); n, m = len(want), len(got); C = np.full((n + 1, m + 1), 1e9); C[0, :] = np.arange(m + 1) * .8; C[:, 0] = np.arange(n + 1) * 1.0; B = {}
    dist = lambda a, b: 1 - difflib.SequenceMatcher(None, a, b).ratio()
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            o = [(C[i - 1, j] + 1, (1, 0)), (C[i, j - 1] + .8, (0, 1))]
            for k in (1, 2, 3):
                if j >= k: h = "".join(bare(g[0]) for g in got[j - k : j]); o.append((C[i - 1, j - k] + min(dist(bare(want[i - 1]), h), dist(sound(bare(want[i - 1])), h)) * 1.6 + .02 * (k - 1), (1, k)))
            C[i, j], B[i, j] = min(o)
    out, i, j = [None] * n, n, m
    while i > 0:
        a, k = B.get((i, j), (1, 0))
        if a and k: out[i - 1] = [got[j - k][1], got[j - 1][2]]
        i, j = i - a, j - k
    known = [i for i, x in enumerate(out) if x]
    for i, x in enumerate(out):                                        # a word that was not heard lies between its neighbours
        if not x: p = max([k for k in known if k < i], default=None); q = min([k for k in known if k > i], default=None); a = out[p][1] if p is not None else 0; b = out[q][0] if q is not None else a + .3; g = (q or i + 1) - (p if p is not None else i - 1); out[i] = [a + (b - a) * (i - (p if p is not None else i - 1) - .9) / g, a + (b - a) * (i - (p if p is not None else i - 1)) / g]
    return out, C[n, m] / n


def quiet(x):
    """Loudness every 5 ms, in dB below the loudest speech."""
    h = SR // 200; e = np.sqrt(np.convolve(x**2, np.ones(4 * h) / (4 * h), "same")[::h] + 1e-14); return 20 * np.log10(e / np.percentile(e, 98))


def edges(db, a, b, low=-34):
    """Move the ends of a line outward to where his voice really begins and ends, but not into the neighbour."""
    i, j = int(a * 200), int(b * 200); i0, j0 = i, j
    while i > 0 and i0 - i < 40 and db[i - 1] > low: i -= 1
    while i < j and db[i] < low - 4: i += 1
    while j < len(db) - 1 and j - j0 < 90 and db[j + 1] > low: j += 1
    return i / 200, j / 200


def part(key, name):
    """Only the lines before `key` have been recorded: they are laid so that this line begins where it did."""
    f = HERE / "takes" / "words.json"; old = json.loads(f.read_text()); names = [k for k, _, _ in LINES]; text = [(k, t.split(), r) for k, t, r in LINES[: names.index(key)]]; x = read(name); T, bad = match([w for _, W, _ in text for w in W], heard(name)); db = quiet(x); L, i = {}, 0
    for k, W, _ in text:
        t = [list(q) for q in T[i : i + len(W)]]; i += len(W); a, b = edges(db, t[0][0], t[-1][1]); t[0][0], t[-1][1] = a, b; L[k] = t
    lines = [L[k] for k, _, _ in text]; gaps = [q[0][0] - p[-1][1] for p, q in zip(lines, lines[1:])]; room = old["lines"][key][0][1] - .26 - FIRST - sum(q[-1][1] - q[0][0] for q in lines); ease = room / sum(gaps); print(f"misfit {bad:.3f}; his rests {[round(g, 2) for g in gaps]} x {ease:.2f}"); assert .6 < ease < 1.5
    out, t, n = np.zeros(round(old["end"] * SR)), FIRST, int(PAD * SR); fade = .5 - .5 * np.cos(np.linspace(0, np.pi, n))
    for j, (k, W, _) in enumerate(text):
        q = L[k]; a, b = q[0][0], q[-1][1]; y = x[max(0, int((a - PAD) * SR)) : int((b + PAD) * SR)].copy(); y[:n] *= fade; y[-n:] *= fade[::-1]; at = int((t - PAD) * SR); out[at : at + len(y)] += y; old["lines"][k] = [[w, round(t + p - a, 3), round(t + r - a, 3)] for w, (p, r) in zip(W, q)]; t += b - a + (gaps[j] * ease if j < len(gaps) else 0)
    level = np.sqrt(np.mean(out[np.abs(out) > 1e-4] ** 2)); out *= 10 ** (-21.5 / 20) / level; g = HERE.parent / "public" / "audio"; g.mkdir(exist_ok=True); sf.write(g / "voice.wav", out.astype(np.float32), SR, subtype="FLOAT"); old["source"] = f"{pathlib.Path(name).name} up to {key}, then an estimate"; f.write_text(json.dumps(old, ensure_ascii=False) + "\n"); print("  ".join(f"{k} {old['lines'][k][0][1]:.2f}" for k, _, _ in text), "ends", round(t, 2), "peak", round(float(np.abs(out).max()), 2))


def main():
    if sys.argv[1] == "--upto": return part(sys.argv[2], sys.argv[3])
    text = [(k, t.split(), r) for k, t, r in LINES]; want = [w for _, W, _ in text for w in W] + "This town does not exist.".split(); takes = []
    for f in sys.argv[1:]:
        x = read(f); T, bad = match(want, heard(f)); db = quiet(x); L, i = {}, 0
        for k, W, _ in text + [("again", "This town does not exist.".split(), 0)]:
            t = [list(q) for q in T[i : i + len(W)]]; i += len(W); a, b = edges(db, t[0][0], t[-1][1]); t[0][0], t[-1][1] = a, b; L[k] = (t, float(np.mean(db[int(a * 200) : int(b * 200) + 1])))
        takes.append((f, x, L)); print(f"{f}: {len(x) / SR:.1f} s, mean misfit {bad:.3f}")
    pick = {}
    for k, W, _ in text:                                               # the first take is the one that was chosen; a later one is only used for lines that are named: magellan-2.mp3:buyer,never
        pick[k] = 0
    for n, f in enumerate(sys.argv[1:]):
        only = pathlib.Path(str(f) + ".lines"); [pick.__setitem__(k, n) for k in (only.read_text().split() if only.exists() else [])]
    line = lambda k: takes[pick[k]][2]["again" if k == "exist" else k][0]; long = {k: line(k)[-1][1] - line(k)[0][0] for k, _, _ in text}
    rests = {k: r for k, _, r in LINES}; speech, rest = FIRST + sum(long.values()), sum(rests.values()); bars = round((speech + rest * .92) / BAR); end = bars * BAR; ease = (end - speech) / rest
    print(f"speech {speech:.2f} s, rests {rest:.2f} s x {ease:.2f} -> {end} s, {bars} bars"); assert .55 < ease < 1.6
    out, words, t, n = np.zeros(round(end * SR)), {}, FIRST, int(PAD * SR); fade = .5 - .5 * np.cos(np.linspace(0, np.pi, n))
    for k, W, _ in text:
        q = line(k); a, b = q[0][0], q[-1][1]; x = takes[pick[k]][1]; y = x[max(0, int((a - PAD) * SR)) : int((b + PAD) * SR)].copy(); y[:n] *= fade; y[-n:] *= fade[::-1]; at = int((t - PAD) * SR); idx = (at + np.arange(len(y))) % len(out); out[idx] += y
        words[k] = [[w, round(t + p - a, 3), round(t + r - a, 3)] for w, (p, r) in zip(W, q)]; t += b - a + rests[k] * ease
    level = np.sqrt(np.mean(out[np.abs(out) > 1e-4] ** 2)); out *= 10 ** (-21.5 / 20) / level; f = HERE.parent / "public" / "audio"; f.mkdir(exist_ok=True); sf.write(f / "voice.wav", out.astype(np.float32), SR, subtype="FLOAT")
    (HERE / "takes" / "words.json").write_text(json.dumps({"source": " ".join(pathlib.Path(x).name for x in sys.argv[1:]), "end": end, "lines": words}, ensure_ascii=False) + "\n"); print("peak", round(float(np.abs(out).max()), 3))


if __name__ == "__main__":
    main()
