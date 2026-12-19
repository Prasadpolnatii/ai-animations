"""Lay out the cold open on a timeline driven by the narration.

Reads public/vo/segments.json (durations) and writes src/data/timeline.json.
Re-run whenever the narration changes (e.g. the final ElevenLabs take): every
scene, sound effect and music cue re-times itself from this file.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
# Narration: the cold-open beats c0_01..c0_08 of the episode (public/vo/ep).
import soundfile as sf
by_id = {}
ep = json.loads((ROOT / "scripts/episode.json").read_text())
for i, b in enumerate(ep["chapters"][0]["beats"]):
    info = sf.info(ROOT / "public/vo/ep" / f"{b['id']}.wav")
    by_id[f"s{i + 1}"] = {"text": b["text"], "file": f"vo/ep/{b['id']}.wav", "beat": b["id"],
                          "durationSec": round(info.frames / info.samplerate, 3)}

# Pause (seconds) BEFORE each narration line. Pauses are part of the pacing:
# a beat of silence before a reveal is a hook in itself.
GAPS = {"s1": 1.4, "s2": 0.8, "s3": 0.5, "s4": 0.7, "s5": 0.7, "s6": 0.35, "s7": 0.6, "s8": 0.7}

t = 0.0
lines = []
for sid in ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"]:
    t += GAPS[sid]
    s = by_id[sid]
    lines.append({"id": sid, "beat": s["beat"], "text": s["text"], "file": s["file"], "start": round(t, 3), "duration": s["durationSec"]})
    t += s["durationSec"]

L = {l["id"]: l for l in lines}
end = lambda sid: L[sid]["start"] + L[sid]["duration"]
title_start = end("s8") + 1.1
total = title_start + 7.0

scenes = {
    "painting": [0.0, L["s2"]["start"] - 0.25],
    "empire": [L["s2"]["start"] - 0.25, L["s4"]["start"] - 0.2],
    "tacitus": [L["s4"]["start"] - 0.2, L["s5"]["start"] - 0.15],
    "galilee": [L["s5"]["start"] - 0.15, L["s7"]["start"] - 0.1],
    "terrain": [L["s7"]["start"] - 0.1, title_start - 0.5],
    "blackout": [title_start - 0.5, title_start],
    "title": [title_start, total],
}
out = {"fps": 30, "total": round(total, 3), "lines": lines,
       "scenes": {k: [round(a, 3), round(b, 3)] for k, (a, b) in scenes.items()}}
(ROOT / "src/data/timeline.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out["scenes"], indent=1), "total", out["total"])
