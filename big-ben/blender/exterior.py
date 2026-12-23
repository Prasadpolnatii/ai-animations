"""The tower in its city: Parliament, Westminster Bridge and the Thames at night.

    python blender/exterior.py --out out/plates
      -> city_back.png    shot 2: tower, Parliament, river (alpha sky)
      -> city_bridge.png  shot 2: the bridge in front (alpha), + .json with the road's place in the picture
      -> parliament.png   shot 6: a tall picture, from the lit windows up to the clock (alpha sky)

The palace is a simplified recreation: the right rhythm of bays, buttresses and pinnacles, not a survey.
"""
import math
import random

import bpy
import numpy as np
from common import FONT, area, args, camera, project, render, reset, setup, tower_lights, wanted, world

import tower
from tower import Mesh, bez, circle, glow, metal, polar, rod

a = args()
sc = reset()
rnd = random.Random(7)
GROUND = -55.0

M, hour, minute = tower.build(font=FONT, drops=False, glass=0.8)
tower.pose(hour, 300 - 0.12)
tower.pose(minute, -1.5)
for ob in [o for o in bpy.data.objects if o.name.startswith("roof")]:
    bpy.data.objects.remove(ob)

# --- the rest of the tower: long panelled shaft, iron roof, lantern, spire ---
st, gold = Mesh(), Mesh()
Z1 = -13.9
st.box(-5.4, 5.4, GROUND, Z1, -1.0, -0.2)
for i in range(10):
    x = -4.6 + i * 9.2 / 9
    st.sweep([(x, GROUND), (x, Z1)], [(-0.13, -0.25), (-0.13, 0.0), (-0.05, 0.1), (0.05, 0.1), (0.13, 0.0), (0.13, -0.25)])
for s in (-1, 1):
    for dx, wd, h in ((5.12, 0.6, 0.12), (5.12, 0.3, 0.38), (4.75, 0.16, 0.2), (5.5, 0.16, 0.2)):
        st.box(s * dx - wd / 2, s * dx + wd / 2, GROUND, Z1, -1.2, h)
for z in np.arange(-50, -14, 7.2):
    st.sweep([(-5.7, z), (5.7, z)], [(-0.16, -0.2), (-0.16, 0.25), (0, 0.42), (0.16, 0.25), (0.16, -0.2)])
win = Mesh()
for z in np.arange(-48.5, -15, 7.2):
    for x in (-2.55, 0.0, 2.55):
        for q in (-0.13, 0.13):
            win.box(x + q - 0.09, x + q + 0.09, z + 1.2, z + 4.0, -0.2, -0.17)
st.build("shaft", M["stone"], smooth=False)
win.build("shaft_windows", M["window"], smooth=False)
gold.build("shaft_gold", M["gold"]) if gold.v else None
# one face is built; the other three are instances turned about the tower's axis
AX = 5.75
stage = bpy.data.collections.new("face")
for ob in list(sc.collection.objects):
    sc.collection.objects.unlink(ob)
    stage.objects.link(ob)
for k in (0, -1, 1):
    e = bpy.data.objects.new("face", None)
    e.instance_type, e.instance_collection = "COLLECTION", stage
    ang = k * math.pi / 2
    # rotate about (0, AX)
    e.location = (AX * math.sin(ang), AX - AX * math.cos(ang), 0)
    e.rotation_euler = (0, 0, ang)
    sc.collection.objects.link(e)


def frustum(z0, h0, z1, h1, mat, name, n=4):
    v = [(s * h, AX + t * h, z) for z, h in ((z0, h0), (z1, h1)) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)])
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    sc.collection.objects.link(ob)


SLATE = metal("slate", (0.030, 0.042, 0.060), 0.38, metallic=0.4, bump=0.3, coat=0.3, scale=5)
LANTERN = glow("lantern", (1.0, 0.86, 0.55), 2.2)
frustum(11.0, 5.2, 21.5, 2.75, SLATE, "roof_low")
frustum(21.5, 3.0, 22.0, 3.1, M["gold"], "sill")
frustum(22.0, 2.1, 26.2, 2.1, LANTERN, "ayrton_light")
for s in np.linspace(-2.5, 2.5, 6):
    for f in range(4):
        x, y = ((s, -2.55), (2.55, s), (-s, 2.55), (-2.55, -s))[f]
        mb = Mesh()
        mb.box(x - 0.14, x + 0.14, 22.0, 26.2, -(AX + y) - 0.14, -(AX + y) + 0.14)
        mb.build("post", M["stone"], smooth=False)
