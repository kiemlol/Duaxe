"""Captain Kraken • Pirate Bay / Vịnh Hải Tặc — original Blender 4.3 model.

blender -b -t 4 -P models/pirate-kraken/kraken.py -- /tmp/kraken --render

Coordinates here are (width, toward viewer, height). Authored at the existing
wildlife.js waterline and pivot. Bake the painted light into the vertex colours
so the original unlit sky and all other materials remain untouched. The three
live arms and their suction discs are posed in the game, not frozen into the GLB.
"""
import bpy, gzip, sys
from pathlib import Path
from math import sin, cos, pi, tau, sqrt, exp
from mathutils import Vector as V
from random import Random

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
out = Path(args[0]) if args and not args[0].startswith('--') else Path(__file__).parent
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
rng = Random(128)
X,F,H = V((1,0,0)),V((0,1,0)),V((0,0,1))
black = '130f2e'
ink,night,plum,blue,violet,lavender = '1a1142','231453','3c226d','483393','6355bc','9282f0'
deep,lagoon,aqua,glow = '18618e','209eb8','50eeea','c4fff1'
wine,berry,coral,rose,peach = '821c52','d52b60','ff5785','ff8e94','ffd6a3'
bone,cream,lemon,gold,amber,rust = 'fffae2','fff1b5','ffe967','ffb12d','e66913','872b2a'
shadow,red,scarlet,melon = '6f1238','ce1838','ff333c','ff6a50'
def blender(v): return V((v[0],-v[1],v[2]))
def col(c):
    return V([int(c[k:k+2],16)/255 for k in (0,2,4)]) if isinstance(c,str) else V(c)
def mix(c,d,t): return col(c).lerp(col(d),max(0,min(1,t)))
def sample(c,i): return c[i] if isinstance(c,list) else c
def ramp(c,t):
    x=max(0,min(len(c)-1.0001,t*(len(c)-1)))
    return mix(c[int(x)],c[int(x)+1],x-int(x))
def cat(points,steps=3):
    result=[]
    for i in range(len(points)-1):
        for j in range(steps):
            t=j/steps
            result.append(tuple(b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(-a+3*b-3*c+d)))
                for a,b,c,d in zip(points[max(0,i-1)],points[i],points[i+1],points[min(i+2,len(points)-1)])))
    return result+[tuple(points[-1])]

mat = bpy.data.materials.new('Pearlescent hide • hand-painted light')
mat.use_nodes=True
tree=mat.node_tree
tree.nodes.clear()
output=tree.nodes.new('ShaderNodeOutputMaterial')
shader=tree.nodes.new('ShaderNodeEmission')
paint=tree.nodes.new('ShaderNodeVertexColor')
paint.layer_name='Pigment'
tree.links.new(paint.outputs['Color'],shader.inputs['Color'])
tree.links.new(shader.outputs[0],output.inputs['Surface'])
meshes={}
def start():
    global vertices,faces,pigment,parts
    vertices=[]; faces=[]; pigment=[]; parts=[]
def group(name): parts.append((name,len(vertices)))
def finish(name):
    me=bpy.data.meshes.new(name)
    me.from_pydata([blender(p) for p in vertices],[],faces)
    me.update()
    for f in me.polygons:f.use_smooth=True
    attr=me.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    sun=blender((-.55,.43,.81)).normalized()
    for v,c,a in zip(me.vertices,pigment,attr.data):
        n=v.normal
        # Quantised warm key and cool bounce make small sculpted forms read
        # against a bright lagoon without costing a runtime light or shader.
        d=n.dot(sun)
        shade=1.057 if d>.48 else 1.0 if d>.09 else .912 if d>-.28 else .796
        if c.x>.95 and c.y>.9 or c.y>.9 and c.z>.84:shade=max(.965,shade)
        a.color_srgb=(c.x*shade,c.y*shade,c.z*(.7*shade+.3),1)
    me.color_attributes.active_color=attr
    obj=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(obj)
    me.materials.append(mat)
    for (part,lo),(_,hi) in zip(parts,parts[1:]+[('',len(vertices))]):
        if hi>lo:obj.vertex_groups.new(name=part).add(list(range(lo,hi)),1,'REPLACE')
    meshes[name]=obj
    print(name, len(vertices),'vertices',sum(len(f)-2 for f in faces),'triangles')
    start()

