"""CẦU SÔNG HÀN | Twin swing spans for the Đà Nẵng track.
Blender 4.3+: blender -b -t 4 -P han_bridge.py [-- --render]
Exports next to this script. No downloads, add-ons other than Blender glTF,
or baked dependencies. Blender coordinates X lateral, +Y forward, Z up.
The race engine provides asphalt and curbs. Preview collection only fills
in for them and the river in the two studio camera studies.
Reference dimensions and proportions (not a survey):
https://danangfantasticity.com/en/the-han-river-bridge-rotation
https://english.vov.vn/en/travel/sparkling-han-river-bridge-rotates-at-night-post1017520.vov
https://cdn.justfly.vn/1200x900/media/202401/20/1705744176-justfly-cau-song-han-da-nang4.jpg
"""
import bpy,sys
from mathutils import Vector as V
from math import sin, cos, pi, tau
from pathlib import Path
from collections import defaultdict
OUT=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.unit_settings.system='METRIC'
S.render.engine='CYCLES'
S.cycles.samples=20
S.cycles.sample_clamp_indirect=2
S.cycles.sample_clamp_direct=9
S.cycles.use_denoising=False
S.cycles.max_bounces=3
S.render.resolution_percentage=100
S.view_settings.view_transform='AgX'
S.view_settings.look='AgX - Medium High Contrast'
S.render.image_settings.file_format='PNG'
S.render.image_settings.color_mode='RGB'
S.render.film_transparent=False

def add(obj,stage=False):
    (preview if stage else asset).objects.link(obj);return obj
asset=bpy.data.collections.new('01 • Sông Hàn / game')
preview=bpy.data.collections.new('02 • Studio / not exported')
for c in (asset,preview):S.collection.children.link(c)
root=add(bpy.data.objects.new('HanBridge',None))
root.empty_display_size=1
root['Note']='122.7 m moving span (static in race). Road level at Z=0. Racing surface excluded.'
def rgb(h):
    def linear(v):return v/12.92 if v<0.04045 else ((v+.055)/1.055)**2.4
    return tuple(linear(int(h[i:i+2],16)/255) for i in (0,2,4))+(1.,)
def mat(name,col='ffffff',metal=.0,rough=.55,power=0,vc=False):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.use_backface_culling=True
    tree=m.node_tree;b=tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=rgb(col)
    b.inputs['Metallic'].default_value=metal
    b.inputs['Roughness'].default_value=rough
    if vc:
        c=tree.nodes.new('ShaderNodeVertexColor');c.layer_name='Enamel';c.location=(-500,260)
        tree.links.new(c.outputs['Color'],b.inputs['Base Color'])
    if power:
        m.cycles.emission_sampling='NONE'
        b.inputs['Emission Color'].default_value=rgb(col)
        b.inputs['Emission Strength'].default_value=power
    return m
M=[mat('Han | glazed structural enamel',metal=.24,rough=.32,vc=True),
   mat('Han | pavers and concrete',rough=.87,vc=True),
   mat('Han | ice line','61ecff',power=1.55),mat('Han | amber','ffce7a',power=2.25)]
blue='1656ad'; indigo='122f59'; ocean='227bd0'; sky='71c8ee'
dark='1a334c';iron='40627b';silver='aac7d4'; white='e4eff7'
orange='eb6940';rose='e15749'; saffron='ffbc56';aqua='4bd9e8'
stone='c2c9c2'; ivory='f1ecda';gold='f7bd66'
ice=2;amber=3
groups=defaultdict(lambda:[[],[],[],[]])
def group(name):
    global G
    G=groups[name]

def skin(rows,c,smooth=False,caps=True):
    verts,faces,spec,sm=G
    k=len(verts); n=len(rows[0])
    for ring in rows:verts.extend(ring)
    def f(idx,polish=False):
        faces.append(tuple(idx));sm.append(polish);spec.append(c)
    if caps:f(range(k+n-1,k-1,-1))
    for ring in rows[1:]:
        for i in range(n):
            a=k+i;b=k+(i+1)%n
            f((a,b,b+n,a+n),smooth)
        k+=n
    if caps:f(range(k,k+n))
