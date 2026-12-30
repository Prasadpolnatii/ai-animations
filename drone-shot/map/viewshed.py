"""What can a man see from the top of Nebo? Straight lines of sight over the real heights, with the curve of the Earth and the usual bending of light in the air.

    DEM_CACHE=... python3 map/viewshed.py            prints the places of Deuteronomy 34:1-3; seen(...) is also used by build_land.py
"""
import numpy as np
from heights import NEBO, R, at, here, where

BEND = .13; REAL = R / (1 - BEND)                                      # the air bends light: the Earth seems a little less curved
SPUR, TOP = (31.76607, 35.72912), (31.74213, 35.76104)                   # Ras es-Siyagha; the highest crest of the mountain, three kilometres behind it


def sweep(spot=SPUR, eye=1.7, far=215e3, step=60.0, rays=7200, lift=0.0):
    """For every direction and distance: height of the land, and how far (in metres) the line of sight passes above the ground there. 0 or less: seen."""
    x0, z0 = here(*spot); r = np.arange(step, far, step); a = np.radians(np.arange(rays) * 360 / rays); h0 = float(at(*spot)) + eye + lift; H = np.empty((rays, len(r)), np.float32)
    for i in range(0, rays, 600): la, lo = where(x0 + np.outer(np.sin(a[i : i + 600]), r), z0 - np.outer(np.cos(a[i : i + 600]), r)); H[i : i + 600] = at(la, lo)
    t = (H - r**2 / (2 * REAL) - h0) / r; high = np.maximum.accumulate(t, 1); before = np.concatenate([np.full((rays, 1), -9.0), high[:, :-1]], 1); return r, a, H, (before - t) * r, h0


if __name__ == "__main__":
    P = {"Jericho": (31.871, 35.444, 1500), "Jordan at Jericho": (31.838, 35.548, 900), "Dead Sea, north": (31.70, 35.55, 3000), "Dead Sea, south": (31.35, 35.50, 3000), "Mount of Olives": (31.7785, 35.2445, 700), "Jerusalem, temple hill": (31.778, 35.2354, 250), "Bethlehem": (31.705, 35.205, 900), "Hebron": (31.527, 35.10, 2500), "Gilead, Jebel Osha": (32.06, 35.70, 2500), "Gilead, Ajlun": (32.33, 35.72, 5000), "Mount Gerizim (Ephraim)": (32.20, 35.273, 900), "Mount Ebal (Manasseh)": (32.234, 35.272, 900), "Baal Hazor (Ephraim)": (31.977, 35.294, 900), "Tabor": (32.6872, 35.3905, 700), "Naphtali, Mount Meron": (32.997, 35.413, 2500), "Sea of Galilee": (32.80, 35.59, 5000), "Dan": (33.2488, 35.652, 1200), "Hermon": (33.416, 35.857, 3500), "Coast at Ashdod": (31.80, 34.64, 2500), "Coast at Joppa": (32.05, 34.745, 2500), "Beersheba (Negev)": (31.25, 34.79, 2500), "Arad (Negev)": (31.28, 35.125, 2500), "Zoar": (31.03, 35.47, 1500), "Sodom mountain": (31.08, 35.395, 1500)}
    for name, spot in (("the spur, Ras es-Siyagha", SPUR), ("the highest crest", TOP)):
        r, a, H, over, h0 = sweep(spot); x0, z0 = here(*spot); X, Z = x0 + np.outer(np.sin(a), r), z0 - np.outer(np.cos(a), r); print(f"\n{name}: eye at {h0:.0f} m")
        for n, (la, lo, rad) in P.items():
            x, z = here(la, lo); d = np.hypot(X - x, Z - z) < rad; s = over[d] <= 2; print(f"  {n:26s} {np.hypot(x - x0, z - z0) / 1000:6.1f} km  land {H[d].min():6.0f} to {H[d].max():5.0f} m   seen {100 * s.mean():5.1f} %   " + ("" if s.any() else f"hidden: one would have to rise {over[d].min():.0f} m there"))
        sea = (H <= .5) & (X < -60e3) & (np.abs(Z) < 190e3); print("  Mediterranean water seen: %.3f %%" % (100 * (over[sea] <= 2).mean()), "| lowest line of sight above it:", round(float(over[sea].min())), "m")
