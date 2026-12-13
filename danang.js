import { buildDanangRoad } from './danang-road-v2.js'
import { buildDanangLandscape } from './danang-landscape-v2.js'
import * as T from 'three'
import { mountDanangBlender } from './danang-assets-v3.js'
import { DANANG_SEA_LEVEL, danangShoreX, hasDanangV4Boats, hasDanangV4Trees, mountDanangFleet } from './danang-coast-v4.js'

const PI = Math.PI
const between = (d, a, b) => d >= a && d < b
const hump = (d, a, b, h) =>
  between(d, a, b) ? h * Math.sin(PI * (d-a) / (b-a)) ** 2 : 0

export function danangHeight(d) {
  return 1.1 + hump(d, 366, 720, 5.7) + hump(d, 720, 947, 3.2) +
    hump(d, 965, 1205, 2.8) + hump(d, 1375, 1667, 4.8)
}

export function danangSky() {
  const c = document.createElement('canvas')
  c.width = 2560; c.height = 1280
  const ctx = c.getContext('2d')
  const sky = ctx.createLinearGradient(0, 0, 0, 730)
  ;['#151e48','#254876','#6d6795','#d68c98','#ffbc91','#ffe1aa'].forEach((color,i) =>
    sky.addColorStop([0,.37,.57,.70,.83,1][i],color))
  ctx.fillStyle=sky;ctx.fillRect(0,0,c.width,c.height)
  for (let i=0;i<160;i++) {
    const x=(i*727.33)%2560,y=(i*67.28)%424
    ctx.fillStyle=i%8?'#dce8ff4d':'#fff1d3b0'
    const r=i%5===0?1.45:.68
    ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.fill()
  }
  for (const x of [-1709,851,3411]) {
    const glow=ctx.createRadialGradient(x,604,26,x,604,263)
    glow.addColorStop(0,'#ffe6aea0');glow.addColorStop(.48,'#ffb49638');glow.addColorStop(1,'#ff9c7f00')
    ctx.fillStyle=glow;ctx.fillRect(x-263,341,526,526)
    ctx.fillStyle='#fff0bc';ctx.beginPath();ctx.arc(x,603,43,0,PI*2);ctx.fill()
  }
  // Hand-drawn tapered clouds with soft light on their lower edges.
  for (let i=0;i<31;i++) {
    const x=i*179.6%2560,y=441+(i*73%144),w=45+17*(i%9)
    for(const cx of [x-2560,x,x+2560]){
      const shape=(dy)=>{
        ctx.beginPath();ctx.moveTo(cx-w,y+dy)
        ctx.bezierCurveTo(cx-w*.42,y-19+dy,cx+w*.22,y-11+dy,cx+w,y+dy-2)
        ctx.bezierCurveTo(cx+w*.55,y+7+dy,cx-w*.19,y+6+dy,cx-w,y+dy);ctx.fill()
      }
      ctx.fillStyle='#ffcab86b';shape(4)
      ctx.fillStyle=i%3?'#82749e7e':'#a0759b88';shape(0)
    }
  }
  for (let j=0;j<3;j++) {
    ctx.beginPath();ctx.moveTo(0,860)
    for(let x=0;x<=2560;x+=4){
      const a=x/2560*PI*2
      const hill=69*Math.sin(a*2+j*2)**6+25*Math.cos(a*5+j*2)**6+10*Math.sin(a*11+j)**2
      ctx.lineTo(x,674+j*19-hill)
    }
    ctx.lineTo(2560,1280);ctx.lineTo(0,1280);ctx.fillStyle=['#a47f9a','#6e7195','#4f677e'][j];ctx.fill()
  }
  return c
}

