"""Shot 1, the hook: macro on the minute hand just short of XII, then a fast pull-back to the whole dial.

    python blender/shot01.py --out out/shot01 [--frames 0-119] [--samples 48] [--width 540]

The chime comes BEFORE the hour, so the hand is about 20 seconds short of 12 here.
It only lands on 12 at the end of the film, with the first stroke of Big Ben.
"""
import argparse
import math
import pathlib
import sys
import time

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import tower  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
FPS = 30
FRAMES = 120
ap = argparse.ArgumentParser()
ap.add_argument("--out", default="out/shot01")
ap.add_argument("--frames", default=f"0-{FRAMES - 1}")
ap.add_argument("--samples", type=int, default=10, help="with the denoiser, 10 matches 24 by eye")
ap.add_argument("--width", type=int, default=540)
ap.add_argument("--height", type=int, default=960)
ap.add_argument("--threads", type=int, default=0)
ap.add_argument("--skip-existing", action="store_true")
ap.add_argument("--part", default="0/1", help="i/n: render every n-th frame starting at i, to split the work")
args = ap.parse_args()

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
font = HERE / "assets" / "UncialAntiqua.ttf"
M, hour, minute = tower.build(font=str(font) if font.exists() else None)

# --- time on the clock: 9:59:40 pm, moving on every two seconds ---


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * t * (t * (t * 6 - 15) + 10)


def minute_angle(sec):
    a = -2.0
    for start in (0.0, 2.0, 4.0):
        t = (sec - start) / 0.16
        if t > 0:
            a += 0.2 * (1 - math.exp(-5 * t) * math.cos(9 * t))  # a jolt that rings a little
    return a


tower.pose(hour, 300 - 0.17)

# --- camera: distance grows exponentially, so the pull-back feels even ---
cam_data = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_data)
sc.collection.objects.link(cam)
sc.camera = cam
cam_data.sensor_fit = "HORIZONTAL"
cam_data.sensor_width = 24
cam_data.dof.use_dof = True

A_POS, A_LOOK = Vector((-0.66, -1.10, 2.20)), Vector((0.05, -0.16, 2.84))
B_POS, B_LOOK = Vector((-1.5, -14.6, -5.6)), Vector((0.0, 0.0, 1.15))


def camera_at(sec):
    k = ease((sec + 0.42) / 3.35)  # already moving on the first frame
    drift = 0.018 * sec
    da, db = (A_POS - A_LOOK).length, (B_POS - B_LOOK).length
    d = da * (db / da) ** (k * (1 + 0 * drift)) * (1 + drift * 0.25)
    dir_ = (A_POS - A_LOOK).normalized().lerp((B_POS - B_LOOK).normalized(), k).normalized()
    # aim leaves the hand only as the frame gets wide enough to hold the dial
    look = A_LOOK.lerp(B_LOOK, (d - da) / (db - da) if db > da else k)
    lens = 32 + (38 - 32) * k
    return look + dir_ * d, look, lens, d, k


for f in range(-1, FRAMES + 2):
    sec = f / FPS
    pos, look, lens, d, k = camera_at(sec)
    cam.location = pos
    q = (look - pos).to_track_quat("-Z", "Y")
    if f == -1:
        prev = q
    q.make_compatible(prev)
    prev = q
    cam.rotation_mode = "QUATERNION"
    roll = math.radians(7) * (1 - k)
    from mathutils import Quaternion  # noqa: E402

    cam.rotation_quaternion = q @ Quaternion((0, 0, 1), roll)
    cam_data.lens = lens
    tip = Vector((0.0, -0.33, 2.98))
    cam_data.dof.focus_distance = (tip - pos).length
    cam_data.dof.aperture_fstop = 1.1 + 6 * k
    tower.pose(minute, minute_angle(sec))
    cam.keyframe_insert("location", frame=f)
    cam.keyframe_insert("rotation_quaternion", frame=f)
    cam_data.keyframe_insert("lens", frame=f)
    cam_data.dof.keyframe_insert("focus_distance", frame=f)
    cam_data.dof.keyframe_insert("aperture_fstop", frame=f)
    minute.keyframe_insert("rotation_euler", frame=f)

