"""Shot 5: Psalm 37 in an old Bible, by candlelight (King James text, 1611, set in IM Fell English).

    python blender/page.py --out out/plates     # page.png, page_gold.png (the last words of verse 31 lit)
"""
import math

import bpy
import numpy as np
from common import HERE, area, args, camera, link, project, render, reset, setup, wanted, world

import tower
from tower import _nodes, metal

a = args()
sc = reset()
VERSES = [
    (29, "The righteous shall inherit the land, and dwell therein for ever."),
    (30, "The mouth of the righteous speaketh wisdom, and his tongue talketh of judgment."),
    (31, "The law of his God is in his heart; none of his steps shall slide."),
    (32, "The wicked watcheth the righteous, and seeketh to slay him."),
    (33, "The LORD will not leave him in his hand, nor condemn him when he is judged."),
    (34, "Wait on the LORD, and keep his way, and he shall exalt thee to inherit the land."),
]
KEY = "none of his steps shall slide."
W, H = 2.0, 3.0


def curl(x, y):
    """The page falls into the gutter on the left and lifts a little at its outer edge."""
    return -0.30 * np.exp(-(x + 1.0) * 3.2) + 0.05 * np.sin((x + 1.0) * 1.7) + 0.012 * np.sin(y * 2.3 + x * 1.7) + 0.006 * np.sin(y * 7 + x * 4)


# paper
paper, nt, b = _nodes("paper")
tc = nt.nodes.new("ShaderNodeTexCoord")
blot, fib = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeTexNoise")
blot.inputs["Scale"].default_value, blot.inputs["Detail"].default_value = 1.8, 10
fib.inputs["Scale"].default_value, fib.inputs["Detail"].default_value = 70, 6
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[0].color = 0.28, (0.36, 0.235, 0.12, 1)
ramp.color_ramp.elements[1].position, ramp.color_ramp.elements[1].color = 0.62, (0.66, 0.53, 0.36, 1)
bu = nt.nodes.new("ShaderNodeBump")
bu.inputs["Strength"].default_value, bu.inputs["Distance"].default_value = 0.5, 0.004
for p, q in ((tc.outputs["Object"], blot.inputs["Vector"]), (tc.outputs["Object"], fib.inputs["Vector"]), (blot.outputs["Fac"], ramp.inputs["Fac"]),
             (ramp.outputs["Color"], b.inputs["Base Color"]), (fib.outputs["Fac"], bu.inputs["Height"]), (bu.outputs["Normal"], b.inputs["Normal"])):
    nt.links.new(p, q)
b.inputs["Roughness"].default_value = 0.75
b.inputs["Subsurface Weight"].default_value = 0.0
n, m = 120, 120
xs, ys = np.linspace(-1.0, 1.0, n), np.linspace(-1.9, 1.6, m)
X, Y = np.meshgrid(xs, ys)
me = bpy.data.meshes.new("page")
me.from_pydata(np.stack([X, Y, curl(X, Y)], -1).reshape(-1, 3).tolist(), [],
               [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(m - 1) for i in range(n - 1)])
me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
me.materials.append(paper)
link(bpy.data.objects.new("page", me))
for k in range(6):  # the pages underneath
    m2 = me.copy()
    ob = link(bpy.data.objects.new("under", m2))
    ob.location, ob.scale = (0.012 * (k + 1), 0.004 * (k % 3), -0.012 * (k + 1)), (1.0, 1.0, 1.0)

ink = metal("ink", (0.022, 0.014, 0.009), 0.55, metallic=0.0, bump=0.0, patch=0.0)
red = metal("rubric", (0.30, 0.025, 0.014), 0.55, metallic=0.0, bump=0.0, patch=0.0)
key = metal("key", (0.022, 0.014, 0.009), 0.55, metallic=0.0, bump=0.0, patch=0.0)
regular = bpy.data.fonts.load(str(HERE / "assets" / "IMFellEnglish-Regular.ttf"))
key_pts = []


