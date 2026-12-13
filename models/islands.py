"""Editable props for Pirate Bay and Dinosaur Island. Pivots are animated in Three.js."""
from pathlib import Path
root=Path(__file__).resolve().parent
exec((root/'build.py').read_text().split('# Riding armour')[0])
wood='88432c';shade='48253a';honey='e99545';bone='ffefbc';sea='16c4be';lime='93d844'
def cyl(x,y,z,h,r,c,t=None,n=10):rod((x,y,z),(x,y,z+h),r,c,t,n)
def disc(x,y,z,r,c):rod((x,y,z),(x,y-.08,z),r,c,n=12)
def skull(x,y,z,s):
 for a in [-1,1]:
  rod((x-a*s,y,z-.91*s),(x+a*s,y,z+.86*s),s*.1,bone)
  for b in [-1,1]:ball((x+a*s,y,z+b*.88*s),(.165*s,.12*s,.16*s),bone,6,4)
 ball((x,y-.13*s,z+.18*s),(.75*s,.21*s,.7*s),bone)
 box((x,y-.12*s,z-.38*s),(.89*s,.32*s,.52*s),bone)
 for a in [-1,1]:
  ball((x+a*.29*s,y-.311*s,z+.15*s),(.225*s,.067*s,.22*s),N)
  box((x+a*.13*s,y-.29*s,z-.57*s),(.067*s,.04*s,.23*s),N)
# Weathered galleon
shape((0,0,0),[(-2,7,2),(.2,10.3,3.1),(3.8,11.8,3.7)],wood,12)
for z,r in [(1,10.93),(3.65,11.9)]:
 shape((0,0,0),[(z,r,r*.33),(z+.24,r,r*.33)],G,12)
box((7,0,4.9),(5.1,5.7,2.47),shade)
box((7,0,6.18),(5.46,6.21,.27),honey)
for s in [-1,1]:
 for i in range(8):
  x=i*1.92-6.72
  for r,c in [(.49,G),(.35,N)]:rod((x,s*2.69,2.35),(x,s*(3.64-r*.21-.019*x*x),2.35),r,c)
 for i in range(3):box((5.42+1.48*i,s*2.89,5.19),(.94,.17,.89),Y)
for i in range(2):
 x=-4+7*i;h=18-3*i
 cyl(x,0,3,h-3,.25,shade,.141)
 for s in [-1,1]:
  rod((x,0,h-1),(x+s*5,-2.8,3.9),.052,N,n=5)
 for j in range(2):
  z=h-1.8-j*5;w=3.41+.58*j
  rod((x-w-.46,0,z),(x+w+.46,0,z),.145,wood)
  for u in range(10):
   def sail(k,b):
    t=k/10
    return (x+w*(t*2-1),-.18-sin(pi*t)*1.25,z-b*(4-.67*sin(pi*t)+.53*(k%2)))
   add([sail(u,0),sail(u+1,0),sail(u+1,1),sail(u,1)],[(0,1,2,3),(3,2,1,0)],N if not i and not j else bone if u%3 else 'cf3030')
  if not i and not j:skull(x,-1.52,z-1.8,1.39)
 add([(x,0,h),(x+3,0,h-.46),(x,0,h-1)],[(0,1,2),(2,1,0)],A)
rod((-8,0,3),(-15,0,6),.29,wood,.11)
finish('Galleon')
# Tattered wreck at the tide line
for j in range(5):
 box((0,0,j*.54),(15-j*.24,4.8+j*.18,.5),[shade,wood,honey][j%3])
for j in [-7,-5,-2,2,5,6]:
 rod((j,-2.3,1.1),(j+.3,-3,4.3+sin(j)),.28,shade)
rod((1,0,2),(-2,0,12),.36,wood,.21)
rod((0,0,8),(-6,0,6),.17,shade)
for i in range(6):
 p=(-i,0,8-i/3)
 add([p,(-i-1,0,7.67-i/3),(-i-.8,-1,4-i/3+sin(i))],[(0,1,2),(2,1,0)],bone if i%2 else A)
