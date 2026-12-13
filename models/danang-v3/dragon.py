"""Cau Rong / Da Nang. Build with Blender 4.3+: blender -b -t 4 -P dragon.py [-- preview]
Authoring axes: X = towards road, Y = downtrack, Z = up. No external assets.
The dragon is an architectural mask, not a literal animal. Shapes drawn in profile;
five rolled girders, two banks of pierced and chased steel and three central ribs.
Visual references:
https://danangfantasticity.com/en/places-to-visit/dragon-bridge
https://www.vietnam.vn/en/ben-trong-dau-cau-rong-phun-lua-phun-nuoc-co-gi-dac-biet
"""
import bpy, math, sys, os, json
from math import sin,cos,pi,sqrt
from mathutils import Vector as V
from mathutils.geometry import tessellate_polygon
here=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False
scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.image_settings.file_format='PNG'
scene.render.use_file_extension=True
bpy.context.preferences.filepaths.save_version=0
Z=V((0,0,1));X=V((1,0,0));Y=V((0,1,0))
A=V((-.53,sqrt(1-.53**2),0));S=V((A.y,-A.x,0))
def rgba(s):
    def lin(f):return ((f+.055)/1.055)**2.4 if f>.04045 else f/12.92
    return tuple(lin(i/255) for i in bytes.fromhex(s))+(1.,)
def mat(name,color,metal=.25,rough=.3,glow=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF'].inputs
    m.diffuse_color=b['Base Color'].default_value=rgba(color)
    b['Metallic'].default_value=metal;b['Roughness'].default_value=rough
    if glow:
        b['Emission Color'].default_value=rgba(color)
        b['Emission Strength'].default_value=glow
    return m
gold=mat('Hoàng kim | enamel','FFBA14',.27,.27)
light=mat('Nắng | gilt edge','FFDE63',.32,.25)
deep=mat('Mật ong | frame','DB6A0B',.32,.36)
dark=mat('Cánh gián | bronze','77320F',.38,.32)
red=mat('Sơn son | mouth','A21A19',.22,.29,.12)
coal=mat('Blackened ferrule','24162A',.28,.38)
glass=mat('Ngọc lưu ly | reflector','17546C',.38,.15,.23)
eye=mat('Ngọc | luminous glass','FFF2AE',.1,.15,2.2)
lamp=mat('Amber inset','FF7121',.16,.23,1.2)
steel=mat('Weathered hanger','556481',.46,.33)
parts={}; active=None
def root(name,location):
    global active
    g=bpy.data.objects.new(name,None);g.location=location;scene.collection.objects.link(g)
    g.empty_display_size=.4; parts[name]=[];active=g
def mesh(name,verts,faces,ms,ix,smooth=False):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    for m in ms: me.materials.append(m)
    for i,f in enumerate(me.polygons):
        f.material_index=ix[i];f.use_smooth=smooth and len(f.vertices)==4
    ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob)
    ob.parent=active;parts[active.name].append(ob)
    return ob
def ringmesh(name,rings,mats,band=None,cap=0,smooth=True):
    n=len(rings[0]);F=[];I=[]
    for i in range(len(rings)-1):
        for j in range(n):
            k=i*n+j;l=i*n+(j+1)%n
            F.append((k,l,l+n,k+n));I.append(band[i] if band else 0)
    if cap is not None:
        F.extend([tuple(reversed(range(n))),tuple(range(n*(len(rings)-1),n*len(rings)))])
        I.extend([cap,cap])
    return mesh(name,[p for ring in rings for p in ring],F,mats,I,smooth)
def tube(name,points,r,ma,n=10,up=Z,cap=0):
    points=list(map(V,points));rx=r if type(r)==list else [r]*len(points)
    rings=[]
    for i,(p,rr) in enumerate(zip(points,rx)):
        d=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
        axis=up if abs(d.dot(up))<.98 else (X if abs(d.x)<.98 else Y)
        a=d.cross(axis).normalized();b=d.cross(a)
        rings.append([p+rr*(a*cos(j*2*pi/n)+b*sin(j*2*pi/n)) for j in range(n)])
    return ringmesh(name,rings,[ma],cap=cap)
