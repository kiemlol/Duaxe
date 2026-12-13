import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { gunzipSync } from 'three/addons/libs/fflate.module.js'
import { danangTreeNames, danangBoatNames, hasDanangV4Trees, danangTreePlanting } from './danang-coast-v4.js'

// Blender packs are Vite assets. Do not fetch them when visiting the other four maps.
const urls = {
  dragon: new URL('./models/danang-v3/danang-dragon.glb.gz', import.meta.url).href,
  han: new URL('./models/danang-v3/danang-han.glb.gz', import.meta.url).href,
  scenery: new URL('./models/danang-v3/danang-scenery.glb.gz', import.meta.url).href,
  terrain: new URL('./models/danang-v3/danang-terrain.glb.gz', import.meta.url).href,
}
const expected = {
  dragon: ['DragonHead', 'DragonArch', 'DragonTail', 'DragonDive'],
  han: ['HanBridge'],
  scenery: ['PalmA', 'PalmB', 'TreeBougainvillea', 'ShopHouseA', 'ShopHouseB', 'CoastalHotel', 'BeachPavilion', 'LifeguardTower', 'BasketBoat'],
  terrain: ['SonTraHeadland', 'CoastalDunes', 'CathedralPink', 'DragonDeck'],
}
const optional = {
  trees: [new URL('./models/danang-v4/danang-trees.glb.gz', import.meta.url).href, danangTreeNames],
  boats: [new URL('./models/danang-v4/danang-boats.glb.gz', import.meta.url).href, danangBoatNames],
}
let loading
export const danangBlenderAssets = Object.values(expected).flat()
export function getDanangBlender() {
  if (!loading) {
    const loader = new GLTFLoader()
    const offline = typeof document === 'undefined'
      ? null : document.getElementById('danangBlenderData')
    const embedded = offline ? JSON.parse(offline.textContent) : null
    async function loadPack(key, url, names) {
      const res = await fetch(embedded?.[key] ?? url)
      if (!res.ok) throw new Error('Không mở được mô hình '+key+' (HTTP '+res.status+')')
      const compressed = await res.arrayBuffer()
      const bytes = gunzipSync(new Uint8Array(compressed))
      const asset = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
      return names.map((id) => {
        const object = asset.scene.getObjectByName(id)
        if (!object) throw new Error('Missing Blender collection: ' + id)
        return [id, object]
      })
    }
    loading = Promise.all([
      ...Object.entries(urls).map(([key,url])=>loadPack(key,url,expected[key])),
      ...Object.entries(optional).map(([key,[url,names]])=>loadPack(key,url,names).catch(error=>{
        console.warn('Đà Nẵng: dùng đồ họa dự phòng cho '+key, error)
        return []
      })),
    ]).then((pairs) => new Map(pairs.flat())).catch((error) => {
      loading = undefined
      throw error
    })
  }
  return loading
}

function makeBasis(p, facing, scale) {
  const front = facing.clone().setY(0).normalize()
  const right = new T.Vector3(front.z, 0, -front.x)
  const q = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(right, new T.Vector3(0, 1, 0), front),
  )
  return new T.Matrix4().compose(p, q, new T.Vector3().setScalar(scale))
}
function partsOf(obj) {
  obj.updateWorldMatrix(true, true)
  const inv = obj.matrixWorld.clone().invert()
  const out = []
  obj.traverse((o) => {
    if (!o.isMesh) return
    out.push({ name:o.name, geometry:o.geometry, material:o.material,
      local: inv.clone().multiply(o.matrixWorld) })
  })
  return out
}

