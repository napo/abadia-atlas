"""Blender (headless) helper: reduce an already textured GLB (e.g. a Rodin export) to a web-sized model.

Usage:
  blender -b --python tools/blender_reduce_glb.py -- INPUT.glb OUTPUT.glb [TRIANGLES] [TEXTURE_PX]

Keeps the UV layout and the base-colour texture, drops the normal and metallic-roughness maps (the Atlas renderers shade the figure
themselves), decimates by edge collapse and downsizes the texture. Provenance and licence of the input must be recorded by the caller.
"""
import sys
import bpy

argv = sys.argv[sys.argv.index('--') + 1:]
src, dst = argv[0], argv[1]
target = int(argv[2]) if len(argv) > 2 else 30000
px = int(argv[3]) if len(argv) > 3 else 1024

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for o in meshes:
    bpy.context.view_layer.objects.active = o
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > target:
        mod = o.modifiers.new('dec', 'DECIMATE')
        mod.ratio = target / n
        mod.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    print('TRIS', sum(len(p.vertices) - 2 for p in o.data.polygons))
    for slot in o.material_slots:
        m = slot.material
        if not m or not m.use_nodes:
            continue
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        for key in ('Normal', 'Metallic', 'Roughness'):
            if bsdf and bsdf.inputs[key].links:
                for l in list(bsdf.inputs[key].links):
                    nt.links.remove(l)
for img in bpy.data.images:
    if img.size[0] > px:
        img.scale(px, px)
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=88,
                          use_selection=False, export_apply=True)
