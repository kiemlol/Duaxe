"""Cinder • Tyrannosaurus / Đảo Khủng Long. Blender 4.3+.
blender -b -t 4 -P models/dino-v1/rex.py -- /tmp/duaxe-dino-rex --render

Hand-shaped ring profiles, layered scutes, enamel, tracked colour bands.
Metres. Tuple co-ordinates are (width, forward, height); Blender's -Y maps
to Three's +Z. Five pivot-centred meshes, no textures or linked libraries.
GLB export precedes the preview rig. In the blend, select mesh parts by
their vertex groups. Scrub 1–49 to see the step and bite demonstration.
"""
import bpy, gzip, sys
from pathlib import Path
from math import sin, cos, pi, tau, exp, sqrt, copysign
from mathutils import Vector as V, Quaternion
from random import Random
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
out=Path(args[0]) if args and not args[0].startswith('--') else Path(__file__).parent
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
rng=Random(2089)
rand=rng.uniform
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
def xyz(p): return p if isinstance(p,V) else V((p[0],-p[1],p[2]))
def dye(c): return V(tuple(int(c[i:i+2],16)/255 for i in (0,2,4))) if isinstance(c,str) else V(c)
def mix(c,d,t): return dye(c).lerp(dye(d),min(1.,max(0.,t)))
def signed(x,e):return copysign(abs(x)**e,x)
def ease(x):
    t=max(0,min(1,x))
    return t*t*(3-2*t)
def palette(c,i): return c[i] if isinstance(c,list) else c

ink='211935'; plum='4D213C'; noir='301F33'; burgundy='762738'
rust='B44229'; copper='E4652F'; red='C94423'; coral='FA8334'
ochre='F9A64F'; dune='FBD594'; ocher='AC653C'
pink='EC6973'; gum='A93447'; berry='6C203F'; gorge='401832'
bone='FFF1BD'; pearl='FFF9E5'; pearlShade='D2A670'; horn='412A32'
mat=bpy.data.materials.new('Cinder • hand-painted hide & enamel')
mat.use_nodes=True;mat.use_backface_culling=False
nt=mat.node_tree
shader=nt.nodes['Principled BSDF']
shader.inputs['Roughness'].default_value=.69
shader.inputs['Specular IOR Level'].default_value=.245
paint=nt.nodes.new('ShaderNodeVertexColor');paint.layer_name='Hide'
nt.links.new(paint.outputs['Color'],shader.inputs['Base Color'])
assets={}
def begin():
    global vs,fs,cs,sections
    vs=[];fs=[];cs=[];sections=[]
def group(name):sections.append((name,len(vs)))
def finish(name):
    me=bpy.data.meshes.new(name)
    me.from_pydata(vs,[],fs);me.update()
    attr=me.color_attributes.new(name='Hide',type='BYTE_COLOR',domain='POINT')
    for a,c in zip(attr.data,cs):a.color_srgb=(*c,1)
    me.color_attributes.active_color=attr
    for f in me.polygons:f.use_smooth=True
    me.materials.append(mat)
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    for (g,start),(_,end) in zip(sections,sections[1:]+[('',len(vs))]):
        if end>start:ob.vertex_groups.new(name=g).add(list(range(start,end)),1,'REPLACE')
    assets[name]=ob
    print(name, 'verts',len(vs),'tris',sum(len(f)-2 for f in fs))
    begin()

def shell(rings,colour,seal=True):
    # ring normals point in the direction of travel
    n=len(rings[0]); first=len(vs)
    for j,row in enumerate(rings):
        for i,p in enumerate(row):
            vs.append(p)
            cs.append(dye(colour(j,i,p) if callable(colour) else palette(colour,j)))
            if j:
                m=first+j*n
                a=m+i;b=m+(i+1)%n
                fs.append((a-n,b-n,b,a))
    if seal:
        fs.append(tuple(reversed(range(first,first+n))))
        fs.append(tuple(range(len(vs)-n,len(vs))))
def frame(axis,prefer=X):
    a=axis.normalized()
    if abs(a.dot(prefer))>.94:prefer=Y if abs(a.dot(Y))<.94 else Z
    u=(prefer-a*prefer.dot(a)).normalized()
    return u,a.cross(u)
def tube(path,radii,c,n=9,prefer=X):
    path=[xyz(p) for p in path];rings=[]
    for i,p in enumerate(path):
        tangent=path[min(i+1,len(path)-1)]-path[max(0,i-1)]
        u,v=frame(tangent,prefer)
        prefer=u
        r=palette(radii,i)
        w,h=(r,r) if isinstance(r,(int,float)) else r
        rings.append([p+u*(w*cos(t*tau/n))+v*(h*sin(t*tau/n)) for t in range(n)])
    shell(rings,c)
