"""Shot 7: ten o'clock. The minute hand lands on XII with the first stroke of Big Ben.

    python blender/strike.py --out out/plates     # strike_rest.png, strike_0.png ... (only the hand's part)
"""
import math

import bpy
from common import FONT, area, args, camera, project, render, reset, setup, tower_lights, wanted, world

import tower

a = args()
sc = reset()
FRAMES = 11
M, hour, minute = tower.build(font=FONT)
tower.pose(hour, 300)


def angle(k):
    """The last step, a little larger than life so it reads on a phone, with a shiver as it stops."""
    if k <= 0:
        return -3.0
    t = k / (FRAMES - 1)
    return -3.0 * math.exp(-9 * t) * math.cos(16 * t)


for f in range(-1, FRAMES + 1):
    tower.pose(minute, angle(min(f, FRAMES - 1)) if f < FRAMES - 1 else 0.0)
    minute.keyframe_insert("rotation_euler", frame=f)
world((0.004, 0.007, 0.016))
tower_lights()
area((-1.6, -2.4, 5.0), (0, 0, 2.0), 1.4, 60, (0.50, 0.68, 1.0))
camera((-1.9, -7.4, -2.5), (0.02, 0, 1.02), 24, fstop=2.0, focus=(0, -0.3, 2.4), roll=3)
setup(a, 16 / 9)
sc.render.use_motion_blur, sc.render.motion_blur_shutter = True, 0.5
if wanted(a, "strike_rest"):
    render(a, "strike_rest", frame=0, meta={"tip": project((0, -0.33, 3.0)), "centre": project((0, -0.3, 0))})
ghosts = []
for f in (0, FRAMES):
    sc.frame_set(f)
    bpy.context.view_layer.update()
    g = bpy.data.objects.new("ghost", minute.data)
    g.matrix_world, g.hide_render = minute.matrix_world.copy(), True
    sc.collection.objects.link(g)
    ghosts.append(g)
bpy.context.view_layer.update()
for k in range(1, FRAMES):
    if wanted(a, f"strike_{k}"):
        render(a, f"strike_{k}", objects=ghosts, frame=k, margin=0.02)
