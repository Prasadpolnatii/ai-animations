"""Write docs/visual-asset-manifest.md from src/data/assets.json + the per-chapter graphics plan.
usage (from video/): python3 tools/asset_manifest.py"""
import json

assets = json.load(open("src/data/assets.json"))
timeline = json.load(open("src/data/timeline.json"))
TAG = {"photo": "—", "replica": "**Replica**", "drawing": "Drawing", "transcription": "Transcription"}

# Non-photo visuals per chapter: maps from Natural Earth (PD), typeset text, and labelled illustrations.
GRAPHICS = {
    "cold_open": ["Map: Near East → Dead Sea → Dhiban pin (Natural Earth)", "**Illustration**: the stone heated, cracked and shattered (built from the 1898 drawing)",
                  "**Illustration**: wet paper squeeze pressed on, torn off in pieces", "Main title card"],
    "intro": ["**Illustration**: wall of generic 'viral proof' claim cards stamped UNVERIFIED (mock-ups, no real thumbnails)",
              "Two-voice split: Enemy record vs Judah's voice", "Evidence Meter legend: Green + Yellow (global overlay)"],
    "ch01_mesha": ["Chapter card + Act I line", "Map: Moab, Dhiban, Israel; later Samaria", "Typeset Moabite letters: ʿMRY (Omri, lines 4–5), YHWH (line 18)",
                   "Compare panel: Mesha's version vs 2 Kings 3:24–27", "Agreement checklist", "Evidence Meter: green"],
    "ch02_black_obelisk": ["Map: flight north-east to Nimrud (Kalhu), Iraq", "Obelisk register diagram: 2nd register highlighted (drawn over the photo)",
                           "Map: Damascus / Aram for Hazael", "Evidence Meter: yellow"],
    "ch03_tel_dan": ["Map: Dan at Israel's northern edge, Damascus", "Typeset Aramaic letters: BYTDWD ('House of David')",
                     "Compare panel: Hazael claims the kills vs 2 Kings 9 (Jehu)", "Evidence Meter: yellow"],
    "ch04_hezekiah": ["Act II card", "3D/2D cut-away: Gihon Spring → S-curved tunnel (533 m) → Pool of Siloam", "**Illustration**: Hezekiah's royal seal as an animated line drawing (two-winged sun, inscription) — labelled",
                      "Evidence Meter: two rows (seal green, tunnel's link yellow)"],
    "ch05_lachish_reliefs": ["Map: Lachish vs Jerusalem vs Nineveh", "Relief walk: siege ramp, deportees (detail crops of the BM photos)", "Then/now: relief ↔ Tel Lachish ramp photo"],
    "ch06_sennacherib_prism": ["Typeset prism excerpt", "Map: 46 walled cities, Jerusalem besieged — not taken", "Compare panel: prism vs 2 Kings 19:35–37"],
    "ch07_ketef_hinnom": ["Act III card", "Unrolling diagram of the silver amulet (labelled diagram)", "Typeset Numbers 6:24–26 in Paleo-Hebrew + KJV"],
    "ch08_babylon_chronicle": ["Timeline 605–597 BC", "Map: Lachish & Azekah fire-signal line", "Typeset Lachish Letter 4 excerpt"],
    "ch09_jehoiachin": ["Map: Jerusalem → Babylon deportation route", "Typeset tablet excerpt: Ya'u-kinu, king of Yahudu"],
    "ch10_cyrus": ["Map: Persian empire / return routes", "Typeset Cylinder excerpt", "Evidence Meter: yellow"],
    "ch11_dead_sea_scrolls": ["Act IV card", "WSJ 1954 classified ad as typeset **Recreation** (no masthead/logo)", "Horizontal pan across 3 crops of the Great Isaiah Scroll",
                              "Timeline: scroll (c. 2nd c. BC) vs previously oldest Hebrew Isaiah (c. AD 1000)"],
    "ch12_caiaphas": ["Typeset Aramaic inscription: Yehosef bar Qayafa", "Evidence Meter: yellow"],
    "ch13_pilate": ["Map: Caesarea Maritima", "Typeset Latin: [PON]TIUS PILATUS / [PRAEF]ECTUS IUDA[EAE] with restored letters marked", "Tacitus, Annals 15.44 typeset card"],
    "ch14_yehohanan": ["Map: Giv'at ha-Mivtar (Jerusalem)", "Diagram: nail through the calcaneus with the olive-wood plaque (labelled diagram)", "Note card: Fenstanton, England (announced 2021) — text only"],
    "outro": ["Map: Delphi; Gallio date → Paul in Corinth (AD 51–52)", "Recap wall of all 14 objects with their meter colours", "End card"],
}


