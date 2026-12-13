"""Mỹ Khê • working boats. Blender 4.3 or later; no linked libraries or textures.

    blender -b -t 4 -P boats.py -- /tmp/danang-v4-boats --render

Dimensions in metres. Local modelling axes: X bow, Y port, Z height above
the sea. Basis is baked at export: Three.js +Z bow, +X port, Y=0 waterline.
One double-sided, vertex-painted mesh per vessel. In the .blend use the
named vertex groups to select fittings; display lineup is not in the GLB.
"""
import bpy, sys, gzip
from pathlib import Path
from mathutils import Vector as V
from math import cos, sin, pi, tau, sqrt

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
out = Path(args[0]) if args and not args[0].startswith('--') else Path(__file__).parent
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
X,Y,Z = (V(v) for v in ((1,0,0),(0,1,0),(0,0,1)))
cream, amber, red, orange = 'FFF1CC','FFC452','D82421','FB6B32'
navy, blue, sky, cyan = '10385E','0868B8','39B1FB','68E4F3'
ocean, green, mint = '0E595C','008E83','66D3AB'
ink, rubber, wood, honey, rope = '132B39','253442','98502B','D6843F','FCD48A'
sides = (-1,1)
assets = []
material = bpy.data.materials.new('Sơn tàu • marine enamel and teak')
material.use_nodes = True
nodes = material.node_tree.nodes
pigment = nodes.new('ShaderNodeVertexColor')
pigment.layer_name = 'Sơn'
shader = nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value = .71
shader.inputs['Specular IOR Level'].default_value = .26
material.node_tree.links.new(pigment.outputs['Color'],shader.inputs['Base Color'])
material.use_backface_culling = False

def line(a,b,n):
    return [a+(b-a)*i/(n-1) for i in range(n)]

def tint(color,f=1):
    if isinstance(color,str):
        color = tuple(int(color[i:i+2],16)/255 for i in (0,2,4))
    return tuple(min(1,x*f) for x in color)

def begin():
    global vertices,faces,colors,parts,smooth
    vertices,faces,colors,parts,smooth = [],[],[],[],[]

def part(label):
    parts.append((label,len(vertices)))

def mesh(points,polys,color,soft=False):
    start = len(vertices)
    vertices.extend(V((y,-x,z)) for x,y,z in points)
    if soft:
        smooth.extend(range(len(faces),len(faces)+len(polys)))
    faces.extend(tuple(start+i for i in poly) for poly in polys)
    if isinstance(color,list):
        assert len(color)==len(points)
        colors.extend(tint(c) for c in color)
    else:
        colors.extend([tint(color)]*len(points))

def finish(name):
    data=bpy.data.meshes.new(name+' • hull and fittings')
    data.from_pydata(vertices,[],faces)
    assert not data.validate(verbose=True)
    data.update()
    for i in smooth:
        data.polygons[i].use_smooth=True
    layer=data.color_attributes.new(name='Sơn',type='BYTE_COLOR',domain='POINT')
    layer.data.foreach_set('color_srgb',[x for c in colors for x in (*c,1)])
    data.color_attributes.active_color_index=0
    data.materials.append(material)
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    for (key,i),(_,j) in zip(parts,parts[1:]+[('',len(vertices))]):
        if j>i:
            obj.vertex_groups.new(name=key).add(list(range(i,j)),1,'REPLACE')
    assets.append(obj)
    print(name,len(vertices),'vertices',sum(len(f)-2 for f in faces),'triangles')
    print('THREE bounds:',[(round(min(t),3),round(max(t),3))
                          for t in ([v.x for v in vertices],[v.z for v in vertices],[-v.y for v in vertices])])

def face(c,*vertices):
    mesh(vertices,[tuple(range(len(vertices)))],c)

