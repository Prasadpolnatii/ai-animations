"""Resize the verified Commons originals into public/img and write src/data/assets.json (captions + credits).

usage: python3 prepare_assets.py   (run from video/; needs Pillow)
Inputs:  assets_src/<original Commons filename>   (gitignored; from the Drive `visuals/` folder)
         tools/commons_meta.json                  (from commons_meta.py)
Outputs: public/img/<slug>.jpg (long side <= 3600 px) and src/data/assets.json
"""
import json
import os
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
SRC, OUT_IMG, OUT_JSON = "assets_src", "public/img", "src/data/assets.json"
LONG = 3600

# slug: (Commons filename, chapters, on-screen caption, kind, note for the editor)
# kind: photo | replica | drawing | transcription   (shown as a tag when not a plain photo of the original)
A = {
    "mesha_full": ("F4171 Louvre stele de Mesha AO5066 rwk.jpg", ["cold_open", "ch01_mesha"],
                   "Mesha Stele · c. 840 BC · Louvre, Paris (AO 5066)", "photo", ""),
    "mesha_detail": ("P1120871 Louvre stèle de Mésha AO5066 détail rwk.JPG", ["ch01_mesha"],
                     "Mesha Stele, detail · original fragments set in the restoration", "photo", ""),
    "mesha_yhwh": ("Mesha stele (Louvre, AO 5066) - details with the word JHWH.jpg", ["ch01_mesha"],
                   "Mesha Stele, detail · the lines naming YHWH", "photo", ""),
    "mesha_drawing": ("Mesha Stele drawing.png", ["cold_open", "ch01_mesha"],
                      "Drawing of the Mesha Stele · M. Lidzbarski, 1898", "drawing", ""),
    "mesha_schema": ("Schema of the Mesha Stele.png", ["cold_open", "ch01_mesha"],
                     "Transcription of the stele's 34 lines · after H. F. B. Compston", "transcription",
                     "A line-by-line transcription, NOT a fragments-vs-squeeze map: never caption it as the squeeze."),
    "clermont": ("Ch. Clermont Ganneau - A. Liebert - btv1b8450339b (1 of 3).jpg", ["ch01_mesha"],
                 "Charles Clermont-Ganneau (1846–1923)", "photo", "Reserve; not named in the narration."),
    "dhiban": ("Tell Dhiban 09.jpg", ["cold_open", "ch01_mesha"],
               "Tell Dhiban, Jordan · ancient Dibon, Mesha's capital", "photo", ""),
    "louvre311": ("Inside the Musee de Louvre, Room 311-IMG 7801.jpg", ["intro"],
                  "Louvre, Paris · Room 311", "photo", ""),
    "bm_assyrian": ("Bas-Relief of Late Assyrian Empire.jpg", ["intro"],
                    "Late Assyrian relief · British Museum, London", "photo", ""),
    "obelisk": ("Neo-Assyrian Black Limestone Obelisk of Shalmaneser III, Nimrud, 825 BC.jpg", ["intro", "ch02_black_obelisk"],
                "Black Obelisk of Shalmaneser III · c. 825 BC · British Museum", "photo", ""),
    "jehu": ("King Jehu on the Black Obelisk of Shalmaneser III - Nate Loper (43541931591).jpg", ["ch02_black_obelisk"],
             "Black Obelisk, detail · the bowing figure of Jehu's tribute scene", "photo", ""),
    "shalmaneser_statue": ("Unfinished basalt statue of Shalmaneser III. From Assur, Iraq. 858-824 BCE. Ancient Orient Museum, Istanbul.jpg",
                           ["ch02_black_obelisk"], "Statue of Shalmaneser III, from Assur · Istanbul Archaeology Museums", "photo", ""),
    "teldan_stele": ("Aramaic Inscription on Basalt Monument, Dan, 9th Century BC (43167226572).jpg", ["ch03_tel_dan"],
                     "Tel Dan Stele · 9th century BC · Israel Museum, Jerusalem", "photo", ""),
    "teldan_gate": ("Tel-dan-israelite-gate-a.JPG", ["ch03_tel_dan"], "Tel Dan · Israelite city gate", "photo", ""),
    "tunnel": ("Conduit of water in Hezekiah's tunnel.jpg", ["ch04_hezekiah"],
               "Hezekiah's Tunnel · City of David, Jerusalem", "photo", ""),
    "gihon": ("Gihon Spring IMG 5895.JPG", ["ch04_hezekiah"], "Gihon Spring · City of David, Jerusalem", "photo", ""),
    "siloam_pool": ("Pool of Siloam (3734427511).jpg", ["ch04_hezekiah"], "Pool of Siloam · excavated steps", "photo", ""),
    "siloam_inscr": ("Siloam Inscription 2.jpg", ["ch04_hezekiah"],
                     "Siloam Inscription · original in Istanbul Archaeology Museums", "replica",
                     "Commons description: photo of a REPLICA — keep the Replica tag."),
    "bulla_yehozarah": ("Bulla of Yehozarah, son of Hilkiah, servant of Hezekiah, 8th century BC.jpg", ["ch04_hezekiah"],
                        "Seal impression of Yehozarah son of Hilkiah, servant of Hezekiah", "photo",
                        "NOT the king's own seal — a royal official's. Pair with the labelled Illustration of Hezekiah's seal."),
    "assyrian_relief": ("Bas-Relief of Late Assyrian Empire.jpg", ["ch05_lachish_reliefs"],
                        "Late Assyrian relief · British Museum, London", "photo", "Same file as bm_assyrian."),
    "lachish_relief_a": ("Lachish Relief, British Museum 3.jpg", ["ch05_lachish_reliefs"],
                         "Lachish Reliefs · Sennacherib's palace, Nineveh · British Museum", "photo", ""),
    "lachish_relief_b": ("Lachish Relief, British Museum 13.jpg", ["ch05_lachish_reliefs"],
                         "Lachish Reliefs, detail · British Museum", "photo", ""),
    "lachish_ramp": ("Tel Lachish siege ramp.jpg", ["ch05_lachish_reliefs"], "Tel Lachish · the Assyrian siege ramp", "photo", ""),
    "taylor_prism": ("Taylor Prism-2.jpg", ["intro", "ch06_sennacherib_prism"],
                     "Taylor Prism · annals of Sennacherib · British Museum", "photo", ""),
    "ketef_hinnom": ("Ketef hinom scrolls.JPG", ["intro", "ch07_ketef_hinnom"],
                     "Ketef Hinnom silver scrolls · Israel Museum, Jerusalem", "photo", ""),
    "bab_chronicle": ("The cuneiform inscription highlights the conquest of Jerusalem and the surrender of Jehoiakim, king of Judah, in 597 BCE. From Babylon, Iraq.jpg",
                      ["ch08_babylon_chronicle"], "Babylonian Chronicle (ABC 5) · British Museum", "photo", ""),
    "lachish_letter3": ("Lachish letter No. 3 LOC matpc.00257.jpg", ["intro", "ch08_babylon_chronicle"],
                        "Lachish Letter 3 · Matson Collection, Library of Congress", "photo",
                        "The quote on screen is from Letter 4 — caption this image as Letter 3, never as Letter 4."),
    "jehoiachin": ("Jehoiachin Ration Tablet.JPG", ["ch09_jehoiachin"],
                   "Jehoiachin ration tablet · Vorderasiatisches Museum, Berlin", "photo", ""),
    "ishtar": ("Ishtar Gate - Pergamon Museum - Joy of Museums - 5.jpg", ["ch09_jehoiachin"],
               "Ishtar Gate, reconstructed · Pergamon Museum, Berlin", "photo", ""),
    "cyrus": ("Cyrus Cylinder, Babylon, Iraq, mid 500s BC, cuneiform on clay - British Museum - DSC01316.jpg", ["intro", "ch10_cyrus"],
              "Cyrus Cylinder · after 539 BC · British Museum", "photo", ""),
    "isaiah_scroll": ("The Great Isaiah Scroll MS A (1QIsa) - Google Art Project.jpg", ["intro", "ch11_dead_sea_scrolls"],
                      "Great Isaiah Scroll (1QIsaᵃ) · Israel Museum, Jerusalem", "photo",
                      "63,744 px panorama: exported as 3 crops (isaiah_scroll_1..3) for a horizontal pan."),
    "qumran_cave": ("Cave in Qumran historical place bible scrolls.jpg", ["ch11_dead_sea_scrolls"], "Qumran caves", "photo", ""),
    "caiaphas": ("Limestone Ossuary of \"Joseph Son of Caiaphas\" Jerusalem, 1st Century AD (41409261800).jpg", ["ch12_caiaphas"],
                 "Ossuary of \"Joseph son of Caiaphas\" · Israel Museum, Jerusalem", "photo", ""),
    "pilate": ("Pontius Pilate Inscription.JPG", ["intro", "ch13_pilate"], "Pilate Stone · Caesarea Maritima", "photo",
               "CHECK before Ch13: original (Israel Museum) or the replica on site at Caesarea? Add the Replica tag if so."),
    "caesarea": ("Caesarea - Roman theatre (14) (37125049536).jpg", ["ch13_pilate"], "Roman theatre · Caesarea Maritima", "photo", ""),
    "heel": ("Nail & Heel Bone Only Known Evidence of Crucifixion, Jerusalem, 1st C. AD (29347803498).jpg", ["intro", "ch14_yehohanan"],
             "Heel bone with crucifixion nail · Giv'at ha-Mivtar · Israel Museum", "photo",
             "CHECK: the Israel Museum displays a replica; add the Replica tag once confirmed."),
    "gallio": ("Delphes Gallion.jpg", ["outro"], "Gallio inscription, fragment · Delphi Archaeological Museum", "photo",
               "Only 953 px wide: use small/framed, never full-screen."),
}
# Clean author names where the Commons Artist field is messy.
AUTHOR_FIX = {
    "P1120871 Louvre stèle de Mésha AO5066 détail rwk.JPG": "Mbzt",
    "Taylor Prism-2.jpg": "David Castor",
    "Ch. Clermont Ganneau - A. Liebert - btv1b8450339b (1 of 3).jpg": "Alphonse Liébert (BnF)",
    "The Great Isaiah Scroll MS A (1QIsa) - Google Art Project.jpg": "Israel Museum / Google Art Project",
    "Lachish Relief, British Museum 3.jpg": "Mike Peel",
    "Lachish Relief, British Museum 13.jpg": "Mike Peel",
    "Schema of the Mesha Stele.png": "Setreset, after H. F. B. Compston",
    "Mesha Stele drawing.png": "Mark Lidzbarski (1898)",
    "Lachish letter No. 3 LOC matpc.00257.jpg": "Matson Collection, Library of Congress",
}