finish('Wreck')
# Sandbar, coconut grove
shape((0,0,0),[(-6,11,9),(-.85,9,7),(0,6,5)],'ffdb86',11)
for j in range(4):ball((R(-5,5),R(-3,3),-.16),(2.92,2.5,.84),'64bf4f',8,4)
finish('Sandbar')
for i in range(8):rod((.024*i*i,0,i),(.024*(i+1)**2,0,i+1.05),.41-.024*i,[wood,honey][i%2],.32-i*.019)
def crown(z,x,r,n):
 for j in range(n):
  a=2.4*j
  def leaf(i,f):
   t=i/6
   return(x+cos(a)*t*r-sin(a)*f*sin(t*pi),sin(a)*t*r+cos(a)*f*sin(t*pi),z+sin(t*pi)*r*.345-t*(j%4)*.77-.46*abs(f))
  for i in range(6):
   for s in [-1,1]:
    add([leaf(i,0),leaf(i+.3,s),leaf(i+1,s*.65),leaf(i+1,0)],[(0,1,2,3),(3,2,1,0)],['047167','119d61','47bb43',lime][(j+(s==1))%4])
crown(8,1.55,4.18,11)
for i in range(4):ball((1.55+cos(i*1.57)*.5,.51*sin(i*1.57),7.61),(.39,.39,.52),wood,7,4)
finish('Coconut')
shape((0,0,0),[(-1.36,1.12,1.12),(0,1.38,1.38),(1.36,1.12,1.12)],honey,12)
for j in range(12):
 a=tau*j/12
 path([(1.11*cos(a),1.11*sin(a),-1.31),(1.36*cos(a),1.36*sin(a),0),(1.11*cos(a),1.11*sin(a),1.31)],.044,shade)
for h,r in [(-1.26,1.22),(-.52,1.37),(.52,1.37),(1.26,1.22)]:cyl(0,0,h-.11,.22,r,N,n=12)
skull(0,-1.36,0,.59)
finish('Cask')
# Oversized iron anchor with gold flukes
rod((0,0,-1.3),(0,0,1.51),.24,B)
rod((-1.19,0,.86),(1.19,0,.86),.18,G)
for i in range(14):
 def pt(k):return (.47*cos(k*tau/14),0,1.76+.47*sin(k*tau/14))
 rod(pt(i),pt(i+1),.106,G)
for s in [-1,1]:
 path([(0,0,-1.31),(s*1.06,0,-1.13),(s*1.58,0,-.6)],.26,B)
 rod((s*1.4,0,-.81),(s*1.73,0,-.06),.43,G,.01,5)
disc(0,-.22,.21,.45,G)
finish('Anchor')
for s in [-1,1]:
 x=7.64*s
 cyl(x,0,-9,19,.51,wood)
 for h in [1,1.33,5.67,7.87,8.26,9.81]:cyl(x,0,h,.26,.61,G)
 rod((x,0,9.22),(s*3,0,7.6),.09,N)
 box((x,-.61,5.21),(2.88,.14,4.58),N)
 skull(x,-.78,5.31,1.19)
box((0,0,7.71),(18,1,.71),wood)
box((0,0,7.96),(18,1.1,.21),G)
finish('CorsairGate')
for h,r,c in [(-5,.21,wood),(.84,.23,shade),(1.07,.25,G)]:cyl(0,0,h,5.92 if h<0 else .24,r,c,n=7)
finish('Bollard')
# Kraken mantle, luminous eyes and beak
purple='802785';coral='e03b72';rose='ff8191'
shape((0,0,0),[(-14,4.4,4.2),(1,4.82,4.41),(6,5.17,4.52),(9,4.38,3.96),(11,2.69,2.1),(11.8,.31,.32)],purple,18)
for i in range(17):
 a=i*2.4
 ball((4.47*cos(a),4.1*sin(a),6.47+2.39*sin(i*1.2)),(.51,.47,.65),coral,8,5)