# --- light: the dial itself, floodlights from below, a cool night sky ---


def area(loc, look, size, power, color):
    li = bpy.data.lights.new("area", "AREA")
    li.energy, li.size, li.color = power, size, color
    ob = bpy.data.objects.new("area", li)
    ob.location = loc
    ob.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = False
    sc.collection.objects.link(ob)


area((-5.2, -3.2, -13), (-3.2, 0, 2), 1.2, 1500, (1.0, 0.56, 0.20))
area((5.2, -3.2, -13), (3.2, 0, 2), 1.2, 1500, (1.0, 0.56, 0.20))
area((-3.4, -3.0, 5.0), (-2.2, 0.3, 10.5), 1.0, 85, (1.0, 0.70, 0.32))
area((3.4, -3.0, 5.0), (2.2, 0.3, 10.5), 1.0, 85, (1.0, 0.70, 0.32))
area((0, -7, -6.5), (0, 0, 0), 2.5, 260, (1.0, 0.66, 0.34))  # catches the gilding
area((11, -12, 13), (0, 0, 1), 7.0, 950, (0.30, 0.50, 1.0))  # cold sky
area((-1.6, -2.0, 4.6), (0, 0, 2.9), 0.9, 26, (0.50, 0.68, 1.0))  # rim on the hand in the macro

w = bpy.data.worlds.new("night")
sc.world = w
w.use_nodes = True
nt = w.node_tree
bg = nt.nodes["Background"]
tc = nt.nodes.new("ShaderNodeTexCoord")
mp = nt.nodes.new("ShaderNodeMapping")
mp.inputs["Scale"].default_value = (1.4, 1.4, 3.2)
no = nt.nodes.new("ShaderNodeTexNoise")
no.inputs["Scale"].default_value, no.inputs["Detail"].default_value = 2.1, 9.0
no.inputs["Distortion"].default_value = 0.4
ra = nt.nodes.new("ShaderNodeValToRGB")
ra.color_ramp.elements[0].position, ra.color_ramp.elements[0].color = 0.36, (0.0022, 0.0045, 0.012, 1)
ra.color_ramp.elements[1].position, ra.color_ramp.elements[1].color = 0.78, (0.050, 0.043, 0.048, 1)
nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
nt.links.new(mp.outputs["Vector"], no.inputs["Vector"])
nt.links.new(no.outputs["Fac"], ra.inputs["Fac"])
nt.links.new(ra.outputs["Color"], bg.inputs["Color"])

