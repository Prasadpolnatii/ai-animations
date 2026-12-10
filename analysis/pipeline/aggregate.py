"""Merge transcript + visual + camera data into per-video timelines and a summary.

Usage: python3 -I aggregate.py <vis_dir> <trans_dir> <out_dir>
"""
import glob
import json
import os
import statistics as st
import sys

import numpy as np

vis_dir, tr_dir, out_dir = sys.argv[1:4]
os.makedirs(os.path.join(out_dir, "videos"), exist_ok=True)
summary = []
for p in sorted(glob.glob(os.path.join(vis_dir, "*.full.json"))):
    v = json.load(open(p))
    name = v["name"]
    tp = os.path.join(tr_dir, name + ".json")
    t = json.load(open(tp)) if os.path.exists(tp) else {"segments": [], "text": "", "language": None}
    words = [dict(w=w["word"].strip(), s=round(w["start"] * 1000), e=round(w["end"] * 1000))
             for sg in t["segments"] for w in sg.get("words", [])]
    dur_ms = v["duration_s"] * 1000
    speech_ms = sum(w["e"] - w["s"] for w in words)
    # speaking gaps between words >= 300ms = deliberate pauses
    pauses = [[a["e"], b["s"]] for a, b in zip(words, words[1:]) if b["s"] - a["e"] >= 300]
    first_word = words[0]["s"] if words else None
    hook_text = " ".join(w["w"] for w in words if w["s"] < 3000)
    end_text = " ".join(w["w"] for w in words if w["s"] > dur_ms - 6000)
    sentences = [sg["text"].strip() for sg in t["segments"]]
    q_count = sum(s.count("?") for s in sentences)
    # visual change events = camera move boundaries + popins + cuts
    ev = sorted(set([m["start_ms"] for m in v["camera"]["moves"]] + [e["ms"] for e in v["popins"]["events"]] +
                    [s["start_ms"] for s in v["shots"]]))
    gaps = np.diff(ev) if len(ev) > 1 else np.array([dur_ms])
    # how often a visual event lands within 150ms of a word onset (word-synced animation)
    wstarts = np.array([w["s"] for w in words]) if words else np.array([-1e9])
    sync_word = float(np.mean([np.min(np.abs(wstarts - e)) <= 150 for e in ev])) if ev else 0
    # music bed: loudness in pauses vs during speech
    arc = np.array(v["audio"]["loudness_arc_db_per_500ms"])
    rec = dict(
        name=name, duration_s=v["duration_s"], language=t.get("language"),
        words=len(words), wpm=round(len(words) / (dur_ms / 60000), 1) if words else 0,
        speech_ratio=round(speech_ms / dur_ms, 2),
        first_word_ms=first_word, pauses_300ms=len(pauses),
        hook_0_3s=hook_text, ending_last_6s=end_text, questions=q_count,
        hard_cuts=v["shots_count"] - 1, cuts_per_min=v["cuts_per_min"],
        camera_moves_per_min=v["camera"]["moves_per_min"], camera_share=v["camera"]["time_share"],
        hook_zoom_0_3s=v["camera"]["hook_zoom_0_3s"],
        popins=v["popins"]["count"], popins_per_min=v["popins"]["per_min"],
        popins_on_sfx=v["popins"]["on_audio_hit_100ms"],
        visual_events=len(ev), visual_event_gap_ms_median=int(np.median(gaps)),
        visual_event_gap_ms_p90=int(np.percentile(gaps, 90)),
        visual_events_on_word_150ms=round(sync_word, 2),
        audio=dict(tempo=v["audio"]["tempo_bpm"], onsets_per_s=v["audio"]["onsets_per_s"],
                   sfx_hits=len(v["audio"]["hits_ms"]), silence_gaps=len(v["audio"]["silence_gaps_ms"]),
                   loud_first3s_db=v["audio"]["loud_first3s_db"], loud_mean_db=round(float(arc.mean()), 1),
                   centroid_hz=v["audio"]["centroid_hz"]),
        visual=v["visual"],
        sync=v["sync"],
    )
    summary.append(rec)
    timeline = dict(meta=rec, words=words, pauses_ms=pauses, segments=[dict(s=round(sg["start"] * 1000), e=round(sg["end"] * 1000), text=sg["text"].strip()) for sg in t["segments"]],
                    shots=v["shots"], camera_moves=v["camera"]["moves"], popins=v["popins"]["events"],
                    sfx_hits_ms=v["audio"]["hits_ms"], silence_gaps_ms=v["audio"]["silence_gaps_ms"],
                    loudness_db_per_500ms=v["audio"]["loudness_arc_db_per_500ms"])
    json.dump(timeline, open(os.path.join(out_dir, "videos", name + ".json"), "w"), indent=1)

def agg(key, sub=None, rows=summary):
    vals = [(r[key][sub] if sub else r[key]) for r in rows]
    vals = [x for x in vals if isinstance(x, (int, float)) and x is not None]
    return dict(median=round(st.median(vals), 2), min=round(min(vals), 2), max=round(max(vals), 2)) if vals else None

core = [r for r in summary if r["duration_s"] > 40]
overall = {k: agg(k, rows=core) for k in ["duration_s", "wpm", "speech_ratio", "first_word_ms", "pauses_300ms", "hard_cuts",
                                           "camera_moves_per_min", "popins_per_min", "popins_on_sfx", "visual_event_gap_ms_median",
                                           "visual_event_gap_ms_p90", "visual_events_on_word_150ms", "hook_zoom_0_3s", "questions"]}
overall.update({f"audio.{k}": agg("audio", k, core) for k in ["tempo", "onsets_per_s", "sfx_hits", "loud_first3s_db", "loud_mean_db"]})
overall.update({f"camera_share.{k}": agg("camera_share", k, core) for k in ["zoom_in", "zoom_out", "pan", "hold"]})
json.dump(dict(core_videos=len(core), overall=overall, videos=summary), open(os.path.join(out_dir, "summary.json"), "w"), indent=1)
for r in summary:
    print(f'{r["name"]:12} {r["duration_s"]:6.1f}s wpm={r["wpm"]:5} first_word={r["first_word_ms"]} ev_gap={r["visual_event_gap_ms_median"]}ms '
          f'word_sync={r["visual_events_on_word_150ms"]} | {r["hook_0_3s"][:70]}')
print(json.dumps(overall, indent=0))
