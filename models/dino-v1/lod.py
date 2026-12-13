"""Build distance meshes from the approved Blender GLBs. No close mesh is modified.
blender -b -P models/dino-v1/lod.py
"""
import bpy, bmesh, gzip, tempfile, sys
from pathlib import Path
from mathutils import Vector

src = Path(__file__).resolve().parent
out = Path(sys.argv[sys.argv.index('--')+1]).resolve() if '--' in sys.argv else src
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
far = {'Canopy': .39, 'Cycad': .45, 'Rib': .48, 'Bank': .32, 'Rock': .48, 'Volcano': .24}
with tempfile.TemporaryDirectory() as directory:
    for pack in ('flora','geology'):
        origin = Path(directory)/f'{pack}.glb'
        origin.write_bytes(gzip.decompress((src/f'dino-{pack}.glb.gz').read_bytes()))
        bpy.ops.import_scene.gltf(filepath=str(origin))

for o in list(bpy.context.scene.objects):
    name=o.name
    if name not in far:
        bpy.data.objects.remove(o,do_unlink=True)
        continue
    # Weld exact split normals/colors from glTF first; neighboring triangles then
    # reduce together. Keep boundary leaves and the broad silhouette.
    min_max=[(min(v.co[i] for v in o.data.vertices),max(v.co[i] for v in o.data.vertices)) for i in range(3)]
    mesh=bmesh.new()
    mesh.from_mesh(o.data)
    bmesh.ops.remove_doubles(mesh,verts=list(mesh.verts),dist=.00065)
    bmesh.ops.triangulate(mesh,faces=list(mesh.faces))
    mesh.to_mesh(o.data)
    mesh.free()
    bpy.context.view_layer.objects.active=o
    dec=o.modifiers.new('Distant silhouette','DECIMATE')
    dec.ratio=far[name]
    dec.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=dec.name)
    o.data.validate(clean_customdata=False)
    o.data.update()
    o.name=name+'Far'
    attr=o.data.color_attributes.active_color
    if attr is None:raise RuntimeError(name+' lost vertex color')
    print(name,len(o.data.polygons),min_max)

file=out/'dino-lod.glb'
bpy.ops.export_scene.gltf(filepath=str(file),export_format='GLB',export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_cameras=False,export_lights=False)
with (out/'dino-lod.glb.gz').open('wb') as fp:
    with gzip.GzipFile(filename='',fileobj=fp,mode='wb',mtime=0,compresslevel=9) as zipped:
        zipped.write(file.read_bytes())
file.unlink()
