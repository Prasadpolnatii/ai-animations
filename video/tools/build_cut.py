"""Resolve a batch spec (tools/cuts/<id>.py) into a frame-exact cut: src/v2/cuts/<id>.json.

The spec is written in narration phrases, not seconds, so it never drifts from the voice:
  shot "at": "@phrase"  -> batch time just before the phrase is spoken (searched forward from the previous shot)
             "pause:N"  -> start of the Nth picture-only pause
  any prop value "@phrase" / "@phrase>"  -> batch seconds at the phrase's first word / after its last word
                 "#phrase" / "#phrase>"  -> MASTER seconds (for narration-synced text)
  props "text" + "m0"/"m1" on quote/verse shots -> per-token batch times ("toks"), matched to the spoken words
Also derives the SFX cue list from the shot kinds (plus manual extras) and the music mood sections.

usage (from video/): python3 tools/build_cut.py b1
"""
import json
import re
import runpy
import sys

ID = sys.argv[1]
SPEC = runpy.run_path(f"tools/cuts/{ID}.py")["SPEC"]
W = json.load(open("../audio/master/words.json"))
W = W["words"] if isinstance(W, dict) else W
norm = lambda s: re.sub(r"[^a-z0-9']", "", s.lower().replace("’", "'"))
WT = [norm(w["w"]) for w in W]
LEAD = 0.12

# ── timeline: pauses and narration segments laid end to end
t = 0.0
segments, pauses = [], []
for part in SPEC["parts"]:
    if "pause" in part:
        pauses.append([round(t, 3), round(t + part["pause"], 3)])
        t += part["pause"]
    else:
        m0, m1 = part["master"]
        segments.append({"master": [m0, m1], "at": round(t, 3)})
        t += m1 - m0
DUR = round(t + SPEC.get("tail", 1.5), 3)

def m2b(m):
    for s in segments:  # a time exactly on a boundary belongs to the segment that starts there
        a, b = s["master"]
        if a <= m < b:
            return round(s["at"] + (m - a), 3)
    for s in segments:
        a, b = s["master"]
        if a - 0.05 <= m <= b + 0.05:
            return round(s["at"] + (m - a), 3)
    raise ValueError(f"master time {m} outside every segment")

def find(phrase, after_m):
    toks = [norm(x) for x in phrase.split()]
    i0 = next(i for i, w in enumerate(W) if w["t0"] >= after_m - 0.01)
    for i in range(i0, len(W) - len(toks) + 1):
        if WT[i:i + len(toks)] == toks:
            return i, i + len(toks) - 1
    raise KeyError(f"phrase not found after {after_m:.2f}: '{phrase}'")

def resolve(v, after_m):
    if isinstance(v, str) and len(v) > 1 and v[0] in "@#":
        end = v.endswith(">")
        ph = v[1:-1] if end else v[1:]
        i, j = find(ph, after_m)
        m = W[j]["t1"] if end else W[i]["t0"]
        return round(m if v[0] == "#" else m2b(m), 3)
    if isinstance(v, dict):
        return {k: resolve(x, after_m) for k, x in v.items()}
    if isinstance(v, list):
        return [resolve(x, after_m) for x in v]
    return v

