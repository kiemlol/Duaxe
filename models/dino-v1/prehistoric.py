"""Dinosaur Island / fern gallery and fossil canyon
Blender 4.3: blender -b -t 4 -P models/dino-v1/prehistoric.py -- /tmp/duaxe-dino-flora --render

The runtime GLB uses metre units, local +Y up, origin on the supporting
bank or centreline. Export before setting up the editable gallery view.
The original three mesh names and instance pivots are retained.
"""
import bpy
import gzip
import sys
import random
from math import pi, tau, sin, cos
from mathutils import Vector as V
from pathlib import Path

argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
out = Path(argv[0]) if argv and not argv[0].startswith('--') else Path(__file__).parent
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
X, Y, Z = [V(p) for p in ((1,0,0),(0,1,0),(0,0,1))]
rng = random.Random(8501)
rnd = rng.uniform
pick = rng.choice
assets = []
material = bpy.data.materials.new('Fossil valley | hand-tinted surfaces')
material.use_nodes = True
material.use_backface_culling = False
shader = material.node_tree.nodes['Principled BSDF']
shader.inputs['Roughness'].default_value = .85
shader.inputs['Specular IOR Level'].default_value = .16
ink = material.node_tree.nodes.new('ShaderNodeVertexColor')
ink.layer_name = 'Pigment'
material.node_tree.links.new(ink.outputs['Color'],shader.inputs['Base Color'])

def rgb(c):
    return tuple(int(c[i:i+2],16)/255 for i in (0,2,4)) if isinstance(c,str) else c

def shade(c, f):
    return tuple(min(1,max(0,u*f)) for u in rgb(c))

def blend(a,b,f):
    return tuple(x+(y-x)*f for x,y in zip(rgb(a),rgb(b)))

def radial(a):
    return X*cos(a)+Y*sin(a)

class Form:
    def __init__(self,name):
        self.name = name
        self.verts, self.faces, self.colors, self.parts = [], [], [], []
        self.smooth = []
    def group(self,name):
        self.parts.append((name,len(self.verts)))
    def add(self,pts,faces,tints,smooth=True):
        n=len(self.verts)
        self.verts.extend(V(p) for p in pts)
        self.colors.extend(rgb(c) for c in tints)
        assert len(self.verts)==len(self.colors)
        for face in faces:
            self.faces.append(tuple(i+n for i in face))
            self.smooth.append(smooth)
    def sweep(self,points,radii,palette,n=7,reference=X,relief=.035,rolled=0,paint=None,cap=True):
        # Parallel transport avoids pinching on the sharp bends of the buttresses.
        ps=[V(p) for p in points]
        vs,fs,cs=[],[],[]
        u=reference
        for i,p in enumerate(ps):
            t=(ps[min(i+1,len(ps)-1)]-ps[max(0,i-1)]).normalized()
            if abs(t.dot(u))>.955:
                u=Z if abs(t.z)<.89 else Y
            v=t.cross(u).normalized()
            u=v.cross(t)
            rx,ry=radii[i] if isinstance(radii[i],tuple) else [radii[i]]*2
            col=palette[i] if isinstance(palette,list) else palette
            for j in range(n):
                a=tau*j/n+rolled*i
                rip=.41*sin(3*a+.28*i)+.59*cos(5*a+.15*i)
                q=p+(rx*cos(a)*u+ry*sin(a)*v)*(1+rip*relief)
                vs.append(q)
                cs.append(paint(i,j,a,q,col) if paint else shade(col,.939+.085*rip+.07*cos(a)))
                if i:
                    k=(i-1)*n+j
                    l=(i-1)*n+(j+1)%n
                    fs.append((k,l,l+n,k+n))
        if cap:
            fs.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
        self.add(vs,fs,cs)
        return vs
    def save(self):
        mesh=bpy.data.meshes.new(self.name+' | pigment')
        mesh.from_pydata(self.verts,[],self.faces)
        mesh.update()
        if mesh.validate(verbose=False):
            raise ValueError('Invalid topology in '+self.name)
        for i,p in enumerate(mesh.polygons):
            p.use_smooth=self.smooth[i]
        attr=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
        attr.data.foreach_set('color_srgb',[v for c in self.colors for v in (*c,1)])
        mesh.color_attributes.active_color_index=0
        mesh.materials.append(material)
        obj=bpy.data.objects.new(self.name,mesh)
        bpy.context.collection.objects.link(obj)
        for (part,lo),(_,hi) in zip(self.parts,self.parts[1:]+[('',len(mesh.vertices))]):
            if lo<hi:
                obj.vertex_groups.new(name=part).add(list(range(lo,hi)),1,'REPLACE')
        assets.append(obj)
        print(self.name,'vertices',len(self.verts),'triangles',sum(len(p)-2 for p in self.faces),flush=True)

