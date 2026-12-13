import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {getDinoArt} from './dino-art.js'
import {buildIslands} from './islands.js'
import {courses} from './courses.js'
import {makeDinoBatches,updateDinoBatches,dinoFarNames,useDinoDistance} from './dino-lod.js'

const V=T.Vector3, trio=g=>(g.index?.count??g.attributes.position.count)/3
async function load(){
  const saved=globalThis.fetch
  globalThis.fetch=async url=>new Response(await readFile(new URL(url)))
  try{return await getDinoArt()}finally{globalThis.fetch=saved}
}
const assetsPromise=load()
const wrap=(d,L)=>(d%L+L)%L

test('six distant Blender meshes preserve their silhouette bounds and come in below 55% of the full triangle count',async()=>{
  const assets=await assetsPromise
  for(const farName of dinoFarNames){
    const name=farName.slice(0,-3), a=assets.get(name), b=assets.get(farName)
    assert.ok(b?.isMesh&&b.material.isMeshLambertMaterial,farName)
    assert.ok(trio(b.geometry)<trio(a.geometry)*.55,`${name}: ${trio(b.geometry)} triangles`)
    for(const key of ['position','color','normal'])assert.ok(b.geometry.getAttribute(key).array.every(Number.isFinite))
    const ba=new T.Box3().setFromObject(a),bb=new T.Box3().setFromObject(b)
    const tolerance=name==='Volcano'?1.65:.6
    assert.ok(ba.min.distanceTo(bb.min)<tolerance&&ba.max.distanceTo(bb.max)<tolerance,`${name} LOD changed extremities`)
  }
  const zip=await readFile(new URL('./models/dino-v1/dino-lod.glb.gz',import.meta.url))
  assert.ok(zip.length<275_000)
})

test('distance cutoffs have hysteresis; close geometry restores, and the chase and lap seam keep props visible',async()=>{
  const assets=await assetsPromise
  const scene=new T.Group(), L=2120, gap=d=>wrap(d+L/2,L)-L/2
  const matrix=new T.Matrix4().makeTranslation(16,0,0)
  const full=assets.get('Canopy'),far=assets.get('CanopyFar')
  const batches=makeDinoBatches({scene,name:'Canopy',objects:[{d:2116,m:matrix},{d:118,m:matrix}],full,far,wrap:d=>wrap(d,L)})
  const seam=batches[0],remote=batches[1]
  updateDinoBatches(batches,2,gap,false,[],new V(16,2,0))
  assert.ok(seam.mesh.visible)
  assert.equal(seam.mesh.geometry,full.geometry)
  const version=seam.mesh.instanceMatrix.version
  useDinoDistance(seam,110)
  assert.equal(seam.mesh.geometry,far.geometry)
  useDinoDistance(seam,62)
  assert.equal(seam.mesh.geometry,far.geometry)
  useDinoDistance(seam,20)
  assert.equal(seam.mesh.geometry,full.geometry)
  updateDinoBatches(batches,600,gap,false,[{d:118,live:true}],new V(16,2,0))
  assert.ok(!seam.mesh.visible&&remote.mesh.visible)
  assert.equal(seam.mesh.instanceMatrix.version,version,'visible lists do not rewrite instance transforms')
})

