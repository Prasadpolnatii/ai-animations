"""Align the narration script to Whisper word timings.

Shared by build_master.py and make_timeline.py.
"""
import json
import re
from difflib import SequenceMatcher

TAG_RE = re.compile(r"\[[^\]]*\]")
BLOCK_RE = re.compile(r"\*\*NISHANT — paste as one generation\*\*\n```\n(.*?)```", re.S)

# Section ids in script order (17 generation boxes).
SECTIONS = [
    ("cold_open", "Cold Open: They Blew It Up"),
    ("intro", "The Rules + Evidence Meter"),
    ("ch01_mesha", "1. The Mesha Stele"),
    ("ch02_black_obelisk", "2. The Black Obelisk & \"Son of a Nobody\""),
    ("ch03_tel_dan", "3. Tel Dan Stele: \"House of David\""),
    ("ch04_hezekiah", "4. Hezekiah's Tunnel & the King's Seal"),
    ("ch05_lachish_reliefs", "5. The Lachish Reliefs"),
    ("ch06_sennacherib_prism", "6. Sennacherib's Prism: \"Like a Bird in a Cage\""),
    ("ch07_ketef_hinnom", "7. Ketef Hinnom: The Oldest Bible Verses"),
    ("ch08_babylon_chronicle", "8. Babylonian Chronicle & \"We Cannot See Azekah\""),
    ("ch09_jehoiachin", "9. Jehoiachin's Ration Tablets"),
    ("ch10_cyrus", "10. The Cyrus Cylinder"),
    ("ch11_dead_sea_scrolls", "11. The Dead Sea Scrolls"),
    ("ch12_caiaphas", "12. The Caiaphas Ossuary"),
    ("ch13_pilate", "13. The Pilate Stone"),
    ("ch14_yehohanan", "14. Yehohanan: The Nail"),
    ("outro", "Outro: The Roman Clock"),
]

# Quotes that get the stone-room treatment: ancient primary sources only.
# The 1954 Wall Street Journal ad is a modern source, so it stays dry.
ANCIENT_QUOTE_STARTS = [
    ("Mesha Stele", "Omri was king of Israel"),
    ("Black Obelisk", "The tribute of Jehu"),
    ("Shalmaneser III statue", "Hadad-ezer passed away"),
    ("Tel Dan Stele", "I killed Jehoram"),
    ("Siloam Inscription", "while there were still three cubits"),
    ("Lachish Reliefs caption", "Sennacherib, king of the world"),
    ("Sennacherib Prism", "As for Hezekiah the Judean"),
    ("Ketef Hinnom blessing", "May YHWH bless you"),
    ("Babylonian Chronicle", "In the seventh year, in the month of Kislev"),
    ("Lachish Letter 4", "we are watching for the signals"),
    ("Jehoiachin ration tablet", "for Ya'u-kinu"),
    ("Cyrus Cylinder", "I returned the gods"),
    ("Caiaphas ossuary", "Yehosef bar Qayafa"),
    ("Pilate Stone", "Pontius Pilatus… Prefect"),
]

# (section id, spoken phrase that starts the citation, on-screen reference)
SCRIPTURE = [
    ("ch01_mesha", "Second Kings, chapter three, verse four", "2 Kings 3:4"),
    ("ch01_mesha", "Omri. The king First Kings chapter sixteen", "1 Kings 16:23–24"),
    ("ch02_black_obelisk", "Jehu. The king of Israel from Second Kings", "2 Kings 9–10"),
    ("ch02_black_obelisk", "Now open Second Kings, chapter eight", "2 Kings 8:15"),
    ("ch03_tel_dan", "The Bible, in Second Kings chapter nine", "2 Kings 9:24, 27"),
    ("ch04_hezekiah", "Second Kings, chapter eighteen", "2 Kings 18:13"),
    ("ch04_hezekiah", "Second Chronicles thirty-two, verse thirty", "2 Chronicles 32:30"),
    ("ch05_lachish_reliefs", "Second Chronicles thirty-two, verse nine", "2 Chronicles 32:9"),
    ("ch06_sennacherib_prism", "The Bible says why. Second Kings nineteen", "2 Kings 19:32–36"),
    ("ch06_sennacherib_prism", "Second Kings eighteen also gives the amount", "2 Kings 18:14"),
    ("ch06_sennacherib_prism", "Second Kings says Sennacherib was later killed", "2 Kings 19:37"),
    ("ch07_ketef_hinnom", "The Priestly Blessing. Numbers, chapter six", "Numbers 6:24–26"),
    ("ch08_babylon_chronicle", "Now read Second Kings, chapter twenty-four", "2 Kings 24:10–17"),
    ("ch08_babylon_chronicle", "Now read Jeremiah, chapter thirty-four", "Jeremiah 34:7"),
    ("ch09_jehoiachin", "in the very last verse", "2 Kings 25:27–30"),
    ("ch10_cyrus", "Now read the opening of the Book of Ezra", "Ezra 1:1–3"),
    ("ch10_cyrus", "Isaiah even names Cyrus", "Isaiah 45:1"),
    ("ch11_dead_sea_scrolls", "That includes Isaiah chapter fifty-three", "Isaiah 53:5"),
    ("ch11_dead_sea_scrolls", "And Luke chapter four", "Luke 4:16–21"),
    ("ch12_caiaphas", "The Gospels say that after Jesus was arrested", "Matthew 26:57 · John 18:13"),
    ("ch13_pilate", "Luke chapter three dates", "Luke 3:1"),
    ("ch14_yehohanan", "Luke twenty-four", "Luke 24:39"),
    ("ch14_yehohanan", "And John twenty", "John 20:25"),
    ("outro", "Acts chapter eighteen", "Acts 18:12"),
    ("outro", "As Paul wrote", "1 Thessalonians 5:21"),
]


