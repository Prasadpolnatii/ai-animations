"""The clock stage of the Elizabeth Tower, built from code (Blender / bpy).

Units are metres. The dial centre is the origin, the dial faces -Y, Z is up.
Everything is an original model: no downloaded meshes, no photographs.

Known dimensions used: dial 7 m across, minute hand reaching the minute track,
numerals about 60 cm tall, IV (not IIII), back-lit opal glass in a blue iron frame,
gilded surround, Latin dedication under the dial.
"""
import math
import random

import bpy
import numpy as np

TAU = math.tau
INSCRIPTION = "DOMINE SALVAM FAC REGINAM NOSTRAM VICTORIAM PRIMAM"


# --- mesh building -----------------------------------------------------------


class Mesh:
    """Collects swept strips and boxes into one mesh. (x, z) is the wall plane, h is out of it."""

    def __init__(self):
        self.v, self.f = [], []

    def sweep(self, path, profile, closed=False, scale=None, base=0.0):
        """Sweep a cross-section (offset across, height out of the wall) along a path."""
        p = np.asarray(path, float)
        n = len(p)
        if closed:
            tan = np.roll(p, -1, 0) - np.roll(p, 1, 0)
        else:
            tan = np.gradient(p, axis=0)
        tan /= np.linalg.norm(tan, axis=1)[:, None] + 1e-12
        nor = np.stack([tan[:, 1], -tan[:, 0]], 1)
        # mitre: keep the strip's width through corners
        if closed or n > 2:
            seg = (np.roll(p, -1, 0) - p) if closed else np.diff(p, axis=0)
            seg = seg / (np.linalg.norm(seg, axis=1)[:, None] + 1e-12)
            for i in range(n):
                if not closed and i in (0, n - 1):
                    continue
                a = seg[i - 1]
                c = max(0.35, float(np.dot([a[1], -a[0]], nor[i])))
                nor[i] = nor[i] / c
        k = len(profile)
        start = len(self.v)
        for i in range(n):
            s = 1.0 if scale is None else scale[i]
            for off, h in profile:
                q = p[i] + nor[i] * off * s
                self.v.append((q[0], -(base + h), q[1]))
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            for m in range(k - 1):
                self.f.append((start + i * k + m, start + i * k + m + 1, start + j * k + m + 1, start + j * k + m))
        if not closed:
            self.f.append(tuple(start + m for m in range(k)))
            self.f.append(tuple(start + (n - 1) * k + m for m in reversed(range(k))))

    def box(self, x0, x1, z0, z1, h0, h1):
        s = len(self.v)
        for h in (h0, h1):
            self.v += [(x0, -h, z0), (x1, -h, z0), (x1, -h, z1), (x0, -h, z1)]
        self.f += [(s + a, s + b, s + c, s + d) for a, b, c, d in
                   [(4, 5, 6, 7), (3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]]

    def fan(self, pts, h, base=0.0, bevel=0.0):
        """A raised convex plate."""
        p = np.asarray(pts, float)
        c = p.mean(0)
        n, s = len(p), len(self.v)
        top = c + (p - c) * (1 - bevel)
        for q in p:
            self.v.append((q[0], -base, q[1]))
        for q in top:
            self.v.append((q[0], -(base + h), q[1]))
        self.f.append(tuple(range(s + n, s + 2 * n)))
        for i in range(n):
            j = (i + 1) % n
            self.f.append((s + i, s + j, s + n + j, s + n + i))

    def build(self, name, mat, smooth=True, bevel=0.0):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f)
        me.validate()
        me.update()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        me.materials.append(mat)
        if smooth:
            me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
            bpy.context.view_layer.objects.active = ob
            mod = ob.modifiers.new("edges", "EDGE_SPLIT")
            mod.split_angle = math.radians(32)
        if bevel:
            b = ob.modifiers.new("bevel", "BEVEL")
            b.width, b.segments, b.limit_method = bevel, 2, "ANGLE"
        return ob


def bar(w, h, c=None):
    """A flat bar with chamfered edges."""
    c = min(w, h) * 0.3 if c is None else c
    return [(-w / 2, 0), (-w / 2, h - c), (-w / 2 + c, h), (w / 2 - c, h), (w / 2, h - c), (w / 2, 0)]


def rod(w, h, n=6):
    """A half-round bar, which catches a long highlight."""
    return [(-w / 2 * math.cos(math.pi * i / n), h * math.sin(math.pi * i / n)) for i in range(n + 1)]


