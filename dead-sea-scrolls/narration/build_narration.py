"""Build the narration and derive the edit from it.

1. Speak every segment of narration/script.json in the channel's narrator voice:
   Chatterbox TTS 0.1.7 (open source, MIT), its built-in default voice with no
   reference clip, exaggeration 0.55, cfg 0.35 — the settings the channel used
   for its "Thomas (India)" video. Run locally on CPU.
2. Check every take with Whisper: the wording must match the script,
   otherwise re-take with another seed (the voice settings never change).
3. Word-align each take (Whisper word timestamps + sequence alignment), so
   every 2-4 word caption appears exactly when it is spoken.
4. Lay the takes on a timeline and write:
     public/narration.wav        48 kHz mono narration track
     cpp/timeline.gen.hpp        shot boundaries + cue times for C++ (picture & music)
     src/captions.gen.js         captions, quote card and shot times for the overlay

Usage (inside a venv with chatterbox-tts==0.1.7 + faster-whisper):
    python narration/build_narration.py [--exaggeration 0.55] [--cfg 0.35]
Takes are cached by text+seed, so re-running only re-speaks changed lines.
"""
import argparse, difflib, hashlib, json, os, re
import numpy as np
import soundfile as sf
import librosa

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR_OUT = 48000
SHOT_ORDER = ["THROW", "SHATTER", "GLOBE", "MAP", "CLIFFS", "CAVE", "SCROLL", "GAP", "VERSE", "AD", "OUTRO"]
NUM_WORDS = set("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand".split())


def norm_tokens(text):
    toks = re.findall(r"[a-z0-9$]+(?:[-'][a-z0-9]+)*", text.lower().replace(",", ""))
    out = []
    for t in toks:
        parts = t.split("-")
        out.extend(parts if all(p in NUM_WORDS for p in parts) else [t])
    return out


def expected_tokens(text):
    # tokens as counted in script.json (whitespace split, punctuation stripped)
    return [w for w in text.replace("...", " ").replace(",", " ").split()]


def wording_score(expected, heard):
    a = ["#" if (w in NUM_WORDS or any(c.isdigit() for c in w)) else w for w in norm_tokens(expected)]
    b = ["#" if (w in NUM_WORDS or any(c.isdigit() for c in w)) else w for w in norm_tokens(heard)]
    collapse = lambda xs: [x for i, x in enumerate(xs) if not (x == "#" and i and xs[i - 1] == "#")]
    return difflib.SequenceMatcher(None, collapse(a), collapse(b)).ratio()


