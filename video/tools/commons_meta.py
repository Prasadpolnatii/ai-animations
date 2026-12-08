"""Fetch Wikimedia Commons author/license metadata for every file in assets_src/ (one batched API call).
usage: python3 commons_meta.py ASSETS_SRC_DIR OUT_JSON"""
import json, os, re, sys, time, urllib.parse, urllib.request
src, out = sys.argv[1], sys.argv[2]
names = sorted(os.listdir(src))
UA = "ai-animations-doc/0.1 (documentary credits; low-volume)"
def strip(h):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", h or "")).strip()
res = {}
for k in range(0, len(names), 40):
    titles = "|".join("File:" + n for n in names[k:k + 40])
    q = urllib.parse.urlencode({"action": "query", "format": "json", "prop": "imageinfo",
                                "iiprop": "extmetadata|size|url", "titles": titles, "formatversion": 2})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php", data=q.encode(), headers={"User-Agent": UA})) as r:
                data = json.load(r); break
        except urllib.error.HTTPError as e:
            if e.code == 429: time.sleep(int(e.headers.get("retry-after", 10)) + 2); continue
            raise
    norm = {n["to"]: n["from"] for n in data["query"].get("normalized", [])}
    for p in data["query"]["pages"]:
        title = norm.get(p["title"], p["title"])
        fname = title[5:]
        if "imageinfo" not in p:
            res[fname] = {"missing": True}; continue
        ii = p["imageinfo"][0]; m = ii.get("extmetadata", {})
        g = lambda key: strip(m.get(key, {}).get("value"))
        res[fname] = {"commons_page": ii.get("descriptionurl"), "width": ii.get("width"), "height": ii.get("height"),
                      "author": g("Artist"), "credit": g("Credit"), "license": g("LicenseShortName"),
                      "license_url": g("LicenseUrl"), "usage_terms": g("UsageTerms"),
                      "attribution_required": g("AttributionRequired"), "description": g("ImageDescription")[:300],
                      "date": g("DateTimeOriginal")}
    time.sleep(3)
json.dump(res, open(out, "w"), indent=1, ensure_ascii=False)
for n in names:
    r = res.get(n, {"missing": True})
    print(("MISSING " if r.get("missing") else f"{r['license']:<14} ") + n + ("" if r.get("missing") else f"  — {r['author'][:50]}"))