def path(raw,n=6):
    a=raw.split();out=[]
    while a:
        def pt():return V((float(a.pop(0)),float(a.pop(0))))
        if a[0]=='C':
            a.pop(0);b=out[-1];c,d,e=pt(),pt(),pt()
            for i in range(1,n+1):
                t=i/n;u=1-t;out.append(b*u**3+3*u*u*t*c+3*u*t*t*d+t**3*e)
        else:out.append(pt())
    if (out[-1]-out[0]).length<.001:out.pop()
    return out
def circle(u,v,r,n=20):
    return [V((u+r*cos(i*2*pi/n),v+r*sin(i*2*pi/n))) for i in range(n)]
def P(u,v,w=0):
    return A*((u-179)*.023)+Z*((209-v)*.022)+S*w
def profile(name,curve,w,width,ma=gold,edge=light,side=deep,bev=.015,holes=(),fn=P):
    # Horizontal u flows astern, v down. Contours sorted with positive normals at +w.
    if type(curve)==str:curve=path(curve)
    fills=[];bds=[];verts=[];faces=[];ids=[]
    for idx,loop in enumerate([curve,*holes]):
        loop=[V(p) for p in loop];n=len(loop)
        if (sum((p.x*q.y-p.y*q.x) for p,q in zip(loop,loop[1:]+loop[:1]))>0) != (idx>0):loop.reverse()
        adj=[]
        for i,c in enumerate(loop):
            a=(c-loop[i-1]).normalized();b=(loop[(i+1)%n]-c).normalized()
            av=(a+b).normalized();d=V((av.y,-av.x))/max(.5,av.dot(a))
            adj.append(c+d*min(bev/.022,.24*(c-loop[i-1]).length,.24*(loop[(i+1)%n]-c).length))
        start=len(verts)
        for pts,z in ((adj,w-width*.5),(loop,w-width*.5+bev),(loop,w+width*.5-bev),(adj,w+width*.5)):
            verts.extend(fn(*p,z) for p in pts)
        bds.extend(start+i for i in range(n))
        fills.append([V((p.x,p.y,0)) for p in adj])
        for k in range(3):
            for i in range(n):
                a=start+k*n+i;b=start+k*n+(i+1)%n
                faces.append((a,b,b+n,a+n));ids.append(1 if k!=1 else 2)
    offs=[3*len(l) for l in fills for _ in l]
    for tri in tessellate_polygon(fills):
        # Blender gives consistent positive winding in profile plane; P maps +uv to -S.
        ids.extend((0,0));ij=tuple(bds[i] for i in tri)
        if (verts[ij[1]]-verts[ij[0]]).cross(verts[ij[2]]-verts[ij[0]]).dot(verts[ij[0]+offs[tri[0]]]-verts[ij[0]])>0:tri=tuple(reversed(tri))
        faces.extend((tuple(bds[i] for i in tri),tuple(bds[i]+offs[i] for i in reversed(tri))))
    return mesh(name,verts,faces,[ma,edge,side],ids)
def loft(name,stations,ma,n=18):
    rings=[]
    for u,v,wide,tall in stations:
        rings.append([P(u,v+tall*sin(2*pi*i/n),wide*cos(2*pi*i/n)) for i in range(n)])
    return ringmesh(name,rings,[ma])
def lateral(name,u,v,w,sign,radii,depths,mats,band,n=24):
    rings=[]
    for rr,z in zip(radii,depths):
        rings.append([P(u+rr*cos(2*pi*i/n),v-sign*rr*sin(2*pi*i/n),sign*(w+z)) for i in range(n)])
    return ringmesh(name,rings,mats,band,band[-1])
root('DragonHead',(0,0,0))
# Each curl and negative space is drawn directly in an upright mask plane.
mane='''239 246 C 232 190 250 164 306 144 C 338 94 364 121 389 137
 C 409 151 437 145 461 138 C 471 145 478 161 486 180
 C 464 167 448 166 421 167 455 190 406 184
 C 447 208 477 212 507 209 C 491 169 548 167 551 208
 C 556 253 485 252 433 227 C 475 251 470 266 513 271
 C 454 277 436 250 402 248 C 435 269 445 287 477 290
 C 442 298 420 286 394 281 C 428 307 438 331 480 332
 C 435 357 405 331 374 325 C 394 333 399 363 419 376
 C 395 371 373 362 358 345 361 364 311 332 315 361 272 316
 264 342 232 295 227 320 199 274 194 295 172 260 150 257 158 247 142 241
 C 164 210 179 218 188 230 C 208 243 220 243 239 246'''