// Follow the existing spline instead of imposing a new straight deck on the course.
function trackMapper(frame) {
  const cache = new Map()
  return function sample(d) {
    const k = Math.floor(d), t = d - k
    if (!cache.has(k)) cache.set(k, frame(k))
    if (!cache.has(k + 1)) cache.set(k + 1, frame(k + 1))
    const a = cache.get(k), b = cache.get(k + 1)
    return [a, b, t]
  }
}
function fitted(scene, parts, label, sample, distance, lateral, above, zFactor = 1, yFactor = 1) {
  const group = new T.Group()
  group.name = label
  const realPos = new T.Vector3(), realN = new T.Vector3()
  const pointIn = new T.Vector3(), normalIn = new T.Vector3()
  // All Blender bridge modules remain fully editable at source. Place their
  // swappable runtime meshes against the asphalt rather than altering handling.
  for (const m of parts) {
    const geo = m.geometry.clone()
    const positions = geo.attributes.position
    const normals = geo.attributes.normal
    const temple = new T.Matrix3().getNormalMatrix(m.local)
    for (let i = 0; i < positions.count; i++) {
      pointIn.fromBufferAttribute(positions, i).applyMatrix4(m.local)
      const [a,b,t] = sample(distance - pointIn.z * zFactor)
      const x = lateral + pointIn.x, y = above + pointIn.y * yFactor
      realPos.copy(a.p).lerp(b.p,t)
      realPos.addScaledVector(a.r,x*(1-t)).addScaledVector(b.r,x*t)
      realPos.addScaledVector(a.up,y*(1-t)).addScaledVector(b.up,y*t)
      positions.setXYZ(i,realPos.x,realPos.y,realPos.z)
      if(normals) {
        normalIn.fromBufferAttribute(normals,i).applyMatrix3(temple)
        realN.set(0,0,0)
        for(const [f,w] of [[a,1-t],[b,t]]) realN
          .addScaledVector(f.r,normalIn.x*w)
          .addScaledVector(f.up,normalIn.y*w/yFactor)
          .addScaledVector(f.dir,-normalIn.z*w/zFactor)
        realN.normalize()
        normals.setXYZ(i,realN.x,realN.y,realN.z)
      }
    }
    geo.computeBoundingSphere()
    const mesh = new T.Mesh(geo,m.material)
    mesh.name = m.name
    group.add(mesh)
  }
  scene.add(group)
  return group
}

