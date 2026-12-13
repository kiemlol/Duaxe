// A set of streets, a beach and a headland. Surface colours are baked for the
// same cel-shaded treatment as the riders; distant blocks cull independently.
import * as T from 'three'

const { PI, sin, cos } = Math
const tau = 2 * PI
const V = (x, y, z) => new T.Vector3(x, y, z)

const named = [
  ['CÀ PHÊ', '#126765'], ['MÌ QUẢNG', '#b5422b'],
  ['SÔNG HÀN', '#204267'], ['BÁNH MÌ', '#d16737'],
  ['HOA GIẤY', '#973c66'], ['HẢI SẢN', '#147a91'],
  ['NƯỚC MÍA', '#468246'], ['MỸ KHÊ', '#27547b'],
]

function lettering(texture) {
  return texture(1024, 1024, (g, w, h) => {
    const H = h / named.length
    named.forEach(([text, tint], i) => {
      const y = i * H
      g.fillStyle = tint; g.fillRect(0, y, w, H)
      g.lineWidth = 4; g.strokeStyle = '#ffd787'
      g.strokeRect(9, y + 8, w - 18, H - 16)
      g.textAlign = 'center'; g.fillStyle = '#fff5cc'
      g.font = '800 75px "Be Vietnam Pro", sans-serif'
      g.fillText(text, w / 2, y + 94, w * .78)
      for (const x of [58, w - 58]) {
        g.beginPath()
        for (let j = 0; j < 10; j++) {
          const a = j * PI / 5, r = j % 2 ? 14 : 30
          g.lineTo(x + sin(a) * r, y + H / 2 - cos(a) * r)
        }
        g.fill()
      }
    })
  })
}