def norm(tok):
    tok = tok.lower().replace("’", "'")
    tok = re.sub(r"[^a-z0-9']", "", tok)
    return tok.strip("'")


def tokenize(text):
    return [t for t in (norm(x) for x in TAG_RE.sub(" ", text).replace("—", " ").replace("–", " ").replace("…", " ").replace("-", " ").split()) if t]


def load_script(md_path):
    """Return list of words: dict(tok, sec, para, quote) in spoken order."""
    blocks = [b.strip() for b in BLOCK_RE.findall(open(md_path).read())]
    assert len(blocks) == len(SECTIONS), len(blocks)
    words = []
    for si, block in enumerate(blocks):
        paras = [p.strip() for p in block.split("\n\n") if p.strip()]
        for pi, p in enumerate(paras):
            is_quote = (0 < pi < len(paras) - 1 and paras[pi - 1] == "[pause]" and paras[pi + 1] == "[pause]")
            for tok in tokenize(p):
                words.append({"tok": tok, "sec": si, "para": pi, "quote": is_quote, "text": p})
    return words


def align(script_words, asr_words):
    """Map each script word to (start, end) seconds via LCS on normalized tokens.

    Unmatched script words are interpolated between matched neighbours.
    Returns list of (start, end) per script word and match ratio.
    """
    a = [w["tok"] for w in script_words]
    b = [norm(w["w"]) for w in asr_words]
    times = [None] * len(a)
    sm = SequenceMatcher(None, a, b, autojunk=False)
    matched = 0
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            w = asr_words[blk.b + k]
            times[blk.a + k] = (w["s"], w["e"])
            matched += 1
    # interpolate gaps
    known = [i for i, t in enumerate(times) if t]
    for i in range(len(times)):
        if times[i] is None:
            prev = max((k for k in known if k < i), default=None)
            nxt = min((k for k in known if k > i), default=None)
            if prev is None:
                times[i] = times[nxt]
            elif nxt is None:
                times[i] = times[prev]
            else:
                f = (i - prev) / (nxt - prev)
                s = times[prev][1] + f * (times[nxt][0] - times[prev][1])
                times[i] = (s, s)
    return times, matched / len(a), sm


def find_phrase(script_words, phrase, sec=None, start_at=0):
    toks = tokenize(phrase)
    n = len(toks)
    for i in range(start_at, len(script_words) - n + 1):
        if sec is not None and script_words[i]["sec"] != sec:
            continue
        if [w["tok"] for w in script_words[i:i + n]] == toks:
            return i
    raise ValueError(f"phrase not found: {phrase!r}")


def quote_spans(script_words):
    """Index ranges [i, j] of quote paragraphs, in order."""
    spans, i = [], 0
    while i < len(script_words):
        if script_words[i]["quote"]:
            j = i
            while j + 1 < len(script_words) and script_words[j + 1]["quote"] and \
                    script_words[j + 1]["para"] == script_words[i]["para"] and \
                    script_words[j + 1]["sec"] == script_words[i]["sec"]:
                j += 1
            spans.append((i, j))
            i = j + 1
        else:
            i += 1
    return spans