def cross(w,h,q):
    a,b=w/2,h/2;q=min(q,a*.85,b*.85)
    return [(-a+q,-b),(a-q,-b),(a,-b+q),(a,b-q),(a-q,b),(-a+q,b),(-a,b-q),(-a,-b+q)] if q else [(-a,-b),(a,-b),(a,b),(-a,b)]
def box(x,y,z,w,l,h,c,q=0,segments=1):
    # Horizontal extrusion along Y. Divisions keep deck curvature when warped in game.
    skin([[(x+dx,y+l*(i/segments-.5),z-dz) for dx,dz in cross(w,h,q)] for i in range(segments+1)],c)
def square(rows,c,q=.05):
    skin([[(x+dx,y+dy,z) for dx,dy in cross(w,l,q)] for x,y,z,w,l in rows],c)
def tube(path,r,c,n=7,caps=True):
    p=[V(a) for a in path];rows=[];old=None
    for i,v in enumerate(p):
        axis=(p[min(i+1,len(p)-1)]-p[max(i-1,0)]).normalized()
        if old is None:old=V((1,0,0)) if abs(axis.x)<.88 else V((0,1,0))
        b=axis.cross(old).normalized();old=b.cross(axis)
        radius=r[i] if isinstance(r,(list,tuple)) else r
        rows.append([v+radius*(cos(tau*j/n)*old+sin(tau*j/n)*b) for j in range(n)])
    skin(rows,c,True,caps)
def bar(a,b,r,c,n=7,N=1):tube([V(a).lerp(V(b),i/N) for i in range(N+1)],r,c,n)
def turn(rows,c,n=48):
    skin([[(r*cos(tau*i/n),r*sin(tau*i/n),z) for i in range(n)] for z,r in rows],c,True)
def post(x,y,rows,c,n=8):tube([(x,y,z) for z,r in rows],[r for z,r in rows],c,n)
def sun(a,r,z):return V((cos(a)*r,sin(a)*r,z))
def arc(a,b,d,k=7):
    return [V(a)*(1-t)**2+V(b)*(2*t*(1-t))+V(d)*t*t for t in [i/k for i in range(k+1)]]
L=61.35
# Round river pivot: stepped concrete caisson, access ports, light band,
# steel slewing bearing, maintenance gallery, two side landing piers.
group('01 | Trụ quay • turntable')
turn([(-11,7.05),(-8.05,7.05),(-7.9,6.85),(-6.2,6.85),(-4.98,9.8),(-4.78,9.98),(-3.12,9.98),(-3,9.88)],(1,ivory))
turn([(-8.35,7.08),(-7.65,7.08)],(1,'68787f'))
turn([(-4.97,9.89),(-4.79,10.03),(-4.65,10.03)],ice)
turn([(-3.15,10),(-3.03,10.06),(-2.95,10.06)],iron)
turn([(-2.99,8.38),(-2.73,8.38),(-2.7,7.9),(-2.21,7.9),(-2.1,8.48),(-1.5,8.48)],indigo)
turn([(-2.67,7.96),(-2.5,7.96)],amber)
for j in range(32):
    a=tau*j/32
    bar(sun(a,9.85,-3.78),sun(a,10.1,-3.78),.39,iron,12)
    bar(sun(a,10.09,-3.78),sun(a,10.13,-3.78),.292,'13263e',12)
    bar(sun(a,9.82,-3.1),sun(a,9.82,-2.03),.043,silver,5)
    bar(sun(a,8.05,-2.85),sun(a+.14,8.05,-2.13),.094,ocean,5)
