"""Blender 4.x source for Sơn Trà ridges, coastal dunes and Đà Nẵng's pink belfry.
Usage: blender -b --python terrain.py -- <output directory>.
Map terrain coordinates are Blender (world X, -world Z, world height);
the cathedral is a reusable local module, front Blender -Y, floor Z=0.
"""
import bpy, math, random, sys, json
from mathutils import Vector
from pathlib import Path
from math import sin, cos, exp, pi, sqrt
out=Path(sys.argv[sys.argv.index('--')+1]).resolve() if '--' in sys.argv else Path.cwd()
out.mkdir(parents=True, exist_ok=True)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system='METRIC'
reset()
def mat(name,rgb,rough=.86,metal=0,emit=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True
    n=m.node_tree.nodes.get('Principled BSDF')
    n.inputs['Base Color'].default_value=(*rgb,1)
    n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=rough
    if emit:
        n.inputs['Emission Color'].default_value=(*rgb,1);n.inputs['Emission Strength'].default_value=emit
    return m
def palette(h):
    def lin(v):return v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4
    return tuple(lin(int(h[k:k+2],16)/255) for k in (0,2,4))
def m(name,h,*args):return mat(name,palette(h),*args)
def g(name):
    o=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(o);return o
def mesh(name,verts,polys,pa,materials,idx=None,smooth=False,colors=None):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],polys);me.update()
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob.parent=pa
    for ma in materials:me.materials.append(ma)
    if idx is not None:
        for p,i in zip(me.polygons,idx):p.material_index=i
    if smooth:
        for p in me.polygons:p.use_smooth=True
    if colors:
        col=me.color_attributes.new(name='Surface tones',type='FLOAT_COLOR',domain='POINT')
        for i,c in enumerate(colors):col.data[i].color=(*c,1)
        me.color_attributes.active_color=col
    return ob
def tint(o,pa,ma):
    o.parent=pa;o.data.materials.append(ma);return o
def cube(name,x,y,z,sx,sy,sz,pa,ma,b=.05):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    o=tint(bpy.context.object,pa,ma);o.name=name;o.dimensions=(sx,sy,sz)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if b>0:
        mod=o.modifiers.new('Edge highlights / chamfer','BEVEL');mod.width=b;mod.segments=2
        o.modifiers.new('Weighted face normals','WEIGHTED_NORMAL')
    return o
def pipe(name,points,rad,pa,ma,res=2):
    cv=bpy.data.curves.new(name,'CURVE');cv.dimensions='3D';cv.resolution_u=8
    cv.bevel_depth=rad;cv.bevel_resolution=res;cv.use_fill_caps=True
    sp=cv.splines.new('POLY');sp.points.add(len(points)-1)
    for p,v in zip(sp.points,points):p.co=(*v,1)
    ob=bpy.data.objects.new(name,cv);bpy.context.collection.objects.link(ob)
    return tint(ob,pa,ma)
def cylinder(name,x,y,z,r0,r1,h,pa,ma,n=12):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r0,radius2=r1,depth=h,location=(x,y,z))
    o=tint(bpy.context.object,pa,ma);o.name=name;return o

