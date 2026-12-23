"""Shot 3a: inside the clock. The wheels of the going train step on, one tooth at a time.

    python blender/gears.py --out out/plates     # gears_0000.png ...

The real mechanism stands in a room below the dials. Putting the lit dial behind it is a picture,
not a floor plan.
"""
import math

import bpy
import numpy as np
from common import FONT, area, args, camera, render, reset, setup, wanted, world

import tower
from tower import TAU, Mesh, bar, circle, metal

a = args()
sc = reset()
TICKS, TICK_FRAMES = 3, 8


def wheel(name, x, z, y, radius, teeth, spokes, thick, mat, phase=0.0):
    """A cast wheel: toothed rim, tapered spokes, hub. Its origin is the arbor, so it can turn."""
    depth = TAU * radius / teeth * 0.62
    outer = []
    for i in range(teeth):
        for da, r in ((-0.34, radius - depth * 0.55), (-0.27, radius - depth * 0.1), (-0.13, radius + depth * 0.45),
                      (0.13, radius + depth * 0.45), (0.27, radius - depth * 0.1), (0.34, radius - depth * 0.55)):
            t = TAU * (i + da + phase) / teeth
            outer.append((r * math.sin(t), r * math.cos(t)))
    n = len(outer)
    inner = [(radius * 0.84 * math.sin(math.atan2(px, pz)), radius * 0.84 * math.cos(math.atan2(px, pz))) for px, pz in outer]
    mb = Mesh()
    s = len(mb.v)
    for h in (0, thick):
        mb.v += [(px, -h, pz) for px, pz in outer] + [(px, -h, pz) for px, pz in inner]
    for i in range(n):
        j = (i + 1) % n
        o0, i0, o1, i1 = s, s + n, s + 2 * n, s + 3 * n
        mb.f += [(o1 + i, o1 + j, i1 + j, i1 + i), (o0 + j, o0 + i, i0 + i, i0 + j),
                 (o0 + i, o0 + j, o1 + j, o1 + i), (i0 + j, i0 + i, i1 + i, i1 + j)]
    mb.sweep(circle(radius * 0.87, 120), [(-radius * 0.035, thick), (-radius * 0.02, thick * 1.25), (radius * 0.02, thick * 1.25), (radius * 0.035, thick)], closed=True)
    for k in range(spokes):
        t = TAU * k / spokes
        d = np.array([math.sin(t), math.cos(t)])
        mb.sweep([d * q for q in np.linspace(radius * 0.1, radius * 0.86, 9)], bar(radius * 0.085, thick * 0.8, radius * 0.012),
                 scale=[1.25 - 0.45 * math.sin(math.pi * q) for q in np.linspace(0, 1, 9)], base=thick * 0.1)
    mb.fan(circle(radius * 0.17, 40), thick * 1.5, 0, 0.12)
    mb.fan(circle(radius * 0.075, 24), thick * 2.4, 0, 0.15)
    ob = mb.build(name, mat)
    ob.location = (x, y, z)
    return ob


def mesh_pair(ob_a, ra, ta, angle, rb, tb, y, name, spokes, thick, mat):
    """Place a wheel in mesh with another one, in the given direction, with the teeth interleaved."""
    x = ob_a.location.x + (ra + rb) * math.sin(angle)
    z = ob_a.location.z + (ra + rb) * math.cos(angle)
    pa = (angle / TAU * ta) % 1.0
    pb = ((angle + math.pi) / TAU * tb) % 1.0
    return wheel(name, x, z, y, rb, tb, spokes, thick, mat, phase=(pb + pa + 0.5) % 1.0)


BRASS = metal("brass", (0.80, 0.50, 0.17), 0.26, bump=0.08, patch=0.35)
BRONZE = metal("bronze", (0.52, 0.27, 0.10), 0.34, bump=0.12, patch=0.4)
STEEL = metal("steel", (0.36, 0.38, 0.42), 0.24, bump=0.06, patch=0.4)
CAST = metal("cast", (0.018, 0.035, 0.050), 0.42, metallic=0.6, coat=0.25)
wheels = []


def add(ob, teeth, sign):
    wheels.append((ob, teeth, sign))
    return ob