for h in (-2.53,-2.08):tube([sun(tau*i/48,9.82,h) for i in range(49)],.055,silver,5,False)
for s in [-1,1]:
    y=s*(L-1.57)
    square([(0,y,z,w,l) for z,w,l in [(-10.9,7.2,2.9),(-7.2,7.2,2.9),(-4.5,6.8,2.55),(-3.27,13.8,2.82),(-2.17,14.4,2.82)]],(1,ivory),.53)
    box(0,y,-7.42,7.51,3.11,.46,iron,.16)
    box(0,y,-2.2,14.6,2.91,.28,(1,stone),.09)
    for x in (-6.6,-3.4,0,3.4,6.6):box(x,y,-1.86,1.09,1.36,.46,iron,.09)
group('02 | Dầm • deck stiffeners')
box(0,0,-.31,19.4,2*L,.49,(1,stone),.06,32)
for x in (-8.22,-3.55,3.55,8.22):
    box(x,0,-1,.4,2*L,1.13,indigo,0,32)
    box(x,0,-1.54,.88,2*L,.2,blue,0,32)
for i in range(-15,16):
    y=i*4
    box(0,y,-1.04,17.12,.25,.91,blue)
    for s in (-1,1):
        bar((s*8.34,y,-1.46),(s*9.58,y,-.38),.147,iron,5)
for s in (-1,1):
    box(s*9.55,0,-.31,.43,2*L,.62,blue,.055,32)
    box(s*9.77,0,-.22,.05,2*L,.085,ice,0,32)
# Four separate tapered, bolted blue legs converge on a single cable box.
group('03 | Tháp • crown block')
square([(0,0,22.5,2.24,2.33),(0,0,23.45,2.83,2.95),(0,0,31.65,2.83,2.95),(0,0,32,2.5,2.59)],blue,.2)
for z in (23.52,31.53):box(0,0,z,2.87,3,.16,iron,.055)
for x in (-1,1):
    box(x*1.42,0,27.5,.046,1.55,7.7,ocean)
    for t in (-1,1):
        box(x*1.408,t*1.102,27.53,.062,.076,7.81,ice)
        box(x*1.172,t*1.47,27.53,.09,.08,7.81,gold)
        box(x*.904,t*1.47,27.54,.37,.094,7.78,indigo)
for s in (-1,1):
    for t in (-1,1):
        group('04 | Chân tháp %s %s'%(s,t))
        def base(z,extra=0):
            f=(z-1)/22.48
            return (s*(8.31-7.6*f), t*(7.61-6.88*f),z,1.7-.57*f+extra,1.82-.52*f+extra)
        square([base(z) for z in (1,23.51)],blue,.135)
        square([(8.31*s,7.61*t,.12,2.09,2.34),(8.31*s,7.61*t,1,2.09,2.34),base(1.71,.05)],ocean,.18)
        for z in (.24,1.04):
            box(8.31*s,7.61*t,z,2.15,2.4,.122,indigo,.05)
        for z in (2.3,5.65,9,12.35,15.7,19.05,22.4):
            square([base(z-.049,.079),base(z+.049,.079)],iron,.065)
            if z<10:
                x,y,_,w,l=base(z)
                for k in (-.32,.32):
                    bar((x-s*w*.5,y+l*k,z),(x-s*(w*.5+.087),y+l*k,z),.072,silver,6)
        def edge(z,a,b):
            x,y,_,w,l=base(z);return (x+a*s*w*.5,y+b*t*l*.5,z)
        for a,b,c,r in [(-1,-.67,sky,.044),(-1,.7,ice,.046),(.7,1,ocean,.058)]:
            bar(edge(1.68,a,b),edge(23.3,a,b),r,c,5)
        # Rivet plates on the front face make the tower legs read at car scale.
        box(s*8.31,t*8.808,.658,1.53,.047,.58,blue,.028)
        box(s*8.31,t*8.841,.658,1.18,.036,.069,ice,.015)
        for xx in (-.664,.664):
            for h in (.48,.828):
                bar((s*8.31+xx,t*8.829,h),(s*8.31+xx,t*8.873,h),.058,gold,6)
        for dx in (-.67,.67):
            bar((s*7.14,t*7.61+dx,.5),(s*7.14,t*7.61+dx,.84),.07,amber,7)
        group('05 | Dây văng %s %s'%(s,t))
        for k in range(8):
            foot=V((8.2*s,t*(14.32+6.02*k),.184))
            head=V((.903*s,t*1.443,24.42+.843*k))
            u=(head-foot).normalized();D=V((-s,0,.03));offset=(D-u.dot(D)*u).normalized()
            # The sheath, a pearl lighting ribbon, and the tensioning thimble.
            bar(foot,head,.111,'ed6d4c',6,9)
            bar(foot+u*.8+offset*.105,head+offset*.105,.047,ice if k<4 else amber,4,9)
            tube([foot+u*r for r in (-.18,.51,.68,.83,1.46)],[.286,.286,.317,.215,.151],blue,9)
            for a,b,r,c in [(.53,.62,.324,sky),(1.35,1.48,.18,silver),(1.48,1.56,.154,amber)]:
                bar(foot+u*a,foot+u*b,r,c,8)
            # Welded lugs with accessible hex heads along the lamp-side recess.
            tangent=u.cross(offset)
            for sign in (-1,1):
                pivot=foot+u*.527+.204*offset+sign*.154*tangent
                bar(pivot-u*.146,pivot+u*.135,.053,indigo,6)
                bar(pivot+u*.102,pivot+u*.163,.052,ivory,6)
            bar(head-u*.59,head,.183,iron,8)
