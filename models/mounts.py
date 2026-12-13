"""Mount meshes, deform weights and one 24-frame loop per rig.
Executed by build.py in Blender. Local coordinates: +Y faces down the road.
"""
from collections import defaultdict

CROCO='1b9181'
MINT='98e3bd'
INK='15172c'
PEARL='fffae5'
RED='dc3425'
COPPER='f5992e'
SCENE=bpy.context.scene
SCENE.render.fps=24
SCENE.frame_start=1
SCENE.frame_end=24
rigs={}
def start_animal(i,label):
 global animal, bones, weights, motion, cursor, prefix
 animal=i
 prefix=label+'_'
 bones={}
 weights=defaultdict(list)
 motion={}
 cursor=0
 joint('Back',(0,0,0),None)

def joint(name,p,parent='Back',move=None):
 bones[name]=(Vector(p),parent)
 if move:motion[name]=move

def bind(target):
 global cursor
 for idx in range(cursor,len(v)):
  w=target(v[idx]) if callable(target) else target
  for key,factor in ({w:1.0} if isinstance(w,str) else w).items():
   if factor>0.00001:weights[key].append((idx,factor))
 cursor=len(v)

def finish_animal():
 bind('Back')
 finish('Mount'+str(animal))
 mesh=bpy.data.objects['Mount'+str(animal)]
 arm=bpy.data.armatures.new(prefix+'Skeleton')
 rig=bpy.data.objects.new(prefix+'Rig',arm)
 bpy.context.collection.objects.link(rig)
 rigs[animal]=rig
 bpy.context.view_layer.objects.active=rig
 bpy.ops.object.mode_set(mode='EDIT')
 for key,(p,parent) in bones.items():
  bone=arm.edit_bones.new(prefix+key)
  bone.head=p
  bone.tail=p+Vector((0,.155,0))
  if parent:bone.parent=arm.edit_bones[prefix+parent]
 bpy.ops.object.mode_set(mode='OBJECT')
 for key,vs in weights.items():
  group=mesh.vertex_groups.new(name=prefix+key)
  hard=[]
  for idx,t in vs:
   if t>=.99999:hard.append(idx)
   else:group.add([idx],t,'REPLACE')
  if hard:group.add(hard,1,'REPLACE')
 mesh.parent=rig
 mesh.modifiers.new('Deform','ARMATURE').object=rig
 rig.animation_data_create()
 rig.animation_data.action=bpy.data.actions.new(prefix+{0:'Flight',5:'Swim',6:'Scuttle',7:'Pulse',8:'Canter'}.get(animal,'Run'))
 for frame in range(1,26):
  phase=tau*(frame-1)/24
  for key,calc in motion.items():
   part=rig.pose.bones[prefix+key]
   part.rotation_mode='XYZ'
   part.rotation_euler=calc(phase)
   part.keyframe_insert(data_path='rotation_euler',frame=frame,group=key)
   if key=='Back':
    part.location=(0,0,bounce(phase))
    part.keyframe_insert(data_path='location',frame=frame,group=key)
 arm.display_type='STICK'
 rig.show_in_front=False
 rig.hide_render=False

# Cross-section loft. Each station is centre (x,y,z), half width and half height.
def loft(rows,color,n=16,axis=(0,1,0)):
 axis=Vector(axis).normalized()
 across=axis.cross(Vector((0,0,1)))
 if across.length<.01:across=Vector((1,0,0))
 across.normalize()
 up=across.cross(axis).normalized()
 verts=[];faces=[]
 for j,(x,y,z,w,h) in enumerate(rows):
  base=Vector((x,y,z))
  for k in range(n):
   a=tau*k/n
   pt=base+across*(w*cos(a))+up*(h*sin(a))
   verts.append(pt)
   if j:
    b=j*n+k;e=j*n+(k+1)%n
    faces.append((b-n,b,e,e-n))
 faces.extend([tuple(range(n)),tuple(reversed(range(len(verts)-n,len(verts))))])
 if callable(color):
  # Preserve crisp boundaries between colour patches, with no vertex bleed.
  for face in faces:
   points=[verts[k] for k in face]
   mid=sum(points,Vector((0,0,0)))/len(points)
   add(points,[tuple(range(len(face)))],color(*mid))
 else:add(verts,faces,color)

