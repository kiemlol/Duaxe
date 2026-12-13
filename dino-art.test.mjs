import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from 'three'
import {dinoPackNames,dinoRexShot} from './dino-art.js'
import {buildIslands} from './islands.js'
import {dinosaur} from './wildlife.js'
import {courses} from './courses.js'

const root=(name)=>new URL('./models/dino-v1/dino-'+name+'.glb.gz',import.meta.url)
async function graphics(missing=null) {
  const fetchOriginal=globalThis.fetch, warnOriginal=console.warn, warns=[]
  const {getDinoArt}=await import('./dino-art.js?qa='+(missing??'full'))
  globalThis.fetch=async url=>url.includes('dino-'+missing+'.glb.gz')?
    new Response(null,{status:404}):new Response(await readFile(new URL(url)))
  console.warn=(...args)=>warns.push(args)
  try {return {assets:await getDinoArt(),warns}}
  finally {globalThis.fetch=fetchOriginal;console.warn=warnOriginal}
}
function bounds(asset){
  asset.geometry.computeBoundingBox()
  return asset.geometry.boundingBox
}
const frame=d=>{
  const p=new T.Vector3(0,0,-d)
  return {p,dir:new T.Vector3(0,0,-1),r:new T.Vector3(1,0,0),up:new T.Vector3(0,1,0),
    q:new T.Quaternion(),at:(x=0,y=0,z=0)=>new T.Vector3(x,y,-d-z)}
}

test('all 18 full models and six distance meshes load with local pivots and finite paint',async()=>{
  const {assets,warns}=await graphics()
  assert.deepEqual(warns,[])
  assert.equal(assets.size,24)
  let xfer=0
  for(const key of [...Object.keys(dinoPackNames),'lod'])xfer+=(await readFile(root(key))).length
  assert.ok(xfer<3_550_000,`compressed bytes ${xfer}`)
  for(const [name,mesh] of assets){
    assert.ok(mesh.isMesh&&mesh.material.vertexColors,name)
    assert.deepEqual(mesh.position.toArray(),[0,0,0],name+' pivot')
    assert.deepEqual(mesh.scale.toArray(),[1,1,1],name+' scale')
    assert.deepEqual(mesh.quaternion.toArray(),[0,0,0,1],name+' orientation')
    const g=mesh.geometry
    for(const key of ['position','normal','color']){
      assert.ok(g.attributes[key]?.array.every(Number.isFinite),name+' '+key)
    }
  }
  assert.ok(bounds(assets.get('RexJaw')).max.z>3.45)
  assert.ok(bounds(assets.get('RexLeg')).min.y>-4.9)
  assert.ok(bounds(assets.get('RexTail')).min.z<-8.1)
  assert.ok(bounds(assets.get('Volcano')).max.y>=34)
})

test('model replacements respect the entry and fossil overhead clearance and hazard silhouettes',async()=>{
  const {assets}=await graphics()
  for(const name of ['DinoGate','Rib']){
    const arr=assets.get(name).geometry.attributes.position
    for(let i=0;i<arr.count;i++)if(Math.abs(arr.getX(i))<5.95){
      assert.ok(arr.getY(i)>5.85||arr.getY(i)<-1,`${name} blocks a lane, at ${arr.getX(i)}, ${arr.getY(i)}`)
    }
  }
  const bb=bounds(assets.get('Meteor'))
  assert.ok(bb.min.x>=-1.75 && bb.max.x<=1.75 && bb.min.y>=-1.76 && bb.max.y<=1.76)
  assert.ok(bounds(assets.get('LavaVent')).max.y>2.3)
  assert.ok(bounds(assets.get('LavaVent')).min.y>-2.56)
  const c=bounds(assets.get('Canopy'))
  assert.ok(c.min.y<=-4.7 && c.max.y>=12)
})

test('Dino-only scene mounts both playable and cinematic meshes; cinematic pose cannot trigger a chase',async()=>{
  const {assets}=await graphics(), scene=new T.Group(), c=courses.dino
  const placed=[]
  const model=name=>{
    assert.ok(assets.has(name),name)
    return assets.get(name).clone(false)
  }
  const env={scene,frame,L:c.length,dino:true,dinoModels:assets,model,pads:c.pads,TAKEOFF:c.jump,LANDING:c.jump+48,
    texture:()=>new T.Texture(),gap:x=>x,bend:()=>.17,rnd:()=>.43,put:(...args)=>placed.push(args),face:()=>{},batch:()=>{}}
  const valley=buildIslands(env)
  assert.ok(scene.getObjectByName('DinoGate'))
  assert.ok(placed.some(([name])=>name==='Rib')&&placed.some(([name])=>name==='Canopy'))
  assert.equal(scene.children.filter(o=>o.getObjectByName('Meteor')).length,4)
  assert.equal(scene.children.filter(o=>o.getObjectByName('LavaVent')).length,6)
  const stage=scene.getObjectByName('Blender • T-Rex / mở màn')
  assert.equal(stage.visible,false)
  const shot=dinoRexShot(frame,.5)
  assert.ok(shot.pos.distanceTo(shot.look)>11)
  valley.previewRex(shot.dino,3.8)
  assert.equal(stage.visible,true)
  assert.ok(stage.getObjectByName('RexJaw').rotation.x>.7)
  assert.ok(valley.sites.every(s=>!s.live))
  assert.equal(valley.chomped,false)
  valley.previewRex(null,5.2)
  assert.equal(stage.visible,false)
})

test('the same T-Rex encounter timing and lane consequences apply across the old and new models',async()=>{
  const {assets}=await graphics()
  const run=(model)=>{
    const scene=new T.Group()
    const valley=dinosaur({scene,model,frame,gap:x=>x})
    const rs=[{i:0,d:262,x:0,v:39},{i:1,d:273,x:2.8,v:41}]
    const events=[]
    const samples=[]
    for(let i=0;i<420;i++){
      const t=i/80
      for(const r of rs)r.d+=r.v/80
      valley.tick(rs,t,(...args)=>events.push(args))
      valley.update(t)
      if(i%9===0)samples.push([valley.sites.map(s=>({...s,base:null})),rs.map(r=>({...r})),valley.chomped])
    }
    return {samples,events}
  }
  assert.deepEqual(run(name=>assets.get(name).clone(false)),run(()=>new T.Object3D()))
})

test('a missing scene-art pack does not disable the other Blender models',async()=>{
  const {assets,warns}=await graphics('geology')
  assert.equal(assets.size,21)
  assert.ok(!assets.has('Volcano')&&assets.has('RexHead')&&assets.has('Gift'))
  assert.equal(warns.length,1)
  assert.match(warns[0][0],/geology/)
})