def spike_leaf(form,base,tip,vein,color,fold):
    centre=base.lerp(tip,.40)
    mid=centre+fold
    form.add([base,centre-vein,mid,centre+vein,tip],
             [(0,1,2),(0,2,3),(1,4,2),(2,4,3)],
             [shade(color,.58),shade(color,.79),shade(color,1.12),color,shade(color,1.24)])

def fern_leaf(form,start,angle,length,rise,sag,width,c,a=0,small=False):
    # Each pinna has its own root, crease and a hooked outer edge; light is
    # warmer at growing tips and blue in the shaded frond undersides.
    d=radial(angle); v=Z.cross(d)
    curl=rnd(-.087,.087)
    def p(t):
        return start + d*length*(t-.06*t*t) + Z*(rise*t+sag*t*(1-t)) + v*length*curl*t*t
    def color(t):
        return blend(shade(c,.64),blend(c,'dbeb54',.26),t**.74)
    vs,fs,cs=[],[],[]
    n=7 if small else 10
    # Anchor leaflets to the actual linear faces of the rachis. Sampling the
    # analytic curve here could leave daylight under the roots in side view.
    def stem(t):
        i=min(int(t*n),n-1)
        return p(i/n).lerp(p((i+1)/n),t*n-i)
    for j in range(n+1):
        t=j/n; r=width*(.104-.083*t)
        vs.extend([p(t)-v*r,p(t)+v*r])
        cs.extend([shade(color(t),.85),color(t)])
        if j:
            fs.append((j*2-2,j*2,j*2+1,j*2-1))
    form.add(vs,fs,cs)
    for side in (-1,1):
        for j in range(1,n):
            t=(j+(.18 if side==1 else -.16))/n
            span=width*(sin(pi*t)**.60)*(.96+.04*cos(a+t*6))*rnd(.92,1.10)
            h=v*side*span
            raised=Z*span*(.26 if small else .10)
            A=stem(t-.39/n)
            B=stem(t+.40/n)
            D=p(t+.66/n)+h*.59+raised*.43
            E=p(t+1.09/n)+h-Z*span*(.09 if small else .23)
            F=p(t+.10/n)+h*.56+raised
            tip=blend(color(t),'dcf364',rnd(.04,.21))
            if small:
                vs=[A,B,p(t+.23/n)+h*.67+raised,E]
                fs=[(0,1,2),(2,1,3)]
                cs=[shade(color(t),.76),color(t),shade(tip,1.07),tip]
            else:
                vs=[A,B,D,E,F]
                fs=[(0,1,2),(0,2,4),(4,2,3)]
                cs=[shade(color(t),.79),color(t),shade(tip,.92),tip,shade(tip,1.14)]
            if side<0:fs=[tuple(reversed(f)) for f in fs]
            form.add(vs,fs,cs)
    spike_leaf(form,stem(.88),p(1.06),v*width*.23,color(.95),Z*.06)
    return stem(.42)

def fiddlehead(form,base,angle,h):
    d=radial(angle)
    # Unfurling crozier: independent outward stem and inward spiral.
    a=base+d*h*.24+Z*h*.66
    points=[base,base+d*h*.14+Z*h*.21,a]
    for i in range(12):
        t=i/11; arc=pi-2.81*pi*t
        points.append(a+(d*.17+Z*.14)*h+(d*cos(arc)+Z*sin(arc))*h*.17*(1-.87*t))
    radii=[h*.043,h*.032,h*.024]+[h*(.022+.011*sin(pi*i/11)) for i in range(12)]
    form.sweep(points,radii,['54823b','89ac48','dcb94b']+['efc659']*12,n=5,cap=False)