def chain(key,origin,axis,step,count,osc):
 axis=Vector(axis).normalized();origin=Vector(origin)
 for i in range(count):
  joint(key+str(i),origin+axis*i*step,'Back' if not i else key+str(i-1),
        lambda t,i=i:osc(t,i))
 def blend(p):
  u=min(count-1.001,max(-1,(Vector(p)-origin).dot(axis)/step))
  k=floor(u);b=u-k
  return {'Back' if k<0 else key+str(k):1-b,key+str(k+1):b}
 return blend

def eye(x,y,z,s,scale=1,iris=G):
 def dot(dx,dy,dz,w,h,c):
  ball((s*(x+dx*scale),y+dy*scale,z+dz*scale),(w*scale,w*scale,h*scale),c,10,6)
 dot(0,0,0,.105,.119,INK)
 dot(.021,.029,.003,.091,.101,iris)
 dot(.044,.049,.006,.067,.079,INK)
 dot(.082,.072,.052,.027,.027,'ffffff')

def saddle(z,w):
 ball((0,0,z-.056),(w+.015,.494,.122),N,16)
 ball((0,0,z-.021),(w,.472,.115),G,16)
 ball((0,0,z+.013),(w-.016,.461,.109),'8e2230',16)
 ball((0,0,z+.046),(w-.054,.405,.108),N,16)
 for s in (-1,1):
  box((s*(w-.02),-.097,z-.12),(.064,.316,.284),S,rot(-s*.17))
  for y in [-.219,.028]:rod((s*w,y,z-.24),(s*w,y,z-.011),.017,G)
  ball((s*(w+.028),-.096,z-.122),(.039,.063,.066),G)
  rod((s*(w+.021),-.219,z-.215),(s*(w+.021),-.217,z-.364),.024,G,.042)
 bind('Back')

def legs(kind,height,x,front,rear):
 # Planar two-link IK keeps the soles level during contact. The two sides
 # use a diagonal trot for the crocodile, a staggered gallop for mammals.
 croc=kind==3;fox=kind==1
 for s in [-1,1]:
  for j,y in enumerate([front,rear]):
   key=('L' if s<0 else 'R')+str(j)
   pivot=Vector((s*x,y,-.04))
   gap=height-.125
   spread=.27 if croc else .075
   length=gap*.608
   direction=1 if j==0 else -1
   phase=(pi if s<0 else 0)+j*pi if croc else (s*.371+j*2.932)
   stride=.225 if croc else (.352 if fox else .25)
   def angles(t,direction=direction,phase=phase):
    t+=phase
    dy=-stride*cos(t)
    dz=gap+bounce(t-phase)-(.16 if croc else .21)*max(0,sin(t))**1.45
    a=atan2(dy,dz)
    b=acos(min(1,max(.1,hypot(dy,dz)/(2*length))))
    return a-direction*b,2*direction*b,-a-direction*b
   knee=pivot+Vector((s*spread,0,-length))
   foot=knee+Vector((s*spread*.16,0,-length))
   for k,p in enumerate([pivot,knee,foot]):
    joint(key+str(k),p,'Back' if k==0 else key+str(k-1),lambda t,k=k,fn=angles:(fn(t)[k],0,0))
   fur={1:'e4731c',3:'2aa886',4:'945032'}[kind]
   dark={1:'4a282e',3:'207d6d',4:'402333'}[kind]
   rod(pivot,knee,.155,fur,.104)
   ball(pivot.lerp(knee,.18),(.18,.186,.228),fur)
   ball(knee,(.115,.116,.117),dark)
   bind(key+'0')
   rod(knee,foot,.105,dark,.072)
   rod(knee.lerp(foot,.57),knee.lerp(foot,.694),.092,G if not croc else MINT)
   bind(key+'1')
   ball(foot+Vector((0,.057,0)),(.116,.166,.087),dark)
   for k in [-1,0,1]:
    pt=foot+Vector((k*.081,.119-abs(k)*.025,-.014))
    ball(pt,(.052,.096,.064),dark if not croc else 'f8c362',7,4)
    if croc:rod(pt,pt+Vector((k*.043,.144,-.026)),.052,Y,.004)
   bind(key+'2')