frustum(26.2, 3.1, 26.8, 3.0, M["gold"], "eaves")
frustum(26.8, 2.8, 38.6, 0.16, SLATE, "spire")
for z, h in ((30.0, 2.05), (34.0, 1.15)):
    frustum(z, h + 0.12, z + 0.22, h + 0.05, M["gold"], "band")
frustum(38.6, 0.22, 39.0, 0.3, M["gold"], "orb0")
frustum(39.0, 0.10, 41.2, 0.03, M["gold"], "cross")
for row, (z, h) in enumerate(((13.2, 4.75), (16.6, 3.95))):  # little gilded dormers in the roof
    for s in np.linspace(-0.66, 0.66, 4 - row):
        for f in range(2):
            x, y = ((s * h, -h), (h * (-1), s * h))[f]
            mb = Mesh()
            mb.fan([(x - 0.3, z), (x + 0.3, z), (x + 0.3, z + 0.7), (x, z + 1.3), (x - 0.3, z + 0.7)], 0.3, -(AX + y) - 0.1, 0.1)
            if f == 0:
                mb.build("dormer", M["gold"], smooth=False)

# --- the palace ---
stone = M["stone"]
lit, ln, lb = tower._nodes("lit_windows")
geo, ramp, ma = ln.nodes.new("ShaderNodeNewGeometry"), ln.nodes.new("ShaderNodeValToRGB"), ln.nodes.new("ShaderNodeMath")
ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (1.0, 0.50, 0.16, 1), (1.0, 0.68, 0.34, 1)
ma.operation = "MULTIPLY_ADD"
ma.inputs[1].default_value, ma.inputs[2].default_value = 0.45, 0.75
ln.links.new(geo.outputs["Random Per Island"], ramp.inputs["Fac"])
ln.links.new(ramp.outputs["Color"], lb.inputs["Emission Color"])
ln.links.new(geo.outputs["Random Per Island"], ma.inputs[0])
ln.links.new(ma.outputs[0], lb.inputs["Emission Strength"])
lb.inputs["Base Color"].default_value, lb.inputs["Roughness"].default_value = (0.02, 0.02, 0.03, 1), 0.1

wall, panes, unlit = Mesh(), Mesh(), Mesh()
FY = -13.0  # river front
BAY = 4.6
X0 = -14.0
bays = 48


def pinnacle(x, h, z, size):
    wall.box(x - size, x + size, z, z + 2.2 * size * 2, h - 2 * size, h)
    s = len(wall.v)
    zt = z + 4.4 * size
    wall.v += [(x - size * 1.3, -h, zt), (x + size * 1.3, -h, zt), (x + size * 1.3, -h + 2.6 * size, zt), (x - size * 1.3, -h + 2.6 * size, zt), (x, -h + 1.3 * size, zt + 8 * size)]
    wall.f += [(s, s + 1, s + 4), (s + 1, s + 2, s + 4), (s + 2, s + 3, s + 4), (s + 3, s, s + 4)]


for i in range(bays + 1):
    x = X0 - i * BAY
    H = -FY
    wall.box(x - 0.42, x + 0.42, GROUND + 3, -26.5, H - 1.0, H + 0.75)
    wall.box(x - 0.26, x + 0.26, -26.5, -24.6, H - 0.4, H + 0.55)
    pinnacle(x, H + 0.55, -24.6, 0.30)
    if i == bays:
        break
    xc = x - BAY / 2
    for z, hh in ((-48.6, 4.4), (-41.6, 6.2), (-33.2, 4.4)):  # three storeys of traceried windows
        bright = (i < 5 and z < -40) or rnd.random() < 0.62  # where the members are, the lights are on
        for q in (-1.15, 0.0, 1.15):
            for part in range(3):
                z0 = z + part * hh / 3
                (panes if bright else unlit).box(xc + q - 0.44, xc + q + 0.44, z0 + 0.07, z0 + hh / 3 - 0.07, H - 0.55, H - 0.5)
            for s in (-1, 1):
                wall.sweep(bez((xc + q + s * 0.5, z + hh - 0.6), (xc + q + s * 0.5, z + hh - 0.1), (xc + q + s * 0.2, z + hh + 0.05), (xc + q, z + hh + 0.2), 8), rod(0.13, 0.2), base=H - 0.5)
        for q in (-1.72, -0.575, 0.575, 1.72):
            wall.box(xc + q - 0.09, xc + q + 0.09, z - 0.2, z + hh + 0.3, H - 0.6, H - 0.2)
        wall.box(xc - 1.9, xc + 1.9, z + hh + 0.15, z + hh + 0.9, H - 0.7, H - 0.1)
        wall.box(xc - 1.9, xc + 1.9, z + hh + 0.9, z + hh + 1.2, H - 0.7, H + 0.22)
        for q in np.linspace(-1.6, 1.6, 9):
            wall.box(xc + q - 0.06, xc + q + 0.06, z + hh + 0.25, z + hh + 0.85, H - 0.12, H - 0.02)
    wall.box(x - BAY, x, -28.0, -26.9, H - 0.8, H + 0.1)
    for q in np.linspace(-1.75, 1.75, 6):  # pierced parapet
        wall.box(xc + q - 0.2, xc + q + 0.2, -26.9, -26.0, H - 0.4, H - 0.05)
