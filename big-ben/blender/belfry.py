"""Shot 4: the bells. They hang still and hammers strike them, as in the real tower.

    python blender/belfry.py --out out/plates --view a|b
      -> bells_a.png                       everything at rest
      -> bells_a_<bell>_<k>.png + .json    each hammer's stroke, only the part of the picture that moves
"""
import math

import bpy
import numpy as np
from common import area, args, camera, link, project, render, reset, setup, wanted, world

from tower import TAU, Mesh, bez, bar, metal, rod

a = args(view="a")
sc = reset()
# mouth diameters shrink as the notes rise; Big Ben hangs behind them
BELLS = {  # name: (diameter, x, y, height of the lip, side its hammer strikes from)
    "G#4": (1.15, -1.12, -0.9, -0.25, -1),
    "F#4": (1.28, 1.10, -0.7, -0.10, 1),
    "E4": (1.45, -1.30, 1.5, 3.35, -1),
    "B3": (1.80, 1.34, 1.7, 3.22, 1),
}
# hammer angle away from the bell, frame by frame; the bell sounds on frame HIT
STROKE = [9, 17, 25, 28, 15, 0, 7, 11, 10, 9]
HIT = 5
OUTER = [(0.500, 0.0), (0.503, 0.02), (0.492, 0.055), (0.468, 0.10), (0.462, 0.108), (0.464, 0.118), (0.452, 0.13), (0.425, 0.18), (0.392, 0.25),
         (0.362, 0.33), (0.338, 0.42), (0.320, 0.51), (0.318, 0.518), (0.322, 0.528), (0.312, 0.54), (0.306, 0.58), (0.310, 0.588), (0.309, 0.602),
         (0.300, 0.615), (0.291, 0.68), (0.272, 0.735), (0.225, 0.775), (0.13, 0.800), (0.0, 0.808)]
INNER = [(0.0, 0.76), (0.12, 0.752), (0.21, 0.72), (0.26, 0.64), (0.285, 0.5), (0.315, 0.36), (0.36, 0.22), (0.41, 0.10), (0.455, 0.03), (0.470, 0.0)]


def lathe(profile, mat, name, seg=112):
    v = [(r * math.cos(TAU * j / seg), r * math.sin(TAU * j / seg), z) for r, z in profile for j in range(seg)]
    f = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(len(profile) - 1) for j in range(seg)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.materials.append(mat)
    return link(bpy.data.objects.new(name, me))


BELL = metal("bell", (0.42, 0.235, 0.095), 0.33, metallic=1.0, bump=0.16, patch=0.45, scale=22)
BIG = metal("big", (0.27, 0.18, 0.095), 0.40, metallic=1.0, bump=0.22, patch=0.5, scale=16)
IRON = metal("iron", (0.030, 0.034, 0.040), 0.42, metallic=0.75, bump=0.2, coat=0.15)
WOOD = metal("wood", (0.10, 0.052, 0.022), 0.60, metallic=0.0, bump=0.6, scale=7)
STONE = metal("wallstone", (0.24, 0.185, 0.115), 0.75, metallic=0.0, bump=0.7, scale=6)
HEAD = metal("head", (0.20, 0.20, 0.21), 0.30, metallic=1.0, bump=0.1)


def box(x0, x1, y0, y1, z0, z1, mat, bevel=0.012):
    mb = Mesh()
    mb.box(x0, x1, z0, z1, -y1, -y0)
    return mb.build("box", mat, smooth=False, bevel=bevel)


