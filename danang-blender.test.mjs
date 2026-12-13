import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { danangBlenderAssets, mountDanangBlender } from './danang-assets-v3.js'

const packKeys = ['dragon', 'han', 'scenery', 'terrain']
const loaded = Promise.all(packKeys.map(async (key) => {
  const packed=await readFile(new URL(`./models/danang-v3/danang-${key}.glb.gz`,import.meta.url))
  const raw=gunzipSync(packed)
  const bytes=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)
  const meta=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString())
  return {key, packed, raw, meta, model:await new GLTFLoader().parseAsync(bytes,'')}
}))
const picker=(packs)=>new Map(danangBlenderAssets.map(key=>[
  key,packs.map(x=>x.model.scene.getObjectByName(key)).find(Boolean),
]))
test('all Blender packs are self-contained glTF with real source names and compressed loading budgets',async()=>{
  const packs=await loaded
  let transfer=0
  for(const p of packs){
    assert.equal(p.raw.toString('ascii',0,4),'glTF')
    assert.ok(p.meta.asset.generator.includes('Blender'))
    assert.ok(p.meta.meshes.length>0)
    assert.ok((p.meta.buffers||[]).every(b=>!b.uri),'no remote binary dependency')
    assert.ok(p.packed.length<3_300_000,`${p.key} upload size`)
    transfer+=p.packed.length
  }
  assert.ok(transfer<8_000_000)
  for(const [key,node] of picker(packs)) assert.ok(node,`missing editable root ${key}`)
  const han=packs.find(x=>x.key==='han')
  assert.ok(han.meta.meshes.some(m=>m.primitives.some(p=>p.attributes.COLOR_0!==undefined)))
})
const f=(d)=>{
  const p=new T.Vector3(0,0,-d),dir=new T.Vector3(0,0,-1),r=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0)
  return {p,dir,r,up,q:new T.Quaternion(),at:(x=0,y=0,z=0)=>new T.Vector3(x,y,-d-z)}
}
test('Blender bridge assets fit the same track and event anchor; no new obstacle in the racing lanes',async()=>{
  const packs=await loaded
  const scene=new T.Scene()
  const {mouth,batches}=mountDanangBlender({scene,frame:f,assets:picker(packs)})
  assert.deepEqual(mouth.toArray(),f(449).at(-8,6.5).toArray())
  assert.ok(batches>18 && batches<80)
  assert.equal(scene.children.filter(n=>n.name.startsWith('Blender • Cầu Rồng / vòm ')).length,3)
  assert.ok(scene.getObjectByName('Blender • Cầu Rồng / hai phần xe chạy'))
  const head=scene.getObjectByName('Blender • Cầu Rồng / đầu rồng')
  assert.ok(head?.children.length)
  scene.updateMatrixWorld(true)
  for(const mesh of head.children){
    const p=mesh.geometry.attributes.position, v=new T.Vector3()
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
      assert.ok(v.x <= -5.88 || v.y >= 5,`dragon art intrudes: ${v.toArray()}`)
    }
  }
  const han=scene.getObjectByName('Blender • Cầu Sông Hàn / nhịp quay')
  assert.ok(han && han.children.length>0)
  const old=new T.Vector3()
  for(const object of han.children){
    const p=object.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      old.fromBufferAttribute(p,i)
      assert.ok(old.toArray().every(Number.isFinite))
      if(Math.abs(old.x)<5.90)
        assert.ok(old.y<.09||old.y>5,`bridge art intrudes: ${old.toArray()}`)
    }
  }
})