# --- falling rain: streaks as long as a drop travels while the shutter is open ---
RN = 9000
rs = np.random.default_rng(9)
box_lo, box_hi = np.array([-8.0, -17.0, -10.0]), np.array([8.0, -0.45, 12.0])
R0 = rs.uniform(box_lo, box_hi, (RN, 3))
R0[: RN // 5, 1] = rs.uniform(-1.6, -0.45, RN // 5)  # denser right by the dial
R0[: RN // 5, 0] = rs.uniform(-1.4, 1.4, RN // 5)
R0[: RN // 5, 2] = rs.uniform(1.2, 4.6, RN // 5)
speed = rs.uniform(6.5, 9.0, RN)
width = rs.uniform(0.0014, 0.0032, RN)
rs_keep = rs.uniform(0, 1, RN)
WIND = np.array([0.55, 0.0, -1.0])

rain_mat = bpy.data.materials.new("rain")
rain_mat.use_nodes = True
rn = rain_mat.node_tree
rn.nodes.clear()
o, mix = rn.nodes.new("ShaderNodeOutputMaterial"), rn.nodes.new("ShaderNodeMixShader")
em, tr = rn.nodes.new("ShaderNodeEmission"), rn.nodes.new("ShaderNodeBsdfTransparent")
em.inputs["Color"].default_value, em.inputs["Strength"].default_value = (1.0, 0.86, 0.66, 1), 0.95
mix.inputs["Fac"].default_value = 0.38
rn.links.new(tr.outputs[0], mix.inputs[1])
rn.links.new(em.outputs[0], mix.inputs[2])
rn.links.new(mix.outputs[0], o.inputs["Surface"])
rain_me = bpy.data.meshes.new("rain")
rain_ob = bpy.data.objects.new("rain", rain_me)
sc.collection.objects.link(rain_ob)
for vis in ("visible_diffuse", "visible_glossy", "visible_shadow", "visible_transmission"):
    setattr(rain_ob, vis, False)
faces = np.arange(RN * 4).reshape(-1, 4)


def rain_at(sec, cam_pos):
    fall = speed[:, None] * sec * WIND / np.linalg.norm(WIND)
    span = box_hi - box_lo
    near = np.zeros(RN, bool)
    near[: RN // 5] = True
    p = R0 + fall
    p[~near] = box_lo + np.mod(p[~near] - box_lo, span)
    lo, sp = np.array([-1.4, -1.6, 1.2]), np.array([2.8, 1.15, 3.4])
    p[near] = lo + np.mod(p[near] - lo, sp)
    tail = (speed / FPS * 0.42)[:, None] * WIND / np.linalg.norm(WIND)
    view = p - np.array(cam_pos)
    dist = np.linalg.norm(view, axis=1)
    side = np.cross(view, tail)
    side /= np.linalg.norm(side, axis=1)[:, None] + 1e-9
    half = side * (width * np.clip(dist / 6, 1, 2.6) / 2)[:, None]
    keep = dist > 0.35
    half[~keep] = 0
    # the dense rain by the dial is only for the macro: seen from afar it would clump into a smudge
    away = float(np.linalg.norm(np.array(cam_pos) - np.array([0, 0, 2.9])))
    drop_out = rs_keep > max(0.0, 1.0 - max(0.0, away - 1.6) / 5.0)
    half[near & drop_out] = 0
    v = np.stack([p - half, p + half, p + tail + half, p + tail - half], 1).reshape(-1, 3)
    rain_me.clear_geometry()
    rain_me.from_pydata(v.tolist(), [], faces.tolist())
    rain_me.materials.clear()
    rain_me.materials.append(rain_mat)


# --- render ---
r = sc.render
r.engine = "CYCLES"
r.resolution_x, r.resolution_y, r.resolution_percentage = args.width, args.height, 100
r.fps = FPS
r.use_motion_blur, r.motion_blur_shutter = True, 0.45
r.use_persistent_data = True
r.image_settings.file_format = "PNG"
r.image_settings.color_depth = "8"
if args.threads:
    r.threads_mode, r.threads = "FIXED", args.threads
cy = sc.cycles
cy.device = "CPU"
cy.samples = args.samples
cy.use_adaptive_sampling, cy.adaptive_threshold = True, 0.05
cy.use_denoising, cy.denoiser = True, "OPENIMAGEDENOISE"
cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces, cy.transmission_bounces = 4, 1, 2, 4
cy.caustics_reflective = cy.caustics_refractive = False
cy.sample_clamp_indirect = 4.0
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - High Contrast"
sc.view_settings.exposure = 0.45

out = pathlib.Path(args.out).resolve()
out.mkdir(parents=True, exist_ok=True)
if "-" in args.frames:
    a, b = (int(q) for q in args.frames.split("-"))
    todo = range(a, b + 1)
else:
    todo = [int(q) for q in args.frames.split(",")]
part, parts = (int(q) for q in args.part.split("/"))
for f in list(todo)[part::parts]:
    path = out / f"{f:04d}.png"
    if args.skip_existing and path.exists():
        continue
    t0 = time.time()
    sc.frame_set(f)
    rain_at(f / FPS, cam.matrix_world.translation)
    r.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    print(f"frame {f}: {time.time() - t0:.1f}s", flush=True)
