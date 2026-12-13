"""Three more mounts. Called inside build.py after mounts.py.
Coordinates in metres, +Y forward. Rigid plates rotate around soft joint sockets.
"""
Z=Vector((0,0,1))
def capsule(a,b,r,c,end=None,n=10):
 a,b=Vector(a),Vector(b)
 d=b-a
 h=d.length
 e=r if end is None else end
 shape(a,[(0,r*.76,r*.76),(.14*h,r,r),(.73*h,e,e),(h,e*.7,e*.7)],c,n,d.to_track_quat('Z','Y'))

def band(a,b,u,v,r,c,n=10):
 a,b=Vector(a),Vector(b)
 rod(a.lerp(b,u),a.lerp(b,v),r,c,n=n)

def dotball(p,r,c,n=8):
 ball(p,(r,r,r),c,n,5)

def arc(points,radii,colors,n=10):
 # Loft rings normal to the centreline, keeping a continuous frame.
 pts=list(map(Vector,points))
 last=None
 for k,(p,r) in enumerate(zip(pts,radii)):
  d=(pts[min(len(pts)-1,k+1)]-pts[max(0,k-1)]).normalized()
  if last is None:
   x=d.orthogonal().normalized()
  else:x=(x-d*x.dot(d)).normalized()
  y=d.cross(x)
  ring=[p+r*(x*cos(i*tau/n)+y*sin(i*tau/n)) for i in range(n)]
  if last is not None:
   add(last+ring,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],colors[k-1])
  else:add(ring,[tuple(reversed(range(n)))],colors[0])
  last=ring
 add(last,[tuple(range(n))],colors[-1])

