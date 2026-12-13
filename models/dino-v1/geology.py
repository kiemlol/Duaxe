"""Dinosaur Island / The broken caldera. Editable terrain kit for Blender 4.3+.

    blender -b -t 4 -P models/dino-v1/geology.py -- /tmp/dino-rocks --render

Exactly three vertex-painted meshes. Their origin is the original gameplay pivot.
The .blend stages them apart for editing; the GLB does not contain the staging.
All rock, lava, moss and root surfaces are procedurally modelled here, with no
image maps. Select a vertex group in Edit Mode to isolate an individual landform.
"""
import bpy, gzip, random, sys
from pathlib import Path
from math import cos, sin, pi, tau, sqrt
from mathutils import Vector as V

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
out = Path(args[0]) if args and not args[0].startswith('--') else Path(__file__).parent
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
rnd=random.Random(18357)
R = rnd.uniform
Z = V((0,0,1))
X = V((1,0,0))
Y = V((0,1,0))
sun = V((-.46,-.51,.77)).normalized()
assets=[]
material=bpy.data.materials.new('Caldera • painted tuff, basalt, molten stone')
material.use_nodes=True
material.use_backface_culling=False
nodes=material.node_tree.nodes
color=nodes.new('ShaderNodeVertexColor'); color.layer_name='Strata'
shader=nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value=.84
shader.inputs['Specular IOR Level'].default_value=.20
material.node_tree.links.new(color.outputs['Color'],shader.inputs['Base Color'])

def rgb(c):
    if isinstance(c,str):
        return tuple(int(c[i:i+2],16)/255 for i in (0,2,4))
    return c

def mix(a,b,t):
    return tuple(x*(1-t)+y*t for x,y in zip(rgb(a),rgb(b)))

def paint(c,k=1):
    return tuple(min(1,max(.0,a*k)) for a in rgb(c))

def polar(a,r,z):
    return V((r*cos(a),r*sin(a),z))

def begin():
    global vs,fs,colors,groups
    vs=[];fs=[];colors=[];groups=[]

def part(label):
    groups.append((label,len(vs)))

def face(pts,col,shaded=True):
    pts=[V(p) for p in pts]
    n=(pts[1]-pts[0]).cross(pts[-1]-pts[0])
    if n.length<.000002:
        return
    k=(.90+.12*n.normalized().dot(sun))*R(.975,1.035) if shaded else 1
    first=len(vs)
    vs.extend(pts)
    fs.append(tuple(range(first,len(vs))))
    colors.extend([paint(c,k) for c in col] if isinstance(col,list)
                  else [paint(col,k)]*len(pts))

def join(row,up,cols,shaded=True):
    for j in range(len(row)):
        k=(j+1)%len(row)
        face([row[j],row[k],up[k],up[j]],cols[j] if isinstance(cols,list) else cols,shaded)

def finish(name):
    mesh=bpy.data.meshes.new(name+' • carved layers')
    mesh.from_pydata(vs,[],fs)
    assert not mesh.validate(verbose=True)
    mesh.update()
    c=mesh.color_attributes.new(name='Strata',type='BYTE_COLOR',domain='POINT')
    c.data.foreach_set('color_srgb',[x for v in colors for x in (*v,1)])
    mesh.color_attributes.active_color_index=0
    mesh.materials.append(material)
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    for (label,a),(_,b) in zip(groups,groups[1:]+[('',len(vs))]):
        if b>a:
            obj.vertex_groups.new(name=label).add(list(range(a,b)),1,'REPLACE')
    assets.append(obj)
    print(name, len(vs),'verts,',sum(len(pol)-2 for pol in fs),'triangles',len(groups),'groups')
    print('Three.js bounds:',[(round(min(t),4),round(max(t),4))
                             for t in ([p.x for p in vs],[p.z for p in vs],[-p.y for p in vs])])
    print('Outer radius', max(sqrt(p.x*p.x+p.y*p.y) for p in vs))
    begin()