def canopy():
    form=Form('Canopy')
    form.group('01 | Fluted trunk and buried foot')
    def bark(i,j,a,q,c):
        f=cos(6*a+.17*i)
        return shade(c,.90+.14*f+.055*sin(a*2+.53*i))
    top=V((.44,-.17,10.17))
    trunk=form.sweep([(0,0,-6),(0,0,-.3),(.06,.15,1.06),(.11,.21,2.9),(.08,.26,4.9),(-.11,.11,6.7),(.18,-.10,8.7),top,top+.47*Z],
        [1.41,1.56,1.38,1.07,.93,.89,.86,.90,.58],
        ['362339','422838','64352d','81442b','924f34','723e30','653628','754632','718337'],
        12,paint=bark,relief=.145,rolled=.053,cap=False)
    form.group('02 | Projecting buttress roots')
    for j in range(7):
        a=2.4*j; d=radial(a);v=Z.cross(d)
        r=rnd(2.40,3.12)
        form.sweep([d*r-Z*.60,d*(r-.18)+v*.13+Z*.07,d*1.89+v*.31+Z*.88,d*1.28+v*.27+Z*1.88,d*.73+Z*3.54],
                   [(.34,.54),(.31,.47),(.31,.55),(.29,.52),(.18,.37)],
                   ['382539','77402d','a86337','935432','76442e'],n=5,reference=v,cap=False)
    form.group('03 | Petiole scars')
    for i in range(55):
        # Locate the scar on a real bark strip, then sink the edges so it
        # grows out of that strip even where the trunk curves to one side.
        k=(i*5)%12
        t=2.64+4.21*i/55
        j=int(t)
        def col(index):
            return trunk[12*j+index%12].lerp(trunk[12*(j+1)+index%12],t-j)
        v=(col(k+1)-col(k)).normalized()
        d=v.cross(Z).normalized()
        p=col(k).lerp(col(k+1),.50)-d*.085
        c=pick(['985034','814533','ad6334','664036'])
        form.add([p-v*.27,p+d*.07-Z*.37,p+v*.27,p+Z*.25,p+d*.30],
                 [(0,1,4),(4,1,2),(2,3,4),(4,3,0)],
                 [shade(c,.85),shade(c,.57),c,shade(c,1.19),c])
    form.group('04 | Bracts below the crown')
    for j in range(13):
        d=radial(j*2.39)
        spike_leaf(form,top+d*.31-Z*.83,top+d*1.66-Z*rnd(1.41,2.40),Z.cross(d)*.41,
                   pick(['765224','ab7b32','637e32','924928']),d*.26)
    anchors=[]
    for j in range(21):
        ring=j//7
        a=2.4*j
        length=[rnd(4.75,5.89),rnd(5.84,6.50),rnd(3.65,5.2)][ring]
        rise=[rnd(-3.55,-2.55),rnd(-.72,.64),rnd(1.41,3.16)][ring]
        sag=[rnd(7,9),rnd(7.5,9.4),rnd(5.6,7.8)][ring]
        col=pick([['076357','116957','217a50'],['25884c','42943f','408a46'],['63ae3f','80bf41','9abe3c']][ring])
        form.group('05 | Crown frond %02d'%(j+1))
        anchor=fern_leaf(form,top+radial(a)*.30+Z*(.03*j),a,length,rise,sag,rnd(.93,1.24),col,a)
        if j in (8,10,12):
            anchors.append((anchor,radial(a)))
    form.group('06 | Unfurling croziers')
    for a,h in ((1.41,4.05),(4.61,4.44)):
        fiddlehead(form,top+Z*.43,a,h)
    form.group('07 | Hanging vines and epiphytes')
    for anchor,d in anchors:
        v=Z.cross(d)
        c=pick(['639a39','3a8646','218653'])
        ps=[anchor+d*(.17*sin(k*1.49))+v*.18*sin(1.5*k)-Z*(.88*k) for k in range(8)]
        form.sweep(ps,[.066-.004*i for i in range(8)],'737738',4,cap=False)
        for k in range(1,8):
            side=1 if k%2 else -1
            spike_leaf(form,ps[k],ps[k]+v*side*rnd(.31,.65)-Z*.56+d*.30,
                       v*.24+d*.19,c,d*.08)
    form.save()

