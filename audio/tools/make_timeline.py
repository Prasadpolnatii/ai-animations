"""Make the cue timeline (chapters, Evidence Meter, scripture, quotes) from build_info.json.

usage: make_timeline.py SCRIPT_MD BUILD_INFO_JSON OUT_DIR [FPS]
"""
import json
import os
import sys
from difflib import SequenceMatcher

sys.path.insert(0, os.path.dirname(__file__))
from align import SECTIONS, SCRIPTURE, ANCIENT_QUOTE_STARTS, load_script, find_phrase, quote_spans, norm

SCRIPT, INFO, OUT = sys.argv[1:4]
FPS = int(sys.argv[4]) if len(sys.argv) > 4 else 30
info = json.load(open(INFO))
script = load_script(SCRIPT)
times = info["script_times"]
dur = info["duration_s"]
sec_ids = [s[0] for s in SECTIONS]


def tc(t):
    m, s = divmod(t, 60)
    return f"{int(m):02d}:{s:06.3f}"


def cue(t):
    return {"t": round(t, 3), "tc": tc(t), "frame": int(round(t * FPS))}


# ---------- chapters
first = {}
for i, w in enumerate(script):
    first.setdefault(w["sec"], i)
chapters = []
for si, (sid, title) in enumerate(SECTIONS):
    start = 0.0 if si == 0 else max(0.0, times[first[si]][0] - 0.25)
    chapters.append({"id": sid, "title": title, **cue(start)})
for k, ch in enumerate(chapters):
    end = chapters[k + 1]["t"] if k + 1 < len(chapters) else dur
    ch["end"] = cue(end)
    ch["duration_s"] = round(end - ch["t"], 3)

# ---------- Evidence Meter pop-ups
meters = []
toks = [w["tok"] for w in script]
for i in range(len(toks) - 1):
    if toks[i] == "evidence" and toks[i + 1] == "meter":
        sid = sec_ids[script[i]["sec"]]
        window = range(i + 2, min(i + 16, len(toks)))
        if sid == "ch04_hezekiah":
            g = next(j for j in window if toks[j] == "green")
            st = next(j for j in window if toks[j] == "strong")
            tun = next(j for j in window if toks[j].startswith("tunnel"))
            meters.append({"section": sid, "rating": "green", "label": "Hezekiah's seal",
                           "spoken_at": cue(times[i][0]), **cue(times[g][0])})
            meters.append({"section": sid, "rating": "yellow", "label": "Tunnel's link to Hezekiah (dating, not inscription)",
                           "spoken_at": cue(times[tun][0]), **cue(times[st][0])})
            continue
        j = next(j for j in window if toks[j] in ("green", "yellow"))
        m = {"section": sid, "rating": toks[j], "spoken_at": cue(times[i][0]), **cue(times[j][0])}
        if sid == "intro":   # the explainer: "Green means confirmed. Yellow means …"
            y = next(k for k in range(j, j + 30) if toks[k] == "yellow")
            m.update(kind="legend", legend=[{"rating": "green", "text": "Confirmed", **cue(times[j][0])},
                                            {"rating": "yellow", "text": "Solid — one detail debated", **cue(times[y][0])}])
        else:
            m["kind"] = "verdict"
        meters.append(m)

# ---------- scripture callouts (shown from the spoken reference to the end of its paragraph)
scripture = []
for sid, phrase, ref in SCRIPTURE:
    i = find_phrase(script, phrase, sec=sec_ids.index(sid))
    para = (script[i]["sec"], script[i]["para"])
    j = i
    while j + 1 < len(script) and (script[j + 1]["sec"], script[j + 1]["para"]) == para:
        j += 1
    s, e = times[i][0], times[j][1]
    e = min(max(e, s + 4.0), s + 14.0)
    # the KJV words the narrator quotes in that paragraph (shown on the card), if any
    import re
    para_text = re.sub(r"\[[^\]]*\]\s*", "", script[i]["text"])
    quoted = [q for q in re.findall(r'["“]([^"”]+)["”]', para_text) if len(q.split()) >= 5]
    item = {"section": sid, "ref": ref, "start": cue(s), "end": cue(e)}
    if quoted:
        item["text"] = quoted[0].strip()
    scripture.append(item)

