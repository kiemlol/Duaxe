"""Sun gate, Nile valley and articulated guardians. Blender 4.3, -Y faces camera."""
from pathlib import Path
root=Path(__file__).resolve().parent
exec((root/'build.py').read_text().split('# Riding armour')[0])
sand='e89b55'; cream='ffdb89'; ochre='b65932'; plum='642e3a'
gold='ffb422'; light='ffeb85'; blue='10315b'; lapis='175487'; aqua='20ded2'; jade='008e99'
night='19162c';fur='262544';linen='ffecb7';wrap='d99e61'
def cyl(x,y,z,h,r,c,t=None,n=12):rod((x,y,z),(x,y,z+h),r,c,t,n)
def disk(x,y,z,r,c,h=.1,n=16):rod((x,y+h*.5,z),(x,y-h*.5,z),r,c,n=n)
def slab(z,w,h,c,d=None,x=0,y=0):box((x,y,z),(w,d or w,h),c)
def glyph(x,y,z,s,c):
 path([(x+s*u,y,z+s*v) for u,v in [(0,0),(-.32,.33),(-.33,.59),(0,.84),(.33,.59),(.32,.33),(0,0),(0,-.78)]],.071*s,c)
 rod((x-.52*s,y,z),(x+.52*s,y,z),.074*s,c)
def frustum(z,h,r,r2,c,p=(0,0,0)):
 shape(p,[(z,r*1.414,r*1.414),(z+h,r2*1.414,r2*1.414)],c,4)
# Pyramids with fine course lines and bright electrum caps.
frustum(0,1,1,.001,sand)
for i in range(1,24):
 h=i/26
 frustum(h,.003,1.002-h,.999-h,'d08044' if i%4 else 'b96339')
frustum(.878,.124,.126,.001,gold)
frustum(.859,.02,.145,.126,blue)
finish('Pyramid')
# Wind-eroded striped sandstone outcrops and square pier footings.
for z,h,r,t,c in [(-16,12,4.23,2.19,ochre),(-4,1.63,2.19,2.32,'ca683e'),(-2.37,.26,2.32,2.39,sand),(-2.11,1.61,2.39,2.47,'da7642'),(-.5,.5,2.47,2.32,sand)]:
 cyl(0,0,z,h,r,c,t,8)
finish('Mesa')
frustum(-46,46,2.435,1.175,'a15036')
for z in [-2,-4,-8,-12,-16,-20,-24,-28]:
 frustum(z,.38,1.385-.027*z,1.345-.027*z,sand)
finish('Pier')
for z,w,h,c in [(-1,3,2.4,ochre),(.41,2.63,.45,cream),(.74,2.36,.34,blue),(.97,2.19,.12,gold)]:slab(z,w,h,c)
frustum(1,10,.935,.61,sand)
frustum(11,1.64,.635,.001,gold)
for i in range(3):
 z=2.2+2.77*i;y=-.94+.0325*(z-1)
 glyph(0,y-.05,z,.697,plum)
 for k in range(3):box((0,y+.007,z+.87+k*.206),(.842-k*.19,.101,.095),ochre)
for h,r,c in [(10.37,1.32,blue),(10.76,1.31,jade),(10.959,1.3,light)]:slab(h,r,.206,c)
finish('Obelisk')
for z,h,r,t,c in [(-5,5.37,1.61,1.61,ochre),(.37,.42,1.61,1.39,cream),(.79,.26,1.28,1.31,blue),(1.05,6.28,1.08,.94,sand),(7.33,.98,.93,1.578,lapis),(8.31,.25,1.63,1.63,gold),(8.56,.26,1.67,1.67,jade),(8.82,.31,1.52,1.52,cream)]:
 cyl(0,0,z,h,r,c,t,16)
for z,h,r,c in [(1.08,.23,1.11,gold),(1.37,.44,1.1,jade),(1.81,.15,1.106,blue),(6.68,.11,1,gold),(6.83,.29,.98,blue),(7.121,.153,.98,jade)]:
 cyl(0,0,z,h,r,c,n=16)
for i in range(12):
 a=i*tau/12
 rod((cos(a)*.93,sin(a)*.93,7.31),(cos(a)*1.51,sin(a)*1.51,8.275),.037,gold,.111)