def outcrop(base, width, depth, height, angle, side, cap, tilt=0, n=6, seam=False):
    # A chipped solid with unlike edge lengths; offset the crest and its bevel.
    w=V((cos(angle),sin(angle),0))*width
    d=Z.cross(w).normalized()*depth
    angles=[(i+R(-.12,.12))*tau/n for i in range(n)]
    verts=[(w*cos(a)+d*sin(a))*R(.86,1.06) for a in angles]
    slope=R(-.08,.08)
    low=[base+v for v in verts]
    high=[base+v*R(.84,1.03)+w*tilt+Z*(height*(.88+slope*cos(a)))
          for v,a in zip(verts,angles)]
    top=[base+v*R(.58,.87)+w*tilt+Z*(height*(1+slope*cos(a)))
         for v,a in zip(verts,angles)]
    face(low[::-1],side)
    if seam:
        shoulder=[a.lerp(b,.69) for a,b in zip(low,high)]
        ledge=[a.lerp(b,.75) for a,b in zip(low,high)]
        join(low,shoulder,[paint(side,R(.75,1.02)) for _ in angles])
        join(shoulder,ledge,[paint('e85a29' if i%4 else 'ffab37',R(.72,1.16)) for i in range(n)],False)
        join(ledge,high,side)
    else:
        join(low,high,[paint(side,R(.76,1.1)) for _ in angles])
    join(high,top,mix(side,cap,.55))
    face(top,cap)

def root(points,widths,n=4):
    # Tapered, broken root, with longitudinal ink and bark ridges.
    old=None
    for i,p in enumerate(points):
        d=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
        w=d.cross(X if abs(d.x)<.94 else Y).normalized()
        v=d.cross(w)
        row=[p+(w*cos(tau*j/n)+v*sin(tau*j/n))*widths[i] for j in range(n)]
        if old is not None:
            join(old,row,['422639','985432','683538','824034'][:n])
        else:face(row[::-1],'563242')
        old=row
    face(old,'512b32')

