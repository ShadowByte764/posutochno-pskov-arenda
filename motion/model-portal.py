"""Build the bronze jamb in a standalone Blender background process."""
from pathlib import Path

import bpy


def finish(name, color, metallic, roughness, emission=0.0):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = emission
    return material


def portal_profile(name, material, width, height, band, depth, edge, y):
    x = width / 2
    z = height / 2
    outline = [
        (-x, -z), (-x + band, -z), (-x + band, z - band),
        (x - band, z - band), (x - band, -z), (x, -z), (x, z), (-x, z),
    ]
    vertices = [(a, y + side, b) for side in (-depth / 2, depth / 2) for a, b in outline]
    count = len(outline)
    faces = [tuple(reversed(range(count))), tuple(range(count, count * 2))]
    faces.extend((i, (i + 1) % count, (i + 1) % count + count, i + count) for i in range(count))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(f"GEO-{name}", mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    bevel = obj.modifiers.new("Machined edges", "BEVEL")
    bevel.width = edge
    bevel.segments = 3
    bevel.profile = 0.65
    obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return obj


bronze = finish("Patinated bronze", (.32, .16, .067), .79, .33)
graphite = finish("Blackened steel", (.085, .07, .055), .73, .38)
amber = finish("Light in recessed seam", (.54, .25, .082), .53, .42, .42)
portal_profile("Outer jamb", graphite, 2.8, 4.21, .235, .42, .04, 0)
portal_profile("Bronze reveal", bronze, 2.67, 4.125, .14, .46, .027, -.08)
portal_profile("Inner rebate", graphite, 2.393, 3.985, .054, .34, .009, -.095)
portal_profile("Light seam", amber, 2.425, 4.0, .018, .016, .004, -.312)
portal_profile("Bronze back edge", bronze, 2.80, 4.22, .043, .026, .009, .20)

for obj in bpy.context.selected_objects:
    obj.select_set(False)
for obj in bpy.context.collection.objects:
    if obj.name.startswith("GEO-"):
        obj.select_set(True)

target = Path(__file__).resolve().parent.parent / "dist" / "assets" / "bronze-portal.glb"
bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True, export_apply=True)