def save(img, path):
    img = img.convert("RGB")
    w, h = img.size
    s = min(1.0, LONG / max(w, h))
    if s < 1:
        img = img.resize((round(w * s), round(h * s)), Image.LANCZOS)
    img.save(path, "JPEG", quality=88, optimize=True, progressive=True)
    return img.size


def main():
    meta = json.load(open("tools/commons_meta.json"))
    os.makedirs(OUT_IMG, exist_ok=True)
    out = {}
    for slug, (fname, chapters, caption, kind, note) in A.items():
        m = meta[fname]
        img = Image.open(os.path.join(SRC, fname))
        if slug == "isaiah_scroll":   # panorama: three readable crops
            w, h = img.size
            sizes = []
            for k, x0 in enumerate((0.08, 0.42, 0.76), start=1):
                crop = img.crop((int(w * x0), 0, int(w * x0) + int(h * 2.4), h))
                sizes.append(save(crop, f"{OUT_IMG}/{slug}_{k}.jpg"))
            size = sizes[0]
        else:
            size = save(img, f"{OUT_IMG}/{slug}.jpg")
        author = AUTHOR_FIX.get(fname, m["author"])
        out[slug] = {"src": f"img/{slug}.jpg", "w": size[0], "h": size[1], "chapters": chapters, "caption": caption,
                     "kind": kind, "note": note, "commons_file": fname, "commons_page": m["commons_page"],
                     "author": author, "license": m["license"], "license_url": m["license_url"],
                     "credit": f"{author} · {m['license']} · Wikimedia Commons"}
    json.dump(out, open(OUT_JSON, "w"), indent=1, ensure_ascii=False)
    print(len(out), "assets ->", OUT_JSON)


if __name__ == "__main__":
    main()