# ---------- quote cues (all source quotes; fx flag only on the ancient ones)
fx_by_section_start = {(q["section"], round(q["start"], 2)) for q in info["quote_fx"]["spans"]}
ancient = {}
for label, phrase in ANCIENT_QUOTE_STARTS:
    ancient[find_phrase(script, phrase)] = label
quotes = []
for i0, i1 in quote_spans(script):
    label = next((lab for k, lab in ancient.items() if i0 <= k <= i1), "Wall Street Journal ad (1954)")
    quotes.append({"section": sec_ids[script[i0]["sec"]], "source": label,
                   "stone_room_fx": label != "Wall Street Journal ad (1954)",
                   "text": script[i0]["text"].split("] ")[-1].strip(),
                   "start": cue(times[i0][0]), "end": cue(times[i1][1])})

# ---------- audit: long runs of script words missing from / extra in the audio
a = toks
b = [norm(w["w"]) for w in info["asr_words"]]
sm = SequenceMatcher(None, a, b, autojunk=False)
audit = []
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op == "equal":
        continue
    if (i2 - i1) >= 4 or (j2 - j1) >= 4:
        audit.append({"op": op, "script": " ".join(a[i1:i2]), "audio_asr": " ".join(b[j1:j2]),
                      "at": cue(info["asr_words"][min(j1, len(b) - 1)]["s"])})

timeline = {"fps": FPS, "duration": cue(dur), "chapters": chapters, "evidence_meter": meters,
            "scripture": scripture, "quotes": quotes,
            "loudness": info.get("loudness"), "trim": info["trim"], "joins": info["joins"]}
os.makedirs(OUT, exist_ok=True)
json.dump(timeline, open(os.path.join(OUT, "timeline.json"), "w"), indent=1, ensure_ascii=False)
json.dump(audit, open(os.path.join(OUT, "audit_diff.json"), "w"), indent=1, ensure_ascii=False)
# word-level cue track (script tokens on the master clock) for cueing visuals inside scenes
words = [{"w": w["tok"], "s": sec_ids[w["sec"]], "p": w["para"], "t0": round(times[k][0], 3), "t1": round(times[k][1], 3)}
         for k, w in enumerate(script)]
json.dump(words, open(os.path.join(OUT, "words.json"), "w"), separators=(",", ":"))

# ---------- YouTube chapters + markdown cue sheet
yt = []
for ch in chapters:
    m, s = divmod(int(ch["t"]), 60)
    yt.append(f"{m}:{s:02d} {ch['title']}")
open(os.path.join(OUT, "youtube_chapters.txt"), "w").write("\n".join(yt) + "\n")

md = [f"# Cue sheet — master narration ({tc(dur)}, {FPS} fps)\n",
      "Times are from the stitched, loudness-normalised master WAV. `frame` = Remotion frame at the stated fps.\n",
      "## Chapters\n", "| Start | Frame | End | Chapter |", "|---|---|---|---|"]
md += [f"| {c['tc']} | {c['frame']} | {c['end']['tc']} | {c['title']} |" for c in chapters]
md += ["\n## Evidence Meter pop-ups\n", "| Time | Frame | Rating | Chapter | Note |", "|---|---|---|---|---|"]
md += [f"| {m['tc']} | {m['frame']} | {m['rating']} | {m['section']} | {m.get('label') or ('legend: green + yellow explainer' if m.get('kind') == 'legend' else '')} |" for m in meters]
md += ["\n## Scripture callouts\n", "| In | Out | Frames | Reference |", "|---|---|---|---|"]
md += [f"| {s['start']['tc']} | {s['end']['tc']} | {s['start']['frame']}–{s['end']['frame']} | {s['ref']} |" for s in scripture]
md += ["\n## Source quotes\n", "| In | Out | Frames | Source | Stone-room FX |", "|---|---|---|---|---|"]
md += [f"| {q['start']['tc']} | {q['end']['tc']} | {q['start']['frame']}–{q['end']['frame']} | {q['source']} | {'yes' if q['stone_room_fx'] else 'no (modern source)'} |" for q in quotes]
open(os.path.join(OUT, "cue_sheet.md"), "w").write("\n".join(md) + "\n")
print(f"chapters {len(chapters)}, meters {len(meters)}, scripture {len(scripture)}, quotes {len(quotes)}, audit flags {len(audit)}")