brow='''231 253 C 216 192 254 150 311 136 C 334 99 366 97 381 136
 C 353 116 338 141 330 157 C 344 156 360 174 362 190 336 176
 C 327 251 291 278 253 263 241 258'''
crest='''311 137 C 324 112 349 90 372 110 C 405 138 446 124 449 124
 464 146 C 391 162 368 132 354 133 C 340 134 329 147 323 157'''
moustache='''315 216 C 367 173 429 240 503 215 C 485 188 526 171 541 198
 C 558 223 530 242 501 241 C 442 239 392 202 352 224 323 237'''
feather='''326 245 C 377 213 408 260 441 263 C 390 277 366 247 338 263'''
plume='''342 268 C 378 253 391 308 432 316 C 398 338 370 289 342 282'''
sweep='''247 201 C 238 176 217 166 202 170 C 196 194 166 189 153 170
 C 130 139 140 108 166 104 C 190 98 200 130 236 133 C 255 135 268 148 274 165'''
frill='''149 241 C 174 218 193 236 200 240 C 232 253 236 240 263 258
 C 286 273 313 276 348 269 C 325 295 366 328 383 367 345 340 344 362
 303 331 301 358 261 310 255 332 226 292 218 311 199 269 186 288 172 263 151 261 160 248'''
beard='''163 243 C 191 212 213 249 243 250 C 322 237 346 273 394 365
 C 359 351 334 335 318 326 C 330 352 322 369 341 397
 C 298 378 291 350 290 331 282 355 C 275 332 236 321 239 293
 C 222 302 227 320 236 331 C 199 316 211 285 207 271
 C 195 281 199 303 202 307 C 175 298 187 263 171 260 151 258'''
iris='''257 198 C 254 184 268 167 283 168 C 292 174 301 190 301 201
 C 300 219 261 221 257 198'''
# Solid internal jaw/curved maroon throat and five scalloped lower fins.
loft('Chin • lower keel',[(161,253,.9,3),(171,252,1.41,15),(189,257,1.55,23),(222,265,1.6,26),(273,274,1.59,38),(323,280,1.52,43),(364,283,1.19,34),(388,286,.65,8)],deep)
loft('Mandible • lining',[(162,244,1.06,2),(171,241,1.52,6),(204,247,1.61,10),(242,242,1.66,18),(276,236,1.65,32),(328,220,1.41,52)],red)
loft('Poll • swept cheek volume',[(227,197,1.19,18),(245,207,1.65,53),(288,212,1.8,76),(341,214,1.72,90),(371,226,1.55,66),(404,229,.63,14)],gold)
loft('Muzzle • vermilion vault',[(151,157,1.26,11),(171,154,1.64,21),(207,151,1.62,19),(245,163,1.63,40),(274,193,1.63,50)],red)
loft('Muzzle • bridge',[(147,140,1.29,6),(164,135,1.68,21),(198,144,1.6,18),(234,146,1.61,21),(270,169,1.66,24),(327,159,1.56,32),(370,163,1.21,17)],gold)
def roller(u,v,r,wide):
    tube('Crown • rolled panel',[P(u,v,-wide),P(u,v,wide)],r,gold,24,up=A)
    for i in (-1,0,1):
        tube('Crown • stiffener',[P(u,v,i-.06),P(u,v,i+.06)],r+.038,light,20,up=A)
roller(163,137,.615,1.75);roller(345,130,.51,1.75)
for i in (-1,0,1):
    profile('Beard • pendant web',beard,1.04*i,.19,gold,light,deep,.026)
    profile('Frontal scroll • web',sweep,1.04*i,.152,gold,light,deep,.021)
    profile('Frontal arch • crest',crest,1.04*i,.132,gold,light,deep,.021)