def main():
    md = ["# Visual asset manifest — \"Israel's Enemies Wrote These — And Israel Wrote Back\"", "",
          "Every image below is a real photograph or a public-domain drawing from Wikimedia Commons, downloaded at its original resolution "
          "from the Drive `visuals/` folder (md5-checked) and credited on screen exactly as in the **Credit** column. "
          "Author and license were read from Commons itself (`video/tools/commons_meta.py`), not typed by hand.", "",
          "**Integrity rules used in the build**",
          "- No AI-generated images of real artifacts. Event reconstructions are built only from the 1898 public-domain drawing and carry an on-screen `ILLUSTRATION` tag.",
          "- Photos of replicas carry a `REPLICA` tag; drawings and transcriptions say so.",
          "- Maps are drawn from Natural Earth (public domain), with modern borders dashed and labelled as modern.",
          "- Ancient letters (Moabite, Aramaic, Paleo-Hebrew) are typeset in Noto Sans Phoenician and marked `typeset`, never presented as a photo.",
          "- The 1954 WSJ ad is rebuilt as typeset text, tagged `RECREATION`, with no masthead or logo.", ""]
    by_ch = {}
    for slug, a in assets.items():
        for c in a["chapters"]:
            by_ch.setdefault(c, []).append((slug, a))
    for ch in timeline["chapters"]:
        cid = ch["id"]
        md += [f"## {ch['title']}  ·  {ch['tc']} → {ch['end']['tc']}", ""]
        items = by_ch.get(cid, [])
        if items:
            md += ["| Asset | On-screen caption | Tag | Credit (as shown) | Commons file | Editor note |", "|---|---|---|---|---|---|"]
            for slug, a in items:
                note = a["note"].replace("|", "/")
                md.append(f"| `{slug}` | {a['caption']} | {TAG[a['kind']]} | {a['credit']} | [{a['commons_file']}]({a['commons_page']}) | {note} |")
            md.append("")
        else:
            md += ["_No photographs — graphics only._", ""]
        if cid in GRAPHICS:
            md += ["**Graphics (no third-party photos):**"] + [f"- {g}" for g in GRAPHICS[cid]] + [""]
    md += ["## Open items before those chapters are built", "",
           "- **Pilate Stone photo** (`pilate`): Commons doesn't say whether it shows the original (Israel Museum) or the replica at Caesarea. Confirm, then add the `REPLICA` tag if needed.",
           "- **Heel bone photo** (`heel`): the Israel Museum displays a replica of the heel bone and nail. Confirm, then add the `REPLICA` tag.",
           "- **Hezekiah's own seal**: no free photo exists. Ch. 4 uses a labelled line-drawing Illustration plus the real (CC0) bulla of Yehozarah, *servant* of Hezekiah, captioned as such.",
           "- **Lachish Letter**: the photo is Letter 3; the quoted text is Letter 4. The caption must keep saying Letter 3.",
           "- **Two scripture cards** quote non-KJV wording from the narration (2 Kings 24:10–17 \"A king of his own choice\", Matthew 26:57 \"Joseph, who was called Caiaphas\"). Ch. 8 and Ch. 12 will show the KJV verse text instead.",
           "- **Gallio inscription** (`gallio`) is only 953 px wide: show it framed, never full-screen.", ""]
    open("../docs/visual-asset-manifest.md", "w").write("\n".join(md))
    print("wrote docs/visual-asset-manifest.md")


if __name__ == "__main__":
    main()