def volcano():
    # Unequal channels are part of the cone topology, NOT ribbons floating above it.
    # Each field lies between two molten rivers. Broad spurs form the drainage divide.
    # Profile order: drowned foot, two stepped terraces, shoulders, crown, inside vent.
    table=[
        (-18,30.9,'2e233e'), (-2,31.1,'43243c'), (1.3,30.4,'8f3943'),
        (3.8,27.7,'5a3149'), (6.9,24.3,'633345'), (7.9,23.0,'a1453e'),
        (8.8,22.6,'562b44'), (10.7,21.1,'6f3447'),(14.2,18.7,'783a44'),
        (15.3,17.3,'a84b3d'), (16.4,17.2,'4d293d'), (20,14.6,'58324b'),
        (22.7,13.0,'76374d'), (23.7,12.3,'b7503b'), (24.4,12.2,'613045'),
        (26.8,11.1,'723047'), (29.2,10.0,'993e38'), (31.0,9.25,'57223a'),
        (33.1,8.8,'693046'), (34.1,8.37,'af4434'), (35.2,7.93,'8b3035'),
        (35.2,7.45,'fc5b1b'), (34.95,6.24,'ff9d23'), (34.6,5.85,'ff630e'),
        (34.35,5.65,'ffb417')]
    # Interleaved secondary channels run dry on the lower slopes.
    angles=[.04,.83,1.14,1.83,2.60,3.15,3.85,4.2,4.96,5.73]
    fires=[1.04,.45,1.15,.83,.5,1.04,.42,.91,1.19,.54]
    until=[0,11,0,6,14,0,8,0,0,10]
    places=len(angles)
    def channel(k,j,r):
        a=angles[k]
        delta=(.108*sin(k*2.65+j*.38)+.032*cos(j*1.51+k*2)+.057*sin(j*.64))
        w=(.66+(.54+.24*cos(k*.46+j*1.57))*(1-j/31))*fires[k]/r
        w*=1+.19*sin(j*1.1+k*1.7)+.15*cos(k*.47+j*.82)
        if until[k]:w*=max(.22,min(1,(j-until[k]+.6)/5))
        return a+delta*.58,w
    def terrain(k,j,land):
        if j>=21:
            return .05
        return (.83*sin(land*3.1+j*.09+k)+.85*cos(land*7.15-.17*j+k*2.37)
                +.62*sin(land*11+j*.37-k*1.91)+.66*cos(k*2.67+j*.33))
    for k,a in enumerate(angles):
        part('Lava chute %02d • ridges and relief'%(k+1))
        nxt=(k+1)%places
        prev=None
        for j,(z,r,tint) in enumerate(table):
            u,w=channel(k,j,r)
            v,t=channel(nxt,j,r)
            if nxt==0: v+=tau
            # Clamp shared edges identically on both sides of narrow divides.
            before=channel((k-1)%places,j,r)[0]
            after=channel((k+2)%places,j,r)[0]
            w=min(w,(v-u)*.27,((u-before)%tau)*.27)
            t=min(t,(v-u)*.27,((after-v)%tau)*.27)
            start=u+w*1.27
            end=v-t*1.27
            div=[.0,.11,.23,.37,.49,.57,.76,.87,1.]
            out=[(u+w*b,0) for b in [-1.27,-.96,-.47,-.24,.25,.53,.96]]
            out+=[(start+(end-start)*f,f) for f in div]
            row=[]
            for i,(angle,f) in enumerate(out):
                rise=sin(pi*f)
                peak=terrain(k,j,f)*rise
                rad=r+peak*min(1.06,r*.073)+.51*sin(3*angle+z*.12)
                swell=sin(4*angle+.4)*1.21+.34*cos(9*angle+1.24)+.31*sin(17*angle)
                # Torqued ribs excised by older flows, with broken shoulders.
                if 1<j<20:
                    rad+=rise*(.87*sin(k*1.76+j*.38)+.64*cos(.37*j+i*2.1)
                               +(.23 if j%4==1 else -.35))
                if j>=17 and j<=20:swell+=.26*cos(angle*25)
                if j<21:
                    height=z+(swell+.45*peak)*min(1.04,abs(z+18)*.55)
                    if 17<=j<=20:
                        height-=.78+.63*cos(angle*3.7)**4
                    if j>=19:height=min(35.97,height)
                    # Outward slopes and deep channels cut between fluted ridges.
                    rad+=min(1.12,r*.058)*rise
                else:
                    height=z+(.12 if j!=24 else .025)*swell
                if i in [0,7,15] and 1<j<21:
                    rad+=.18

                row.append(polar(angle,min(32.6,rad),height))
            if prev is not None:
                live=j>until[k]
                for i in range(len(row)-1):
                    is_lava=i<7 and j>1 and live
                    if is_lava:
                        # Dark red rind, incandescent white-gold cores and cinders.
                        inks=['8e2c29','ff4b0b','ff8719','ffdc55','ff9e18','fa410d','ac2822']
                        cols=[paint(inks[i],.94+.06*sin(k+q*.91)) for q in [j-1,j-1,j,j]]
                    elif j>=22:
                        cols=paint(tint,R(.93,1.04))
                    else:
                        shade=.70+.26*sin(i*.99+k*2.29)+.12*cos(.41*j+1.8*i+k)
                        cols=paint(tint,.46+.73*max(.22,shade))
                        if j in (5,9,13): cols=mix(cols,'533247',.26+.22*cos(3*angle+i*.67))
                        # Secondary spillways divide and reunite downhill.
                        if k in (0,2,4,5,7,8) and 3<=j<16:
                            fork=[9,10,10,11,11,10,10,9,9,9,8,8,7][j-3]
                            if i==fork:
                                cols=['c13715','ed3512','ffae2e','fa7411']
                            if i==fork+1 and j>10:cols='93332c'
                        if (not live) and i in (1,5) and until[k]-j<=2:cols='b03725'
                        if i in (7,14) and j<21 and j>1 and not isinstance(cols,list):cols=mix(cols,'d94c23',.31)
                    face([prev[i],prev[i+1],row[i+1],row[i]],cols,not is_lava and j<22)
            if j==0:
                for p,q in zip(row,row[1:]):face([p,V((0,0,-18)),q],'271b37')
            if j==24:
                for p,q in zip(row,row[1:]):
                    face([p,q,V((0,0,34.72))],['ffb729','ff9221','fff087'],False)
            prev=row
    # Crown outcrops remain within the smoke emitter's original height envelope.
    part('Scoria • broken caldera rim')
    for k,a in enumerate(angles):
        nex=angles[k+1] if k+1<places else angles[0]+tau
        for j in range(2 if nex-a>.52 else 1):
            q=(a+nex)*.5+.11*j
            h=R(1.31,2.53)
            outcrop(polar(q,8.30,31.42),R(.84,1.32),R(.67,1.4),h+1.66,q,'482137','b04a38',.1,5)
    part('Toe deposits • hexagonal basalt')
    # Groups of different-sized columns, like cooled lava exposed by erosion.
    for k,a in enumerate(angles):
        nex=angles[k+1] if k+1<places else angles[0]+tau
        mid=(a+nex)*.5
        for j in [-2,-1,0,1,2]:
            q=mid+j*.081
            rr=R(25.6,28.2)+abs(j)*.81
            h=R(6.8,10.9)-abs(j)*1.11
            outcrop(polar(q,rr,-1.8),R(1.48,2),R(1.28,1.78),h,q,
                    rnd.choice(['462b43','652f44','532e48','39283c']),'985042',-.38,6, j==0)
    part('Dykes • eroded spine buttresses')
    # Leaning stacks punctuate both the skyline and the slopes without
    # increasing the base radius or obstructing the active smoke emitter.
    for k in (0,2,3,4,5,7,8,9):
        a=angles[k]
        end=angles[k+1] if k+1<places else angles[0]+tau
        mid=(a+end)*.5
        for q,r,z,h,s0,s1 in [
            (mid+.045,20.,5.2,10.8,2.37,1.61),
            (mid-.08,18.4,7.11,9.63,2.04,1.39),
            (mid+.11,16.6,9.5,8.6,2.08,1.2),
            (mid+.011,13,14.4,11.8,1.87,1.32),
            (mid-.071,12.1,17.2,10.2,1.67,1.09),
            (mid+.07,10.3,21.9,8.23,1.26,.98)]:
            outcrop(polar(q,r,z),s0,s1,h*R(.91,1.11),q,
                    rnd.choice(['3b253f','52263c','5c2e41','432037']),
                    rnd.choice(['96473e','813741','b75134']),R(-.34,.32),6)
    part('Spatter • crater crust')
    for j in range(14):
        a=j*2.4
        r=R(2.2,5.2)
        outcrop(polar(a,r,34.25),R(.33,1.04),R(.19,.55),R(.42,.61),a+.69,
                'fa6812','a12e24',.05,5)
    finish('Volcano')