wall.box(X0 - bays * BAY - 1, X0 + 1, GROUND, -27.0, 1.0, 12.35)
for x, wd, top in ((-20, 3.2, -14), (-41, 3.0, -15.5), (-108, 4.4, -9), (-131, 4.4, -9), (-225, 4.4, -9)):  # turrets
    H = -FY
    wall.box(x - wd, x + wd, GROUND, top, H - 2 * wd, H - 0.6)
    for sx in (-1, 1):
        wall.box(x + sx * wd - 0.6, x + sx * wd + 0.6, GROUND, top + 2.4, H - 1.6, H + 0.2)
        pinnacle(x + sx * wd, H + 0.2, top + 2.4, 0.5)
    for z in np.arange(-24.5, top - 4, 6.0):
        for q in np.linspace(-0.6, 0.6, 3) * wd:
            panes.box(x + q - 0.4, x + q + 0.4, z, z + 3.6, H - 0.6, H - 0.55)
    for z in np.arange(-24.5, top + 1, 6.0):
        wall.box(x - wd - 0.2, x + wd + 0.2, z - 0.9, z - 0.5, H - 1.0, H - 0.3)
# members at the lower windows, mid-argument: pairs who face each other, arms going
folk = Mesh()
POSES = {  # elbow and hand, measured from the shoulder, in the direction the figure faces
    "point": ((0.30, -0.04), (0.66, 0.08)),
    "fist": ((0.32, 0.02), (0.38, 0.42)),
    "plead": ((0.28, -0.18), (0.60, -0.02)),
    "hip": ((-0.34, -0.24), (-0.14, -0.44)),
    "down": ((-0.05, -0.30), (0.05, -0.60)),
}


def limb(p, q, w0, w1, H):
    d = (np.array(q) - np.array(p)) / max(np.hypot(q[0] - p[0], q[1] - p[1]), 1e-6)
    nx, nz = -d[1], d[0]
    folk.fan([(p[0] + nx * w0, p[1] + nz * w0), (p[0] - nx * w0, p[1] - nz * w0), (q[0] - nx * w1, q[1] - nz * w1), (q[0] + nx * w1, q[1] + nz * w1)], 0.01, H)
    for c, r in ((p, w0), (q, w1)):
        folk.fan(circle(r, 10, c), 0.01, H)


def member(x, z, H, face, front, back, h=2.15, lean=0.05):
    """A person in outline, a little larger than life so they read on a phone."""
    u = h / 1.8
    X = lambda v: x + face * v * u  # noqa: E731
    Z = lambda v: z + v * u  # noqa: E731
    folk.fan([(X(-0.20), z), (X(0.18), z), (X(0.20 + lean), Z(0.95)), (X(0.25 + lean), Z(1.33)), (X(0.19 + lean), Z(1.43)), (X(0.07 + lean), Z(1.48)), (X(-0.07 + lean), Z(1.48)), (X(-0.20 + lean), Z(1.43)), (X(-0.26 + lean), Z(1.33)), (X(-0.20), Z(0.95))], 0.01, H)
    folk.fan([(X(-0.06 + lean), Z(1.44)), (X(0.07 + lean), Z(1.44)), (X(0.07 + lean), Z(1.58)), (X(-0.06 + lean), Z(1.58))], 0.01, H)
    folk.fan([(X(0.02 + lean * 1.3 + 0.125 * math.cos(t)), Z(1.68 + 0.145 * math.sin(t))) for t in np.linspace(0, 2 * math.pi, 16, endpoint=False)], 0.01, H)
    folk.fan([(X(0.12 + lean * 1.3), Z(1.71)), (X(0.185 + lean * 1.3), Z(1.66)), (X(0.12 + lean * 1.3), Z(1.63))], 0.01, H)
    for name in (front, back):
        (ex, ez), (hx, hz) = POSES[name]
        s0 = (X(0.02 + lean), Z(1.37))
        e, hd = (X(0.02 + lean + ex), Z(1.37 + ez)), (X(0.02 + lean + hx), Z(1.37 + hz))
        limb(s0, e, 0.075 * u, 0.055 * u, H)
        limb(e, hd, 0.055 * u, 0.045 * u, H)