def hang(name, d, x, y, z, mat):
    ob = lathe(OUTER + INNER, mat, name)
    ob.location, ob.scale = (x, y, z), (d, d, d)
    top = z + 0.80 * d
    for k in range(4):  # canons: the loops a bell hangs by
        t = math.pi / 4 + k * math.pi / 2
        cu = bpy.data.curves.new("canon", "CURVE")
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", 0.028 * d, 4
        sp = cu.splines.new("BEZIER")
        sp.bezier_points.add(2)
        for bp, (r, h) in zip(sp.bezier_points, ((0.15, -0.02), (0.17, 0.10), (0.05, 0.17))):
            bp.co = (x + r * d * math.cos(t), y + r * d * math.sin(t), top + h * d)
            bp.handle_left_type = bp.handle_right_type = "AUTO"
        cu.materials.append(mat)
        link(bpy.data.objects.new("canon", cu))
    box(x - 0.62 * d, x + 0.62 * d, y - 0.11, y + 0.11, top + 0.15 * d, top + 0.15 * d + 0.26, IRON)
    for s in (-1, 1):
        box(x + s * 0.17 * d - 0.03, x + s * 0.17 * d + 0.03, y - 0.14, y + 0.14, top + 0.02, top + 0.15 * d + 0.30, IRON, 0.006)
    return top + 0.15 * d + 0.26


hammers = {}
for name, (d, x, y, z, side) in BELLS.items():
    beam = hang(name, d, x, y, z, BELL)
    box(-4, 4, y - 0.09, y + 0.09, beam, beam + 0.30, IRON)
    # hammer: a pivoted arm outside the bell, its head meeting the sound bow a little towards the camera
    t = math.radians(-52)
    direction = np.array([side * math.cos(t), math.sin(t)])
    strike_r, strike_z = 0.485 * d, z + 0.075 * d
    arm = 0.95 * d
    pivot = bpy.data.objects.new("pivot", None)
    link(pivot)
    pivot.location = (x + direction[0] * (strike_r + 0.24 * d), y + direction[1] * (strike_r + 0.24 * d), strike_z + arm)
    yaw = math.atan2(direction[1], direction[0])
    parts = []
    head = lathe([(0, -0.17 * d), (0.075 * d, -0.17 * d), (0.088 * d, -0.15 * d), (0.088 * d, 0.11 * d), (0.07 * d, 0.15 * d), (0.045 * d, 0.17 * d), (0, 0.172 * d)], HEAD, "head", 40)
    head.rotation_euler = (0, -math.pi / 2, 0)
    head.location = (-0.24 * d + 0.172 * d, 0, -arm)
    parts.append(head)
    shaft = bpy.data.curves.new("arm", "CURVE")
    shaft.dimensions, shaft.bevel_depth, shaft.bevel_resolution = "3D", 0.030 * d, 4
    sp = shaft.splines.new("BEZIER")
    sp.bezier_points.add(2)
    for bp, co in zip(sp.bezier_points, ((0, 0, 0.12 * d), (0.10 * d, 0, -arm * 0.5), (-0.04 * d, 0, -arm))):
        bp.co = co
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    shaft.materials.append(IRON)
    parts.append(link(bpy.data.objects.new("arm", shaft)))
    for ob in parts:
        ob.parent = pivot
    pivot.rotation_mode = "XYZ"
    pin = lathe([(0, -0.16 * d), (0.045 * d, -0.16 * d), (0.045 * d, 0.16 * d), (0, 0.16 * d)], IRON, "pin", 20)
    pin.location, pin.rotation_euler = pivot.location, (math.pi / 2, 0, yaw)
    px, py, pz = pivot.location
    box(px - 0.05, px + 0.05, py - 0.05, py + 0.05, pz, beam + 0.05, IRON, 0.006)

    def swing(deg, p=pivot, yw=yaw):
        p.rotation_euler = (0, -math.radians(deg), yw)

    hammers[name] = (pivot, parts, swing)
    for f in range(-1, len(STROKE) + 1):
        swing(STROKE[min(max(f, 0), len(STROKE) - 1)])
        pivot.keyframe_insert("rotation_euler", frame=f)

beam = hang("BigBen", 2.9, 0.05, 4.6, 0.55, BIG)
box(-5, 5, 4.35, 4.85, beam, beam + 0.5, IRON)
for y in (-1.6, 3.0, 6.4):
    box(-5, 5, y - 0.13, y + 0.13, 6.35, 6.75, IRON)