g1 = add(wheel("great", -0.55, -0.75, 0.0, 1.30, 72, 6, 0.10, BRASS), 72, 1)
g2 = add(mesh_pair(g1, 1.30, 72, math.radians(38), 0.65, 36, 0.0, "second", 5, 0.11, BRONZE), 36, -1)
g3 = add(mesh_pair(g2, 0.65, 36, math.radians(-42), 0.90, 50, 0.0, "third", 6, 0.09, BRASS), 50, 1)
g4 = add(mesh_pair(g1, 1.30, 72, math.radians(128), 0.45, 25, 0.0, "pinion", 5, 0.13, STEEL), 25, -1)
f1 = add(wheel("front", 0.95, -1.75, -0.75, 0.95, 40, 5, 0.12, BRONZE), 40, -1)
f2 = add(mesh_pair(f1, 0.95, 40, math.radians(-70), 0.55, 23, -0.75, "front2", 5, 0.12, STEEL), 23, 1)
b1 = add(wheel("back", 0.75, 0.10, 0.75, 1.55, 64, 7, 0.12, BRONZE), 64, 1)
b2 = add(mesh_pair(b1, 1.55, 64, math.radians(-75), 0.80, 33, 0.75, "back2", 6, 0.12, BRASS), 33, -1)

frame = Mesh()
for z in (-2.55, 1.95):
    frame.box(-3, 3, z - 0.11, z + 0.11, -0.45, -0.30)
    frame.box(-3, 3, z - 0.07, z + 0.07, 0.42, 0.52)
for x in (-1.75, 1.85):
    frame.box(x - 0.1, x + 0.1, -4, 4, -0.45, -0.30)
for ob, _, _ in wheels[:4]:
    frame.fan(circle(0.055, 20, (ob.location.x, ob.location.z)), 0.75, -0.3)
frame.build("frame", CAST, smooth=False, bevel=0.015)
for x in (-1.75, 1.85):
    for z in (-2.55, 1.95):
        nut = Mesh()
        nut.fan(circle(0.075, 6, (x, z)), 0.06, 0.52, 0.1)
        nut.fan(circle(0.03, 16, (x, z)), 0.05, 0.58, 0.1)
        nut.build("nut", BRASS, smooth=False)

# the lit dial from behind: its ironwork is a silhouette and the numerals run backwards
M = {"opal": tower.opal_glass(0.42), "iron": metal("iron", (0.008, 0.014, 0.03), 0.5), "gold": BRASS, "hand": CAST}
before = set(bpy.data.objects)
tower.build_dial(M)
pivot = bpy.data.objects.new("dial", None)
sc.collection.objects.link(pivot)
for ob in set(bpy.data.objects) - before - {pivot}:
    ob.parent = pivot
pivot.location = (0.8, 6.0, 1.2)
pivot.scale = (-1.45, 1.45, 1.45)

world((0.006, 0.007, 0.010))
area((-3.4, -2.8, 2.6), (0, 0, -0.4), 0.8, 210, (1.0, 0.58, 0.24))
area((3.2, -2.2, -3.0), (0.4, 0, -0.6), 0.7, 70, (1.0, 0.50, 0.18))
area((2.6, 2.4, 3.0), (0, 0, 0), 1.2, 260, (1.0, 0.80, 0.52))
area((-3.0, 1.6, -2.0), (0, 0, -0.5), 1.0, 90, (0.35, 0.55, 1.0))
camera((-0.75, -5.6, -1.5), (0.12, 0, -0.42), 34, fstop=1.2, focus=(0.0, -0.1, -0.6), roll=4)
setup(a, 16 / 9, exposure=0.35)
sc.render.use_motion_blur, sc.render.motion_blur_shutter = True, 0.5


def step(k):
    """How far into its tooth the train is: a kick, a small recoil, rest."""
    if k <= 0:
        return 0.0
    t = k / (TICK_FRAMES - 1)
    return 1 - math.exp(-6 * t) * math.cos(8.5 * t)


for ob, teeth, sign in wheels:
    for f in range(-1, TICKS * TICK_FRAMES + 1):
        tick, k = divmod(max(f, 0), TICK_FRAMES)
        ob.rotation_euler = (0, sign * TAU / teeth * (tick + step(k)), 0)
        ob.keyframe_insert("rotation_euler", frame=f)

for f in range(TICKS * TICK_FRAMES):
    if wanted(a, f"gears_{f:04d}"):
        render(a, f"gears_{f:04d}", frame=f)