ROWS = [("point", "hip", "plead", "down"), ("fist", "down", "point", "hip"), ("plead", "hip", "fist", "down"), ("point", "down", "fist", "hip"), ("fist", "hip", "plead", "down")]
for i in range(5):
    for r, z in enumerate((-48.6, -41.6)):
        xc, H = X0 - (i + 0.5) * BAY, -FY - 0.49
        f1, b1, f2, b2 = ROWS[(i * 2 + r) % 5]
        member(xc - 1.02, z + 0.1, H, 1, f1, b1, h=2.4)
        member(xc + 1.0, z + 0.1, H, -1, f2, b2, h=2.3)
        folk.box(xc - 1.7, xc + 1.7, z, z + 1.02, H - 0.005, H + 0.03)  # the desk between them and the window
folk.build("members", glow("black", (0, 0, 0), 0.0), smooth=False)
wall.build("palace", stone, smooth=False)
panes.build("panes", lit, smooth=False)
unlit.build("unlit", metal("darkglass", (0.012, 0.016, 0.026), 0.08, metallic=0.0, bump=0.0, patch=0.0, coat=0.6), smooth=False)
roofs = Mesh()
s = len(roofs.v)
roofs.v += [(X0, FY + 1.2, -26.5), (X0 - bays * BAY, FY + 1.2, -26.5), (X0 - bays * BAY, 0, -20.0), (X0, 0, -20.0)]
roofs.f.append((s + 1, s, s + 3, s + 2))
roofs.build("roofs", SLATE, smooth=False)

# Victoria Tower, far end
vt = Mesh()
vx, vy, vh = -248, 14, 11.5
vt.box(vx - vh, vx + vh, GROUND, 34, -(vy + vh), -(vy - vh))
for i in range(5):
    x = vx - vh + i * vh / 2
    vt.box(x - 0.7, x + 0.7, GROUND, 36, -(vy - vh), -(vy - vh) + 1.2)
vt.build("victoria_tower", stone, smooth=False)

# terrace, river
terr = Mesh()
terr.box(-300, 16, GROUND - 6, GROUND + 3, 13.2, 27)
terr.box(-300, 16, GROUND + 3, GROUND + 4.1, 26.2, 27)
terr.box(14, 90, GROUND - 6, GROUND + 6.4, 5, 27)
terr.build("terrace", stone, smooth=False)
lamps = Mesh()
for i in range(40):
    x = 10 - i * 7.6
    lamps.fan(circle(0.24, 16, (x, GROUND + 7.2)), 0.4, 26.3)
bulb = glow("bulb", (1.0, 0.72, 0.38), 9.0)
lamps.build("terrace_lamps", bulb, smooth=False)