def shell(rows,paint,seal=True,wrap=True):
    n=len(rows[0]);base=len(vertices)
    for j,row in enumerate(rows):
        for i,p in enumerate(row):
            vertices.append(V(p))
            pigment.append(col(paint(j,i,p) if callable(paint) else sample(paint,j)))
            if j and (wrap or i<n-1):
                a=base+j*n+i; b=base+j*n+((i+1)%n)
                faces.append((a-n,b-n,b,a))
    if seal:
        faces.append(tuple(reversed(range(base,base+n))))
        faces.append(tuple(range(len(vertices)-n,len(vertices))))
def frame(axis,prefer=X):
    a=V(axis).normalized()
    if abs(a.dot(prefer))>.97:prefer=H if abs(a.dot(H))<.97 else F
    u=(prefer-a*prefer.dot(a)).normalized()
    return u,u.cross(a)
def profile(p,axis,levels,c,n=12,prefer=X):
    p=V(p);axis=V(axis).normalized()
    u,v=frame(axis,prefer)
    shell([[p+axis*d+u*(w*cos(i*tau/n))+v*(h*sin(i*tau/n)) for i in range(n)] for d,w,h in levels],c)
def gem(p,r,c,n=10,m=6,axis=H,prefer=X):
    w,h,d=r
    levels=[]
    for i in range(m+1):
        a=(i/m-.5)*3.06
        levels.append((d*sin(a),w*cos(a),h*cos(a)))
    profile(p,axis,levels,c,n,prefer)
def tube(path,radii,c,n=9,prefer=X):
    path=[V(p) for p in path]; rings=[]
    for i,p in enumerate(path):
        t=path[min(i+1,len(path)-1)]-path[max(0,i-1)]
        u,v=frame(t,prefer)
        prefer=u
        r=sample(radii,i)
        w,h=(r,r) if isinstance(r,(int,float)) else r
        rings.append([p+u*(w*cos(j*tau/n))+v*(h*sin(j*tau/n)) for j in range(n)])
    shell(rings,c)
def rope(pts,c,n=9,steps=3,prefer=X):
    rows=cat(pts,steps)
    tube([r[:3] for r in rows],[(r[3],r[-1]) for r in rows],c,n,prefer)
def hoop(p,axis,w,h,r,c,n=20,radial=6,prefer=X):
    u,v=frame(axis,prefer)
    ring=[V(p)+u*w*cos(j*tau/n)+v*h*sin(j*tau/n) for j in range(n+1)]
    tube(ring,r,c,radial,V(axis).normalized())
def disc(p,axis,r,n=10,tiny=False):
    path=[(-.31,.73,berry),(-.05,1,rose),(.17,.96,peach),(.23,.67,cream),(.11,.51,coral),(-.12,.38,wine)]
    if tiny:path=[(-.27,.72,berry),(.1,1,peach),(.22,.61,cream),(.09,.47,wine)]
    profile(p,axis,[(r*a,r*b,r*b) for a,b,_ in path],[c for _,_,c in path],n)
start()
group('01 • Mantle / scalloped chromatophores')
# Height, half-width, half-depth, forward shift, fluting, pigment.
mantle=[
 (-8.6,2.65,2.2,-.7,.06,night),(-5.3,3.54,3.41,-.5,.052,blue),
 (-3.2,4.20,3.56,-.4,.065,violet),(-1.5,4.22,3.94,-.18,.052,plum),
 (0.,4.09,3.74,-.02,.065,night),(1.2,3.74,3.56,.09,.045,plum),
 (2.25,3.57,3.44,.3,.039,blue),(3.25,3.82,3.38,.48,.032,'7457b7'),
 (4.16,4.37,3.95,.17,.025,violet),(5.36,4.60,4.03,.00,.021,blue),
 (6.54,4.87,4.26,-.18,.017,violet),(7.68,5.09,4.48,-.33,.008,blue),
 (8.77,5.11,4.54,-.44,.005,violet),(9.77,4.77,4.37,-.61,.012,violet),
 (10.51,4.18,3.95,-.83,.025,blue),(11.35,3.30,3.45,-1.09,.035,violet),
 (11.96,2.19,2.35,-1.31,.048,'8277dc'),(12.30,1.02,1.12,-1.44,.043,'aa9ef8'),
 (12.40,.19,.21,-1.47,.0,'cfcaff')]