for s in [-1,1]:
 ball((s*2.19,-3.7,5.76),(1.83,1.34,1.88),N)
 ball((s*2.16,-4.08,5.8),(1.53,1.38,1.5),'ffac19')
 ball((s*1.97,-5.25,5.67),(.46,.31,1.09),N)
 ball((s*1.94,-5.55,6.16),(.21,.17,.23),W)
 rod((s*.5,-4.86,6.25),(s*3.89,-3.96,7.62),.55,coral,.63)
 rod((s*3.86,0,7.42),(s*5.67,0,10.36),1,coral,.02)
shape((0,-4.16,1.19),[(0,.16,.22),(2,1.29,1.69),(3,.4,.94)],G)
finish('Kraken')
# Ancient forest with buttress roots, ferns, flowers and lava flows
for i in range(7):
 a=i*2.4
 rod((cos(a)*3.2,sin(a)*3.2,-.38),(0,0,4),.62,'48263b',1.22)
 rod((0,0,6),(3.1*cos(a),3.1*sin(a),10),.72,wood,.48)
 for j in range(2):
  ball((cos(a)*3,sin(a)*3,10+i*.29+j*1.48),(4.3,4.3,2.76-j*.66),['104451','187057','249050','50b44f'][(i%2)*2+j],8,5)
cyl(0,0,-6,17,1.87,shade,.833)
for i in range(3):
 x=i*1.01-2
 path([(x,-2.14,11),(x,-2.33,6+i),(x+.81,-2.48,5+i),(x+1.88,-2.25,11)],.09,'2b8854')
finish('Canopy')
crown(.72,0,2.58,8)
for i in range(6):
 a=i*2.4
 ball((cos(a),sin(a),1.45),(.42,.39,.67),A if i%2 else 'ffab29',6,4,rot(a))
finish('Cycad')
shape((0,0,0),[(-17,6.8,6.3),(-1,5.9,5.7),(0,5.2,5.3)],'443449',8)
cyl(0,0,-.71,.93,5.75,'307353',5.35,9)
finish('Bank')
shape((0,0,0),[(-18,32,32),(2,31,31),(18,16,16),(35,8.6,8.6)],'553349',16)
for i in range(16):
 a=i*tau/16
 for w,c in [(1.22,'f53815'),(.47,'ffb51d')]:
  def lava(r,z,j=0):return (r*cos(a+j),r*sin(a+j),z)
  path([lava(8.71,35),lava(13,27,.088),lava(16.5,18),lava(24,11,.14),lava(32,1,.09)],w,c)
cyl(0,0,34.5,1.3,8.7,'ff6218',8.06,18)
cyl(0,0,35.7,.28,7.94,Y,n=18)
finish('Volcano')
for s in [-1,1]:
 pts=[(s*x,0,z) for x,z in [(8,-3),(7.6,3),(6.51,6.8),(3.64,9),(0,9.52)]]
 path(pts,.51,bone)
 for p in pts[1:]:ball(p,(.64,.71,.67),bone)
 for i in range(3):
  x=2+1.22*i;rod((x*s,0,9.4-.4*i),(x*s,0,7.71-.73*i),.43,bone,.03)
finish('Rib')
ball((0,0,0),(1.35,1.45,1.37),shade,9,6)
for j in range(14):
 a=j*2.4;z=sin(j*1.8)
 ball((1.11*cos(a)*cos(z),1.11*sin(a)*cos(z),sin(z)),(.44,.42,.49),'ff6316' if j%3 else G,6,4)