def token_times(text, m0, m1):
    """Display tokens of `text` -> batch time of the spoken word each one corresponds to."""
    spoken = [(i, WT[i]) for i, w in enumerate(W) if m0 - 0.01 <= w["t0"] < m1]
    disp = text.split(" ")
    out, k = [], 0
    for d in disp:
        key = norm(d.replace("-", " ").replace("—", " ").split(" ")[0]) if d else ""
        dn = norm(d.replace("-", ""))
        t_ = None
        for look in range(k, min(k + 4, len(spoken))):
            # a display token may span 1–3 spoken tokens (e.g. "Hadad-ezer" = "hadad" "ezer")
            for span in (1, 2, 3):
                cat = "".join(s for _, s in spoken[look:look + span])
                if dn and (cat == dn or (key and spoken[look][1] == key)):
                    t_ = W[spoken[look][0]]["t0"]
                    k = look + (span if cat == dn else 1)
                    break
            if t_ is not None:
                break
        out.append(t_)
    # fill unmatched tokens by interpolating between their matched neighbours
    known = [(i, x) for i, x in enumerate(out) if x is not None]
    if not known:
        return [round(m2b(m0 + (m1 - m0) * i / max(1, len(disp))), 3) for i in range(len(disp))]
    for i, x in enumerate(out):
        if x is None:
            prev = max([kn for kn in known if kn[0] < i], default=None, key=lambda kn: kn[0])
            nxt = min([kn for kn in known if kn[0] > i], default=None, key=lambda kn: kn[0])
            if prev and nxt:
                out[i] = prev[1] + (nxt[1] - prev[1]) * (i - prev[0]) / (nxt[0] - prev[0])
            elif prev:
                out[i] = prev[1] + 0.25 * (i - prev[0])
            else:
                out[i] = nxt[1] - 0.25 * (nxt[0] - i)
    return [round(m2b(min(max(x, segments[0]["master"][0]), segments[-1]["master"][1])), 3) for x in out]

# ── shots
shots = []
cursor_m = segments[0]["master"][0]
for n, sh in enumerate(SPEC["shots"]):
    at = sh["at"]
    if isinstance(at, str) and at.startswith("pause:"):
        t0 = pauses[int(at.split(":")[1])][0]
        after = cursor_m
    elif isinstance(at, dict) and "m" in at:  # exact master time (reused proof scenes keep their own timing)
        t0 = m2b(at["m"])
        cursor_m = at["m"]
        after = at["m"] - 1.0
    else:
        i, _ = find(at[1:], cursor_m)
        cursor_m = W[i]["t0"]
        t0 = round(m2b(W[i]["t0"]) - LEAD + sh.get("off", 0), 3)
        after = W[i]["t0"] - 1.0
    props = resolve({k: v for k, v in sh.items() if k not in ("at", "kind", "off")}, after)
    if "text" in props and "m0" in props and "m1" in props:
        props["toks"] = token_times(props["text"], props["m0"], props["m1"])
    for sub in ("left", "right"):
        if isinstance(props.get(sub), dict) and "m0" in props[sub]:
            props[sub]["toks"] = token_times(props[sub]["text"], props[sub]["m0"], props[sub]["m1"])
    shots.append({"id": f"{n:03d}_{sh['kind']}", "kind": sh["kind"], "t": t0, "props": props})
shots.sort(key=lambda s: s["t"])
backdrop = None
for s_ in shots:
    if s_["kind"] == "card":
        backdrop = s_["props"].get("backdrop", backdrop)
    elif backdrop and "backdrop" not in s_["props"]:
        s_["props"]["backdrop"] = backdrop
for i, s in enumerate(shots):
    s["end"] = shots[i + 1]["t"] if i + 1 < len(shots) else DUR
    if s["end"] - s["t"] < 0.6:
        print(f"WARNING very short shot {s['id']} {s['end'] - s['t']:.2f}s")

# split long still-image shots in two framings (keeps every shot under ~6.5 s)
SPLITTABLE = {"plate", "photo", "lino"}
out = []
for s in shots:
    d = s["end"] - s["t"]
    if s["kind"] in ("sverse", "equote", "list", "compare") and d > 8.0:
        # same page, second camera framing (the text keeps revealing word by word across the cut)
        mid = round(s["t"] + d / 2, 3)
        b = json.loads(json.dumps(s))
        b.update(id=s["id"] + "b", t=mid)
        b["props"]["second"] = True
        out += [dict(s, end=mid), b]
        continue
    if s["kind"] in SPLITTABLE and d > 7.0 and not s["props"].get("nosplit"):
        mid = round(s["t"] + d / 2, 3)
        a = dict(s, end=mid)
        b = json.loads(json.dumps(s))
        b.update(id=s["id"] + "b", t=mid)
        bp = b["props"]
        z = bp.get("z", [1.05, 1.12])
        bp["z"] = [z[1] * 1.22, z[1] * 1.3]
        bp["x"] = [-(bp.get("x", [0, 0])[1]) - 60, -(bp.get("x", [0, 0])[1]) - 110]
        bp["second"] = True
        out += [a, b]
    else:
        out.append(s)
