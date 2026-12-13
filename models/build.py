# Blender 4.x | scene units in metres, +Y is forward
import bpy, math, random, os
from mathutils import Vector,Quaternion
from math import *
random.seed(100)
R=random.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
N='191931';B='2c3154';S='971d28';A='df3022';G='ffbb44';Y='ffe098';W='fff5d9';K='100f20';T='209991';P='f66388'
def lin(c):return tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])
def begin():
 global v,f,colors
 v=[];f=[];colors=[]
def add(verts,faces,c):
 n=len(v);v.extend(verts);f.extend([tuple(n+i for i in face) for face in faces]);colors.extend([lin(c)]*len(verts))
def finish(name):
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
 col=me.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
 for a,b in zip(col.data,colors):a.color=(*b,1)
 o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);begin()
def shape(p,rows,c,n=10,q=None):
 pts=[];faces=[]
 for j,(z,x,y) in enumerate(rows):
  for i in range(n):
   a=(i+.5)*tau/n;u=Vector((cos(a)*x,sin(a)*y,z))
   pts.append((q@u if q else u)+Vector(p))
   if j:
    k=j*n+i;l=j*n+(i+1)%n;faces.append((k-n,l-n,l,k))
 faces+=[tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))]
 add(pts,faces,c)
def box(p,s,c,q=None):
 x,y,z=s;shape(p,[(a*z,x*.707107,y*.707107) for a in [-.5,.5]],c,4,q)
def ball(p,s,c,n=10,m=6,q=None):
 x,y,z=s;shape(p,[(z*sin(a),x*cos(a),y*cos(a)) for a in [(i/m-.5)*3.13 for i in range(m+1)]],c,n,q)
def rod(a,b,r,c,t=None,n=8):
 a=Vector(a);b=Vector(b);d=b-a;t=r if t is None else t
 shape((a+b)/2,[(-d.length/2,r,r),(d.length/2,t,t)],c,n,d.to_track_quat('Z','Y'))
def rot(a):return Quaternion((0,1,0),a)
def path(pts,r,c):
 for a,b in zip(pts,pts[1:]):rod(a,b,r,c)
begin()
# Riding armour
for j,C in enumerate([A,'284364','f5aa30','263455','498777','dc377a']):
 D=[S,'ad4420','562f63','16465a','b92f52','303675'][j]
 ball((0,0,.19),(.37,.32,.22),N)
 for s in [-1,1]:
  rod((s*.23,.1,.18),(s*.37,.29,-.18),.114,B)
  ball((s*.37,.34,-.16),(.116,.18,.092),K)
  for k in range(3):
   box((s*(.39-k*.035),.055,.43+k*.082),(.199,.38,.112),C,rot(s*.32))
   box((s*(.39-k*.035),.055,.394+k*.082),(.208,.386,.029),G if k==0 else D,rot(s*.32))
 shape((0,0,0),[(.18,.32,.28),(.54,.387,.291),(.68,.305,.234)],C,14)
 for z,r,c,h in [(.18,.342,N,.074),(.268,.344,G,.033),(.659,.38,D,.094),(.73,.347,C,.064)]:rod((0,0,z),(0,0,z+h),r,c,n=16)
 rod((0,-.28,.467),(0,-.315,.467),.173,G,n=20)
 rod((0,-.315,.467),(0,-.325,.467),.15,N,n=20)
 for k in range(5):
  a=k*tau/5;ball((.076*sin(a),-.33,.467+.076*cos(a)),(.038,.018,.056),W,6,4,rot(a))
 ball((0,-.35,.467),(.032,.018,.032),G)
 finish('Rider'+str(j))
 for s in [-1,1]:
  rod((s*.31,0,.5),(s*.33,.39,.32),.096,D)
  ball((s*.33,.39,.34),(.112,.11,.112),N)
  ball((s*.312,.003,.495),(.116,.118,.116),D)
  rod((s*.328,.246,.389),(s*.331,.294,.367),.112,G)
  finish(('Left' if s<0 else 'Right')+str(j))
 ball((0,.095,.957),(.321,.339,.325),'eca66c')
 for s in [-1,1]:
  ball((s*.141,.391,.939),(.036,.027,.058),K)
  ball((s*.136,.415,.958),(.012,.009,.016),W)
  ball((s*.201,.349,.874),(.049,.024,.026),'e56f5e')
  rod((s*.094,.409,.997),(s*.182,.376,1.026),.014,K)
  rod((0,.386,.822),(s*.064,.381,.846),.009,'862f2d')
  ball((s*.285,.137,.922),(.078,.085,.106),'efa576')
 if j in [1,5]:
  ball((0,.016,1.058),(.364,.346,.316),K,16)
  rod((0,.027,1.021),(0,.027,1.111),.376,W,n=18)
  ball((0,-.322,1.068),(.057,.045,.063),W)
  for s in [-1,1]:rod((0,-.302,1.065),(s*.202,-.536,1.012),.033,W,.017)
  if j==1:ball((0,-.178,1.328),(.147,.15,.179),N)
 elif j not in [3,4]:
  shape((0,.07,0),[(.749,.405,.393),(.802,.415,.401),(.978,.36,.356),(1.102,.352,.353),(1.23,.279,.27),(1.32,.15,.15),(1.345,.054,.054)],N,18)
  for z,r,c in [(.8,.415,D),(.865,.399,C),(1.03,.382,B),(1.328,.082,G)]:rod((0,.07,z),(0,.07,z+.035),r,c,n=18)
  for s in [-1,1]:
   rod((s*.187,.3,1.04),(s*.384,.285,1.216),.072,G,.05)
   rod((s*.384,.285,1.216),(s*.476,.284,1.407),.05,Y,.005)
   for i in range(3):rod((s*.033*i,.069,1.342-i*.005),(s*.137*i,-.287+i*.056,1.07),.011,B)
  box((0,.368,1.061),(.735,.32,.05),D)
  rod((0,.392,1.157),(0,.441,1.157),.089,G,n=14)
  ball((0,.448,1.157),(.056,.027,.056),A)
 else:
  ball((0,0,.94),(.36,.36,.28),K)
  shape((0,0,0),[(1.04,.563,.563),(1.08,.58,.58),(1.35,.045,.045)],Y,16)
  rod((0,0,1.04),(0,0,1.072),.58,D,n=16)
 finish('Helmet'+str(j))
