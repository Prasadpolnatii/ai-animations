"""Shared by every plate scene: arguments, night light, camera, render settings, cropped renders."""
import argparse
import json
import math
import pathlib
import sys
import time

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Quaternion, Vector

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
FONT = str(HERE / "assets" / "UncialAntiqua.ttf")
SCORE = json.loads((HERE.parent / "src" / "score.json").read_text())


def args(**extra):
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="out/plates")
    ap.add_argument("--width", type=int, default=648, help="plates are 1.2x the video width, so camera moves stay sharp")
    ap.add_argument("--samples", type=int, default=12)
    ap.add_argument("--threads", type=int, default=0)
    ap.add_argument("--only", default="", help="comma-separated plate names (prefixes)")
    ap.add_argument("--part", default="0/1", help="i/n: render every n-th plate, to share the work between processes")
    ap.add_argument("--skip-existing", action="store_true")
    for k, v in extra.items():
        ap.add_argument(f"--{k}", default=v)
    return ap.parse_args()


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def area(loc, look, size, power, color, shape=None):
    li = bpy.data.lights.new("area", "AREA")
    li.energy, li.size, li.color = power, size, color
    if shape:
        li.shape, li.size_y = "RECTANGLE", shape
    ob = link(bpy.data.objects.new("area", li))
    ob.location = loc
    ob.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    ob.visible_camera = False
    return ob


def camera(loc, look, lens, fstop=0.0, focus=None, roll=0.0, sensor=24.0, shift=(0, 0)):
    data = bpy.data.cameras.new("cam")
    cam = link(bpy.data.objects.new("cam", data))
    data.sensor_fit, data.sensor_width, data.lens = "HORIZONTAL", sensor, lens
    data.shift_x, data.shift_y = shift
    data.clip_end = 2000
    cam.location = loc
    cam.rotation_mode = "QUATERNION"
    q = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y")
    cam.rotation_quaternion = q @ Quaternion((0, 0, 1), math.radians(roll))
    if fstop:
        data.dof.use_dof = True
        data.dof.aperture_fstop = fstop
        data.dof.focus_distance = (Vector(focus or look) - Vector(loc)).length
    bpy.context.scene.camera = cam
    return cam


def world(color=(0.004, 0.007, 0.016), strength=1.0):
    w = bpy.data.worlds.new("night")
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value, bg.inputs["Strength"].default_value = (*color, 1), strength


def tower_lights():
    """The same floodlights as shot 1."""
    area((-5.2, -3.2, -13), (-3.2, 0, 2), 1.2, 1500, (1.0, 0.56, 0.20))
    area((5.2, -3.2, -13), (3.2, 0, 2), 1.2, 1500, (1.0, 0.56, 0.20))
    area((-3.4, -3.0, 5.0), (-2.2, 0.3, 10.5), 1.0, 85, (1.0, 0.70, 0.32))
    area((3.4, -3.0, 5.0), (2.2, 0.3, 10.5), 1.0, 85, (1.0, 0.70, 0.32))
    area((0, -7, -6.5), (0, 0, 0), 2.5, 260, (1.0, 0.66, 0.34))
    area((11, -12, 13), (0, 0, 1), 7.0, 950, (0.30, 0.50, 1.0))


def setup(a, height, exposure=0.45, transparent=False, bounces=4, zoom=1.0):
    sc = bpy.context.scene
    r = sc.render
    r.engine = "CYCLES"
    width = int(round(a.width * zoom / 2) * 2)  # zoom: extra pixels for plates the edit pushes into
    r.resolution_x, r.resolution_y, r.resolution_percentage = width, int(round(width * height / 2) * 2), 100
    r.fps = 30
    r.use_persistent_data = True
    r.film_transparent = transparent
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGBA" if transparent else "RGB"
    if a.threads:
        r.threads_mode, r.threads = "FIXED", a.threads
    cy = sc.cycles
    cy.device, cy.samples = "CPU", a.samples
    cy.use_adaptive_sampling, cy.adaptive_threshold = True, 0.05
    cy.use_denoising, cy.denoiser = True, "OPENIMAGEDENOISE"
    cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces, cy.transmission_bounces = bounces, 2, 2, 4
    cy.caustics_reflective = cy.caustics_refractive = False
    cy.sample_clamp_indirect = 4.0
    sc.view_settings.view_transform, sc.view_settings.look = "AgX", "AgX - High Contrast"
    sc.view_settings.exposure = exposure


def wanted(a, name):
    names = [q for q in a.only.split(",") if q]
    if names and not any(name.startswith(q) for q in names):
        return False
    a.seen = getattr(a, "seen", -1) + 1
    i, n = map(int, a.part.split("/"))
    return a.seen % n == i and not (a.skip_existing and (pathlib.Path(a.out) / f"{name}.png").exists())


def render(a, name, objects=None, frame=None, margin=0.02, meta=None):
    """Render a plate. With `objects`, only their bounding box is rendered, and its place is recorded."""
    sc, r = bpy.context.scene, bpy.context.scene.render
    out = pathlib.Path(a.out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    if frame is not None:
        sc.frame_set(frame)
    box = None
    if objects:
        bpy.context.view_layer.update()
        pts = [world_to_camera_view(sc, sc.camera, ob.matrix_world @ Vector(c)) for ob in objects for c in ob.bound_box]
        box = [max(0, min(p.x for p in pts) - margin), max(0, min(p.y for p in pts) - margin),
               min(1, max(p.x for p in pts) + margin), min(1, max(p.y for p in pts) + margin)]
        r.use_border = r.use_crop_to_border = True
        r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = box
    else:
        r.use_border = r.use_crop_to_border = False
    r.filepath = str(out / f"{name}.png")
    t0 = time.time()
    bpy.ops.render.render(write_still=True)
    if box or meta:
        info = dict(meta or {})
        if box:
            # as fractions of the full picture, so the edit does not depend on the render size
            x0, x1 = int(r.resolution_x * box[0]), int(r.resolution_x * box[2])
            y0, y1 = int(r.resolution_y * box[1]), int(r.resolution_y * box[3])
            info.update(left=x0 / r.resolution_x, top=1 - y1 / r.resolution_y, width=(x1 - x0) / r.resolution_x, height=(y1 - y0) / r.resolution_y)
        (out / f"{name}.json").write_text(json.dumps(info))
    print(f"plate {name}: {time.time() - t0:.1f}s", flush=True)


def project(p):
    """Where a point lands in the picture: across, down (0-1), distance."""
    sc = bpy.context.scene
    bpy.context.view_layer.update()
    q = world_to_camera_view(sc, sc.camera, Vector(p))
    return [round(q.x, 5), round(1 - q.y, 5), round(q.z, 2)]
