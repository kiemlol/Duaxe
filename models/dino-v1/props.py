"""Blender 4.3. Rebuild Dinosaur Island's playable props and set dressing.

blender -b -t 4 -P models/dino-v1/props.py -- --out /tmp/duaxe-dino-props --render
Local Z is up. Exports use GLTF Y up and preserve the scene's gameplay pivots.
"""
import argparse
import gzip
import sys
from pathlib import Path
import bmesh

p = argparse.ArgumentParser()
p.add_argument('--out', default='/tmp/duaxe-dino-props')
p.add_argument('--render', action='store_true')
opt = p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
out = Path(opt.out).resolve()
out.mkdir(parents=True, exist_ok=True)
# Shared source-only geometry utilities. No linked Blender data or textures.
build = Path(__file__).resolve().parent.parent/'build.py'
exec(build.read_text().split('# Riding armour')[0])
bpy.context.preferences.filepaths.save_version=0
rng = random.Random(143763)
V = Vector
def L(a,b,t):return a*(1-t)+b*t
def paint(a,b,t):return tuple(u*(1-t)+v*t for u,v in zip(lin(a),lin(b)))
def vertex_poly(pts,faces,inks):
    n=len(v)
    v.extend(pts);f.extend(tuple(n+i for i in face) for face in faces)
    colors.extend(inks)
def quad(a,b,c,d,ink):
    add([a,b,c,d],[(0,1,2,3)],ink)