for sign in (-1,1):
    holes=[circle(u,v,r,14) for u,v,r in ((202,258,4.6),(228,265,6),(259,286,7.3),(298,301,8.2),(326,296,7.2),(340,290,5))]
    profile('Beard • side',beard,1.43*sign,.164,deep,gold,dark,.02)
    profile('Jaw • bevel',frill,1.61*sign,.19,gold,light,deep,.023)
    profile('Mask • pierced silhouette',mane,1.795*sign,.124,gold,light,deep,.024,holes)
    profile('Temple • flame',crest,1.875*sign,.102,light,light,deep,.015)
    profile('Cheek • upper curl',moustache,1.921*sign,.106,gold,light,deep,.018)
    profile('Cheek • lower curl',feather,1.9*sign,.116,light,light,deep,.018)
    profile('Cheek • pendant',plume,1.897*sign,.095,gold,light,deep,.017)
    profile('Nasal scroll',sweep,1.80*sign,.153,gold,light,deep,.018)
    lateral('Scroll • medallion',166,133,1.86,sign,[25,25,22,21,4],[0,.087,.145,.164,.164],[deep,light,gold],[0,1,2,2])
    profile('Brow • pierced sweep',brow,1.955*sign,.21,gold,light,deep,.026,[path(iris)])
    profile('Brow • sunset recess',iris,1.882*sign,.086,dark,deep,dark,.012)
    lens=[(p-V((280,193)))*.757+V((280,193)) for p in path(iris)]
    profile('Eye • illuminated aperture',lens,1.966*sign,.11,glass,light,lamp,.023)
    lateral('Eye • lamp',275,194,2.01,sign,[9.3,9.3,7.8,4.7,3.5],[0,.024,.041,.057,.061],[deep,light,coal,eye],[0,1,2,3],20)
    lateral('Eye • catchlight',281,186,2.018,sign,[2.5,2.5],[0,.025],[eye],[0],12)
    for u,v in ((165,231),(181,242),(197,246),(214,249),(230,248),(316,144),(327,159),(335,175),(338,192),(339,210),(334,230)):
        l=2.026 if u>305 else 1.846
        lateral('Mask • gilt bosses',u,v,l,sign,[6.7,6.7,5.9],[0,.052,.072],[deep,light],[0,1],12)
    for u,v in ((508,206),(362,140),(354,273),(357,210)):
        lateral('Mask • rosette',u,v,1.922,sign,[3.6,3.6,2.5],[0,.026,.052],[dark,light],[0,1],10)
# Emitter: dark mouth well set behind origin, with one concentric illuminated aperture.
for i in (-1,0,1):
    base=S*(.85*i)+Z*.062*abs(i);k=.82 if i else 1
    tube('Throat • recessed cup',[base+A*1.63,base+A*.23],.452*k,coal,20)
    tube('Throat • rim',[base+A*.305,base+A*.222,base+A*.17],[.454*k,.466*k,.425*k],dark,20)
    tube('Throat • lantern',[base+A*.167,base+A*.116],.34*k,lamp if not i else red,20)
    tube('Throat • inner ring',[base+A*.105,base+A*.092],.259*k,coal,20)
    if not i:tube('Mouth • event anchor',[base+A*.078,base+A*.02],.16,eye,20)
def section():return [(.81*sin(2*pi*i/5),.81*cos(2*pi*i/5)) for i in range(5)]
for idx,(x,z) in enumerate(section()):
    end=V((-3.6+x,6.5,-4.8+z))
    start=P(303,243)+S*(x*1.42)+Z*(z*1.25)
    ctrl=V((-3.29,5.01,-1.47))+S*x+Z*z
    def throat(t):return start*(1-t)**2+2*(1-t)*t*ctrl+t*t*end
    tube('Neck • girder %d'%idx,[throat(i/10) for i in range(11)],[.51-.138*i/10 for i in range(11)],gold,12)
    for t in (.48,.79,.941):
        tube('Neck • joint',[throat(t-.017),throat(t),throat(t+.017)],.535-.138*t,deep if t==.79 else light,12)
def arcp(d):
    return V((0,d,9*(1-(d/30-1)**2)))
def divep(d):
    return V((0,d,-3.28*sin(pi*d/10)))
def backbone(centre,length,count):
    for i,(x,z) in enumerate(section()):
        off=V((x,0,z))
        tube('Thép • tubular girder %02d'%i,[centre(length*j/count)+off for j in range(count+1)],.374,gold,12,up=X)
        for d in (.27,length-.27):
            tube('Collar • annular stiffener',[centre(d+f)+off for f in (-.105,.105)],.407,deep,10,up=X)
def ang(d):
    return V((0,1,.6-.02*d)).normalized()
def rp(d,x,z):return arcp(d)+X*x+Z*z
def fold(name,v,f,ids,smooth=False):
    # Doubled faces for wafer-thin folded flanges; no engine-side doubleSided override.
    return mesh(name,v+v,f+[tuple(i+len(v) for i in reversed(k)) for k in f],[gold,light,deep],ids*2,smooth)