# Crane
start_animal(0,'Crane')
bounce=lambda t:-.048*sin(t)
motion['Back']=lambda t:(.024*cos(t),0,0)
joint('Neck',(0,.574,.122),move=lambda t:(-.052*cos(t),0,.025*sin(t)))
ball((0,0,0),(.436,.82,.373),W,16,9)
ball((0,.04,.21),(.443,.47,.196),N)
ball((0,0,.174),(.466,.5,.15),G)
bind('Back')
path([(0,.53,.11),(0,.86,.53),(0,1.18,.81)],.139,N)
ball((0,1.22,.82),(.17,.237,.164),W)
ball((0,1.24,.943),(.122,.16,.068),A)
rod((0,1.37,.81),(0,1.98,.76),.088,G,.004)
for s in [-1,1]:
 ball((s*.15,1.254,.835),(.026,.047,.038),K)
 ball((s*.127,1.302,.865),(.06,.108,.074),N)
 ball((s*.177,1.337,.887),(.018,.022,.021),Y)
 rod((s*.046,1.41,.81),(s*.027,1.795,.763),.016,N,.004)
 bind('Neck')
 for i in range(3):rod((s*.121*i,-.35,0),(s*(.092+i*.073),-1.155+i*.083,-.25),.151,B if i==2 else N,.027)
 bind('Back')
 joint('Leg'+str(s),(s*.12,-.428,-.132),move=lambda t,s=s:(.053*sin(t+s),0,.047*s*cos(t)))
 path([(s*.124,-.428,-.132),(s*.144,-1.15,-.32),(s*.16,-1.98,-.491)],.031,K)
 ball((s*.144,-1.154,-.316),(.047,.058,.046),N,7,5)
 bind('Leg'+str(s))
 joint('Toe'+str(s),(s*.16,-1.946,-.49),'Leg'+str(s),lambda t,s=s:(.129*sin(t+s),0,.069*s*cos(t)))
 for k in [-1,0,1]:rod((s*.16,-1.96,-.49),(s*.164+.079*k,-2.22,-.558),.028,K,.006)
 bind('Toe'+str(s))
rod((0,-.36,.148),(0,-1.21,-.217),.198,W,.022)
bind('Back')
# Curved leading edge, separate broad black flight feathers and scalloped coverts.
for s in [-1,1]:
 ball((s*.49,.034,.045),(.562,.388,.154),W,14)
 for layer in [0,1]:
  for i in range(18):
   u=i/17;x=.208+u*2.003
   y=.343-.531*u**2;z=.086+.149*sin(pi*u)-.143*u**3
   span=(1.198-.363*u**2)*(.786+.214*sin(pi*u))
   width=.11-.031*u
   if layer:span*=.54+.04*sin(i*4);z+=.059
   # Each rib curves down at its trailing edge.
   pts=[];faces=[]
   for k,(frac,w) in enumerate([(0,.19),(.145,.819),(.417,1),(.817,1),(.962,.85),(1,.165)]):
    for l in range(8):
     a=tau*l/8
     pts.append((s*(x+.225*frac*u+width*w*cos(a)),y-span*frac,z+.067*w*sin(a)-.199*frac**2))
     if k:
      b=k*8+l;c=k*8+(l+1)%8
      faces.append((b-8,c-8,c,b) if s==1 else (b,c,c-8,b-8))
   add(pts,faces,W if layer or i<10 else '171933')
 root='Shoulder'+str(s)
 tip='Tip'+str(s)
 joint(root,(s*.204,0,0),move=lambda t,s=s:(.041*cos(t),-s*(.134+.47*sin(t)),s*.073*cos(t)))
 joint(tip,(s*1.241,0,0),root,lambda t,s=s:(.066*cos(t),s*.278*cos(t-.28),s*.081*sin(t)))
 def wing_weights(pt):
  z=min(1,max(0,(abs(pt[0])-.92)/.611))
  return {root:1-z,tip:z}
 bind(wing_weights)