def bank():
    part('Basement • bedded tuff and lava shelf')
    n=12
    ring=[tau*(i+R(-.1,.1))/n for i in range(n)]
    r=[R(.949,1) for _ in range(n)]
    old=None
    rows=[(-17,6.26,5.79,'432038'),(-6,6.0,5.7,'482840'),(-4.1,5.55,5.04,'653547'),
          (-3.85,5.72,5.21,'ac6043'),(-2.48,5.71,5.29,'744043'),
          (-1.74,5.42,5.23,'382940'),(-1.07,5.49,5.16,'674148'),
          (-.83,5.79,5.43,'b1724d'),(-.53,5.85,5.69,'412e39'),
          (-.22,5.79,5.5,'1e5742'),(.095,5.4,5.29,'498849')]
    for i,(z,x,y,tint) in enumerate(rows):
        row=[V((cos(a)*x*b,sin(a)*y*b,z+min(1,abs(z+17))*(.076 if i>8 else .36)*
                (sin(3*a+z*.14)+.54*cos(a+.4)))) for a,b in zip(ring,r)]
        if old is not None:
            join(old,row,[paint(tint,.89+.15*sin(j*2.7)+R(-.1,.1)) for j in range(n)])
        else:face(row[::-1],'3d2133')
        old=row
    part('Fern bed • moss and iron oxide deposits')
    inner=[V((p.x*.56,p.y*.56,.04+.084*sin(i*2))) for i,p in enumerate(old)]
    join(old,inner,[rnd.choice(['396940','34714b','498541','386a44','6a9544']) for _ in range(n)])
    for j in range(n):
        face([inner[j],inner[(j+1)%n],V((0,0,.213))],['49763d','43824b','669849'])
    part('Turf • pockets of moss and loose mineral flakes')
    for i in range(7):
        a=i*tau/7
        q=polar(a,R(3.06,4.06),.113)
        u=polar(a,R(.42,.79),0)
        v=polar(a+pi/2,R(.57,.82),0)
        pts=[q-u,q-v,q+u,q+v]
        low=[p-Z*.26 for p in pts]
        join(low,pts,'34583d')
        for j in range(4):
            face([pts[j],pts[(j+1)%4],q+Z*.072],
                 rnd.choice(['527c39','5e8d40','608631','336349']))
    part('Columnar blocks • undercut cap rock')
    for i in range(8):
        a=(i+.21)*tau/8
        # Slivers embedded in the step instead of floating billboards.
        outcrop(polar(a,5.04,-3.9+R(-.37,.17)),.62,R(.57,1.1),R(2.18,3.04),a,
                '533343','98523f',R(-.1,.06),5)
    part('Air roots • broken ochre veins')
    for i in range(5):
        a=i*tau/5+.11
        pts=[polar(a,3.95,.13),polar(a+.029,5.32,.03),polar(a,5.68,-.46),
             polar(a+.066,5.45,-1.85),polar(a+.092,5.61,-3.24),polar(a+.099,5.52,-4.06)]
        root(pts,[.044,.151,.18,.135,.085,.012])
        root([pts[2],polar(a-.107,5.42,-1.58),polar(a-.123,5.21,-2.4)],[.084,.049,.008])
    part('Seam • young shoots and shale chips')
    for j in range(3):
        a=j*2.4-.3
        for k in range(4):
            b=a+2.4*k
            p=polar(a,4.66,.116)
            tip=p+polar(b,R(.26,.60),R(.035,.09))
            mid=(p+tip)*.5
            mid.z=.202
            face([p,mid+polar(b-pi/2,.086,0),tip,mid+polar(b+pi/2,.086,0)],
                 ['31543e','548344','91b94c','6faa47'])
    # The longest root must stay within the original lateral footprint.
    for p in vs:
        p.y=min(5.817,max(-5.817,p.y))
    finish('Bank')