def polar(r, a):
    """Clock position: angle a in degrees, clockwise from 12."""
    t = math.radians(a)
    return (r * math.sin(t), r * math.cos(t))


def circle(r, n=180, c=(0, 0)):
    return [(c[0] + r * math.sin(TAU * i / n), c[1] + r * math.cos(TAU * i / n)) for i in range(n)]


def bez(p0, p1, p2, p3, n=14):
    t = np.linspace(0, 1, n)[:, None]
    p0, p1, p2, p3 = (np.asarray(p, float) for p in (p0, p1, p2, p3))
    return ((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t**2 * p2 + t**3 * p3).tolist()


# --- materials ---------------------------------------------------------------


def _nodes(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    return m, nt, nt.nodes["Principled BSDF"]


def _bump(nt, bsdf, scale, strength, detail=6.0, distance=0.02):
    tc = nt.nodes.new("ShaderNodeTexCoord")
    no = nt.nodes.new("ShaderNodeTexNoise")
    no.inputs["Scale"].default_value, no.inputs["Detail"].default_value = scale, detail
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value, bu.inputs["Distance"].default_value = strength, distance
    nt.links.new(tc.outputs["Object"], no.inputs["Vector"])
    nt.links.new(no.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], bsdf.inputs["Normal"])
    return tc, no


def metal(name, color, rough, metallic=1.0, bump=0.12, coat=0.0, scale=30.0, patch=0.4):
    m, nt, b = _nodes(name)
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.06
    tc, no = _bump(nt, b, scale, bump, distance=0.004)
    # uneven, wet surface: roughness varies in patches
    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 3.5
    ramp = nt.nodes.new("ShaderNodeMapRange")
    ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = 0.35, 0.65
    ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = rough * (1 - patch), rough * (1 + patch * 0.8)
    nt.links.new(tc.outputs["Object"], n2.inputs["Vector"])
    nt.links.new(n2.outputs["Fac"], ramp.inputs["Value"])
    nt.links.new(ramp.outputs["Result"], b.inputs["Roughness"])
    return m


def stone():
    """Wet limestone in ashlar courses, rain-stained, with dark joints."""
    m, nt, b = _nodes("stone")
    N, L = nt.nodes, nt.links
    b.inputs["Roughness"].default_value = 0.66
    b.inputs["Coat Weight"].default_value = 0.22  # wet
    b.inputs["Coat Roughness"].default_value = 0.22
    tc = N.new("ShaderNodeTexCoord")
    sep, com = N.new("ShaderNodeSeparateXYZ"), N.new("ShaderNodeCombineXYZ")
    L.new(tc.outputs["Object"], sep.inputs[0])
    L.new(sep.outputs["X"], com.inputs[0])
    L.new(sep.outputs["Z"], com.inputs[1])
    br = N.new("ShaderNodeTexBrick")
    br.inputs["Scale"].default_value = 1.0
    br.inputs["Brick Width"].default_value, br.inputs["Row Height"].default_value = 0.92, 0.36
    br.inputs["Mortar Size"].default_value, br.inputs["Mortar Smooth"].default_value = 0.008, 0.4
    br.inputs["Color1"].default_value = (0.80, 0.80, 0.80, 1)
    br.inputs["Color2"].default_value = (1, 1, 1, 1)
    br.inputs["Mortar"].default_value = (0.30, 0.28, 0.25, 1)
    L.new(com.outputs[0], br.inputs["Vector"])
    mott = N.new("ShaderNodeTexNoise")
    mott.inputs["Scale"].default_value, mott.inputs["Detail"].default_value = 1.7, 12.0
    mott.inputs["Roughness"].default_value = 0.68
    L.new(tc.outputs["Object"], mott.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.30, (0.10, 0.082, 0.058, 1)
    ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.66, (0.40, 0.33, 0.225, 1)
    L.new(mott.outputs["Fac"], ramp.inputs["Fac"])
    mul = N.new("ShaderNodeMix")
    mul.data_type, mul.blend_type = "RGBA", "MULTIPLY"
    mul.inputs[0].default_value = 1.0
    L.new(ramp.outputs["Color"], mul.inputs[6])
    L.new(br.outputs["Color"], mul.inputs[7])
    L.new(mul.outputs[2], b.inputs["Base Color"])
    fine = N.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value, fine.inputs["Detail"].default_value = 26.0, 8.0
    L.new(tc.outputs["Object"], fine.inputs["Vector"])
    b1, b2 = N.new("ShaderNodeBump"), N.new("ShaderNodeBump")
    b1.inputs["Strength"].default_value, b1.inputs["Distance"].default_value = 0.5, 0.012
    b2.inputs["Strength"].default_value, b2.inputs["Distance"].default_value = 0.7, 0.012
    b2.invert = True
    L.new(fine.outputs["Fac"], b1.inputs["Height"])
    L.new(br.outputs["Fac"], b2.inputs["Height"])
    L.new(b1.outputs["Normal"], b2.inputs["Normal"])
    L.new(b2.outputs["Normal"], b.inputs["Normal"])
    return m


def glow(name, color, strength):
    m, nt, b = _nodes(name)
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Emission Color"].default_value = (*color, 1)
    b.inputs["Emission Strength"].default_value = strength
    return m


def opal_glass(strength=1.0):
    """Back-lit opal glass: every pane differs a little, lamps behind make soft hot spots."""
    m, nt, b = _nodes("opal")
    N, L = nt.nodes, nt.links

    def math_node(op, a, b_=None):
        n = N.new("ShaderNodeMath")
        n.operation = op
        for i, x in enumerate((a, b_)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            else:
                L.new(x, n.inputs[i])
        return n.outputs[0]

    tc = N.new("ShaderNodeTexCoord")
    sep = N.new("ShaderNodeSeparateXYZ")
    L.new(tc.outputs["Object"], sep.inputs[0])
    x, z = sep.outputs["X"], sep.outputs["Z"]
    r = math_node("SQRT", math_node("ADD", math_node("MULTIPLY", x, x), math_node("MULTIPLY", z, z)))
    ang = math_node("DIVIDE", math_node("ARCTAN2", x, z), TAU)
    comb = N.new("ShaderNodeCombineXYZ")
    L.new(math_node("FLOOR", math_node("MULTIPLY", math_node("ADD", ang, 1.0), 48)), comb.inputs[0])
    L.new(math_node("FLOOR", math_node("MULTIPLY", r, 2.6)), comb.inputs[1])
    cell = N.new("ShaderNodeTexWhiteNoise")
    L.new(comb.outputs[0], cell.inputs["Vector"])
    lamps = N.new("ShaderNodeTexNoise")
    lamps.inputs["Scale"].default_value, lamps.inputs["Detail"].default_value = 0.75, 1.0
    L.new(tc.outputs["Object"], lamps.inputs["Vector"])
    grain = N.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value, grain.inputs["Detail"].default_value = 14.0, 6.0
    L.new(tc.outputs["Object"], grain.inputs["Vector"])
    lum = math_node("ADD", 0.52, math_node("MULTIPLY", cell.outputs["Value"], 0.16))
    lum = math_node("ADD", lum, math_node("MULTIPLY", lamps.outputs["Fac"], 0.62))
    lum = math_node("ADD", lum, math_node("MULTIPLY", grain.outputs["Fac"], 0.22))
    lum = math_node("SUBTRACT", lum, math_node("MULTIPLY", math_node("POWER", math_node("DIVIDE", r, 3.5), 3.0), 0.34))
    ramp = N.new("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.45, (1.0, 0.47, 0.13, 1)
    e[1].position, e[1].color = 1.0, (1.0, 0.70, 0.36, 1)
    L.new(lum, ramp.inputs["Fac"])
    L.new(ramp.outputs["Color"], b.inputs["Emission Color"])
    L.new(math_node("MULTIPLY", lum, strength), b.inputs["Emission Strength"])
    b.inputs["Base Color"].default_value = (0.5, 0.44, 0.34, 1)
    b.inputs["Roughness"].default_value = 0.18
    bu = N.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value, bu.inputs["Distance"].default_value = 0.25, 0.01
    L.new(grain.outputs["Fac"], bu.inputs["Height"])
    L.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def water():
    m, nt, b = _nodes("water")
    b.inputs["Base Color"].default_value = (1, 1, 1, 1)
    b.inputs["Roughness"].default_value = 0.0
    b.inputs["IOR"].default_value = 1.333
    b.inputs["Transmission Weight"].default_value = 1.0
    return m


# --- the dial ----------------------------------------------------------------


def _numeral(mb, text, angle, r=2.6, height=0.62):
    """Gothic numerals from broad-pen strokes, feet towards the centre of the dial."""
    adv = {"I": 0.185, "V": 0.40, "X": 0.42}
    total = sum(adv[c] for c in text)
    fit = min(1.0, 1.12 / total)
    t = math.radians(angle)
    right, up = np.array([math.cos(t), -math.sin(t)]), np.array([math.sin(t), math.cos(t)])
    org = np.array(polar(r, angle))
    H = height / 2

    def stroke(a, b, w, flare=1.55):
        n = 13
        s = np.linspace(0, 1, n)
        pts = [org + right * (a[0] + (b[0] - a[0]) * k) * fit + up * (a[1] + (b[1] - a[1]) * k) for k in s]
        wid = 1 + (flare - 1) * np.abs(2 * s - 1) ** 5
        mb.sweep(pts, bar(w * fit, 0.06, 0.016), scale=wid, base=0.05)

    def diamond(c, s):
        q = org + right * c[0] * fit + up * c[1]
        mb.fan([q + right * dx * s + up * dy * s for dx, dy in ((0, 1), (1, 0), (0, -1), (-1, 0))], 0.06, 0.05, 0.25)

    x = -total / 2
    for c in text:
        m = x + adv[c] / 2
        if c == "I":
            stroke((m, -H), (m, H), 0.095)
            diamond((m, 0), 0.075)
        elif c == "V":
            stroke((m - 0.15, H), (m, -H), 0.1, 1.35)
            stroke((m + 0.15, H), (m, -H), 0.045, 1.8)
        else:
            stroke((m - 0.155, H), (m + 0.155, -H), 0.1, 1.35)
            stroke((m + 0.155, H), (m - 0.155, -H), 0.045, 1.8)
            stroke((m - 0.11, 0), (m + 0.11, 0), 0.035, 1.6)
        x += adv[c]


def build_dial(M):
    glass = Mesh()
    glass.fan(circle(3.47, 160), 0.01, base=-0.02)
    glass.build("glass", M["opal"], smooth=False)

    iron = Mesh()
    for r, w, h in ((3.44, 0.10, 0.10), (3.03, 0.055, 0.075), (2.17, 0.06, 0.08), (2.02, 0.025, 0.05),
                    (1.22, 0.03, 0.055), (0.62, 0.045, 0.07)):
        iron.sweep(circle(r), rod(w, h), closed=True)
    for i in range(60):
        a = i * 6
        iron.sweep([polar(3.05, a + 3), polar(3.42, a + 3)], rod(0.028, 0.05))
        if i % 5:
            iron.sweep(circle(0.105, 40, polar(3.235, a)), rod(0.022, 0.035), closed=True)
        else:
            c = np.array(polar(3.235, a))
            u, s = np.array(polar(1, a)), np.array(polar(1, a + 90))
            iron.fan([c + u * 0.165, c + s * 0.1, c - u * 0.165, c - s * 0.1], 0.05, 0.02, 0.3)
    for i in range(12):
        a = i * 30
        mid = a + 15
        iron.sweep([polar(2.17, mid), polar(3.03, mid)], bar(0.045, 0.07))
        # pointed arch over each numeral, springing from the dividers
        for s in (-1, 1):
            iron.sweep(bez(polar(2.72, a + s * 14.4), polar(2.94, a + s * 13.5), polar(2.93, a + s * 5), polar(3.02, a), 14),
                       rod(0.022, 0.035))
            iron.sweep(bez(polar(2.45, a + s * 14.2), polar(2.27, a + s * 13.5), polar(2.26, a + s * 5), polar(2.18, a), 14),
                       rod(0.022, 0.035))
        # rosette: long petals, short petals between them, spokes
        for s in (-1, 1):
            iron.sweep(bez(polar(0.62, a), polar(1.0, a + s * 15), polar(1.62, a + s * 13), polar(2.02, a), 22), rod(0.03, 0.05))
            iron.sweep(bez(polar(1.22, mid), polar(1.45, mid + s * 9), polar(1.72, mid + s * 7), polar(2.02, mid), 16), rod(0.022, 0.04))
        iron.sweep([polar(0.62, a), polar(2.0, a)], rod(0.018, 0.03))
        iron.sweep([polar(0.62, mid), polar(1.22, mid)], rod(0.018, 0.03))
        iron.sweep(circle(0.075, 18, polar(1.72, a)), rod(0.02, 0.035), closed=True)
        iron.sweep(circle(0.11, 20, polar(0.44, a)), rod(0.026, 0.045), closed=True)
    for i, txt in enumerate(["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]):
        _numeral(iron, txt, i * 30)
    iron.fan(circle(0.3, 40), 0.12, 0.0, 0.25)
    iron.build("iron", M["iron"])

    ring = Mesh()  # gilded surround of the dial
    ring.sweep(circle(3.62, 220), [(-0.13, 0), (-0.13, 0.10), (-0.09, 0.17), (-0.03, 0.17), (0.0, 0.12), (0.05, 0.12),
                                   (0.09, 0.2), (0.14, 0.2), (0.17, 0.1), (0.17, 0)], closed=True)
    for i in range(120):
        ring.fan(circle(0.034, 8, polar(3.645, i * 3 + 1.5)), 0.05, 0.115, 0.45)
    ring.build("dial_ring", M["gold"])


def _hand(name, length, tail, w_root, w_tip, mat, spade=0.0):
    """A hand with a raised spine, pivoting on the origin and pointing at 12."""
    mb = Mesh()
    n = 60
    z = np.concatenate([np.linspace(-tail, length * 0.9, n - 12), np.linspace(length * 0.9, length, 13)[1:]])
    w = []
    for q in z:
        if q < 0:
            base = w_root * (1.0 + 0.55 * math.sin(min(1, -q / tail) * math.pi) ** 2)
        else:
            k = q / length
            base = w_root + (w_tip - w_root) * k
            if spade:
                base += spade * math.exp(-(((k - 0.72) / 0.085) ** 2))
            if k > 0.9:
                base *= max(0.02, 1 - (k - 0.9) / 0.1) ** 0.8
        w.append(base)
    prof = [(-0.5, 0), (-0.5, 0.030), (-0.42, 0.042), (-0.08, 0.062), (0.08, 0.062), (0.42, 0.042), (0.5, 0.030), (0.5, 0)]
    mb.sweep([(0, q) for q in z], prof, scale=w)
    ob = mb.build(name, mat)
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    return ob


def build_hands(M):
    hour = _hand("hour_hand", 2.12, 0.55, 0.30, 0.17, M["iron"], spade=0.26)
    hour.location.y = -0.17
    minute = _hand("minute_hand", 3.33, 0.95, 0.24, 0.085, M["hand"])
    minute.location.y = -0.27
    cap = Mesh()
    cap.fan(circle(0.2, 40), 0.05, 0.33, 0.12)
    cap.fan(circle(0.12, 40), 0.05, 0.37, 0.3)
    cap.build("cap", M["gold"])
    return hour, minute


def pose(ob, degrees):
    ob.rotation_euler = (0, math.radians(degrees), 0)


# --- the stonework around it -------------------------------------------------


def _text(body, font, size, x, z, h, mat, depth=0.02):
    cu = bpy.data.curves.new("text", "FONT")
    cu.body, cu.size, cu.extrude, cu.bevel_depth = body, size, depth, 0.004
    cu.align_x, cu.align_y = "CENTER", "CENTER"
    if font:
        cu.font = bpy.data.fonts.load(font)
    ob = bpy.data.objects.new("text", cu)
    ob.location, ob.rotation_euler = (x, -h, z), (math.pi / 2, 0, 0)
    ob.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def build_surround(M, font):
    HALF = 3.98  # half the gilded square
    # blue spandrel plate behind the dial, with a round hole
    plate = Mesh()
    n = 160
    s = len(plate.v)
    for i in range(n):
        a = 360 * i / n
        x, z = polar(1, a)
        k = HALF / max(abs(x), abs(z))
        plate.v += [(3.6 * x, 0.0, 3.6 * z), (k * x, 0.0, k * z)]
    for i in range(n):
        j = (i + 1) % n
        plate.f.append((s + 2 * i, s + 2 * i + 1, s + 2 * j + 1, s + 2 * j))
    plate.build("spandrels", M["blue"], smooth=False)

    gold = Mesh()
    frame = [(-0.12, 0), (-0.12, 0.09), (-0.07, 0.15), (0.0, 0.15), (0.03, 0.1), (0.08, 0.1), (0.12, 0.2), (0.18, 0.2), (0.2, 0)]
    sq = lambda q: [(-q, q), (q, q), (q, -q), (-q, -q)]
    gold.sweep(sq(HALF), frame, closed=True)
    gold.sweep(sq(HALF + 0.52), [(-0.05, 0), (-0.05, 0.13), (0.0, 0.17), (0.06, 0.17), (0.09, 0.0)], closed=True)
    for sx in (-1, 1):
        for sz in (-1, 1):
            c = np.array([sx * 3.36, sz * 3.36])
            gold.sweep(circle(0.27, 36, c), rod(0.05, 0.06), closed=True)
            for k in range(8):
                a = k * 45
                d = np.array(polar(1, a))
                q = np.array(polar(1, a + 90))
                gold.fan([c + d * 0.23, c + d * 0.12 + q * 0.055, c + d * 0.05, c + d * 0.12 - q * 0.055], 0.05, 0.0, 0.3)
            # leaf scrolls running along the two arms of the spandrel
            for ax in (0, 1):
                out = np.array([-sx, 0.0]) if ax == 0 else np.array([0.0, -sz])
                side = np.array([0.0, sz]) if ax == 0 else np.array([sx, 0.0])
                pts = [c + out * (0.27 + 1.75 * t) + side * (0.33 * t**0.6 - 0.05 + 0.07 * math.sin(t * 13) * (1 - t)) for t in np.linspace(0, 1, 40)]
                gold.sweep(pts, rod(0.05, 0.055), scale=np.linspace(1.1, 0.35, 40))
                for j in range(5):
                    t = 0.1 + j * 0.17
                    b = c + out * (0.27 + 1.75 * t) + side * (0.33 * t**0.6 - 0.05 + 0.07 * math.sin(t * 13) * (1 - t))
                    sgn = 1 if j % 2 else -1
                    rad = 0.15 * (1 - 0.6 * t)
                    curl = [b + side * sgn * rad + rad * (1 - 0.72 * u) * (np.array(polar(1, 0)) * math.cos(u * 5.2 + j) + np.array(polar(1, 90)) * math.sin(u * 5.2 + j))
                            for u in np.linspace(0, 1, 24)]
                    if max(np.linalg.norm(q) for q in curl) and min(np.linalg.norm(q) for q in curl) > 3.8:
                        gold.sweep(curl, rod(0.035, 0.045), scale=np.linspace(1, 0.5, 24))
    # studded border between the two gilded frames
    m = 26
    for i in range(m):
        q = -HALF - 0.3 + (2 * HALF + 0.6) * (i + 0.5) / m
        for x, z in ((q, HALF + 0.33), (q, -HALF - 0.33), (HALF + 0.33, q), (-HALF - 0.33, q)):
            gold.fan([(x, z + 0.115), (x + 0.115, z), (x, z - 0.115), (x - 0.115, z)], 0.05, 0.03, 0.55)
    border = Mesh()
    border.sweep(sq(HALF + 0.33), [(-0.2, 0), (-0.2, 0.03), (0.2, 0.03), (0.2, 0)], closed=True)
    border.build("border", M["blue"], smooth=False)

    # Latin dedication under the dial
    zi = -HALF - 0.86
    band = Mesh()
    band.box(-4.6, 4.6, zi - 0.24, zi + 0.24, -0.1, 0.06)
    band.build("band", M["blue"], smooth=False)
    _text(INSCRIPTION, font, 0.285, 0, zi, 0.075, M["gold"])
    for z in (zi - 0.28, zi + 0.28):
        gold.sweep([(-4.62, z), (4.62, z)], rod(0.07, 0.12))

    st = Mesh()
    # shields above the dial
    white, red = Mesh(), Mesh()
    zs = HALF + 1.2
    st.box(-4.62, 4.62, HALF + 0.62, HALF + 1.82, -0.6, -0.12)
    for i in range(7):
        x = -3.93 + i * 1.31
        shield = [(x - 0.3, zs + 0.38), (x + 0.3, zs + 0.38), (x + 0.3, zs - 0.02), (x + 0.2, zs - 0.27), (x, zs - 0.42), (x - 0.2, zs - 0.27), (x - 0.3, zs - 0.02)]
        white.fan(shield, 0.05, -0.12, 0.02)
        gold.sweep(shield, rod(0.05, 0.07), closed=True, base=-0.12)
        red.box(x - 0.055, x + 0.055, zs - 0.38, zs + 0.36, -0.07, -0.055)
        red.box(x - 0.28, x + 0.28, zs + 0.03, zs + 0.14, -0.07, -0.055)
        for s in (-1, 1):
            st.sweep(bez((x + s * 0.62, zs - 0.5), (x + s * 0.62, zs + 0.35), (x + s * 0.3, zs + 0.5), (x, zs + 0.62), 16), rod(0.09, 0.14), base=-0.12)
    white.build("shields", M["white"], smooth=False)
    red.build("crosses", M["red"], smooth=False)

    # cornices
    for z, d in ((HALF + 0.68, 0.32), (HALF + 1.92, 0.55), (-HALF - 1.32, 0.35)):
        st.sweep([(-5.75, z), (5.75, z)], [(-0.14, -0.2), (-0.14, d * 0.5), (-0.07, d * 0.62), (-0.05, d), (0.06, d), (0.14, d * 0.7), (0.14, -0.2)])
    for i in range(36):
        x = -5.6 + i * 0.32
        gold.fan(circle(0.065, 10, (x, HALF + 1.74)), 0.07, 0.12, 0.5)

    # belfry arches above
    lamp = Mesh()
    z0, z1 = HALF + 2.06, HALF + 6.4
    lamp.box(-4.7, 4.7, z0, z0 + 4.2, -1.9, -1.85)
    lamp.build("belfry_light", M["belfry"], smooth=False)
    w = 9.2 / 7
    for i in range(8):
        x = -4.6 + i * w
        st.box(x - 0.13, x + 0.13, z0, z1, -0.8, 0.02)
        for dx, h in ((-0.17, -0.05), (0.17, -0.05), (0, 0.12)):
            st.sweep([(x + dx, z0), (x + dx, z1)], rod(0.12, 0.13), base=h - 0.05)
    for i in range(7):
        x = -4.6 + (i + 0.5) * w
        for s in (-1, 1):
            st.sweep(bez((x + s * w * 0.4, z0 + 2.7), (x + s * w * 0.4, z0 + 3.4), (x + s * 0.2, z0 + 3.75), (x, z0 + 4.0), 16), rod(0.14, 0.2), base=-0.12)
        st.sweep([(x, z0), (x, z0 + 3.2)], rod(0.075, 0.1), base=-0.3)
        for k in range(7):  # louvres
            st.box(x - w * 0.42, x + w * 0.42, z0 + 0.35 + k * 0.52, z0 + 0.42 + k * 0.52, -0.75, -0.3)
    st.box(-4.7, 4.7, z0 + 4.1, z0 + 4.95, -0.8, -0.1)
    for z, d in ((z0 + 4.25, 0.22), (z0 + 4.95, 0.6)):
        st.sweep([(-5.75, z), (5.75, z)], [(-0.12, -0.2), (-0.12, d * 0.5), (0.0, d), (0.12, d * 0.7), (0.12, -0.2)])
    for i in range(23):
        x = -5.5 + i * 0.5
        st.box(x - 0.15, x + 0.15, z0 + 5.0, z0 + 5.42, 0.18, 0.42)
        gold.fan(circle(0.075, 10, (x, z0 + 4.62)), 0.06, -0.1, 0.5)
        gold.fan([(x, z0 + 5.86), (x + 0.06, z0 + 5.56), (x, z0 + 5.42), (x - 0.06, z0 + 5.56)], 0.06, 0.28, 0.4)
    roof = Mesh()
    s0 = len(roof.v)
    roof.v += [(-5.3, 0.35, z0 + 5.0), (5.3, 0.35, z0 + 5.0), (3.2, 3.6, z0 + 14), (-3.2, 3.6, z0 + 14)]
    roof.f.append((s0, s0 + 1, s0 + 2, s0 + 3))
    roof.build("roof", M["blue"], smooth=False)

    # corner buttresses, full height
    for s in (-1, 1):
        for dx, wd, h in ((5.12, 0.52, 0.1), (5.12, 0.3, 0.34), (4.78, 0.16, 0.18), (5.5, 0.16, 0.18)):
            x = s * dx
            st.box(x - wd / 2, x + wd / 2, -14, z0 + 5.6, -1.2, h)
        for dx in (4.9, 5.0, 5.24, 5.34):
            st.sweep([(s * dx, -14), (s * dx, z0 + 5.6)], rod(0.07, 0.09), base=0.1)
        for z in (-8.3, -3.6, 0.0, 3.6):
            st.sweep([(s * 4.72, z), (s * 5.56, z)], [(-0.09, 0), (-0.09, 0.36), (0.0, 0.42), (0.09, 0.36), (0.09, 0)])
    # panelled shaft below, with narrow windows
    z0, z1 = -14, -HALF - 1.45
    st.box(-4.7, 4.7, z0, z1, -0.6, -0.16)
    win = Mesh()
    cols = 9
    w = 9.2 / cols
    for i in range(cols + 1):
        x = -4.6 + i * w
        st.sweep([(x, z0), (x, z1)], [(-0.12, -0.16), (-0.12, 0.0), (-0.05, 0.1), (0.05, 0.1), (0.12, 0.0), (0.12, -0.16)])
    for i in range(cols):
        x = -4.6 + (i + 0.5) * w
        for top in (z1 - 0.05, z1 - 3.3):
            for s in (-1, 1):
                st.sweep(bez((x + s * w * 0.4, top - 0.75), (x + s * w * 0.4, top - 0.3), (x + s * 0.12, top - 0.2), (x, top - 0.06), 12), rod(0.07, 0.12), base=-0.16)
        if i in (2, 4, 6):
            for k in range(4):
                for q in (-0.075, 0.075):
                    win.box(x + q - 0.055, x + q + 0.055, z1 - 2.6 + k * 0.4, z1 - 2.26 + k * 0.4, -0.17, -0.15)
    st.build("stone", M["stone"], smooth=True, bevel=0.012)
    win.build("windows", M["window"], smooth=False)
    gold.build("gilding", M["gold"])


# --- rain on the surfaces ----------------------------------------------------


def _drop_mesh(mat, seg=14, rings=6):
    me = bpy.data.meshes.new("drop")
    v, f = [], []
    for i in range(rings + 1):
        t = (math.pi / 2) * i / rings
        for j in range(seg):
            a = TAU * j / seg
            v.append((math.cos(t) * math.cos(a), -math.sin(t) * 0.55, math.cos(t) * math.sin(a)))
    for i in range(rings):
        for j in range(seg):
            f.append((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))
    f.append(tuple(range(seg)))
    me.from_pydata(v, [], f)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    me.materials.append(mat)
    return me


def scatter_drops(M, minute, seed=4):
    """Beads of rain on the glass round XII and along the end of the minute hand."""
    rnd = random.Random(seed)
    me = _drop_mesh(M["water"])
    col = bpy.context.scene.collection

    def drop(x, z, y, size, parent=None):
        ob = bpy.data.objects.new("drop", me)
        ob.location = (x, y, z)
        ob.scale = (size * rnd.uniform(0.85, 1.1), size, size * rnd.uniform(0.95, 1.5))
        if parent:
            ob.parent = parent
        col.objects.link(ob)

    for _ in range(1500):
        x, z = polar(math.sqrt(rnd.uniform(2.1**2, 3.4**2)), rnd.gauss(0, 13))
        drop(x, z, 0.0105, 0.0035 + 0.013 * rnd.random() ** 4)
    for _ in range(420):
        z = rnd.uniform(1.9, 3.2)
        half = 0.5 * (0.24 + (0.085 - 0.24) * z / 3.33)
        u = rnd.uniform(-0.9, 0.9)
        y = -(0.062 if abs(u) < 0.16 else 0.062 - 0.020 * (abs(u) - 0.16) / 0.68)
        drop(u * half, z, y + 0.0005, 0.0025 + 0.0085 * rnd.random() ** 3, minute)


# --- all of it ---------------------------------------------------------------


def build(font=None, drops=True, glass=1.6):
    M = {
        "opal": opal_glass(glass),
        "iron": metal("iron", (0.012, 0.03, 0.075), 0.34, metallic=0.55, coat=0.5),
        "hand": metal("hand", (0.012, 0.026, 0.06), 0.28, metallic=0.6, coat=0.7),
        "gold": metal("gold", (1.0, 0.63, 0.22), 0.42, metallic=0.85, bump=0.1, patch=0.15),
        "blue": metal("blue", (0.010, 0.030, 0.085), 0.42, metallic=0.25, coat=0.35),
        "stone": stone(),
        "white": metal("white", (0.62, 0.58, 0.50), 0.5, metallic=0.0, coat=0.3),
        "red": metal("red", (0.36, 0.018, 0.014), 0.45, metallic=0.0, coat=0.3),
        "belfry": glow("belfry", (0.80, 0.62, 0.26), 0.30),
        "window": glow("window", (1.0, 0.50, 0.16), 0.32),
        "water": water(),
    }
    build_dial(M)
    hour, minute = build_hands(M)
    build_surround(M, font)
    if drops:
        scatter_drops(M, minute)
    return M, hour, minute
