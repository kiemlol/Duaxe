"""Đà Nẵng // Original tropical street & Mỹ Khê shoreline model library.
Blender 4.3+: blender -b -t 4 -P scenery.py [-- --render]
Units in metres; local -Y faces the street; z-up. Named vertex groups in
the .blend select design components. A shared vertex-colour PBR material
keeps each model a single draw per instanced array after GLB export.
"""
import bpy, sys, math, random, os, json
from pathlib import Path
from mathutils import Vector as V, Matrix
from math import sin, cos, pi, sqrt, radians, exp
OUT=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
rng=random.Random(821); U=rng.uniform; pick=rng.choice
X=V((1,0,0)); Y=V((0,1,0)); Z=V((0,0,1))
tau=pi*2
def C(c):
    if type(c)!=str: return c
    return tuple(int(c[i:i+2],16)/255 for i in (0,2,4))
def tint(c,k): return tuple(min(1,x*k) for x in C(c))
def mix(c,d,t): return tuple(x*(1-t)+y*t for x,y in zip(C(c),C(d)))
def radial(a): return X*cos(a)+Y*sin(a)
def seq(a,b,n):return [a+i*(b-a)/max(n-1,1) for i in range(n)]
def rot(a,axis='Z'):return Matrix.Rotation(a,3,axis)
mat=bpy.data.materials.new('Son Tra • sunlit enamel');mat.use_nodes=True
tree=mat.node_tree;bsdf=tree.nodes.get('Principled BSDF')
vc=tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='Pigment'
tree.links.new(vc.outputs['Color'],bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value=.77
bsdf.inputs['Specular IOR Level'].default_value=.23
mat.use_backface_culling=False
assets=[]
def begin():
    global verts,faces,colors,groups,M,P,smooth
    smooth=[];verts=[];faces=[];colors=[];groups=[]; M=Matrix.Identity(3);P=V()
    part('Structure')
def part(label):groups.append((label,len(verts)))
def finish(name):
    me=bpy.data.meshes.new(name+' • mesh')
    for v in verts:v.z=max(0,v.z)
    me.from_pydata(verts,[],faces);me.update()
    for i in smooth:me.polygons[i].use_smooth=True
    attr=me.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    attr.data.foreach_set('color_srgb',[v for col in colors for v in (*col,1)])
    me.color_attributes.active_color_index=0
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    me.materials.append(mat); assets.append(ob)
    for (label,i),(_,j) in zip(groups,groups[1:]+[('',len(verts))]):
        if i<j: ob.vertex_groups.new(name=label).add(list(range(i,j)),1,'REPLACE')
    print(name,len(verts),'verts',sum(len(f)-2 for f in faces),'triangles')
class frame:
    def __init__(self,p,r=0):self.p=V(p);self.r=rot(r) if type(r) in (float,int) else r
    def __enter__(self):
        global M,P
        self.m,self.o=M,P;P=P+M@self.p;M=M@self.r
    def __exit__(self,*args):
        global M,P
        M=self.m;P=self.o
def geom(v,f,c):
    n=len(verts);verts.extend(P+M@V(x) for x in v)
    faces.extend(tuple(n+i for i in face) for face in f)
    if type(c)==list:colors.extend(C(x) for x in c)
    else:colors.extend([C(c)]*len(v))
def face(c,*pts): geom(pts,[tuple(range(len(pts)))],c)
def box(p,s,c,r=None):
    p=V(p);u,v,w=[a*b/2 for a,b in zip((X,Y,Z),s)]
    if r is not None:u,v,w=r@u,r@v,r@w
    vs=[p-u-v-w,p+u-v-w,p+u+v-w,p-u+v-w,p-u-v+w,p+u-v+w,p+u+v+w,p-u+v+w]
    geom(vs,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c)
def bar(a,b,d,c):
    a,b=V(a),V(b); box((a+b)*.5,(d,d,(b-a).length),c,(b-a).to_track_quat('Z','Y').to_matrix())
def tube(pts,rs,c,n=6,cap=True):
    pts=list(map(V,pts));vs=[];fs=[];cols=[]
    if type(rs) in (int,float):rs=[rs]*len(pts)
    w=None
    for i,(p,r) in enumerate(zip(pts,rs)):
        t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        if w==None:w=X if abs(t.x)<.86 else Y
        v=t.cross(w).normalized();w=v.cross(t)
        for j in range(n):
            a=tau*j/n;vs.append(p+(w*cos(a)+v*sin(a))*r)
            cols.append(c[i] if type(c)==list else c)
            if i:
                k=(i-1)*n+j;l=(i-1)*n+(j+1)%n;fs.append((k,l,l+n,k+n))
    if cap:
        fs.extend([tuple(range(n-1,-1,-1)),tuple(range(len(vs)-n,len(vs)))])
    smooth.extend(range(len(faces),len(faces)+len(fs)-(2 if cap else 0)))
    geom(vs,fs,cols)
def rod(a,b,d,c,n=6):tube([a,b],d,c,n)
def pot(p,r,h,c):
    x,y,z=p
    tube([(x,y,z),(x,y,z+h*.83),(x,y,z+h*.85),(x,y,z+h)],[r*.69,r*.94,r,r],c,8)
def bud(p,s,c,n=6,levels=3,noise=.08):
    p=V(p);u,v,w=[a*b for a,b in zip((X,Y,Z),s)]
    vs=[p-w];fs=[];cols=[tint(c,.72)]
    for i in range(1,levels):
        b=i*pi/levels-pi/2
        for j in range(n):
            a=tau*(j+i*.32)/n
            vs.append(p+((u*cos(a)+v*sin(a))*cos(b)+w*sin(b))*U(1-noise,1+noise))
            cols.append(tint(c,.94+.17*sin(b)))
            k=1+(i-1)*n+j;l=1+(i-1)*n+(j+1)%n
            if i==1:fs.append((0,l,k))
            else:fs.extend([(k-n,l-n,k),(l-n,l,k)])
            if i==levels-1:fs.append((k,l,1+(levels-1)*n))
    if n>=5:smooth.extend(range(len(faces),len(faces)+len(fs)))
    geom(vs+[p+w],fs,cols+[tint(c,1.14)])
def panel(x,y,z,w,h,c):
    face(c,(x-w/2,y,z-h/2),(x+w/2,y,z-h/2),(x+w/2,y,z+h/2),(x-w/2,y,z+h/2))
def sign(text,p,width,height,c):
    f=bpy.data.curves.new('typesetter','FONT')
    for file in [os.environ.get('DANANG_FONT',''),'/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','C:/Windows/Fonts/arialbd.ttf','/System/Library/Fonts/Supplemental/Arial Bold.ttf']:
        if file and os.path.isfile(file):f.font=bpy.data.fonts.load(file,check_existing=True);break
    f.body=text;f.align_x='CENTER';f.align_y='CENTER';f.resolution_u=2;f.fill_mode='BOTH'
    ob=bpy.data.objects.new('letters',f);bpy.context.collection.objects.link(ob);bpy.context.view_layer.update()
    me=ob.to_mesh();vs=[v.co for v in me.vertices];fs=[tuple(poly.vertices) for poly in me.polygons]
    if vs:
        a,b=[func(v.x for v in vs) for func in (min,max)];d,e=[func(v.y for v in vs) for func in (min,max)]
        k=min(width/(b-a),height/(e-d))
        geom([V(p)+X*((v.x-(a+b)*.5)*k)+Z*((v.y-(d+e)*.5)*k) for v in vs],fs,c)
    ob.to_mesh_clear();bpy.data.objects.remove(ob,do_unlink=True);bpy.data.curves.remove(f)
white='FFF0CC';stone='E9C295';timber='905136';wood='BC7950';gold='FFC357'
dark='273740';steel='244D56';teal='167D7C';sea='44B3B0';red='DD5239';tile='C65637'
leaf=['24724D','468C48','73A744','225E49','378460']; pink=['D03662','EC5185','FF7C95','B43169']
def palm(name,h,shift,spin):
    begin();part('Tapering ringed coconut trunk')
    def trunk(t):return Z*(h*t)+radial(spin)*shift*(1-(1-t)**1.6)+radial(spin+1.57)*(.29*sin(t*4))
    def radius(t):return .156+.061*(1-t)+.155*exp(-t*16)+.104*exp(-(1-t)*25)
    ts=[0,.02,.049]+seq(.095,1,14); tube([trunk(t) for t in ts],[radius(t) for t in ts],['8F6341' if t<.1 else 'BD9268' if t<.88 else '83904D' for t in ts],9)
    for t in seq(.042,.98,int(h*3.8)):
        tube([trunk(t-.006),trunk(t),trunk(t+.003)],[radius(t)+.01,radius(t)+.021,radius(t)+.004],['7A553D','947051','E3B888'],8,False)
    center=trunk(1)
    for j in range(7):
        p=center+radial(j*2.4)*.27-Z*U(.22,.53);bud(p,(.154,.161,.21),pick(['AAC14B','9D9035','CFAD42']))
    for j in range(14):
        part('Frond %02d • rachis & folded leaflets'%(j+1))
        a=spin+j*2.39996;D=radial(a);L=Z.cross(D);f=j/13
        length=U(2.8,3.55)*(1-.51*f**4);drop=U(2.6,3.2)-2*f
        skew=U(-.58,.52);rise=1.01+2.32*f
        def path(t):return center+D*(length*t)+L*skew*t*t+Z*(rise*t-drop*t**2.17)
        ts=seq(0,1,8)
        col=mix('235F42','90BE46',f)
        tube([path(t) for t in ts],[.071*(1-t)+.007 for t in ts],mix(col,'DFCA68',.55),4,False)
        for side in (-1,1):
            for i in range(13):
                t=.073+.066*i+U(-.014,.015);w=.67*(sin(t*pi)**.65)*U(.78,1.16)+.054
                lateral=L*w*side;fall=Z*w*U(.48,.9);advance=.06+.129*t
                p=path(t);q=path(t+.094)
                tip=path(min(t+advance+.056,1.07))+lateral-fall
                knee=path(t+advance*.5)+lateral*.63-fall*.24
                far=path(t+advance*.5+.06)+lateral*.57-fall*.31
                base=tint(col,U(.81,1.16))
                vs=[p,q,knee,far,tip]
                fs=[(0,1,2),(1,3,2),(2,3,4)]
                geom(vs,fs if side>0 else [s[::-1] for s in fs],[tint(base,.79),base,tint(base,1.22),base,tint(base,.88)])
    finish(name)
def bract(p,D,k):
    lateral=Z.cross(D)
    for m in range(3):
        a=tau*m/3+k
        v=(lateral*cos(a)+Z*sin(a))
        u=(Z*cos(a)-lateral*sin(a))
        b=p+D*.13+v*.137
        face(pink[(k+m)%4],p,b-u*.10,b+D*.02+v*.119,b+u*.10)
    face('FFCE89',p+D*.133+Z*.052,p+D*.133-Z*.038-lateral*.039,p+D*.133-Z*.038+lateral*.039)
def boug():
    begin();part('Gnarled bark')
    tube([(0,0,0),(-.16,0,.43),(.04,-.13,1.2),(.05,.12,1.9),(.38,.15,2.61)],[.35,.23,.17,.14,.078],'744331',8)
    for j in range(6):
        D=radial(j*2.4);tube([(0,0,.38),D*.35+Z*.12,D*.67+Z*.032],[.121,.104,.032],timber,5)
    for j in range(10):
        part('Branch %02d • evergreen & bracts'%j)
        d=radial(j*2.4);l=Z.cross(d);p=Z*U(2.25,3.26)+d*U(1.16,1.9) if j<8 else Z*U(3.72,4.2)+d*.42
        a=Z*(1.2+.15*(j%4));b=a+d*.69+Z*.31
        tube([a,b,p-l*.29-Z*.34,p],[.134,.1,.063,.024],timber,5)
        rod(b,p+l*.44,.041,timber,5)
        bud(p,(.99,.79,.7),pick(leaf),7,4,.21)
        for k in range(5):
            leafdir=radial(k*2.4+j)
            crown=p+leafdir*.62+Z*U(-.31,.38);bud(crown,(.57,.5,.49),pick(leaf),6,3,.23)
            if (j+k)%4==1:continue
            tip=crown+leafdir*.24+Z*.26
            bud(tip,(.44,.44,.37),pick(pink),6,3,.21)
            for m in range(4):
                fl=tip+radial(m*1.57)*.334+Z*U(-.11,.22)
                bract(fl,radial(m*1.57),m+k)
                if m%2==0:bract(fl+Z*.12,radial(m*1.57+.14),m+k+1)
                u=radial(m*1.57);q=crown+u*.409
                for side in [-1,1]:
                    e=u*.32+Z*.12+Z.cross(u)*.16*side
                    v=Z.cross(u)*.097
                    face(pick(leaf),q,q+e*.55-v,q+e,q+e*.62+v)
    finish('TreeBougainvillea')
def flowerbed(x,y,z,w):
    box((x,y,z+.12),(w,.35,.25),tile)
    box((x,y,z+.22),(w+.05,.38,.072),'F89961')
    for i,t in enumerate(seq(-.43,.43,max(3,int(w*3)))):
        p=V((x+t*w,y,z+.36))
        bud(p,(.27,.25,.24),pick(leaf),5,2,.14)
        bud(p-Y*.13+Z*.14,(.17,.14,.16),pick(pink+['F78D4E']),4,2,.22)
def arch(x,y,z,r,c,trim):
    ts=seq(0,pi,13)
    def point(t,s):return V((x+s*cos(t),y,z+s*sin(t)))
    face(c,*[point(t,r) for t in ts])
    tube([point(t,r) for t in ts],.069,trim,5)
    for t in ts[2:-1:2]:rod((x,y-.018,z),point(t,r)-.018*Y,.024,trim,4)
    box((x,y-.02,z),(2*r,.09,.081),trim)
def rail(w,y,z,h,c,art=True):
    box((0,y,z+h),(w,.092,.091),c)
    box((0,y,z+.134),(w,.066,.06),c)
    for i,x in enumerate(seq(-w/2,w/2,int(w/.26)+1)):box((x,y,z+h*.5),(.041,.044,h),c)
    if art:
        for x in seq(-w*.41667,w*.41667,6):
            p=V((x,y-.037,z+h*.56));a=.38*h
            tube([p+X*.281,p+Z*a,p-X*.281,p-Z*a,p+X*.281],.026,gold,4,False)
def roof(w,d,z,top):
    a=w*.5+.22;b=d*.5+.28;k=a*.67
    for s in [-1,1]:
        face('9F3D31',(-a,s*b,z),(a,s*b,z),(k,0,z+top),(-k,0,z+top))
        face(tile,(s*a,-b,z),(s*a,b,z),(s*k,0,z+top))
        for i in range(1,13):
            f=i/13;h=z+top*f
            box((0,s*b*(1-f),h+.016),(2*(a+(k-a)*f),.134,.057),'D7643D' if i%3 else 'EB7D4B')
            box((s*(a+(k-a)*f),0,h+.016),(.142,2*b*(1-f),.057),'EC7842')
        for x in seq(-a,a,23):
            rod((x,s*b,z),(x*k/a,0,z+top),.057,pick(['F09259','C7553C','E96B42']),5)
        for t in (-1,1):rod((t*a,s*b,z),(t*k,0,z+top),.116,'FB9657',6)
        box((0,s*b,z-.05),(2*a,.143,.181),'823629')
        box((s*a,0,z-.05),(.14,2*b,.18),'823629')
    rod((-k-.24,0,z+top),(k+.24,0,z+top),.138,'FC9C60',8)
def house(B):
    begin();w=7.6 if B else 6.55;d=7.2;F=-d/2;n=2 if B else 1
    plaster='75BBB2' if B else 'EBAD47';trim='FFF0CE' if B else 'FFE3A0';paint='9C4F32' if B else '14625C'
    ztop=3.87+3.26*n
    part('Masonry • limewash & quoins')
    box((0,0,ztop*.5),(w,d,ztop),plaster)
    for z,t,h in [(.22,.145,.44),(3.62,.18,.22),(3.88,.26,.17),(ztop-.29,.18,.17),(ztop-.06,.38,.22)]:box((0,0,z),(w+t,d+t,h),trim if z>.4 else stone)
    for s in (-1,1):
        x=s*(w*.5-.169)
        box((x,F-.09,ztop*.5),(.306,.19,ztop),trim)
        for z in [.28,3.47,4.1,ztop-.46]:box((x,F-.14,z),(.47,.312,.28),stone)
        with frame((s*w/2,0,0),s*pi/2):
            for i in range(n+1):
                for j in range(3):
                    q=1.84+3.32*i;px=(j-1)*2.11
                    panel(px,-.012,q,1.37,1.86,trim)
                    panel(px,-.023,q,1.15,1.65,'325359')
                    for r in (-1,1):
                        panel(px+r*.284,-.031,q,.49,1.5,'FDB868' if (i+j)%2 else '4A8381')
                    box((px,-.072,q-.91),(1.53,.18,.112),trim)
    part('Street • folding doors and transoms')
    for i,x in enumerate([-w*.29,0,w*.29]):
        a=w*.259;box((x,F-.109,1.61),(a,.152,3.09),paint)
        for s in [-1,1]:
            t=x+s*a*.231
            panel(t,F-.191,1.49,a*.414,2.52,'355151' if (i+s)%2 else '895637')
            panel(t,F-.197,1.74,a*.34,1.62,'FFC572' if i!=1 else 'CF7B3C')
            panel(t,F-.201,.574,a*.34,.54,wood)
            panel(t,F-.201,2.858,a*.34,.262,'F5AD48')
            box((t,F-.21,1.94),(a*.37,.032,.047),timber)
    part('Canvas • scalloped valance')
    aw='E55C3C' if B else '178275'
    for i in range(15):
        b=(w-.56)/15;x=(i-7)*b;c=aw if i%2==0 else white
        face(c,(x-b/2,F-.18,2.93),(x-b/2,F-1.21,2.44),(x+b/2,F-1.21,2.44),(x+b/2,F-.18,2.93))
        face(c,*[(x+cos(t)*b*.5,F-1.21,2.415-sin(t)*.208) for t in seq(0,pi,7)],(x-b/2,F-1.21,2.45),(x+b/2,F-1.21,2.45))
    for s in (-1,1):
        x=s*(w/2-.318);bar((x,F,2.13),(x,F-1.203,2.44),.046,dark)
        rod((x,F-.64,2.68),(x,F-.64,2.14),.018,dark)
        bud((x,F-.64,2.12),(.203,.206,.38),'FF722F',8,5,0)
        rod((x,F-.64,1.71),(x,F-.64,1.94),.051,gold)
    part('Shop fascia • Vietnamese lettering')
    box((0,F-.201,3.257),(w*.844,.155,.671),gold)
    box((0,F-.29,3.257),(w*.827,.046,.604),paint)
    sign('MÌ QUẢNG' if B else 'CÀ PHÊ', (0,F-.32,3.257),w*.64,.514,white)
    for s in (-1,1):box((w*.337*s,F-.324,3.257),(.181,.021,.181),gold,rot(pi/4,'Y'))
    for i in range(n):
        z=3.965+i*3.26;part('Floor %d • French shutters'%(i+1))
        for j,x in enumerate([-w*.291,0,w*.291]):
            r=w*.079
            box((x,F-.068,z+1.11),(2*r+.175,.14,2.26),trim)
            panel(x,F-.142,z+1.1,2*r,2.127,paint)
            for s in (-1,1):
                panel(x+s*r*.493,F-.153,z+1.1,r*.812,1.92,'FFCB75' if (j+i)%2 else '366769')
                q=x+s*(r+.236);box((q,F-.127,z+1.112),(.324,.14,2.15),paint)
                for l in range(8):panel(q,F-.201,z+.241+l*.25,.26,.074,tint(paint,1.42))
            box((x,F-.163,z+1.317),(r*2,.045,.085),paint)
            if not B or i==1: arch(x,F-.16,z+2.195,r+.04,'824933',trim)
            else:
                box((x,F-.19,z+2.284),(r*2+.37,.33,.153),trim)
                box((x,F-.16,z+2.5),(r*2+.175,.14,.24),stone)
        part('Floor %d • wrought iron & flowers'%(i+1))
        box((0,F-.41,z),(w-.4,.95,.168),trim)
        rail(w-.56,F-.855,z,.937,steel)
        for s in (-1,1):
            with frame((s*(w/2-.28),F-.434,z),pi/2): rail(.821,0,0,.937,steel,False)
            if not B or i==1: flowerbed(w*.278*s,F-.87,z+.731,1.392)
        if B and i==0:flowerbed(0,F-.878,z+.72,2.36)
    part('Roof • terracotta barrel tiles')
    roof(w,d,ztop+.11,1.51 if B else 1.89)
    finish('ShopHouseB' if B else 'ShopHouseA')
def hotel():
    begin();part('Podium • canopy & reception')
    box((0,0,3.25),(18,14,6.5),steel)
    for i in range(12):
        x=(i-5.5)*1.45
        panel(x,-7.021,3.25,1.35,5.82,'F7B969' if i in [2,4,7,8] else '497A80')
        box((x-.705,-7.098,3.24),(.13,.23,6.42),stone)
    for s in [-1,1]:
        box((s*7.87,-7.48,3.17),(.711,1.29,6.34),white)
        box((s*5,-8,2.31),(.27,.26,4.62),gold)
        flowerbed(s*5.73,-8.25,0,2.93)
    box((0,-7.91,4.605),(14.86,2.7,.377),white)
    box((0,-9.29,4.583),(14.62,.061,.167),wood)
    box((0,-7.239,5.608),(11.68,.398,1.563),teal)
    sign('MỸ KHÊ',(0,-7.448,5.59),8.28,1.087,white)
    box((0,0,6.59),(18.65,14.76,.524),white)
    for side in [-1,1]:
        with frame((side*9.025,0,0),side*pi/2):
            for j in range(7):
                x=(j-3)*1.901
                panel(x,0,3.234,1.773,5.621,'619998' if j!=3 else 'FBBA62')
                panel(x,-.012,4.619,1.812,.183,wood)
                box((x-.963,-.093,3.28),(.102,.183,6.415),white)
    part('Ocean • blue curtain wall')
    box((0,.778,25.916),(15.66,11.53,38.5),'23536A')
    for s in [-1,1]:
        with frame((s*7.846,.79,6.897),s*pi/2):
            for j in range(12):
                for k in range(4):
                    panel((k-1.5)*2.731,0,j*3.18+1.592,2.65,2.79,mix('2D677D','92CECF',j/13) if (j*5+k)%7 else 'F1B979')
            for a in [-5.63,5.57]:box((a,-.23,18.934),(.65,.59,38.6),white)
            for a in [-2.743,-2.265,-1.789]:box((a,-.243,18.974),(.187,.61,38),wood)
    for j in range(12):
        z=6.92+j*3.177;part('Suite row %02d • wave balconies'%(j+1))
        for k in range(10):
            x=(k-4.5)*1.53
            c=mix('235371','79C5CC',j/16+k*.016)
            if (k+2*j)%9 in (2,3): c='FCCA83'
            panel(x,-5.012,z+1.537,1.434,2.948,c)
            panel(x,6.556,z+1.537,1.434,2.948,c)
            if not k%2:box((x-.756,-5.249,z+1.53),(.16,.625,3.16),white)
        def wave(k):
            return V(((k-7)*1.162,-6.202-.67*cos(k*.575+j*.29),z))
        for k in range(14):
            p,q=wave(k),wave(k+1)
            def edge(z0,z1,c): face(c,p+Z*z0,q+Z*z0,q+Z*z1,p+Z*z1)
            edge(-.161,.168,white);edge(.166,.942,'429598' if (k+j//2)%5 else '5EBAB6');edge(.939,1.035,white)
            face('C7A37D',p+Z*.167,q+Z*.167,V((q.x,-4.79,z+.167)),V((p.x,-4.79,z+.167)))
            face('B39477',p-Z*.16,V((p.x,-4.79,z-.16)),V((q.x,-4.79,z-.16)),q-Z*.16)
            panel(p.x,p.y-.024,z+.54,.055,.83,white)
        for s in [-1,1]:
            x=s*7.987;box((x,-4.744,z+1.5),(.39,1.53,3.225),stone)
            box((s*7.988,.792,z),(.47,11.82,.204),white)
    part('Sky garden • golden fins')
    box((0,.2,45.26),(16.852,13.211,.62),white)
    box((0,1.81,47.159),(12.23,8.73,3.28),teal)
    box((0,.39,49.082),(16.63,11.545,.582),white)
    for x in seq(-7.38,7.38,20):box((x,-4.214,47.125),(.24,1.45,3.403),gold,rot(.43))
    for x in [-6,-3,0,3,6]:
        bud((x,-5.413,45.976),(1.684,.683,.88),pick(leaf),6,3)
    finish('CoastalHotel')
def umbrella(p,R,h,c,d,straw=False):
    with frame(p):
        rod((0,0,0),(0,0,h+.092),.064 if straw else .045,timber,8)
        n=30 if straw else 12
        for i in range(n):
            a=tau*i/n;b=tau*(i+1)/n;k=(a+b)*.5
            u,v,w=map(radial,[a,b,k]);col=pick([c,d,'EAB365','B7813B']) if straw else (c if i%2==0 else d)
            r=R
            A=Z*h;B=Z*(h-.152)+u*r*.512;C0=Z*(h-.152)+v*r*.512
            D=Z*(h-r*.423)+u*r;E=Z*(h-r*.423)+v*r
            face(col,A,B,C0);face(tint(col,.913),B,D,E,C0)
            depth=U(.13,.36) if straw else .171
            face(col,D,D-Z*.071,(D+E)*.5-Z*depth,E-Z*.071,E)
            if not straw or i%3==0:
                tube([A+Z*.016,B+Z*.018,D],.021,'E9C379' if straw else white,4,False)
                rod(Z*(h-.823),(B+D)*.5,.022,timber,4)
            if straw:
                face(tint(col,.74),B+Z*.033,(D+E)*.5-Z*.271,C0+Z*.033)
        bud(Z*(h+.084),(.094,.094,.137),timber,6,3,0)
def chair(x,y,a,c):
    with frame((x,y,0),a):
        for s in (-1,1):
            for k in [-.64,.58]:bar((s*.351,k,0),(s*.351,k*.69,.284),.071,timber)
            bar((s*.351,-.871,.28),(s*.351,.404,.28),.078,wood)
            bar((s*.351,.396,.28),(s*.351,.906,.908),.078,timber)
            bar((s*.351,.613,.074),(s*.351,.774,.808),.05,wood)
        for j in range(7):
            t=-.804+j*.18
            box((0,t,.303),(.69,.164,.041),wood)
        for p,a0,l in [((0,-.226,.368),0,1.24),((0,.617,.648),.889,.826)]:
            with frame(p,rot(a0,'X')):
                box((0,0,0),(.624,l,.093),white)
                for t in [-.24,-.12,0,.12,.24]:box((t,0,.048),(.069,l,.012),c)
        box((0,.732,.887),(.515,.201,.128),white,rot(.889,'X'))
def beach():
    begin();part('Thatch • hand-cut palm edges')
    umbrella((-1.56,.526,0),1.91,3.234,'C99243','FABC67',True)
    part('Parasol • scalloped, marine')
    umbrella((1.73,-.126,0),1.51,2.666,'199FA4',white)
    for i,x in enumerate([-2.346,-.892,1.029,2.461]):
        part('Lounger %02d • canvas & teak'%i)
        chair(x,-.534-(i//2)*.303,(-1 if i%2==0 else 1)*.13,'DB5D3F' if i<2 else teal)
    for x,y in [(-1.56,-.522),(1.737,-.821)]:
        part('Side table • drinks')
        rod((x,y,0),(x,y,.451),.073,timber)
        rod((x,y,.437),(x,y,.501),.277,wood,10)
        pot((x-.072,y,.5),.072,.181,'FDB338')
        rod((x-.072,y,.61),(x-.036,y,.765),.011,red)
    finish('BeachPavilion')
def guard():
    begin();part('Frame • cross-braced timber')
    for x in [-1,1]:
        for y in [-.855,.855]:
            bar((x*1.284,y*1.34,.034),(x,y,2.04),.172,'E86836')
            bar((x*1.25,y*1.31,.211),(-x,y,1.97),.11,white)
            bar((x*1.25,y*1.31,.211),(x,-y,1.97),.11,'F8AD4A')
    box((0,0,2),(2.801,2.652,.208),timber)
    box((0,0,2.092),(2.946,2.779,.156),white)
    for i in [-1,1]:
        for j in [-1,1]: box((i*1.189,j*1.04,3.223),(.156,.156,2.309),red)
        with frame((i*1.2,0,2.21),i*pi/2): rail(2.105,0,0,.841,white,False)
    box((0,.972,2.62),(2.33,.141,.941),red)
    box((0,.148,2.494),(1.731,.46,.112),white)
    box((0,.136,2.317),(.401,.36,.339),red)
    part('Rescue panel & lifebuoy')
    box((-.504,-1.132,2.608),(1.522,.151,.913),red)
    sign('CỨU HỘ',(-.504,-1.216,2.63),1.38,.529,white)
    for s in [-1,1]:
        p=V((s*1.281,-.136,2.732))
        for j in range(16):
            a=j*pi/8
            rod(p+Y*.36*cos(a)+Z*.36*sin(a),p+Y*.36*cos(a+pi/8)+Z*.36*sin(a+pi/8),.091,red if j%4>0 else white,6)
    part('Ladder')
    for x in [.37,1.117]:bar((x,-2.39,.026),(x,-1.225,2.261),.094,wood)
    for i in range(8):box((.745,-2.273+i*.133,.177+i*.26),(.828,.181,.067),white)
    part('Canopy & warning pennant')
    for i in range(12):
        a=-1.651+i*.275
        for s in [-1,1]:
            b=a+.275;c=red if i%2 else 'FFBA34'
            face(c,(a,0,4.84),(a,s*1.64,4.22),(b,s*1.64,4.22),(b,0,4.84))
    for s in (-1,1):
        box((0,s*1.64,4.191),(3.361,.126,.149),white)
        for u in (-1,1):bar((s*1.65,0,4.857),(s*1.65,u*1.637,4.228),.109,white)
    rod((-.879,0,4.66),(-.879,0,6.12),.036,white)
    for i in range(4):
        def flag(j):return V((-.88+j*.298,.118*sin(j*2),6.09-.071*j))
        a,b=flag(i),flag(i+1)
        face('F7291D',a,a-Z*.62,b-Z*.62,b)
    finish('LifeguardTower')
def boat():
    begin();part('Basket • woven bamboo hull')
    # Round thuyền thúng pulled onto the sand. Blue rubberized bands,
    # rattan framing, yellow weathered rope and a short sculling oar.
    n=32
    def ring(r,z):return [radial(j*tau/n)*r+Z*z for j in range(n+1)]
    phases=[(.423,.002),(.653,.084),(.896,.247),(1.025,.41),(1.149,.611),(1.192,.794),(1.16,.813),(1.082,.621),(.97,.452),(.647,.146),(.412,.073)]
    for k,(a,b) in enumerate(zip(phases,phases[1:])):
        p,q=ring(*a),ring(*b)
        for j in range(n):
            c=['1A475B','1D6C8A','2199AA','2CA5AC','298999',timber,tile,'C58243','AC6A32',timber][k]
            face(tint(c,.91+.088*((j+k)%2)),p[j],p[j+1],q[j+1],q[j])
    face('A6683B',*ring(.423,.069)[:-1])
    for r,z,c in [(1.195,.754,'FFD178'),(1.192,.828,'C28038'),(1.144,.838,'F9CB81'),(.986,.467,'D79951'),(.668,.167,'DF9D59')]:
        tube(ring(r,z),.027,c,5,False)
    for j in range(16):
        d=radial(j*tau/16)
        tube([d*r+Z*z for r,z in phases[6:]],.015,'FFCF82',4,False)
        tube([d*1.191+Z*.691,d*1.227+Z*.81,d*1.181+Z*.874,d*1.114+Z*.846,d*1.074+Z*.666],.031,dark,5,False)
    part('Net • tied cork floats')
    bud((-.34,.414,.504),(.594,.369,.383),'207C76',8,4,.19)
    for j in range(8):
        x=-.86+.15*j;t=max(.11,1-((x+.34)/.643)**2)**.5
        tube([(x,.414-.421*t*cos(u),.48+.402*t*sin(u)) for u in seq(0,pi,7)],.014,'74C1A9',4,False)
        bud((x,.414-.421*t,.641),(.069,.084,.08),red if j%2 else white,5,2,0)
    part('Rope coil • painter')
    tube([V((.368+.234*cos(t),.377+.234*sin(t),.267+.024*t)) for t in seq(0,6*pi,58)],.032,'FCCC78',5,False)
    tube([(.589,.375,.688),(.903,.261,.906),(1.212,.197,.895),(1.339,.17,.532),(1.285,.096,.019),(1.496,-.219,.031)],.031,'FCCC78',5)
    part('Paddle • bamboo & stained blade')
    with frame((-.018,-.285,.917),.31):
        rod((-1.32,0,0),(.897,0,0),.049,'FFCC79',8)
        rod((-1.319,-.134,0),(-1.319,.134,0),.052,'C07434',7)
        with frame((0,0,0),Matrix.Diagonal((1.,1.,.25))):
            tube([(.79,0,0),(.963,0,0),(1.472,0,0),(1.524,0,0)],[.061,.142,.143,.084],wood,6)
            for x in [1.229,1.327]:rod((x,0,0),(x+.053,0,0),.151,teal,6)
    finish('BasketBoat')

palm('PalmA',6.76,1.03,.3);palm('PalmB',5.23,1.493,2.893);boug()
house(False);house(True);hotel();beach();guard();boat()
bpy.context.view_layer.update()
bounds={o.name:[[round(min(p[i] for p in o.bound_box),3),round(max(p[i] for p in o.bound_box),3)]for i in range(3)]for o in assets}
print(bounds,flush=True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'scenery.glb'),export_format='GLB',export_animations=False,export_texcoords=False,export_vertex_color='ACTIVE',export_yup=True,export_normals=True,export_cameras=False)
for ob,x in zip(assets,[-33,-26,-19,-10,-1,15,29,37,42]):ob.location.x=x
scene=bpy.context.scene
world=bpy.data.worlds.new('Pearl Sky');scene.world=world;world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.75,.845,1,1)
world.node_tree.nodes['Background'].inputs[1].default_value=1.085
bpy.ops.object.light_add(type='SUN',location=(18,-24,52));sun=bpy.context.object;sun.data.energy=2.34
sun.rotation_euler=(radians(28),radians(-24),radians(-13));sun.data.angle=.184
scene.view_settings.view_transform='Standard'
for space in [a.spaces.active for a in bpy.context.screen.areas if a.type=='VIEW_3D']:
    space.shading.color_type='VERTEX';space.region_3d.view_distance=76;space.region_3d.view_location=(0,0,16);space.overlay.show_floor=False
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'scenery.blend'),compress=True)
if '--render' in sys.argv:
    scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.max_bounces=2;scene.cycles.use_denoising=False
    scene.render.resolution_x=600;scene.render.resolution_y=648;scene.render.resolution_percentage=100
    bpy.ops.object.camera_add(location=(12,-29,16));cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO'
    bpy.ops.mesh.primitive_plane_add(size=1500, location=(0,0,-.01))
    ground=bpy.context.object
    mat2=bpy.data.materials.new('Studio');mat2.diffuse_color=(.56,.64,.65,1);ground.data.materials.append(mat2)
    for ob in assets:ob.hide_render=True;ob.location.x=0
    for ob in [assets[i] for i in [8,2,6,0,3,5,7,1,4]]:
        ob.hide_render=False;pts=[V(p) for p in ob.bound_box]
        target=sum(pts,V())/8
        offset=V((.383,-1,.361 if ob.name!='CoastalHotel' else .236));cam.location=target+offset*81
        cam.rotation_euler=(-offset).to_track_quat('-Z','Y').to_euler()
        r=cam.rotation_euler.to_matrix().inverted()
        xs=[(r@(p-target)).x for p in ob.data.vertices for p in [p.co]]
        ys=[(r@(p-target)).y for p in ob.data.vertices for p in [p.co]]
        cam.location+=cam.rotation_euler.to_matrix()@V(((max(xs)+min(xs))/2,(max(ys)+min(ys))/2,0));cam.data.ortho_scale=max((max(xs)-min(xs))*1.08,max(ys)-min(ys))*1.137
        scene.render.filepath=str(OUT/(ob.name+'.png'))
        bpy.ops.render.render(write_still=True);ob.hide_render=True
