"""Reproduce the two views of the combined analytical model with Blender."""
from pathlib import Path
src=Path('scripts/exterior.py').read_text().split('target=Vector((136')[0]
for asset,scene_name,focus,offset,width in [('United','Abbazia',(112,96,10),(-175,310,230),293),('Library3D','Biblioteca3D',(56,72,13),(165,310,485),141)]:
    program=src.replace('work/Exterior.glb','work/'+asset+'.glb').replace('Exterior',scene_name)
    program=program.replace('112,96,10',','.join(map(str,focus))).replace('-175,310,230',','.join(map(str,offset))).replace('scale=292','scale='+str(width))
    program=program.replace('samples=12','samples=16')
    exec(program)
    names=[obj.name for obj in bpy.context.scene.objects]
    assert all(any(name.startswith('Level '+str(i)) for name in names) for i in range(3)),names
    assert ('Maze path' in names)==(asset=='Library3D')
