import * as T from 'three'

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
  c.width = 2048; c.height = 1024
  const ctx = c.getContext('2d')
  const gradient = ctx.createLinearGradient(0, 0, 0, 700)
  ;['#222959','#3b5792','#b689aa','#ffcc9e','#f3c4ac'].forEach((color,i) =>
    gradient.addColorStop([0,.32,.58,.76,1][i],color))
  ctx.fillStyle=gradient;ctx.fillRect(0,0,c.width,c.height)
  for (const x of [-1320, 728, 2776]) {
    const glow=ctx.createRadialGradient(x,454,14,x,454,190)
    glow.addColorStop(0,'#fff0bca8');glow.addColorStop(1,'#ff9c7f00')
    ctx.fillStyle=glow;ctx.fillRect(x-190,264,380,380)
    ctx.fillStyle='#fff2c8';ctx.beginPath();ctx.arc(x,454,36,0,PI*2);ctx.fill()
  }
  for (let i=0;i<28;i++) {
    const x=i*87%2048,y=362+(i*67%85)
    ctx.fillStyle=i%3 ? '#ffd7be59' : '#ffe0cc89'
    for (const x0 of [x-2048,x,x+2048]) {
      ctx.beginPath();ctx.ellipse(x0,y,74+i%5*15,4+i%4,-.04,0,PI*2);ctx.fill()
    }
  }
  for (let j=0;j<3;j++) {
    ctx.beginPath();ctx.moveTo(0,680)
    for(let x=0;x<=2048;x+=4){
      const a=x/2048*PI*2
      const hill=38*Math.sin(a*2+j*2)**4+24*Math.cos(a*5+j*2)**4
      ctx.lineTo(x,537+j*14-hill)
    }
    ctx.lineTo(2048,1024);ctx.lineTo(0,1024);ctx.fillStyle=['#a48ba8','#797996','#596e84'][j];ctx.fill()
  }
  return c
}

