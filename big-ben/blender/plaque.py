"""Shot 3b: the plaque in the clock room, in raking lamplight. Only a sliver of it is in focus.

    python blender/plaque.py --out out/plates     # plaque.png (lamp near) and plaque_dim.png
"""
import math

import bpy
from common import FONT, area, args, camera, render, reset, setup, wanted, world

from tower import Mesh, _nodes, bar, circle, metal

a = args()
sc = reset()
LINES = ["All through this hour", "Lord be my guide", "That by Thy power", "No foot shall slide"]

GOLD = metal("gold", (1.0, 0.66, 0.26), 0.34, metallic=0.9, bump=0.15, patch=0.25)
SLATE = metal("slate", (0.022, 0.024, 0.028), 0.40, metallic=0.1, bump=0.35, coat=0.25, scale=18)
OAK = metal("oak", (0.085, 0.040, 0.016), 0.45, metallic=0.0, bump=0.5, coat=0.35, scale=9)

# a whitewashed brick wall
wall_mat, nt, b = _nodes("wall")
tc = nt.nodes.new("ShaderNodeTexCoord")
sep, com = nt.nodes.new("ShaderNodeSeparateXYZ"), nt.nodes.new("ShaderNodeCombineXYZ")
br, no = nt.nodes.new("ShaderNodeTexBrick"), nt.nodes.new("ShaderNodeTexNoise")
br.inputs["Scale"].default_value = 1.0
br.inputs["Brick Width"].default_value, br.inputs["Row Height"].default_value = 0.46, 0.15
br.inputs["Mortar Size"].default_value, br.inputs["Mortar Smooth"].default_value = 0.012, 0.6
br.inputs["Color1"].default_value, br.inputs["Color2"].default_value = (0.30, 0.25, 0.19, 1), (0.20, 0.165, 0.125, 1)
br.inputs["Mortar"].default_value = (0.09, 0.075, 0.06, 1)
no.inputs["Scale"].default_value, no.inputs["Detail"].default_value = 24, 8
b1, b2 = nt.nodes.new("ShaderNodeBump"), nt.nodes.new("ShaderNodeBump")
b1.inputs["Strength"].default_value, b1.inputs["Distance"].default_value = 0.6, 0.01
b2.inputs["Strength"].default_value, b2.inputs["Distance"].default_value, b2.invert = 1.0, 0.018, True
for p, q in ((tc.outputs["Object"], sep.inputs[0]), (sep.outputs["X"], com.inputs[0]), (sep.outputs["Z"], com.inputs[1]),
             (com.outputs[0], br.inputs["Vector"]), (tc.outputs["Object"], no.inputs["Vector"]), (br.outputs["Color"], b.inputs["Base Color"]),
             (no.outputs["Fac"], b1.inputs["Height"]), (br.outputs["Fac"], b2.inputs["Height"]), (b1.outputs["Normal"], b2.inputs["Normal"]),
             (b2.outputs["Normal"], b.inputs["Normal"])):
    nt.links.new(p, q)
b.inputs["Roughness"].default_value = 0.8
wall = Mesh()
wall.box(-6, 6, -6, 6, -0.3, 0.0)
wall.build("wall", wall_mat, smooth=False)

board = Mesh()
board.box(-1.5, 1.5, -1.05, 1.05, 0.0, 0.07)
board.build("board", SLATE, smooth=False, bevel=0.01)
rim = Mesh()
rim.sweep([(-1.56, 1.11), (1.56, 1.11), (1.56, -1.11), (-1.56, -1.11)],
          [(-0.09, 0), (-0.09, 0.09), (-0.05, 0.14), (0.0, 0.12), (0.05, 0.15), (0.09, 0.08), (0.09, 0)], closed=True)
rim.build("rim", OAK, bevel=0.004)
line = Mesh()
line.sweep([(-1.36, 0.91), (1.36, 0.91), (1.36, -0.91), (-1.36, -0.91)], bar(0.018, 0.008), closed=True, base=0.07)
for sx in (-1, 1):
    for sz in (-1, 1):
        line.fan(circle(0.035, 16, (sx * 1.36, sz * 0.91)), 0.02, 0.07, 0.4)
line.build("line", GOLD)
for i, text in enumerate(LINES):
    cu = bpy.data.curves.new("t", "FONT")
    cu.body, cu.size, cu.extrude, cu.bevel_depth = text, 0.30, 0.012, 0.004
    cu.align_x, cu.align_y = "CENTER", "CENTER"
    cu.font = bpy.data.fonts.load(FONT, check_existing=True)
    ob = bpy.data.objects.new("t", cu)
    ob.location, ob.rotation_euler = (0, -0.083, 0.60 - i * 0.40), (math.pi / 2, 0, 0)
    ob.data.materials.append(GOLD)
    sc.collection.objects.link(ob)

world((0.004, 0.005, 0.008))
lamp = area((-1.9, -0.75, 1.5), (0.2, 0, 0.0), 0.12, 42, (1.0, 0.60, 0.26))
area((2.6, -3.0, 1.2), (0, 0, 0), 1.6, 9, (0.35, 0.52, 1.0))
camera((-1.75, -1.55, -0.35), (-0.18, -0.08, 0.10), 30, fstop=0.16, focus=(-1.12, -0.08, 0.60), roll=-5)
setup(a, 16 / 9, exposure=0.35)
if wanted(a, "plaque_lit"):
    render(a, "plaque_lit")
if wanted(a, "plaque_dim"):
    lamp.location.x, lamp.data.energy = -2.6, 5
    render(a, "plaque_dim")