def gem(p,dim,c,n=10,m=6,axis=None):
    p=xyz(p);w,h,d=dim
    a=axis.normalized() if axis is not None else Z
    u,v=frame(a)
    rings=[]
    for j in range(m+1):
        t=(j/m-.5)*3.075
        rings.append([p+a*(d*sin(t))+(u*(w*cos(i*tau/n))+v*(h*sin(i*tau/n)))*cos(t) for i in range(n)])
    shell(rings,c)
def line(p,q,rad,c):
    p,q=xyz(p),xyz(q)
    gem((p+q)*.5,(rad,rad,(p-q).length*.56),c,8,5,q-p)
def surface(rows,n,paint,rough=.008):
    # f, width, bottom, top, superellipse exponent, cheek flare
    rings=[]
    for j,(f,w,lo,hi,e,flare) in enumerate(rows):
        ring=[]
        for i in range(n):
            a=i*tau/n;cs=cos(a);sn=sin(a)
            amount=1+rough*(.34*sin(7*a+f)+.66*cos(4*f-3*a))
            p=xyz((w*signed(cs,e)*(1+flare*sn)*amount,f,
                   (lo+hi)/2+(hi-lo)*.5*signed(sn,e)*amount))
            ring.append(p)
        rings.append(ring)
    shell(rings,lambda j,i,p:paint(rows[j][0],sin(i*tau/n),p)*rand(.966,1.026))
    return rings
def stripe(f,h,l):
    centre=f*.92+.49*sin(4*h+f*1.3)+.13*sin(7*h-f)
    s=cos(centre*l)
    return ease((s-.26+.62*h)*2.2)*ease((h+.48+.17*cos(7*f))*2.6)
def hide(f,h,p):
    base=mix(copper,'A4382C',.17+.74*h)
    base=mix(base,plum,stripe(f,h,6.1)*.85)
    base=mix(base,dune,ease((-h-.33)*4.4))
    return mix(base,'FFC469',ease((-h-.76)*4.3)*.48)
def crown(f,h,p):
    clay=mix('EF702F','A13529',ease((h+.3)*.8))
    band=ease((cos(5.15*f+2.5*h)-.42)*3)*ease((h-.05)*2.55)
    clay=mix(clay,plum,band*.86)
    clay=mix(clay,'FBA64A',ease((-h-.35)*2.15))
    return mix(clay,'BB4D31',ease((-h-.8)*6))
def sample(rows,t):
    for a,b in zip(rows,rows[1:]):
        if t<=b[0]:
            return [x+(y-x)*max(0,(t-a[0])/(b[0]-a[0])) for x,y in zip(a,b)]
    return rows[-1]
def subdiv(rows,steps):
    return [sample(rows,a[0]+(b[0]-a[0])*i/steps)
            for a,b in zip(rows,rows[1:]) for i in range(steps)]+[rows[-1]]
def top(rows,t):return sample(rows,t)[3]
def plate(rows,f,a,r,c):
    # Fit a flat sculpted scute to the local supporting skin.
    def point(t,b):
        t,w,lo,hi,e,fl=sample(rows,t)
        return xyz((w*signed(cos(b),e)*(1+fl*sin(b)),t,(lo+hi)*.5+(hi-lo)*.5*signed(sin(b),e)))
    p=point(f,a)
    u=(point(f+.02,a)-point(f-.02,a)).normalized()
    v=(point(f,a+.025)-point(f,a-.025)).normalized()
    normal=v.cross(u).normalized()
    point0=p+normal*.001
    n=6
    rings=[[point0+normal*(height*r)+(u*cos(tau*k/n+r)*1.16+v*sin(tau*k/n+r)*.86)*(size*r)
            for k in range(n)] for size,height in [(.82,-.33),(1,.01),(.61,.34)]]
    shell(rings,[dye(c)*.74,dye(c),mix(c,ochre,.27)])
def dorsal(rows,points):
    for i,t in enumerate(points):
        z=top(rows,t);s=.3+.12*cos(t*2)
        tube([(0,t,z-.18),(0,t-.03,z+.076),(0,t-.13,z+s*.65),(0,t-.19,z+s*.82)],
             [(.186,.25),(.148,.21),(.076,.092),(.01,.012)],[rust,burgundy,plum,noir],8)
def two_stripes(x,f,z,size=1):
    for k in range(2):
        tube([(x,f+.21*k,z+.13),(x,f+.07+.21*k,z-.015),(x,f+.14+.21*k,z-.27)],
             [.029*size,.043*size,.009*size],['9D482D','FFD693','85402C'],6)
