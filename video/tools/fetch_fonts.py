"""Self-host the Google Fonts used by the film (all SIL Open Font License) into public/fonts/.
Headless Chrome in the cloud sandbox can't verify fonts.gstatic.com through the proxy, and local
files make every render reproducible offline. Writes src/data/fonts.json for src/theme.ts.
usage: python3 tools/fetch_fonts.py"""
import json, os, re, urllib.request
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
FAMILIES = [
    "Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600",
    "IBM+Plex+Sans:wght@400;500;600",
    "IBM+Plex+Mono:wght@400;500",
    "Noto+Sans+Phoenician",
    "Noto+Serif+Hebrew:wght@500",
    # v2 "Stone & Scroll"
    "Figtree:wght@500;700;800;900",
    "Playfair+Display:ital,wght@0,700;0,800;1,700",
    "Libre+Caslon+Text:ital,wght@0,400;0,700;1,400",
    # flat editorial maps
    "Barlow+Condensed:ital,wght@0,500;0,600;0,700;0,800;1,500;1,600",
]
KEEP = {"latin", "latin-ext", "phoenician", "hebrew"}
os.makedirs("public/fonts", exist_ok=True)
faces = []
for fam in FAMILIES:
    css = urllib.request.urlopen(urllib.request.Request(
        f"https://fonts.googleapis.com/css2?family={fam}&display=block", headers={"User-Agent": UA})).read().decode()
    for subset, body in re.findall(r"/\* ([\w-]+) \*/\s*@font-face \{(.*?)\}", css, re.S):
        if subset not in KEEP:
            continue
        g = lambda k: re.search(k + r":\s*([^;]+);", body).group(1).strip()
        family = g("font-family").strip("'\"")
        style, weight = g("font-style"), g("font-weight")
        url = re.search(r"url\((https://[^)]+)\)", body).group(1)
        rng = g("unicode-range")
        fname = f"{family.replace(' ', '')}-{weight}{'i' if style == 'italic' else ''}-{subset}.woff2"
        urllib.request.urlretrieve(url, f"public/fonts/{fname}")
        faces.append({"family": family, "style": style, "weight": weight, "subset": subset, "file": f"fonts/{fname}", "unicodeRange": rng})
json.dump(faces, open("src/data/fonts.json", "w"), indent=1)
print(len(faces), "faces")
