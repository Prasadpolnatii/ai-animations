"""Lay the whole episode out on a timeline driven by the narration.

Reads scripts/episode.json + the beat audio (public/vo/ep/<beat>.wav) and writes
src/data/episode_timeline.json:
  { fps, chapters: [{ id, number, title, dur, card, beats: [{ id, file, start, dur }] }] }
Times are seconds, local to each chapter. Re-run after replacing the narration.

Pacing lives here: PAUSE_BEFORE adds silence before a beat (a beat of silence
before a reveal is a hook in itself); HOLD_AFTER lets a visual breathe.
"""
import json, pathlib
import soundfile as sf

ROOT = pathlib.Path(__file__).resolve().parent.parent
ep = json.loads((ROOT / "scripts/episode.json").read_text())

GAP = 0.55          # default breath between beats
CARD = 4.6          # chapter title card length (chapters 1-7)
TAIL = 1.4          # hold after the last beat of a chapter

# Cold open keeps its hand-tuned gaps (the old s1..s8 pacing).
PAUSE_BEFORE = {
    "c0_01": 1.4, "c0_02": 0.8, "c0_03": 0.5, "c0_04": 0.7, "c0_05": 0.7, "c0_06": 0.35, "c0_07": 0.6, "c0_08": 0.7,
    "c1_02": 0.4, "c1_04": 0.8, "c1_05": 1.0, "c1_06": 0.4, "c1_07": 1.0, "c1_09": 0.8, "c1_11": 0.9, "c1_12": 0.7,
    "c1_15": 0.9, "c1_17": 0.8, "c1_21": 1.0, "c1_22": 0.7,
    "c2_03": 0.8, "c2_05": 0.9, "c2_06": 0.6, "c2_09": 1.0, "c2_11": 1.0, "c2_14": 1.0, "c2_15": 0.9, "c2_16": 1.1,
    "c3_04": 0.8, "c3_06": 0.9, "c3_07": 0.9, "c3_08": 1.2, "c3_09": 0.8, "c3_11": 0.9, "c3_13": 1.0, "c3_14": 2.4, "c3_15": 1.6,
    "c4_03": 0.9, "c4_07": 0.9, "c4_09": 0.9, "c4_10": 1.0, "c4_12": 1.0, "c4_13": 1.0, "c4_14": 0.4, "c4_15": 0.9,
    "c4_16": 0.9, "c4_18": 0.9, "c4_19": 1.2,
    "c5_02": 0.5, "c5_03": 0.8, "c5_05": 0.8, "c5_06": 1.0, "c5_07": 1.0, "c5_08": 1.4, "c5_09": 1.0, "c5_10": 0.9,
    "c5_11": 1.0, "c5_12": 1.0, "c5_13": 1.0, "c5_15": 0.9, "c5_16": 1.0, "c5_17": 1.0, "c5_18": 0.8, "c5_20": 1.0,
    "c5_23": 1.0, "c5_24": 1.6, "c5_25": 1.2, "c5_26": 1.4, "c5_27": 1.4, "c5_28": 1.0,
    "c6_02": 0.9, "c6_04": 0.9, "c6_05": 1.0, "c6_08": 1.0, "c6_10": 1.0, "c6_11": 1.0, "c6_12": 0.8, "c6_13": 1.0,
    "c6_14": 1.6, "c6_15": 1.6, "c6_16": 1.4,
    "c7_02": 1.0, "c7_03": 0.9, "c7_05": 0.8, "c7_07": 1.0, "c7_08": 1.4, "c7_09": 1.2, "c7_10": 1.0, "c7_11": 1.0,
    "c7_12": 1.0, "c7_13": 1.2, "c7_14": 1.0, "c7_15": 1.2, "c7_16": 2.0,
}
# Extra visual breathing room after a beat (music swells, 3D move completes).
HOLD_AFTER = {"c1_04": 0.6, "c1_09": 1.0, "c2_08": 0.6, "c3_07": 1.2, "c3_13": 0.4, "c5_09": 0.8, "c5_26": 0.6, "c6_14": 0.8}
END_CARD = 8.0      # final chapter: end card after the last line

out = {"fps": 30, "chapters": []}
for ch in ep["chapters"]:
    t = 0.0 if ch["number"] == 0 else CARD
    beats = []
    for b in ch["beats"]:
        t += PAUSE_BEFORE.get(b["id"], GAP)
        info = sf.info(ROOT / "public/vo/ep" / f"{b['id']}.wav")
        dur = round(info.frames / info.samplerate, 3)
        beats.append({"id": b["id"], "file": f"vo/ep/{b['id']}.wav", "start": round(t, 3), "dur": dur})
        t += dur + HOLD_AFTER.get(b["id"], 0)
    t += END_CARD if ch["id"] == "c7" else TAIL
    out["chapters"].append({"id": ch["id"], "number": ch["number"], "title": ch["title"],
                            "dur": round(t, 3), "card": 0 if ch["number"] == 0 else CARD, "beats": beats})

(ROOT / "src/data/episode_timeline.json").write_text(json.dumps(out, indent=1))
total = sum(c["dur"] for c in out["chapters"])
for c in out["chapters"]:
    print(f"{c['id']} {c['title']:<24} {c['dur']/60:5.2f} min")
print(f"speech-driven total {total/60:.2f} min (+ cold-open title sequence)")