for s in [-1,1]:
 pts=[(0,0,0),(s*.22,-.26,.012),(s*.413,-.58,.12),(s*.53,-.77,.095)]
 for a,b in zip(pts,pts[1:]):rod(a,b,.067,A,.072,5)
finish('Scarf')
# Keep all rigs at origin until GLB export.
mountfile=os.path.join(os.path.dirname(os.path.abspath(__file__)),'mounts.py')
with open(mountfile) as source:exec(compile(source.read(),mountfile,'exec'))
extra=os.path.join(os.path.dirname(mountfile),'extra_mounts.py')
with open(extra) as source:exec(compile(source.read(),extra,'exec'))
def lamp(x,y,z,h):
 for a,b,r,c in [(-.58,-.4,.192,N),(-.4,.4,.269,A),(-.124,.124,.291,Y),(.4,.51,.192,N)]:rod((x,y,z+a*h),(x,y,z+b*h),r*h,c,n=10)
 for s in [-1,1]:
  for i in [-1,1]:ball((x+i*.113*h,y+s*.24*h,z),(.05*h,.04*h,.059*h),S,6,4)
lamp(0,0,0,.752)
finish('Lamp')
for s in [-1,1]:
 x=s*7.78
 rod((x,0,-.65),(x,0,8.123),.402,A,.345,12)
 for z,r,h,c in [(0,.474,1.275,N),(1.26,.466,.13,G),(7.53,.469,.22,S),(7.75,.521,.102,G)]:rod((x,0,z),(x,0,z+h),r,c)
 for k in range(3):
  u=x-s*(.8+k*.955)
  rod((u,0,6.547),(u,0,5.588),.029,K)
  lamp(u,0,5.36-.19*(k%2),1.055)
 for z,h,c in [(8.124,.664,A),(8.59,.318,N)]:
  box((s*8.186,0,z+.233),(4.208,.96,h),c,rot(-s*.114))
box((0,0,6.61),(18.672,.488,.43),A)
box((0,0,8.123),(12.25,.926,.673),A)
box((0,0,8.59),(12.25,1,.318),N)
finish('Torii')
for i in range(5):
 x,y=R(-1.24,1.24),R(-1.29,1.29)
 shape((x,y,0),[(-R(7,13),.34,.28),(-2,1.89,2.53),(R(-.84,0),2.46,2.466)],random.choice(['344365','243353','394a64']),6)