def cycad():
    form=Form('Cycad')
    form.group('01 | Seedling stem')
    form.sweep([(0,0,-1.84),(0,0,-.15),(.02,0,.40),(.04,0,.95),(.05,0,1.21)],
               [.31,.46,.48,.40,.26],['382435','533827','87472a','a07636','617838'],n=9,relief=.13,rolled=.13)
    form.group('02 | Diamond scale armour')
    for j in range(24):
        a=2.4*j;d=radial(a);v=Z.cross(d)
        p=d*.44+Z*(.04+j*.044)
        form.add([p-v*.21,p+v*.21,p+d*.14-Z*.22,p+d*.09+Z*.19,p+d*.22],
                 [(0,2,4),(4,2,1),(4,1,3),(4,3,0)],
                 ['815126','643d2f','50322e','dda050','ad7836'])
    for j in range(17):
        ring=j//6
        a=2.4*j
        form.group('03 | Cycad leaf %02d'%(j+1))
        c=pick([['136c5d','237954','1e7d59'],['438e43','3ca24b','69aa3f'],['81b339','96bd3c','b2c839']][ring])
        fern_leaf(form,Z*(.89+j*.018)+radial(a)*.12,a,
                  [2.27,2.09,1.49][ring]*rnd(.90,1.025),
                  [-.51,.33,.80][ring]+rnd(-.17,.17),
                  [2.45,2.81,2.25][ring],rnd(.28,.38),c,a,True)
    for j in range(3):
        d=radial(j*2.09);v=Z.cross(d)
        p=d*.17+Z*1.10
        form.group('04 | Strobilus %02d'%(j+1))
        h=1.24-j*.16
        form.sweep([p+d*t*.27+Z*h*t for t in (0,.25,.56,.84,1)],
                   [.087,.179,.159,.114,.028],['973920','ce4120','f85b1d','ffa721','f9da52'],n=6,rolled=.19)
        for k in range(8):
            t=.24+.65*k/8
            axis=radial(2.4*k)
            q=p+d*t*.27+Z*h*t+axis*.105
            form.add([q-Z*.11,q+Z.cross(axis)*.097+Z*.08,q+axis*.114+Z*.047,q-Z.cross(axis)*.097+Z*.08],
                     [(0,2,1),(0,3,2)],['af3220','ff8b2a','ffd242','f87919'])
    form.save()