root('DragonArch',(-3.6,19,-4.8))
backbone(arcp,60,30)
for j in range(15):
    d=3.4+3.8*j
    at=arcp(d);norm=X.cross(ang(d));u=ang(d);k=.91+.09*sin(pi*d/60)
    for s in (1,-1):
        def m(x,y,z):return at+X*(s*x)+u*y+norm*(k*z)
        # Volumetric open chevrons, echoing the faceted folded shields on the real portal.
        v=[m(*p) for p in [(0,-1.16,1),(.04,-.91,2.42),(.94,-.05,1.43),(1.12,.65,.34),(.4,.44,1.09),(.81,-.56,1.14),(.71,-.83,.42),(.06,-.01,1.18),(.05,-.68,2.04),(.7,.03,1.28)]]
        fold('Scales • raised shield',v,[(0,1,5),(1,2,5),(2,3,5),(3,6,5),(5,6,0),(2,4,3),(2,1,8,9),(1,0,7,8),(9,8,7),(4,2,9,7)], [0,1,0,2,0,1,0,2,2,0])
        tube('Scale • cross stay',[m(.65,-.15,-.52),m(.85,.22,.42),m(0,-.19,1.1)],.082,light,6,up=Y)
        # paired intersecting suspension rods, anchored at median level
        for q in (-1,1):
            x=s*(.63+.065*q)
            a=rp(d,x,-.63);b=V((x,d+q*2.22,-1.58))
            tube('Hanger • crossed steel',[a,b],.035,steel,6,up=X)
            tube('Hanger • shoe',[a,a.lerp(b,.056)],.082,deep,6,up=X)
    tube('Arch • traverse',[rp(d,-.98,.11),rp(d,.98,.11)],.15,deep,8)
    tube('Arch • stiffener',[rp(d,-.65,-.6),rp(d,.65,-.6)],.144,gold,8)
root('DragonDive',(-3.6,79,-4.8))
backbone(divep,10,14)
# Terminal floral fan: the emblem looks like a lotus when approached from the western bank.
root('DragonTail',(-3.6,241,-4.8))
def tailp(t):return V((0,11*t,8.5*t*(1.55-.55*t)))
for x,z in section():
    tube('Terminal • swept tube',[tailp(j/12)+V((x*(1+j/19),0,z*(1+j/34))) for j in range(13)],[.374-.011*j for j in range(13)],gold,12,up=X)
    for t in (.035,.42,.65):
        tube('Terminal • rolled cuff',[tailp(t+f)+V((x*(1+t*.65),0,z*(1+t*.35))) for f in (-.01,.01)],.41-.11*t,light,10,up=X)
def tf(u,v,w):return V((w,u*.095,(100-v)*.095))
fin='''49 49 C 61 28 68 21 70 -2 C 80 3 82 16 81 25
 C 103 17 108 2 113 -22 C 125 -6 123 13 118 19 C 132 15 138 -2 146 -13
 C 155 7 137 23 125 26 C 133 30 149 24 157 23 C 149 42 117 42 102 38
 C 88 50 73 54 49 49'''
curl='''65 44 C 74 29 90 24 107 13 C 123 -1 116 -5 113 -14
 C 110 12 93 17 79 22 76 12 74 24 64 38'''
petal='''88 27 C 90 6 97 1 116 -13 C 117 14 104 24 88 27'''
for i in (-1.5,-.5,.5,1.5):
    w=i*.92
    profile('Lotus • split plume',fin,w,.14,gold,light,deep,.021,fn=tf)
    for s in (-1,1):
        profile('Lotus • pierced curl',curl,w+.114*s,.076,light,gold,deep,.014,fn=tf)
for s in (-1,1):
    # Perforated horizontal petals flank the five steel ribs
    for i in range(3):
        t=.51+.16*i
        o=tailp(t)+V((s*.85,0,.15));b=V((s*1.28,1.4,1.1))
        def leaf(a,w):return o+a*b+V((s*.24*sin(a*pi),-w,w*1.2))
        vs=[leaf(a,w) for a,w in [(0,0),(.5,.86),(1,0),(.5,-.86),(.24,0),(.5,.53),(.82,0),(.5,-.53)]]
        fold('Lotus • openwork petal',vs,[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],[2,1,0,0])