def scorpion():
 global bounce
 start_animal(6,'Scorpion')
 shell='ab233c';hot='ef4036';hi='ff7651';night='281934';black='16162e'
 brass='ffb53a'; ice='63fcf6'
 bounce=lambda t:.016*sin(2*t+.3)
 motion['Back']=lambda t:(.024*sin(2*t),.019*cos(t),.054*sin(t))
 # Overlapping red tergites with brass rims and paired spines.
 ball((0,-.05,-.031),(.598,1.02,.335),night,16,9)
 for j in range(5):
  u=j/4;w=.369+.245*sin(.42+u*1.96)
  y=-.937+.275*j
  ball((0,y,.028),(w,.271,.311+.072*u),shell,14,7)
  ball((0,y+.044,.052),(w+.013,.228,.3+.063*u),hot,14,7)
  for s in [-1,1]:
   a=(s*w*.83,y,.132)
   rod(a,(s*(w+.08),y-.192,.175),.089,brass,.005)
   dotball((s*w*.79,y,.244),.036,brass)
 ball((0,.526,.004),(.605,.55,.389),shell,18,9)
 ball((0,.59,.081),(.544,.516,.343),hot,16,9)
 ball((0,.864,.127),(.499,.256,.196),black,14)
 for s in [-1,1]:
  for j in range(3):
   p=Vector((s*(.15+j*.148),1.113-.063*j,.163-.031*j))
   r=.088-.015*j
   dotball(p,r,brass); dotball(p+Vector((s*.021,.019,0)),r*.87,ice)
  rod((s*.045,1.069,.219),(s*.431,.965,.331),.045,night,.067)
  arc([(s*.177,.96,.008),(s*.194,1.134,-.034),(s*.143,1.226,-.125),(s*.064,1.241,-.141)],[.093,.082,.054,.004],[night,brass,Y])
  for k in range(3):
   rod((s*(.13+.083*k),.777-.065*k,.399-.026*k),(s*(.18+.09*k),.663-.083*k,.492-.018*k),.063,shell,.004)
 bind('Back')
 saddle(.361,.557)
 for s in [-1,1]:
  for i in range(4):
   # Alternate diagonally opposite sets of legs, with a low recovery stroke.
   key='Leg'+('L' if s<0 else 'R')+str(i)
   a=Vector((s*(.382-.028*abs(i-1.5)),.427-.312*i,-.062))
   b=Vector((s*(.946-.05*abs(i-1.5)),.632-.477*i,.018))
   c=Vector((s*(1.28-.09*abs(i-1.5)),.839-.61*i,-.619))
   phi=i*pi+.28*i+(pi if s<0 else 0)
   joint(key,a,'Back',lambda t,p=phi,s=s:(0,-s*.226*max(0,sin(t+p)),-s*.298*cos(t+p)))
   joint(key+'Shin',b,key,lambda t,p=phi,s=s:(.102*cos(t+p),s*.044*sin(t+p),0))
   capsule(a,b,.105,night,.122)
   band(a,b,.68,.79,.12,brass)
   dotball(b,.124,shell)
   rod(b,b+Z*.18,.08,hot,.005)
   bind(key)
   capsule(b,b.lerp(c,.69),.101,hot,.067)
   band(b,c,.55,.606,.078,brass)
   arc([b.lerp(c,.61),b.lerp(c,.93),c],[.078,.051,.008],[night,black],7)
   bind(key+'Shin')
  # The two pincers rock asynchronously. Each has a moving inner finger.
  arm='Claw'+str(s)
  a=Vector((s*.454,.548,-.071));b=Vector((s*1.003,.832,-.106));c=Vector((s*1.01,1.322,.036))
  joint(arm,a,'Back',lambda t,s=s:(.079*sin(t+s*.9),0,s*.097*cos(t+s*1.45)))
  capsule(a,b,.182,night,.143)
  band(a,b,.57,.72,.17,brass)
  dotball(b,.172,shell)
  capsule(b,c,.173,hot,.222)
  band(b,c,.427,.56,.219,night)
  band(b,c,.546,.624,.224,brass)
  ball(c,(.329,.46,.251),shell,15,8)
  ball(c+Z*.049,(.32,.449,.233),hot,16,8)
  arc([(s*1.176,1.31,.066),(s*1.263,1.638,.096),(s*1.228,1.923,.112),(s*1.119,2.12,.115),(s*.94,2.229,.117)],[.177,.157,.118,.074,.006],[hot,hot,night,brass])
  for i in range(3):
   a=Vector((s*1.17,1.649+i*.113,.099))
   rod(a,a+Vector((-s*.122,.047,0)),.05,Y,.005)
   dotball((s*(1.155-.159*i),1.412-.021*i,.288-.032*abs(i-1)),.042,brass)
  bind(arm)
  key=arm+'Thumb'
  joint(key,(s*.88,1.47,.073),arm,lambda t,s=s:(0,0,s*(.199+.265*sin(t+s*.84))))
  arc([(s*.852,1.418,.057),(s*.776,1.641,.089),(s*.824,1.912,.101),(s*.944,2.077,.115)],[.134,.118,.071,.004],[shell,night,brass])
  bind(key)
 pts=list(map(Vector,[(0,-.788,0),(.08,-1.238,.115),(.21,-1.545,.388),(.39,-1.663,.748),(.589,-1.596,1.083),(.768,-1.357,1.335),(.837,-1.012,1.455),(.84,-.755,1.424)]))
 for i,(a,b) in enumerate(zip(pts,pts[1:])):
  tag='Tail'+str(i)
  joint(tag,a,'Back' if not i else 'Tail'+str(i-1),lambda t,i=i:(.055*sin(t-i*.663),.037*cos(t-.414*i),.042*sin(t-.482*i)))
  r=.194-.012*i
  dotball(a,r*.889,night)
  capsule(a,b,r,shell,r*.924,12)
  band(a,b,.61,.726,r*.987,brass,12)
  norm=(b-a).normalized().cross(Vector((1,0,0)))
  rod(a.lerp(b,.41)+norm*r*.68,a.lerp(b,.18)+norm*r*1.6,.07,hot,.004)
  bind(tag)
 p=pts[-1]
 ball(p,(.207,.288,.201),night,14,8)
 for s in [-1,1]:
  dotball(p+Vector((s*.17,.015,.043)),.061,ice)
 arc([p,(.85,-.506,1.406),(.843,-.325,1.276),(.817,-.261,1.105),(.789,-.267,.947)],[.156,.137,.095,.048,.005],[hot,brass,Y,PEARL])
 bind('Tail6')
 finish_animal()

