"""Turn all-4k-videos.md into one page with a Copy button for every text, and check every text against the limits.

    python texts/build_page.py STILLS_DIR      # STILLS_DIR/1.jpg ... 20.jpg, one picture per film -> texts/page/index.html

The Markdown file is the source. Change a text there, then run this again.
"""
import base64, html, pathlib, re, struct, sys

HERE = pathlib.Path(__file__).resolve().parent
STILLS = pathlib.Path(sys.argv[1])
IDS = ["eden", "one-prayer", "armageddon", "petra", "ends-of-the-earth", "big-ben", "evergreen", "christianity-map", "written-by-the-enemy", "hidden-player", "what-the-moon-saw", "golden-thread", "writing-on-the-wall", "straight-line", "the-helmet", "trap-town", "drone-shot", "not-gold", "one-stone", "smaller-giant"]
e = html.escape


def size(jpg: bytes):
    """Width and height of a JPEG, from its frame header."""
    i = 2
    while i < len(jpg):
        marker, length = jpg[i + 1], struct.unpack(">H", jpg[i + 2 : i + 4])[0]
        if 0xC0 <= marker <= 0xC3:
            h, w = struct.unpack(">HH", jpg[i + 5 : i + 9])
            return w, h
        i += 2 + length
    raise ValueError("not a JPEG")


def films():
    text = (HERE / "all-4k-videos.md").read_text(encoding="utf8")
    for i, part in enumerate(re.split(r"\n---\n", text)[1:]):
        name = re.search(r"^## \d+\. (.+)$", part, re.M).group(1)
        info = re.search(r"^File: (.+)$", part, re.M).group(1).replace("`", "")
        fields = {k: v.strip() for k, v in re.findall(r"^### (.+?)\n\n(.*?)(?=\n### |\Z)", part, re.M | re.S)}
        yield IDS[i], name, info, fields


def check(name, f):
    titles = [f["YouTube title"], *re.findall(r"^- (.+)$", f["Other titles"], re.M)]
    tags = [t.strip() for t in f["YouTube tags"].split(",")]
    # YouTube counts the commas, and two quotation marks around every tag with a space in it
    used = sum(len(t) + 2 * (" " in t) for t in tags) + len(tags) - 1
    about, caption = f["YouTube description"], f["Instagram caption"]
    wrong = [
        ("a title is longer than 100 characters", max(map(len, titles)) > 100),
        ("the tags need more than 500 characters", used > 500),
        ("a tag is there twice", len(set(tags)) != len(tags)),
        ("the description is longer than 5000 bytes", len(about.encode()) > 5000),
        ("YouTube does not take < or >", bool(re.search("[<>]", about + "".join(titles)))),
        ("the caption is longer than 2200 characters", len(caption) > 2200),
        ("Instagram allows 5 hashtags", len(re.findall(r"#\w+", caption)) > 5),
    ]
    return [f"{name}: {what}" for what, bad in wrong if bad]


def field(id, label, text, cls=""):
    scroll = ' tabindex="0"' if cls == "long" else ""
    return f'<div class="f"><div class="h"><h4>{label}</h4><button data-c="{id}" aria-label="Copy: {label}">Copy</button></div><div class="t {cls}" id="{id}"{scroll}>{e(text)}</div></div>'


def section(id, name, info, f):
    more = "".join(
        f'<li><span id="{id}-t{i}">{e(t)}</span><button class="quiet" data-c="{id}-t{i}" aria-label="Copy this title">Copy</button></li>'
        for i, t in enumerate(re.findall(r"^- (.+)$", f["Other titles"], re.M))
    )
    cover = e(f["Cover picture"].replace("`", ""))
    return f"""<section id="{id}"><h2>{e(name)}</h2><p class="info">{e(info)}</p><div class="cols"><div><h3>YouTube</h3>
{field(id + "-title", "Title", f["YouTube title"], "big")}
<div class="f"><div class="h"><h4>Other titles to try</h4></div><ul>{more}</ul></div>
{field(id + "-about", "Description", f["YouTube description"], "long")}
{field(id + "-tags", "Tags", f["YouTube tags"])}
{field(id + "-pin", "Pinned comment", f["Pinned comment"])}
<p class="note"><b>AI use</b> {e(f["AI use"])}</p></div><div><h3>Instagram</h3>
{field(id + "-insta", "Caption with hashtags", f["Instagram caption"])}
<p class="note"><b>Cover picture</b> {cover}</p></div></div></section>"""


all_films = list(films())
problems = [p for _, name, _, f in all_films for p in check(name, f)]
print(len(all_films), "films |", "problems: " + "; ".join(problems) if problems else "every text is inside the limits")
if problems:
    sys.exit(1)

nav = ""
for i, (id, name, _, _) in enumerate(all_films):
    jpg = (STILLS / f"{i + 1}.jpg").read_bytes()
    w, h = size(jpg)
    short = re.split(r": | \(", name)[0]
    nav += f'<a href="#{id}"><img src="data:image/jpeg;base64,{base64.b64encode(jpg).decode()}" width="{round(w * 168 / h)}" height="168" alt=""><span>{e(short)}</span></a>'

page = (HERE / "page.html").read_text(encoding="utf8")
page = page.replace("<!--NAV-->", nav).replace("<!--FILMS-->", "\n".join(section(*f) for f in all_films))
(HERE / "page").mkdir(exist_ok=True)
(HERE / "page" / "index.html").write_text(page, encoding="utf8")
print("page:", round(len(page.encode()) / 1000), "KB")