def poly(coords, y, ink, depth=.045):
    pts=[(x,y-d,z) for d in (0,depth) for x,z in coords]
    n=len(coords)
    faces=[tuple(reversed(range(n))), tuple(range(n,n*2))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    add(pts,faces,ink)
def bevel_box(loc, size, bevel, dark, edge):
    x,y,z=loc; sx,sy,sz=(v*.5 for v in size)
    rings=[]
    for dz,scale in [(-sz,0),(-sz+bevel,1),(sz-bevel,1),(sz,0)]:
        a=sx-bevel*(1-scale); b=sy-bevel*(1-scale); e=min(a,b,bevel*.64)
        rings.append([(x+X,y+Y,z+dz) for X,Y in [(-a+e,-b),(a-e,-b),(a,-b+e),(a,b-e),(a-e,b),(-a+e,b),(-a,b-e),(-a,-b+e)]])
    for r in range(3):
        for j in range(8):
            k=(j+1)%8
            quad(rings[r][j],rings[r][k],rings[r+1][k],rings[r+1][j],dark if r==1 else edge)
    add(list(reversed(rings[0])),[tuple(range(8))],edge)
    add(rings[-1],[tuple(range(8))],edge)
def fossil_spiral(cx,cy,cz,scale):
    pts=[]
    for i in range(29):
        u=i/28; a=1.05+u*tau*1.56; r=.035+.59*u
        pts.append((cx+scale*r*cos(a),cy,cz+scale*r*sin(a)))
    for i,(a,b) in enumerate(zip(pts,pts[1:])):
        rod(a,b,(.025+i*.00093)*scale,['88615b','a97b67','c69a75'][int(i/10)],n=5)
    for i in range(4,26,2):
        a=V(pts[i]); b=a+V((a.x-cx,0,a.z-cz))*.21
        rod(a,b,.018*scale,'cba486',n=5)
def ico_data(s=2):
    m=bmesh.new()
    bmesh.ops.create_icosphere(m,subdivisions=s,radius=1)
    m.verts.ensure_lookup_table(); [setattr(p,'index',i) for i,p in enumerate(m.verts)]
    verts=[v.co.copy() for v in m.verts]
    faces=[tuple(v.index for v in face.verts) for face in m.faces]
    m.free()
    return verts,faces

# A ring of staggered, cracked plates over incandescent basalt.
iv,it=ico_data(3)
mv=[]
for i,point in enumerate(iv):
    bowl=max(0,point.dot(V((.66,-.44,.60)).normalized()))**25
    limb=.103*sin(point.x*4.9+point.z*3.0)*cos(point.y*4.47-.8)
    blend=.91+limb+.031*cos(point.y*7.3)-.29*bowl+rng.uniform(-.045,.045)
    mv.append(V((point.x*1.52,point.y*1.50,point.z*1.44))*blend)
for i,(a,b,c) in enumerate(it):
    pts=(mv[a],mv[b],mv[c]); n=sum(pts,V())/3
    if n.length<.05:continue
    fault=sin(n.x*5.4+n.z*2.6)+cos(n.y*5-n.z*3)
    cracked=abs(fault)<.23 or (fault>.92 and i%9==0)
    sc=(.76+.18*rng.random()) if cracked else (.967+.029*rng.random())
    inside=[L(n,u,sc)+n.normalized()*(.012+.045*rng.random()) for u in pts]
    k=max(0,min(4,int(2+2*sin(n.z*4+n.x*1.84)+.66*rng.random())))
    base=['49394a','574254','524457','6f534f','674f56'][k]
    hot=['f14c22','ff8b2d','bc2d28','ffc462'][i%4]
    low=[_.copy() for _ in pts]
    inset=tuple(range(3))
    add(inside,[inset],base)
    for j in range(3):
        k=(j+1)%3
        vertex_poly([inside[j],inside[k],low[k],low[j]],[(0,1,2,3)],
                    [lin(base)]*2+[lin(hot if cracked else '473345')]*2)
finish('Meteor')

# Carved flare columns: asymmetric bent tongues, warm core and amber tips.
def flame(cx,cy,b,r,h,tilt,j):
    sides=12; pts=[]; cols=[]
    for i,(u,scale) in enumerate([(0,.86),(.17,1),(.34,.83),(.57,.66),(.78,.35),(1,.02)]):
        for k in range(sides):
            a=k*tau/sides
            w=scale*r*(1+.14*sin(a*3+j)+.085*cos(a*5+i))
            pts.append((cx+tilt*u*u+.27*sin(j+u*4)*u+w*cos(a),cy+sin(j+u*3)*.43*u+w*sin(a),b+h*u))
            inner=.09+.44*u+.28*abs(sin(a*1.5+j+u*5))+.13*sin(i+j)
            cols.append(paint('e93b09' if j>0 else 'fa540d','ffdf57',max(0,min(1,inner))))
    fs=[(i*sides+k,i*sides+(k+1)%sides,(i+1)*sides+(k+1)%sides,(i+1)*sides+k) for i in range(5) for k in range(sides)]
    vertex_poly(pts,fs,cols)
flame(0,0,-2.47,.83,5.25,.36,0)
for j in range(6):
    a=j*tau/6
    flame(.79*cos(a),.79*sin(a),-2.44,.59+.10*sin(j),2.55+.31*j,cos(a)*.53,j+1)
finish('LavaVent')

# Tiny cooling splinter and billowing ash used by the existing effects.
vv,ff=ico_data(2)
for i,face in enumerate(ff):
    pts=[V((vv[k].x*.85,vv[k].y*(.58+.2*sin(k)),vv[k].z*1.10)) for k in face]
    add(pts,[(0,1,2)],['bb3420','ffee88','ff922f','fe5723','ff6c28'][i%5])
finish('Cinder')
vv,ff=ico_data(2)
pts=[]
for p0 in vv:
    a=p0.normalized()
    p1=a*(.84+.14*cos(a.x*8+a.z*2)+.14*sin(a.z*9.1-a.y*3))
    pts.append((p1.x*1.07,p1.y*.94,p1.z*.83+.16))
vertex_poly(pts,ff,[paint('7b616d','e7c6b7',max(0,min(1,(u[2]+.62)/1.92))) for u in pts])
finish('AshPuff')

# Direction markers: keep original arrow direction and visibility, with a
# thicker lithic body, brass fittings and a high-contrast amber chevron.
bevel_box((0,0,.56),(2.95,.17,1.15),.077,'4a313b','865941')
for i in range(3):
    x=-1.225+.81*i
    coords=[(x+.54,.16),(x+.54,.39),(x+.18,.59),(x+.54,.81),(x+.54,1.035),(x-.015,.69),(x-.015,.49)]
    coords=[(-x,z) for x,z in reversed(coords)]
    poly(coords,-.094,'fecb5b',.022)
    # A 180-degree instance ends up pointing the other way to the driver.
    poly(coords,.123,'fecb5b',.022)
for sy in [-1,1]:
    for x in [-1.29,1.29]:
        for z in [.12,1.00]:ball((x,.084*sy,z),(.084,.083,.078),'ad7849',7,4)
finish('Turn')

# A compact expedition cache. This keeps the shared pickup's exact gameplay
# actions, while resembling the other stone, ochre and malachite fittings.
bevel_box((0,0,-.055),(.91,.88,.80),.079,'42675a','62847a')
for x in [-.279,.279]:
    bevel_box((x,0,-.05),(.123,.922,.855),.029,'b27635','e4a752')
bevel_box((0,0,.315),(.95,.92,.197),.021,'3b544e','8f9d74')
bevel_box((0,-.466,.15),(.256,.080,.283),.022,'c58b46','ffe1a5')
ball((0,.004,.488),(.192,.192,.157),'ffe280',8,4)
for j in range(4):
    a=j*tau/4
    x,y=.29*cos(a),.29*sin(a)
    rod((x,y,.401),(.71*x,.71*y,.413),.033,'d7c097')
finish('Gift')

# Entry monoliths; roadside feet and a sandstone lancet above the sign.
for sign in [-1,1]:
    for i,(x,z,w,h) in enumerate([(8.13,-.04,1.58,1.03),(8.18,1.59,1.24,2.23),(8.12,3.85,1.12,2.34),(7.99,6.00,1.01,1.95),(7.67,7.66,1.46,1.30),(7.59,8.39,1.09,.28)]):
        bevel_box((x*sign,.14*sin(i),z),(w,1.98-i*.09,h),.16,['3d3544','4e414a','57464a'][i%3],['72534c','896252','8b695a'][i%3])
        for j in range(3):
            dx=rng.uniform(-.31,.31); zz=z+rng.uniform(-.26,.26)*h
            if i<5:rod((x*sign+dx,-.87+i*.045,zz),(x*sign+dx+.21,-.91+i*.045,zz-.18),.027,'ae7757',.014,4)
    fossil_spiral(sign*8.10,-.96,3.22,.75)
    # Capping bone details outside the race corridor.
    bevel_box((sign*8.10,.07,3.69),(.88,1.28,7.56),.16,'554454','71514f')
    rod((sign*7.31,-.14,7.18),(sign*5.26,-.79,7.43),.103,'a67d55',n=7)
    rod((sign*7.29,.13,7.69),(sign*5.33,-.66,7.67),.09,'886349',n=7)
    for j in range(3):
        x=sign*(8.37-j*.26); z=7.97+j*.27
        rod((x,-.65,z),(x+sign*.13,-.78,z+.42-j*.05),.18,'ceb28f',.067,7)
for i in range(12):
    x=(i-5.5)*1.208
    bevel_box((x,0,8.49+.49*cos(x*.228)),(1.19,1.07,.56),.09,['60505a','66505a','745858'][i%3],'9d785e')
    if i in [0,1,3,8,10,11]:
        fossil_spiral(x,-.58,8.49+.49*cos(x*.228),.36)
finish('DinoGate')

assets=list(bpy.context.scene.objects)
for ob in assets:
    ob.data.color_attributes.active_color=ob.data.color_attributes['Color']
    mat=bpy.data.materials.new('Pigment / '+ob.name)
    mat.use_nodes=True
    mat.diffuse_color=(.7,.7,.7,1)
    nt=mat.node_tree; bsdf=nt.nodes.get('Principled BSDF')
    vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Color'
    nt.links.new(vc.outputs['Color'],bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value=.83
    if ob.name in ('LavaVent','Cinder'):
        nt.links.new(vc.outputs['Color'],bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value=.53
    ob.data.materials.append(mat)
    if ob.name in ('AshPuff','LavaVent'):
        for poly0 in ob.data.polygons:poly0.use_smooth=True
file=out/'dino-props.glb'
bpy.ops.export_scene.gltf(filepath=str(file),export_format='GLB',export_vertex_color='ACTIVE')
with gzip.GzipFile(filename='',fileobj=(out/'dino-props.glb.gz').open('wb'),mode='wb',mtime=0,compresslevel=9) as dest:
    dest.write(file.read_bytes())
positions={'Meteor':(-3,-1,1.42),'LavaVent':(0,-1,2.47),'Cinder':(4,-1,.87),'AshPuff':(6,-1,.75),'Turn':(9,-.5,0),'Gift':(12,-.5,.47),'DinoGate':(4,7,0)}
for ob in assets:ob.location=positions[ob.name]
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        a.spaces.active.shading.color_type='VERTEX'
        a.spaces.active.region_3d.view_distance=28
        a.spaces.active.region_3d.view_location=(3,1,2.5)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'dino-props.blend'),compress=True)
if opt.render:
    scene=bpy.context.scene;scene.render.engine='CYCLES'
    scene.cycles.samples=15;scene.cycles.use_denoising=False
    scene.render.resolution_x=1500;scene.render.resolution_y=808
    world=bpy.data.worlds.new('Warm volcanic skylight');scene.world=world;world.use_nodes=True
    world.node_tree.nodes['Background'].inputs[0].default_value=(.64,.69,.82,1)
    world.node_tree.nodes['Background'].inputs[1].default_value=.88
    bpy.ops.object.light_add(type='SUN')
    key=bpy.context.object;key.data.energy=2.15;key.data.angle=.32
    key.rotation_euler=(.52,-.49,-.49)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.009))
    ground=bpy.context.object
    mat=bpy.data.materials.new('Basalt backdrop');mat.diffuse_color=(.17,.091,.078,1)
    ground.data.materials.append(mat)
    bpy.ops.object.camera_add(location=(14,-38,23))
    cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=25
    cam.rotation_euler=(V((4,2.4,4.95))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.view_settings.view_transform='AgX'
    scene.render.filepath=str(out/'Dino-Props.png')
    bpy.ops.render.render(write_still=True)