def put_text(body, size, x, y, width=None, align="LEFT", mats=(ink,), marks=()):
    """Set text, then lay it on the curved paper."""
    cu = bpy.data.curves.new("t", "FONT")
    cu.body, cu.size, cu.font, cu.align_x, cu.align_y = body, size, regular, align, "TOP"
    cu.space_line = 1.02
    if width:
        cu.text_boxes[0].width = width
    for mt in mats:
        cu.materials.append(mt)
    for i, j, slot in marks:
        for q in range(i, j):
            cu.body_format[q].material_index = slot
    ob = link(bpy.data.objects.new("t", cu))
    ob.location = (x, y, 0)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    co[:, 0] += x
    co[:, 1] += y
    co[:, 2] = curl(co[:, 0], co[:, 1]) + 0.0025
    mesh.vertices.foreach_set("co", co.ravel())
    if len(mats) > 2:
        idx = {v for p in mesh.polygons if p.material_index == 2 for v in p.vertices}
        key_pts.extend(co[sorted(idx)].tolist())
    bpy.data.objects.remove(ob)
    link(bpy.data.objects.new("text", mesh))
    return co[:, 1].min()


put_text("PSALMS.", 0.17, 0.05, 1.36, align="CENTER")
put_text("PSALM XXXVII.", 0.105, 0.05, 1.13, align="CENTER", mats=(red,))
y = 0.95
for num, text in VERSES:
    body = f"{num}  {text}"
    marks = [(0, len(str(num)), 1)]
    if KEY in body:
        i = body.index(KEY)
        marks.append((i, i + len(KEY), 2))
    y = put_text(body, 0.150, -0.62, y, width=1.46, mats=(ink, red, key), marks=marks) - 0.075

# the facing page, and the desk the book lies on
me_l = me.copy()
left = link(bpy.data.objects.new("left_page", me_l))
left.scale, left.location = (-1, 1, 1), (-2.0, 0, 0)
desk = metal("desk", (0.055, 0.026, 0.012), 0.42, metallic=0.0, bump=0.5, coat=0.3, scale=6)
dm = bpy.data.meshes.new("desk")
dm.from_pydata([(-9, -9, -0.42), (9, -9, -0.42), (9, 9, -0.42), (-9, 9, -0.42)], [], [(0, 1, 2, 3)])
dm.materials.append(desk)
link(bpy.data.objects.new("desk", dm))
cover = metal("leather", (0.045, 0.014, 0.008), 0.5, metallic=0.0, bump=0.8, coat=0.2, scale=30)
cm = tower.Mesh()
cm.box(-3.12, 1.14, -2.02, 1.72, 0, 0.05)
co_ob = cm.build("cover", cover, smooth=False, bevel=0.01)
co_ob.rotation_euler = (-math.pi / 2, 0, 0)
co_ob.location = (0, 0, -0.38)

kp = np.array(key_pts)
c = (kp.min(0) + kp.max(0)) / 2
world((0.004, 0.004, 0.007))
area((1.25, 1.5, 0.95), (0.0, float(c[1]), 0), 0.16, 24, (1.0, 0.56, 0.22))
area((-1.8, -1.6, 1.6), (0, 0, 0), 1.2, 12, (0.45, 0.58, 1.0))
camera((0.22, float(c[1]) - 1.70, 2.20), (0.00, float(c[1]) - 0.02, 0), 34, fstop=0.30, focus=tuple(c), roll=-4)
setup(a, 16 / 9, exposure=0.35)
corners = [project(p) for p in ((kp[:, 0].min(), kp[:, 1].min(), 0), (kp[:, 0].max(), kp[:, 1].max(), 0))]
if wanted(a, "page_ink"):
    render(a, "page_ink", meta={"key": corners})
if wanted(a, "page_gold"):
    pb = key.node_tree.nodes["Principled BSDF"]
    pb.inputs["Base Color"].default_value = (1.0, 0.55, 0.12, 1)
    pb.inputs["Emission Color"].default_value = (1.0, 0.50, 0.10, 1)
    pb.inputs["Emission Strength"].default_value = 1.7
    render(a, "page_gold")