def rock():
    part('Pillow basalt • fused mass')
    n=11
    ring=[(j+R(-.11,.11))*tau/n for j in range(n)]
    old=None
    for z,a,b,c in [(-12.92,1.8,1.6,'48223e'),(-3.95,2.78,2.95,'3c253c'),
                    (-2.64,3.12,3.40,'69303b'),(-1.73,3.17,3.38,'452339'),
                    (-1.31,3.12,3.14,'c5512c'),(-.48,2.94,2.87,'4a2839'),(-.29,2.55,2.49,'82393b')]:
        row=[V((a*cos(t),b*sin(t),z+(0 if z<-10 else .12*sin(t*3+.34)))) for t in ring]
        if old is not None:join(old,row,[paint(c,R(.7,1.16)) for _ in ring])
        else:face(row[::-1],c)
        old=row
    face(old,'893439')
    for j in range(9):
        a=j*tau/9+.19
        part('Basalt organ pipes • %02d'%(j+1))
        pos=polar(a,2.54,-4.0)
        outcrop(pos,.75,.924,3.2+R(-.19,.67),a,rnd.choice(['583647','462336','4a2c3c']),
                rnd.choice(['935046','942f2c','9d4535']),-.05,6,j%3==1)
    part('Oxide • hot fissures')
    # Branching incandescent flow arrested under individual upper crust plates.
    for j in range(5):
        a=j*tau/5+.05
        pts=[polar(a+.13*cos(i*1.9),.05+.52*i,-.08+.02*sin(j+i)) for i in range(6)]
        for i,(p,q) in enumerate(zip(pts,pts[1:])):
            w=Z.cross(q-p).normalized()*(.145-.013*i)
            # The narrow cooling edges run into the underlying mass.
            face([p-w-Z*.46,q-w-Z*.46,q-w,p-w],'a23527',False)
            face([q+w-Z*.46,p+w-Z*.46,p+w,q+w],'a23527',False)
            face([p-w,q-w,q+w,p+w],['d7400c','ff7031','ffb728','ffe173'],False)
    part('Scab • black glass armour')
    for j in range(7):
        a=j*tau/7+.2
        p=polar(a,R(1.15,1.65),-.4)
        outcrop(p,R(.73,1.16),R(.48,.74),R(.41,.68),a,'67303c','954535',.16,6)
    for i in range(5):
        p=polar(1+i*1.25,R(.29,1.77),-.17)
        outcrop(p,.26,.22,.41,i,'5a2634','492139',.17,5)
    for p in vs:
        p.x=min(3.32,max(-3.32,p.x))
        p.y=min(3.50,max(-3.69,p.y))
        p.z=min(.36,p.z)
    finish('Rock')