# The real crown is a little fountain of light, not an antenna or flag.
group('06 | Hoa đăng • fountain crown')
turn([(31.95,1.05),(32.21,1.11),(34.7,.73),(35.4,.45)],gold,16)
for k in range(12):
    a=tau*k/12
    bar(sun(a,1.06,32.11),sun(a,.49,35.3),.072,amber,5)
    for theta,w,h,c in [(a,3.12,34.2,amber),(a+pi/12,2.29,35.8,ice)]:
        path=arc(sun(theta,.76,33.2),sun(theta,w*.48,h+2.4),sun(theta,w,h))
        tube(path,[.078-i*.005 for i in range(8)],c,5)
bar((0,0,35.12),(0,0,37.49),.092,silver,7)
post(0,0,[(37.1,.17),(37.27,.225),(37.56,.147),(37.64,.04)],amber)
for s in (-1,1):
    group('07 | Lối đi • promenade %s'%s)
    # Baked terra-cotta bands, pale double tile borders and divided pavement.
    box(8.4*s,0,.046,2.69,2*L,.232,(1,'a45547'),.02,48)
    for x,w in [(7.22,.065),(7.35,.022),(8.95,.035),(9.08,.064)]:
        box(x*s,0,.162,w,2*L,.013,(1,'eec291'),0,32)
    for k in range(-60,61,2):
        box(s*8.16,k,.163,1.973,.019,.008,(1,'744548'))
    box(7.14*s,0,.162,.18,2*L,.09,ivory,.018,32)
    group('08 | Lan can • railings %s'%s)
    x=s*9.476
    box(x,0,.248,.403,2*L,.324,(1,ivory),.055,32)
    box(x,0,.973,.198,2*L,.26,white,.038,32)
    for z,c,r in [(.54,rose,.034),(.724,rose,.032),(1.268,silver,.075)]:
        bar((x,-L,z),(x,L,z),r,c,7,40)
    for k in range(-20,21):
        y=(L-.163)*k/20
        square([(x,y,.295,.345,.285),(x,y,.531,.242,.23),(x,y,1.259,.203,.209),(x,y,1.355,.272,.242)],white,0)
        box(9.32*s,y,.853,.109,.12,.758,iron,.023)
        box(9.26*s,y,.875,.018,.052,.47,amber)
        post(x,y,[(1.343,.075),(1.397,.136),(1.482,.158),(1.582,.126),(1.637,.042)],silver,6)
    group('09 | Đèn • swan-neck lanterns %s'%s)
    for k in (-53.6,-34,-17.11,0,17.11,34,53.6):
        x=9*s
        post(x,k,[(.15,.256),(.34,.256),(.466,.184),(1.34,.145),(1.5,.127),(7.81,.075)],silver,9)
        post(x,k,[(.29,.275),(.436,.275),(.555,.195)],indigo,8)
        post(x,k,[(1.274,.161),(1.399,.161)],amber,8)
        tube(arc((x+.08*s,k,5.544),(x+.993*s,k,5.898),(x,k,7.31)),.051,iron,6)
        tube(arc((x,k,6.069),(x-.413*s,k,7.36),(x-1.716*s,k,7.444)),.041,silver,5)
        tube(arc((x,k,7.215),(x-.584*s,k,7.467),(x-2.246*s,k,7.455)),.073,silver,6)
        box(s*6.67,k,7.462,.809,.336,.177,iron,.062)
        box(s*6.613,k,7.352,.619,.293,.062,amber,.029)
        # Pier-side marker, ocean and sunset enamel panels.
        if abs(k)>20:
            for z in [2.856,4.68]:box(8.569*s,k,z,1.018,.085,.081,silver)
            box(s*8.473,k,3.769,.815,.043,1.714,blue,.018)
            for t in [-1,1]:
                for h,r,col in ((3.95,.275,gold),(4.009,.176,orange)):
                    bar((8.47*s,k+t*.012,h),(8.47*s,k+t*(.039+(r<.2)*.008),h),r,col,12)
                for j in range(3):
                    path=[(s*(8.132+i*.085),k+t*.052,3.215+j*.174+.054*sin(i*pi/4)) for i in range(9)]
                    tube(path,.036,sky if j!=2 else ivory,4)