scorpion()

def automaton():
 global bounce
 start_animal(7,'MechaOctopus')
 blue='147b90';cyan='22bbc2';water='77ffff';white='fff2cd'
 dark='12213d';steel='38486a';orange='f66a2b';bronze='a84329';gold='ffbc56'
 bounce=lambda t:.088*sin(t-.4)
 motion['Back']=lambda t:(.048*sin(t),.058*cos(t),.079*sin(t+.52))
 # Ceramic diving suit with a brass bezel and inset luminous eye lenses.
 shape((0,0,0),[(-.47,.48,.485),(-.374,.644,.615),(-.04,.721,.692),(.192,.69,.663),(.421,.563,.562),(.587,.346,.375)],blue,24)
 shape((0,0,0),[(.112,.702,.673),(.302,.666,.63),(.465,.552,.55),(.584,.383,.39),(.608,.26,.28)],cyan,24)
 for h,r,c,th in [(-.422,.591,steel,.076),(-.35,.677,gold,.045),(-.303,.674,bronze,.042),(.183,.704,dark,.066),(.25,.692,gold,.034),(.43,.572,white,.034)]:
  rod((0,0,h),(0,0,h+th),r,c,n=24)
 for j in range(18):
  a=j*tau/18
  dotball((.681*sin(a),.681*cos(a),.219),.03,white)
 for s in [-1,1]:
  d=Vector((.408*s,.91,.077)).normalized()
  a=Vector((s*.285,.53,.041))
  for h,k,r,c in [(-.091,.08,.256,dark),(.079,.154,.237,orange),(.151,.192,.225,gold),(.191,.206,.183,dark)]:
   rod(a+d*h,a+d*k,r,c,n=16)
  p=a+d*.192
  ball(p,(.16,.16,.085),'054264',14,7,d.to_track_quat('Z','Y'))
  dotball(p+d*.062,.105,water,12)
  dotball(p+d*.147+Vector((-.021,0,.035)),.042,'ffffff')
  # Side pressure tanks and little articulated antennae.
  a=Vector((s*.637,-.049,.056));b=a+Vector((s*.207,0,0))
  capsule(a,b,.223,white,.215,14)
  band(a,b,.516,.78,.221,orange,14)
  band(a,b,.92,1.03,.159,dark,12)
  band(a,b,1.02,1.12,.103,water,12)
  for i in range(3):
   box((s*.454,-.487,.286+i*.056),(.095,.044,.031),dark,Quaternion((0,0,1),.76*s))
 a=Vector((0,.641,-.189));b=Vector((0,.839,-.255))
 for h,k,r,c in [(0,.63,.145,dark),(.53,.86,.129,orange),(.85,1,.147,gold),(1,1.03,.092,dark)]:
  band(a,b,h,k,r,c,12)
 for r,h,c in [(.316,.661,steel),(.273,.697,orange),(.238,.726,gold),(.195,.733,dark),(.079,.785,water)]:
  rod((0,-.54,0),(0,-h,0),r,c,n=18)
 bind('Back')
 joint('Rotor',(0,-.74,0),'Back',lambda t:(0,t,0))
 for i in range(6):
  a=tau*i/6
  box((sin(a)*.134,-.746,cos(a)*.134),(.055,.03,.108),water,rot(a+.39))
 bind('Rotor')
 for s in [-1,1]:
  name='Sensor'+str(s)
  root=Vector((.489*s,-.229,.384))
  joint(name,root,'Back',lambda t,s=s:(.107*sin(t+s),s*.185*cos(t+s*.73),0))
  tip=root+Vector((.33*s,-.136,.365))
  capsule(root,tip,.071,steel,.041)
  band(root,tip,.245,.369,.076,gold)
  dotball(tip,.106,orange)
  dotball(tip+Z*.027,.089,water)
  bind(name)
 saddle(.579,.478)
 # Eight independently phased arms. Rotation axis is tangent to the chassis.
 for j in range(8):
  a=tau*(j+.5)/8
  d=Vector((sin(a),cos(a),0)); lat=Vector((cos(a),-sin(a),0))
  phase=2*a+.39*sin(a)+.18*cos(3*a)
  span=1-.078*cos(2*a)
  base=[(.404,-.325),(.684,-.425),(.944,-.621),(1.177,-.761),(1.448,-.787),(1.676,-.667),(1.779,-.489)]
  pts=[d*(r*span)+Z*h+lat*(.119*sin(k*.67+.29*j)) for k,(r,h) in enumerate(base)]
  for i,(u,vv) in enumerate(zip(pts,pts[1:])):
   tag='Tentacle%d_'%j
   def swing(t,i=i,phase=phase,a=a):
    w=t-phase-i*.816
    f=(.104+.022*i)*sin(w)+.035*cos(2*w)
    return (f*cos(a),-f*sin(a),.066*cos(w-.87))
   joint(tag+str(i),u,'Back' if i==0 else tag+str(i-1),swing)
   r=.154-i*.015
   dotball(u,r*.898,steel,9)
   capsule(u.lerp(vv,.16),u.lerp(vv,.888),r,white if i in [1,2,4] else cyan,r*.895)
   band(u,vv,.626,.751,r*.961,orange,10)
   band(u,vv,.087,.218,r*.876,dark)
   # Rubber suction pad with metal lip on the concave surface.
   center=u.lerp(vv,.471)
   normal=lat.cross((vv-u).normalized()).normalized()
   rod(center-normal*r*.51,center-normal*r*1.19,r*.688,bronze,r*.751)
   rod(center-normal*r*1.17,center-normal*r*1.27,r*.608,gold)
   rod(center-normal*r*1.26,center-normal*r*1.29,r*.404,dark)
   if i<5:
    dotball(center+normal*r*.892,r*.274,water,7)
   else:
    dotball(vv,.078,dark)
    dotball(vv+Z*.038,.068,water)
   bind(tag+str(i))
 finish_animal()

