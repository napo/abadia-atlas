"""Generate the Blender studio and a small Cycles preview from the exported GLB."""
import bpy,math,os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('work/Exterior.glb'))
scene=bpy.context.scene
scene.world=bpy.data.worlds.new('Exterior')
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.72,.84,1,1)
bg.inputs[1].default_value=.65
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.use_denoising=False
scene.cycles.max_bounces=3
scene.render.resolution_x=1440
scene.render.resolution_y=1080
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
bpy.ops.mesh.primitive_plane_add(size=2000,location=(100,96,-5.15))
plane=bpy.context.object;plane.name='Backdrop'
stone=bpy.data.materials.new('Slate')
stone.diffuse_color=(.038,.082,.101,1)
plane.data.materials.append(stone)
bpy.ops.object.light_add(type='SUN',location=(140,-40,200))
sun=bpy.context.object;sun.data.energy=3.1;sun.data.angle=.17
sun.data.color=(1,.86,.68)
sun.rotation_euler=Vector((.6,-.5,-1)).to_track_quat('-Z','Y').to_euler()
target=Vector((112,96,10))
bpy.ops.object.camera_add(location=target+Vector((-175,310,230)))
camera=bpy.context.object;scene.camera=camera
camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type='ORTHO';camera.data.ortho_scale=292;camera.data.clip_end=1600
scene.render.filepath='//Exterior.png'
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=="VIEW_3D":
   space=area.spaces.active
   space.region_3d.view_perspective="CAMERA"
   space.shading.color_type="TEXTURE"
   space.overlay.show_overlays=False
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('work/Exterior.blend'),compress=True)
bpy.ops.render.render(write_still=True)
target=Vector((136,162,9))
camera.location=target+Vector((66,160,52))
camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.ortho_scale=73
scene.render.filepath='//Gate.png'
bpy.ops.render.render(write_still=True)