for x in (-3.1, 3.1):
    box(x - 0.13, x + 0.13, -3, 8, 6.0, 6.4, IRON)
    for y in (-1.6, 3.0, 6.4):
        box(x - 0.12, x + 0.12, y - 0.12, y + 0.12, -4, 6.4, IRON)
for i in range(9):
    box(-5, 5, -2 + i * 1.1, -1.2 + i * 1.1, 7.3, 7.38, WOOD)

# the open belfry arches, with the floodlit night outside
st = Mesh()
w = 1.5
for i in range(-3, 12):
    x = -5.25 + i * w
    st.box(x - 0.17, x + 0.17, -5, 8, -8.6, -7.7)
    st.sweep([(x, -8), (x, 3.0)], rod(0.18, 0.14), base=-7.72)
for i in range(-3, 11):
    x = -5.25 + (i + 0.5) * w
    for s in (-1, 1):
        st.sweep(bez((x + s * 0.62, 2.4), (x + s * 0.62, 3.2), (x + s * 0.24, 3.6), (x, 3.9), 16), rod(0.2, 0.24), base=-7.8)
    for k in range(12):
        st.box(x - 0.66, x + 0.66, -3.4 + k * 0.55, -3.31 + k * 0.55, -8.4, -7.95)
st.box(-11, 11, 3.95, 8, -8.6, -7.8)
st.build("arches", STONE, smooth=False, bevel=0.02)
sky = Mesh()
sky.box(-16, 16, -9, 6, -11.1, -11.0)
import tower  # noqa: E402

sky.build("sky", tower.glow("skyglow", (1.0, 0.46, 0.16), 0.13), smooth=False)

world((0.006, 0.009, 0.018))
area((-3.4, 6.9, 3.4), (-0.6, 0, 1.6), 2.6, 760, (1.0, 0.62, 0.28), 4.0)
area((3.4, 6.9, 2.4), (0.6, 0, 1.6), 2.6, 620, (1.0, 0.56, 0.22), 4.0)
area((-3.0, -4.6, -2.4), (-0.3, 0.6, 1.8), 1.6, 620, (1.0, 0.70, 0.40))
area((3.8, -4.4, 3.4), (0.5, 0.8, 1.8), 1.8, 420, (0.36, 0.56, 1.0))
area((0.0, -0.1, 2.2), (0, 1.6, 3.8), 1.4, 130, (1.0, 0.68, 0.36))
if a.view == "a":
    camera((0.0, -6.5, -1.85), (0.0, 0.9, 0.92), 32, fstop=2.0, focus=(0, 0, 1.0))
else:
    camera((-2.5, -5.6, -1.95), (0.25, 0.9, 1.05), 29, fstop=1.4, focus=(-0.2, 0.2, 1.0), roll=5)
setup(a, 16 / 9, exposure=0.30)
sc.render.use_motion_blur, sc.render.motion_blur_shutter = True, 0.6

v = a.view
if wanted(a, f"bells_{v}_rest"):
    render(a, f"bells_{v}_rest", frame=len(STROKE), meta={"bells": {n: project((q[1], q[2], q[3] + 0.4 * q[0])) for n, q in BELLS.items()}, "hit": HIT, "stroke": len(STROKE)})
for name, (pivot, parts, swing) in hammers.items():
    # the picture changes wherever the hammer passes: take the box round its two extremes
    extremes = []
    for f in (3, HIT):
        sc.frame_set(f)
        bpy.context.view_layer.update()
        for ob in parts:
            ghost = bpy.data.objects.new("ghost", ob.data)
            ghost.matrix_world = ob.matrix_world.copy()
            ghost.hide_render = True
            link(ghost)
            extremes.append(ghost)
    bpy.context.view_layer.update()
    for k in range(len(STROKE) - 1):
        tag = f"bells_{v}_{name.replace('#', 's')}_{k}"
        if wanted(a, tag):
            render(a, tag, objects=extremes, frame=k, margin=0.015)
    for g in extremes:
        bpy.data.objects.remove(g)
