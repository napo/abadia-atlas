"""Blender (headless) step of tools/glb_paint.py: import a shape-only GLB, decimate it and unwrap it.
Run: blender --background --python tools/blender_prepare.py -- in.glb out.obj TRIANGLES [VOXEL_SIZE]"""
import sys
import bpy

args = sys.argv[sys.argv.index('--') + 1:]
src, dst, target = args[:3]
target = int(target)
voxel = float(args[3]) if len(args) > 3 else 0.0   # >0: remesh to a solid, smoothed volume first (melts hair curls, rope fringes)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1:
    bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=1e-6)
bpy.ops.mesh.quads_convert_to_tris() if False else None
bpy.ops.object.mode_set(mode='OBJECT')
if voxel > 0:
    rm = ob.modifiers.new('r', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = voxel
    bpy.ops.object.modifier_apply(modifier='r')
    sm = ob.modifiers.new('s', 'SMOOTH'); sm.iterations = 2; sm.factor = 0.5
    bpy.ops.object.modifier_apply(modifier='s')
tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
mod = ob.modifiers.new('d', 'DECIMATE'); mod.ratio = min(1.0, target / tris); mod.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.004)
bpy.ops.object.mode_set(mode='OBJECT')
print('TRIS', sum(len(p.vertices) - 2 for p in ob.data.polygons))
bpy.ops.wm.obj_export(filepath=dst, export_selected_objects=True, export_uv=True, export_normals=True, export_materials=False, forward_axis='Y', up_axis='Z')