def align(expected_text, words):
    """time (start) for every expected token, from whisper words via sequence alignment"""
    exp = expected_tokens(expected_text)
    e_norm = [norm_tokens(w)[0] if norm_tokens(w) else w.lower() for w in exp]
    w_norm = [(norm_tokens(w.word) or [w.word.strip().lower()])[0] for w in words]
    times = [None] * len(exp)
    sm = difflib.SequenceMatcher(None, e_norm, w_norm, autojunk=False)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = (words[blk.b + k].start, words[blk.b + k].end)
    # interpolate the gaps (numbers spoken as words, etc.)
    t0 = words[0].start if words else 0.0
    t1 = words[-1].end if words else 0.0
    known = [(i, t[0]) for i, t in enumerate(times) if t]
    if not known:
        return [t0 + (t1 - t0) * i / max(1, len(exp)) for i in range(len(exp))], t1
    starts = []
    for i in range(len(exp)):
        if times[i]:
            starts.append(times[i][0])
            continue
        prev = max([k for k in known if k[0] < i], default=(-1, t0), key=lambda k: k[0])
        nxt = min([k for k in known if k[0] > i], default=(len(exp), t1), key=lambda k: k[0])
        f = (i - prev[0]) / (nxt[0] - prev[0])
        starts.append(prev[1] + (nxt[1] - prev[1]) * f)
    return starts, t1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ref", default=None, help="optional reference clip; default: Chatterbox's built-in voice")
    ap.add_argument("--exaggeration", type=float, default=0.55)
    ap.add_argument("--cfg", type=float, default=0.35)
    ap.add_argument("--cache", default=os.path.join(ROOT, "narration", "takes"))
    ap.add_argument("--tries", type=int, default=4)
    args = ap.parse_args()
    os.makedirs(args.cache, exist_ok=True)
    script = json.load(open(os.path.join(ROOT, "narration", "script.json")))

    from faster_whisper import WhisperModel
    whisper = WhisperModel("base.en", device="cpu", compute_type="int8")
    tts = None

    takes = []
    for seg in script["segments"]:
        best = None
        for attempt in range(args.tries):
            seed = 1000 + attempt  # re-takes change only the seed, never the voice settings
            voice = os.path.getsize(args.ref) if args.ref else "builtin"
            key = hashlib.sha1(f"{seg['text']}|{seed}|{args.cfg}|{args.exaggeration}|{voice}".encode()).hexdigest()[:16]
            path = os.path.join(args.cache, f"{seg['id']}_{key}.wav")
            if not os.path.exists(path):
                if tts is None:
                    import torch
                    from chatterbox.tts import ChatterboxTTS
                    tts = ChatterboxTTS.from_pretrained(device="cpu")
                import torch, torchaudio
                torch.manual_seed(seed)
                kw = {"audio_prompt_path": args.ref} if args.ref else {}
                wav = tts.generate(seg["text"], exaggeration=args.exaggeration, cfg_weight=args.cfg, **kw)
                torchaudio.save(path, wav, tts.sr)
            y, sr = librosa.load(path, sr=SR_OUT, mono=True)
            y, _ = librosa.effects.trim(y, top_db=38)
            segs, _ = whisper.transcribe(path, word_timestamps=True, language="en")
            words = [w for s in segs for w in s.words]
            heard = " ".join(w.word.strip() for w in words)
            score = wording_score(seg["text"], heard)
            dur = len(y) / SR_OUT
            pace = len(expected_tokens(seg["text"])) / max(dur, 0.3)
            ok = score >= 0.85  # the channel voice keeps its natural pace; only wrong wording triggers a re-take
            cand = dict(path=path, y=y, words=words, heard=heard, score=score, pace=pace, seed=seed)
            print(f"[{seg['id']}] try {attempt}: score {score:.2f} pace {pace:.2f} w/s  \"{heard}\"", flush=True)
            if best is None or (ok, score) > (best["ok"], best["score"]):
                best = dict(cand, ok=ok)
            if ok:
                break
        # timing inside the take, relative to the trimmed start
        y_raw, _ = librosa.load(best["path"], sr=SR_OUT, mono=True)
        _, (i0, _) = librosa.effects.trim(y_raw, top_db=38)
        offset = i0 / SR_OUT
        starts, _ = align(seg["text"], best["words"])
        starts = [max(0.0, s - offset) for s in starts]
        takes.append(dict(seg=seg, y=best["y"], starts=starts, dur=len(best["y"]) / SR_OUT, heard=best["heard"], score=best["score"], pace=best["pace"]))

    # ---- lay out the timeline -------------------------------------------------
    t = 0.0
    for tk in takes:
        tk["t0"] = t + tk["seg"].get("gap", 0.4)
        t = tk["t0"] + tk["dur"]
    end = t + 2.6  # closing question on screen
    by_shot = {}
    for tk in takes:
        by_shot.setdefault(tk["seg"]["shot"], []).append(tk)
    seg = {tk["seg"]["id"]: tk for tk in takes}
    shatter = seg["imagine"]["t0"] + seg["imagine"]["dur"] + 0.12
    seg["shatter"]["t0"] = max(seg["shatter"]["t0"], shatter + 0.15)
    starts = {"THROW": 0.0, "SHATTER": shatter}
    for name in SHOT_ORDER[2:]:
        starts[name] = by_shot[name][0]["t0"] - 0.45
    # re-flow: later segments may have been pushed by the crash fix
    t = seg["shatter"]["t0"] + seg["shatter"]["dur"]
    for tk in takes[2:]:
        tk["t0"] = max(tk["t0"], t + tk["seg"].get("gap", 0.4))
        t = tk["t0"] + tk["dur"]
        if tk is by_shot[tk["seg"]["shot"]][0] and tk["seg"]["shot"] not in ("THROW", "SHATTER"):
            starts[tk["seg"]["shot"]] = tk["t0"] - 0.45
    end = t + 2.6
    shots = []
    for i, name in enumerate(SHOT_ORDER):
        s0 = starts[name]
        s1 = starts[SHOT_ORDER[i + 1]] if i + 1 < len(SHOT_ORDER) else end
        shots.append((name, round(s0, 3), round(s1, 3)))

    ev = {
        "STONE_RELEASE": 0.75,
        "SHATTER": shatter,
        "SLOWMO": 0.38,
        "LID_OPEN": seg["scrolls"]["t0"] - 0.85,
        "SCROLLS": seg["scrolls"]["t0"],
        "UNROLL_START": seg["isaiah"]["t0"] + 0.1,
        "UNROLL_END": seg["isaiah"]["t0"] + 4.0,
        "CRAZY": seg["older"]["t0"],
        "VERSE_GLOW": seg["verse"]["t0"] - 0.15,
        "AD_CIRCLE": seg["ad"]["t0"] + seg["ad"]["starts"][-4] if len(seg["ad"]["starts"]) >= 4 else seg["ad"]["t0"] + seg["ad"]["dur"] - 1.0,
        "QUOTE_START": seg["verse"]["t0"] - 0.2,
        "QUOTE_END": seg["verse"]["t0"] + seg["verse"]["dur"] + 0.7,
    }

    # ---- narration track --------------------------------------------------------
    track = np.zeros(int((end + 0.5) * SR_OUT), dtype=np.float32)
    for tk in takes:
        y = tk["y"] / (np.sqrt(np.mean(tk["y"] ** 2)) + 1e-9) * 0.09  # level-match the takes
        i0 = int(tk["t0"] * SR_OUT)
        track[i0:i0 + len(y)] += y[: len(track) - i0]
    track = np.clip(track / max(1e-6, np.abs(track).max()) * 0.89, -1, 1)
    sf.write(os.path.join(ROOT, "public", "narration.wav"), track, SR_OUT, subtype="PCM_16")

    # ---- captions ---------------------------------------------------------------
    caps = []
    for tk in takes:
        k = 0
        for text, n in tk["seg"]["chunks"]:
            caps.append([round(tk["t0"] + tk["starts"][k] - 0.06, 3), text])
            k += n
        caps.append([round(tk["t0"] + tk["dur"] + 0.25, 3), None])  # clear in the pause
    # drop the "clear" if the next caption follows almost immediately
    cleaned = []
    for i, c in enumerate(caps):
        if c[1] is None and i + 1 < len(caps) and caps[i + 1][0] - c[0] < 0.45:
            continue
        cleaned.append(c)
    t_q = end - 2.45
    cleaned += [[round(t_q, 3), "WHAT SHOULD WE"], [round(t_q + 0.8, 3), "UNCOVER [NEXT]?"], [round(end - 0.3, 3), None]]
    cleaned.sort(key=lambda c: c[0])

    js = ["// GENERATED by narration/build_narration.py — do not edit by hand.",
          "export const SHOT_TIMES = " + json.dumps({n: [a, b] for n, a, b in shots}) + ";",
          "export const CAPTIONS = " + json.dumps(cleaned, ensure_ascii=False) + ";",
          "export const QUOTE = " + json.dumps({"t0": round(ev["QUOTE_START"], 3), "t1": round(ev["QUOTE_END"], 3)}) + ";",
          "export const DURATION = " + f"{end:.3f};", ""]
    open(os.path.join(ROOT, "src", "captions.gen.js"), "w").write("\n".join(js))

    hpp = ["// GENERATED by narration/build_narration.py from the narration timing — do not edit.",
           "#pragma once", "namespace tl {", f"constexpr float DURATION = {end:.3f}f;"]
    for n, a, b in shots:
        hpp.append(f"constexpr float T_{n}_START = {a:.3f}f, T_{n}_END = {b:.3f}f;")
    for k, v in ev.items():
        hpp.append(f"constexpr float {k} = {v:.3f}f;")
    hpp.append("}  // namespace tl\n")
    open(os.path.join(ROOT, "cpp", "timeline.gen.hpp"), "w").write("\n".join(hpp))

    json.dump({"duration": end, "shots": shots, "events": ev,
               "takes": [{"id": tk["seg"]["id"], "t0": round(tk["t0"], 3), "dur": round(tk["dur"], 3), "pace": round(tk["pace"], 2),
                          "score": round(tk["score"], 2), "heard": tk["heard"]} for tk in takes]},
              open(os.path.join(ROOT, "narration", "timing.json"), "w"), indent=1)
    print(f"\nnarration: {sum(tk['dur'] for tk in takes):.1f}s speech, film {end:.1f}s")
    for n, a, b in shots:
        print(f"  {n:8s} {a:6.2f} – {b:6.2f}")


if __name__ == "__main__":
    main()