finish_animal()

def mammal(fox):
 global bounce
 start_animal(1 if fox else 4,'Kitsune' if fox else 'Tanuki')
 coat='ed7b21' if fox else '995035'
 shade='bf431b' if fox else '5d3031'
 dark='3a2231'
 bounce=lambda t:.054*sin(2*t-.5)+.021*sin(t)
 motion['Back']=lambda t:(.032*sin(t),.025*cos(t),.039*sin(t))
 loft([(0,-.814,.056,.042,.06),(0,-.724,.03,.316,.278),(0,-.47,.012,.45,.414),
  (0,-.12,0,.426,.391),(0,.233,0,.457,.438),(0,.516,.065,.411,.432),
  (0,.669,.165,.36,.348),(0,.79,.247,.229,.214)],
  lambda x,y,z:PEARL if z<-.213 else coat if z>-.085 else shade)
 ball((0,.579,.278),(.453,.318,.323),PEARL,14)
 for s in [-1,1]:
  for k in range(3):rod((s*.279,.527,.328-k*.097),(s*(.539-.041*k),.374,.269-k*.143),.121,PEARL,.008)
 rod((0,.565,.291),(0,.597,.372),.415,S,n=16)
 ball((0,.944,.327),(.076,.061,.082),G)
 bind('Back')
 saddle(.345,.465)
 joint('Head',(0,.589,.329),move=lambda t:(-.047*sin(t*2),.034*sin(t),.064*sin(t)))
 ball((0,.77,.556),(.438,.391,.386),coat,16,8)
 for s in [-1,1]:
  if fox:
   loft([(s*.221,.705,.714,.198,.135),(s*.287,.655,.971,.129,.105),(s*.372,.627,1.212,.014,.018)],coat,10,(0,0,1))
   rod((s*.271,.827,.824),(s*.352,.726,1.115),.089,dark,.008)
   rod((s*.341,.636,1.12),(s*.37,.628,1.216),.047,dark,.007)
   for k in range(2):rod((s*.251,.806,.535-k*.119),(s*(.571-k*.053),.732,.604-k*.196),.141,PEARL,.009)
  else:
   ball((s*.314,.674,.838),(.159,.116,.183),dark)
   ball((s*.314,.754,.84),(.107,.067,.121),'eab08b')
   ball((s*.223,1.021,.595),(.216,.115,.134),dark,12,6,rot(s*.36))
  ball((s*.181,1.02,.453),(.237,.181,.131),PEARL)
  eye(.243,1.069,.622,s,.824)
  rod((s*.183,1.093,.701),(s*.324,1.034,.771),.032,dark,.011)
  if fox:rod((s*.275,1.157,.517),(s*.384,1.096,.544),.021,A,.005)
 ball((0,1.139,.491),(.177,.195,.129),PEARL)
 ball((0,1.307,.55),(.091,.072,.062),INK)
 if fox:
  for y,z in [(.915,.869),(1.002,.805)]:ball((0,y,z),(.042,.061,.064),W,6,4)
 else:
  rod((0,.688,.917),(.25,.588,1.057),.023,'416847')
  ball((.186,.677,.973),(.27,.122,.038),'7ebc55',9,4,rot(-.264))
 bind('Head')
 legs(animal,.841 if fox else .784,.42 if not fox else .346,.398,-.445)
 for k in ([-1,0,1] if fox else [0]):
  origin=Vector((.126*k,-.569,.016))
  axis=Vector((k*.804,-1,.29 if k else .336)).normalized()
  fn=chain('Brush'+str(k+1)+'_',origin,axis,.323,5,
   lambda t,j,k=k:(-.082*sin(t*2-j*.54+k*.806),0,.152*sin(t-.519*j+.64*k)))
  rows=[]
  for i in range(23):
   t=i/22
   radius=(.052+.201*sin(pi*t)**.61) if fox else (.09+.182*sin(pi*t)**.53)
   if t>.87:radius*=max(.06,((1-t)/.13)**.41)
   center=origin+axis*(t*1.472)+Vector((k*.17*t*t,0,.086*sin(t*pi)))
   rows.append((*center,radius*.878,radius))
  def marking(x,y,z):
   u=(Vector((x,y,z))-origin).dot(axis)
   if fox:return PEARL if u>1.067+.038*cos(x*49) else coat
   return dark if int(u*5.3)%2 or u>1.27 else 'bb7041'
  loft(rows,marking,12,axis)
  bind(fn)
 finish_animal()