ball((0,0,-.317),(3.493,3.51,.681),'284755')
finish('Rock')
for pine in [False,True]:
 rod((0,0,-.5),(-.39,0,1.842),.354,N,.231)
 for k in range(8):
  a=k*2.41;r=2.37-k*.207;x=cos(a)*r;y=sin(a)*r;z=2.432+k*.36
  rod((-.39,0,1.48),(x*.763,y*.763,z-.69),.164,N,.088)
  rod((x*.763,y*.763,z-.69),(x,y,z),.09,N,.074)
  for l in range(4):
   c=(['1c3f50','265461','326965','498978'] if pine else ['ac355d','e55583','fa86a2','ffb5bf'])[l]
   ball((x+R(-.58,.58),y+R(-.58,.58),z+.227*l),(R(1.02,1.63),1.21,.515 if pine else R(.741,1.14)),c,8,4,rot(R(-.226,.226)))
 finish('Pine' if pine else 'Sakura')
for i in range(4):
 z=i*3;w=3.39-i*.379
 box((0,0,z+1.5),(w*1.51,w*1.51,3),W)
 for t in range(2):
  for s in [-1,1]:
   for k in range(-3,4):
    p=[w*k*.244,s*w*.76,z+1.5]
    if t%2:p=[s*w*.76,w*k*.244,z+1.5]
    if t<2:box(p,(.239,.239,3),S if k%3 else A)
  box((0,0,z+.279),(w*1.84,w*1.84,.32),A)
 for a,b,d,c in [(2.06,2.37,1.56,S),(2.37,2.64,1.83,N),(2.64,3.336,1.832,'293146')]:
  shape((0,0,z),[(a,w*d,w*d),(b,w*(d if a<2.6 else .98),w*(d if a<2.6 else .98))],c,4)
 for x in [-1,1]:
  for y in [-1,1]:rod((x*w*.84,y*w*.84,z+2.73),(x*w*1.404,y*w*1.404,z+2.983),.237,N,.059)
shape((0,0,12),[(0,3.9,3.9),(1.52,.421,.421)],N,4)
rod((0,0,13),(0,0,16),.197,G,.024)
for i in range(5):ball((0,0,13.506+.332*i),(.333-i*.039,.333-i*.039,.126),G)
finish('Pagoda')
box((0,0,.575),(2.972,.174,1.26),N)
for x in [-1,0,1]:
 for s in [-1,1]:
  box((x,-.099,.575+s*.221),(.637,.051,.224),G,rot(s*.731))
finish('Turn')
rod((0,0,0),(0,0,9),.061,N)
for i,c in enumerate([T,A,N]):
 z=5+1.52*i
 for k in range(7):
  a=(k*.56,0,z+.216*sin(k));b=((k+1)*.56,0,z+.216*sin(k+1))
  rod(a,b,.49-k*.043,c,.49-(k+1)*.043)
  if k in [0,2,4]:rod(a,Vector(a).lerp(Vector(b),.189),.496-k*.043,W)
 for s in [-1,1]:
  ball((.59,s*.441,z+.177),(.183,.036,.183),W);ball((.619,s*.473,z+.177),(.103,.041,.103),K)
  rod((3.86,0,z+.13),(4.67,0,z+s*.422),.258,c,.034)
finish('Koi')
# Gift parcel
box((0,0,0),(.904,.858,.84),A)
for s in [0,1]:
 box((0,0,0),(.165,.912,.92) if s else (.95,.167,.92),Y)
 ball(((s-.5)*.35,0,.544),(.211,.097,.118),G,8,5,rot(.36-s*.72))
finish('Gift')
# Bell, its origin is the top of the braided rope.
for j in range(38):
 a=j*.93;z=-j*.136
 for k in [0,pi]:
  rod((.066*cos(a+k),.066*sin(a+k),z),(.066*cos(a+k+.93),.066*sin(a+k+.93),z-.143),.091,Y if k else 'c88b41',.097)
