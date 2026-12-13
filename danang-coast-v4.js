import * as T from 'three'

export const DANANG_SEA_LEVEL = -2.05
export const danangShoreX = (z) => 472 + 4.8 * Math.sin(z * .013 + .65) + 3.4 * Math.sin(z * .032)
export const danangTreeNames = ['CoconutTall', 'CoconutLean', 'TropicalAlmond', 'RoyalPoinciana']
export const danangBoatNames = ['FishingTrawler', 'NetSkiff', 'SeaCoracle']

// Off Mỹ Khê, not on the river or in any of the race's encounter lanes.
export const danangFleet = [
  { asset:'FishingTrawler', z:-310, offshore:47, yaw:.28, scale:1.10, way:8.2, foam:[4.4,14] },
  { asset:'NetSkiff',        z:-274, offshore:24, yaw:.81, scale:1.02, way:4.3, foam:[2.3,8] },
  { asset:'SeaCoracle',      z:-238, offshore:14, yaw:1.64, scale:1.06 },
  { asset:'FishingTrawler', z:-191, offshore:42, yaw:-.41, scale:1.18, way:7.1, foam:[4.4,14] },
  { asset:'SeaCoracle',      z:-161, offshore:12, yaw:.98, scale:1.18 },
  { asset:'NetSkiff',        z:-148, offshore:29, yaw:2.79, scale:1.05, way:5.8, foam:[2.3,8] },
  { asset:'FishingTrawler', z:-102, offshore:63, yaw:2.87, scale:1.04 },
  { asset:'SeaCoracle',      z:-90,  offshore:15, yaw:2.36, scale:.97 },
  { asset:'NetSkiff',        z:-53,  offshore:27, yaw:.64, scale:.96 },
]

export function danangFleetPose(boat, i, t) {
  const phase = t * (.72 + (i % 4) * .08) + i * 1.74
  // A short, slow oscillation around an authored anchorage. It never
  // accumulates, jumps on lap transitions or crosses the beach.
  const drift = boat.way ? boat.way * Math.sin(t * .10 + i * .69) : .48 * Math.sin(phase * .37)
  return {
    x: danangShoreX(boat.z) + boat.offshore + Math.sin(boat.yaw) * drift,
    z: boat.z + Math.cos(boat.yaw) * drift,
    y: DANANG_SEA_LEVEL + (.044 + (i % 3) * .026) * Math.sin(phase),
    yaw: boat.yaw + .037 * Math.sin(phase * .54),
    pitch: .017 * Math.sin(phase + .7),
    roll: .029 * Math.cos(phase * 1.11),
  }
}

const mix = (lo, hi, t) => lo + (hi - lo) * t
export function danangCoastShot(a) {
  // Sweep parallel to the shoreline; the
  // fleet fans out into clear silhouettes beyond the breaking surf.
  return {
    pos: new T.Vector3(mix(461, 456, a), mix(12.8, 17.2, a), mix(-231, -201, a)),
    look: new T.Vector3(mix(498, 487, a), mix(.2, .6, a), mix(-164, -132, a)),
  }
}

const contains = (assets, names) => !!assets && names.every(name => assets.has(name))
export const hasDanangV4Trees = (assets) => contains(assets, danangTreeNames)
export const hasDanangV4Boats = (assets) => contains(assets, danangBoatNames)

