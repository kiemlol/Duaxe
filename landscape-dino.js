// Caldera at dusk. One painting on the existing dome; all the detail below
// is baked once, not geometry or particles in the chase / rear-view passes.
export function paintDino({ c, turn, half, rand, wrap, gradient, fill, polygon }) {
  const full = (color, top = -1600, bottom = 1600) => {
    c.fillStyle = color
    c.fillRect(-half - 2, top, turn + 4, bottom - top)
  }
  function shape(color, points, line, width) {
    c.beginPath()
    c.moveTo(...points[0])
    for (const p of points.slice(1)) {
      if (p.length === 6) c.bezierCurveTo(...p)
      else if (p.length === 4) c.quadraticCurveTo(...p)
      else c.lineTo(...p)
    }
    c.closePath()
    fill(color, line, width)
  }
  function haze(x, y, radius, tint) {
    wrap(x, radius, () => {
      const g = c.createRadialGradient(0, y, 0, 0, y, radius)
      g.addColorStop(0, tint)
      g.addColorStop(1, tint.slice(0, 7) + '00')
      c.fillStyle = g
      c.fillRect(-radius, y - radius, radius * 2, radius * 2)
    })
  }
  full(gradient(-980, 40, [
    [0,'#181f4c'], [.34,'#394584'], [.51,'#775491'], [.64,'#c65d84'],
    [.75,'#fa7964'], [.85,'#ffb85d'], [.945,'#ffe391'], [1,'#ffc183'],
  ]))
  haze(-2760, -390, 1220, '#544196b8')
  haze(1680, -237, 715, '#ff6a6270')

  // A single pale sun just to the right of the starting gate.
  const sx = 267, sy = -155
  haze(sx, sy, 950, '#ffb42d88')
  haze(sx, sy, 334, '#fff070cc')
  wrap(sx, 980, () => {
    c.translate(0, sy)
    for (const a of [-3.01, -2.8, -2.73, -2.5, -2.19, -.96, -.79, -.55, -.41, -.15]) {
      c.save()
      c.rotate(a)
      const g = c.createLinearGradient(0, 0, 820, 0)
      g.addColorStop(0, '#fff5b84a')
      g.addColorStop(1, '#ffca7b00')
      polygon([[0,0],[820,-11],[820,12+rand()*58]], g)
      c.restore()
    }
    for (const [r, color, edge, stroke] of [
      [133, '#ffd97866', '#ffebb6b3', 1.4],
      [119, '#fff3af', '#9d4843', 2.8],
      [113, gradient(-110,114, [[0,'#fffdf2'],[.5,'#fff695'],[1,'#ffc532']])],
    ]) {
      c.beginPath()
      c.arc(0,0,r,0,Math.PI*2)
      fill(color,edge,stroke)
    }
  })

  function ribbon(x, y, w, h, tint, tilt = -.05) {
    wrap(x, w, () => {
      c.translate(0,y)
      c.rotate(tilt)
      shape(tint, [[-w,0],[-w*.3,-h*.2,-w*.18,-h],[w*.04,-h*.65],
        [w*.35,-h*.96,w*.57,-h*.35,w,0],[w*.14,h*.18],[-w*.31,h*.55]])
    })
  }
  for (let i=0;i<62;i++)
    ribbon(rand()*turn-half,-185-rand()*540,48+rand()*356,1.2+rand()*7,
      i%3 ? '#ffdfa480' : '#ffb99777',-.03-rand()*.18)

  // Scalloped anvils with vaulted sunlit crests and undercut mauve shadows.
  function anvil(x, y, size, wind, hot) {
    wrap(x, size*3.2, () => {
      c.translate(0,y)
      const shelf = x % 3 === 0
      c.scale(wind*size/100, size/(shelf ? 162 : 100))
      const light = hot ? '#ffe9a0' : '#ffb071'
      const main = hot ? '#ffac67' : '#dc6271'
      const dark = hot ? '#ec7964' : '#9d4a71'
      if (shelf) {
        shape(light,[[-128,1],[-121,-55,-108,-78,-72,-68],[-68,-144,1,-149,38,-105],
          [113,-144,130,-44,140,0]])
        shape(main,[[-114,-7],[-92,-92,-73,-32,-52,-46],[-48,-118,4,-148,36,-93],
          [89,-123,128,-66,112,-13]])
      }
      shape(light, [[-265,10],[-178,0,-174,-10,-147,-8],
        [-136,-29,-111,-43,-82,-32],[-78,-47,-63,-64,-39,-57],
        [-33,-113,52,-123,67,-76],[82,-84,102,-65,99,-54],
        [127,-68,159,-57,166,-33],[193,-36,198,-25,200,-15],
        [227,-16,230,-4,296,-2],[140,11],[30,7],[-130,16]])
      shape(gradient(-100,14,[[0,main],[1,light]]), [
        [-197,7],[-173,-3,-147,2],[-116,-33,-86,-18],[-70,-46,-45,-42],
        [-25,-82,5,-94,36,-80],[60,-75,59,-55,81,-61],
        [78,-46,94,-38,108,-40],[124,-49,141,-36,154,-21],
        [175,-26,189,-15,190,-7],[252,0],[86,15],[-15,11],[-36,19]])
      shape(dark, [[-193,11],[-149,9,-119,-12,-83,-1],[-77,-14,-52,-13,-48,-22],
        [-20,-16,12,-37,18,-57],[33,-37,47,-54,49,-41],
        [40,-30,80,-15,97,-30],[133,-13,122,0,166,-12],[191,-2,247,2],
        [107,15],[24,15],[84,20],[-10,24],[-62,18]])
      shape(light, [[-138,15],[-75,9,60,14],[3,15],[30,19],[-50,17]])
      shape(light, [[52,-11],[65,-23,108,-18],[80,-18,75,-11],[98,-8],[51,-4]])
      shape(main, [[-66,1],[-56,-8,-43,0,-29,-12],[-25,-8,-3,-20,0,-31],
        [5,-21,3,-9,-12,-6],[8,-10,14,-15,24,-27],[29,-3,-27,-6,-66,1]])
      shape(light, [[-135,-12],[-121,-32,-105,-29,-89,-24],[-113,-25,-119,-20,-135,-12]])
      shape(light, [[-56,-24],[-50,-37,-36,-39,-26,-30],[-42,-34,-41,-24,-56,-24]])
      polygon([[120,26],[172,20],[234,24]],main)
      polygon([[-204,20],[-101,15],[-152,22]],light)
    })
  }
  for (const p of [
    [-2950,-275,173,1],[-2260,-228,78,-1],[-1950,-440,235,-1],[-1510,-268,120,1],
    [-1030,-164,137,1],[-495,-394,189,-1],[77,-310,51,-1],[795,-237,159,-1],
    [1370,-416,232,1],[1780,-255,63,-1],[2540,-377,213,1],[3020,-167,75,-1],
  ]) anvil(...p,false)
  for (const p of [
    [-2630,-144,99,1],[-1855,-165,97,1],[-1300,-96,174,1],[-205,-125,90,-1],
    [554,-121,89,1],[1089,-142,146,-1],[1710,-109,89,1],[2040,-206,127,-1],[2775,-143,53,1],
  ]) anvil(...p,true)
  ribbon(sx-98,sy+24,247,5.4,'#ff9255ed',-.064)
  ribbon(sx-19,sy+40,121,2.5,'#ff9951dd',-.064)
  ribbon(sx+82,sy+68,244,8,'#ff9a41db',-.064)

  // Deep ranges seen through sulphur mist. Use periodic contours across
  // the join: the camera circles the entire island several times.
  for (let row=0;row<2;row++) {
    const rim=[]
    for (let i=0;i<=640;i++) {
      const a=i*Math.PI/320
      const h=Math.pow(.5+.5*Math.sin(a*(row?17:11)+row*8),1.8)
      const y= (row?-7:-55) - h*(row?70:90) + 27*Math.cos(a*6+row*4)
        +17*Math.sin(a*39+row) +7*Math.sin(a*102)+(i%640 ? 9*rand() : 0)
      rim.push([a*1000-half,y])
    }
    const color=gradient(-132,30,[[0,row?'#b05364':'#e57862'],[1,'#ffbc70']])
    polygon([...rim,[half+3,150],[-half-3,150]],color)
    for (let i=0;i+2<=640;i+=3) {
      const [x,y]=rim[i]
      polygon([rim[i],rim[i+1],rim[i+2],[x+40,y+65]],'#ffae684a')
    }
  }

  // One deep caldera above the western mist; a smaller, spent cone beyond
  // the jump. Lightning-shaped lava ribbons cut through the rock facets.
  function caldera(x, y, scale, active) {
    wrap(x, 492*scale, () => {
      c.translate(0,y)
      c.scale(active ? scale : -1.22*scale, scale)
      if (active) {
        shape('#94446b', [[-24,8],[-67,-37,-31,-52,-50,-73],[-89,-68,-126,-83,-122,-101],
          [-168,-90,-206,-123,-205,-146],[-249,-135,-275,-176,-247,-201],
          [-189,-217,-130,-253,-57,-209],[-10,-217,20,-189,21,-162],
          [75,-153,87,-117,46,-94],[61,-67,0,-46,20,9]],'#fe875f',3)
        shape('#bc5064', [[-218,-148],[-180,-174,-159,-123,-126,-147],
          [-117,-128,-82,-113,-53,-126],[-37,-107,-8,-121,2,-150],
          [26,-107,48,-128,45,-110],[26,-98,28,-79,10,-70],
          [-47,-57,-84,-97,-130,-99],[-178,-99,-189,-133,-218,-148]])
        shape('#f56b53',[[-25,0],[-77,-52,-6,-49,-82,-94],
          [-39,-92,-28,-65,-19,-85],[-6,-62,28,-81,43,-92],[8,-65,-6,-37,23,-5]])
        polygon([[-13,2],[-38,-53],[-13,-39],[-9,-72],[4,-47],[28,-62],[12,8]],'#ffb749')
        polygon([[-7,4],[-26,-30],[-4,-13],[8,-49],[9,-14],[31,-25],[17,6]],'#fff1a2')
        for(let i=0;i<35;i++){
          const u=rand()*151-77, v=-rand()*78
          polygon([[u,v],[u+3,v+5],[u+1,v+9],[u-1,v+3]],i%2?'#ffc360':'#ff855c')
        }
      }
      const lip=[[-372,246],[-218,144],[-190,137],[-151,99],[-120,90],[-73,25],
        [-52,23],[-41,-2],[-28,1],[-23,-6],[9,-2],[33,-8],[67,35],[75,31],
        [118,89],[158,107],[213,163],[251,171],[381,246]]
      if (!active) lip.splice(5,8,[-108,62],[-84,2],[-55,22],[-24,14],
        [-6,25],[16,9],[31,7],[47,-19],[71,32])
      polygon(lip,gradient(0,244,[[0,'#5b355c'],[.52,'#784361'],[1,'#dd7967']]),'#4e3356',3)
      c.save()
      c.clip()
      for(let i=1;i<lip.length-1;i++) {
        const [a,b]=lip[i],u=a*1.9
        polygon([lip[i],lip[i+1],[u+18,223],[a*.9,b+17]],
          i%2?'#4a3558b8':'#f17c6066')
      }
      polygon([[30,-7],[66,36],[76,34],[116,88],[158,109],[215,166],[125,130],
        [140,147],[55,82],[61,111],[13,53]],'#d25d53')
      c.restore()
      if(active) {
        const flow=[[-38,0],[-19,0],[10,-2],[35,-7],[55,26],[33,16],[59,63],
          [49,60],[106,134],[69,102],[43,69],[35,70],[22,47],[9,34],[12,17],
          [-27,60],[-17,44],[-68,103],[-61,85],[-116,131],[-94,101],[-49,65],[-25,14],[-58,38]]
        polygon(flow,'#ff6542')
        polygon([[-40,0],[31,-4],[42,14],[28,9],[49,55],[17,16],[5,12],
          [-15,36],[-10,21],[-45,64],[-22,9]],'#ffcd4f')
        polygon([[-37,0],[33,-5],[15,3],[-21,6]],'#fff5a0')
      }
    })
    if(active) haze(x,y-10,117,'#ff6b3966')
  }
  // Kept off the sight lines of the nine actual volcanoes on the centerline.
  caldera(2752,-144,.84,false)
  caldera(-405,-184,1,true)

  // Beyond the playable course two herds still cross the broken plateau.
  // Small changes to neck angle, steps and scale separate the animals.
  function sauropod(x, y, size, color, lean) {
    c.save()
    c.translate(x,y)
    c.scale(size, size)
    shape(color, [[-109,-15],[-72,-9,-48,-20,-33,-31],[-19,-42,-6,-40,9,-36],
      [33,-32,28,-76,48+lean,-80],[60+lean,-83,62+lean,-72,56+lean,-73],
      [31+lean,-82,50,-29,21,-19],[19,6],[12,6],[8,-15],[1,-14],[-6,5],
      [-12,5],[-10,-15],[-23,-17],[-23,4],[-30,4],[-34,-17],[-42,4],[-49,4],
      [-39,-21],[-69,-7,-87,-8,-109,-15]])
    c.restore()
  }
  function crags(x,y,w,side,herd=false) {
    wrap(x,w*1.5, () => {
      c.translate(0,y)
      c.scale(side*w/180,1)
      const base = 171-y
      const rock = '#453555'
      const top=[[-186,base],[-158,116],[-146,105],[-135,65],[-121,59],
        [-110,25],[-84,23],[-82,5],[-71,0],[-45,-4],[7,2],[42,0],
        [74,10],[81,19],[80,47],[91,72],[111,75],[139,139],[165,154],[201,base]]
      if (!herd) {
        top.splice(8,5,[-68,1],[-56,27],[-43,20],[-31,40],[-20,36],[-11,58],[12,63],
          [21,30],[31,25],[38,33],[46,15],[53,6],[70,32])
        for(let i=8;i<20;i++) top[i][1]+=Math.sin(x*.23+i*.62)*17
      }
      polygon(top,gradient(0,base*.82,[[0,rock],[.52,'#714262'],[1,'#b86465']]),'#472c4f',2)
      c.save()
      c.clip()
      for(let i=2;i<top.length-2;i++){
        const [a,b]=top[i], [e,f]=top[i+1]
        const ledge=a+4+rand()*15
        polygon([[a,b],[e,f],[ledge+7,f+21],[a*.7,b+64],[e*.84,base*.8]],
          i%3?'#2e2b505e':'#d6565d58')
        if (e>a+5) polygon([[a,b],[e,f],[e-3,f+7],[a+6,b+4],[a-2,b+rand()*42]],
          i%2?'#e87557':'#b85d60')
      }
      c.restore()
      if(herd) {
        c.scale(180/w,1)
        sauropod(-25,0,.74,rock,3)
        sauropod(42,4,.48,rock,-6)
        if (side<0) sauropod(83,10,.30,rock,0)
      }
    })
  }
  crags(-2850,-178,213,-1)
  crags(-2222,-98,246,1,true)
  crags(-1782,-114,140,-1)
  crags(-995,-123,136,1)
  crags(-83,-61,106,1)
  crags(712,-118,182,-1)
  crags(1492,-99,249,-1,true)
  crags(1920,-114,96,1)
  crags(2309,-111,175,1)
  // A high basalt arch, with sky visible through the span.
  wrap(-1390,340,()=>{
    const arch = [[-309,106],[-194,-9],[-163,-95],[-129,-116],[-114,-152],[-96,-143],
      [-64,-153],[-33,-146],[51,-166],[83,-191],[105,-175],[139,-102],[158,-94],[179,-40],
      [295,95],[57,95],[60,-3],[77,-53],[68,-103],[47,-124],[18,-123],[-25,-111],
      [-61,-73],[-79,1],[-37,99]]
    polygon(arch,gradient(-156,10,[[0,'#473452'],[1,'#985466']]),'#4c3157',2)
    polygon([[-160,-97],[-122,-120],[-113,-149],[-90,-136],[-66,-152],[-43,-139],[-6,-147],
      [48,-162],[83,-189],[71,-159],[-63,-129],[-99,-107],[-119,-81],[-122,-106]],'#cf6060')
    polygon([[81,-153],[83,-191],[109,-160],[139,-102],[157,-93],[172,-50],
      [146,-78],[139,-56],[121,-92],[121,-104],[106,-105]],'#ee755a')
    polygon([[-187,-19],[-136,-86],[-128,-90],[-146,-26],[-135,-46],[-139,12]],'#5b3557')
    polygon([[93,-147],[119,-82],[109,-111],[97,-88],[86,-35],[87,-111]],'#613353')
    polygon([[138,-72],[176,-36],[217,15],[155,-31],[164,-10],[146,-31]],'#b95b60')
    polygon([[-75,-133],[68,-156],[39,-144],[-11,-134],[29,-140],[-44,-126]],'#e38361')
    polygon([[105,-52],[126,-65],[159,-53],[121,-60],[96,-45],[130,-53],[110,-48]],'#be625c')
    polygon([[-110,-38],[-66,-104],[-34,-118],[9,-118],[-25,-111],[-61,-73],[-81,-4]],'#573350')
  })

  for(let i=0;i<44;i++)
    ribbon(rand()*turn-half,-8-rand()*58,57+rand()*166,1+rand()*4,
      i%3?'#ffc67875':'#ffc7905c',-.02)

  // Last serrated fold of rock and jungle; end in the same copper haze as
  // the shader on the distant lava plain, not a horizontal texture edge.
  for(let row=0;row<2;row++){
    const ridge=[]
    for(let i=0;i<=880;i++) {
      const a=i*Math.PI/440
      const tip = Math.pow(.5+.5*Math.sin(a*13+row*4),4)
      const y=(row?24:-6)-tip*(row?53:56)+9*Math.cos(29*a+row*5)
        +10*Math.sin(a*6-row)+4*Math.cos(103*a)+(i%880?rand()*9:0)
      ridge.push([1000*a-half,y])
    }
    polygon([...ridge,[half+1,180],[-half-1,180]],gradient(-52,78,[
      [0,row?'#253d50':'#483853'],[.48,row?'#3e314b':'#945064'],[1,'#ed885a'],
    ]))
  }
  full(gradient(-56,32,[[0,'#ff9c6800'],[.54,'#ffad7680'],[.95,'#ec734a'],[1,'#ec734a']]),-56)
  for(let i=0;i<53;i++)
    ribbon(rand()*turn-half,-7+rand()*34,15+rand()*137,1.3+rand()*4.2,
      i%3?'#ffbf755f':'#ff965b99',-.005)

  // Distant pteranodons banking on the updrafts. The split crests, beaks
  // and swept wings must read at a fraction of the dome's resolution.
  function soar(x,y,size,angle,dir) {
    wrap(x,64*size,()=>{
      c.translate(0,y)
      c.rotate(angle)
      c.scale(dir*size,size)
      shape('#392848',[[-56,-18],[-34,-14,-21,-20],[-18,-15],[-1,-4],
        [6,-9],[1,-15],[10,-10],[26,-7],[12,-6],[8,-2],
        [27,-13],[46,-7,59,-8],[34,-2,28,3],[15,4,9,8],
        [3,7],[-9,12],[-4,6],[-20,3,-23,-6],[-31,-6,-56,-18]])
      polygon([[-24,-18],[-19,-14],[-7,-4],[-20,-8]],'#964761')
      polygon([[11,-1],[27,-11],[39,-9],[23,-8]],'#eb7556')
    })
  }
  for(const [x,y,s,dir] of [[230,-172,.83,1],[-804,-182,.54,-1],[-1811,-243,.83,1],
    [-2536,-171,.71,-1],[953,-252,.7,-1],[1727,-203,.85,1],[3015,-122,.64,-1]]) {
    soar(x,y,s,x < 0 ? .21 : -.2,dir)
    soar(x-dir*61*s,y-39*s,s*.58,.14,dir)
    if (x%2===0) soar(x-dir*92*s,y-18*s,s*.37,-.29,dir)
    if (dir>0) soar(x-dir*132*s,y-57*s,s*.32,.11,dir)
  }
}