rod((0,0,-5.18),(0,0,-5.46),.214,'704225')
shape((0,0,0),[(z,r,r) for z,r in [(-7.7,1.256),(-7.45,1.139),(-6.98,1.038),(-5.98,.993),(-5.73,.839),(-5.48,.53),(-5.36,.223)]],'68412e',32)
for z,r,h,c in [(-7.72,1.268,.165,G),(-7.53,1.19,.057,Y),(-7,1.12,.117,G),(-6.36,1.075,.089,'99572a'),(-6.036,1.056,.128,G),(-5.39,.33,.096,G)]:
 rod((0,0,z),(0,0,z+h),r,c,n=32)
for j in range(18):
 a=j*tau/18
 ball((cos(a)*1.012,sin(a)*1.012,-6.548),(.079,.079,.079),Y,8,4)
rod((0,0,-7.748),(0,0,-7.72),1.114,K,n=32)
ball((0,0,-7.706),(.269,.267,.315),G)
finish('Bell')
# Rotating festival pinwheel
for i in range(8):
 a=tau*i/8
 def fanpoint(a,r,y):return (r*cos(a),y,r*sin(a))
 col='ce3627' if i%2 else W
 for l in range(3):
  t=a+l*tau/24
  add([fanpoint(t,.33,-.1),fanpoint(t-.19,2.59,0),fanpoint(t+tau/24-.19,2.59,0),fanpoint(t+tau/24,.33,-.1)],[(0,1,2,3)],col)
  rod(fanpoint(t,2.62,0),fanpoint(t+tau/24,2.62,0),.173,S)
  rod(fanpoint(t,2.623,-.164),fanpoint(t+tau/24,2.623,-.164),.042,G)
ball((0,-.12,0),(.48,.28,.48),G)
finish('Fan')
for fan in [False,True]:
 rod((0,0,-.4),(0,0,2.65),.08,N)
 box((0,0,2.22),(1.59,.164,1.59),K,rot(pi/4))
 box((0,-.097,2.22),(1.427,.058,1.427),G,rot(pi/4))
 if fan:
  for a in [0,pi/2,pi,pi*1.5]:
   add([(0,-.15,2.22)]+[(.661*cos(t),-.15,2.22+.661*sin(t)) for t in [a,a+.78]],[(0,1,2)],K)
 else:
  shape((0,-.17,2.22),[(-.345,.472,.04),(-.211,.345,.04),(.19,.305,.04),(.341,.18,.04),(.376,.04,.04)],K,12)
  ball((0,-.17,1.836),(.127,.075,.1),K)
 finish('FanSign' if fan else 'BellSign')
# Individual tapered basalt crags
shape((0,0,0),[(-29,.49,.5),(-18,2.32,2.2),(-7,3.39,3.02),(-.5,4.5,4.3),(0,4.33,4.18)],'27314f',8)
shape((0,0,0),[(-.3,4.49,4.31),(.16,4.31,4.15)],'335065',8)
finish('Crag')
# Lacquered trophy with a fluted foot, curved handles and a cherry blossom medallion.
for z,h,r,t,c in [(0,.11,.457,.457,K),(.11,.047,.459,.448,G),(.157,.184,.394,.363,N),(.34,.039,.406,.431,G),(.379,.071,.431,.358,Y),(.45,.232,.351,.101,'dc750c'),(.682,.31,.102,.134,G),(.95,.161,.114,.34,Y),(1.09,.153,.318,.456,G),(1.237,.213,.451,.533,'f9900a'),(1.45,.33,.533,.598,G),(1.78,.067,.632,.635,Y),(1.847,.011,.573,.574,'b84d0f')]:
 rod((0,0,z),(0,0,z+h),r,c,t,24)
for side in [-1,1]:
 pts=[(side*(.433+.457*sin(a)),0,1.007+.734*(k/15)+.143*sin(2*a)) for k in range(16) for a in [pi*k/15]]
 for k,(a,b) in enumerate(zip(pts,pts[1:])):rod(a,b,.071,G if k<8 else Y,.074)
 ball((side*.848,0,1.672),(.108,.095,.115),Y)
for z,r in [(.624,.169),(.903,.187),(1.157,.401),(1.728,.609)]:rod((0,0,z),(0,0,z+.038),r,Y,n=24)
rod((0,-.518,1.478),(0,-.603,1.478),.274,Y,n=24)
rod((0,-.61,1.478),(0,-.638,1.478),.234,'9b2224',n=24)
for k in range(5):
 a=tau*k/5
 ball((.12*sin(a),-.645,1.478+.12*cos(a)),(.062,.028,.088),W,9,5,rot(a))