def skin(a,z,offset=0):
    i=next((i for i in range(len(mantle)-1) if mantle[i+1][0]>=z),len(mantle)-2)
    lo,hi=mantle[i:i+2]
    t=max(0,min(1,(z-lo[0])/(hi[0]-lo[0])))
    w,d,b,flute=[x+(y-x)*t for x,y in zip(lo[1:5],hi[1:5])]
    f=1+flute*cos(8*a+.05*z)
    return V(((w*f+offset)*sin(a),(d*f+offset)*cos(a)+b,z))
def skin_col(j,i,p):
    a=i*tau/48; z=mantle[j][0]
    base=mix(mantle[j][-1],night,.28*(1-cos(8*a+.05*z)))
    if cos(a)<-.4:base=mix(base,deep,.27)
    if z>10.51:return mix(base,aqua,.37*max(0,cos(8*a)))
    return mix(base,'a957b7',max(0,cos(a)*.25))
shell([[skin(i*tau/48,row[0]) for i in range(48)] for row in mantle],skin_col)
group('02 • Light organs / ridges')
for i in range(8):
    a=i*tau/8
    path=[skin(a,z,o) for z,o in [(9.37,-.12),(10.38,.015),(11.19,.06),(11.79,.1),(12.08,.13),(12.23,.06)]]
    tube(path,[(.04,.05),(.33,.13),(.37,.16),(.25,.12),(.19,.08),(.03,.02)],
        [night,blue,lagoon,aqua,glow,lavender],9,V((cos(a),-sin(a),0)))
    for k in [-1,1]:
        for h,z in enumerate([10.35,10.79,11.12]):
            aa=a+k*(.13+.03*h)
            p=skin(aa,z,.006)
            r=(.123,.094,.054)[h]
            gem(p,(r,r*1.5,r*.59),[violet,aqua,glow][h],6,3,(sin(aa),cos(aa),.77))
for s in [-1,1]:
    for i in range(31):
        a=s*rng.uniform(1,3.06)
        z=rng.uniform(1.32,7.53)
        r=rng.uniform(.062,.294)
        gem(skin(a,z,.008),(r*.8,r*1.2,r*.56),rng.choice([blue,plum,lavender,lagoon,aqua]),6,3,(sin(a),cos(a),0))
    # Two sails fold back into each side of the mantle.
    for j in range(2):
        z=5.46-j*.9
        rope([(s*3.81,-.33,z-.9,.41,.27),(s*4.62,-.25,z,.61,.54),
            (s*(5.45-j*.32),-.68,z+.62,.46,.38),(s*(6.06-j*.41),-1.07,z+1.84-j*.3,.021,.021)],
            [night,plum,blue,violet,deep,lagoon,aqua,aqua,glow,glow],9,3,F)
# The sash is a fitted sleeve following the dome, not a flat billboard.
def wrap(a,t,extra=0):
    z=7.73+2.39*t+.30*sin(a+.47)+.155*cos(2*a+.5+t)+.074*sin(3*a+t)
    bulge=.11+.13*sin(pi*t)+.055*cos(4*pi*t+sin(a))+.11*cos(a)**16
    return skin(a,z,bulge+extra)
group('03 • Crimson sash / rolled edges and pleats')
bands=[(-.08,-.35,night),(-.035,.00,shadow),(.01,.04,ink),(.052,.09,amber),
       (.102,.085,lemon),(.124,.053,red),(.19,.06,scarlet),(.33,.025,red),
       (.42,-.035,shadow),(.58,.00,red),(.74,.08,scarlet),(.85,.04,scarlet),
       (.89,.03,amber),(.93,.067,lemon),(.973,.052,amber),(1.,-.02,red),(1.08,-.36,shadow)]
N=64
shell([[wrap(tau*i/N,t,extra) for i in range(N)] for t,extra,_ in bands],
      lambda j,i,p:mix(bands[j][2],melon,.36*max(0,sin(2.5*tau*i/N+.5*j))**6) if j in (6,7,9,10,11) else bands[j][2],False)