automaton()

def blossom_calf():
 global bounce
 start_animal(8,'BlossomCalf')
 cream='fff9eb';pink='ff89b5';rouge='f570a3';blush='ffadc1'
 dark='322337';brown='804435';hair='a15a3a';hoof='3a3143';bone='ced6da'
 # A gathered canter. Front and back hooves lift together with a short lead.
 bounce=lambda t:.079*sin(2*t-.92)+.044*cos(t)
 motion['Back']=lambda t:(.082*cos(t+.143),.031*sin(t),.039*cos(t-.062))
 center=Vector((0,-.114,0))
 size=Vector((.68,1.089,.651))
 ball(center,size,cream,36,22)
 # Lay irregular scalloped pink patches directly along the curved flank.
 def patch(s,y,z,ry,rz,seed):
  pts=[];faces=[]
  def point(a,r):
   w=1+.133*sin(3*a+seed)+.098*cos(5*a+seed)
   yy=y+ry*r*w*cos(a);zz=z+rz*r*w*sin(a)
   return center+Vector((s*size.x*sqrt(max(.001,1-(yy/size.y)**2-(zz/size.z)**2)),yy,zz))*1.006
  pts.append(point(0,0))
  for i in range(4):
   for j in range(30):
    pts.append(point(tau*j/30,(i+1)/4))
    b=i*30+1+j;e=i*30+1+(j+1)%30
    face=(0,b,e) if i==0 else (b-30,b,e,e-30)
    faces.append(face if s==1 else tuple(reversed(face)))
  add(pts,faces,pink)
 for s in [-1,1]:
  for row in [(-.56,.293,.346,.19,1.7),(-.726,-.156,.185,.166,.61),(.065,-.137,.263,.223,1.1),(.68,-.087,.174,.164,3.7)]:
   patch(s,*row)
 # Saddle-shaped pink marking across the rump.
 for j in range(16):
  y0=-.91+j*.044
  for k in range(18):
   def spot(y,i):
    ang=(i/18-.5)*1.77*max(.001,1-((y+.558)/.353)**2)**.45
    r=sqrt(1-(y/size.y)**2)
    return center+Vector((size.x*r*sin(ang),y,size.z*r*cos(ang)))*1.006
   add([spot(y0,k),spot(y0,k+1),spot(y0+.044,k+1),spot(y0+.044,k)],[(0,1,2,3)],pink)
 # Low-profile blanket and a small leather seat keep the markings visible.
 ball((0,-.024,.595),(.424,.393,.091),'9b453b',18,7)
 ball((0,-.024,.629),(.41,.377,.079),G,18,7)
 ball((0,-.024,.656),(.395,.363,.077),'672d37',18,7)
 bind('Back')
 for s in [-1,1]:
  for j in range(2):
   key='Leg'+str(s)+'_'+str(j)
   a=Vector((s*.373,.515 if not j else -.704,-.122))
   direction=1 if not j else -1
   length=.433
   b=a-Z*length;c=b-Z*length
   ph=(.224*s+j*2.814)
   def canter(t,p=ph,d=direction,pivot=a):
    u=t+p
    f=-.323*cos(u)
    pitch,roll,_=motion['Back'](t)
    h=.686+bounce(t)-.268*max(0,sin(u))**1.26
    h+=(pivot.y+f)*sin(pitch)-pivot.x*sin(roll)
    r=atan2(f,h)
    k=acos(min(1,hypot(f,h)/(length*2)))
    return r-d*k,2*d*k,-r-d*k+.26*max(0,sin(u))
   names=[key,key+'Shin',key+'Hoof']
   for k,pos in enumerate([a,b,c]):
    joint(names[k],pos,'Back' if not k else names[k-1],lambda t,k=k,fn=canter:(fn(t)[k],0,0))
   ball(a.lerp(b,.287),(.279,.312,.386),cream,14,8)
   capsule(a,b,.247,cream,.191)
   ball(a+Vector((s*.237,.031,-.195)),(.051,.155,.126),pink,12,7)
   bind(key)
   ball(b,(.199,.202,.193),cream,12)
   capsule(b,c,.189,cream,.134,12)
   bind(key+'Shin')
   dotball(c+Z*.061,.148,cream)
   for side in [-1,1]:
    shape(c+Vector((.081*side,.048,0)),[(-.113,.086,.17),(-.051,.09,.183),(.043,.077,.141)],hoof,9)
   bind(key+'Hoof')
 joint('Head',(0,.544,.157),'Back',lambda t:(-.087*cos(t)+.033*sin(2*t),-.037*sin(t+.22),.068*cos(t)))
 ball((0,.678,.218),(.554,.474,.541),cream,18,12)
 ball((0,.982,.437),(.547,.546,.564),cream,26,15)
 ball((0,1.183,.287),(.557,.439,.358),cream,24,14)
 ball((0,1.496,.218),(.381,.294,.216),'fff0dd',20,11)
 for s in [-1,1]:
  ball((s*.273,1.417,.517),(.119,.074,.149),PEARL,14,8)
  ball((s*.274,1.458,.511),(.088,.073,.119),brown,14,8)
  ball((s*.273,1.485,.524),(.079,.062,.098),dark,14,8)
  dotball((s*.247,1.538,.565),.027,'ffffff')
  dotball((s*.297,1.538,.491),.013,'f1d7b5')
  arc([(s*.168,1.435,.689),(s*.237,1.408,.734),(s*.331,1.347,.721),(s*.383,1.302,.688)],[.011,.027,.029,.008],[brown]*3,7)
  ball((s*.407,1.444,.32),(.123,.044,.083),pink,14,7,Quaternion((0,0,1),-s*.718))
  ball((s*.154,1.746,.267),(.037,.025,.026),brown,10,5)
  arc([(s*.312,.865,.785),(s*.426,.844,.926),(s*.477,.838,1.102),(s*.438,.866,1.249),(s*.321,.934,1.376)],[.145,.142,.104,.062,.006],[dark,'533636','80513e','ba8562'],14)
  arc([(0,1.735,.099),(s*.144,1.715,.098),(s*.261,1.664,.119),(s*.304,1.617,.149)],[.011,.012,.012,.005],[brown]*3,6)
 # Short upward nose horn, chestnut curls and a collar with a free-hanging bell.
 arc([(0,1.582,.277),(0,1.676,.412),(0,1.749,.549),(0,1.752,.714)],[.145,.139,.078,.006],['a4aabb',bone,'f5eeea'],14)
 for j in range(-2,3):
  x=.103*j
  arc([(x*.32,1.019,.951),(x,1.186,.968-abs(x)*.25),(x*1.12,1.252,.878),(x*.946-.029,1.346,.764+abs(x)*.507)],[.127,.109,.083,.008],[brown,hair,brown],9)
  arc([(x*.36,1.053,.946),(x,.962,1.008),(x*1.245,.838,1.067-.34*abs(x))],[.115,.08,.005],[brown,hair],8)
 collar=Vector((0,.755,.195))
 q=Quaternion((1,0,0),-.998)
 shape(collar,[(-.059,.583,.577),(.059,.583,.577)],'593442',24,q)
 for z in [-.059,.045]:
  shape(collar,[(z,.589,.585),(z+.013,.589,.585)],G,24,q)
 bind('Head')
 joint('Bell',(0,1.044,-.254),'Head',lambda t:(.343*sin(2*t+.87),.256*sin(t+.637),0))
 rod((0,1.044,-.228),(0,1.044,-.342),.043,brown)
 shape((0,1.044,-.329),[(-.172,.148,.148),(-.126,.119,.119),(-.027,.093,.093),(0,.041,.041)],G,14)
 rod((0,1.044,-.496),(0,1.044,-.519),.146,Y,n=14)
 dotball((0,1.044,-.533),.051,brown)
 bind('Bell')
 for s in [-1,1]:
  ear='Ear'+str(s)
  joint(ear,(s*.418,.97,.648),'Head',lambda t,s=s:(.093*cos(t*2+s),s*.201*sin(t*2-.584*s),0))
  for d,k,col in [(0,1,cream),(.056,.696,blush)]:
   loft([(s*x,.992+d+y,z,r*k,h*k) for x,y,z,r,h in [(.401,0,.619,.075,.051),(.592,.005,.621,.111,.152),(.769,.028,.682,.086,.114),(.907,.08,.756,.023,.017)]],col,12,(s,0,0))
  bind(ear)
 pts=list(map(Vector,[(0,-1.061,.227),(0,-1.283,.203),(0,-1.498,.175),(0,-1.704,.183),(0,-1.893,.161)]))
 for j,(u,vv) in enumerate(zip(pts,pts[1:])):
  tag='Tail'+str(j)
  joint(tag,u,'Back' if j==0 else 'Tail'+str(j-1),lambda t,j=j:(.132*sin(t*2-.617*j),0,.285*cos(t-.466*j)))
  capsule(u,vv,.048,cream,.04)
  dotball(vv,.044,cream)
  if j==3:
   loft([(0,-1.728,.197,.026,.028),(0,-1.917,.154,.154,.179),(0,-2.068,.143,.142,.133),(0,-2.226,.163,.013,.014)],hair,14,(0,-1,0))
   for s in [-1,1]:
    capsule((s*.071,-1.88,.148),(s*.116,-2.116,.196),.098,brown,.009)
  bind(tag)
 finish_animal()

blossom_calf()