glyph(0,-1.02,4.23,1,ochre)
finish('Lotus')
# Pylon gate with sun disk, spread falcon wings, striped banners and gilded molding.
for s in [-1,1]:
 x=s*10.8
 shape((x,0,0),[(-6,5.1,2.6),(0,4.96,2.85),(9.8,3.94,2.139)],sand,4)
 for z,w,h,c in [(1.04,6.96,.422,ochre),(1.4,6.82,.194,cream),(9.61,5.81,.26,blue),(9.85,6.06,.22,gold),(10.21,6.61,.58,jade),(10.57,6.87,.16,blue)]:
  slab(z,w,h,c,3.47,x)
 box((x,-1.918,6.72),(2.16,.092,6.47),blue)
 box((x,-1.984,6.728),(1.86,.057,6.296),lapis)
 glyph(x,-2.067,7.152,1.54,gold)
 for k in range(3):box((x,-2.01,4.023+k*.231),(1.78,.1,.108),gold)
for z,w,h,c in [(7.297,16.5,.313,blue),(7.696,16.5,.573,sand),(8.47,16.5,1.01,blue),(9.08,16.8,.25,gold),(9.39,17,.36,jade),(9.68,17.5,.24,light)]:
 slab(z,w,h,c,2.16)
for s in [-1,1]:
 for j in range(14):
  x=.79+j*.461
  rod((s*x,-1.182,9.171),(s*(x+.62),-1.182,7.933+.061*j),.228,[jade,aqua,light,lapis][j%4],.132)
 path([(s*1,-1.22,9.29),(s*6.84,-1.22,9.29),(s*7.81,-1.22,9.676)],.141,gold)
disk(0,-1.32,8.72,1.36,night,.34,28)
disk(0,-1.543,8.72,1.22,gold,.22,28)
disk(0,-1.695,8.72,1.018,'f04b19',.129,28)
disk(0,-1.81,8.72,.746,light,.11,24)
finish('SunGate')
# Date palm with split, arching leaves.
for i in range(10):
 rod((i*i*.006,0,i*.69),((i+1)**2*.006,0,i*.69+.716),.37-i*.013,ochre if i%2 else '88432d',.28-i*.012)
for j in range(13):
 a=j*2.4
 d=Vector((cos(a),sin(a),0));l=Vector((-sin(a),cos(a),0))
 p=Vector((.61,0,6.82))
 c=['13785c','208749','42a052','74be52','98c944'][j%5]
 for k in range(6):
  def point(k,f):
   t=k/6
   return p+d*(t*(4.47-j*.069))+l*f*.811*sin(pi*t)+Vector((0,0,t*(3+j*.207)-4.41*t*t-.361*abs(f)*sin(pi*t)))
  for s in [-1,1]:
   v1=[point(k,0),point(k+.58,s),point(k+1,.72*s),point(k+1,0)]
   add(v1,[(0,1,2,3),(3,2,1,0)],c if s==1 else ['0b654e','22864f','468d3b'][j%3])
for k in range(5):ball((.61+.427*cos(k*1.26),.427*sin(k*1.26),6.51),(.224,.223,.351),'813424',7,4)
finish('Palm')
# Nile sailboat
ball((0,0,0),(1.54,4.12,1.012),ochre)
ball((0,0,.4),(1.53,4.06,.67),gold)
cyl(0,0,.4,7,.126,plum)
rod((0,-3.28,1.78),(0,2.895,8.59),.144,ochre)
for i in range(9):
 t=i/9;u=(i+1)/9
 def sail(t,q):return (.714*sin(t*pi)*(1-q),-3.24+6.11*t,1.79+t*(6.76 if q else .26))
 add([sail(t,0),sail(t,1),sail(u,1),sail(u,0)],[(0,1,2,3),(3,2,1,0)],linen if i not in [4,5] else jade)
finish('Felucca')
# Gold-capped posts, braziers, rolling stones.
for z,h,r,c in [(0,.68,.18,blue),(.68,.13,.215,gold),(.81,.179,.169,jade)]:
 cyl(0,0,z,h,r,c,n=8)
frustum(.989,.259,.213,.001,gold)
finish('Post')
for z,h,r,c,t in [(-4,4.4,.63,blue,.63),(.4,.161,.65,gold,.65),(.56,1.4,.46,lapis,.29),(1.96,.521,.31,gold,.787),(2.481,.12,.792,blue,.82)]:
 cyl(0,0,z,h,r,c,t)
