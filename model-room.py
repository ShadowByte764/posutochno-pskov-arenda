"""Generate the opening set and render its static fallback with Blender."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

root = Path(__file__).resolve().parent / "dist" / "assets"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def material(name, color, rough=.55, metallic=0, emission=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Emission Color"].default_value = (*color, 1)
    bsdf.inputs["Emission Strength"].default_value = emission
    return mat

plaster = material("Blue limewash", (.16, .20, .235))
trim = material("Limestone", (.38, .37, .34))
floor = material("Smoked oak", (.24, .115, .064), .33)
groove = material("Floor joints", (.12, .058, .035))
fabric = material("Oatmeal linen", (.71, .60, .46), .88)
rust = material("Rust velvet", (.41, .115, .052), .85)
ink = material("Ink wool", (.035, .068, .093), .86)
wood = material("Walnut", (.23, .11, .056), .36)
brass = material("Bronze", (.39, .24, .11), .26, .72)
lamp = material("Opal glass", (.98, .62, .29), .28, emission=1.4)
soil = material("Charcoal ceramic", (.048, .057, .052))
leaf = material("Olive leaf", (.135, .21, .104), .72)
blue = material("Evening sky", (.19, .34, .55), emission=.9)
cloud = material("Twilight haze", (.3, .38, .47), emission=.25)
city = material("Silhouettes", (.09, .125, .17), emission=.18)
water = material("Great River", (.12, .25, .36), .24, .22, .23)

def finish(obj, name, mat):
    obj.name = "GEO-" + name
    obj.data.materials.append(mat)
    return obj

def block(name, location, size, mat, radius=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = finish(bpy.context.object, name, mat)
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if radius:
        bevel = obj.modifiers.new("Rounded edges", "BEVEL")
        bevel.width = radius
        bevel.segments = 3
        obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return obj

def sphere(name, location, size, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=location)
    obj = finish(bpy.context.object, name, mat)
    obj.scale = size
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj

def cylinder(name, location, radius, depth, mat, upper=None):
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=radius, radius2=radius if upper is None else upper, depth=depth, location=location)
    obj = finish(bpy.context.object, name, mat)
    for poly in obj.data.polygons:
        poly.use_smooth = len(poly.vertices) <= 4
    return obj

def profile(name, outline, near, far, mat):
    n = len(outline)
    verts = [(x, y, z) for y in (near, far) for x, z in outline]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    faces += [(i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("GEO-" + name, mesh)
    scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    return obj

# The window is actual negative space. The stone surround, jambs and arch use the same radius.
cx, spring, radius = 2.14, 2.58, 1.3
for i in range(24):
    a, b = math.pi*i/24, math.pi*(i+1)/24
    def arc(r, theta):
        return cx+r*math.cos(theta), spring+r*math.sin(theta)
    profile(f"Arch stone {i:02}", [arc(radius,a), arc(radius,b), arc(radius+.19,b), arc(radius+.19,a)], 3.66, 4.27, trim)
    profile(f"Wall above arch {i:02}", [arc(radius+.18,a), arc(radius+.18,b), (arc(radius+.18,b)[0],4.62), (arc(radius+.18,a)[0],4.62)], 3.91, 4.25, plaster)
for side in (-1, 1):
    block("Stone jamb", (cx+side*(radius+.09), 3.96, 1.58), (.18,.61,2.0), trim, .022)
    block("Bronze mullion", (cx+side*1.27, 4.14, 1.56), (.034,.04,2.03), brass)
block("West wall", (-2.48,4.08,2.3), (6.29,.33,4.6), plaster)
block("East wall", (5.29,4.08,2.3), (3.34,.33,4.6), plaster)
block("Below sill", (cx,4.08,.26), (2.65,.33,.52), plaster)
block("Window sill", (cx,3.86,.54), (2.82,.77,.125), trim, .035)
block("Window crossbar", (cx,4.14,2.48), (2.57,.045,.045), brass, .012)
block("Window upright", (cx,4.14,2.24), (.044,.045,3.34), brass, .012)
block("Left return", (-5.54,.2,2.3), (.22,7.6,4.6), plaster)
block("Right return", (6.9,.2,2.3), (.22,7.6,4.6), plaster)
block("Floor", (.68,-.8,-.09), (12.42,12.2,.18), floor)
block("Ceiling", (.68,.45,4.68), (12.42,7.6,.16), plaster)
block("Baseboard", (-2.42,3.883,.11), (6.15,.07,.14), trim, .012)

# Shallow floor joints, laid in staggered runs.
for i in range(29):
    x = -5.42+i*.44
    block("Long floor joint", (x,-.8,.002), (.008,12.18,.004), groove)
    for j in range(5):
        y = -5.8+j*2.13+(i%3)*.61
        block("Short floor joint", (x+.214,y,.002), (.424,.009,.004), groove)

# Furniture uses separate cushions and seams to give the light something to catch.
block("Woven rug", (2.06,.45,.024), (5.1,3.1,.035), ink, .018)
for i in range(23):
    block("Rug edge weave", (-.36+i*.22,-1.06,.047), (.08,.046,.007), fabric)
block("Sofa apron", (2.18,2.17,.32), (3.56,1.24,.29), wood, .045)
block("Linen sofa back", (2.18,2.68,.89), (3.57,.34,1.09), fabric, .135)
for i in range(3):
    x = 1.11+i*1.07
    block("Linen seat", (x,2.12,.52), (1.05,.93,.24), fabric, .113)
    cushion = block("Back cushion", (x,2.52,.995), (1.01,.33,.65), fabric, .154)
    cushion.rotation_euler.x = math.radians(-9)
for x in (.46,3.90):
    block("Sofa arm", (x,2.13,.72), (.35,1.22,.54), fabric, .14)
    for y in (1.72,2.62):
        cylinder("Sofa foot", (x,y,.13), .058,.26,wood)
for i, mat in enumerate((ink, rust, ink)):
    cushion = block("Throw pillow", (1.0+i*1.11,2.275,.94), (.49,.23,.53), mat, .105)
    cushion.rotation_euler = (.24,.19*(-1)**i,.08)
table = cylinder("Coffee table top", (2.55,.24,.44), .78,.082,wood)
table.scale.y = .64
base = cylinder("Coffee table base", (2.55,.24,.22), .31,.40,wood,.39)
base.scale.y = .72
block("Book", (2.30,.27,.505), (.32,.23,.048), rust, .017).rotation_euler.z = .34
cylinder("Stoneware cup", (2.77,.17,.53), .064,.092,trim,.079)
cylinder("Side table", (4.44,2.21,.63), .47,.062,wood)
cylinder("Lamp pole", (4.44,2.21,1.0), .028,.72,brass)
sphere("Lamp globe", (4.44,2.21,1.40), (.20,.20,.20), lamp)
cylinder("Olive planter", (.02,3.03,.33), .30,.54,soil,.37)
cylinder("Olive trunk", (.02,3.03,1.01), .035,1.51,wood,.025).rotation_euler.y = -.15
for i in range(23):
    phi = i*2.39996
    x = -.06+math.cos(phi)*(.34+.12*math.sin(i*2.1))
    y = 3.02+math.sin(phi)*.44
    z = 1.3 + (i%7)*.13
    twig = sphere("Olive foliage", (x,y,z), (.20,.091,.042), leaf)
    twig.rotation_euler = (.18*i,.39*math.cos(phi),phi)
for side in (-1, 1):
    for i in range(12):
        x = cx+side*(1.55+i*.055)
        block("Linen drapery", (x,3.56+(.085 if i%2 else 0), 1.96), (.097,.14,3.80), fabric, .043)
block("Window sky", (2.0,12,5.45), (28,.14,15), blue)
block("Horizon glow", (2.0,11.65,1.55), (27,.065,1.5), cloud)
block("River plane", (2.0,9.0,-.35), (24,6,.15), water)
for i in range(21):
    x = -7+i*.91
    height = .32+.95*(.5+.5*math.sin(i*1.92))
    block("Far roofs", (x,10.8,height*.5-.06), (.78,.62,height), city)
for x, height in ((1.58,1.93),(2.13,2.42),(2.72,1.78)):
    block("Tower silhouette", (x,10.5,height*.49), (.34,.42,height), city)
    cylinder("Tower roof", (x,10.5,height+.13), .27,.37,city,.017)

# Merge repeated solid parts by finish for fewer draw calls in the browser.
for mat in bpy.data.materials:
    group = [obj for obj in scene.objects if obj.type == "MESH" and obj.active_material == mat]
    if not group:
        continue
    bpy.ops.object.select_all(action="DESELECT")
    for obj in group:
        bpy.context.view_layer.objects.active = obj
        for modifier in list(obj.modifiers):
            bpy.ops.object.modifier_apply(modifier=modifier.name)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = group[0]
    if len(group) > 1:
        bpy.ops.object.join()
    bpy.context.object.name = "GEO-" + mat.name

def aim(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()

def area(name, point, target, color, energy, size):
    light = bpy.data.lights.new(name, "AREA")
    light.color, light.energy, light.shape, light.size = color, energy, "DISK", size
    obj = bpy.data.objects.new(name, light)
    scene.collection.objects.link(obj)
    obj.location = point
    aim(obj,target)

world = bpy.data.worlds.new("Blue hour")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (.17,.22,.34,1)
world.node_tree.nodes["Background"].inputs[1].default_value = .32
area("Sky bounce", (2.02,3.82,2.74), (1.27,.06,.70), (.53,.68,1), 630, 2.48)
area("Street glow", (4.24,3.61,2.22), (2.13,.12,.74), (1,.49,.23), 290, 1.15)
area("Soft fill", (1.5,-2.6,3.42), (2.81,1.8,1.03), (.70,.78,1), 330, 4.1)
area("Lamp bounce", (4.41,2.20,1.64), (3.79,2.1,.45), (1,.48,.2), 35, .62)
bpy.ops.object.camera_add(location=(-1.25,-6.15,1.74))
scene.camera = bpy.context.object
scene.camera.data.lens = 25.5
aim(scene.camera, (.36, 3.58, 1.88))

if "--only-poster" not in sys.argv:
    for obj in scene.objects:
        obj.select_set(obj.type == "MESH")
    bpy.ops.export_scene.gltf(filepath=str(root / "blue-hour.glb"), export_format="GLB", use_selection=True)
scene.render.engine = "CYCLES"
scene.cycles.samples = 24
scene.cycles.use_denoising = True
scene.view_settings.view_transform = "AgX"
scene.render.resolution_x, scene.render.resolution_y = 1480, 920
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 87
scene.render.filepath = str(root / "blue-hour.webp")
bpy.ops.render.render(write_still=True)