def rib():
    form=Form('Rib')
    def age(i,j,a,q,c):
        # Warm ivory on the crown, blue-grey at the bases and along sutures.
        return shade(c,.97+.07*cos(a*3+i*.21)+.055*cos(i*.91+2*a)+.02*sin(i*.46-a))
    for s,label in [(-1,'Left'),(1,'Right')]:
        form.group('01 | '+label+' costal shaft')
        profile=[
            (8.04,-3.03,.032,.39,.47),(7.968,-.68,.042,.42,.46),
            (7.896,-.08,.013,.49,.53),(7.867,.42,-.01,.477,.55),
            (7.75,1.59,-.02,.41,.52),(7.576,2.92,.015,.378,.482),
            (7.33,4.18,.04,.358,.441),(7.09,5.05,.049,.356,.428),
            (6.752,5.97,.063,.366,.438),(6.288,6.72,.058,.403,.462),
            (5.67,7.41,.032,.449,.50),(4.995,7.97,-.01,.475,.545),
            (4.22,8.413,-.031,.46,.569),(3.32,8.76,-.06,.426,.593),
            (2.37,8.976,-.06,.38,.538),(1.78,9.098,-.02,.42,.561),
            (1.348,9.148,0,.445,.601),(.959,9.16,.01,.36,.489)]
        points=[V((s*x,y,z)) for x,z,y,_,__ in profile]
        radii=[(depth,width) for x,z,y,width,depth in profile]
        tints=['714638','885237','b57b49','c59560','d3a368','dfb37c','e5be85','e4c38b','f3d49a',
               'f8dca1','fbe2ad','ffe7b5','f6dea7','edd29c','eac897','eed6a3','dfc18d','c49366']
        vs=form.sweep(points,radii,tints,n=12,reference=-Y,relief=.052,paint=age)
        # Angular seams trace actual shaft sections, not screen-facing quads.
        form.group('02 | '+label+' wear lines')
        for row, col, length, direction in [(3,0,3,1),(6,1,2,-1),(8,11,2,1),(12,0,2,-1),
                                            (4,5,2,-1),(10,6,2,1),(14,6,2,-1)]:
            verts=[];faces=[];cs=[]
            for j in range(length+1):
                i=row+j
                k=col+direction*(j%2)
                a,b=vs[12*i+k%12],vs[12*i+(k+1)%12]
                n=(a-points[i]).normalized()
                p=a+n*.015
                vertices=[p,p+(b-a)*(.23-.20*j/length)]
                verts.extend(vertices)
                cs.extend([shade(tints[i],.48),shade(tints[i],.78)])
                if j:faces.append((2*j-2,2*j-1,2*j+1,2*j))
            form.add(verts,faces,cs,False)
        form.group('03 | '+label+' vertebral facets')
        # Two distinct costovertebral joints, a crest and tubercle branches.
        for i in range(2):
            x=1.29+i*.44
            q=V((s*x,.025,9.02+.37*i))
            form.sweep([q+X*s*t for t in (-.69,-.43,-.12,.12,.43,.64)],
                       [(.33,.22),(.51,.31),(.57,.38),(.54,.33),(.38,.26),(.24,.09)],
                       ['b1815a','d7b373','fee6ad','e5c186','bc945c','b3885e'],n=9,reference=-Y,relief=.055)
        for x,z,size in [(3.09,8.86,.87),(4.49,8.28,.63)]:
            form.sweep([(s*x,.028,z),(s*(x+.12),-.03,z-.27),(s*(x+.29),-.06,z-.66*size),
                        (s*(x+.53),-.08,z-1.13*size),(s*(x+.51),-.05,z-1.43*size)],
                       [(.34,.32),(.31,.31),(.27,.255),(.154,.10),(.075,.029)],
                       ['be9865','d2ac76','e3bc80','efce92','c99559'],n=8,reference=-Y,relief=.055)
        form.group('04 | '+label+' calcified bark')
        for j in range(5):
            q=V((s*(7.87+.26*sin(j*1.3)),-.27+.15*cos(j*2.4),.08))
            h=rnd(.44,.82)
            form.sweep([q-Z*.54,q+Z*.11,q+Z*h+X*.023], [.17,.15,.015],
                        ['463831','877240','8e8d41'],5,relief=.21,cap=False)
    form.group('05 | Neural arch and spinal foramen')
    # A continuous arch with a true opening, the lateral processes articulated
    # into the heads of both ribs. Two rounded bevels catch the sunset.
    loops=[(.36,.29,.42),(.39,.31,.57),(.66,.49,.69),(.92,.65,.54),
           (1.09,.74,.217),(1.075,.71,-.23),(.92,.59,-.51),(.63,.46,-.69),
           (.39,.30,-.565),(.36,.288,-.41)]
    verts=[];faces=[];cs=[]
    n=16
    for i,(r,h,y) in enumerate(loops):
        for j in range(n):
            a=tau*j/n
            verts.append(V((r*cos(a)*(1+.08*sin(3*a)),y,9.12+h*sin(a))))
            gain=.94+.046*sin(3*a)+.048*sin(a)
            tint=['9d714b','d2a76a','f3d997','f4dda2','dbba83','d7ae73','f7e3ad','f6d394','c9955d','936446'][i]
            cs.append(shade(tint,gain))
            k=i*n+j;l=i*n+(j+1)%n
            faces.append((k,l,(l+n)%(n*len(loops)),(k+n)%(n*len(loops))))
    form.add(verts,faces,cs)
    form.group('06 | Neural spine')
    form.sweep([(0,0,9.50),(0,.03,9.80),(0,.045,9.97),(0,.105,10.164)],
               [(.59,.42),(.47,.32),(.27,.26),(.19,.18)],
               ['ecce94','f6dca3','e6bc7d','dca76b'],n=9,relief=.038)
    form.group('07 | Centrum')
    form.sweep([(0,.38,8.606),(0,.14,8.59),(0,-.13,8.58),(0,-.46,8.576),(0,-.59,8.582)],
               [(.49,.187),(.79,.35),(.817,.41),(.646,.347),(.47,.24)],
               ['bf925d','daaf73','e4bf84','f8dfab','bc8750'],n=12,relief=.07)
    # The source envelope defines road and board clearances for every instance.
    for p in form.verts:
        p.x=min(8.47,max(-8.47,p.x))
        p.z=min(10.19,max(-3.03,p.z))
        p.y=min(.71,max(-.71,p.y))
        if abs(p.x)<5.9 and p.z<6.3:raise ValueError('Rib intersects lane')
    form.save()