begin()
# Masses are continuous lofted profiles, not a row of balls.
group('Thorax • hindquarters to the nape')
body=[(-3.32,.27,.02,.61,1,0),(-3.06,.88,-.48,1.25,.96,.05),
      (-2.46,1.25,-.92,1.72,1,.04),(-1.66,1.60,-1.41,2.12,1,-.04),
      (-.77,1.72,-1.70,2.27,.92,-.03),(.2,1.68,-1.77,2.33,.96,-.04),
      (1.08,1.59,-1.67,2.36,.94,-.08),(1.72,1.47,-1.33,2.46,.91,-.08),
      (2.21,1.43,-.74,2.78,.89,-.01),(2.66,1.28,-.05,2.99,.92,.08),
      (3.03,1.20,.53,3.14,.94,.07),(3.33,1.1,.96,3.11,.98,.05),
      (3.55,.77,1.39,2.83,.97,0),(3.74,.13,1.76,2.51,1,0)]
surface(subdiv(body,4),34,hide)
group('Dorsal osteoderms • lateral rosettes')
dorsal(body,[-2.58,-2.16,-1.73,-1.27,-.79,-.31,.15,.59,1.03,1.46,1.91])
for s in [-1,1]:
    for k in range(26):
        f=rand(-2.3,2.65);a=rand(-.31,.98)
        plate(body,f,pi-a if s<0 else a,rand(.055,.136),rng.choice([red,coral,'A53E2C','FF9B49']))
    group(('L' if s<0 else 'R')+' • cheek-to-shoulder tendon')
    tube([(s*1.03,3.21,2.57),(s*1.15,2.94,2.12),(s*1.22,2.61,1.74),
          (s*1.29,2.19,1.24),(s*1.31,1.80,.74),(s*1.4,1.41,.44)],
         [.15,.23,.24,.23,.24,.12],[rust,red,copper,copper,red,rust],10)
    group(('L' if s<0 else 'R')+' • chest & two-fingered hand')
    tube([(s*1.21,1.34,.84),(s*1.35,1.69,.53),(s*1.47,1.99,.16),
          (s*1.53,2.36,-.42),(s*1.60,2.62,-.59),(s*1.66,2.94,-.48),
          (s*1.72,3.34,-.19),(s*1.74,3.57,-.16),(s*1.74,3.69,-.20)],
         [.18,.45,.416,.29,.235,.274,.175,.193,.133],
         [rust,rust,red,copper,burgundy,red,coral,copper,red],12)
    for i in [-1,1]:
        x=s*(1.75+.104*i);f=3.66-.022*i
        tube([(x,f-.13,-.17),(x,f+.042,-.2),(x+s*.063,f+.167,-.298),(x+s*.079,f+.238,-.356)],
             [.11,.106,.09,.08],[copper,ochre,red,rust],7)
        tube([(x+s*.072,f+.18,-.31),(x+s*.086,f+.319,-.36),(x+s*.076,f+.414,-.49),(x+s*.06,f+.447,-.62)],
             [.092,.089,.064,.008],[horn,pearlShade,bone,pearl],7)
finish('RexTorso')
# Skull sections: wide temporal vault, two cheek tapers, deep maxilla, broad premaxilla.
group('Cranium • orbital and maxillary contours')
skull=[(-1.432,.30,.16,1.42,.88,0),(-1.242,1.02,.018,1.88,.89,.03),
       (-.80,1.38,-.185,2.28,.84,.04),(-.35,1.56,-.073,2.39,.78,.045),
       (.14,1.63,-.16,2.42,.81,.025),(.51,1.67,-.21,2.36,.84,.035),
       (.90,1.58,-.13,2.29,.77,.024),(1.22,1.43,-.036,2.12,.72,-.008),
       (1.51,1.33,.047,1.91,.68,-.105),(1.87,1.35,.032,1.76,.64,-.137),
       (2.24,1.38,-.016,1.60,.63,-.139),(2.69,1.34,-.058,1.52,.62,-.121),
       (3.11,1.29,-.087,1.52,.66,-.09),(3.51,1.18,-.044,1.49,.71,-.037),
       (3.77,1.04,.011,1.41,.73,.009),(3.93,.79,.094,1.26,.77,.02),
       (4.04,.44,.22,1.14,.85,.02),(4.082,.08,.43,.98,.92,0)]