shots = out

# ── SFX: derived from the cut, plus manual extras
sfx = []
def add(t_, kind, g, d=None):
    sfx.append([round(t_, 3), kind, g] + ([d] if d else []))
POLICY = SPEC.get("sfx_policy", "v2")

# v2 (current): routine cuts stay clean (voice + music). Effects only on major beats: chapter cards, the first
# hero reveal of each artifact per chapter, the first scripture page per chapter, Match stamps, Evidence Meters,
# the Tel Dan letter reveal and fire beds under burning plates. Reveals draw from a pool of seven soft textures
# chosen by what the object is, never the same texture twice in a row.
TEXTURE_PREF = {
    "scroll": ["tx_scroll", "tx_parchment", "tx_linen"], "silver": ["tx_stylus", "tx_parchment", "tx_linen"],
    "tablet": ["tx_wood", "tx_stone", "tx_air"], "stone": ["tx_stone", "tx_wood", "tx_air"],
    "ceramic": ["tx_stone", "tx_stylus", "tx_wood"], "site": ["tx_air", "tx_linen", "tx_wood"],
    "page": ["tx_parchment", "tx_scroll", "tx_linen"], "card": ["tx_air", "tx_linen", "tx_wood"],
}
ASSET_KIND = {
    "isaiah_53": "scroll", "isaiah_pan": "scroll", "isaiah_band": "scroll", "ketef_hinnom": "silver",
    "lachish_letter3": "ceramic", "jehoiachin": "tablet", "bab_chronicle": "tablet", "cyrus": "tablet", "taylor_prism": "tablet",
    "obelisk": "stone", "jehu": "stone", "mesha_full": "stone", "mesha_detail": "stone", "mesha_yhwh": "stone", "teldan_stele": "stone",
    "pilate": "stone", "caiaphas": "stone", "heel": "stone", "gallio": "stone", "siloam_inscr": "stone", "bulla_yehozarah": "ceramic",
    "shalmaneser_statue": "stone", "lachish_relief_a": "stone", "lachish_relief_b": "stone", "assyrian_relief": "stone", "bm_assyrian": "stone",
    "ishtar": "ceramic", "louvre311": "site",
}
_last_tx = [None]
def texture(kind):
    for k in TEXTURE_PREF[kind]:
        if k != _last_tx[0]:
            _last_tx[0] = k
            return k

def sfx_v2():
    seen_assets, seen_page = set(), False
    for s in shots:
        k, p, t_ = s["kind"], s["props"], s["t"]
        if k == "card":
            seen_assets, seen_page = set(), False
            add(t_ + 0.05, "boom", -10)
            add(t_ + 0.25, texture("card"), -16, 2.2)
        elif k in ("photo", "frame") and not p.get("second"):
            a = p.get("asset")
            if a and a not in seen_assets:
                seen_assets.add(a)
                add(t_ + 0.1, texture(ASSET_KIND.get(a, "site")), -15)
        elif k in ("sverse", "spage", "seal") and not p.get("second") and not seen_page:
            seen_page = True
            add(t_ + 0.05, texture("page"), -16)
        elif k == "plate" and p.get("fire") and not p.get("second"):
            add(t_, "fire_bed", -22, s["end"] - t_)
        elif k == "meter":
            for it in p["items"]:
                add(it["at"], "stamp", -9)
        elif k in ("match", "sealmatch", "split") and p.get("stampAt"):
            add(p["stampAt"], "stamp", -7)
        elif k == "letters":
            add(p["lettersAt"], "riser", -18, 1.5)