mammal(True)
mammal(False)

def crocodile():
 global bounce
 start_animal(3,'Crocodile')
 bounce=lambda t:.022*sin(2*t)
 motion['Back']=lambda t:(.023*sin(2*t),.044*cos(t),.074*sin(t))
 joint('Neck',(0,.58,.023),move=lambda t:(.049*cos(t*2),0,-.112*sin(t)))
 swing=chain('Caudal',(0,-.48,-.022),(0,-1,0),.246,9,lambda t,i:(.021*sin(t*2-.39*i),0,.201*sin(t-.483*i)))
 def skin(x,y,z):
  if z<-.136-.041*cos(y*4) and y>-1.72:return MINT
  if z<-.204:return MINT
  return '217e72' if z<.074 else '249b83'
 rows=[(0,.864,.051,.348,.281),(0,.673,.022,.414,.341),(0,.42,.02,.483,.357),(0,.1,.016,.511,.408),(0,-.222,0,.52,.416)]
 for i in range(32):
  a=i/31
  w=.472*(1-a)**.704+.009
  rows.append((0,-.429-2.19*a,-.029-.104*sin(pi*a),w,w*.795))
 loft(rows[::-1],skin,18)
 # Raised dorsal plates and alternating scutes on either flank.
 for k in range(11):
  u=k/11; y=-.424-.195*k;w=.469*(1-u)**.704
  z=-.031-.104*sin(pi*u)
  p=z+w*.766
  loft([(0,y,p-.038,w*.278,.128),(0,y-.021,p+.063,w*.204,.076),
        (0,y-.091,p+.117*(1-u)+.058,.014,.012)],'d93932',8,(0,0,1))
  for s in [-1,1]:
   ball((s*w*.634,y+.038,z+w*.559),(.087*w*2,.114,.049),'177967',7,4,rot(s*.54))
   ball((s*w*.862,y-.044,z+w*.329),(.066*w*2,.083,.031),'51bf92',7,4,rot(s*1.09))
 for k in range(7):
  y=-.48+.16*k
  for s in [-1,1]:
   ball((s*.476,y,.012),(.041,.073,.06),'13635d',7,4)
 bind(swing)
 saddle(.34,.526)
 legs(3,.619,.422,.419,-.441)
 loft([(0,.478,.101,.313,.271),(0,.745,.211,.465,.329),(0,.967,.225,.412,.243),
  (0,1.161,.183,.358,.172),(0,1.484,.152,.331,.145),(0,1.706,.165,.354,.156),
  (0,1.826,.159,.267,.114),(0,1.893,.14,.112,.061)],CROCO,16)
 for s in [-1,1]:
  ball((s*.253,.837,.432),(.193,.207,.217),'2da888',10)
  eye(.314,.966,.469,s,1.022)
  rod((s*.205,.986,.587),(s*.395,.806,.625),.074,'136458',.048)
  ball((s*.174,1.669,.275),(.095,.127,.076),'3fb794')
  ball((s*.174,1.718,.328),(.049,.066,.029),N)
  for i in range(5):
   y=1.09+i*.148
   rod((s*.308,y,.083),(s*.319,y+.023,-.054),.052,PEARL,.007)
  # Gold whisker ornaments seen above the long nose.
  path([(s*.274,1.43,.191),(s*.447,1.42,.288),(s*.731,1.109,.324),(s*.849,1.106,.412)],.023,G)
  ball((s*.359,.758,.144),(.131,.221,.078),'19786c')
  rod((s*.376,.664,.337),(s*.449,.497,.613),.074,Y,.006)
 bind('Neck')
 joint('Jaw',(0,.809,.048),'Neck',lambda t:(-.078-.069*cos(2*t),0,0))
 loft([(0,.723,.03,.244,.065),(0,1.01,-.003,.356,.119),(0,1.597,-.049,.317,.106),(0,1.811,-.047,.221,.086),(0,1.863,-.038,.069,.034)],MINT)
 ball((0,1.396,.023),(.294,.457,.048),'7b2f40')
 for s in [-1,1]:
  for k in range(4):rod((s*(.31-k*.01),1.18+.163*k,-.018),(s*(.316-k*.012),1.18+.163*k,.114),.047,PEARL,.004)
 bind('Jaw')
 finish_animal()