export function buildDanangLandscape({ scene, frame, texture, blender = null, treesV4 = false, boatsV4 = false }) {
  // Isolated seed: a detail added to the boardwalk must not move a pickup.
  let seed = 78651
  const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const range = (a, b) => a + (b - a) * rng()
  const pick = (a) => a[Math.floor(rng() * a.length)]
  const root = new T.Group()
  root.name = 'Đà Nẵng • Thành phố, biển và bán đảo'
  scene.add(root)
  const mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const pts = [], tints = [], tags = [], uv = []
  const palette = new Map()
  const base = (ink) => {
    if (!palette.has(ink)) palette.set(ink, new T.Color(ink).toArray())
    return palette.get(ink)
  }
  const tri = (a, b, c, ink, gain = 1) => {
    const rgb = base(ink)
    for (const p of [a, b, c]) {
      pts.push(p.x, p.y, p.z)
      tints.push(rgb[0] * gain, rgb[1] * gain, rgb[2] * gain)
    }
  }
  const quad = (a, b, c, d, ink, gain) => {
    tri(a, b, c, ink, gain); tri(a, c, d, ink, gain)
  }
  function finish(name) {
    if (!pts.length) return
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
    geo.computeBoundingSphere()
    const mesh = new T.Mesh(geo, mat)
    mesh.name = name; root.add(mesh)
    pts.length = tints.length = 0
  }
  function label(f, x, y, z, width, index) {
    const w = width / 2, h = width * .085, u = 1 - (index + .025) / named.length
    const lo = 1 - (index + .975) / named.length
    for (const [dx, dy] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) {
      const p = f(x + dx * w, y + dy * h, z)
      tags.push(p.x, p.y, p.z); uv.push(dx < 0 ? .003 : .997, dy < 0 ? lo : u)
    }
  }
  // For trackside objects: x runs across a shop's frontage, +z goes inland.
  function row(d, side, offset, rise = -.15) {
    const a = frame(d), p = a.at(side * offset)
    const nx = a.r.x * side, nz = a.r.z * side
    const y0 = a.p.y + rise
    return (x, y, z) => V(p.x - nz*x + nx*z, y0 + y, p.z + nx*x + nz*z)
  }
  function box(f, x, y, z, w, h, depth, ink, brightness = 1) {
    const a = x - w/2, b = x + w/2, c = y - h/2, d = y + h/2, e = z - depth/2, g = z + depth/2
    const A = f(a,c,e), B = f(b,c,e), C = f(b,d,e), D = f(a,d,e)
    const E = f(a,c,g), F = f(b,c,g), G = f(b,d,g), H = f(a,d,g)
    quad(A,B,C,D,ink,brightness); quad(E,F,G,H,ink,.8*brightness)
    quad(A,D,H,E,ink,.66*brightness); quad(B,C,G,F,ink,.86*brightness)
    quad(D,C,G,H,ink,1.15*brightness); quad(A,B,F,E,ink,.52*brightness)
  }
  function bar(a,b,r,ink,ratio = 1) {
    const dir = b.clone().sub(a).normalize()
    const u = dir.clone().cross(Math.abs(dir.y) > .95 ? V(1,0,0) : V(0,1,0)).normalize().multiplyScalar(r)
    const v = dir.clone().cross(u)
    const start = [], end = []
    for (const [i,j] of [[-1,-1], [1,-1], [1,1], [-1,1]]) {
      start.push(a.clone().addScaledVector(u,i).addScaledVector(v,j))
      end.push(b.clone().addScaledVector(u,i*ratio).addScaledVector(v,j*ratio))
    }
    for (let k=0;k<4;k++) quad(start[k],end[k],end[(k+1)%4],start[(k+1)%4],ink,[.72,.98,.88,1.1][k])
    quad(...end, ink)
  }
  function crown(p, rx, h, rz, ink) {
    const angle = rng()*tau
    const apex = p.clone().add(V(rx*range(-.26,.26), h, rz*.18))
    const foot = p.clone().add(V(0,-h*.73,0))
    const ring = Array.from({length:6},(_,i) => {
      const a = angle + tau*i/6
      return p.clone().add(V(rx*cos(a),h*range(-.22,.31),rz*sin(a)))
    })
    ring.forEach((pt,i)=>{
      tri(pt,ring[(i+1)%6],apex,ink,.81 + .25*cos(angle+tau*i/6))
      tri(pt,ring[(i+1)%6],foot,ink,.46 + .15*cos(angle+tau*i/6))
    })
  }
  const green = ['#246858','#328263','#62a16a','#418667','#609e52']
  const warm = ['#ffc969','#ffe49d','#ffd891','#e8926b']
  const honey = '#ffe7a7', ivory = '#ffecc4', navy = '#2a4758'
  function flowers(f,x,y,z,count) {
    for(let i=0;i<count;i++){
      const p=f(x+range(-1.15,1.15),y+range(-.08,.25),z+range(-.29,.29))
      crown(p,.54,.4,.52,pick(green))
      for(let j=0;j<3;j++){
        const q=p.clone().add(V(range(-.3,.3),range(.12,.31),range(-.3,.3)))
        crown(q,.15,.14,.14,pick(['#f25578','#fc9c78','#ffbc73','#f094ab']))
      }
    }
  }
  function palm(p,h,angle) {
    const middle = p.clone().add(V(.17*h*sin(angle),h*.47,.14*h*cos(angle)))
    const tip = p.clone().add(V(.2*h*sin(angle),h,.15*h*cos(angle)))
    bar(p,middle,.23,'#856446',.84);bar(middle,tip,.196,'#a27f56',.76)
    for(let j=0;j<10;j++){
      const a=angle+j*tau/10, len=h*range(.34,.56)
      const u=V(cos(a),0,sin(a)), v=V(-sin(a),0,cos(a))
      const leaf=(t,w,y)=>tip.clone().addScaledVector(u,len*t).addScaledVector(v,w*len).add(V(0,len*y,0))
      const tint=pick(green)
      let prev=tip, lt=tip, rt=tip
      for(let k=1;k<=5;k++){
        const t=k/5, width=.127*sin(t*PI), rise=.33*sin(t*PI)-t*(j%2?.21:.42)
        const mid=leaf(t,0,rise), left=leaf(t,-width,rise-width), right=leaf(t,width,rise-width)
        quad(lt,left,mid,prev,tint,.73);quad(prev,mid,right,rt,tint,1.16)
        prev=mid;lt=left;rt=right
      }
    }
    for(let j=0;j<3;j++) crown(tip.clone().add(V(.29*cos(j*2),-.25,.29*sin(j*2))),.2,.27,.2,'#c29236')
  }
  function shadeTree(p,h) {
    const fork = p.clone().add(V(.28,h*.65,.22))
    bar(p,fork,.29,'#775243',.72)
    for(let k=0;k<4;k++){
      const a=k*1.63, top=fork.clone().add(V(h*.23*cos(a),h*range(.17,.43),h*.24*sin(a)))
      bar(fork,top,.111,'#725443',.55)
      crown(top,h*.29,h*.25,h*.33,pick(green))
    }
  }
  function house(d,i) {
    const f=row(d,-1,14.6+rng()*.6), w=range(6.6,8.15), floors=i%4===3?3:(i%3?2:1)
    const high=3.9+3*floors, hue=pick(['#efac60','#eacaa0','#eb8b6e','#8bb6ae','#ebcb71','#b8cfc8'])
    const accent=pick(['#c64c3b','#317f77','#e49040','#326989'])
    box(f,0,high*.5-1.5,4.3,w,high+3,8.6,hue)
    box(f,0,high,4.3,w+.5,.35,9.1,ivory)
    box(f,0,high+.53,4.3,w-.35,.78,8,'#b75c41')
    // Tile ridges, shaded storefront, mullions, lit windows and French balconies.
    for(const side of [-1,1]){
      const y=high+.86, edge=side*(w*.5+.32)
      quad(f(0,y+.95,-.25),f(edge,y,-.25),f(edge,y,8.65),f(0,y+.95,8.65),'#bc513e',side===1?.78:1.04)
      tri(f(0,y+.95,-.25),f(edge,y,-.25),f(0,y,-.25),hue)
    }
    box(f,0,1.59,-.04,w-.6,3.28,.18,'#284956')
    for(const side of [-1,1]){
      box(f,side*w*.28,1.55,-.15,w*.27,2.33,.1,pick(warm))
      box(f,side*(w*.5-.19),high*.5,-.19,.29,high,.38,ivory)
      box(f,side*(w*.29),1.5,-.24,.12,2.96,.12,navy)
    }
    const stripes=9, dx=w/stripes
    for(let s=0;s<stripes;s++) {
      const x=-w/2+s*dx, tint=s%2?ivory:accent
      quad(f(x,3.36,-.34),f(x+dx,3.36,-.34),f(x+dx,2.75,-2.03),f(x,2.75,-2.03),tint)
      quad(f(x,2.75,-2.03),f(x+dx,2.75,-2.03),f(x+dx,2.51,-2.03),f(x,2.51,-2.03),tint,.8)
    }
    label(f,0,3.96,-.34,w-.6,i%named.length)
    for(let k=0;k<floors;k++){
      const y=5.75+k*3
      for(const j of [-1,0,1]){
        const x=j*w*.29
        box(f,x,y,-.14,1.59,1.92,.17,ivory)
        box(f,x,y,-.25,1.26,1.72,.12,((k+j+i)%4===0)?honey:'#3a656e')
        box(f,x,y,-.32,.082,1.74,.08,navy)
      }
      box(f,0,y-.95,-.66,w-.28,.21,1.49,ivory)
      box(f,0,y-.26,-1.36,w-.35,.095,.12,navy)
      for(let j=-4;j<=4;j++) box(f,j*(w-.52)/8,y-.62,-1.36,.058,.71,.074,navy)
      if(k===0 && i%3===1) flowers(f,w*.19,y-.67,-1.35,5)
    }
  }
  function tower(f,w,h,dt,phase) {
    const tint=pick(['#4a7289','#468899','#687f9c','#538b94','#436279'])
    box(f,0,h*.5-1.8,0,w,h+4,dt,tint)
    for(let j=0;j<4;j++) {
      const small=j%2===1, width=small?dt:w
      const wall=(u,y,v)=> j===0?f(u,y,-dt*.5-v):j===1?f(w*.5+v,y,u):j===2?f(-u,y,dt*.5+v):f(-w*.5-v,y,-u)
      for(let k=1;k<h/3;k++){
        const y=k*3, gain=.76+.23*(1+sin(k*.76+phase))
        quad(wall(-width*.47,y-1.42,.04),wall(width*.47,y-1.42,.04),wall(width*.47,y,.04),wall(-width*.47,y,.04),tint,gain)
        for(let q=-2;q<=2;q++) if(rng()>.59){
          const u=q*width*.176,r=width*.068
          quad(wall(u-r,y-1.13,.07),wall(u+r,y-1.13,.07),wall(u+r,y-.19,.07),wall(u-r,y-.19,.07),pick([honey,'#9cdaca','#b8d7db','#e9b682']))
        }
      }
    }
    for(let k=1;k<h/3;k+=phase%3?3:1) box(f,0,k*3+.2,0,w+.75,.27,dt+.75,'#dcd6bc')
    for(const x of [-1,1]) box(f,x*w*.43,h*.5,-dt*.52,.45,h+1,.46,'#95b7c6')
    box(f,0,h+.36,0,w+1,.68,dt+1,ivory)
    box(f,0,h+1.7,0,w*.71,2.6,dt*.64,'#5b7c87')
    box(f,0,h+3.04,0,w*.78,.39,dt*.69,honey)
    if(h>37)bar(f(0,h+3,0),f(0,h+10,0),.14,navy,.3)
  }
  // Rose-coloured belfry framed by two smaller spires and the arched nave.
  function cathedral(d) {
    const f=row(d,-1,22)
    box(f,0,3.1,7,19,12,13,'#e79c91')
    for(const k of [-1,0,1]){
      const x=k*6.7, h=k===0?21:12.9, w=k===0?3.2:1.92
      box(f,x,h*.5-1.2,1.3,2*w,h+2.4,2*w,'#eea19e')
      for(const z of [h*.61,h*.9,h]) box(f,x,z,1.3,2*w+.47,.4,2*w+.49,ivory)
      for(const s of [-1,1])box(f,x+s*w*.85,h*.5,1.3-w,.35,h,.47,ivory)
      for(let j=0;j<4;j++){
        const u=j*PI/2+.25*PI
        tri(f(x,h+w*3.05,1.3),f(x+w*1.53*cos(u),h,1.3+w*1.53*sin(u)),f(x+w*1.53*cos(u+PI/2),h,1.3+w*1.53*sin(u+PI/2)),'#466076',j%2?.65:1)
      }
      for(const q of [-.33,.33]){
        const X=x+q*w, e=1.3-w-.1
        box(f,X,h*.73,e,w*.42,h*.17,.16,navy)
        tri(f(X-w*.21,h*.815,e-.1),f(X+w*.21,h*.815,e-.1),f(X,h*.86,e-.1),navy)
      }
    }
    for(let j=0;j<16;j++){
      const a=tau*j/16,b=tau*(j+1)/16,r=1.77
      tri(f(0,8,-2.05),f(r*cos(a),8+r*sin(a),-2.05),f(r*cos(b),8+r*sin(b),-2.05),j%2?honey:'#4f8892')
      bar(f(r*cos(a),8+r*sin(a),-2.05),f(r*cos(b),8+r*sin(b),-2.05),.12,ivory)
    }
    box(f,0,2.42,-2.1,3.6,4.84,.14,'#693b39')
    bar(f(0,30.6,1.3),f(0,32.9,1.3),.1,ivory)
    bar(f(-.72,32.05,1.3),f(.72,32.05,1.3),.1,ivory)
  }
  for(let i=0;i<44;i++){
    const d=(1770+i*9.6)%1800
    if((d>53 && d<94)||(d>236 && d<258)||d>364)continue
    house(d,i)
    if (i%12===0) finish('Bạch Đằng • nhà phố')
  }
  cathedral(74)
  finish('Nhà thờ hồng • tháp chuông')
  for(let i=0;i<25;i++){
    const d=4+i*15.3
    const f=row(d,1,9.7,-.19)
    box(f,0,-1.27,.7,6.8,2.25,2.5,'#a59384')
    if(i%3!==1) {
      if(!blender)shadeTree(f(0,-.31,1.1),range(3.3,5.7))
      box(f,0,.01,1,3.9,.59,1.61,'#ebc7a7')
      flowers(f,0,.44,.72,3)
    } else {
      box(f,0,.39,.2,3.55,.17,.69,'#b86e4a')
      box(f,0,.77,.54,3.55,.63,.13,'#c08156')
      for(const s of [-1,1])box(f,s*1.27,.15,.27,.13,.61,.48,navy)
      const post=f(-2.4,0,1)
      bar(post,f(-2.4,3.1,1),.069,navy)
      quad(f(-2.4,3.1,1),f(-1.02,3.1,1),f(-1.02,2.2,1),f(-2.4,2.2,1),'#d23935')
      for(let j=0;j<5;j++){
        const a=tau*j/5
        tri(f(-1.7,2.65,.99),f(-1.7+.26*sin(a),2.65+.26*cos(a),.99),f(-1.7+.26*sin(a+2*tau/5),2.65+.26*cos(a+2*tau/5),.99),'#ffdd59')
      }
    }
  }
  finish('Bạch Đằng • vườn đi bộ')
  for(let i=0;i<24;i++) {
    const z=-408+i*23
    const x=-89-30*sin(.2*i)-rng()*22
    tower((u,y,t)=>V(x-t,y,z+u),range(11,18),range(19,53),range(12,21),i)
    if(i%8===7)finish('Hải Châu • phố cao tầng')
  }
  for(let i=0;i<12;i++){
    const d=768+i*28
    if(d>915 && d<993)continue
    tower(row(d,1,range(27,42),-2.3),range(13,20),range(19,44),range(12,18),i)
  }
  finish('Mỹ Khê • khách sạn')
  function parasol(f,x,z,ink) {
    const top=f(x,2.89,z)
    bar(f(x,-.88,z),top,.055,'#a6694c')
    const rim = i => f(x+1.8*cos(i*PI/5),2.24,z+1.8*sin(i*PI/5))
    for(let i=0;i<10;i++){
      const tint=i%2?ivory:ink, a=rim(i), b=rim(i+1)
      tri(top,a,b,tint,i%3===0?.89:1)
      const lip=a.clone().lerp(b,.5); lip.y-=.29
      tri(a,b,lip,tint,.81)
    }
    for (const s of [-1,1]) {
      const X=x+s*.81
      box(f,X,.14,z-1,.89,.25,1.8,'#ce935d')
      box(f,X,.29,z-1,.79,.1,1.72,ink)
      quad(f(X-.42,.33,z-.17),f(X+.42,.33,z-.17),f(X+.42,.87,z+.58),f(X-.42,.87,z+.58),ivory)
    }
  }
  function beachHut(d){
    const f=row(d,-1,15,-1)
    for(const s of [-1,1])for(const q of [-1,1])bar(f(2*s,-4,1.7*q),f(2*s,4.65,1.7*q),.087,'#946047')
    box(f,0,1.81,0,5.2,.31,4.1,ivory)
    box(f,0,2.55,0,4.05,1.3,3.42,'#e1643c')
    box(f,0,2.75,0,4.16,.4,3.54,ivory)
    box(f,0,4.64,0,5.58,.33,4.61,'#da4c37')
    const top=f(0,5.5,0)
    const corners = [f(-2.8,4.77,-2.3),f(2.8,4.77,-2.3),f(2.8,4.77,2.3),f(-2.8,4.77,2.3)]
    corners.forEach((v,i)=>tri(top,v,corners[(i+1)%4],'#ffaa70',i%2?.66:1))
    bar(f(-1.7,4.68,0),f(-1.7,7.4,0),.046,navy)
    tri(f(-1.7,7.4,0),f(-1.7,6.31,0),f(.65,6.87,0),'#ffd340')
    label(f,0,2.69,-1.86,3.3,7)
    for(let k=0;k<6;k++)box(f,-3.02,.18+k*.29,-2.7+k*.47,1.19,.19,.51,'#efc387')
  }
  for(let d=733;d<1152;d+=12.8){
    if(d>924 && d<998)continue
    for(const side of [-1,1]){
      const f=row(d,side,range(13.1,14.5),-.76)
      palm(f(0,-1.2,0),range(6.2,9.7),range(0,tau))
      if(rng()<.4) {
        palm(f(2.05,-1.2,1.5),range(5,7.2),range(0,tau))
        crown(f(-1.35,-.18,1.55),1.9,.9,1.48,pick(green))
      }
    }
    if (d%50<18)finish('Mỹ Khê • hàng dừa')
  }
  finish('Mỹ Khê • hàng dừa')
  beachHut(837); beachHut(1021)
  for(let i=0;i<24;i++){
    const d=785+i*15.1
    if((d>923&&d<998)||Math.abs(d-837)<10||Math.abs(d-1021)<9)continue
    const f=row(d,-1,16.8,-.73)
    const hue=pick(['#df4f49','#1a8d92','#ffab31','#2f86b3'])
    box(f,0,-1.89,.17,9.54,3.66,6.21,'#edc58f')
    parasol(f,-2,0,hue)
    if(i%3!==1) parasol(f,2,.63,i%2?'#e86a51':'#248587')
  }
  finish('Mỹ Khê • chòi cứu hộ và bãi tắm')
  if(!boatsV4) for(const [x,z,tint] of [[483,-250,'#fd8766'],[512,-223,'#e1a539'],[493,-123,'#a8eeeb'],[486,-67,'#d86c53'],[521,18,'#e4aa61']]){
    const f=(a,y,b)=>V(x+b+a*.23,y-2,z+a)
    box(f,0,.34,0,8.1,.83,2.41,'#623c39')
    box(f,0,.75,0,8.59,.25,2.59,ivory)
    bar(f(0,.7,0),f(0,10,0),.078,navy)
    tri(f(-.11,9.6,0),f(-.11,1.3,0),f(-4.8,1.3,0),ivory)
    tri(f(.13,8.66,0),f(.13,1.24,0),f(4.14,1.24,0),tint)
    tri(f(.13,9.97,0),f(.13,9.04,0),f(2.01,9.55,0),tint)
  }
  finish('Biển Đông • thuyền buồm')
  // Asymmetric folded slopes ending in a limestone headland on the sea side.
  function ridge(x,z,width,depth,h,tint) {
    const peak=V(x-width*.19,h,z+depth*.08)
    const ring=Array.from({length:13},(_,i)=>{
      const a=tau*i/13, t=range(.71,1)
      return V(x+cos(a)*width*t,-4,z+sin(a)*depth*t)
    })
    const ledge=ring.map(q=>q.clone().lerp(peak,range(.29,.64)).add(V(range(-4,4),0,range(-3,3))))
    for(let i=0;i<13;i++){
      const n=(i+1)%13
      tri(ring[i],ring[n],ledge[n],tint,range(.5,.86))
      tri(ring[i],ledge[i],ledge[n],tint,range(.68,1))
      tri(ledge[i],ledge[n],peak,tint,range(.76,1.2))
    }
  }
  for(const region of [
    [[256,-507,72,57,58],[357,-497,78,57,80],[458,-443,45,50,39]],
    [[360,228,59,49,44],[440,159,59,55,54],[499,110,54,76,84],[533,49,63,69,49]],
    [[307,289,105,52,76],[411,261,98,66,81],[491,204,69,73,90]],
  ]){
    for(const [x,z,w,l,h] of region)ridge(x,z,w,l,h,pick(['#47877b','#438175','#416773','#48736d']))
    finish('Sơn Trà • triền núi')
  }
  for(let d=1141;d<1365;d+=5.2){
    const f=row(d,-1,15.7,-.93), h=range(2.7,9)
    if(!treesV4){
      crown(f(0,h*.22,2),range(3.5,6),h,range(3.1,5.2),pick(['#6f8178','#637471','#6f807e']))
      crown(f(0,h*.76,2.2),range(2.6,4.1),h*.47,3.85,pick(green))
      if(rng()<.63)shadeTree(f(0,-.4,-2.88),range(3.8,6.8))
    }
    const g=row(d,1,12.7,-.63)
    for(let k=0;k<5;k++){
      const p=g(range(-3,3),-.28,range(-.47,2.3))
      crown(p,range(1,2.5),range(.79,2.2),1.37,pick(green))
    }
    if(rng()<.34)flowers(g,.5,.69,-.95,4)
    if(d%50<5.2)finish('Sơn Trà • đồi ven biển')
  }
  for(let d=1669;d<1769;d+=8.2){
    const f=row(d,-1,13.7,-.36)
    if(!treesV4)shadeTree(f(0,-.65,0),range(5,8))
    if(rng()<.6)flowers(f,-1.41,.14,-1,5)
  }
  finish('Bờ tây • hoa giấy')
  const atlas=lettering(texture)
  const labels=new T.BufferGeometry()
  labels.setAttribute('position',new T.Float32BufferAttribute(tags,3))
  labels.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const signage=new T.Mesh(labels,new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide}))
  signage.name='Bảng hiệu • phố Việt'
  root.add(signage)
  return root
}