export function mountDanangBlender({scene,frame,assets}) {
  const templates = new Map([...assets].map(([name,o])=>[name,partsOf(o)]))
  const sample = trackMapper(frame)
  // The visible mouth and the existing event use the same frame and coordinates.
  const h = frame(449), mouth = h.at(-8,6.5)
  const headMatrix = new T.Matrix4().compose(mouth,h.q,new T.Vector3(1,1,1))
  const head = new T.Group(); head.name = 'Blender • Cầu Rồng / đầu rồng'
  for(const part of templates.get('DragonHead')){
    const m = new T.Mesh(part.geometry,part.material)
    m.matrixAutoUpdate=false;m.matrix.multiplyMatrices(headMatrix,part.local)
    head.add(m)
  }
  scene.add(head)
  // Proportions follow the real three main arches, with the central one
  // higher and longer. The steel spine plunges at the concrete piers.
  fitted(scene,templates.get('DragonDeck'),'Blender • Cầu Rồng / hai phần xe chạy',sample,420,0,0)
  for(const [i,[d,length,rise]] of [[468,60,1],[538,72,1.35],[620,60,.98]].entries())
    fitted(scene,templates.get('DragonArch'),'Blender • Cầu Rồng / vòm '+(i+1),sample,d,-11.6,1.7,length/60,rise)
  for(const [i,[d,length]] of [[455.5,12.5],[528,10],[610,10],[680,10]].entries())
    fitted(scene,templates.get('DragonDive'),'Blender • Cầu Rồng / chân vòm '+(i+1),sample,d,-11.6,1.7,length/10)
  fitted(scene,templates.get('DragonTail'),'Blender • Cầu Rồng / đuôi lượn',sample,690,-11.6,1.7)
  fitted(scene,templates.get('HanBridge'),'Blender • Cầu Sông Hàn / nhịp quay',sample,1520,0,0)
  for(const key of ['SonTraHeadland','CoastalDunes']){
    const g=new T.Group();g.name='Blender • '+key
    for(const part of templates.get(key)){
      const o=new T.Mesh(part.geometry,part.material)
      o.matrixAutoUpdate=false;o.matrix.copy(part.local);g.add(o)
    }
    scene.add(g)
  }

  // Place repeated detail in spatial batches. Visible foliage/buildings don't
  // imply thousands of WebGL draw calls, and distant batches are frustum culled.
  const batches = new Map()
  const road=(asset,d,side,distance,scale=1,base=-.65,toward=true)=>{
    const f=frame(d), p=f.at(side*distance,base)
    // Foundations follow the seafront grade; facades remain vertical.
    p.y=Math.max(-1.12,p.y)
    const look = f.r.clone().multiplyScalar(toward?-side:side)
    const key=asset+' / '+Math.floor(d/110)
    if(!batches.has(key))batches.set(key,{asset,transforms:[]})
    batches.get(key).transforms.push(makeBasis(p,look,scale))
  }
  // Low arcaded blocks alternate roof lines and are split by lanes,
  // the cathedral's forecourt and the approach to the dragon.
  for(let i=0;i<26;i++){
    const d=(1773+i*12)%1800
    if((d>47&&d<103)||(d>226&&d<258))continue
    road(i%3===1?'ShopHouseB':'ShopHouseA',d,-1,15.2+(i%3)*.69,.87+(i%4)*.043,-1.05)
  }
  road('CathedralPink',75,-1,24.2,.91,-1.19)
  for(const [d,side,offset,s] of [[18,1,12.4,1.03],[49,1,13.4,.83],[110,1,12.3,1.07],[145,1,12.8,.87],
    [184,1,13.3,.86],[206,1,12.5,.75],[260,1,12.3,1],[294,1,12.9,.89],
    [1173,1,13.7,.87],[1258,-1,15.2,1],[1320,1,14,.9],[1688,-1,15.1,1.05],[1740,-1,15.2,.92]])
    road('TreeBougainvillea',d,side,offset,s,-1.22)
  for(const [d,side,offset,s] of [[754,1,26,1.10],[806,1,25,.91],[857,1,27,1.10],
    [908,1,29,.91],[1015,1,27.5,1],[1056,1,26.9,.85],[1095,1,30,1.16],[1139,1,29,.91],
    [1196,1,38,1.4],[1280,1,43,1.11]])
    road('CoastalHotel',d,side,offset,s,-2.10)
  if(hasDanangV4Trees(assets)) {
    for(const {asset,d,side,offset,scale,width,angle} of danangTreePlanting()){
      const f=frame(d), p=f.at(side*offset)
      // Match the planted/verge strip, then recess the root a few centimeters.
      p.y=Math.max(-.83,p.y-(offset-7)*.27)-.10
      const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle)
      const matrix=new T.Matrix4().compose(p,q,new T.Vector3(scale*width,scale,scale*width))
      const key=asset+' / '+Math.floor(d/70)
      if(!batches.has(key))batches.set(key,{asset,transforms:[]})
      batches.get(key).transforms.push(matrix)
    }
  } else for(let i=0;i<38;i++){
    const d=734+i*12.05
    if(d>921&&d<999)continue
    const s=i%4===1?1:-1
    road(i%2?'PalmA':'PalmB',d,s,13.9+(i%4)*.68,.81+(i%7)*.083,-1.37)
    if(i%3===0)road(i%2?'PalmB':'PalmA',d+2.7,-s,17.1,.74+(i%4)*.051,-1.79)
  }
  for(const [d,o,s] of [[777,18.7,.91],[810,20,1.01],[872,18.4,.98],[904,19,1.02],
    [1008,21.5,1.12],[1047,20,1.04],[1086,20.5,.94],[1140,20,.88]])
    road('BeachPavilion',d,-1,o,s,-1.6)
  road('LifeguardTower',833,-1,18.4,.98,-1.75)
  road('LifeguardTower',1028,-1,18.4,.93,-1.75)
  for(const [d,x,scale] of [[790,23,.94],[826,24,1.1],[895,25,.88],[1017,24,1.0],[1098,23.7,.91],[1150,22,.98]])
    road('BasketBoat',d,-1,x,scale,-2.25)

  for(const {asset,transforms} of batches.values()) {
    for(const part of templates.get(asset)){
      const mesh = new T.InstancedMesh(part.geometry,part.material,transforms.length)
      mesh.name='Blender • '+asset
      const temp = new T.Matrix4()
      transforms.forEach((m,i)=>mesh.setMatrixAt(i,temp.multiplyMatrices(m,part.local)))
      mesh.computeBoundingSphere()
      scene.add(mesh)
    }
  }
  return {mouth:mouth.clone(), batches:batches.size}
}