surface(subdiv(skull,3),34,crown,.006)
group('Brow mask • forward-set amber eyes')
for s in [-1,1]:
    # Tilt the iris toward the pursuit camera; cornea plane faces forward and outward.
    normal=V((s*.57,-.821,.018)).normalized()
    u,v=frame(normal)
    center=xyz((s*1.34,1.39,1.805))
    # The supraorbital mass joins the brows to the top of the skull.
    # Its swept-back roof is continuous at both the temple and the midline.
    tube([(s*.855,-.23,1.77),(s*1.043,.17,1.945),
          (s*1.155,.648,2.035),(s*1.159,.986,2.113),
          (s*1.127,1.29,2.121),(s*1.006,1.506,2.042),
          (s*.803,1.75,1.866),(s*.601,1.913,1.711)],
         [(.352,.26),(.58,.49),(.565,.587),(.568,.611),(.517,.452),
          (.483,.302),(.393,.19),(.169,.089)],
         [rust,rust,red,copper,copper,red,rust,rust],15)
    tube([(s*.802,1.701,1.837),(s*1.022,1.567,2.104),
          (s*1.319,1.36,2.269),(s*1.41,1.082,2.313),
          (s*1.421,.83,2.278),(s*1.363,.49,2.041)],
          [.112,.228,.273,.318,.277,.211],
          [rust,copper,red,copper,copper,red],11)
    gem(center-normal*.036,(.539,.526,.30),plum,16,9,normal)
    gem(center+normal*.052,(.448,.399,.29),'2A1422',16,8,normal)
    gem(center+normal*.182,(.344,.331,.222),'FF9E04',18,9,normal)
    gem(center+normal*.286,(.295,.28,.154),'FFD336',18,9,normal)
    gem(center+normal*.365,(.195,.211,.096),ink,16,8,normal)
    gem(center+normal*.444+v*.081-u*.05,(.057,.068,.029),pearl,8,5,normal)
    gem(center+normal*.422-v*.052+u*.086,(.024,.021,.024),'FFC662',6,4,normal)
    # Deep orbital hood and its thin sun-catching leading edge.
    arc=[(s*.82,1.93,1.86),(s*1.073,1.84,2.08),(s*1.33,1.668,2.29),
         (s*1.53,1.346,2.447),(s*1.624,1.015,2.53),(s*1.633,.614,2.36),
         (s*1.523,.219,2.07)]
    tube(arc,[.085,.167,.225,.255,.24,.216,.10],[red,copper,coral,coral,copper,rust,burgundy],11)
    tube([(s*1.349,1.39,2.28),(s*1.372,1.127,2.517),
          (s*1.404,.883,2.66),(s*1.401,.651,2.74)],
         [.215,.236,.144,.012],[red,rust,burgundy,noir],9)
    tube([(s*1.21,1.83,1.45),(s*1.47,1.61,1.388),(s*1.65,1.28,1.41),
          (s*1.7,.977,1.57),(s*1.725,.658,1.85)],
         [.053,.136,.161,.143,.054],[copper,ochre,coral,rust,burgundy],9)
    # Swept cheek and a dark recessed channel behind the orbit.
    tube([(s*1.667,.985,2.02),(s*1.716,.673,1.644),(s*1.707,.604,1.137),
          (s*1.697,.487,.75),(s*1.665,.208,.43)],
         [.085,.154,.143,.097,.066],[rust,burgundy,plum,burgundy,rust],8)
    tube([(s*1.296,1.80,1.021),(s*1.411,1.49,1.115),(s*1.54,1.05,1.03),
          (s*1.649,.68,.79),(s*1.634,.33,.462),(s*1.502,-.15,.256)],
         [.078,.132,.18,.19,.15,.057],[copper,copper,coral,copper,copper,rust],10)
    tube([(s*1.17,2.87,1.113),(s*1.235,2.664,1.17),(s*1.21,2.30,1.294),
          (s*1.176,1.977,1.324),(s*1.33,1.63,1.26)],
         [.032,.106,.121,.125,.045],[rust,burgundy,burgundy,rust,copper],9)
group('Nape • overlapping jaw muscles')
for s in [-1,1]:
    tube([(s*.647,-1.405,.785),(s*.849,-1.005,.856),
          (s*1.047,-.612,.681),(s*1.188,-.373,.48),(s*1.313,-.053,.308)],
         [(.187,.196),(.387,.874),(.422,1.061),(.382,.818),(.231,.508)],
         [red,rust,copper,rust,red],13)
