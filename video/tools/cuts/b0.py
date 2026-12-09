# Opening section: cold open + title + intro ("the rules") + all of Chapter 1 (the Mesha Stele).
# The approved proof scenes are reused frame-for-frame (kind "proof", their own timing and SFX); the intro and the
# second half of Chapter 1 are new shots in the same Stone & Scroll language.
import json

PROOF = json.load(open("src/v2/proofCut.json"))
PROOF_OFF = 65.4          # proof Ch. 1 time + 65.4 = master time
COLD_END, CH1_START = 56.7, 125.1

def proof_master(t):
    return t if t < COLD_END else t + PROOF_OFF

proof_shots = []
for (sid, t) in PROOF["shots"]:
    if sid in ("END", "P_chapter_card"):
        continue
    proof_shots.append({"at": {"m": round(proof_master(t), 3)}, "kind": "proof", "scene": sid})
proof_ch1_card = {"at": "pause:1", "kind": "proof", "scene": "P_chapter_card"}

# the proof's own effects, moved onto this timeline (cold open as is; the card into the Ch. 1 pause; Ch. 1 shifted)
# v2 effects: the cold open keeps its designed beats (fire, wind and lantern beds, the stele rising, the explosion)
# a few dB down; routine cut sounds (whooshes, tears, page slides, hits, glitches, dabs) are gone; the hero
# reveals get the soft texture pool; the Omri match keeps its stamp; the Ch. 1 card keeps a softened boom.
KEEP = {"fire_bed": -4, "wind_bed": -4, "lantern_bed": -4, "steam": -6, "crack": -6, "shatter": -6, "run": -8, "stamp": -2}
KEEP_AT = {(8.85, "riser"): -4, (19.9, "boom"): -6, (56.75, "boom"): -6}
TEXTURE_AT = {41.25: ("tx_parchment", -15), 70.45: ("tx_stone", -15), 81.85: ("tx_linen", -16), 87.05: ("tx_scroll", -16)}
v2 = []
for row in PROOF["sfx"]:
    t, kind, g = row[0], row[1], row[2]
    if t in TEXTURE_AT:
        v2.append([t, TEXTURE_AT[t][0], TEXTURE_AT[t][1]])
    elif (t, kind) in KEEP_AT:
        v2.append([t, kind, g + KEEP_AT[(t, kind)]] + row[3:])
    elif kind in KEEP:
        v2.append([t, kind, g + KEEP[kind]] + row[3:])
v2.append([56.95, "tx_air", -16, 2.2])  # Ch. 1 card swell (with its boom)

proof_sfx = []
for row in v2:
    t, rest = row[0], row[1:]
    if t < COLD_END:
        proof_sfx.append([{"m": t}] + rest)
    elif t < CH1_START - PROOF_OFF:
        proof_sfx.append([{"pause": [1, round(t - COLD_END, 3)]}] + rest)
    else:
        proof_sfx.append([{"m": round(t + PROOF_OFF, 3)}] + rest)

