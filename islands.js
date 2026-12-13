import * as T from 'three'
import { createEncounters } from './guardians.js'
import { kraken, dinosaur, dinosaurPreview, obstacles } from './wildlife.js'
import { dinoVolcanoLod } from './dino-lod.js'
const { cos, sin, PI } = Math
export function islandSky(dino) {
  const canvas = document.createElement('canvas')
  canvas.width = 2560
  canvas.height = 1280
  const c = canvas.getContext('2d'),
    sky = c.createLinearGradient(0, 100, 0, 800)
  const palette = dino
    ? ['#30204e', '#652852', '#db4944', '#ffb45b', '#fcda8e']
    : ['#112b73', '#1867ca', '#25b8ee', '#94f9f6', '#ffeacb']
  palette.forEach((col, i) =>
    sky.addColorStop([0, 0.29, 0.52, 0.75, 1][i], col),
  )
  c.fillStyle = sky
  c.fillRect(0, 0, 2560, 1280)
  for (let x = 350; x < 2600; x += 1450) {
    c.fillStyle = dino ? '#ffdd77' : '#fffcda'
    c.beginPath()
    c.arc(x, 498, 63, 0, PI * 2)
    c.fill()
  }
  for (let j = 0; j < 17; j++) {
    const x = j * 158,
      y = 548 + sin(j * 1.82) * 35
    for (let i = 0; i < 8; i++) {
      c.fillStyle = dino ? '#ffbc7591' : '#fff8e4'
      c.beginPath()
      c.ellipse(
        x + i * 15,
        y + sin(i * 0.92) * 7,
        32,
        5 + 8 * (1 + cos(i * 1.1)),
        0,
        0,
        PI * 2,
      )
      c.fill()
    }
  }
  for (let j = 0; j < 2; j++) {
    c.fillStyle = (dino ? ['#b34447', '#803551'] : ['#599ebc', '#127c98'])[j]
    c.beginPath()
    c.moveTo(0, 890)
    for (let i = 0; i <= 256; i++) {
      const r = (i / 256) * PI * 2
      c.lineTo(
        i * 10,
        645 +
          j * 34 -
          62 * Math.pow(0.5 + 0.5 * sin(r * (11 + j) + j * 4), 3) -
          14 * sin(r * 7 + j * 2) -
          6 * cos(r * 63),
      )
    }
    c.lineTo(2560, 890)
    c.fill()
  }
  for (let j = 0; j < 9; j++) {
    const y = 525 + sin(j * 13) * 42
    for (let i = 0; i < 5; i++) {
      c.save()
      c.translate(
        86 + j * 304 + i * 13,
        y + Math.abs(i - 2) * 6 + sin(i * 4) * 4,
      )
      c.rotate(0.36 * sin(i + j))
      c.fillStyle = dino ? '#75303f' : '#206795'
      c.beginPath()
      c.moveTo(-8, -4)
      c.quadraticCurveTo(-3, -4, 0, 0)
      c.quadraticCurveTo(3, -4, 9, -4)
      c.quadraticCurveTo(3, -2, 0, 3)
      c.closePath()
      c.fill()
      c.restore()
    }
  }
  return canvas
}
// World-space moving highlights for ocean swells or molten crust.
function surface({ scene, dino, dinoModels }) {
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    defines: dino ? dinoModels?.size ? { LAVA: 1, VOLCANIC_V2: 1 } : { LAVA: 1 } : {},
    vertexShader: `varying vec3 p;
   void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p;uniform float time;
   void main(){
     float t=time*1.34;
     vec2 u=p.xz;
     float waves=sin(u.y*1.69+2.*sin(u.x*.39+t*.54)+t)+sin(u.x*.37+u.y*1.15-t)+sin(u.y*3.2+t);
     float d=length(cameraPosition-p);
     #ifdef LAVA
     #ifdef VOLCANIC_V2
     vec2 p0=mat2(.66,.75,-.75,.66)*u;
     float pulse=.5+.5*sin(t*.52+p0.x*.08+p0.y*.042);
     vec2 fissure=p0*.28 + vec2(.32*sin(p0.y*.39-t*.24),.29*cos(p0.x*.33+t*.31));
     float n0=sin(fissure.x)*sin(fissure.y)+.29*sin(fissure.x*1.82+fissure.y*.75);
     float rock=smoothstep(.09,.55,abs(n0));
     float fine=.5+.5*sin(dot(u,vec2(.79,1.14))+1.3*sin(u.x*1.3)+t*.23);
     vec3 molten=mix(vec3(.78,.058,.007),vec3(1.,.46,.054),pulse*.73+fine*.16);
     molten+=.22*vec3(1.,.52,.19)*(1.-smoothstep(.02,.12,abs(n0)));
     vec3 col=mix(molten,mix(vec3(.044,.020,.030),vec3(.20,.047,.031),fine*.48+pulse*.35),rock);
     vec3 haze=vec3(.84,.172,.069);
     #else
     float n=sin(u.x*.63+sin(.46*u.y+t*.48))+cos(u.y*.62+t*.44)+waves*.2;
     vec3 col=mix(vec3(.79,.029,.008),vec3(1.,.37,.017),smoothstep(-.56,.6,n));
     if(abs(n)<.19)col=vec3(1.,.77,.15);
     if(n<-.97)col=vec3(.18,.019,.038);
     vec3 haze=vec3(1.,.29,.13);
     #endif
     #else
     vec3 col=mix(vec3(.005,.29,.63),vec3(.015,.84,.76),smoothstep(-1.,1.,sin(u.x*.085+t*.37)+cos(u.y*.1-t*.34)));
     if(waves>1.95)col=vec3(.77,1.,.97);
     else if(waves>1.25)col=mix(col,vec3(.41,1.,1.),.5);
     vec3 haze=vec3(.29,.86,.99);
     #endif
     gl_FragColor=vec4(mix(col,haze,smoothstep(19.,165.,d)),1.);
     #include <colorspace_fragment>
   }`,
  })
  const m = new T.Mesh(new T.PlaneGeometry(2000, 2000), material)
  m.position.y = dino ? -6.7 : -4.9
  m.rotation.x = -PI / 2
  scene.add(m)
  return (t) => (material.uniforms.time.value = t)
}
function bridge(env, sites) {
  const {
    dino,
    L,
    frame,
    face,
    put,
    batch,
    bend,
    TAKEOFF,
    LANDING,
    pads,
    rnd,
    scene,
  } = env
  const newArt=!!env.dinoModels?.size
  const shade = dino ? newArt ? '#3c3043' : '#50273a' : '#522738',
    trim = dino ? newArt ? '#f89941' : '#ff7520' : '#ffbf45'
  const wood = dino
    ? newArt ? ['#63505a','#64525b','#62515a','#66535e'] : ['#af5739','#b65c3c','#a85136','#ae543a']
    : ['#b86536', '#d78948', '#c67840', '#cd8049']
  for (let d = 0; d < L; d += 2) {
    if (d >= TAKEOFF && d < LANDING) continue
    const site = sites.find((s) => d >= s.d - 10 && d < s.d + 10)
    const a = frame(d),
      b = frame(d + 2)
    const strip = (x, y, X, Y, c) =>
      face(a.at(x, y), a.at(X, Y), b.at(X, Y), b.at(x, y), c)
    const c = wood[Math.floor(rnd() * 4)]
    if (site) {
      for (let col = -1; col <= 1; col++) {
        const center = frame(d + 1).at(col * 4.666, -0.22),
          g = new T.BoxGeometry(4.67, 0.43, 2)
        const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ color: c }))
        mesh.position.copy(center)
        mesh.quaternion.copy(frame(d + 1).q)
        scene.add(mesh)
        site.tiles.push({
          mesh,
          center,
          col,
          j: Math.floor((d - site.d + 10) / 4),
          r: rnd(),
          q: mesh.quaternion.clone(),
        })
      }
    } else {
      strip(-7, 0, 7, 0, c)
      strip(-7, -0.64, 7, -0.64, shade)
      if (!dino) {
        for (const z of [0, 0.99]) {
          const f = frame(d + z)
          face(
            f.at(-7, 0.009),
            f.at(7, 0.009),
            f.at(7, 0.009, 0.043),
            f.at(-7, 0.009, 0.043),
            shade,
          )
          const x = rnd() * 10 - 5
          face(
            f.at(x, 0.011, 0.38),
            f.at(x + 1, 0.011, 0.41),
            f.at(x + 1.5, 0.011, 0.46),
            f.at(x, 0.011, 0.405),
            '#96532c',
          )
        }
      } else {
        for (const x of [-4.9, 4.9])
          strip(x,0.009,x+.38,0.009,newArt?'#805e55':'#924536')
        if(newArt){
          for(const side of [-1,1]){
            strip(side*5.52,.013,side*6.09,.013,d%8===0?'#967265':'#795e58')
            strip(side*5.61,.016,side*5.65,.016,'#514250')
          }
          if(d%12===0 && d>5)strip(-.048,.013,.048,.013,'#b39277')
        }
        if (d % 4 === 0)
          for (let k = 0; k < 4; k++) {
            const x = rnd() * 12 - 6,
              y = rnd() * 1.5
            face(
              a.at(x, 0.012, y),
              a.at(x + 0.42, 0.012, y + 0.04),
              a.at(x + 0.3, 0.012, y + 0.19),
              a.at(x - 0.11, 0.012, y + 0.11),
              newArt ? '#80717a' : '#cc7851',
            )
          }
      }
    }
    for (const sign of [-1, 1]) {
      const s = (x) => x * sign
      if (!site) {
        strip(s(6.12), 0.027, s(6.44), 0.028, trim)
        strip(s(6.46), 0.025, s(7), 0.025, shade)
        strip(s(7), 0, s(7), -0.66, shade)
      }
      if (dino) {
        if (d % 6 === 0) put('Bank', d, s(12.48), -1.3, 1)
        strip(s(6.6), 0, s(6.6), 0.29, shade)
        strip(s(6.6), 0.29, s(7), 0.29, d % 6 ? shade : trim)
      } else {
        if (d % 4 === 0) put('Bollard', d, s(6.82))
        for (const h of [0.39, 0.88]) {
          const ya = h + (d % 4 ? 0.12 : 0),
            yb = h + (d % 4 ? 0 : 0.12)
          face(
            a.at(s(6.82), ya),
            a.at(s(6.82), ya + 0.084),
            b.at(s(6.82), yb + 0.084),
            b.at(s(6.82), yb),
            h > 0.5 ? '#ffdc86' : '#48273c',
          )
        }
      }
    }
    if (d % 24 === 0 && Math.abs(bend(d)) > 0.137)
      put(
        'Turn',
        d,
        bend(d) > 0 ? -7.54 : 7.54,
        0.97,
        0.92,
        bend(d) > 0 ? 0 : PI,
      )
    if (d % 60 === 0) batch()
  }
  for (let i = -10; i < 10; i++)
    for (let j = 0; j < 3; j++) {
      const p = (x, y) => frame(-0.96 + y * 0.64).at(x * 0.65, 0.05)
      face(
        p(i, j),
        p(i + 1, j),
        p(i + 1, j + 1),
        p(i, j + 1),
        (i + j) % 2 ? '#fff8e1' : '#18162a',
      )
    }
  for (const [d, x] of pads) {
    const p = (u, z, h = 0.055) => frame(d + z).at(x + u, h)
    for (let k = -4; k < 4; k++)
      face(
        p(-1.69, k),
        p(1.69, k),
        p(1.69, k + 1),
        p(-1.69, k + 1),
        dino ? '#5b1738' : '#006578',
      )
    for (let j of [-3.2, -0.66, 1.81])
      for (const s of [-1, 1])
        face(
          p(0, j + 0.84, 0.09),
          p(s * 1.55, j, 0.09),
          p(s * 1.55, j + 0.93, 0.09),
          p(0, j + 1.84, 0.09),
          dino ? '#ffca29' : '#4bffdb',
        )
  }
  batch()
}
function landscape(env) {
  const { put, frame, scene, L, dino, rnd, texture, dinoModels } = env
  const peaks = [], setVolcanoDistances=[]
  const centerline = Array.from({ length: L / 8 }, (_, i) => frame(i * 8).p)
  const clear = (p, r) =>
    !centerline.some((v) => (v.x - p.x) ** 2 + (v.z - p.z) ** 2 < r * r)
  const placement = (name, d, x, y, s, yaw = 0, tilt = 0) => {
    const a = frame(d),
      m = env.model(name)
    m.position.copy(a.at(x))
    m.position.y = y
    m.rotation.y = Math.atan2(-a.dir.x, -a.dir.z) + yaw
    m.rotateZ(tilt)
    m.scale.setScalar(s)
    scene.add(m)
    return m
  }
  for (let d = 0; d < L; d += 12) {
    for (let sign of [-1, 1]) {
      const x = sign * (12.5 + rnd() * 4),
        u = d + rnd() * 6
      if (dino) {
        const heat = (d > 695 && d < 1040) || (d > 1600 && d < 1840)
        if (!heat && clear(frame(u).at(x), 10)) {
          put('Canopy', u, x, -1, 0.78 + rnd() * 0.84, rnd() * PI)
          put('Cycad', u, sign * 9.76, -1, 1.02 + rnd() * 0.51, rnd() * PI)
          if (d % 24 === 0) put('Bank', u, sign * 16, -1.62, 1.57)
        } else if (heat && d % 24 === 0) put('Rock', u, x, -1, 1.47)
      } else if (d % 48 === 0 || d === 12 || d === 36) {
        const point = frame(u).at(x * 1.26)
        if (!clear(point, 15.5)) continue
        placement('Sandbar', u, x * 1.26, -2.5, 1.07)
        placement(
          'Coconut',
          u,
          x * 1.26,
          -2.17,
          0.97 + rnd() * 0.61,
          rnd() * PI,
        )
        placement(
          'Coconut',
          u + 3.6,
          x * 1.42,
          -2.35,
          0.81 + rnd() * 0.41,
          rnd() * PI,
        )
        placement('Cycad', u - 1, x * 1.03, -2.1, 0.87)
      }
    }
  }
  if (dino) {
    for (let start of [24, 112, 672, 1090, 1666, 1968])
      for (let i = 0; i < 4; i++) put('Rib', start + i * 7, 0, -0.4, 1.07)
    for (const [d, x] of [
      [130, 56],
      [400, -60],
      [635, 65],
      [896, -55],
      [966, 72],
      [1210, 65],
      [1576, -58],
      [1742, 52],
      [1965, -76],
    ]) {
      const a = frame(d)
      if (!clear(a.at(x), 38)) continue
      const newVolcano=dinoModels?.has('Volcano')
      const scale=newVolcano ? 1.02 + (1+sin(d*.72))*.053 : 1.13
      const peak=placement('Volcano',d,x,-5,scale,newVolcano ? .58*cos(d*.217) : 0)
      const far=dinoModels?.get('VolcanoFar')
      if(far)setVolcanoDistances.push(dinoVolcanoLod(peak,far))
      peaks.push(peak.position.clone().add(new T.Vector3(0,newVolcano ? 35.4*scale : 40,0)))
    }
  } else {
    for (let d of [17, 166, 502, 765, 1094, 1388, 1662])
      put('CorsairGate', d, 0)
    for (let [d, x] of [
      [54, -22],
      [106, 24],
      [206, -30],
      [430, 36],
      [535, -31],
      [653, 31],
      [850, 36],
      [1030, -25],
      [1208, -33],
      [1432, 29],
      [1750, -24],
    ]) {
      if (clear(frame(d).at(x), 19))
        placement('Galleon', d, x, -5, 1.26, x > 0 ? -0.67 : 0.64, 0.08)
    }
    for (let d of [36, 137, 372, 625, 786, 1055, 1334, 1590, 1790]) {
      const x = d % 2 ? -16 : 17
      if (clear(frame(d).at(x), 14))
        placement('Wreck', d, x, -5, 1.25, 0.43, 0.35)
    }
  }
  const board = new T.Mesh(
    new T.PlaneGeometry(11.83, 2.16),
    new T.MeshBasicMaterial({
      map: texture(1024, 192, (c, w, h) => {
        const etched=dinoModels?.has('DinoGate')
        c.fillStyle = etched ? '#27212d' : dino ? '#481432' : '#13203b'
        c.fillRect(0, 0, w, h)
        if(etched){
          c.fillStyle='#654a49'
          c.fillRect(26,27,w-52,2);c.fillRect(26,h-27,w-52,2)
          for(const x of [44,w-44]){
            c.beginPath();c.moveTo(x,75);c.lineTo(x+12,96);c.lineTo(x,117);c.lineTo(x-12,96);c.fill()
          }
        }
        c.strokeStyle = etched ? '#d9a569' : dino ? '#ff7f2b' : '#ffcb49'
        c.lineWidth = 14
        c.strokeRect(12, 12, w - 24, h - 24)
        c.fillStyle = '#fff3c2'
        c.textAlign = 'center'
        c.font = '105px Anton'
        c.fillText(dino ? 'ĐẢO KHỦNG LONG' : 'VỊNH HẢI TẶC', 512, 138, 890)
      }),
    }),
  )
  const arch = frame(dino ? 24 : 17)
  board.position.copy(arch.at(0, dino ? 7.3 : 6.88, -1.15))
  board.quaternion.copy(arch.q)
  scene.add(board)
  if(dinoModels?.has('DinoGate')){
    const gate=env.model('DinoGate')
    gate.position.copy(arch.p)
    gate.quaternion.copy(arch.q)
    scene.add(gate)
  }
  const ashAsset=dinoModels?.get('AshPuff')
  const ash = new T.InstancedMesh(
    ashAsset?.geometry ?? new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({vertexColors:!!ashAsset,side:ashAsset?T.DoubleSide:T.FrontSide}),
    Math.max(1, peaks.length * 23),
  )
  const o = new T.Object3D(),
    color = new T.Color()
  ash.frustumCulled = false
  ash.count = 0
  scene.add(ash)
  return (d, t, view) => {
    let i = 0
    const p = frame(d).p
    for(const set of setVolcanoDistances)set(view??p)
    for (const pos of peaks) {
      if (pos.distanceTo(p) > 188) continue
      for (let k = 0; k < 23; k++) {
        const u = (t * (k < 9 ? 0.23 : 0.77) + k * 0.618) % 1
        const x = k < 9 ? u * 17 : sin(k * 43) * u * 22
        o.position.copy(pos)
        o.position.x += x
        o.position.z += cos(k * 16) * u * 14
        o.position.y += k < 9 ? u * 32 : 42 * u - 58 * u * u
        o.scale.setScalar(k < 9 ? 3 + u * 6 : 0.36 + u * 0.59)
        o.updateMatrix()
        ash.setMatrixAt(i, o.matrix)
        ash.setColorAt(
          i++,
          color.set(
            k < 9 ? (k % 2 ? 0x703451 : 0x482641) : k % 2 ? 0xffb129 : 0xff4920,
          ),
        )
      }
    }
    ash.count = i
    if (i) ash.instanceMatrix.needsUpdate = ash.instanceColor.needsUpdate = true
  }
}
export function buildIslands(env) {
  const { frame, dino } = env
  const sites = dino
    ? []
    : [312, 944, 1536].map((d) => ({
        d,
        base: frame(d),
        tiles: [],
        dog: true,
        kraken: true,
      }))
  bridge(env, sites)
  const sea = surface(env),
    decor = landscape(env)
  const valley = dino
    ? dinosaur(env)
    : createEncounters({
        ...env,
        guardian: (s, model, scene) => kraken(s, model, scene, env.krakenArt),
      }, sites)
  const animate = obstacles(env, valley)
  if(dino&&env.dinoModels?.has('RexTorso')){
    const preview=dinosaurPreview(env)
    valley.previewRex=(d,t)=>{
      preview(d,t)
      if(d!==null)animate.hide()
    }
  }
  valley.scenery = (d, t, clock, _sweep, view) => {
    sea(t)
    decor(d,t,view)
    animate(clock, d)
  }
  return valley
}