ball((0,-.671,1.478),(.055,.028,.055),G)
finish('ChampionsCup')
out=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCENE.frame_set(1)
def export_glb(dest,selection=False):
 bpy.ops.export_scene.gltf(filepath=out+dest,export_format='GLB',export_vertex_color='ACTIVE',export_materials='NONE',export_anim_single_armature=False,export_animation_mode='ACTIONS',export_anim_slide_to_zero=True,use_selection=selection)
export_glb('/public/race.glb')
os.makedirs(out+'/models/glb',exist_ok=True)
heights={6:.685,7:1.252,8:.967}
for k,rig in rigs.items():
 bpy.ops.object.select_all(action='DESELECT')
 rig.select_set(True)
 for child in rig.children:child.select_set(True)
 rig.location.z=heights.get(k,0)
 export_glb('/models/glb/'+rig.name.split('_')[0]+'.glb',True)
bpy.ops.object.select_all(action='DESELECT')
# Stage the editable Blender library after exporting the zero-origin GLB.
obj=bpy.data.objects
for i,x in enumerate([-1.6,-9,-5.5,2,5.62,9.21]):
 h=[1,.841,.68,.619,.784,.92][i]
 rigs[i].location=(x,0,h)
 rider=obj['Rider'+str(i)]
 rider.parent=rigs[i]
 for part in ['Helmet','Left','Right']:obj[part+str(i)].parent=rider
 rider.location=(0,0,[.284,.445,.51,.44,.445,.529][i])
 follow=rider.constraints.new('COPY_LOCATION')
 follow.target=rigs[i]
 follow.subtarget=rigs[i].name.split('_')[0]+'_Back'
 follow.owner_space='LOCAL'
 follow.target_space='LOCAL'
 follow.use_offset=True
obj['ChampionsCup'].location=(3,-2,0)
obj['Scarf'].location=(-1.6,-.26,1.986)
for key,pos in dict(Torii=(0,10,0),Pagoda=(16,13,0),Sakura=(-11,5,0),Rock=(-12,10,0),Pine=(-15,7,0),Koi=(10,4,0),Gift=(.35,-2,.5),Turn=(5,5,0),Lamp=(-6,4,.5)).items():obj[key].location=pos

for name,p in dict(Bell=(0,10,8.25),BellSign=(-8,6,0),Fan=(10,9,3.5),FanSign=(8,6,0),Crag=(-21,13,4)).items():obj[name].location=p
for i,x in [(6,-5),(7,0),(8,5)]:
 rigs[i].location=(x,-5.2,heights[i])
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active;space.shading.color_type='VERTEX';space.overlay.show_bones=False
   space.region_3d.view_distance=17
   space.region_3d.view_location=(0,-2.1,1.55)
   space.region_3d.view_rotation=Quaternion((1,0,0),1.2217)
bpy.ops.wm.save_as_mainfile(filepath=out+'/models/Sakura.blend')

# A focused library with these three editable rigs, face-on in the viewport.
keep={ob.name for i in heights for ob in [rigs[i],*rigs[i].children]}
for ob in list(bpy.data.objects):
 if ob.name not in keep:bpy.data.objects.remove(ob,do_unlink=True)
bpy.ops.outliner.orphans_purge(do_recursive=True)
mat=bpy.data.materials.new('Sakura • enamel')
mat.use_nodes=True
nodes=mat.node_tree.nodes
attr=nodes.new('ShaderNodeVertexColor')
attr.layer_name='Color'
attr.location=(-500,170)
mat.node_tree.links.new(attr.outputs['Color'],nodes['Principled BSDF'].inputs['Base Color'])
for i in heights:
 ob=rigs[i]
 ob.location.y=0
 ob.location.x*=-1
 ob.children[0].data.materials.append(mat)
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active
   space.overlay.show_overlays=False
   space.region_3d.view_distance=12.8
   space.region_3d.view_location=(0,0,1)
   space.region_3d.view_rotation=Quaternion((0,0,1),pi-.46) @ Quaternion((1,0,0),1.287)
SCENE.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=out+'/models/Sakura-Trio.blend')