prev_world = None
WORLD = {"stitle": "paper", "sverse": "paper", "spage": "paper", "seal": "paper", "sealmatch": "paper"}
for s in (shots if POLICY == "v1" else []):
    k, p, t_ = s["kind"], s["props"], s["t"]
    w = WORLD.get(k) or (p.get("world") if k == "list" else "teal")
    if prev_world and w != prev_world:
        add(t_, "tear", -10)
    prev_world = w
    if k == "card":
        add(t_ + 0.05, "boom", -6); add(t_ + 0.3, "shimmer", -16, 2.0)
    elif k == "map":
        add(t_, "whoosh", -13)
    elif k in ("plate", "lino") and not p.get("second"):
        add(t_, "whoosh", -17)
        if p.get("fire"):
            add(t_, "fire_bed", -18, s["end"] - t_)
    elif k in ("stitle", "sverse", "spage"):
        add(t_ + 0.05, "paper_slide", -13)
    elif k == "kinetic":
        if p.get("word_at"):
            add(p["word_at"], "hit", -8)
        if p.get("break_at") and p["break_at"] != "end":
            add(p["break_at"], "glitch", -12)
    elif k == "slams":
        for _, at_ in p["words"]:
            add(at_, "hit", -8)
    elif k == "meter":
        for it in p["items"]:
            add(it["at"], "stamp", -8)
    elif k == "list":
        for it in p["items"]:
            add(it["at"], "hit_soft", -17)
    elif k in ("match", "sealmatch", "split"):
        if p.get("hitAt"):
            add(p["hitAt"], "hit", -8)
        if p.get("threadAt"):
            add(p["threadAt"], "shimmer", -13, 1.4)
        if p.get("stampAt"):
            add(p["stampAt"], "stamp", -5)
    elif k == "letters":
        add(p["lettersAt"], "riser", -15, 1.5)
    if isinstance(p.get("big"), dict) and p["big"].get("at"):
        add(p["big"]["at"], "hit", -9)
if POLICY != "v1":
    sfx_v2()
for ex in SPEC.get("sfx", []):
    t_ = ex[0]
    if isinstance(t_, dict):  # {"m": master s} or {"pause": [index, offset s]}
        t_ = m2b(t_["m"]) if "m" in t_ else pauses[t_["pause"][0]][0] + t_["pause"][1]
    else:
        t_ = resolve(t_, 0)
    sfx.append([round(t_, 3)] + list(ex[1:]))
sfx.sort(key=lambda r: r[0])
# no texture twice in a row (manual cues included): swap a repeat for the next texture in the pool
POOL = ["tx_parchment", "tx_scroll", "tx_stone", "tx_air", "tx_wood", "tx_stylus", "tx_linen"]
prev = None
for r in sfx:
    if r[1] in POOL:
        if r[1] == prev:
            r[1] = POOL[(POOL.index(r[1]) + 3) % len(POOL)]
        prev = r[1]

# ── music moods
music = []
moods = [(resolve(m["at"], 0) if isinstance(m["at"], str) and m["at"][0] in "@#" else pauses[int(m["at"].split(":")[1])][0] if isinstance(m["at"], str) else m["at"], m["mood"]) for m in SPEC["music"]]
moods.sort()
for i, (t_, mood) in enumerate(moods):
    music.append({"from": t_, "to": moods[i + 1][0] if i + 1 < len(moods) else DUR, "mood": mood})

cut = {"id": ID, "fps": 30, "duration": DUR, "segments": segments, "pauses": pauses, "shots": shots, "sfx": sfx, "music": music}
json.dump(cut, open(f"src/v2/cuts/{ID}.json", "w"), indent=1, ensure_ascii=False)
n = len(shots)
print(f"{ID}: {n} shots, {DUR:.1f} s, {n / (DUR / 60):.1f} cuts/min, longest {max(s['end'] - s['t'] for s in shots):.1f} s ({max(shots, key=lambda s: s['end'] - s['t'])['id']}), {len(sfx)} sfx")