export function buildDanang({scene,frame,gap,L,pads,face,batch,TAKEOFF,LANDING,texture,rnd,blender=null}) {
  const v=(x,y,z)=>new T.Vector3(x,y,z)
  const side=[-1,1]
  const meshes = new Map()
  const object=new T.Object3D()
  const color=new T.Color()
  const shapes={
    box:new T.BoxGeometry(1,1,1),
    cone:new T.ConeGeometry(1,1,7),
    sphere:new T.IcosahedronGeometry(1,1),
  }
  function piece(shape,pos,scale,ink,rot=[0,0,0]) {
    const items=meshes.get(shape)||[]
    object.position.copy(pos);object.scale.set(...scale);object.rotation.set(...rot);object.updateMatrix()
    items.push([object.matrix.clone(),ink]);meshes.set(shape,items)
  }
  function span(u,w,width,depth,ink) {
    const axis=w.clone().sub(u)
    object.position.copy(u).lerp(w,.5);object.scale.set(width,axis.length(),depth)
    object.quaternion.setFromUnitVectors(v(0,1,0),axis.normalize());object.updateMatrix()
    const items=meshes.get('box')||[];items.push([object.matrix.clone(),ink]);meshes.set('box',items)
  }
  // Road V2 is supplied independently from the landmark/river composition.
  buildDanangRoad({scene,frame,L,pads,face,batch,TAKEOFF,LANDING,texture,rnd,hanBlender:!!blender,dragonBlender:!!blender})
  // Physical markings stay crisp in the distance, above the fine asphalt texture.
  for(let d=10;d<L-6;d+=8){
    if(d+3.6>TAKEOFF-8 && d<LANDING+7)continue
    if(pads.some(([p])=>Math.abs(gap(d+1.8-p))<5.9))continue
    const a=frame(d),b=frame(d+3.6)
    const bridgeMarks = blender && d >= 426 && d < 709
    const marks = bridgeMarks ? [[-2.12,.12,'#eddfc9'],[2.12,.12,'#eddfc9']] :
      [[-3.05,.093,'#bdcacf'],[0,.13,'#ebc27b'],[3.05,.093,'#bdcacf']]
    for(const [x,w,ink] of marks)
      face(a.at(x-w/2,.032),a.at(x+w/2,.032),b.at(x+w/2,.032),b.at(x-w/2,.032),ink)
    if(d%80===10)batch()
  }
  batch()

  // Graded floodwalls, promenade and layered wet-to-dry beach profile.
  const west=z=>15+3.1*Math.sin(z*.024)+2.5*Math.sin(z*.012+.8)
  const east=z=>253+3.45*Math.cos(z*.021)+2.2*Math.sin(z*.013)
  const shore=danangShoreX
  for(let z=-530;z<295;z+=5) {
    const Z=z+5
    const quad=(x,X,y,Y,ink)=>face(v(x(z),y,z),v(X(z),Y,z),v(X(Z),Y,Z),v(x(Z),y,Z),ink)
    const off=(fn,d)=>z=>fn(z)+d
    quad(()=>-245,off(west,-12),-.92,-.90,'#667978')
    quad(off(west,-12),west,-.89,-.89,z%20===-10?'#c1aaa0':'#ae9a96')
    quad(west,west,-.89,-1.98,'#796a75')
    quad(west,off(west,1.5),-1.55,-1.71,'#a39496')
    quad(east,off(east,14),-.85,-.89,z%20===-10?'#c4a49a':'#ac9b97')
    quad(east,east,-1.94,-.85,'#758087')
    quad(off(east,14),()=>400,-.90,-.92,'#718783')
    if(z<-225||z>=-165){
      quad(()=>400,off(shore,-34),-.92,-.96,'#889b85')
      if(!blender || !(between(z,-415,-225)||between(z,-165,100))){
        quad(off(shore,-34),off(shore,-17),-.96,-1.06,'#cfac89')
        quad(off(shore,-17),off(shore,-8),-1.06,-1.25,'#f7d89f')
        quad(off(shore,-8),off(shore,-2),-1.25,-1.67,'#ead2a9')
        quad(off(shore,-2),shore,-1.67,-1.98,'#a3c7bc')
      }
    }
    if(z%35===-5||z%35===30) {
      for(const [x,s] of [[west(z),-1],[east(z),1]]){
        const lower=v(x,-1.99,z)
        for(let j=0;j<3;j++)
          piece('box',lower.clone().add(v(s*j*.43,.27+j*.18,0)),[1.12,.28,2.3],j%2?'#b7aaa7':'#928d96')
      }
    }
    if(Math.abs(z%40)===10)batch()
  }
  const bridge=d=>between(d,418,719)
  const beach=d=>between(d,720,1126)
  const riverBridge=d=>between(d,1390,1643)
  // Tapered paving and planted-verge geometry bridge the road to the lower grade.
  for(let d=8;d<L;d+=4){
    if(bridge(d)||riverBridge(d)||between(d,TAKEOFF-4,LANDING+5))continue
    const a=frame(d),b=frame(d+4)
    for(const s of side){
      const edge=(r,w)=>{const p=r.at(s*w);p.y=Math.max(-.83,p.y-(w-7)*.27);return p}
      const strip=(w,W,ink)=>face(edge(a,w),edge(a,W),edge(b,W),edge(b,w),ink)
      strip(7.2,10,beach(d)?'#bc9f91':d%8?'#a7989a':'#b2a09d')
      strip(10,11.1,beach(d)?'#e8c5a0':'#748d83')
      strip(11.1,16.4,beach(d)?'#bba889':'#71897f')
    }
  }
  batch()

  const water = new T.Mesh(new T.PlaneGeometry(1250,1180), new T.ShaderMaterial({
    fog:true,
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog,{uTime:{value:0}}]),
    vertexShader:`
      #include <fog_pars_vertex>
      varying vec2 p;
      void main(){p=(modelMatrix*vec4(position,1.)).xz;
      vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying vec2 p; uniform float uTime;
      void main(){
        float wind=sin(p.x*.13+uTime*.79)*1.8+sin(p.x*.39-uTime*.41);
        float wave=sin(p.y*1.12+p.x*.17+wind+uTime*1.96);
        float chop=sin(p.y*.61-p.x*.35+uTime*1.21);
        float glint=smoothstep(.71,.99,wave)*(.18+.82*pow(.5+.5*chop,4.));
        float coast=472.+4.8*sin(p.y*.013+.65)+3.4*sin(p.y*.032);
        float band=p.x-coast;
        float tide=.86+1.45*sin(.075*p.y+uTime*.93)+.51*sin(.22*p.y-uTime*.52);
        float curl=sin(.34*p.y)+.38*sin(.76*p.y+.6*uTime);
        float foam=(1.-smoothstep(.13,1.65,abs(band-tide)))*.78+
          (1.-smoothstep(.12,1.25,abs(band-8.-tide*1.8-curl)))*.27;
        foam*=smoothstep(1.,14.,p.y+524.)*smoothstep(1.,16.,295.-p.y);
        float ocean=smoothstep(-7.,35.,band);
        float nearBeach=pow(clamp(1.-abs(band)/30.,0.,1.),2.)*step(-7.,band);
        vec3 base=mix(vec3(.015,.091,.145),vec3(.019,.20,.29),ocean);
        base+=vec3(.015,.16,.14)*nearBeach;
        float warm=exp(-abs(p.x-(127.+.094*p.y+2.*wind))*.049);
        warm*=.19+.81*pow(.5+.5*sin(1.02*p.y+uTime*1.17+.5*chop),8.);
        gl_FragColor=vec4(base+glint*vec3(.068,.123,.153)+
          warm*vec3(.35,.13,.072)+foam*vec3(.48,.70,.62),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }))
  water.rotation.x=-PI/2;water.position.set(167,DANANG_SEA_LEVEL,-106);scene.add(water)

  for(const [start,end,tint] of (blender ? [[1390,1454,'#566e7f'],[1582,1630,'#566e7f']] : [[424,704,'#b67840'],[1390,1630,'#566e7f']]))
    for(let d=start;d<end;d+=32){
      const a=frame(d)
      for(const s of side){
        const p=a.at(s*4.1,-1); const foot=p.clone();foot.y=-3.2
        span(foot,p,2.12,3.0,tint)
      }
      span(a.at(-7.15,-.96),a.at(7.15,-.96),.8,.69,tint)
    }
  if (!blender) {
  // Cầu Rồng: silhouette-first ochre ribs, woven scales, a readable head and warm light.
  const gold='#dfa039',light='#ffe3a3',shadow='#8f4b33', ember='#ffbf64'
  const dragon=(d)=>{
    const u=(d-449)/236
    const phase=u*PI*4+.48
    return frame(d).at(-9.85-.92*Math.sin(u*7),2.25+5.6*Math.sin(phase)**2)
  }
  function rib(a,b,w,h,tint) { span(a,b,w,h,tint) }
  for(let d=450;d<673;d+=2) {
    const u=dragon(d), w=dragon(d+2), a=frame(d)
    const k=1.07-.47*(d-450)/223
    span(u,w,1.95*k,2.05*k,shadow)
    span(u.clone().add(v(0,.82*k,0)),w.clone().add(v(0,.82*k,0)),1.80*k,.34,light)
    for(const s of side){
      const flap=(p,off,Y)=>p.clone().addScaledVector(a.r,s*off*k).add(v(0,Y*k,0))
      const x=flap(u,1.11,-.38), x2=flap(w,.86,-.61)
      const y=flap(u,.94,.66), y2=flap(w,1.28,.11)
      face(x,x2,y2,y,d%6===0?'#bd7035':gold)
      face(x,y,y2,flap(u,1.33,.06),d%6===0?'#ffd284':'#f0b44f')
    }
    if(d%4===2) {
      const p=u.clone().add(v(0,.94*k,0)), q=w.clone().add(v(0,.94*k,0))
      piece('cone',p.clone().lerp(q,.34).add(v(0,.63*k,0)),[.49*k,1.35*k,.47*k],d%8===2?light:ember,[0,0,-.54])
      const road=a.at(-8.15,0.15)
      if(d%16===2){
        span(road,u,.28,.32,shadow)
        span(road.clone().addScaledVector(a.dir,2.1),u,.16,.19,gold)
        piece('sphere',p.clone().addScaledVector(a.r,.38),[.26,.20,.25],'#fff0b2')
      }
    }
  }
  const head=frame(449)
  const hj=(x,y,z=0)=>head.at(x,y,z)
  const yaw=Math.atan2(head.r.x,head.r.z)
  piece('sphere',hj(-11.06,7.3),[2.10,1.64,1.56],gold,[0,yaw,0])
  piece('sphere',hj(-9.1,7.04),[1.67,.79,1.22],'#f1b458',[0,yaw,0])
  piece('sphere',hj(-9.28,5.82),[1.55,.38,1.02],shadow,[0,yaw,0])
  piece('sphere',hj(-8.1,6.45),[.61,.45,.73],'#54273a',[0,yaw,0])
  span(dragon(452),hj(-11.25,6.87),1.84,1.58,gold)
  for(const s of side){
    piece('sphere',hj(-9.58,7.58,s*1.15),[.57,.55,.44],light)
    piece('sphere',hj(-9.39,7.56,s*1.42),[.25,.29,.22],'#23223e')
    piece('sphere',hj(-9.27,7.65,s*1.54),[.085,.085,.077],'#fff7d6')
    piece('sphere',hj(-8.12,7.16,s*.57),[.17,.12,.14],shadow)
    const brow=[hj(-8.9,7.87,s*1.20),hj(-10.13,8.34,s*1.30),hj(-11.16,8.16,s*1.42)]
    for(let i=0;i<brow.length-1;i++)rib(brow[i],brow[i+1],.33,.27,ember)
    const antler=[hj(-11.0,8.16,s*.82),hj(-11.87,9.54,s*1.25),hj(-13.25,9.71,s*1.63),hj(-13.72,10.45,s*1.69)]
    for(let i=0;i<antler.length-1;i++)rib(antler[i],antler[i+1],.31-.066*i,.26-.05*i,light)
    rib(antler[1],hj(-11.74,10.51,s*1.55),.14,.16,light)
    for(let i=0;i<4;i++){
      const q=hj(-10.2-i*.47,7.95-i*.21,s*(1.47+i*.06))
      const r=hj(-11.2-i*.61,7.77-i*.33,s*(2.04+i*.14))
      const t=hj(-10.48-i*.57,6.89-i*.24,s*(1.36+i*.03))
      face(q,r,t,t,i%2?'#b45d36':'#f0a94e')
    }
    const whisker=[hj(-8.4,6.88,s*.68),hj(-8.82,7.10,s*1.68),hj(-10.28,7.41,s*2.62),hj(-11.58,8.08,s*2.81)]
    for(let i=0;i<whisker.length-1;i++)rib(whisker[i],whisker[i+1],.10,.095,light)
    for(let i=0;i<3;i++)piece('cone',hj(-8.23-i*.41,6.32,s*(.61+i*.07)),[.113,.44-i*.053,.13],'#fff1c7',[0,0,PI])
  }
  const tail0=dragon(673)
  for(let d=673;d<702;d+=2){
    const t=(d-673)/29, a=frame(d)
    const p=a.at(-9.9-3.4*t,tail0.y-a.p.y+4.6*t*t)
    const u=frame(d+2).at(-9.9-3.4*(t+2/29),tail0.y-frame(d+2).p.y+4.6*(t+2/29)**2)
    span(p,u,.95*(1-t),.90*(1-t),gold)
    const fin=p.clone().add(v(0,(.45+1.6*t)*(1-t*.61),0))
    face(p,fin,u,u,t>.65?'#ffd681':'#ba6b31')
  }
  batch()
  }
  const treesV4 = hasDanangV4Trees(blender), boatsV4 = hasDanangV4Boats(blender)
  const inherited = buildDanangLandscape({scene,frame,gap,L,TAKEOFF,LANDING,texture,rnd,blender,treesV4,boatsV4})
  const sailFleet = mountDanangFleet(scene,blender)
  if(blender){
    const replaced = /nhà phố|Nhà thờ hồng|Mỹ Khê • (khách sạn|hàng dừa|chòi cứu hộ)|triền núi|Bảng hiệu/
    for(const o of inherited.children)if(replaced.test(o.name))o.visible=false
    mountDanangBlender({scene,frame,assets:blender})
  }
  // Return crossing: layered stay cables and warm lantern-lit riverfront.
  for(let i=0;i<21;i++){
    const z=-326+i*24, x=west(z)-3.45
    span(v(x,-.88,z),v(x,3.56,z),.15,.15,'#32515e')
    piece('box',v(x,3.42,z),[.42,.63,.42],'#c18860')
    piece('sphere',v(x,3.63,z),[.31,.34,.31],'#ffdc9c')
  }
  const boatPal=[['#514a65','#f4cd90'],['#2f666e','#ecab84'],['#764c60','#f4d9ad']]
  for(const [i,[x,z,rot,size]] of [[53,-293,.31,1],[218,-316,-.27,1.4],[101,-241,1.12,1.6],
    [189,-95,-.38,.9],[70,16,.34,1.62],[172,117,-.40,1.15],[27,119,.12,.78]].entries()){
    const [hull,roof]=boatPal[i%3]
    const at=(X,y,Z)=>v(x+(X*Math.cos(rot)+Z*Math.sin(rot))*size,y,z+(-X*Math.sin(rot)+Z*Math.cos(rot))*size)
    piece('sphere',at(0,-1.81,0),[2.01*size,.64,5.65*size],hull,[0,rot,0])
    piece('box',at(0,-1.24,0),[3.02*size,.25,6.9*size],roof,[0,rot,0])
    for(const s of side) {
      span(at(s*1.28,-.5,-3),at(s*1.28,-.5,3),.097,.12,'#ffe6a3')
      for(let q=-3;q<3.5;q+=1.5) span(at(s*1.28,-1.15,q),at(s*1.28,-.5,q),.085,.086,'#f5c88e')
    }
    if(i%2===0){
      piece('box',at(0,-.12,.7),[1.7*size,1.3,3.0*size],'#607986',[0,rot,0])
      piece('box',at(0,.57,.7),[2.08*size,.23,3.65*size],roof,[0,rot,0])
    } else {
      const mast=at(0,3.15,0), top=at(0,2.87,.32), aft=at(0,-.44,2.99), low=at(0,-.44,.14)
      span(at(0,-1.15,0),mast,.10,.10,'#bda49b')
      face(top,aft,low,low,paletteSails(i))
    }
  }
  function paletteSails(i){return i%3===1?'#e79380':'#edc982'}
  if(!blender) {
  for(const d of [1457,1544]){
    const a=frame(d)
    const low=a.at(11.45,-1.8,-6), mid=a.at(11.11,6.2,-2), top=a.at(9.73,16.7,6)
    span(low,mid,1.22,1.72,'#4cacbf')
    span(mid,top,.79,1.36,'#80c9d8')
    span(low.clone().addScaledVector(a.r,.60),top.clone().addScaledVector(a.r,.37),.19,.22,'#b9ebed')
    for(let i=1;i<=7;i++) {
      const from=top.clone().lerp(mid,.069*i), to=frame(d+i*5.1).at(7.61,.50)
      span(from,to,.105,.105,i%2?'#a2d4dc':'#e0eddc')
    }
    for(let i=1;i<=4;i++)span(top.clone().lerp(mid,.08*i),frame(d-i*6).at(7.65,.57),.095,.095,'#7fb6c3')
    for(let level=0;level<4;level++)
      piece('box',low.clone().lerp(mid,.08*level),[2.86-level*.31,.42,3.22-level*.3],'#508097')
  }
  }
  for(const s of side)for(let d=1406;d<1618;d+=5.5){
    if(blender&&d>=1454&&d<1583)continue
    const a=frame(d), b=frame(d+5.5)
    const p=a.at(s*8.25,3.18+Math.sin(d*.57)*.16), q=b.at(s*8.25,3.18+Math.sin((d+5.5)*.57)*.16)
    span(p,q,.045,.045,'#9f7680')
    const j=Math.floor(d/5.5)%3
    const loc=p.clone().add(v(0,-.31,0))
    piece('sphere',loc,[.24,.32,.24],['#ffc86a','#ea8e8f','#ffdda0'][j])
    piece('box',loc.clone().add(v(0,.23,0)),[.24,.054,.24],'#a27365')
    if(Math.floor(d/5.5)%3===1)span(a.at(s*8.25,-.9),p,.133,.154,'#436c7d')
  }
  // Broad water stairs and mooring piles at the old city waterfront.
  for(const z of [-155,-83,23,96,132]){
    for(let i=0;i<5;i++){
      const x=west(z)+.25+i*.58
      piece('box',v(x,-1.12-i*.13,z),[1.12-.12*i,.35,10.6-i*.81],i%2?'#a8a099':'#baa7a0')
    }
    for(const side of [-1,1]){
      span(v(west(z)+2.63,-1.97,z+side*4.9),v(west(z)+2.63,-.23,z+side*4.9),.20,.22,'#806a6d')
    }
  }
  batch()
  // Layered race-entry gantry; supports stay outside the collision envelope.
  const arch=frame(22), skyBlue='#416c8d'
  for(const s of side){
    const p=arch.at(s*7.58,-.48), q=arch.at(s*7.58,6.85)
    span(p,q,.84,1.20,'#526781')
    span(arch.at(s*7.24,-.30,-.64),arch.at(s*7.24,6.68,-.64),.23,.24,'#98d8d1')
    for(let i=0;i<4;i++)
      piece('box',arch.at(s*7.59,.04+i*.31),[1.62-.19*i,.29,1.53-.12*i],i%2?skyBlue:'#9fbdbd')
    const a=arch.at(s*7.60,6.94), b=arch.at(s*4.20,7.45)
    span(a,b,.30,.74,'#f7c77c')
    span(a,arch.at(s*6.96,8.21),.22,.36,skyBlue)
  }
  span(arch.at(-7.48,5.30),arch.at(7.48,5.30),.32,.51,'#314862')
  span(arch.at(-7.3,6.94),arch.at(7.3,6.94),.28,.61,'#ffe3a2')
  for(let i=-6;i<=6;i++)piece('box',arch.at(i,5.07,-.45),[.30,.17,.30],i%2?'#ed8f81':'#86ded3')
  for(const [shape,items] of meshes){
    const mesh=new T.InstancedMesh(shapes[shape],new T.MeshLambertMaterial({color:0xffffff}),items.length)
    items.forEach(([matrix,ink],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(ink))})
    mesh.computeBoundingSphere();scene.add(mesh)
  }
  // Keep an authored contrast even though the original game has no scene lamps.
  scene.add(new T.HemisphereLight(0xe7ebff,0x8ba4c4,1.46))
  const sun=new T.DirectionalLight(0xffcf9a,1.76);sun.position.set(-76,130,65);scene.add(sun)

  function sign(d,x,y,w,h,label,sub,tone,both=false){
    const map=texture(832,236,(c,W,H)=>{
      const ground=c.createLinearGradient(0,0,W,H)
      ground.addColorStop(0,'#142642'); ground.addColorStop(1,'#224361')
      c.fillStyle=ground;c.fillRect(0,0,W,H)
      c.strokeStyle=tone;c.lineWidth=7;c.strokeRect(15,13,W-30,H-26)
      for(const x of [31,W-98]){
        for(let i=0;i<4;i++){
          c.fillStyle=i%2?'#436178':tone
          c.fillRect(x+i*17,34,11,12)
          c.fillRect(x+i*17,H-45,11,12)
        }
      }
      c.font='800 83px "Be Vietnam Pro", sans-serif';c.textAlign='center'
      c.fillStyle='#fff5df';c.fillText(label,W/2,109,W*.87)
      c.fillStyle=tone;c.font='800 41px "Be Vietnam Pro", sans-serif';c.fillText(sub,W/2,174,W*.87)
    })
    map.colorSpace=T.SRGBColorSpace
    const mat=new T.MeshBasicMaterial({map})
    const form=new T.PlaneGeometry(w,h)
    const a=frame(d)
    const panel=new T.Mesh(form,mat);panel.position.copy(a.at(x,y));panel.quaternion.copy(a.q);scene.add(panel)
    if(both){const back=panel.clone();back.rotateY(PI);back.position.addScaledVector(a.dir,.035);scene.add(back)}
  }
  sign(22,0,6.14,13.35,1.90,'ĐÀ NẴNG','SÔNG HÀN  /  VIỆT NAM','#f6c977',true)
  sign(412,9.25,2.75,5.65,1.67,'CẦU RỒNG','ĐỔI LÀN KHI CÓ TÍN HIỆU','#ffd27b')
  sign(745,-9.5,2.4,5.35,1.54,'MỸ KHÊ','ĐƯỜNG VEN BIỂN','#8feadd')
  sign(1175,9,2.65,5.63,1.7,'SƠN TRÀ','KHÚC CUA VEN NÚI','#c2e9ad')
  sign(1365,-9.55,2.5,6.2,1.78,'SÔNG HÀN','KHU VỰC PHÁO HOA','#ffb2aa')
  return (_d,t)=>{
    water.material.uniforms.uTime.value=t
    sailFleet(t)
  }
}