crocodile()

def koi():
 global bounce
 start_animal(5,'Koi')
 bounce=lambda t:.068*sin(2*t+.48)
 motion['Back']=lambda t:(.036*sin(t*2),.078*sin(t+.55),.113*sin(t))
 fn=chain('Spine',(0,-.31,0),(0,-1,0),.23,7,lambda t,k:(.034*cos(2*t-k*.61),.021*cos(t-k*.58),.203*sin(t-.61*k)))
 def red_white(x,y,z):
  if z<-.248 and y>-.971:return PEARL
  f=y+.068*sin(8*x+4*z)+.045*sin(17*z)
  if f>.669 and f<1.126 and z>.102:return 'f04126'
  if .21<f<.54 or -.748<f<-.385 or -1.27<f<-1.062:return RED
  return PEARL
 rings=[(-1.666,.059,.096),(-1.53,.103,.137),(-1.263,.145,.163),(-1.009,.213,.238),
  (-.716,.321,.33),(-.349,.43,.439),(0,.473,.479),(.324,.482,.489),(.633,.445,.452),(.912,.373,.411),(1.09,.312,.295),(1.203,.194,.204),(1.245,.093,.092)]
 rows=[]
 for (y,w,h),(y1,w1,h1) in zip(rings,rings[1:]):
  for j in range(3):
   u=j/3
   rows.append((0,y*(1-u)+y1*u,0,w+(w1-w)*u,h+(h1-h)*u))
 rows.append((0,1.245,0,.093,.092))
 loft(rows,red_white,22)
 # Small curved scales and gill crescents
 for s in [-1,1]:
  for j in range(6):
   y=-.8+j*.201;w=.475-.22*y*y
   for i in [-1,0,1]:
    z=i*.106
    u=w*(1-(z/w)**2)**.5
    if j<2:u-=.018
    a=y-.048*(i%2)
    ball((s*(u-.015),a,z),(.024,.059,.049),'efcc94' if red_white(s*u,a,z)==PEARL else 'b02019',8,4)
  ball((s*.392,.648,.006),(.079,.143,.229),'cd3822')
  ball((s*.407,.688,.014),(.066,.135,.211),PEARL)
  eye(.338,.94,.09,s,1.106,'ffb329')
  path([(s*.148,1.211,-.037),(s*.303,1.277,-.092),(s*.494,1.189,-.157),(s*.529,.98,-.101)],.019,COPPER)
 ball((0,1.204,-.034),(.191,.085,.099),'f19e67')
 ball((0,1.278,-.032),(.131,.019,.052),S)
 for j in range(5):
  a=-.562-.112*j;z=.359-.034*j
  rod((0,a,z-.119),(0,a-.168,z+.146-.018*j),.071,'f75d34',.018)
 bind(fn)
 joint('Fluke',(0,-1.54,0),'Spine5',lambda t:(.049*cos(t),0,.377*sin(t-3.74)))
 for s in [-1,1]:
  loft([(0,-1.492,0,.059,.069),(0,-1.698,s*.079,.069,.12),
   (0,-1.907,s*.176,.066,.164),(0,-2.171,s*.297,.043,.123),(0,-2.41,s*.427,.009,.018)],
   lambda x,y,z:RED if y< -2.08 or abs(z)>.282 else PEARL,12,(0,-1,0))
  for k in range(3):
   for side in [-1,1]:
    rod((side*.058,-1.693,s*.061),(side*.038,-2.159,s*(.201+.074*k)),.009,'eda366',.006,5)
 bind('Fluke')
 for s in [-1,1]:
  joint('Fin'+str(s),(s*.38,.312,-.037),move=lambda t,s=s:(.13*sin(t),s*(.24+.49*sin(t*2+.24*s)),s*.218*cos(2*t)))
  loft([(s*.351,.362,-.053,.053,.046),(s*.566,.241,-.072,.218,.081),
    (s*.79,.046,-.113,.24,.062),(s*.977,-.146,-.126,.167,.044),(s*1.073,-.352,-.127,.012,.022)],
    lambda x,y,z:RED if abs(x)<.91 else 'fc7552',12,(s,0,0))
  for j in range(4):
   rod((s*.448,.32,-.018),(s*(.782+.056*j),.201-.126*j,-.062),.012,'ff945b',.006,5)
  bind('Fin'+str(s))
 saddle(.426,.493)
 finish_animal()