export function buildDanang({scene,frame,gap,L,pads,face,batch,TAKEOFF,LANDING,texture,rnd}) {
  const v=(x,y,z)=>new T.Vector3(x,y,z)
  const side=[-1,1]
  const meshes = new Map()
  const object=new T.Object3D()
  const color=new T.Color()
  const shapes={
    box:new T.BoxGeometry(1,1,1),
    cone:new T.ConeGeometry(1,1,7),
    trunk:new T.CylinderGeometry(.76,1,1,6),
    sphere:new T.IcosahedronGeometry(1,1),
    rock:new T.DodecahedronGeometry(1,0),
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
  const bridge=d=>between(d,418,719)
  const beach=d=>between(d,720,1126)
  const riverBridge=d=>between(d,1390,1643)
  const paved = ['#374453','#3a4755','#3b4956','#3b4858']
  for(let d=0;d<L;d+=2) {
    if(between(d,TAKEOFF,LANDING))continue
    const a=frame(d),b=frame(d+2)
    const strip=(x,y,X,Y,ink)=>face(a.at(x,y),a.at(X,Y),b.at(X,Y),b.at(x,y),ink)
    strip(-7.5,0,7.5,0,paved[Math.floor(d/2)%4])
    if (!(d%8>2)) {
      strip(-.11,.021,.11,.021,'#e9cf8a')
      for(const s of side) strip(s*3.1,.013,s*3.19,.013,'#c7cacc')
    }
    for(const s of side) {
      const gold=bridge(d), teal=riverBridge(d)
      strip(s*6,.017,s*6.99,.017,d%4 ? '#eae0d3' : gold?'#cf7b19':teal?'#2c7f91':'#b95d4b')
      strip(s*7,0,s*7,-.67,'#263642')
      strip(s*7.28,.6,s*7.28,.78,gold?'#f8ae3e':teal?'#74d7df':'#bdd9d9')
      strip(s*7.28,.78,s*7.45,.78,gold?'#ffdd82':teal?'#b4f8eb':'#e3f6ef')
      if(d%4===0) span(a.at(s*7.35,-.08),a.at(s*7.35,.77),.19,.19,gold?'#cf7325':'#456275')
      if(d%24===0) {
        const hi=a.at(s*8.1,4.55)
        span(a.at(s*8.1,-.6),hi,.16,.16,'#314f64')
        span(hi,a.at(s*6.65,4.3),.14,.14,'#456478')
        piece('box',a.at(s*6.65,4.29),[.66,.18,.42],'#fff1b0')
      }
    }
    if(d%80===78)batch()
  }
  for(let row=0;row<3;row++)for(let i=-10;i<10;i++){
    const p=(x,z)=>frame(z*.6-.9).at(x*.63,.027)
    face(p(i,row),p(i+1,row),p(i+1,row+1),p(i,row+1),(i+row)%2?'#222a44':'#f9ead8')
  }
  for(const [d,x] of pads) {
    const p=(X,z,y=.039)=>frame(d+z).at(x+X,y)
    face(p(-1.57,-4),p(1.57,-4),p(1.57,4),p(-1.57,4),'#126d83')
    for(let z=-3;z<3;z+=2.3) for(const s of side)
      face(p(0,z+1.35,.055),p(s*1.32,z+.28,.055),p(s*1.32,z-.2,.055),p(0,z+.65,.055),'#9df9e3')
  }
  batch()

  // Two banks along the Hàn River and a separate East Sea shoreline, not a reskin.
  const bank=(a,b,z,Z,ink,y=-.82)=>face(v(a,y,z),v(b,y,z),v(b,y,Z),v(a,y,Z),ink)
  bank(-235,17,-535,300,'#70817f')
  bank(256,402,-530,300,'#82968b')
  // A narrow inlet from the sea under the jump, with a visible sand lip on each side.
  for(const [lo,hi] of [[-524,-222],[-169,277]]) {
    bank(402,438,lo,hi,'#82968b')
    bank(438,461,lo,hi,'#f4d4a0')
    bank(461,469,lo,hi,'#f8e5ad',-1.19)
    bank(469,475,lo,hi,'#b9e0cb',-1.7)
  }
  for (let z=-513;z<283;z+=16) {
    bank(6,17,z,z+16,z%32===-1?'#c2aaa5':'#b6a5a0',-.72)
    bank(256,267,z,z+16,(z%32+32)%32<16?'#c9af9c':'#b9a9a3',-.72)
  }
  // Sloping banks keep areas outside the shoulders grounded through switchbacks.
  for(let d=8;d<L;d+=4){
    if(bridge(d)||riverBridge(d)||between(d,TAKEOFF-4,LANDING+5))continue
    const a=frame(d),b=frame(d+4)
    for(const s of side){
      const edge=(r,w)=>{const p=r.at(s*w);p.y=Math.max(-.65,p.y-(w-7)*.24);return p}
      const ink=beach(d)?(s>0?'#c69e74':'#b5a88e'):(d%20?'#819389':'#83998c')
      face(edge(a,7.1),edge(a,14.5),edge(b,14.5),edge(b,7.1),ink)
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
        float wave=sin(p.y*1.9+p.x*.22+sin(p.x*.27-uTime)*1.8+uTime*2.);
        float glint=smoothstep(.88,.995,wave)*(.25+.75*pow(.5+.5*sin(p.x*.24-p.y*.4),4.));
        float shore=0.79+1.15*sin(.09*p.y)+0.55*sin(.16*p.y+uTime*1.2);
        float foam=(1.-smoothstep(.05,1.3,abs(p.x-475.-shore)))*
          smoothstep(0.,12.,p.y+524.)*smoothstep(0.,12.,277.-p.y);
        vec3 base=mix(vec3(.027,.22,.26),vec3(.04,.33,.36),smoothstep(461.,491.,p.x));
        gl_FragColor=vec4(base+glint*vec3(.11,.17,.17)+foam*vec3(.48,.55,.46),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }))
  water.rotation.x=-PI/2;water.position.set(167,-2.05,-106);scene.add(water)

  for(const [start,end,tint] of [[424,704,'#b67840'],[1390,1630,'#566e7f']])
    for(let d=start;d<end;d+=32){
      const a=frame(d)
      for(const s of side){
        const p=a.at(s*4.1,-1); const foot=p.clone();foot.y=-3.2
        span(foot,p,2.12,3.0,tint)
      }
      span(a.at(-7.15,-.96),a.at(7.15,-.96),.8,.69,tint)
    }
  // Gold, low-poly dragon. The first crest is attached to the event mouth at d=449.
  const gold='#f5af35',light='#ffe18a',shadow='#b86a25'
  const dragon=(d)=>{
    const u=(d-449)/222
    return frame(d).at(-9.25,2.3+4.45*Math.sin(u*PI*3.2+.68)**2)
  }
  for(let d=450;d<671;d+=3) {
    const u=dragon(d), w=dragon(d+3)
    span(u,w,1.7,1.57,gold)
    piece('sphere',u,[1.13,1.11,1.32],d%2?gold:light)
    piece('cone',u.clone().add(v(0,1.05,0)),[.54,1.38,.64],d%2?light:shadow,[.29,0,-.42])
    if(d%21===9)span(frame(d).at(-8.8,-.55),u,.33,.47,shadow)
  }
  const head=frame(449)
  const jaw=head.at(-8,6.5)
  const yaw=Math.atan2(head.r.x,head.r.z)
  piece('sphere',head.at(-9.63,7.05),[1.83,1.6,1.3],gold,[0,yaw,0])
  piece('box',head.at(-7.97,7.14),[1.7,.76,2.42],gold,[0,yaw,0])
  piece('box',head.at(-7.94,5.96),[1.59,.43,2.16],shadow,[0,yaw,0])
  span(dragon(451),head.at(-10.05,6.58),1.68,1.68,gold)
  for(const s of side){
    piece('sphere',head.at(-8.66,7.55,s*1.03),[.32,.33,.28],'#fff0aa')
    piece('sphere',head.at(-8.55,7.56,s*1.26),[.13,.17,.13],'#332437')
    span(head.at(-9.75,8.07,s*.69),head.at(-11.73,9.13,s*1.27),.2,.23,light)
    piece('cone',jaw.clone().add(head.dir.clone().multiplyScalar(s*.53)),[.15,.53,.15],'#fff0ca',[0,0,PI])
  }
  for(let d=672;d<697;d+=4){
    const a=frame(d);piece('cone',a.at(-9.1,2.55+(d-672)*.09),[.64-(d-672)*.019,1.35,.59],gold,[.75,0,.26])
  }

  // Bạch Đằng façades in alternating heights, glass towers and lit shophouse awnings.
  const windows=['#ffd994','#a7dcdf','#729fb6','#ffe8be']
  const facades=['#536e89','#425e7c','#8099ad','#c6b3a5','#bb9b96','#6e7089']
  for(let i=0;i<69;i++){
    const z=-450+i*10.5, x=(i%3===0?-132:-81)-rnd()*42
    const h=5+rnd()*(i%8===0?27:15), w=8+rnd()*8, dz=7+rnd()*5
    piece('box',v(x,h*.5-.8,z),[w,h,dz],facades[i%facades.length])
    piece('box',v(x,h-.7,z),[w+1,.67,dz+1],i%5===0?'#d0dad4':'#3d596e')
    for(let floor=2.6;floor<h-1;floor+=2.25) for(let j=-1;j<=1;j++)
      if(rnd()>.24)piece('box',v(x+w*.501,floor,z+j*2.4),[.10,.98,1.38],windows[(i+j+4)%4])
  }
  for(let z=-130;z<106;z+=20) {
    const a = frame(20+(-z+106)*.32)
    const p = a.at(11,-.25)
    piece('box',p.clone().add(v(0,1.15,0)),[4.2,2.1,4.4],'#dcc4a5')
    piece('box',p.clone().add(v(.38,2.3,0)),[5.55,.25,4.8],z%3?'#ce6057':'#309894',[0,.15,-.12])
  }
  function palm(p,h,seed){
    const crown=p.clone().add(v(Math.sin(seed*.42)*1.05,h,.55))
    span(p,crown,.23,.27,'#7b6558')
    for(let i=0;i<7;i++){
      const a=i/7*PI*2+seed
      const end=crown.clone().add(v(Math.sin(a)*h*.42,-h*.15,Math.cos(a)*h*.42))
      const up=crown.clone().lerp(end,.5).add(v(0,h*.12,0))
      span(crown,up,.34,.25,'#376c61')
      span(up,end,.28,.15,i%2?'#6c9f70':'#4b8869')
    }
  }
  for(let d=724;d<1172;d+=13){
    if(between(d,TAKEOFF-5,LANDING+5))continue
    const a=frame(d)
    palm(a.at(d%3?11.9:-12.5,-1.88),3.1+rnd()*2.4,d)
    if(d%4===0){
      const p=a.at(15,-.54)
      piece('trunk',p.clone().add(v(0,.8,0)),[.11,1.6,.11],'#be9981')
      piece('cone',p.clone().add(v(0,1.65,0)),[1.35,.67,1.35],d%5?'#ea7c71':'#f9df97')
    }
  }
  for(let i=0;i<32;i++){
    const x=291+rnd()*117,z=-482-rnd()*80,h=9+rnd()*35,r=9+rnd()*30
    piece('rock',v(x,h*.34,z),[r,h*.73,r*.87],['#496c6b','#5b8078','#576c75','#729082'][i%4],[.35,rnd()*PI,.12])
  }
  for(let d=1150;d<1350;d+=9){
    const p=frame(d).at(-10.7-rnd()*11,-1.8)
    piece('rock',p,[4+rnd()*6,1.7+rnd()*6,3+rnd()*5],d%3?'#50756f':'#719183',[.25,rnd()*PI,.15])
  }
  // Lit skyline walkway, river barges and the sail-like spans of the return crossing.
  for(let i=0;i<21;i++){
    const z=-326+i*24
    piece('box',v(9,1.42,z),[.20,4.5,.22],'#2d5964')
    piece('sphere',v(9,3.63,z),[.37,.37,.37],'#ffde88')
    if(i%4===2){
      const x=42+i*7
      piece('box',v(x,-1.66,z),[3.9,1.25,12.7],'#815d66',[0,.31,0])
      piece('box',v(x,.04,z),[2.8,1.42,5.2],'#fff0c1',[0,.31,0])
    }
  }
  for(const d of [1438,1516,1596]){
    const a=frame(d)
    const top=a.at(9.2,13.1)
    span(a.at(10.65,-2.8),top,.63,.67,'#86becb')
    for(let z=-20;z<=20;z+=8) span(top,frame(d+z).at(7.4,.7),.105,.105,'#acd9d8')
  }
  for(let d=1410;d<1589;d+=8){
    const a=frame(d), b=frame(d+8)
    const p=a.at(-8.55,3.6), q=b.at(-8.55,3.6)
    span(p,q,.035,.035,'#4c6172')
    piece('sphere',p,[.32,.39,.32],['#ffb55e','#e77a87','#ffdd99'][(d>>3)%3])
    if(d%24===18)span(a.at(-8.55,-1),p,.12,.16,'#365267')
  }
  for(const [shape,items] of meshes){
    const mesh=new T.InstancedMesh(shapes[shape],new T.MeshLambertMaterial({color:0xffffff}),items.length)
    items.forEach(([matrix,ink],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(ink))})
    mesh.computeBoundingSphere();scene.add(mesh)
  }
  // Keep an authored contrast even though the original game has no scene lamps.
  scene.add(new T.HemisphereLight(0xffeadb,0x78a8d5,2.0))
  const sun=new T.DirectionalLight(0xffdca9,1.6);sun.position.set(-76,130,65);scene.add(sun)

  function sign(d,x,y,w,h,label,sub,tone,both=false){
    const map=texture(832,236,(c,W,H)=>{
      c.fillStyle='#172a43';c.fillRect(0,0,W,H)
      c.fillStyle=tone;c.fillRect(0,0,19,H);c.fillRect(19,0,W-19,7);c.fillRect(19,H-7,W-19,7)
      c.font='900 69px "Be Vietnam Pro", sans-serif';c.textAlign='center'
      c.fillStyle='#fff5df';c.fillText(label,W/2+4,104,W*.9)
      c.fillStyle=tone;c.font='700 35px "Be Vietnam Pro", sans-serif';c.fillText(sub,W/2+4,168,W*.9)
    })
    map.colorSpace=T.SRGBColorSpace
    const mat=new T.MeshBasicMaterial({map})
    const form=new T.PlaneGeometry(w,h)
    const a=frame(d)
    const panel=new T.Mesh(form,mat);panel.position.copy(a.at(x,y));panel.quaternion.copy(a.q);scene.add(panel)
    if(both){const back=panel.clone();back.rotateY(PI);back.position.addScaledVector(a.dir,.035);scene.add(back)}
  }
  const a=frame(22)
  for(const s of side) scene.add(new T.Mesh(new T.BoxGeometry(.5,5.35,.55),new T.MeshBasicMaterial({color:0xbeced1})).translateX(a.at(7.18*s).x).translateY(a.p.y+2.675).translateZ(a.at(7.18*s).z))
  sign(22,0,5.65,13,3.2,'ĐÀ NẴNG','SÔNG HÀN  /  VIỆT NAM','#f6c977',true)
  sign(412,9.25,2.75,5.65,1.67,'CẦU RỒNG','ĐỔI LÀN KHI CÓ TÍN HIỆU','#ffd27b')
  sign(745,-9.5,2.4,5.35,1.54,'MỸ KHÊ','ĐƯỜNG VEN BIỂN','#8feadd')
  sign(1175,9,2.65,5.63,1.7,'SƠN TRÀ','KHÚC CUA VEN NÚI','#c2e9ad')
  sign(1365,-9.55,2.5,6.2,1.78,'SÔNG HÀN','KHU VỰC PHÁO HOA','#ffb2aa')
  return (_d,t)=>{water.material.uniforms.uTime.value=t}
}