river, rn, rb = tower._nodes("river")
rb.inputs["Base Color"].default_value = (0.004, 0.008, 0.012, 1)
rb.inputs["Roughness"].default_value = 0.10
tc, mp, no, bu = (rn.nodes.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeMapping", "ShaderNodeTexNoise", "ShaderNodeBump"))
mp.inputs["Scale"].default_value = (0.35, 0.9, 1)
no.inputs["Scale"].default_value, no.inputs["Detail"].default_value = 0.55, 6
bu.inputs["Strength"].default_value, bu.inputs["Distance"].default_value = 0.55, 0.5
for p, q in ((tc.outputs["Object"], mp.inputs[0]), (mp.outputs[0], no.inputs["Vector"]), (no.outputs["Fac"], bu.inputs["Height"]), (bu.outputs[0], rb.inputs["Normal"])):
    rn.links.new(p, q)
rme = bpy.data.meshes.new("river")
rme.from_pydata([(-900, -900, GROUND - 4), (900, -900, GROUND - 4), (900, -20, GROUND - 4), (-900, -20, GROUND - 4)], [], [(0, 1, 2, 3)])
rme.materials.append(river)
river_ob = bpy.data.objects.new("river", rme)
sc.collection.objects.link(river_ob)

# --- Westminster Bridge: seven iron arches from the far bank to the tower ---
BR, RAIL = [], []  # RAIL: the near parapet, which hides the wheels of the traffic
GREEN = metal("green", (0.030, 0.085, 0.050), 0.45, metallic=0.3, bump=0.2, coat=0.3)
BX0, BX1, DECK = 26.0, 52.0, GROUND + 7.2
Y_FAR, Y_NEAR = -27.0, -262.0
span = (Y_FAR - Y_NEAR) / 7


def bridge_side(x, face):
    """One iron side, built in the (y, z) plane."""
    v, f = [], []
    for k in range(7):
        y0 = Y_FAR - k * span
        n = 28
        for i in range(n + 1):
            t = i / n
            y = y0 - 1.6 - t * (span - 3.2)
            z = GROUND - 3.4 + 7.6 * math.sin(math.pi * t) ** 0.55
            v += [(x, y, z), (x, y, DECK + 0.1)]
            if i:
                q = len(v)
                f.append((q - 4, q - 2, q - 1, q - 3))
    me = bpy.data.meshes.new("side")
    me.from_pydata(v, [], f)
    me.materials.append(GREEN)
    ob = bpy.data.objects.new("side", me)
    sc.collection.objects.link(ob)
    (RAIL if x == BX0 else BR).append(ob)


def solid(x0, x1, y0, y1, z0, z1, mat, group=None):
    mb = Mesh()
    mb.box(x0, x1, z0, z1, -y1, -y0)
    (BR if group is None else group).append(mb.build("bridge", mat, smooth=False))


bridge_side(BX0, -1)
bridge_side(BX1, 1)
road = metal("road", (0.03, 0.03, 0.032), 0.18, metallic=0.0, bump=0.4, coat=0.5, scale=3)
solid(BX0, BX1, Y_NEAR - 40, Y_FAR + 40, DECK - 0.4, DECK, road)
for x in (BX0, BX1):
    trim, side = Mesh(), RAIL if x == BX0 else BR
    s = -1 if x == BX0 else 1
    solid(x - 0.25, x + 0.25, Y_NEAR - 40, Y_FAR + 8, DECK + 1.15, DECK + 1.32, GREEN, side)
    solid(x - 0.35, x + 0.35, Y_NEAR - 40, Y_FAR + 8, DECK - 0.35, DECK + 0.15, GREEN, side)
    for y in np.arange(Y_NEAR - 38, Y_FAR + 8, 1.05):
        trim.box(x - 0.07, x + 0.07, DECK, DECK + 1.2, -y - 0.30, -y + 0.30)
    for k in range(8):
        y = Y_FAR - k * span
        solid(x - 1.3 + s * 0.6, x + 1.3 + s * 0.6, y - 1.6, y + 1.6, GROUND - 5, DECK + 1.3, stone, side)
    for y in np.arange(Y_FAR - span / 2, Y_NEAR - 30, -span / 2):  # triple-globe lamp standards
        trim.box(x - 0.11, x + 0.11, DECK + 1.2, DECK + 5.6, -y - 0.11, -y + 0.11)
        trim.box(x - 0.9, x + 0.9, DECK + 4.6, DECK + 4.75, -y - 0.07, -y + 0.07)
        for dx, z in ((-0.9, 5.1), (0.9, 5.1), (0, 6.0)):
            c = (x + dx, y, DECK + z)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.34, location=c)
            ob = bpy.context.object
            ob.data.materials.append(bulb)
            side.append(ob)
    side.append(trim.build("bridge_trim", GREEN, smooth=False))

# --- light ---
world((0.010, 0.014, 0.026))
tower_lights()
for f in (-1, 1):  # floods on the side faces
    area((f * 14, AX - 4, -16), (f * 5.6, AX, 2), 3.0, 2600, (1.0, 0.56, 0.20))
for z0 in (-52, -41, -29):  # up the shaft
    for x in (-4.5, 4.5):
        area((x, -7.0, z0), (x * 0.6, 0, z0 + 13), 2.4, 1900, (1.0, 0.56, 0.21))
area((-3, -8, 14), (0, AX, 26), 2.0, 900, (1.0, 0.72, 0.40))
for x in np.arange(-22, -240, -11.5):  # the river front is lit from the terrace
    area((x, FY - 5.5, GROUND + 4.2), (x, FY, -34), 2.2, 1300, (1.0, 0.55, 0.20), 6.0)