for j in range(6):
    o=tailp(.46+.111*j)+Y*.2+Z*.54
    for s in ([0] if j%2==0 else [-1,1]):
        c=o+X*(s*.66)
        v=[c+V(p) for p in [(0,0,-.5),(-.54,.29,.37),(0,.64,1.41),(.54,.29,.37),(0,.75,.48),(0,.26,.53)]]
        fold('Terminal • kite plate',v,[(0,1,4),(1,2,4),(2,3,4),(3,0,4),(3,2,5),(2,1,5)],[2,0,1,0,0,2])
def preview():
    scene.world=bpy.data.worlds.new('Vịnh Đà Nẵng')
    scene.world.use_nodes=True
    nodes=scene.world.node_tree.nodes;links=scene.world.node_tree.links
    bg=nodes['Background'];bg.inputs[0].default_value=(.56,.7,.92,1);bg.inputs[1].default_value=.73
    sky=nodes.new('ShaderNodeBackground');sky.inputs[0].default_value=(.12,.44,.92,1)
    lp=nodes.new('ShaderNodeLightPath');mix=nodes.new('ShaderNodeMixShader')
    links.new(bg.outputs[0],mix.inputs[1]);links.new(sky.outputs[0],mix.inputs[2]);links.new(lp.outputs[0],mix.inputs[0]);links.new(mix.outputs[0],nodes['World Output'].inputs[0])
    def lightit(name,power,color,loc,target,kind='AREA',size=6):
        ob=bpy.data.objects.new(name,bpy.data.lights.new(name,kind));scene.collection.objects.link(ob)
        ob.location=loc;ob.rotation_euler=(V(target)-V(loc)).to_track_quat('-Z','Y').to_euler()
        ob.data.energy=power;ob.data.color=color
        if kind=='AREA':ob.data.shape='DISK';ob.data.size=size
        if kind=='SUN':ob.data.angle=.095
    lightit('Sun • Hải Châu',3.4,(1,.87,.66),(8,-3,9),(-2,2,0),'SUN')
    lightit('Sky rim',1900,(1,.84,.72),(-7,5,6),(-2,2,0))
    lightit('Street bounce',620,(1,.72,.53),(3,1,-5),(-2,2,0))
    cam=bpy.data.objects.new('Editorial lens',bpy.data.cameras.new('Preview'));scene.collection.objects.link(cam);scene.camera=cam
    def render(name,loc,target,lens,w=1040,h=706):
        cam.location=loc;cam.rotation_euler=(V(target)-V(loc)).to_track_quat('-Z','Y').to_euler()
        cam.data.lens=lens
        scene.render.resolution_x=w;scene.render.resolution_y=h
        scene.render.filepath=os.path.join(here,name+'.png')
        bpy.ops.render.render(write_still=True)
    target=P(330,232)
    target=P(344,239)
    render('profile',target+S*18,target,51,1400,960)
    render('portrait',target+S*10-A*11-Z*4,target,41,1400,960)
    render('span',(56,39,-1),(-3.6,49,-1),26,1260,480)
    render('tail',(15,259,3),(-3.6,248,2),37,1024,768)
# Save the fully editable component meshes, then batch each module for glTF.
bpy.context.view_layer.update()
def asset_report():
    stats={}
    for name,objs in parts.items():
        vs=[v.co for o in objs for v in o.data.vertices]
        stats[name]={'tris':sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in objs),'meshParts':len(objs),
            'glTFBounds':[[round(min(a),3),round(max(a),3)] for a in ([p.x for p in vs],[p.z for p in vs],[-p.y for p in vs])]}
    print(stats,flush=True)
    with open(os.path.join(here,'stats.json'),'w') as f:json.dump(stats,f,indent=2)
asset_report()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here,'dragon.blend'),compress=True)
if 'preview' in sys.argv:
    preview()
for key,objs in parts.items():
    group=bpy.data.objects[key]
    group.location=(0,0,0)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    obj=objs[0];bpy.context.view_layer.objects.active=obj
    bpy.ops.object.join()
    obj.parent=None;bpy.data.objects.remove(group,do_unlink=True)
    obj.name=key;obj.data.name=key;parts[key]=[obj]
    bpy.ops.object.material_slot_remove_unused()
bpy.ops.object.select_all(action='DESELECT')
for k in parts:parts[k][0].select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(here,'dragon.glb'),use_selection=True,export_format='GLB',export_yup=True,export_attributes=False,export_materials='EXPORT')