begin()
volcano()
bank()
rock()
target=out/'dino-geology.glb'
bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_vertex_color='ACTIVE',
                          export_materials='EXPORT', export_cameras=False, export_lights=False)
(out/'dino-geology.glb.gz').write_bytes(gzip.compress(target.read_bytes(),compresslevel=9,mtime=0))

world=bpy.data.worlds.new('Warm dusk')
scene.world=world
world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.96,.66,.43,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.8
bpy.ops.object.light_add(type='SUN',location=(9,-12,14))
sunlight=bpy.context.object
sunlight.data.energy=2.57
sunlight.data.angle=.33
sunlight.rotation_euler=(.36,-.6,-.12)
scene.view_settings.view_transform='Standard'
for ob,loc in zip(assets,[(0,0,0),(46,0,0),(58,0,0)]):
    ob.location=loc
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.shading.color_type='VERTEX'
        space.clip_end=700
        space.region_3d.view_distance=116
        space.region_3d.view_location=(13,0,9)
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'dino-geology.blend'),compress=True)

if '--render' in args:
    scene.render.engine='CYCLES'
    scene.cycles.samples=10 if '--quick' not in args else 3
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1392 if '--quick' not in args else 960
    scene.render.resolution_y=900 if '--quick' not in args else 620
    scene.render.resolution_percentage=100
    bpy.ops.object.camera_add()
    camera=bpy.context.object
    scene.camera=camera
    camera.data.type='ORTHO'
    camera.data.clip_end=500
    bpy.ops.mesh.primitive_plane_add(size=1600)
    floorobj=bpy.context.object
    mat=bpy.data.materials.new('Preview • molten lake')
    mat.use_nodes=True
    sh=mat.node_tree.nodes.get('Principled BSDF')
    sh.inputs['Base Color'].default_value=(.42,.046,.013,1)
    sh.inputs['Roughness'].default_value=.62
    nd=mat.node_tree.nodes
    links=mat.node_tree.links
    tc=nd.new('ShaderNodeTexCoord')
    noise=nd.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=.19
    noise.inputs['Detail'].default_value=4
    ramps=nd.new('ShaderNodeValToRGB')
    e=ramps.color_ramp.elements
    e[0].position=.18;e[0].color=(.036,.019,.063,1)
    e[1].position=.82;e[1].color=(.29,.031,.014,1)
    links.new(tc.outputs['Object'],noise.inputs['Vector'])
    links.new(noise.outputs['Fac'],ramps.inputs['Fac'])
    links.new(ramps.outputs['Color'],sh.inputs['Base Color'])
    floorobj.data.materials.append(mat)
    for obj in assets:
        obj.hide_render=True
        obj.location=(0,0,0)
    for obj,angle,level,pad in zip(assets,[(.68,-1,.36),(.46,-1,.45),(.51,-1,.54)],[-1.38,-6.75,-3.92],[1.11,1.2,1.23]):
        obj.hide_render=False
        floorobj.location.z=level
        camera.rotation_euler=(-V(angle)).to_track_quat('-Z','Y').to_euler()
        rot=camera.rotation_euler.to_matrix()
        pts=[rot.inverted()@v.co for v in obj.data.vertices if v.co.z>level-.5]
        xs,ys=zip(*[(p.x,p.y) for p in pts])
        camera.location=rot@V(((max(xs)+min(xs))/2,(max(ys)+min(ys))/2,150))
        camera.data.ortho_scale=max(max(xs)-min(xs),(max(ys)-min(ys))*1392/900)*pad
        scene.render.filepath=str(out/(obj.name+'.png'))
        bpy.ops.render.render(write_still=True)
        obj.hide_render=True