group('Snout • nares, lateral sensory pits and scales')
for s in [-1,1]:
    normal=V((s*.664,-.688,.289)).normalized()
    p=xyz((s*.873,3.758,1.023))
    gem(p,(.261,.236,.102),coral,12,7,normal)
    gem(p+normal*.067,(.222,.19,.089),burgundy,12,6,normal)
    gem(p+normal*.102,(.177,.119,.07),noir,12,6,normal)
    for k in range(7):
        f=1.33+.354*k
        a=-.21+.03*sin(4.1*k)
        plate(skull,f,a if s>0 else pi-a, .078+.016*sin(1.75*k),'8D3227')
    for k in range(57):
        f=rand(-.75,3.84);a=rand(.09,1.46)
        if .54<f<1.93 and a<1.09:continue
        plate(skull,f,pi-a if s<0 else a,rand(.042,.114),rng.choice([red,coral,'B5452C','F08132',copper]))
    for k in range(8):
        a=-.58+.345*k
        f=-.215+.053*sin(k)
        plate(skull,f,pi-a if s<0 else a,.161,'A63824')
    # Rounded boss below the back of the eye.
    gem((s*1.482,.263,.46),(.256,.482,.598),rust,12,7)
    for i in range(4):
        gem((s*1.72,.161+.102*i,.516+.081*i),(.037,.064,.075),coral,7,4)
# Maxillary gum scallops and an inner corrugated palate.
group('Upper arcade • roots and 24 curved enamel teeth')
gem((0,2.183,-.048),(1.256,1.773,.165),gorge,18,7)
for i in range(6):
    f=1.026+.411*i
    w=.98-.04*i
    tube([(-w,f,-.117),(-.5*w,f+.06,-.149),(0,f+.093,-.17),
          (.5*w,f+.06,-.149),(w,f,-.117)],[.019,.057,.05,.057,.018],berry,6)
def tooth(x,f,h,width,length,sign):
    tube([(x,f,h-.093*sign),(x*.999,f+.029,h+.052*sign),
          (x*.987,f+.036,h+.42*length*sign),(x*.962,f+.005,h+.74*length*sign),
          (x*.932,f-.071,h+length*sign)],
         [(width*.75,width*.80),(width,width*.89),(width*.83,width*.71),(width*.45,width*.38),(.009,.011)],
         [berry,pearlShade,bone,pearl,pearl],8)
tube([(-.42,3.823,.107),(-.247,3.873,.082),(0,3.89,.064),
      (.247,3.873,.082),(.42,3.823,.107)], [.111,.139,.148,.139,.111],gum,9)
tube([(-.5,3.798,.187),(-.218,3.897,.196),(0,3.918,.204),
      (.218,3.897,.196),(.5,3.798,.187)],[.074,.12,.123,.12,.074],ochre,9)
for s in [-1,1]:
    row=[(.63,1.365,.367),(.984,1.32,.516),(1.34,1.251,.57),(1.695,1.249,.566),
         (2.055,1.28,.608),(2.418,1.26,.545),(2.77,1.215,.653),
         (3.093,1.174,.59),(3.388,1.052,.503),(3.62,.873,.583),(3.783,.587,.51),(3.873,.185,.548)]
    tube([(s*x,f,sample(skull,f)[2]+.014) for f,x,_ in row],
         [.084]+[.143]*10+[.174],gum,9)
    tube([(s*x*1.047,f,sample(skull,f)[2]+.119) for f,x,_ in row],
         [.048]+[.107]*10+[.113],['BA4A2A']+[ochre]*11,8)
    for i,(f,x,l) in enumerate(row):
        tooth(s*x,f,sample(skull,f)[2]-.053,.148 if i<9 else .141,l,-1)
finish('RexHead')
group('Dentary • hinge to chin')
jaw=[(-.28,.20,-.61,-.12,.88,.01),(-.064,.90,-.69,.06,.86,.12),
     (.246,1.252,-.75,.016,.83,.09),(.63,1.322,-.79,-.066,.87,.07),
     (1.04,1.26,-.74,-.096,.81,.08),(1.56,1.153,-.673,-.11,.82,.1),
     (2.02,1.144,-.754,-.139,.78,.09),(2.51,1.184,-.858,-.168,.76,.056),
     (2.976,1.122,-.994,-.173,.8,.078),(3.38,.977,-1.022,-.142,.79,.05),
     (3.678,.776,-.961,-.13,.82,.014),(3.859,.458,-.804,-.21,.76,0),
     (3.918,.073,-.66,-.354,1,0)]
def chin(f,h,p):return mix(dune,'CD562B',ease((h+.66)*1.83))
surface(subdiv(jaw,3),26,chin)
group('Tongue • midline, forked highlights, throat')
gem((0,2.10,-.223),(1.076,1.611,.237),berry,16,7)
gem((0,1.48,-.145),(.863,1.21,.244),gum,15,7)
tongue=[(.46,.14,-.19,.113,1,0),(.9,.638,-.19,.132,.82,0),
        (1.42,.786,-.22,.154,.91,0),(1.95,.827,-.189,.148,.90,0),
        (2.61,.772,-.20,.117,.88,0),(3.115,.557,-.16,.081,.87,0),
        (3.415,.126,-.13,.009,.91,0)]