for k in range(28):
    a=tau*(k+.5)/28
    if cos(a)>.93:continue
    tube([wrap(a-.046,.17,.077),wrap(a+.036,.37,.068)],.024,peach,5)
# Bright knot with two freely cut pennants and a folded loop.
group('04 • Sailor knot / forked pennants')
gem((4.79,-1.17,9.26),(.88,.98,.91),[shadow,red,scarlet,scarlet,shadow,red,scarlet,melon],11,7)
hoop((4.81,-1.17,9.26),(.62,-.4,-.8),.92,.88,.12,red,14,7)
for n,rows in enumerate([
 [(5.,-1.22,9.3,.16),(5.81,-1.53,9.77,.53),(6.37,-1.52,10.63,.71),(7.24,-1.98,11.14,.73),(8.08,-2.19,11.66,.49)],
 [(5.,-1.23,9.2,.12),(5.9,-1.91,9.09,.51),(6.88,-2.4,8.26,.64),(7.72,-2.98,8.10,.62),(8.46,-3.92,8.72,.47)]]):
    route=cat(rows,4)
    sil=[]
    for j,(x,f,z,r) in enumerate(route):
        tang=V(route[min(j+1,len(route)-1)][:3])-V(route[max(0,j-1)][:3])
        perp=V((-tang.z,0,tang.x)).normalized()
        p=V((x,f,z))
        sil.append([p+perp*r*w+F*dy+tang.normalized()*(run if j==len(route)-1 else 0)
                    for w,dy,run in [(-1,0,.35),(-.87,.115,.26),(-.65,.194,.1),
                    (-.34,.141,-.18),(.11,.088,-.49),(.47,.16,-.14),(.82,.12,.17),(1,0,.48)]])
    shell(sil,lambda j,i,p:[shadow,gold,scarlet,red,shadow,red,scarlet,amber][i],False,False)
# Charming skull-and-bones enamel badge. Shallow relief follows the angle
# of the sash. A low, broad silhouette keeps the skull clear at chase distance.
group('05 • Jolly Roger / gilded enamel')
c=wrap(0,.51,.18); face=V((0,1,.34)).normalized()
u,v=frame(face)
def badge(x,z,w=0):return c+u*x+v*z+face*w
for s in [-1,1]:
    l,r=badge(-1.195,-s*.77),badge(1.195,s*.77)
    tube([l,r],.109,bone,8)
    for p in [l,r]:
        for j in [-1,1]:gem(p+v*j*.101,(.145,.149,.11),bone,7,3,face)
profile(c,face,[(-.26,1.055,1.05),(-.08,1.06,1.05),(.01,.97,.96),(.05,.92,.9)],
        [shadow,amber,lemon,ink],28)
gem(badge(0,.155,.091),(.675,.594,.102),bone,22,8,face)
for s in [-1,1]:
    gem(badge(.255*s,.09,.19),(.212,.244,.042),ink,12,5,face,u+.33*s*v)
    gem(badge(.25*s,-.384,.109),(.12,.222,.066),bone,7,3,face)