export function danangTreePlanting() {
  const plants = []
  const plant = (asset, d, side, offset, scale, i, width = 1) => plants.push({
    asset, d, side, offset, scale, width, angle: (i * 2.399963 + .49) % (2*Math.PI),
  })
  for (let i=0;i<36;i++) {
    const d=738+11.7*i+(i%4-1.5)*.8
    if (d>924 && d<999) continue
    const side = i%4===1 ? 1 : -1
    plant(i%2 ? 'CoconutTall' : 'CoconutLean',d,side,14.0+(i%4)*.43,.76+(i%7)*.061,i,.92+(i%5)*.04)
    if (i%4===0) plant('CoconutTall',d+3.5,-side,15.6,.77+(i%3)*.08,i+9,.93)
  }
  for(let i=0;i<21;i++){
    const d=17+i*15.8
    if(d>63&&d<99) continue // cathedral forecourt
    plant(i%4===1 ? 'RoyalPoinciana' : 'TropicalAlmond',d,1,14.7+(i%3)*.57,.74+(i%5)*.052,i+15,.85+(i%3)*.07)
  }
  for(let i=0;i<17;i++){
    const d=1163+i*11.7
    const side=i%5===3?1:-1
    plant(i%5===0?'CoconutLean':'TropicalAlmond',d,side,14.6+(i%4)*.5,.81+(i%5)*.045,i+61,.91+(i%4)*.04)
  }
  for(let i=0;i<10;i++){
    plant(i%3===1?'RoyalPoinciana':'TropicalAlmond',1654+i*12.3,-1,14.4+(i%4)*.45,.76+(i%5)*.055,i+94,.91+(i%4)*.04)
  }
  return plants
}

function wakeRibbon(width, length) {
  const positions = [], alphas = []
  const triangle = (...pts) => pts.forEach(([x,z,alpha])=>{
    positions.push(x, 0, z)
    alphas.push(alpha)
  })
  // A soft broken chevron behind the stern, not a bright decal under the hull.
  for (const side of [-1,1]) for (let i=0;i<18;i++){
    const step = (j,n) => {
      const t = j/18, z = -length*(.38+.84*t)
      const x = side*width*(.20+1.22*t+n*(.075+.10*t)+.024*Math.sin(t*22))
      const foam = n === 0 ? Math.sin(Math.PI*t)**.85*(.18+.15*Math.sin(t*39+.8)) : 0
      return [x,z,foam]
    }
    for(const j of [-1,0]){
      const a=step(i,j), b=step(i+1,j), c=step(i+1,j+1), d=step(i,j+1)
      triangle(a,b,c);triangle(a,c,d)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('foam',new T.Float32BufferAttribute(alphas,1))
  return g
}

function wakeMaterial(){
  return new T.ShaderMaterial({
    fog:true,transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{fade:{value:1}}]),
    vertexShader:`
      #include <fog_pars_vertex>
      attribute float foam;
      varying float alpha;
      void main(){
        alpha=foam;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying float alpha;
      uniform float fade;
      void main(){
        gl_FragColor=vec4(.69,.94,.89,alpha*fade);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

export function mountDanangFleet(scene, assets){
  if(!hasDanangV4Boats(assets)) return () => {}
  const fleet=new T.Group()
  fleet.name='Blender • Đội thuyền ngoài khơi Mỹ Khê'
  scene.add(fleet)
  const ships=danangFleet.map((spec,i)=>{
    const model=assets.get(spec.asset).clone(true)
    model.name=spec.asset+' / '+(i+1)
    model.scale.setScalar(spec.scale)
    model.rotation.order='YXZ'
    fleet.add(model)
    let foam
    if(spec.foam){
      foam=new T.Mesh(wakeRibbon(...spec.foam),wakeMaterial())
      foam.name='Foam wake'
      foam.scale.setScalar(spec.scale)
      fleet.add(foam)
    }
    return {spec,model,foam}
  })
  const animate=(t)=>{
    ships.forEach(({spec,model,foam},i)=>{
      const p=danangFleetPose(spec,i,t)
      model.position.set(p.x,p.y,p.z)
      model.rotation.set(p.pitch,p.yaw,p.roll)
      if(foam){
        foam.position.set(p.x,DANANG_SEA_LEVEL+.025,p.z)
        // Only the forward drift makes a wake; fade as the boat slows.
        foam.rotation.y=p.yaw
        foam.material.uniforms.fade.value=.82*Math.max(0,Math.cos(t*.10+i*.69))
      }
    })
  }
  animate(0)
  return animate
}