surface(subdiv(tongue,2),18,lambda f,h,p: mix('AA2841','F7606D',h))
tube([(0,.86,.13),(0,1.49,.161),(0,2.11,.15),(0,2.71,.109),(0,3.06,.08)],
     [.022,.033,.04,.031,.012],gum,6)
group('Lower arcade • recessed teeth and gape tendons')
for s in [-1,1]:
    row=[(.85,1.057),(1.19,1.016),(1.509,.999),(1.837,1.017),(2.186,1.031),
         (2.568,1.017),(2.929,.974),(3.233,.899),(3.483,.696),(3.616,.461),(3.691,.177)]
    tube([(s*x,f,sample(jaw,f)[3]-.04) for f,x in row],[.08]+[.114]*10,gum,8)
    for i,(f,x) in enumerate(row):tooth(s*x,f,sample(jaw,f)[3]-.02,.113,.37+.04*sin(i*3),1)
    # Temple folds blend into both halves throughout the jaw cycle.
    gem((s*1.113,.261,-.25),(.203,.36,.406),copper,12,7)
    tube([(s*.85,.041,-.33),(s*1.014,.256,-.161),(s*1.132,.535,-.041),(s*1.114,.762,-.122)],
         [.11,.188,.14,.05],[berry,gum,gum,berry],7)
    for i in range(8):
        a=-.09+.087*sin(.96*i);f=.872+i*.321
        plate(jaw,f,a if s>0 else pi-a,.066,'A83924')
    for f in [2.32,2.65,2.98,3.32]:
        for h in [-.58,-.84]:
            plate(jaw,f,h if s>0 else pi-h,.087,'FA9634')
finish('RexJaw')
group('Femur • gluteus and knee')
# Hand-drawn S curve from the hip through the knee and hock to the ankle.
tube([(0,-.07,.91),(0,.014,.78),(0,.13,.49),(0,.205,.10),
      (0,.248,-.44),(0,.334,-.85),(0,.54,-1.254),(0,.676,-1.534),
      (0,.72,-1.722),(0,.665,-1.88)],
     [(.23,.34),(.628,.772),(.861,1.053),(.937,1.232),(.961,1.294),(.863,1.17),
      (.751,.954),(.663,.782),(.602,.523),(.423,.348)],
     ['8D2B2B',rust,red,copper,copper,red,red,coral,copper,rust],19)
for s in [-1,1]:
    for j in range(3):
        x=.82-.11*j; y=-.52+.36*j
        tube([(s*(x-.12),y-.27,.419-.23*j),(s*(x+.081+.088*j),y,.04-.23*j),
              (s*(.977-.033*j),y+.337,-.36-.23*j),(s*(.89-.055*j),y+.46,-.832-.24*j)],
             [.017,.092,.063,.009],[rust,burgundy,burgundy,rust],7)
    for j in range(9):
        f=.603+j*.063;z=-.215-.078*j
        x=.904-.014*j
        gem((s*x,f,z),(.049,.094,.084),coral if j%3 else rust,6,4)
group('Tibia • gastrocnemius and Achilles')
tube([(0,1.007,-1.40),(0,.758,-1.611),(0,.459,-1.856),
      (0,.114,-2.108),(0,-.273,-2.418),(0,-.51,-2.632),(0,-.672,-2.844),
      (0,-.689,-2.992),(0,-.633,-3.121),(0,-.532,-3.341),
      (0,-.417,-3.636),(0,-.285,-3.857),(0,-.195,-4.021)],
     [(.40,.34),(.62,.543),(.636,.638),(.606,.646),(.508,.569),(.435,.452),
      (.407,.385),(.401,.393),(.335,.37),(.308,.331),(.313,.306),(.363,.34),(.404,.311)],
     [copper,copper,red,rust,red,copper,rust,burgundy,rust,red,coral,copper,rust],14)
for s in [-1,1]:
    tube([(s*.457,.745,-1.766),(s*.538,.315,-1.976),(s*.471,-.319,-2.45),(s*.352,-.667,-2.901)],
         [.103,.219,.147,.056],[rust,copper,coral,rust],9)
    tube([(s*.23,-.812,-2.924),(s*.255,-.75,-3.19),(s*.214,-.579,-3.619),(s*.201,-.401,-3.93)],
         [.072,.084,.046,.046],[burgundy,red,ochre,rust],7)