gem(badge(0,-.408,.111),(.119,.242,.067),bone,9,5,face)
gem(badge(0,-.213,.196),(.088,.101,.026),ink,6,4,face)
# Heavy-lidded amber eyes. Radial bands, dark limbus and staggered gleams
# are modeled as part of the iris and read from either encounter side.
for s in [-1,1]:
    group('06 • Orbital folds '+str(s))
    gaze=V((s*.30,1,.038)).normalized()
    p=V((s*2.15,3.45,5.74))
    u,v=frame(gaze)
    def eye(x,z,w=0):return p+u*x*s+v*z+gaze*w
    gem(p,(2.15,2.05,1.25),[night,night,plum,blue,violet,blue,plum,night,night,night,night],22,8,gaze)
    profile(p,gaze,[(.225,1.935,1.874),(.57,1.872,1.789),(.934,1.768,1.697),
            (1.117,1.662,1.546),(1.244,1.559,1.462)], [plum,blue,ink,black,black],28)
    levels=[(1.224,1.55,1.446),(1.347,1.483,1.378),(1.463,1.294,1.211),
            (1.562,1.092,1.026),(1.625,.90,.88),(1.68,.784,.773),(1.74,.6,.61),(1.752,.548,.55)]
    def iris(j,i,point):
        t=sin(tau*i/40)
        if t>0 and t*1.446>1.09+.61*cos(tau*i/40)*s:return black
        light=ramp([lemon,'ffdd3f',gold,'f77610','ba2c1a'],.5+t*.51)
        stripe=mix(light,lemon,.16*(i%2))
        return [rust,light,stripe,mix(stripe,cream,.23),lemon,amber,rust,ink][j]
    shell([[eye(w*cos(tau*i/40)*s-.41*(j/7)**1.3,h*sin(tau*i/40)-.166*j/7,d)
            for i in range(40)] for j,(d,w,h) in enumerate(levels)],iris)
    gem(eye(-.397,-.122,1.716),(.597,.961,.163),
        [wine,ink,black,black,black,black,black,black,black],20,8,gaze)
    gem(eye(-.69,.318,1.868),(.235,.265,.057),bone,12,5,gaze)
    gem(eye(-.272,.112,1.881),(.088,.092,.041),cream,8,4,gaze)
    gem(eye(-.136,-.67,1.842),(.167,.101,.029),amber,9,4,gaze)
    for i in range(3):
        gem(eye(.35+.24*i,-.997+.143*i,1.568),(.083,.119,.037),cream,8,4,gaze)
    group('07 • Swept crests and brows '+str(s))
    for depth,offset,colors in [(1.38,-.21,[ink,black,black,black,night,ink,ink]),(1.375,.062,[plum,blue,violet,blue,blue,deep,lagoon])]:
        rows=[(-1.86,.53,.06),(-1.465,.424,.31),(-.492,.821,.364),(.24,1.27,.49),
              (1.04,1.589,.419),(1.71,1.861,.282),(2.27,2.43,.017)]
        tube([eye(x,z+offset,depth-max(x,0)**2*.136) for x,z,r in rows],[(r,r*.85) for x,z,r in rows],colors,11,gaze)
    tube([eye(x,z,d) for x,z,d in [(-1.67,.602,1.636),(-1.11,.82,1.7),(-.51,1.145,1.71),(.38,1.59,1.765),
           (1.005,1.801,1.641),(1.596,1.973,1.388),(2.206,2.385,.736)]],
           [.024,.096,.123,.188,.139,.084,.017],[blue,deep,lagoon,aqua,aqua,glow,lagoon],8)
    tube([eye(x,z,d) for x,z,d in [(-1.19,-1.21,.961),(-.44,-1.616,.9),(.35,-1.694,.973),(1.32,-1.193,.989),(1.92,-.48,.628),(2.23,.533,.355)]],
           [.035,.164,.218,.235,.19,.037],[night,plum,blue,violet,lavender,violet],10)
    for j,(x,z,r,d) in enumerate([(1.91,-.92,.159,.83),(1.68,-1.24,.102,.783),(1.32,-1.594,.121,.75),
                         (.87,-1.808,.096,.719),(1.69,-1.659,.07,.504),(2.09,-.66,.081,.61)]):
        gem(eye(x,z,d),(r,r*.918,r*.5),glow if j%3==0 else aqua,8,4,gaze)
group('08 • Brass piercing / turquoise stud')
for s in [-1,1]:
    p=V((s*4.53,.734,4.33))
    n=V((s*.36,1,0)).normalized()
    gem(p,(.355,.365,.217),gold,12,6,n)
    gem(p+n*.181,(.246,.249,.123),aqua,10,5,n)
    if s==-1:
        hoop(p+V((-.074,.112,-.81)),n,.637,.875,.139,
            lambda j,i,p:ramp([rust,amber,gold,lemon,cream],.52+.48*sin(j*.58)),26,8)
        gem(p+V((-.084,.117,-1.65)),(.245,.245,.265),lemon,9,5,n)
# Curved grin with a gum ridge, hooked upper mandible and staggered enamel.
group('09 • Hooked mandible / smirk')
for x,z,r in [(0,7.36,.18),(-.357,7.108,.089),(.357,7.108,.089),(0,6.905,.098)]:
    gem(skin(x/5,z,.036),(r,r*1.19,.078),aqua,8,4,F)