def box(p,size,c,rot=None):
    p=V(p)
    u,v,w=(a*b*.5 for a,b in zip((X,Y,Z),size))
    if rot is not None:
        u,v,w=rot@u,rot@v,rot@w
    mesh([p-u-v-w,p+u-v-w,p+u+v-w,p-u+v-w,p-u-v+w,p+u-v+w,p+u+v+w,p-u+v+w],
         [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c)

def tube(pts,r,c,n=6,cap=False):
    pts = [V(p) for p in pts]
    vs,fs,cols = [],[],[]
    a=None
    for i,p in enumerate(pts):
        d = (pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
        if a is None:
            a = X if abs(d.x)<.85 else Y
        b=d.cross(a).normalized()
        a=b.cross(d)
        rad = r[i] if isinstance(r,list) else r
        col = c[i] if isinstance(c,list) else c
        for j in range(n):
            t=tau*j/n
            vs.append(p+(a*cos(t)+b*sin(t))*rad)
            cols.append(col)
            if i:
                k=(i-1)*n+j
                l=(i-1)*n+(j+1)%n
                fs.append((k,l,l+n,k+n))
    mesh(vs,fs,cols,True)
    if cap:
        face(cols[0],*vs[:n][::-1])
        face(cols[-1],*vs[-n:])

def rod(a,b,r,c,n=5):
    tube([a,b],r,c,n,True)

def oval(p,size,c,n=7,m=4):
    p=V(p)
    u,v,w=(a*b for a,b in zip((X,Y,Z),size))
    vs=[];fs=[];cols=[]
    for i in range(1,m):
        t=pi*(i/m-.5)
        for j in range(n):
            a=tau*j/n
            vs.append(p+(u*cos(a)+v*sin(a))*cos(t)+w*sin(t))
            cols.append(tint(c,.96+.13*sin(t)))
            k=(i-1)*n+j
            l=(i-1)*n+(j+1)%n
            if i==1: fs.append(((m-1)*n,l,k))
            else: fs.append((k-n,l-n,l,k))
            if i==m-1: fs.append((k,l,(m-1)*n+1))
    mesh(vs+[p-w,p+w],fs,cols+[tint(c,.79),tint(c,1.12)],True)

def ring(p,rad,thick,c,n=16,m=6,u=X,v=Z):
    p=V(p);normal=u.cross(v)
    for i in range(n):
        verts=[]
        for a in (tau*i/n,tau*(i+1)/n):
            d=u*cos(a)+v*sin(a)
            for j in range(m):
                b=tau*j/m
                verts.append(p+d*(rad+thick*cos(b))+normal*(thick*sin(b)))
        mesh(verts,[(j,(j+1)%m,(j+1)%m+m,j+m) for j in range(m)],
             c[i%len(c)] if isinstance(c,list) else c,True)

def flag(base,length,width):
    # National ensign: 2:3 field; one star, with one point up. Both sides visible.
    def point(t,z):
        return V(base)-X*(length*t)+Y*(length*(.107*sin(6*t)+.056*t))+Z*(width*(z-.157*t+.047*sin(t*8)))
    for i in range(10):
        a=i/10;b=(i+1)/10
        face('E41B26',point(a,0),point(b,0),point(b,-1),point(a,-1))
    for side in sides:
        def star(i):
            a=tau*i/10;r=.3 if i%2==0 else .1146
            return point(.5+r*sin(a)*width/length,-.5+r*cos(a))+Y*(side*length*.013)
        for i in range(10):
            face('FFDE31',point(.5,-.5)+Y*(side*length*.013),star(i),star(i+1))

def hull(stations,strakes,deck,top,rim):
    # Stations are (longitudinal, moulded half-beam, sheer), with a raked stem.
    # The wooden rubbing strips stand proud between offset planks.
    def point(station,f,w,s):
        x,b,h=station
        return V((x-(max(x/stations[-1][0],0)**5)*(1-f)*stations[-1][0]*.137,
                  s*b*w, f*h))
    for s in sides:
        for (a,w,c),(b,v,_) in zip(strakes,strakes[1:]):
            for i,(p,q) in enumerate(zip(stations,stations[1:])):
                color=tint(c,[1,.987,.971,.963,.982][i%5])
                vs=[point(p,a,w,s),point(q,a,w,s),point(q,b,v,s),point(p,b,v,s)]
                face(color,*(vs if s<0 else vs[::-1]))
    def sole(station,s):
        f=deck/station[2]
        return point(station,f,min(.938,.774+.273*f),s)
    for i,(p,q) in enumerate(zip(stations,stations[1:])):
        face(tint(wood,.74),point(p,*strakes[0][:2],-1),point(p,*strakes[0][:2],1),
             point(q,*strakes[0][:2],1),point(q,*strakes[0][:2],-1))
        face(tint(honey,.87+.076*(i%2)),sole(p,-1),sole(q,-1),sole(q,1),sole(p,1))
        for s in sides:
            face(wood,sole(p,s),sole(q,s),point(q,*strakes[-1][:2],s),point(p,*strakes[-1][:2],s))
    for end in (stations[0],stations[-1]):
        for (a,w,c),(b,v,_) in zip(strakes,strakes[1:]):
            face(c,point(end,a,w,-1),point(end,a,w,1),point(end,b,v,1),point(end,b,v,-1))
        rod((end[0],-end[1],end[2]),end,rim,top)
    for s in sides:
        tube([(x,s*y,z) for x,y,z in stations],rim,top,6)
    return point

def eye(center,u,c,scale=1):
    # Slightly upswept eyes painted on the bow cheeks.
    p=V(center)
    u=V(u).normalized()
    normal=Z.cross(u)
    if p.y<0:normal=-normal
    for w,h,d,col in [(.49,.245,.012,navy),(.421,.179,.023,cream),(.143,.148,.037,c),(.087,.094,.042,ink)]:
        face(col,*[p+scale*(u*(w*cos(a))+Z*(h*sin(a)+.06*cos(a))+normal*d)
                   for a in (j*pi/6 for j in range(12))])

def floats(p,size,count):
    p=V(p);l,b,h=size
    oval(p,(l,b,h),'156862',10,5)
    for i,t in enumerate(line(-.92,.92,count)):
        s=sqrt(1-t*t)
        tube([p+X*(l*t)+Y*((b+.041)*s*cos(a))+Z*((h+.024)*s*sin(a))
              for a in line(-.11,pi+.11,7)],.018,'62CCAD',4)
        for side in sides:
            q=p+X*(l*t)+Y*(side*b*s)+Z*.028
            oval(q,(.089,.074,.081),orange if i%3 else cream,5,3)

def coil(p,r,n):
    tube([V(p)+X*((r+.01*sin(3*t))*cos(t))+Y*(r*sin(t))+Z*(.01*t)
          for t in line(0,n*tau,n*12)],.036,rope,5)

def trawler():
    begin()
    part('01 • Keel / lapstrake hull and blue gunwale')
    st=[(-6.63,1.36,1.67),(-6.26,1.69,1.57),(-5.33,1.91,1.48),(-4.03,2.02,1.4),
        (-2.2,2.12,1.35),(-.4,2.17,1.35),(1.4,2.18,1.47),(2.89,2.084,1.64),
        (4.11,1.817,1.87),(5.17,1.41,2.18),(6.01,.902,2.42),(6.66,.341,2.68),(6.94,.082,2.8)]
    bands=[(-.54,.34,'632D26'),(-.25,.72,'A3332F'),(.048,.874,red),(.158,.936,amber),
           (.209,.95,navy),(.268,.975,blue),(.432,.989,'1179C6'),(.593,.998,blue),
           (.729,1,sky),(.794,1,navy),(.813,1.035,cream),(.909,1.035,blue),(.94,1,blue),
           (1,1,wood),(1,.955,'7BAFC9'),(.8,.95,wood),(.531,.95,wood)]
    wall=hull(st,bands,1.075,red,.097)
    for s in sides:
        for i in range(8,12):
            a,b=st[i:i+2]
            def patch(p,f,w):
                return wall(p,f,w,s)+Y*(s*.019)
            face('ED3827',patch(a,.45 if i>8 else .75,1.018),patch(b,.45,1.018),
                 patch(b,.793,1.018),patch(a,.793,1.018))
        p,q=st[9:11]
        u=wall(q,.613,1,s)-wall(p,.613,1,s)
        eye(wall(p,.613,1.039,s)+u*.49,u,amber)
        # Exposed frame heads, bollards and low bow rails.
        for x,b,z in st[:-1]:
            if b>.5:
                rod(wall((x,b,z),1.074/z,.845,s),wall((x,b,z),1,.936,s),.063,wood,4)
        for x,b,z in [st[1],st[6],st[10]]:
            rod((x,s*b*.941,z-.21),(x,s*b*.941,z+.24),.087,navy,7)
            rod((x-.22,s*b*.941,z+.18),(x+.22,s*b*.941,z+.18),.057,amber)
        for x,b,z in st[6:12]:
            rod((x,s*b,z),(x,s*b,z+.496),.037,blue)
        tube([(x,s*b,z+.505) for x,b,z in st[6:12]],.045,cream,6)
        tube([(x,s*b,z+.265) for x,b,z in st[6:12]],.023,sky,5)
    rod((6.21,0,.21),(7.103,0,3.11),.122,red,7)
    box((7.082,0,3.065),(.276,.275,.15),amber)
    part('02 • Fenders / braided lines')
    for s in sides:
        for x,b,z in [(x,b,z) for x,b,z in (st[2],st[4],st[6],st[8])]:
            c=V((x,s*(b+.142),z-.66))
            ring(c,.355,.116,rubber,14,6)
            ring(c+s*Y*.105,.356,.02,'4B5556',14,4)
            tube([c-X*.088+Z*.344,c+Z*.716-Y*s*.093,c+X*.088+Z*.344],.034,rope,5)
    part('03 • Timber wheelhouse / double roof and glazed pilothouse')
    box((-3.37,0,1.786),(4.746,3.305,1.448),blue)
    box((-3.37,0,1.588),(4.839,3.371,.139),sky)
    box((-3.37,0,2.577),(5.173,3.809,.198),navy)
    box((-3.37,0,2.685),(5.285,3.896,.136),cream)
    box((-2.878,0,3.53),(3.93,3.001,1.621),'1383CB')
    box((-2.85,0,3.064),(4.137,3.118,.123),cream)
    # High-contrast framed windows, varnished doors and ventilation louvers.
    for s in sides:
        for i,x in enumerate([-5.023,-3.95,-2.808,-1.676]):
            box((x,s*1.677,2.008),(.891,.074,.621),cream)
            box((x,s*1.724,2.008),(.772,.048,.508),navy)
            for j in range(3):
                box((x,s*1.767,1.835+j*.163),(.775,.058,.06),sky)
        for i,x in enumerate([-4.273,-3.362,-2.45,-1.53]):
            box((x,s*1.506,3.695),(.858,.093,1.033),cream)
            box((x,s*1.569,3.695),(.734,.061,.861),'12445B' if i%2 else ink)
            face('367889',(x-.348,s*1.61,3.299),(x+.354,s*1.61,3.299),
                 (x+.354,s*1.61,3.533),(x-.348,s*1.61,3.898))
        for x in (-4.77,-.977):
            box((x,s*1.524,3.561),(.114,.121,1.661),red)
        # Hooks for life rings
        c=V((-3.304,s*1.977,2.282))
        tube([c+Z*.393,c+Y*s*.117+Z*.487,c+Y*s*.131+Z*.294],.035,navy)
        ring(c+Y*s*.127,.395,.105,[orange,orange,orange,cream])
        box((-5.462,s*1.458,3.538),(.124,.118,1.693),sky)
        for x in line(-5.683,-4.859,3):
            rod((x,s*1.734,2.682),(x,s*1.734,3.433),.038,blue)
        rod((-5.724,s*1.734,3.433),(-4.799,s*1.734,3.433),.049,cream)
    for x,s in [(-.883,1),(-4.874,-1)]:
        for j,y in enumerate([-.991,0,.991]):
            box((x,y,3.688),(.092,.908,1.051),cream)
            box((x+.057*s,y,3.688),(.046,.772,.902),navy)
            face('3598A4',(x+.09*s,y-.366,3.249),(x+.09*s,y+.366,3.249),
                 (x+.09*s,y+.366,3.575),(x+.09*s,y-.366,3.952))
            if s==1:
                rod((x+.1,y-.195,3.254),(x+.1,y+.12,3.986),.021,ink,4)
    box((-.964,0,1.813),(.121,1.1,1.404),cream)
    box((-.876,0,1.813),(.091,.938,1.334),wood)
    box((-.821,0,2.066),(.041,.74,.636),navy)
    box((-.784,.334,1.611),(.055,.113,.102),amber)
    box((-2.929,0,4.343),(5.568,3.612,.173),navy)
    box((-2.929,0,4.458),(5.642,3.712,.132),red)
    box((-2.929,0,4.547),(5.598,3.654,.082),cream)
    for s in sides:
        for x in line(-5.487,-.562,5):
            rod((x,s*1.623,4.568),(x,s*1.623,5.063),.036,sky)
        rod((-5.487,s*1.623,5.063),(-.562,s*1.623,5.063),.047,blue)
        rod((-5.282,s*1.435,4.561),(-5.703,s*1.469,6.778),.038,ink)
        rod((-5.703,s*1.469,6.778),(-5.761,s*1.474,7.211),.029,red)
    part('04 • Antenna / mast / cờ đỏ sao vàng')
    box((-3.17,0,4.813),(1.751,1.363,.47),blue)
    rod((-3.2,0,5),(-3.2,0,5.332),.129,cream,8)
    box((-3.2,0,5.34),(.258,1.94,.197),cream)
    tube([(-1.693,0,4.513),(-1.79,0,6.21),(-1.864,0,7.34),(-1.94,0,8.652)],
         [.145,.111,.086,.061],[blue,blue,red,cream],8,True)
    for s in sides:
        rod((-1.842,0,6.943),(-1.842,1.12*s,6.943),.058,cream)
        rod((-1.815,0,6.36),(-1.842,1.036*s,6.943),.037,sky)
        oval((-1.842,1.108*s,7.09),(.122,.124,.166),red if s>0 else mint)
        rod((-1.886,0,7.465),(-4.881,1.487*s,4.589),.024,navy)
    flag((-1.935,0,8.541),2.208,1.472)
    part('05 • A-frame net derrick / squid lamps and running rigging')
    for s in sides:
        rod((1.804,s*1.847,1.118),(2.237,s*.752,5.58),.112,blue,7)
        rod((.356,s*1.648,1.073),(2.237,s*.752,5.58),.079,sky,7)
        rod((2.237,s*.752,5.58),(5.98,s*.803,2.68),.026,navy)
        lights=[]
        for j,t in enumerate(line(0,1,8)):
            q=V((-.76+3*t,s*(1.772-.372*t),4.877+.56*t-.483*sin(t*pi)))
            lights.append(q)
            if 0<j<7:
                rod(q,q-Z*.129,.047,navy)
                oval(q-Z*.212,(.127,.121,.168),amber if j%2 else cream,6,3)
        tube(lights,.026,ink,4)
        rod(lights[-1],(2.228,s*.752,5.496),.051,blue)
        rod(lights[0],(-.562,s*1.623,4.932),.036,blue)
    rod((2.237,-1.401,5.61),(2.237,1.401,5.61),.106,sky,7)
    rod((2.237,0,5.61),(4.4,0,4.684),.074,cream)
    rod((2.237,0,5.61),(2.237,0,6.492),.071,blue)
    tube([(2.237,0,6.49),(4.4,0,4.702),(4.393,0,2.67)],.026,ink,4)
    oval((4.4,0,4.688),(.166,.138,.166),amber)
    part('06 • Net bales / hatches / drum and running lines')
    box((1.11,0,1.304),(2.19,2.38,.499),navy)
    box((1.11,0,1.584),(2.34,2.476,.146),mint)
    for i in range(6):
        box((.151+.383*i,0,1.681),(.342,2.392,.061),green if i%2 else ocean)
    floats((1.054,.342,2.014),(1.152,.767,.584),10)
    for s in sides:
        box((3.961,s*.73,1.64),(.33,.128,1.129),blue)
    rod((3.961,-1.031,2.073),(3.961,1.031,2.073),.141,ink,8)
    for i in range(9):
        a=-.574+i*.128
        rod((3.961,a,2.073),(3.961,a+.123,2.073),.288,rope if i%2 else honey,9)
    for s in sides:
        rod((3.961,.571*s,2.073),(3.961,.689*s,2.073),.414,red,10)
    coil((2.771,-.912,1.118),.442,3)
    finish('FishingTrawler')

def skiff():
    begin()
    part('01 • Mạn thuyền / lapstrake sides and seats')
    st=[(-3.98,.511,1.02),(-3.643,.783,.89),(-2.958,.952,.764),(-2.097,1.062,.682),
        (-1,1.123,.612),(0,1.145,.596),(1.026,1.113,.644),(2.064,.966,.742),
        (2.872,.729,.888),(3.563,.366,1.214),(4.063,.049,1.536)]
    wall=hull(st,[(-.68,.254,'653E31'),(-.236,.684,navy),(.17,.843,red),(.287,.881,amber),
                  (.384,.906,ocean),(.511,.936,green),(.783,.993,mint),(.892,1,cream),
                  (.97,1,red),(1,1,wood),(1,.912,'266452'),(.512,.917,wood),(.314,.88,wood)],.216,red,.062)
    for s in sides:
        for i,(x,b,z) in enumerate(st[1:-1]):
            rod(wall((x,b,z),.216/z,.74,s),wall((x,b,z),1,.895,s),.043,honey,4)
            if s==1 and i in (1,3,6):
                box((x,0,z-.11),(.38,b*1.885,.095),honey)
                box((x+.148,0,z-.052),(.045,b*1.89,.035),rope)
        for i in [8,9]:
            a,b=st[i:i+2]
            face(red,*(wall(p,t,w,s)+Y*s*.018 for p,t,w in
                       [(a,.464,.956),(b,.464,.956),(b,.884,1),(a,.884,1)]))
        u=wall(st[9],.638,1,s)-wall(st[8],.638,1,s)
        eye(wall(st[8],.638,1.053,s)+u*.567,u,amber,.625)
    rod((3.544,0,.066),(4.139,0,1.755),.081,red,7)
    part('02 • Sun sail / bamboo canopy and pennant')
    for s in sides:
        for x in (-2.879,-.528):
            rod((x,s*.869,.284),(x+.19,s*1.012,2.25),.051,wood)
            rod((x+.19,s*1.012,2.25),(x+.19,0,2.584),.04,amber)
        rod((-3.104,s*1.157,2.214),(-.027,s*1.157,2.214),.049,wood)
        rod((-.047,s*1.153,2.227),(1.996,s*.947,.721),.02,rope)
        rod((-3.118,s*1.161,2.227),(-3.962,s*.509,.978),.018,rope)
        for i in range(9):
            x=-3.174+.357*i
            def p(x,t):
                return V((x,s*t*1.208,2.601-.24*t-.147*t*t-.114*sin((x+3.174)*pi/3.213)))
            color=orange if 1<=i<=7 else cream
            for j in range(3):
                a=j/3;b=(j+1)/3
                face(color,p(x,a),p(x+.357,a),p(x+.357,b),p(x,b))
            a,b=p(x,1),p(x+.357,1)
            face('DF3F27',a,a-Z*.102,(a+b)/2-Z*.205,b-Z*.102,b)
    rod((-2.79,0,.614),(-2.862,0,4.145),.047,navy)
    flag((-2.862,0,4.103),1.285,.857)
    part('03 • Midship nets / fenders and cork line')
    floats((1.461,.117,.868),(.992,.767,.636),9)
    for s in sides:
        for i in (2,5):
            x,b,z=st[i]
            c=V((x,s*(b+.095),z-.312))
            ring(c,.203,.072,rubber,12,5)
            rod(c+Z*.185,c+Z*.35-Y*s*.124,.027,rope)
    coil((.076,-.634,.26),.296,3)
    box((-3.6,0,.836),(.539,.5,.732),navy)
    box((-3.6,0,1.136),(.57,.554,.155),sky)
    rod((-3.6,0,.942),(-4.386,0,-.235),.067,ink)
    box((-.396,.39,.523),(.813,.591,.594),cyan)
    box((-.396,.39,.814),(.843,.614,.13),cream)
    finish('NetSkiff')

def coracle():
    begin()
    part('01 • Thúng chai / tarred bamboo and bindings')
    n=32
    profile=[(.388,-.371),(.702,-.302),(1.036,-.102),(1.128,.033),(1.194,.214),
             (1.245,.364),(1.268,.499),(1.247,.531),(1.17,.499),(1.126,.298),(1.065,.078),(.826,-.162),(.403,-.251)]
    cols=[ink,navy,'263C47','355353',honey,'C88540',amber,wood,'C28849','CD8C40','BC6E37',wood]
    def d(i):
        return X*cos(tau*i/n)+Y*sin(tau*i/n)
    def at(i,j):
        r,z=profile[j]
        return d(i)*r+Z*z
    for i in range(n):
        for j,c in enumerate(cols):
            face(tint(c,.9+.14*((i+j)%2)),at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1))
        if i%2==0:
            tube([at(i,j) for j in range(7,len(profile))],.017,rope,4)
            tube([at(i,4)+d(i)*.02,at(i,6)+d(i)*.043,at(i,7)+Z*.052,
                  at(i,8)+Z*.021,at(i,9)-d(i)*.039],.029,green,5)
    for r,z,c,h in [(1.268,.418,navy,.044),(1.251,.527,amber,.044),(1.178,.524,honey,.027),
                    (1.115,.254,rope,.022),(1.041,.065,rope,.018)]:
        tube([d(i)*r+Z*z for i in range(n+1)],h,c,5)
    face(wood,*[at(i,len(profile)-1) for i in range(n)])
    face(wood,*[d(i)*1.081+Z*.03 for i in range(n)])
    for y in [-.673,-.348,-.022,.304,.63]:
        box((0,y,.047),(1.893-abs(y)*.815,.307,.043),honey)
    part('02 • Ngư dân / indigo smock and woven nón lá')
    box((-.376,0,.298),(.419,2.206,.11),honey)
    for s in sides:
        tube([(-.382,.136*s,.473),(.103,.19*s,.441),(.221,.216*s,.141)],[.156,.132,.101],navy,7,True)
        oval((.283,.208*s,.092),(.164,.092,.075),wood)
    tube([(-.421,0,.438),(-.368,0,.67),(-.328,0,.969),(-.28,0,1.154)],
         [.214,.246,.272,.172],['075275',blue,sky,blue],9,True)
    for s in sides:
        a=V((-.323,.204*s,.998))
        b=V((-.056,.352*s,.779))
        c=V((.247,-.161,1.064)) if s<0 else V((.51,.139,.923))
        tube([a,b,c],[.133,.113,.078],['1E74B9',blue,cyan],7,True)
        oval(c,(.101,.079,.076),'B66C44')
    oval((-.256,0,1.291),(.173,.172,.228),'C27A4B',8)
    tube([(-.35,0,1.101),(-.367,0,1.205)],[.175,.204],red,8)
    hat=V((-.245,0,1.39))
    for i in range(18):
        def rim(j):
            a=tau*j/18
            return hat+X*(.416*cos(a))+Y*(.416*sin(a))-Z*(.059*cos(a))
        face(rope if i%3 else 'E9B157',rim(i),rim(i+1),hat+Z*.345+X*.049)
    tube([rim(j) for j in range(19)],.023,honey,5)
    part('03 • Oar / sculling blade and stem')
    a=V((.247,-.161,1.064));b=V((1.754,1.334,.108));c=V((1.992,1.565,-.214))
    rod(a,b,.042,honey,8)
    v=V((-.091,.101,.061))
    face(wood,b*.851+a*.149-v,b*.789+a*.211,b*.851+a*.149+v,c+v*.76,c-v*.76)
    rod(a-Y*.111,a+Y*.111,.05,wood,7)
    floats((.493,-.423,.352),(.363,.327,.282),5)
    part('04 • Buoy and marker')
    rod((-1.055,.137,.103),(-1.336,.174,2.415),.032,wood)
    face(orange,(-1.326,.174,2.372),(-1.264,.174,1.999),(-1.949,.225,2.077))
    oval((-1.22,.148,1.483),(.114,.11,.21),amber)
    finish('SeaCoracle')

trawler()
skiff()
coracle()
bpy.context.view_layer.update()
glb=out/'danang-boats.glb'
bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_vertex_color='ACTIVE',
                          export_normals=True,export_yup=True,export_cameras=False,
                          export_animations=False,export_texcoords=False)