# Create a real editable sectioned model. All object origins are at road zero.
def build(name,g,stage=False):
    verts,faces,spec,smooth=g
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update()
    obj=add(bpy.data.objects.new(name,mesh),stage)
    if not stage:obj.parent=root
    for m in M:mesh.materials.append(m)
    color=mesh.color_attributes.new(name='Enamel',type='BYTE_COLOR',domain='POINT')
    a=[(1.,)*4]*len(verts);cache={}
    for p,c,b in zip(mesh.polygons,spec,smooth):
        if c not in cache:
            i,h=(c,'ffffff') if isinstance(c,int) else c if isinstance(c,tuple) else (0,c)
            cache[c]=(i,rgb(h))
        i,t=cache[c]
        p.material_index=i;p.use_smooth=b
        for v in p.vertices:a[v]=t
    color.data.foreach_set('color',[q for cc in a for q in cc])
    mesh.update();return obj
parts=[build(name,g) for name,g in groups.items()]
P=[v.co for ob in parts for v in ob.data.vertices]
print('Vertices',len(P),'Triangles',sum(len(p.vertices)-2 for ob in parts for p in ob.data.polygons))
print('Bounds',[(min(v[i] for v in P),max(v[i] for v in P)) for i in range(3)])
print('Overhead clearance',min(v.z for v in P if v.z>0 and abs(v.x)<5.94))
for ob in parts:
    for p in ob.data.polygons:
        rows=[ob.data.vertices[i].co for i in p.vertices]
        for u,v in zip(rows,rows[1:]+rows[:1]):
            for t in (0,.2,.4,.6,.8):
                a=u.lerp(v,t)
                assert not (0<a.z<=5 and abs(a.x)<5.94),(ob.name,a)
# Render-only elements, in their own collection and excluded from export.
group('Studio • Racing surface')
box(0,0,-.224,14.19,2*L,.448,(1,'3a4754'))
for s in (-1,1):
    box(s*5.966,0,.005,.121,2*L,.01,(1,white))
    box(s*6.606,0,.019,.938,2*L,.063,(1,rose))
    for y in range(-60,61,2):box(s*6.606,y,.067,.938,.99,.048,(1,ivory))
    for y in range(-60,61,6):box(s*2.966,y,.005,.119,3,.01,(1,white))
    box(s*.098,0,.005,.085,2*L,.01,(1,gold))