m=V((0,3.67,2.67))
def grin(x,z,d):return m+V((x,d-.111*x*x,z+.19*x-.075*x*x))
levels=[(-.39,2.47,1.62),(-.02,2.409,1.564),(.171,2.236,1.382),(.24,2.07,1.245),
        (.38,1.961,1.144),(.456,1.808,.932),(.51,1.355,.661),(.53,.315,.305)]
shell([[grin(w*cos(i*tau/30),h*sin(i*tau/30),d) for i in range(30)] for d,w,h in levels],
      [plum,violet,blue,ink,wine,black,black,black],False)
gem(grin(0,0,.472),(1.491,.833,.081),black,14,6,F)
gem(grin(.29,-.487,.557),(.964,.322,.099),berry,14,6,F,X+H*.18)
gem(grin(.337,-.489,.623),(.719,.233,.108),coral,12,6,F,X+H*.18)
for s in [-1,1]:
    for j in range(3):
        x=(1.548-.498*j)*s
        z=sqrt(1-(x/1.89)**2)
        r=(.226,.241,.192)[j]
        tooth=(.77,.53,.365)[j]
        tube([grin(x,z+.146,.364),grin(x,z+.016,.53),grin(x-.033*s,z-.257,.633),grin(x-.151*s,z-tooth,.69)],
             [r*.72,r,r*.65,.014],['bb643a',peach,bone,cream],8)
        x=(1.335-.525*j)*s
        z=-sqrt(1-(x/1.83)**2)
        tube([grin(x,z-.136,.441),grin(x,z,.553),grin(x*.901,z+[.546,.307,.27][j],.706)],
             [.213,.184,.015],[amber,peach,bone],8)
    # Curled lateral feeding arms fold out from below the cheeks.
    for j in range(5):
        a=s*(.634+j*.092)
        z=3.21-(j%3)*.29
        r=(.12,.105,.072,.164,.088)[j]
        gem(skin(a,z,.026),(r,r*.85,r*.58),[lavender,aqua,glow,aqua,lavender][j],7,4,(sin(a),cos(a),0))
tube([(0,3.823,4.581),(0,4.22,4.207),(.02,4.647,3.992),(.09,4.921,3.633),(.16,5.012,3.28),(.186,4.951,3.048)],
     [(.235,.265),(.535,.531),(.646,.533),(.423,.396),(.203,.208),(.026,.016)],
     [black,ink,'645260','433052',plum,black],12)
tube([(-.183,4.623,4.546),(-.139,5.159,4.114),(-.019,5.319,3.736),(.15,5.194,3.275)],
     [.023,.099,.064,.016],[lavender,'ffe4c1',gold,rust],7)
# Five compact curls complement the three game-driven attack arms. Outer
# curls stay near the waterline so they never telegraph extra lane hits.
def curl(label,controls,turn):
    group('10 • '+label)
    # Wrap the feeding curls around the cheeks and behind the rails at
    # |x|=7 even with the original yaw and downward impact pivot.
    if label.startswith('Spiral'):
        controls=[(x*.914,f-.847-max(0,abs(x)-2.55)*.609,z-.571,r*.87) for x,f,z,r in controls]
    if label=='Riptide':
        controls=[(x*.922,f-.383,z-.101,r*.94) for x,f,z,r in controls]
    route=cat(controls,4)
    pts=[V(q[:3]) for q in route]; count=len(pts)-1
    profile=[];axes=[]
    for i,q in enumerate(route):
        t=(pts[min(count,i+1)]-pts[max(0,i-1)]).normalized()
        u,v=frame(t,F)
        theta=turn+.48*sin(i/count*pi*1.5)
        # Keep the ventral stripe visible at the front of a curling arm.
        a=u*cos(theta)+v*sin(theta); b=u*(-sin(theta))+v*cos(theta)
        axes.append((a,b))
        profile.append([pts[i]+q[3]*(a*cos(j*tau/14)+b*sin(j*tau/14)*.966) for j in range(14)])
    def paint(j,i,p):
        base=[coral,rose,coral,wine,plum,blue,lagoon,violet,blue,plum,deep,aqua,wine,rose][i]
        return mix(base,lavender,.255*sin(j*.64)**6) if 4<=i<=9 else base
    shell(profile,paint)
    prev=None
    for i in range(2,count-1):
        a,b=axes[i];r=route[i][3]
        center=pts[i]+a*(r*.975)
        if i>3 and (prev is None or (center-prev).length>r*.813):
            disc(center,a,.373*r,8,True)
            prev=center
        if i%3==1:
            d=a*(-.11)+b*.972
            gem(pts[i]+d*(r*.961),(r*.137,r*.138,r*.071),aqua,6,3,d)