finish('Meteor')
# Tyrannosaurus. Local -Y points toward the nose. Jaw, legs, feet and tail pivot independently.
hide='cd4a26';belly='ffb960';stripe='712335';crest='ec722e'
ball((0,0,.26),(1.73,3.41,1.98),hide,16,10)
ball((0,-1.01,-.38),(1.54,2.32,1.43),belly,14)
rod((0,-1.78,.55),(0,-3.23,2.42),1.57,hide,1.18,14)
for j in range(8):
 y=-2.28+j*.65
 rod((0,y,1.67),(0,y+.33,2.83-.185*abs(y)),.4,stripe,.02)
 for s in [-1,1]:
  rod((s*.99,y,1.72),(s*1.79,y+.37,.021),.31,stripe,.05)
for s in [-1,1]:
 rod((1.21*s,-2,.27),(s*1.7,-2.73,-.54),.34,hide,.23)
 rod((s*1.7,-2.73,-.54),(s*1.8,-3.69,-.17),.236,crest,.168)
 for j in range(2):rod((s*(1.74+j*.15),-3.67,-.17),(s*(1.86+j*.17),-4.16,-.42),.106,bone,.015)
finish('RexTorso')
ball((0,-.4,.74),(1.66,1.83,1.69),hide,14,8)
shape((0,-2.19,0),[(0,1.5,1.77),(.34,1.67,1.88),(1.42,1.43,1.67),(1.81,.87,1.33)],crest,12)
ball((0,-2.35,-.012),(1.46,1.74,.22),'641938',14)
for s in [-1,1]:
 ball((s*1.14,-1.97,1.92),(.658,.64,.72),stripe)
 ball((s*1.17,-2.31,1.92),(.53,.414,.535),G)
 ball((s*1.15,-2.685,1.91),(.158,.135,.343),N)
 rod((s*.54,-2.69,2.1),(s*1.82,-2.29,2.61),.218,hide,.353)
 ball((s*1.125,-2.819,2.01),(.075,.056,.078),W)
 for i in range(3):
  ball((s*(1.51-i*.073),-2.12-.4*i,.63),(.166,.139,.155),'a33b29',7,4)
 ball((s*.74,-3.69,.97),(.216,.195,.183),shade)
 for j in range(7):
  y=-.93-.46*j;x=1.37-.54*max(0,j-4)/2
  rod((s*x,y,.14),(s*x*.98,y-.09,-.52-.13*(j%2)),.203,bone,.018)
for x in [-.61,-.21,.21,.61]:rod((x,-3.85,.14),(x,-3.93,-.52),.19,bone,.01)
finish('RexHead')
ball((0,-1.81,-.48),(1.38,2.09,.564),hide,14)
ball((0,-2.1,-.24),(1.22,1.81,.31),'8d2144',14)
ball((0,-2.29,-.052),(.83,1.29,.219),P)
for s in [-1,1]:
 for j in range(7):
  rod((s*1.16,-.9-.4*j,-.25),(s*1.1,-.93-.4*j,.29),.157,bone,.014)
finish('RexJaw')
ball((0,-.27,-.71),(1,1.37,1.67),hide)
rod((0,-.87,-1.62),(0,.66,-2.89),.79,hide,.48)
rod((0,.66,-2.89),(0,.31,-4.1),.48,crest,.31)
for j in [-1,0,1]:
 rod((0,.39,-4.05),(j*.47,-1.13,-4.15),.34,hide,.22)
 rod((j*.47,-1.13,-4.15),(j*.55,-1.59,-4.19),.24,bone,.017)
finish('RexLeg')
rod((0,0,0),(0,2.61,.24),1.33,hide,.81)
rod((0,2.61,.24),(0,5.87,1.28),.85,crest,.37)
rod((0,5.87,1.28),(0,8.78,1.15),.39,hide,.02)
finish('RexTail')
bpy.ops.export_scene.gltf(filepath=str(root.parent/'public/islands.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_materials='NONE')
for i,ob in enumerate(bpy.data.objects):ob.location=((i%5-2)*30,(i//5)*28,0)
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active;space.shading.color_type='VERTEX'
   space.region_3d.view_distance=115
   space.region_3d.view_location=(0,45,4)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Islands.blend'))
