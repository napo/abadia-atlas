import bpy,os
for name in ['Atlas','Entrance']:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=os.path.abspath('work/'+name+'.glb'))
 meshes=list(bpy.data.meshes)
 assert meshes and len(bpy.data.images)>=2
 assert all(im.size[0]==128 for im in bpy.data.images)
 print('VERIFIED',name,len(meshes),sum(len(m.polygons) for m in meshes),len(bpy.data.images))