SPEC = {
    "parts": [
        {"master": [0.0, COLD_END]},
        {"pause": 3.5},                       # main title
        {"master": [COLD_END, CH1_START]},    # intro: the rules
        {"pause": 3.0},                       # Chapter 1 card (the proof's)
        {"master": [CH1_START, 245.47]},
    ],
    "tail": 1.0,
    "music": [{"at": 0.0, "mood": "night"}],
    "sfx": proof_sfx,
    "shots": proof_shots[:18] + [
        # ───────────────────── TITLE ─────────────────────
        {"at": "pause:0", "kind": "card", "num": "Fourteen objects · two voices", "backdrop": "img/v2/scenes/S01_night_fire.jpg", "plate": "S01_night_fire",
         "title": "Israel's Enemies\nWrote These —\nAnd Israel Wrote Back", "sub": "What archaeology can — and can't — tell us"},

        # ───────────────────── INTRO · the rules ─────────────────────
        {"at": "@the internet is full of videos", "kind": "kinetic", "pre": "the internet is full of videos claiming to", "word": "PROVE THE BIBLE", "word_at": "@prove the bible"},
        {"at": "@noah's ark spotted", "kind": "list", "world": "teal", "kicker": "Claims you've seen",
         "items": [{"text": "Noah's Ark, spotted on a mountain", "mark": "x", "at": "@noah's ark spotted"},
                   {"text": "A statue that's supposedly Joseph", "mark": "x", "at": "@a statue that's"}]},
        {"at": "@most of those claims", "kind": "kinetic", "pre": "most of those claims don't survive an archaeologist's", "word": "FIRST QUESTION", "word_at": "@first question"},
        {"at": "@so tonight", "kind": "stitle", "kicker": "So tonight", "big": "Something different.", "sub": "Every object in this video is real.", "sub_at": "@every object in this video"},
        {"at": "@it sits in a museum", "kind": "photo", "asset": "louvre311", "z": [1.04, 1.14],
         "label": {"kicker": "Every object is real", "title": "It sits in a museum", "sub": "Louvre, Room 311 · the Mesha Stele", "at": "@it sits in a museum"}},
        {"at": "@or it was dug up", "kind": "photo", "asset": "lachish_ramp", "pos": "50% 85%", "z": [1.3, 1.4],
         "label": {"title": "Or it was dug up by mainstream archaeologists", "at": "@dug up by mainstream"}},
        {"at": "@and most of them were", "kind": "kinetic", "pre": "made by people who had", "word": "NO REASON TO HELP", "word_at": "@no reason to help", "post": "the Bible at all", "post_at": "@the bible at all", "bg": {"photo": "obelisk"}},
        {"at": "@kings who invaded israel", "kind": "photo", "asset": "lachish_relief_a", "z": [1.04, 1.14],
         "label": {"kicker": "Enemy record · Assyria", "title": "Kings who invaded Israel", "at": "@kings who invaded"}},
        {"at": "@emperors who deported", "kind": "photo", "asset": "jehoiachin", "z": [1.04, 1.14],
         "label": {"kicker": "Enemy record · Babylon", "title": "Emperors who deported its people", "at": "@emperors who deported"}},
        {"at": "@roman officials who executed", "kind": "photo", "asset": "pilate", "z": [1.04, 1.14],
         "label": {"kicker": "Enemy record · Rome", "title": "Officials who executed its prisoners", "at": "@roman officials"}},
        {"at": "@you'll hear two voices", "kind": "compare", "kicker": "Tonight", "title": "Two voices",
         "left": {"label": "The enemy's record", "text": "Carved in stone — to brag"},
         "right": {"label": "Judah's own voice", "text": "On pottery, in silver, in caves — answering back"}, "right_at": "@and judah's own voice"},
        {"at": "@for every object i'll show you", "kind": "stitle", "kicker": "For every object", "big": "The exact verse.", "sub": "And an honest rating.", "sub_at": "@i'll give it an honest rating"},
        {"at": "@on our evidence meter", "kind": "meter", "items": [{"rating": "green", "label": "Green means", "at": "@green means confirmed"},
                                                                   {"rating": "yellow", "label": "Yellow means", "at": "@yellow means"}]},
        {"at": "@and when the enemy's version", "kind": "kinetic", "pre": "and when the enemy's version disagrees with the Bible", "word": "I'LL TELL YOU", "word_at": "@i'll tell you"},
        {"at": "@and stay to the end", "kind": "photo", "asset": "heel", "z": [1.04, 1.16],
         "label": {"kicker": "Stay to the end", "title": "Not a stone. Not a scroll.", "sub": "a human heel bone — a Roman nail still through it", "at": "@it's a human"}},
        {"at": "@let's go back to that shattered stone", "kind": "photo", "asset": "mesha_full", "pos": "50% 35%", "z": [1.2, 1.3],
         "label": {"title": "Back to that shattered stone", "at": "@that shattered stone"}},

        # ───────────────────── CHAPTER 1 · first 72 s: the approved proof ─────────────────────
        proof_ch1_card,
    ] + proof_shots[18:] + [
        # ───────────────────── CHAPTER 1 · the rest ─────────────────────
        {"at": "@and there's more", "kind": "photo", "asset": "mesha_yhwh", "z": [1.04, 1.14],
         "label": {"kicker": "Near the end of the stele", "title": "He dragged away the vessels of YHWH", "sub": "captured from a town of Israel", "at": "@dragged away the vessels"}},
        {"at": "@yhwh the god of israel", "kind": "kinetic", "pre": "YHWH — the God of Israel —", "word": "BY NAME", "word_at": "@by name", "bg": {"photo": "mesha_yhwh"}},
        {"at": "@one of the earliest times", "kind": "photo", "asset": "mesha_yhwh", "pos": "50% 50%", "z": [1.5, 1.68], "tealTone": True,
         "label": {"kicker": "One of the earliest times", "title": "The name, outside the Bible", "at": "@outside the bible"}},
        {"at": "@now the honest part", "kind": "kinetic", "pre": "now", "word": "THE HONEST PART", "word_at": "@the honest part", "bg": {"photo": "mesha_detail"}},
        {"at": "@mesha and the bible don't tell", "kind": "compare", "title": "Two accounts of one war",
         "left": {"label": "The enemy · Mesha Stele", "text": "Mesha won — “Israel has perished forever”"},
         "right": {"label": "The Bible · 2 Kings 3", "text": "Israel marched deep into Moab — and only pulled back at the city wall"}, "right_at": "@second kings says"},
        {"at": "@each side tells the story", "kind": "kinetic", "pre": "each side tells the story", "word": "IN ITS OWN FAVOUR", "word_at": "@in its own favour", "bg": {"photo": "mesha_full"}},
        {"at": "@but on the big picture", "kind": "list", "world": "paper", "kicker": "On the big picture",
         "items": [{"text": "A Moabite king named Mesha", "mark": "check", "at": "@a moabite king"},
                   {"text": "A revolt against Israel", "mark": "check", "at": "@a revolt against"},
                   {"text": "A royal house called Omri", "mark": "check", "at": "@a royal house"}]},
        {"at": "@the enemy and the bible agree", "kind": "kinetic", "pre": "the enemy and the Bible", "word": "AGREE", "word_at": "@agree", "bg": {"photo": "mesha_detail"}},
        {"at": "@evidence meter green", "kind": "meter", "items": [{"rating": "green", "label": "The Mesha Stele", "at": "@green"}]},
    ],
}