async function fixture(id,assets){
  const dino=id==='dino'
  const {length,path,pads,jump}=courses[id]
  const spline=new T.CatmullRomCurve3(path.map(([x,z])=>new V(x,0,z)),true)
  spline.arcLengthDivisions=4000
  const scale=length/spline.getLength()
  const w=d=>wrap(d,length),gap=d=>w(d+length/2)-length/2
  const hill=(d,a,b,h)=>d>a&&d<b?h*Math.sin((d-a)/(b-a)*Math.PI)**2:0
  function center(d){
    d=w(d);const p=spline.getPointAt(d/length).multiplyScalar(scale)
    p.y=hill(d,85,268,4)+hill(d,353,575,7)+hill(d,jump-95,jump+136,11)+
      hill(d,998,1212,5)+hill(d,1254,1430,6)+(dino?hill(d,1850,2085,7):0)
    return p
  }
  function frame(d){
    const p=center(d),dir=center(d+.3).sub(center(d-.3)).normalize(),r=new V(-dir.z,0,dir.x).normalize(),up=r.clone().cross(dir)
    return {p,dir,r,up,at:(x=0,y=0,z=0)=>p.clone().addScaledVector(r,x).addScaledVector(up,y).addScaledVector(dir,z),
      q:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(r,up,dir.clone().negate()))}
  }
  const scene=new T.Group(),list=new Map()
  let seed=487
  const valley=buildIslands({scene,frame,L:length,dino,dinoModels:dino?assets:null,dinoFallback:true,
    model:name=>assets.get(name).clone(false),pads,TAKEOFF:jump,LANDING:jump+48,
    texture:()=>new T.Texture(),gap,bend:d=>frame(d+10).dir.dot(frame(d-6).r),
    rnd:()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32},
    put:(name,d,x,y=0,ss=1,a=0)=>{
      const f=frame(d),q=f.q.multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),a))
      if(!list.has(name))list.set(name,[])
      list.get(name).push({d,m:new T.Matrix4().compose(f.at(x,y),q,new V(ss,ss,ss))})
    },face:()=>{},batch:()=>{}})
  return {list,frame,scene,valley,length,gap,w}
}
test('same spline and cameras reduce static GPU submissions in forward and mirror views',async()=>{
  const art=await assetsPromise, f=await fixture('dino',art)
  const batches=[...f.list].flatMap(([name,objects])=>makeDinoBatches({
    scene:f.scene,name,objects,full:art.get(name),far:art.get(name+'Far'),wrap:f.w,
  }))
  const volcanoes=f.scene.children.filter(o=>o.name==='Volcano').map(o=>({object:o,near:o.geometry}))
  const totals=[]
  for(const sweep of [false,true]){
    let before=0,after=0, beforeMax=0,afterMax=0
    for(let d=0;d<f.length;d+=10){
      const base=f.frame(d),camera=new T.PerspectiveCamera(58,sweep?1.45:1.78,.15,310)
      camera.position.copy(base.at(sweep?2:0,5,sweep?5:-8))
      camera.lookAt(base.at(0,1,sweep?-20:28))
      camera.updateMatrixWorld(true)
      const frustum=new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse))
      f.valley.scenery(d,d*.02,d*.02,sweep,camera.position)
      updateDinoBatches(batches,d,f.gap,sweep,[],camera.position)
      f.scene.updateMatrixWorld(true)
      let a=0,b=0
      for(const [name,items] of f.list){
        const visible=items.filter(x=>{const t=f.gap(x.d-d);return t>=(sweep?-90:-16)&&t<(sweep?219:199)}).length
        a+=visible*trio(art.get(name).geometry)
      }
      for(const o of volcanoes)if(frustum.intersectsObject(o.object)){
        a+=trio(o.near);b+=trio(o.object.geometry)
      }
      for(const {mesh} of batches)if(mesh.visible&&frustum.intersectsObject(mesh))b+=mesh.count*trio(mesh.geometry)
      before+=a;after+=b;beforeMax=Math.max(beforeMax,a);afterMax=Math.max(afterMax,b)
    }
    totals.push({view:sweep?'mirror':'forward',before:Math.round(before/212),after:Math.round(after/212),beforeMax,afterMax})
    assert.ok(after<before*.71,JSON.stringify(totals))
  }
  console.log('Dino static prop triangles (212 samples per camera):',JSON.stringify(totals))
})

test('Vịnh Hải Tặc keeps its baseline props; it is a lighter comparison, not an iPhone FPS reading',async()=>{
  const assets=new Map()
  for(const file of ['race','islands']){
    const b=await readFile(new URL('./public/'+file+'.glb',import.meta.url))
    const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
    scene.traverse(o=>{if(o.isMesh)assets.set(o.name,o)})
  }
  const f=await fixture('pirate',assets)
  const additional=new Set(['Galleon','Wreck','Coconut','Cycad','Sandbar'])
  const camera=new T.PerspectiveCamera(58,1.78,.15,310)
  f.scene.updateMatrixWorld(true)
  let count=0, samples=0
  for(let d=0;d<f.length;d+=10){
    const a=f.frame(d)
    camera.position.copy(a.at(0,5,-8))
    camera.lookAt(a.at(0,1,28));camera.updateMatrixWorld(true)
    const cull=new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse))
    for(const [name,items] of f.list)
      for(const item of items){
        const delta=f.gap(item.d-d)
        if(delta>=-16&&delta<199)count+=trio(assets.get(name).geometry)*(delta<73?2:1)
      }
    for(const mesh of f.scene.children)
      if(mesh.isMesh&&additional.has(mesh.name)&&cull.intersectsObject(mesh))count+=trio(mesh.geometry)*2
    samples++
  }
  f.valley.scenery(425,6,6,false)
  assert.ok(count>0)
  console.log('Pirate baseline static prop triangles:',Math.round(count/samples),'mean across',samples,'samples')
})