(out/'danang-boats.glb.gz').write_bytes(gzip.compress(glb.read_bytes(),compresslevel=9,mtime=0))
scene=bpy.context.scene
world=bpy.data.worlds.new('Hải Vân daylight')
scene.world=world
world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(.74,.862,1,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.932
bpy.ops.object.light_add(type='SUN',location=(21,-34,42))
sun=bpy.context.object
sun.data.energy=2.84
sun.rotation_euler=(.457,-.563,.274)
sun.data.angle=.19
scene.view_settings.view_transform='Standard'
for ob,pos in zip(assets,[(0,0,0),(-7,-1,0),(-12,-1,0)]):
    ob.location=pos
for space in [a.spaces.active for a in bpy.context.screen.areas if a.type=='VIEW_3D']:
    space.shading.color_type='VERTEX'
    space.region_3d.view_distance=24
    space.region_3d.view_location=(-5,0,2)
    space.overlay.show_floor=False
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'boats.blend'),compress=True)

if '--render' in args:
    scene.render.engine='CYCLES'
    scene.cycles.samples=12
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1260
    scene.render.resolution_y=810
    scene.render.resolution_percentage=100
    bpy.ops.object.camera_add()
    camera=bpy.context.object
    scene.camera=camera
    camera.data.type='ORTHO'
    bpy.ops.mesh.primitive_plane_add(size=520)
    floor=bpy.context.object
    sea=bpy.data.materials.new('Water • preview only')
    sea.use_nodes=True
    shader=sea.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(.049,.38,.477,1)
    shader.inputs['Roughness'].default_value=.245
    noise=sea.node_tree.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=1.15
    texture=sea.node_tree.nodes.new('ShaderNodeTexCoord')
    bump=sea.node_tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=.27
    bump.inputs['Distance'].default_value=.102
    sea.node_tree.links.new(texture.outputs['Object'],noise.inputs['Vector'])
    sea.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    sea.node_tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])
    floor.data.materials.append(sea)
    for ob in assets:
        ob.hide_render=True
        ob.location=(0,0,0)
    for ob,offset in zip(assets,[(-1,-.543,.362),(-1,-.593,.42),(-1,-.835,.686)]):
        ob.hide_render=False
        camera.rotation_euler=(-V(offset)).to_track_quat('-Z','Y').to_euler()
        r=camera.rotation_euler.to_matrix()
        pts=[r.inverted()@v.co for v in ob.data.vertices if v.co.z>-.24]
        x=[p.x for p in pts]
        y=[p.y for p in pts]
        camera.location=r@V(((max(x)+min(x))/2,(max(y)+min(y))/2,61))
        camera.data.ortho_scale=max(max(x)-min(x),(max(y)-min(y))*1260/810)*1.131
        scene.render.filepath=str(out/(ob.name+'.png'))
        bpy.ops.render.render(write_still=True)
        ob.hide_render=True