for k in range(5):
 p=(.296*cos(k*1.28),.296*sin(k*1.28),2.53)
 shape(p,[(0,.243,.242),(.458,.295,.29),(R(.767,1.269),.006,.007)],'ff6517',7,rot(.213))
cyl(0,0,2.49,1.38,.408,light,.02)
finish('Brazier')
ball((0,0,0),(1.49,1.49,1.49),ochre,12,9)
for i in range(30):
 a=i*2.4;z=1.22*(2*i/29-1);r=sqrt(1.43**2-z*z)
 ball((cos(a)*r,sin(a)*r,z),(.335,.321,.304),[sand,'8b422e','c86f3e'][i%3],6,4)
finish('Boulder')
# Animated upper bodies. Shoulder, elbow, palm and head origins drive the Three.js poses.
for dog in [True,False]:
 name='Anubis' if dog else 'Mummy'
 skin=fur if dog else linen
 trim=blue if dog else wrap
 profile=[(-30,3.39,2.64),(-8,2.62,1.417),(0,1.71,1.242),(2.75,1.846,1.355),(5.14,2.92,1.56),(6.35,3.12,1.265),(6.91,1.04,.967)]
 shape((0,0,0),profile,skin,16)
 if not dog:
  for i in range(14):
   z=.285+i*.42
   cyl(0,0,z,.379,1.72+.18*z,wrap if i%2 else linen,n=16)
 for s in [-1,1]:
  ball((s*1.249,-.728,5.156),(1.612,.911,1.235),skin,14,8)
  ball((s*2.691,0,5.979),(.984,1,.994),trim,12,8)
 for z,h,r,c,t in [(.48,.834,2.19,blue,2.23),(1.312,.167,2.25,gold,2.254),(4.43,.215,2.56,gold,2.693),(4.642,.396,2.704,lapis,2.81),(5.036,.287,2.818,jade,2.937),(5.325,.227,2.951,light,2.99),(5.552,.428,3.001,blue,3.22),(5.98,.199,3.244,gold,3.107),(6.17,.441,3.11,jade,2.465),(6.6,.296,2.499,gold,1.7)]:
  shape((0,0,0),[(z,r,r*.74),(z+h,t,t*.74)],c,24)
 for i in range(-6,7):
  a=i*.182
  rod((sin(a)*2.76,-cos(a)*2.02,4.74),(sin(a)*3.24,-cos(a)*2.36,6.186),.064,gold)
 disk(0,-2.15,4.818,.746,gold,.299)
 disk(0,-2.32,4.818,.602,blue,.121)
 glyph(0,-2.434,4.824,.607,light)
 slab(.928,1.051,2.496,lapis,.242,0,-2.059)
 slab(1.673,.625,1.054,gold,.15,0,-2.219)
 # Ceremonial kilt over the plinth, revealed by the falling camera.
 shape((0,0,0),[(-5.4,3.39,2.2),(.58,2.26,1.74)],blue if dog else wrap,18)
 for k in range(15):
  a=tau*k/15
  rod((sin(a)*2.24,cos(a)*1.71,.51),(sin(a)*3.43,cos(a)*2.215,-5.37),.073,gold if dog else linen,.133)
 for z,c in [(-5.85,gold),(-5.48,jade),(-5.08,light)]:
  shape((0,0,0),[(z,3.561,2.345),(z+.38,3.453,2.281)],c,18)
 for z in [-8,-13,-18,-23]:
  cyl(0,0,z,.46,3.379,lapis if dog else wrap,n=16)
  cyl(0,0,z+.46,.195,3.381,gold,n=16)
 finish(name+'Body')
 if dog:
  ball((0,.1,1.682),(1.775,1.495,1.996),night,16,10)
  for s in [-1,1]:
   # Jackal ears with inset lapis panels and striped nemes.
   shape((s*1.214,.073,2.814),[(0,.546,.516),(1.1,.583,.469),(2.467,.316,.286),(3.37,.032,.028)],night,9,rot(.233*s))
   pts=[(s*.982,-.403,3.552),(s*1.83,-.339,3.858),(s*1.921,-.119,5.564)]
   add(pts,[(0,1,2),(2,1,0)],'af603c')
   for i in range(11):
    z=-.776+i*.36
    x=2.089-max(0,z-1.62)*.416
    shape((s*x,.112,z),[(0,.76,1.41),(.388,.74,1.349)],gold if i%2 else blue,12)
   ball((s*.969,-1.137,1.425),(.776,.381,.552),fur,12,6)
   for k,col in enumerate([gold,night,aqua]):
    ball((s*.845,-1.413-k*.066,1.832),(.727-.167*k,.167,.276-.064*k),col,10,6,rot(-.338*s))
   rod((s*.276,-1.539,2.063),(s*1.647,-1.028,2.553),.122,gold,.206)
   disk(s*2.127,-1.296,.006,.341,gold,.105)
  ball((0,-1.633,1.113),(.86,1.573,.726),fur,14,8)
  ball((0,-2.779,1.253),(.668,.534,.492),night,10,7)
  ball((0,-2.041,.72),(.728,1.077,.194),gold,12,6)
  cyl(0,0,2.608,.297,1.833,gold,n=18)
  disk(0,-1.832,2.946,.526,gold,.188)
  disk(0,-1.97,2.946,.329,'ff4916',.138)
 else:
  ball((0,0,1.772),(2.072,1.792,1.969),night,16,12)
  for i in range(12):
   z=.139+.303*i
   if i in [5,6]:continue
   r=sqrt(max(.18,1-((z-1.813)/2.06)**2))
   shape((0,0,z),[(-.224,2.151*r,1.968*r),(.174,2.182*r,1.994*r)],linen if i%3 else wrap,16,rot(sin(i*6.96)*.102))
  for s in [-1,1]:
   ball((s*.766,-1.647,1.79),(.533,.18,.264),'f43a17',12,7,rot(-s*.289))
   ball((s*.762,-1.809,1.819),(.319,.087,.174),light,12,7,rot(-s*.289))
   rod((s*.18,-1.97,1.988),(s*1.79,-1.212,2.476),.162,wrap,.331)
   for j in range(2):
    path([(s*1.87,0,1.128+j),(s*2.635,.52,1.431+j),(s*3.66,1.037,.882+j),(s*4.22,1.53,1.231+j)],.114,linen)
  disk(0,-1.876,2.865,.363,gold)
  disk(0,-1.954,2.865,.217,jade)
 finish(name+'Head')
 # These meshes run from y=0 to y=1 in Three.js, stretched between joint centres.
 shape((0,0,0),[(0,.833,.866),(.23,1.018,1.04),(.536,.942,.944),(1,.736,.719)],skin,14)
 for j in range(7):
  if dog and j not in [0,1,4,5]:continue
  r=[.997,1.065,1.059,1.016,.972,.917,.882][j]
  cyl(0,0,j*.133,.105,r,(gold if j%2 else lapis) if dog else (linen if j%2 else wrap),n=14)
 ball((0,0,1),(.777,.761,.166),skin,12)
 finish(name+'Arm')
 if dog:
  ball((0,0,0),(1.528,1.211,1.152),fur,14,8)
  for k in range(4):
   x=(k-1.5)*.746
   ball((x,-.628,-.148),(.481,.763,1.019),night,10,7)
   cyl(x,-.629,-.474,.263,.532,gold)
  ball((1.131,-.455,.303),(.67,1,.59),fur)
  cyl(0,0,.73,.414,1.42,gold)
 else:
  ball((0,0,0),(1.302,1.07,.681),linen,12,7)
  cyl(0,0,-.165,.412,1.245,wrap)
  cyl(0,0,.292,.234,1.187,gold)
 finish(name+'Hand')
for i in range(3):cyl(0,0,.581*i,.562,.316-i*.044,linen if i!=1 else wrap,.283-i*.044)
ball((0,0,1.7),(.219,.226,.233),linen)
finish('Finger')
bpy.ops.export_scene.gltf(filepath=str(root.parent/'public/egypt.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_materials='NONE')
for i,ob in enumerate(bpy.data.objects):
 ob.location=((i%5-2)*21,(i//5)*13,0)
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active;space.shading.color_type='VERTEX'
   space.region_3d.view_distance=64
   space.region_3d.view_location=(0,20,4)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Egypt.blend'))