for s in [-1,1]:
    curl('Spiral / '+str(s),[(1.45*s,2.36,.92,1.274),(2.68*s,3.32,.26,1.045),(3.993*s,3.61,.365,.887),
         (4.918*s,3.431,1.106,.722),(4.991*s,3.346,2.251,.557),(4.331*s,3.203,2.714,.453),
         (3.748*s,3.48,2.288,.271),(3.923*s,3.512,1.816,.164),(4.23*s,3.53,1.949,.029)],s*1.117)
    curl('Reef / '+str(s),[(s*2.23,.51,1.325,1.451),(s*3.488,-.92,.61,1.296),(s*4.812,-1.361,-.467,1.011),
         (s*4.337,-2.15,-2.234,.829),(s*4.926,-2.313,-3.706,.733),(s*5.931,-2.194,-3.934,.511),
         (s*6.428,-2.102,-3.107,.376),(s*6.116,-2.121,-2.536,.174),(s*5.728,-2.079,-2.673,.024)],-s*.66)
curl('Riptide',[(.63,2.38,.451,1.258),(-.75,3.46,-.124,1.197),(-1.937,3.898,-1.318,1.021),
     (-1.769,4.023,-2.953,.848),(-.566,4.541,-3.798,.687),(1.082,4.39,-3.201,.46),
     (1.438,4.45,-2.18,.363),(.806,4.48,-1.697,.181),(.307,4.341,-2.072,.021)],.961)
finish('Kraken')
group('11 • Live arm / instanced lip and cup')
disc((0,0,0),F,.292,9)
finish('KrakenSucker')

bpy.context.view_layer.update()
path=out/'pirate-kraken.glb'
bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_animations=False,
    export_texcoords=False,export_vertex_color='ACTIVE',export_yup=True,
    export_normals=False,export_cameras=False,export_materials='NONE')
(out/'pirate-kraken.glb.gz').write_bytes(gzip.compress(path.read_bytes(),compresslevel=9,mtime=0))
meshes['KrakenSucker'].hide_render=True
meshes['KrakenSucker'].hide_set(True)
scene=bpy.context.scene
scene.world=bpy.data.worlds.new('Tropical lagoon')
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes['Background']
bg.inputs[0].default_value=(.36,.823,.98,1)
scene.view_settings.view_transform='Standard'
bpy.ops.object.select_all(action='DESELECT')
for a in bpy.context.screen.areas:
    if a.type=='VIEW_3D':
        sp=a.spaces.active;sp.shading.color_type='VERTEX'
        sp.shading.light='FLAT'
        sp.region_3d.view_distance=25; sp.region_3d.view_location=(0,0,4)
        sp.region_3d.view_rotation=V((-.25,1,-.1)).to_track_quat('-Z','Y')
        sp.overlay.show_floor=False
bpy.ops.object.camera_add()
cam=bpy.context.object
scene.camera=cam
cam.data.type='ORTHO'
def view(name,direction,center,scale,w,h,render=True):
    cam.location=blender(center)+blender(direction)*54
    cam.rotation_euler=(-blender(direction)).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=scale
    scene.render.resolution_x=w
    scene.render.resolution_y=h
    scene.render.filepath=str(out/(name+'.png'))
    if render:
        bpy.ops.render.render(write_still=True)
scene.render.engine='CYCLES'; scene.cycles.samples=3; scene.cycles.max_bounces=0
scene.cycles.use_denoising=False
scene.render.resolution_percentage=100
view('Captain-Kraken',(.364,1,.088),(.569,0,4.036),20,1120,1080,False)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Captain-Kraken.blend'),compress=True)
if '--render' in args:
    view('Captain-Kraken',(.364,1,.088),(.569,0,4.036),20,1120,1080)
    view('Captain-front',(0,1,0),(.5,0,4.128),20,920,900)
    view('Captain-port',(-.832,1,.103),(.1,0,4.012),20,930,900)