# Dense enough to roll and fold through the foreground, but smoothly shaded at distance.
terra=g('SonTraHeadland')
ground=m('Sơn Trà • terrain vertex colour','ffffff')
shader=ground.node_tree.nodes.new('ShaderNodeVertexColor')
shader.layer_name='Surface tones'
ground.node_tree.links.new(shader.outputs['Color'],ground.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
# Terrain colors layer pale stone ledges under dark tropical tree lines.
greens=[palette(h) for h in ['bba88f','78917a','587a64','426353','638570','6e8f82','4b6d60']]
def gaussian(x,z,cx,cz,a,b):return exp(-((x-cx)/a)**2-((z-cz)/b)**2)
hillsets=[
    ([(268,-555,39,52,62),(309,-535,52,45,68),(353,-548,37,47,81),(394,-530,48,38,57),
      (438,-504,38,42,52),(479,-496,42,49,40),(519,-512,51,41,31)],205,580,-628,-425),
    ([(451,253,49,76,60),(485,232,63,58,75),(526,238,59,61,73),(546,190,57,58,62),
      (564,143,44,61,47),(583,98,56,49,32),(574,65,48,37,20)],399,663,40,340),
]
def sculpt(x,z,peaks):
    vals=sorted((h*gaussian(x,z,cx,cz,a,b) for cx,cz,a,b,h in peaks),reverse=True)
    hill=vals[0]+vals[1]*.27+vals[2]*.12
    f=(sin(x*.22+z*.075)*cos(z*.12)*1.9+cos(x*.063-z*.096)*4.1)
    wash=(sin(x*.095+1.7*sin(z*.066)+z*.033)**10)*2.45
    return -4.3+max(0,hill-13.7)*(1+f*.018)-min(max(hill*.08,0),wash)
def shade(x,z,y,steep):
    n=(sin(x*.141+z*.069)+sin(x*.456-z*.228)*.49+cos(x*.08-z*.10)*.58)*.22
    k=min(6, max(0,int(1.8+3.2*n+min(y/92,1)*2)))
    v=greens[0] if (y<6 or steep>5.1) else greens[k]
    gain=max(.68,min(1.26, .96+n*.35 + .16*sin(y*.54+x*.18)*min(1.,steep*.4)))
    return tuple(n*gain for n in v)
for id,(peaks,x0,x1,z0,z1) in enumerate(hillsets):
    nx,nz=97,68;verts=[];colors=[];faces=[]
    for iz in range(nz):
        z=z0+(z1-z0)*iz/(nz-1)
        for ix in range(nx):
            x=x0+(x1-x0)*ix/(nx-1)
            h=sculpt(x,z,peaks);s=max(abs(h-sculpt(x-3,z,peaks)),abs(h-sculpt(x,z-3,peaks)))
            verts.append((x,-z,h));colors.append(shade(x,z,h,s))
            if ix and iz:
                a=iz*nx+ix;faces.append((a-nx-1,a-1,a,a-nx))
    mesh('Sơn Trà • ridge mesh %s'%id,verts,faces,terra,[ground],smooth=True,colors=colors)

beach=g('CoastalDunes')
def shore(z):return 472+4.8*sin(z*.013+.65)+3.4*sin(z*.032)
sand=[palette(h) for h in ['d0ad85','dfbd91','f2d4a1','ead1a1','cad0a8','aac3b7']]
for sector,(z0,z1) in enumerate([(-416,-225),(-166,102)]):
    nx,nz=23,84;verts=[];colors=[];faces=[]
    for iz in range(nz):
        z=z0+(z1-z0)*iz/(nz-1)
        ramp=min(1,(z-z0)/11,(z1-z)/12)
        for ix in range(nx):
            f=ix/(nx-1)
            x=shore(z)-34+f*34
            dune=(sin(z*.064+f*11)*.26+sin(z*.026+f*5)*.42+
                 cos(z*.095-f*12)*.12)*sin(pi*f)**2*ramp
            h=-.81-.11*f-.98*f**5 + dune + .08*sin(z*.45+f*67)*sin(pi*f)**3
            # Wet sand carries a subtle teal edge, outer troughs remain below the bridge/water.
            rgb=sand[min(5,int(f*5.6))]
            rgb=tuple(v*(.94+.15*sin(z*.04+f*8)**2) for v in rgb)
            verts.append((x,-z,h));colors.append(rgb)
            if ix and iz:
                t=iz*nx+ix;faces.append((t-nx-1,t-1,t,t-nx))
    mesh('Mỹ Khê • tidal dune profile %s'%sector,verts,faces,beach,[ground],smooth=True,colors=colors)

# A compact editable landmark, scale-compressed for the arcade route.
church=g('CathedralPink')
pink=m('Rose limewash','dc9388');soft=m('Hazy rose plaster','efaaa4')
trim=m('Ivory cut stone','efccae');dark=m('Blue slate','354d68',.77)
roof=m('Roof planes • blue-grey','496479',.74)
brass=m('Warm copper cross','c49353',.48,.46)
glass=m('Tiffany blue / dusk glass','34587b',.37,.1,.12)
mint=m('Stained glass highlights','95bdc7',.45,.05,.12)
amber=m('Amber rose lights','daaa76',.49,.01,.21)
cedar=m('Door oiled teak','754b50',.68)
def arch_outline(width,shoulder,height,count=21):
    # Two arcs meet at a pointed crown; the rise is not a triangle cap.
    a=[]
    for j in range(count):
        u=j/(count-1)
        x=-width/2+width*u
        yy=shoulder+(height-shoulder)*(1-abs(2*u-1))**.53
        a.append((x,yy))
    return a
def window(x,y,z,w,h,glaz=glass,has_bars=True):
    pts=arch_outline(w,h*.53,h)
    poly=[(x-w*.5,y,z),(x+w*.5,y,z)]+[(x+u,y,z+v) for u,v in reversed(pts)]
    mesh('Deep pointed arch • panel',poly,[tuple(range(len(poly)))],church,[glaz])
    p=[(x-w/2,y-.06,z)]+[(x+u,y-.06,z+v) for u,v in pts]+[(x+w/2,y-.06,z)]
    pipe('Carved sandstone window surround',p,.109,church,trim)
    if has_bars:
        for q in [-.19,0,.19]:
            pipe('Narrow tracery mullion',[(x+w*q,y-.105,z),(x+w*q,y-.105,z+h*(.79-abs(q)*.56))],.038,church,mint,1)
        y0=z+h*.515
        pipe('Stained-glass transom',[(x-w/2,y-.12,y0),(x+w/2,y-.12,y0)],.041,church,mint,1)
cube('Foundation podium',0,4.37,.24,20.1,23.7,.48,church,trim,.20)
cube('Nave body',0,5.54,5.1,15.8,20.8,9.8,church,pink,.13)
for s in [-1,1]:
    for j in range(5):
        x=s*7.92;y=-2.1+j*3.98
        cube('Nave side pilaster',x,y,4.83,.50,.81,9.7,church,soft,.1)
        cube('Stone shoulder',x,y,9.58,.81,1.11,.51,church,trim,.08)
        cube('Nave side clerestory',x+s*.235,y+1.4,6.78,.19,.91,3.02,church,glass,.045)
    cube('Eave profile',s*7.84,5.1,10.05,.45,21.5,.54,church,trim,.1)
    vv=[(s*8.08,-5.4,10.36),(0,-5.4,15.3),(0,16.37,15.3),(s*8.08,16.37,10.36)]
    mesh('Steep nave slate eave',vv,[(0,1,2,3)],church,[roof])
    for j in range(12):
        y=-5.3+j*1.95
        pipe('Raised standing seam',[(s*8.1,y,10.42),(0,y,15.36)],.045,church,dark,1)
# Main square belfry, pent roof and two slender facade pinnacles.
for i,x in enumerate([-6.72,0,6.72]):
    main=i==1; w=5.95 if main else 2.93
    h=21.45 if main else 12.8; yc=-4.15 if main else -4.82
    cube('Bell tower body' if main else 'Façade turret',x,yc,h*.5,w,w,h,church,soft,.125)
    for q in [-1,1]:
        xx=x+q*w*.47
        cube('Tower corner buttress',xx,yc-w*.51,h*.49,.39,.37,h*.98,church,trim,.063)
        for j in range(3):
            cube('Setback buttress plinth',xx,yc-w*.54,j*.53+.28,.92-j*.23,.98-j*.19,.54,church,pink,.08)
    for y in [h*.45,h*.73,h*.91,h]:
        cube('Moulded cornice',x,yc,y,w+.46,w+.46,.32,church,trim,.09)
        cube('Cornice shadow',x,yc,y-.21,w+.14,w+.14,.17,church,pink,.047)
    for j in [-1,1]:
        window(x+j*w*.21,yc-w*.503,h*.75,w*.28,h*.136,glass,False)
    if main:
        window(0,yc-w*.51,.18,3.0,5.36,cedar,False)
        for j in range(-3,4):
            pipe('Door panel seam',[(j*.39,yc-w*.52,.3),(j*.39,yc-w*.52,3.61)],.023,church,brass,1)
        yy=yc-w*.52; rz=10.42;rad=1.66
        pts=[(rad*cos(2*pi*k/42),yy,rz+rad*sin(2*pi*k/42)) for k in range(42)]
        mesh('Rose window glass',pts,[tuple(range(len(pts)))],church,[glass])
        pipe('Rose rim',pts+[pts[0]],.13,church,trim)
        for k in range(10):
            a=2*pi*k/10
            sub=[(cos(a)*.86+.33*cos(2*pi*j/20),yy-.08,rz+sin(a)*.86+.33*sin(2*pi*j/20)) for j in range(21)]
            pipe('Rosette petal',sub,.041,church,amber,1)
            pipe('Rose stone spoke',[(cos(a)*.27,yy-.085,rz+sin(a)*.27),(cos(a)*1.55,yy-.085,rz+sin(a)*1.55)],.054,church,trim,1)
    else:
        window(x,yc-w*.51,2.52,1.25,6.3)
    rw=w*.73
    roofh=7.9 if main else 4.86
    cylinder('Octagonal stone transition',x,yc,h+.25,rw,rw*.88,.62,church,trim,8)
    cylinder('Faceted cobalt spire',x,yc,h+.48+roofh*.5,rw*.87,.025,roofh,church,dark,8)
    for j in range(8):
        a=j*pi/4
        pipe('Spire copper seam',[(x+rw*.88*cos(a),yc+rw*.88*sin(a),h+.45),(x,yc,h+roofh+.5)],.028,church,roof,1)
    end=h+roofh+.8
    pipe('Finial cross upright',[(x,yc,end-.24),(x,yc,end+(1.33 if main else .62))],.078 if main else .05,church,brass,2)
    pipe('Finial cross arm',[(x-(.53 if main else .31),yc,end+.83 if main else end+.33),(x+(.53 if main else .31),yc,end+.83 if main else end+.33)],.057,church,brass,2)
# Small rooster silhouette on the western-period weather vane of the belfry.
vane=[(-.51,31.60),(-.34,31.91),(-.57,32.09),(-.69,32.46),(-.43,32.42),
      (-.17,32.15),(.08,32.20),(.22,32.46),(.20,32.64),(.34,32.73),
      (.52,32.62),(.66,32.58),(.48,32.53),(.40,32.24),(.28,32.02),(.12,31.87),
      (.22,31.65),(.04,31.65),(-.04,31.83),(-.16,31.82),(-.31,31.65)]
vane_verts=[(x,-4.15+s*.035,z) for s in [-1,1] for x,z in vane]
n=len(vane);vane_faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
vane_faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
mesh('Cockerel finial • copper weather vane',vane_verts,vane_faces,church,[brass])
for j in range(4):
    cube('Forecourt stair',0,-8.03-j*.41,.10-j*.081,12.2+j*.51,1.00,.32,church,trim,.055)
# Two-carriageway Dragon Bridge substructure. +Y follows the crossing.
# The live racing ribbon uses its own y=0 surface between x=-7.58 and +7.58.
deck=g('DragonDeck')
concrete=m('Cầu Rồng • warm grey concrete','78848a')
edge=m('Cầu Rồng • deck side shadow','445367')
tile=m('Cầu Rồng • granite pavement','a2adb0')
quay=m('Cầu Rồng • central divider','a99a87')
asphalt=m('Cầu Rồng • opposing asphalt','49515c')
paint=m('Cầu Rồng • off-white lane paint','dedacd')
steel=m('Cầu Rồng • brushed guardrail','b0b8bb',.60,.32)
amberLight=m('Cầu Rồng • bridge marker','ffcc75',.56,.06,.7)
spanLength=294
def taper(v): return max(.04,min(1,v/12,(spanLength-v)/15))
def wallX(x,t):return (-7.60)+(x+7.60)*taper(t) if x<-7.6 else 7.61+(x-7.61)*taper(t)
def deckstrip(label,xa,xb,za,zb,ma,lo=0,hi=294,step=4):
    verts=[];ps=[]
    for i in range(math.ceil((hi-lo)/step)+1):
        y=min(hi,lo+step*i)
        verts.extend([(wallX(xa,y),y,za),(wallX(xb,y),y,zb)])
        j=i*2
        if i:ps.append((j-2,j-1,j+1,j))
    return mesh(label,verts,ps,deck,[ma])
deckstrip('West fascia',-26.8,-26.8,-1.98,.0,edge)
deckstrip('East fascia',10.3,10.3,.02,-1.98,edge)
deckstrip('Unbroken shadow under deck',-26.8,10.3,-1.98,-1.98,edge)
deckstrip('Median and dragon mounting surface',-14.25,-7.63,.06,.06,quay)
deckstrip('Three-lane companion carriageway',-23.45,-14.25,-.005,-.005,asphalt)
deckstrip('Opposing outer sidewalk',-26.79,-23.45,.09,.075,tile)
deckstrip('Playable side outer sidewalk',7.60,10.30,.133,.09,tile)
for x in [-23.19,-14.43]:deckstrip('Painted shoulder edge',x-.061,x+.059,.013,.013,paint)
for x in [-20.38,-17.34]:
    for d in range(10,279,10):deckstrip('Companion lane dash',x-.059,x+.059,.019,.019,paint,d,d+4,4)
for d in range(9,287,9):
    y=float(d)
    for x in [-26.55,10.03]:
        sx=wallX(x,y)
        cube('Outer guardrail post',sx,y,.65,.12,.14,1.2,deck,steel,.025)
        if d%18==0: cube('Recessed deck light',sx,y+1.4,.47,.181,.17,.16,deck,amberLight,.034)
        for h in [.5,1.14]:
            a=(sx,y,h);b=(wallX(x,y+9),y+9,h)
            pipe('Stainless outer handrail',[a,b],.064,deck,steel,1)
for d in [41.75,113,195,265]:
    k=wallX(-11.6,d)
    # Broad haunched stretches visibly tie the two carriageways together.
    cube('Concrete river pier',k,d,-5.2,7.2,4.80,7.4,deck,concrete,.47)
    cube('Pier crosshead',k,d,-2.46,15.2,4.1,1.57,deck,concrete,.35)
    for side in [-1,1]:
        pts=[(k+side*2.6,d,-3.89),(k+side*7.48,d,-2.05),
             (k+side*7.46,d,-1.9),(k+side*2.31,d,-1.89)]
        vv=[(x,y+offset,z) for offset in [-1.49,1.49] for x,y,z in pts]
        mesh('Pier haunch',vv,[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],deck,[concrete])
for d in range(23,284,21):
    for x in [-25.7,9.9]:
        q=wallX(x,d)
        pipe('Median boulevard lamp',[(q,d,.0),(q,d,5.05),
          (q+(.44 if x<0 else -.44),d,5.51),(q+(.85 if x<0 else -.85),d,5.54)],.092,deck,steel,2)
        cube('Pavement lantern luminaire',q+(.82 if x<0 else -.82),d,5.48,.37,.32,.19,deck,amberLight,.066)

# Document editability and maintain deterministic export.
church['reference']='Danang Fantasticity — Đà Nẵng Cathedral (stylised, not a survey)'
terra['reference']='Danang Fantasticity — The Son Tra Peninsula (stylised terrain bands)'
beach['reference']='Danang Fantasticity — Mỹ Khê coastal profile (original stylised geometry)'
# Blender file is editable, with responsive modifiers and separate asset pivots.
bpy.ops.wm.save_as_mainfile(filepath=str(out/'terrain.blend'),compress=True)
# Keep editable individuals in the .blend and join the runtime copy by material.
for group in [church,deck]:
    bpy.ops.object.select_all(action='DESELECT')
    pieces=[x for x in list(group.children) if x.type in ('CURVE','MESH','FONT')]
    for piece in pieces:piece.select_set(True)
    bpy.context.view_layer.objects.active = next(x for x in pieces if x.type=='MESH')
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    bpy.context.object.name = group.name+' • runtime mesh, grouped by finish'
bpy.ops.export_scene.gltf(filepath=str(out/'danang-terrain.glb'),export_format='GLB',
                          export_apply=True,export_yup=True,export_all_vertex_colors=True)
