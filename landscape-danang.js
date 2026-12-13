// A painted dusk over the Hàn, in the same milliradian sky space as Fuji.
// -Z faces the pass, +X faces open water. The route bends and compresses the
// real coast, so the four compositions are staged for the actual rider view.
export function paintDanang({ c, turn, half, rand, wrap, gradient, fill, polygon }) {
  const sunX = -1280, sunY = -159
  const disc = (x,y,r,color,ink,width) => {
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    fill(color,ink,width)
  }
  const wash = (top,bottom,stops) => {
    c.fillStyle = gradient(top,bottom,stops)
    c.fillRect(-half-2,top,turn+4,bottom-top)
  }
  const glow = (x,y,r,stops) => {
    const light = c.createRadialGradient(x,y,0,x,y,r)
    for (const [at,color] of stops) light.addColorStop(at,color)
    c.fillStyle = light
    c.fillRect(x-r,y-r,2*r,2*r)
  }
  // Tapered brush marks double as distant ribbons of haze and water glints.
  function brush(x,y,w,h,color,dy=0) {
    wrap(x,w*.54,() => {
      polygon([[-w*.52,y],[.11*w,y-.6*h+.7*dy],[.48*w,y+dy],
        [.16*w,y+.35*h+.73*dy],[-.17*w,y+.35*h+.35*dy]],color)
    })
  }

  wash(-half-1,half+1,[
    [0,'#101b4f'],[.245,'#1b3277'],[.336,'#304f9f'],
    [.392,'#466bc7'],[.434,'#9a81c5'],[.455,'#f094ad'],
    [.483,'#ffc493'],[.5,'#ffe5ad'],[1,'#94abc7'],
  ])
  glow(sunX,-55,1440,[[0,'#ff9b5fe6'],[.45,'#ff697a66'],[1,'#f074a500']])
  glow(sunX,sunY,486,[[0,'#fff4ae'],[.44,'#ffd38299'],[1,'#ffac6100']])
  for(let i=0;i<112;i++) {
    const x=(rand()-.5)*turn, y=-310-rand()*765
    if(Math.abs(x)>half-8)continue
    disc(x,y,rand()*1.8+.7,'#d2ecff91')
    if(i%9===0)polygon([[x-5,y],[x-1,y-1],[x,y-8],[x+1,y-1],[x+5,y],
      [x+1,y+1],[x,y+8],[x-1,y+1]],'#fff8dcba')
  }
  for(let i=0;i<64;i++) {
    const x=(rand()-.5)*turn, y=-135-rand()*602
    brush(x,y,110+rand()*611,2+rand()*7,'#ffe8ca67',-6-rand()*51)
  }
  // Low western sun sinks behind a saddle in the Hải Vân range.
  disc(sunX,sunY,147,'#fff1b43d')
  disc(sunX,sunY,133,'#fff5cd','#85456e',3)
  disc(sunX,sunY,126,gradient(sunY-126,sunY+126,[
    [0,'#fffcd7'],[.43,'#ffed99'],[.78,'#ffb051'],[1,'#ff6d49'],
  ]))
  brush(sunX+77,-180,488,6,'#fff6ccf2',-11)
  brush(sunX-81,-119,460,8,'#fffbdddb',-7)
  brush(sunX-69,-107,218,4,'#ffe699')

  // Three different tropical cloud formations. The curled-back strokes
  // catch warm light along the high lobes, then fold into mauve shadow.
  const shapes=[
    [[-210,-1,-182,-10,-144,-7],[-134,-21,-112,-33,-89,-27],
      [-83,-46,-64,-51,-46,-47],[-53,-66,-40,-93,-14,-90],
      [-12,-127,64,-125,70,-80],[87,-96,127,-66,116,-42],
      [134,-45,150,-32,147,-23],[162,-28,173,-23,181,-13],[211,-16,215,-7,240,-5]],
    [[-186,-4,-175,-18,-141,-15],[-143,-32,-122,-45,-102,-40],
      [-97,-79,-53,-73,-37,-54],[-16,-62,1,-52,4,-34],
      [17,-52,36,-64,53,-59],[64,-93,106,-90,117,-72],
      [144,-73,148,-44,145,-41],[171,-39,161,-19,180,-19],[212,-18,204,-9,240,-7]],
    [[-193,-3,-186,-14,-143,-10],[-148,-42,-115,-39,-101,-36],
      [-117,-59,-94,-82,-68,-80],[-74,-113,-31,-129,-15,-98],
      [10,-96,8,-72,3,-62],[25,-70,43,-56,44,-41],
      [60,-43,62,-33,68,-23],[81,-47,120,-62,135,-28],
      [143,-31,158,-26,160,-15],[203,-18,215,-7,240,-5]],
  ]
  function cumulus(x,y,w,h,shape) {
    wrap(x,w*.69,()=>{
      c.translate(0,y)
      c.scale((shape<0?-w:w)/400,h/115)
      function tower(dx,dy,scale) {
        c.beginPath()
        c.moveTo(-240+dx,dy)
        for(const [a,b,d,e,f,g] of shapes[Math.abs(shape)-1])
          c.bezierCurveTo(a+dx,b*scale+dy,d+dx,e*scale+dy,f+dx,g*scale+dy)
        c.lineTo(167+dx,1+dy);c.lineTo(-10+dx,4+dy);c.closePath()
      }
      tower(0,0,1)
      fill('#fff5bf','#a75f8a',Math.min(2.2,540/w))
      c.save()
      c.clip()
      tower(5,3,.95)
      fill(gradient(-110,4,[[0,'#ffe8af'],[.48,'#ffb18b'],[1,'#ffddac']]))
      c.clip()
      tower(12,0,.83)
      fill(gradient(-92,5,[[0,'#ffac98'],[.64,'#d77fa0'],[1,'#ffba90']]))
      c.beginPath()
      c.moveTo(-184,-2)
      c.bezierCurveTo(-147,-15,-125,-5,-104,-18)
      c.bezierCurveTo(-100,-31,-75,-31,-64,-25)
      c.bezierCurveTo(-70,-43,-46,-53,-35,-49)
      c.bezierCurveTo(-19,-76,32,-70,26,-42)
      c.bezierCurveTo(57,-55,82,-41,85,-28)
      c.bezierCurveTo(111,-27,106,-17,138,-19)
      c.lineTo(198,-7);c.lineTo(-103,3);c.closePath()
      fill(gradient(-70,4,[[0,'#de86aa'],[.7,'#a872a6'],[1,'#f19ba4']]))
      c.beginPath()
      c.moveTo(-114,-4)
      c.bezierCurveTo(-73,-7,-59,-18,-21,-15)
      c.bezierCurveTo(-7,-36,22,-32,36,-19)
      c.bezierCurveTo(63,-26,79,-13,83,-11)
      c.lineTo(159,-7);c.lineTo(-28,-6)
      fill('#8367a1af')
      polygon([[-220,-2],[-102,-6],[30,-3],[191,-7],[100,1],[-67,7]],'#ffedb9')
      c.restore()
      polygon([[-120,10],[156,5],[53,11]],'#ffdda0')
      polygon([[-138,13],[-65,12],[-100,15]],'#ffe9c3')
    })
  }
  for(const bank of [
    [-2854,-467,742,169,3],[-2317,-354,820,175,1],[-1328,-455,877,160,-2],
    [5,-355,704,189,-3],[705,-414,539,143,2],[1710,-378,1044,277,1],[2780,-451,903,199,-3],
    [-2621,-112,617,86,-2],[-2140,-231,627,155,3],
    [-937,-163,529,113,-2],[-165,-143,485,133,-1],
    [1189,-56,610,146,3],[2027,-97,695,227,1],
    [2408,-116,405,74,-3],[3119,-162,538,81,-2],
  ]) cumulus(...bank)
  for(let i=0;i<46;i++)
    brush((rand()-.5)*turn,-60-rand()*214,100+rand()*438,2+rand()*5,'#ffe1bca3',-rand()*11)

  // The eastern opening in the range is intentional: open sea framed by
  // the peninsula on one side, the small offshore islets on the other.
  // Each profile has hand-placed summits, saddles and escarpments. Fracture
  // only the edges, retaining the major shapes at mobile texture sizes.
  const far = ['#ac75a0','#ec9d9d','#985e9e','#efac9b','#ffd5a3']
  const blue = ['#5c5c9c','#b0799b','#50487e','#a481a3','#ffc899']
  const jade = ['#215779','#6386ac','#1e3866','#3f9897','#f9be8e']
  const rock = ['#344e82','#9182a2','#26305c','#7976aa','#ffc199']
  function range(origin,profile,palette,rough=5) {
    const [sky,foot,shade,light,rim]=palette
    const w=Math.max(-profile[0][0],profile.at(-1)[0])
    const top=Math.min(...profile.map(p=>p[1]))
    wrap(origin,w+6,()=>{
      const contour=[profile[0]], ribs=[]
      for(let i=1;i<profile.length;i++) {
        const [ax,ay] = profile[i-1], [bx,by] = profile[i]
        const n=Math.max(2,Math.ceil(Math.hypot(bx-ax,by-ay)/10))
        const start=contour.length-1
        for(let j=1;j<=n;j++) {
          const t=j/n
          contour.push([ax+(bx-ax)*t,ay+(by-ay)*t+(j===n?0:(rand()-.5)*rough*2)])
        }
        ribs.push(contour.slice(start))
      }
      polygon(contour.concat([[profile.at(-1)[0],10],[profile[0][0],10]]),
        gradient(top,8,[[0,sky],[1,foot]]),shade,2.5)
      c.save()
      c.clip()
      // Offset broken spurs; alternating highlights and shadow valleys.
      for(const rib of ribs) {
        const [ax,ay]=rib[0], [bx,by]=rib.at(-1)
        const sunward=by<ay
        const heel=ax+(bx-ax)*.47+(rand()-.56)*(-ay)*1.38
        const mid=(ay+by)*.26
        const edge=(bx+heel)*.5+(rand()-.5)*21
        polygon([...rib,[edge,mid],[edge-9,mid+7],[heel+20,10],[heel-39,10],
          [(ax+heel)*.5-22,mid+11]],(sunward?light:shade)+'c9')
        polygon([[bx,by],[edge,mid],[edge-9,mid+7],[heel+30,10],
          [edge+6,mid+9]],(sunward?shade:light)+'87')
        if(sunward || ay<-100)
          polygon([...rib,[bx-(bx-ax)*.54,by+(ay-by)*.54+4+rand()*8],[ax,ay+2]],rim+'a1')
        if(palette!==far && palette!==blue) {
          const [u,v]=rib[rib.length>>1]
          polygon([[u,v+3],[u+7,v+8],[heel+11,10],[(u+heel)*.5,mid]],
            (sunward?rim:light)+'5a')
        }
      }
      c.fillStyle=gradient(top*.6,10,[[0,foot+'00'],[1,foot+'cf']])
      c.fillRect(-w,top,w*2,12-top)
      c.restore()
    })
  }
  // Long, distant fold of the Trường Sơn and the Hải Vân saddle.
  range(-1940,[[-1410,7],[-1160,-102],[-1027,-91],[-966,-123],[-788,-106],
    [-562,-114],[-395,-98],[-289,-130],[-146,-87],[61,-99],[114,-121],
    [264,-75],[367,-92],[570,-49],[723,-57],[780,-64],[1046,-126],[1250,8]],far)
  range(-171,[[-915,7],[-710,-54],[-500,-97],[-422,-91],[-248,-135],
    [-205,-144],[-104,-115],[64,-84],[139,-73],[235,-77],[385,-97],
    [513,-93],[592,-98],[733,-154],[813,-147],[921,-91],[1080,-43],[1267,8]],far)
  range(1787,[[-259,6],[-150,-27],[-81,-29],[-26,-48],[12,-54],[92,-16],
    [159,-27],[231,-18],[307,5]],far,2)
  range(2760,[[-878,5],[-786,-33],[-711,-22],[-628,-60],[-429,-74],
    [-351,-81],[-296,-71],[-256,-82],[-199,-77],[-80,-49],[28,-73],
    [109,-53],[165,-80],[296,-62],[444,-118],[582,-127],[787,5]],far)
  wash(-72,10,[[0,'#ffbd9800'],[1,'#ffdaa7da']])
  range(-2170,[[-1122,6],[-874,-87],[-748,-102],[-568,-77],[-439,-76],
    [-348,-86],[-230,-157],[-197,-153],[-110,-136],[-63,-103],[1,-126],
    [67,-103],[188,-69],[223,-71],[345,-43],[430,-46],[610,-35],[855,5]],blue)
  range(-635,[[-900,7],[-688,-43],[-560,-52],[-522,-67],[-429,-61],
    [-302,-81],[-157,-133],[-121,-128],[-67,-117],[55,-63],
    [127,-67],[199,-82],[296,-61],[403,-58],[500,-72],[724,6]],blue)
  range(114,[[-649,4],[-476,-61],[-386,-70],[-332,-92],[-264,-101],
    [-109,-73],[-49,-109],[33,-88],[126,-66],[224,-117],[361,-122],[604,6]],blue)
  range(2804,[[-626,5],[-454,-56],[-300,-82],[-190,-43],[-7,-86],[76,-89],
    [125,-56],[197,-44],[302,-85],[395,-66],[556,7]],blue)
  for(const [x,y,w] of [[-2233,-103,661],[-1850,-48,493],[-692,-77,481],[-54,-76,337],
    [231,-88,610],[2860,-42,446],[-2925,-53,386]]) {
    brush(x,y,w,8,'#ffd5ae8f',-6)
    brush(x+54,y+10,w*.71,3,'#ffe6bfac',-4)
  }

  // The pass falls into the bay; overlapping cool planes keep the ridges
  // distinct from the much nearer 3-D hills, bridges and palm silhouettes.
  range(-551,[[-664,5],[-476,-37],[-294,-52],[-210,-70],[-159,-69],
    [-122,-86],[-27,-57],[91,-67],[169,-86],[236,-75],[298,-68],
    [353,-57],[428,-46],[548,-36],[744,6]],jade)
  range(-2101,[[-947,7],[-802,-55],[-702,-47],[-543,-92],[-420,-78],
    [-245,-61],[-162,-53],[-90,-66],[32,-63],[103,-55],[172,-36],
    [261,-38],[318,-43],[382,-39],[465,-30],[706,6]],rock)
  // Sơn Trà: broad blue-green shoulder, twin white summit radomes and
  // a long stepped spur tapering into the sea to the right of the bridge.
  range(591,[[-683,6],[-546,-48],[-444,-87],[-398,-77],[-324,-104],
    [-268,-141],[-232,-135],[-158,-192],[-103,-198],[-49,-175],
    [5,-160],[65,-112],[126,-95],[233,-110],[281,-93],[329,-63],
    [385,-52],[437,-67],[492,-45],[540,-36],[588,-14],[685,6]],jade)
  for(const [x,y,r] of [[446,-194,11],[471,-198,8]]) {
    disc(x,y,r,'#ffeec2','#374d79',2)
    disc(x+2,y+1,r*.71,'#bfbbd0')
    c.fillStyle='#39557c'
    c.fillRect(x-r-1,y,r*2+2,8)
  }
  range(487,[[-386,5],[-286,-33],[-152,-60],[-63,-96],[21,-89],[73,-57],
    [142,-52],[239,-77],[284,-73],[381,-38],[480,-26],[564,6]],rock)
  // White Lady Buddha at Linh Ứng, painted into the headland, not a prop.
  c.save()
  c.translate(712,-76)
  const ivory='#fff4cf', ink='#484b7a'
  polygon([[-25,5],[-21,-4],[20,-4],[24,5]],'#dfabc2',ink,2)
  c.beginPath()
  c.moveTo(-15,-5);c.lineTo(-9,-28);c.lineTo(-16,-24)
  c.quadraticCurveTo(-15,-48,-6,-52)
  c.quadraticCurveTo(-10,-58,-4,-63);c.lineTo(0,-70);c.lineTo(6,-64);c.lineTo(7,-52)
  c.quadraticCurveTo(17,-47,13,-25)
  c.lineTo(10,-23);c.lineTo(14,-5);c.closePath()
  fill(ivory,ink,2)
  polygon([[0,-48],[6,-41],[7,-22],[12,-6],[1,-6],[5,-10],[-1,-29],[4,-36]],'#b7bad5')
  polygon([[-10,-4],[-4,-26],[-6,-4]],'#b7bad5')
  c.restore()
  // Ngũ Hành Sơn: abrupt limestone faces rather than a second alpine range.
  range(2720,[[-479,6],[-311,-21],[-249,-45],[-191,-61],[-155,-117],
    [-117,-131],[-90,-119],[-77,-82],[-32,-76],[-17,-42],[43,-62],
    [67,-116],[86,-129],[101,-175],[153,-187],[184,-169],[217,-153],
    [237,-92],[250,-67],[296,-51],[341,-82],[380,-74],[402,-23],[522,6]],rock,7)
  range(-3004,[[-261,4],[-222,-20],[-198,-79],[-170,-87],[-156,-130],
    [-123,-140],[-95,-125],[-67,-76],[3,-65],[59,-90],[103,-83],[149,-46],
    [181,-53],[291,5]],jade,6)
  range(2254,[[-352,6],[-198,-14],[-163,-32],[-105,-27],[-38,-76],
    [18,-79],[72,-43],[119,-28],[216,-24],[280,7]],jade,3)
  wash(-37,13,[[0,'#ffd1ac00'],[1,'#f4a7a3b8']])

  // Warm, broken shoreline lights, deliberately absent on the open ocean.
  for(const [x,count] of [[-2390,13],[-1643,30],[-174,17],[98,8],[2880,9]]) {
    wrap(x,425,()=>{
      for(let i=0;i<count;i++) {
        const u=(i-count*.5)*19, h=7+Math.sin(i/count*Math.PI)*(rand()**2*36+7), w=9+rand()*17
        c.fillStyle=i%3?'#474b78':'#54567d'
        c.fillRect(u,-h,w,h+8)
        c.fillStyle='#e89793'
        c.fillRect(u,-h,w,2)
        c.fillStyle=i%4?'#ffdf94':'#ffaf83'
        for(let j=0;j<h/8;j++) c.fillRect(u+2+rand()*w*.48,5-h+j*7,w*.36,2.5)
      }
    })
  }
  wash(2,half+1,[[0,'#ffd8ab'],[.004,'#f9b9ae'],[.014,'#aeb3cc'],
    [.08,'#8096b8'],[.45,'#567999'],[1,'#376989']])
  for(let i=0;i<218;i++) {
    const y=4+rand()**2*154
    brush((rand()-.5)*turn,y,25+rand()*150,1+rand()*3,y<40?'#fff3c4b0':'#ccdbef61')
  }
  for(let i=0;i<60;i++) {
    const u=rand(), x=sunX+(rand()-.5)*(83+340*u)
    brush(x,7+u*128,12+rand()*113,rand()*5+1,'#ffde93b0')
  }
  // Small ink silhouettes give the cloud banks a scale in the chase view.
  for(const [x,y,count,up] of [[-1810,-182,5,-1],[-627,-194,3,1],[238,-211,6,-1],[1545,-143,5,1],[2479,-221,4,-1],[-2858,-205,5,1]]) {
    wrap(x,170,()=>{
      for(let i=0;i<count;i++) {
        const u=(i-count/2)*31,v=y+(up<0?Math.abs(i-2):i)*8+rand()*15,r=7+rand()*8
        c.beginPath()
        c.moveTo(u-r,v-4)
        c.quadraticCurveTo(u-2,v-3,u,v+4)
        c.quadraticCurveTo(u+r*.46,v-2,u+r,v-2)
        c.quadraticCurveTo(u+5,v+1,u,v+8)
        c.quadraticCurveTo(u-5,v,u-r,v-4)
        fill('#342b58d9')
      }
    })
  }
}