build('Studio • Racing surface',G,True)
river=mat('Studio • River','286481',.33,.175)
nt=river.node_tree
noise=nt.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1.2;noise.inputs['Detail'].default_value=3
bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.342;bump.inputs['Distance'].default_value=.105
tex=nt.nodes.new('ShaderNodeTexCoord')
nt.links.new(tex.outputs['Object'],noise.inputs['Vector'])
nt.links.new(noise.outputs['Fac'],bump.inputs['Height'])
nt.links.new(bump.outputs['Normal'],nt.nodes.get('Principled BSDF').inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=2100,location=(0,0,-7.93))
o=bpy.context.object;o.name='Studio • River';o.data.materials.append(river)
for c in list(o.users_collection):c.objects.unlink(o)
preview.objects.link(o)
S.world=bpy.data.worlds.new('Studio • Sơn Trà sunrise');S.world.use_nodes=True
w=S.world.node_tree
tex=w.nodes.new('ShaderNodeTexCoord');sep=w.nodes.new('ShaderNodeSeparateXYZ');ramp=w.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].color=rgb('ffd9a8')
ramp.color_ramp.elements[1].color=rgb('183762')
ramp.color_ramp.elements.new(.155).color=rgb('5092c5')
ramp.color_ramp.elements.new(.035).color=rgb('b3d8ed')
ramp.color_ramp.elements.new(.48).color=rgb('264477')
invert=w.nodes.new('ShaderNodeMath');invert.operation='MULTIPLY';invert.inputs[1].default_value=-1
w.links.new(tex.outputs['Normal'],sep.inputs[0]);w.links.new(sep.outputs['Z'],invert.inputs[0]);w.links.new(invert.outputs[0],ramp.inputs[0])
w.links.new(ramp.outputs[0],w.nodes.get('Background').inputs['Color']);w.nodes.get('Background').inputs['Strength'].default_value=1.24
def aim(ob,loc,at):
    ob.location=loc
    ob.rotation_euler=(V(at)-V(loc)).to_track_quat('-Z','Y').to_euler()
    return ob
light=bpy.data.lights.new('Sun • late afternoon','SUN');light.energy=3.7;light.angle=.078;light.color=rgb('ffedcc')[:3]
aim(add(bpy.data.objects.new('Sun • late afternoon',light),True),(42,-34,60),(0,0,0))
def cam(name,loc,at,lens):
    c=bpy.data.cameras.new(name);c.lens=lens;c.clip_end=3000
    return aim(add(bpy.data.objects.new(name,c),True),loc,at)
side=cam('Silhouette',(127,-72,18),(0,-6.5,9.65),36.2)
road=cam('Road',(-2.54,-58.71,2.39),(.16,0,11.84),22.3)
S.camera=side
S.render.resolution_x=1440;S.render.resolution_y=810
preview.hide_select=True
bpy.ops.object.select_all(action='DESELECT')
root.select_set(True);bpy.context.view_layer.objects.active=root
for sc in bpy.data.screens:
    for area in sc.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active;view.clip_end=3000
            view.region_3d.view_distance=110;view.region_3d.view_location=(0,0,10)
            view.region_3d.view_rotation=side.rotation_euler.to_quaternion()
            view.overlay.show_overlays=False;view.shading.color_type='VERTEX'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'han-bridge.blend'),compress=True)
# Batch in memory *after* source save. No scene lights or preview surfaces exported.
bpy.ops.object.select_all(action='DESELECT')
for part in parts:part.select_set(True)
bpy.context.view_layer.objects.active=parts[0]
bpy.ops.object.join()
mesh=bpy.context.object;mesh.name='HanStructure';mesh.data.name='HanStructure'
root.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'han-bridge.glb'),use_selection=True,export_format='GLB',export_yup=True,export_cameras=False,export_lights=False,export_animations=False,export_vertex_color='MATERIAL',export_texcoords=False)
print('GLB bytes',(OUT/'han-bridge.glb').stat().st_size,flush=True)
if '--render' in sys.argv:
    for camera in [road,side]:
        S.camera=camera;S.render.filepath=str(OUT/('han-'+camera.name.lower()+'.png'))
        bpy.ops.render.render(write_still=True)