area((-248, -30, -30), (-248, 0, 10), 12, 60000, (1.0, 0.58, 0.24))


for y in np.arange(Y_FAR - span / 2, Y_NEAR - 20, -span):  # green floods under the arches, warm light on the deck
    area((BX0 - 9, y, GROUND - 1.5), (BX0, y, GROUND + 5), 3.0, 900, (0.35, 1.0, 0.55), 16.0)
    area(((BX0 + BX1) / 2, y, DECK + 9), ((BX0 + BX1) / 2, y, DECK), 6.0, 1500, (1.0, 0.70, 0.38), 24.0)
area((26, -150, DECK + 7), (31.5, -120, DECK + 2.5), 2.0, 500, (1.0, 0.72, 0.42))

# --- a London bus, rendered once and driven along the bridge in the edit ---
# Seen from the hospital side, the near lane heads for the tower (Britain drives on the left), so we see its tail.
BUS = []
RED = metal("red", (0.55, 0.010, 0.008), 0.28, metallic=0.0, coat=0.8, bump=0.0, patch=0.0)
BLACK = metal("tyre", (0.01, 0.01, 0.01), 0.5, metallic=0.0, bump=0.0, patch=0.0)
CABIN = glow("cabin", (1.0, 0.72, 0.40), 0.55)
bx, by = 31.5, -120.0
for x0, x1, y0, y1, z0, z1, mat in ((-1.25, 1.25, -5.5, 5.5, 0.35, 4.4, RED), (-0.75, 0.75, -5.56, -5.4, 1.35, 1.95, CABIN), (-1.0, 1.0, -5.56, -5.4, 3.0, 3.75, CABIN),
                                    (-1.30, -1.2, -5.0, 5.0, 1.35, 2.2, CABIN), (-1.30, -1.2, -5.2, 5.2, 2.95, 3.8, CABIN), (-0.8, 0.8, -5.57, -5.4, 2.38, 2.76, BLACK),
                                    (-1.28, -0.95, -4.1, -3.1, 0, 0.95, BLACK), (-1.28, -0.95, 2.6, 3.6, 0, 0.95, BLACK)):
    solid(bx + x0, bx + x1, by + y0, by + y1, DECK + z0, DECK + z1, mat, BUS)
for y in np.arange(-4.0, 5, 1.45):
    solid(bx - 1.32, bx - 1.2, by + y - 0.06, by + y + 0.06, DECK + 1.3, DECK + 3.85, RED, BUS)
TAIL = glow("tail", (1.0, 0.03, 0.01), 14.0)
for s in (-1, 1):
    solid(bx + s * 1.04 - 0.10, bx + s * 1.04 + 0.10, by - 5.6, by - 5.4, DECK + 0.72, DECK + 1.16, TAIL, BUS)

EVERY = [ob for ob in sc.objects if ob.type in ("MESH", "FONT", "CURVE", "EMPTY")]


def only(group):
    """Let the camera see just one group. The rest is gone, except for the river's reflections."""
    seen = {ob.name for ob in group}
    for ob in EVERY:
        ob.hide_render = ob.name not in seen


CITY = [ob for ob in EVERY if ob not in BR and ob not in RAIL and ob not in BUS]
if any(wanted(a, n) for n in ("city_back", "city_road", "city_rail", "city_bus")):
    camera((17, -238, GROUND + 15.5), (6.5, 0, -17.0), 54)
    setup(a, 16 / 9, exposure=0.55, transparent=True, zoom=1.6)
    meta = {"dial": project((0, 0, 0)), "bus": project((bx, by, DECK)), "lanes": {str(x): [project((x, y, DECK)) for y in np.linspace(-205, -30, 24)] for x in (31.5, 36.5, 41.5, 46.5)}}
    for name, group in (("city_back", CITY), ("city_road", BR), ("city_rail", RAIL)):
        if wanted(a, name):
            only(group)
            render(a, name, meta=meta if name == "city_back" else None)
    if wanted(a, "city_bus"):
        only(BUS)
        render(a, "city_bus", objects=BUS)
if wanted(a, "parliament"):
    only(CITY)
    d = (math.sin(math.radians(25.5)), math.cos(math.radians(25.5)))
    camera((-38, -62, GROUND + 9), (-38 + d[0], -62 + d[1], GROUND + 9), 62, shift=(0, 0.957))
    setup(a, 2.48, exposure=0.55, transparent=True, zoom=1.5)
    render(a, "parliament", meta={"dial": project((0, 0, 0))})