for i in range(5):
    f=-.325+.071*i;z=-3.16-i*.16
    tube([(-.284,f-.1,z+.056),(-.179,f,z),(0,f+.046,z-.03),
          (.179,f,z),(.284,f-.1,z+.056)],[.025,.055,.064,.055,.025],[red,copper,ochre,copper,red],7)
group('Feet • weight-bearing pads, scutes & horn sheaths')
gem((0,-.238,-4.062),(.48,.564,.265),rust,11,6)
for i in [-1,0,1]:
    x=.47*i;f=1.22-.163*abs(i)
    tube([(0,-.427,-4.076),(.23*i,-.041,-4.018),(.343*i,.377,-4.031),
          (.423*i,.741,-4.075),(x,f,-4.106),(x*1.041,f+.12,-4.156)],
         [.135,(.279,.238),(.241,.216),(.246,.245),(.223,.222),(.133,.126)],
         [rust,rust,red,copper,coral,rust],11)
    for k in range(4):
        y=.144+k*.245
        gem((i*(.295+.054*k),y,-3.84-.012*k),(.204,.134,.081),ochre if k%2 else coral,8,4)
    tube([(x*.99,f-.104,-4.076),(x*1.022,f+.037,-4.034),
          (x*1.095,f+.185,-4.068),(x*1.19,f+.307,-4.146),(x*1.245,f+.395,-4.293)],
         [(.151,.173),(.189,.195),(.142,.151),(.085,.085),(.012,.013)],
         [horn,'895949',pearlShade,bone,pearl],9)
    gem((.381*i,.44,-4.253),(.231,.594,.114),burgundy,9,5)
finish('RexLeg')
group('Counterweight • articulated at base')
tail=[(-8.777,.014,1.156,1.186,.95,0),(-8.344,.081,1.056,1.219,.91,0),
      (-7.736,.15,1.017,1.348,.96,.06),(-6.955,.265,1.024,1.552,.96,.057),
      (-6.12,.36,.855,1.64,1,.12),(-5.36,.465,.523,1.52,1,.127),
      (-4.66,.55,.235,1.446,.94,.081),(-3.95,.625,-.095,1.35,1,.05),
      (-3.1,.752,-.44,1.209,.97,.05),(-2.26,.932,-.711,1.184,.91,.022),
      (-1.2,1.091,-1.008,1.225,1,0),(-.36,1.21,-1.20,1.248,.98,0),
      (.112,1.23,-1.205,1.241,.98,0)]
surface(subdiv(tail,5),20,hide)
for i in range(14):
    t=-.30-i*.474
    z=top(tail,t)
    size=.271*(1-i/18)
    tube([(0,t,z-.08),(0,t-.06,z+.03),(0,t-.15,z+size)],
         [size*.69,size*.485,.008],[red,burgundy,plum],7)
for s in [-1,1]:
    for k in range(23):
        f=-.245-.268*k
        a=.147+.18*cos(.73*k)
        plate(tail,f,pi-a if s<0 else a,.121-.0039*k,'FFAA45' if k%4 else red)
finish('RexTail')
bpy.context.view_layer.update()
path=out/'dino-rex.glb'
bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',
    export_animations=False,export_texcoords=False,export_vertex_color='ACTIVE',
    export_yup=True,export_normals=True,export_cameras=False)
(out/'dino-rex.glb.gz').write_bytes(gzip.compress(path.read_bytes(),compresslevel=9,mtime=0))

# Assemble after export so that authored vertex positions use the game's local
# pivot. Preview uses the same transform order and the same hinges as wildlife.js.
from mathutils import Euler
scene=bpy.context.scene
scene.render.fps=24;scene.frame_start=1;scene.frame_end=49
torso=assets['RexTorso'];head=assets['RexHead'];jaw=assets['RexJaw']
head.parent=torso;jaw.parent=head;assets['RexTail'].parent=torso
leg0=assets['RexLeg'];leg1=leg0.copy();bpy.context.collection.objects.link(leg1)
leg1.name='RexLeg • mirrored gait'
legs=[leg0,leg1]
def pose(o,loc,turn,fr):
    o.location=xyz(loc);o.rotation_mode='QUATERNION'
    # Intrinsic Three XYZ maps to local Blender X, Z, -Y.
    o.rotation_quaternion=Quaternion(X,turn[0])@Quaternion(Z,turn[1])@Quaternion(-Y,turn[2])
    o.keyframe_insert(data_path='location',frame=fr)
    o.keyframe_insert(data_path='rotation_quaternion',frame=fr)