canopy()
cycad()
rib()
bpy.context.view_layer.update()
for ob in assets:
    print(ob.name,'bounds',[(round(min(p[i] for p in ob.bound_box),4),round(max(p[i] for p in ob.bound_box),4)) for i in range(3)])
glb=out/'dino-flora.glb'
bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_animations=False,
                          export_vertex_color='ACTIVE',export_texcoords=False,export_yup=True,
                          export_normals=True,export_cameras=False)
(out/'dino-flora.glb.gz').write_bytes(gzip.compress(glb.read_bytes(),mtime=0))

# The workbench file is a laid-out collection, never used for game positions.
canopy_ob,cycad_ob,rib_ob=assets
canopy_ob.location=(-10,0,0)
cycad_ob.location=(-6,-2.2,0)
rib_ob.location=(6.6,0,0)
scene=bpy.context.scene
scene.world=bpy.data.worlds.new('Canyon sky')
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes['Background']
bg.inputs[0].default_value=(.73,.84,.99,1)
bg.inputs[1].default_value=1.13
bpy.ops.object.light_add(type='SUN', location=(14,-36,45))
sun=bpy.context.object
sun.data.energy=2.61
sun.rotation_euler=(.48,-.41,-.21)
sun.data.angle=.19
sun.data.color=(1,.92,.79)
scene.view_settings.view_transform='Standard'
for space in [a.spaces.active for a in bpy.context.screen.areas if a.type=='VIEW_3D']:
    space.shading.color_type='VERTEX'
    space.region_3d.view_distance=24
    space.region_3d.view_location=(0,0,5.5)
    space.overlay.show_floor=False
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'dino-flora.blend'),compress=True)
if '--render' in argv:
    scene.render.engine='CYCLES'
    scene.cycles.samples=14 if '--draft' not in argv else 3
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=False
    scene.render.resolution_percentage=100 if '--draft' not in argv else 56
    bpy.ops.object.camera_add(location=(14,-51,8))
    camera=bpy.context.object
    camera.data.type='ORTHO'
    scene.camera=camera
    bpy.ops.mesh.primitive_plane_add(size=1600,location=(0,0,-.22))
    floor=bpy.context.object
    clay=bpy.data.materials.new('Volcanic silt')
    clay.diffuse_color=(.49,.36,.27,1)
    floor.data.materials.append(clay)
    def shoot(name,selected,offset,width,height,padding):
        for ob in assets:ob.hide_render=ob not in selected
        camera.rotation_euler=(-V(offset)).to_track_quat('-Z','Y').to_euler()
        basis=camera.rotation_euler.to_matrix()
        projected=[basis.inverted()@(ob.location+v.co) for ob in selected for v in ob.data.vertices if v.co.z>=-.5]
        lo=V(min(p[i] for p in projected) for i in range(3))
        hi=V(max(p[i] for p in projected) for i in range(3))
        camera.location=basis@((lo+hi)*.5+Z*67)
        camera.data.ortho_scale=max((hi.x-lo.x)/width,(hi.y-lo.y)/height)*max(width,height)*padding
        scene.render.resolution_x=width
        scene.render.resolution_y=height
        scene.render.filepath=str(out/(name+'.png'))
        bpy.ops.render.render(write_still=True)
    shoot('Gallery',assets,(.14,-1,.16),1664,850,1.10)
    shoot('Canopy',[canopy_ob],(.29,-1,.20),1050,1270,1.08)
    shoot('Cycad',[cycad_ob],(.54,-1,.47),1250,820,1.11)
    shoot('Rib',[rib_ob],(-.26,-1,.18),1360,850,1.12)
