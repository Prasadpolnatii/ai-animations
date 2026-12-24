"""Photographed rock, sand and masonry for the film's surfaces: Poly Haven, CC0 (https://polyhaven.com/license).

    python assets/textures.py OUT_DIR
"""
import concurrent.futures as cf, json, os, sys, urllib.request

OUT = sys.argv[1]
FULL, FLAT = ["Diffuse", "nor_gl", "Displacement"], ["Diffuse", "nor_gl"]
WANT = {"sandstone_cracks": FULL, "worn_rock_natural_01": FULL, "cliff_side": FULL, "old_sandstone_02": FULL, "sandy_gravel_02": FULL, "sandstone_blocks_04": FULL, "medieval_blocks_05": FULL, "gravelly_sand": FLAT, "dense_sand": FLAT, "yellow_stone_wall": FLAT, "monastery_stone_floor": FLAT}


def read(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "film-textures/1.0"}), timeout=120).read()


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = []
    for name, maps in WANT.items():
        missing = [m for m in maps if not os.path.exists(f"{OUT}/{name}-{m}.jpg")]
        if missing:
            files = json.loads(read(f"https://api.polyhaven.com/files/{name}"))
            jobs += [(files[m]["2k"]["jpg"]["url"], f"{OUT}/{name}-{m}.jpg") for m in missing]
    def get(job):
        data = read(job[0]); open(job[1], "wb").write(data); return job[1], len(data)
    with cf.ThreadPoolExecutor(6) as ex:
        for f, n in ex.map(get, jobs):
            print(f, n)


main()