koi()

def beetle():
 global bounce
 start_animal(2,'Kabuto')
 bounce=lambda t:.026*sin(2*t)
 motion['Back']=lambda t:(.022*cos(t*2),.033*sin(t),.026*cos(t))
 ball((0,-.033,-.07),(.598,.961,.421),'1d1838',18,10)
 ball((0,.546,.082),(.595,.468,.429),'33316b',16,9)
 rod((0,.909,.094),(0,1.321,.351),.183,N,.105)
 rod((0,1.32,.351),(0,1.43,.747),.118,N,.082)
 for s in [-1,1]:
  rod((0,1.43,.719),(s*.207,1.509,.947),.081,N,.009)
  rod((s*.403,.613,.174),(s*.551,1.001,.579),.114,N,.039)
  rod((s*.551,1.001,.579),(s*.472,1.123,.742),.046,G,.009)
  eye(.384,.838,.142,s,.936,'ff8826')
  path([(s*.164,.954,.046),(s*.331,1.212,.087),(s*.246,1.32,.176)],.045,INK)
 bind('Back')
 saddle(.411,.489)
 for s in [-1,1]:
  joint('Shell'+str(s),(s*.119,.313,.33),move=lambda t,s=s:(0,-s*.025*(1+sin(2*t)),s*.024*sin(2*t)))
  ball((s*.302,-.309,.019),(.357,.839,.463),'4e4192',18,10)
  ball((s*.313,-.296,.107),(.333,.783,.411),'514daa',16,8)
  ball((s*.488,-.493,.431),(.071,.201,.031),'a999f1',10,5,rot(s*.474))
  ball((s*.48,-.762,.348),(.036,.052,.019),'bbbafc',7,4)
  path([(s*.066,-1.007,.038),(s*.054,-.776,.236),(s*.044,-.246,.328)],.028,N)
  bind('Shell'+str(s))
  for k in range(3):
   key='Leg'+str(s)+'_'+str(k)
   y=.506-k*.516
   hip=Vector((s*.427,y,-.092))
   knee=Vector((s*(.917+.136*(k%2)),y+.211*(1-k),.121))
   toe=Vector((s*(1.046+.163*(k%2)),y+.361*(1-k),-.642))
   phase=(k%2+(1 if s<0 else 0))*pi
   joint(key,hip,move=lambda t,s=s,p=phase:(0,-s*.176*max(0,sin(t+p)),-s*.494*cos(t+p)))
   joint(key+'Shin',knee,key,lambda t,s=s,p=phase:(.151*cos(t+p),s*(.067+.348*max(0,sin(t+p))),0))
   rod(hip,knee,.092,INK,.073)
   ball(knee,(.101,.101,.101),'342749',8,5)
   rod(hip.lerp(knee,.662),hip.lerp(knee,.756),.086,G)
   bind(key)
   rod(knee,toe,.088,INK,.042)
   for a in [.33,.55]:
    u=knee.lerp(toe,a)
    rod(u,u+Vector((s*.111,0,-.062)),.047,N,.006)
   rod(toe+Vector((0,0,.014)),toe+Vector((s*.112,.124,-.017)),.061,INK,.023)
   bind(key+'Shin')
 finish_animal()
beetle()