for fr in range(1,50):
    t=(fr-1)/24
    phase=t*11.7
    u=t-1.284
    snap=ease((u+.29)/.33)*(1-ease((u-.04)/.57))
    pose(torso,(.19*sin(phase),0,4.44+.24*cos(phase*2)-.81*snap),
         (.05*sin(phase*2)+.25*snap,.056*sin(phase),.043*cos(phase)),fr)
    pose(head,(0,2.54+snap*.9,2.04+.23*sin(phase)),(.14+snap*.26+.095*cos(phase*2),.137*sin(phase*.55),0),fr)
    pose(jaw,(0,0,0),(.22+.21*sin(phase*.83)+.63*ease((u+.85)/.48)*(1-ease((u+.18)/.235)),0,0),fr)
    pose(assets['RexTail'],(0,-2.18,.14),(.05*cos(phase),sin(phase)*.35,0),fr)
    for j,leg in enumerate(legs):
        q=phase+j*pi
        pose(leg,([-1,1][j]*1.44,0,4.33+.79*max(0,cos(q))),(.49*sin(q),0,0),fr)
scene.frame_set(23)
scene.world=bpy.data.worlds.new('Coastal twilight')
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.76,.855,1,1);bg.inputs[1].default_value=.925
bpy.ops.object.light_add(type='SUN',location=(0,0,24))
sun=bpy.context.object;sun.data.energy=2.01;sun.data.angle=.20
sun.rotation_euler=V((-10,6,-13)).to_track_quat('-Z','Y').to_euler()
sun.data.color=(1,.875,.762)
bpy.ops.object.light_add(type='AREA',location=(-8,2,13))
rim=bpy.context.object;rim.data.energy=1170;rim.data.shape='DISK';rim.data.size=6
rim.rotation_euler=(V((0,0,5))-rim.location).to_track_quat('-Z','Y').to_euler()
rim.data.color=(1,.59,.33)
scene.view_settings.view_transform='Standard'
for sp in [a.spaces.active for a in bpy.context.screen.areas if a.type=='VIEW_3D']:
    sp.shading.color_type='VERTEX';sp.region_3d.view_distance=20
    sp.region_3d.view_location=(0,1.56,4.1);sp.overlay.show_floor=False
bpy.ops.object.select_all(action='DESELECT')
for fr,tag in [(1,'Stride'),(22,'Threat display'),(32,'Bite'),(44,'Recover')]:scene.timeline_markers.new(tag,frame=fr)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'rex.blend'),compress=True)
if '--render' in args:
    scene.render.engine='CYCLES';scene.cycles.samples=4 if '--draft' in args else 12
    scene.cycles.max_bounces=2;scene.cycles.use_denoising=False
    scene.render.resolution_percentage=55 if '--draft' in args else 100
    bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam
    cam.data.type='ORTHO'
    bpy.ops.mesh.primitive_plane_add(size=500,location=(0,0,-.12))
    floor=bpy.context.object
    clay=bpy.data.materials.new('Glacial ash • studio')
    clay.diffuse_color=(.398,.528,.535,1);floor.data.materials.append(clay)
    def render(label,fr,direction,width,height,margin,objects=None):
        scene.frame_set(fr);bpy.context.view_layer.update()
        pts=[o.matrix_world@V(p) for o in (objects or [*assets.values(),leg1]) for p in o.bound_box]
        pts=[o.matrix_world@v.co for o in (objects or [*assets.values(),leg1]) for v in o.data.vertices]
        r=cam.rotation_euler=(-V(direction)).to_track_quat('-Z','Y').to_euler()
        mat=r.to_matrix(); inv=mat.inverted()
        pts=[inv@p for p in pts]
        lo=V(min(p[k] for p in pts) for k in range(3)); hi=V(max(p[k] for p in pts) for k in range(3))
        cam.location=mat@((lo+hi)*.5+Z*58)
        cam.data.ortho_scale=max(hi.x-lo.x,(hi.y-lo.y)*width/height)*margin
        scene.render.resolution_x=width;scene.render.resolution_y=height
        scene.render.filepath=str(out/(label+'.png'))
        bpy.ops.render.render(write_still=True)
    render('Rex-hero',23,(1,-.72,.21),1480,916,1.115)
    render('Rex-face',24,(.51,-1,.12),1070,980,1.19,[head,jaw])
    render('Rex-profile',5,(1,.046,.099),1500,842,1.14)
    if '--draft' in args:
        render('Rex-closed',32,(.62,-1,.069),1070,930,1.22,[head,jaw])
        render('Rex-mirror',22,(.24,-1,-.001),1200,820,1.12)
