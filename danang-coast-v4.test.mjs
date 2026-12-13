import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {courses} from './courses.js'
import {danangHeight} from './danang.js'
import {mountDanangBlender} from './danang-assets-v3.js'
import {
  DANANG_SEA_LEVEL, danangShoreX, danangFleet, danangTreeNames, danangBoatNames,
  danangTreePlanting, danangFleetPose, danangCoastShot,
  hasDanangV4Trees, hasDanangV4Boats, mountDanangFleet,
} from './danang-coast-v4.js'

async function readPack(version,key) {
  const packed=await readFile(new URL(`./models/danang-v${version}/danang-${key}.glb.gz`,import.meta.url))
  const glb=gunzipSync(packed)
  const meta=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString('utf8'))
  const {scene}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
  return {scene,meta,bytes:packed.length}
}
const coast = Promise.all(['trees','boats'].map(key=>readPack(4,key)))

test('authored tree and boat packs have seven runtime roots, vertex colors and bounded transfer',async()=>{
  const [trees,boats]=await coast
  assert.ok(trees.bytes+boats.bytes<2_150_000,`transfer ${trees.bytes+boats.bytes}`)
  for(const [pack,names] of [[trees,danangTreeNames],[boats,danangBoatNames]]){
    assert.match(pack.meta.asset.generator,/Blender/)
    assert.ok(!pack.meta.images?.length,'no external texture dependency')
    for(const name of names){
      const root=pack.scene.getObjectByName(name)
      assert.ok(root,`missing ${name}`)
      const coupled=new T.Box3().setFromObject(root)
      assert.ok(coupled.max.y>=2,`no visible height: ${name}`)
      let rendered=0, triangles=0
      root.traverse(o=>{
        if(!o.isMesh)return
        rendered++
        assert.ok(o.material.vertexColors,`missing vertex paint on ${name}`)
        triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
      })
      assert.ok(rendered<=2 && rendered>=1)
      assert.ok(triangles>400 && triangles<20_000,`${name}: ${triangles} triangles`)
      if(pack===trees) assert.ok(coupled.min.y>=-.55 && coupled.min.y<.18,`bad planting base: ${name}`)
      else assert.ok(coupled.min.y<0,`should straddle the game waterline: ${name}`)
    }
  }
})

test('nine animated boats remain offshore through replay and do not change collision state',async()=>{
  const [,boats]=await coast
  const assets=new Map(danangBoatNames.map(n=>[n,boats.scene.getObjectByName(n)]))
  assert.ok(hasDanangV4Boats(assets))
  assert.equal(hasDanangV4Trees(assets),false)
  const scene=new T.Group(), animate=mountDanangFleet(scene,assets)
  const models=scene.children[0].children.filter(o=>o.name.includes(' / '))
  assert.equal(models.length,9)
  const t0=models.map(m=>m.position.toArray())
  animate(53)
  assert.notDeepEqual(models.map(m=>m.position.toArray()),t0)
  animate(0)
  assert.deepEqual(models.map(m=>m.position.toArray()),t0)
  for(let t=0;t<151;t+=.57)danangFleet.forEach((b,i)=>{
    const p=danangFleetPose(b,i,t)
    assert.ok(p.x>danangShoreX(p.z)+9)
    assert.ok(Math.abs(p.y-DANANG_SEA_LEVEL)<.10)
  })
  const noFleet=new T.Group()
  mountDanangFleet(noFleet,new Map())(4)
  assert.equal(noFleet.children.length,0)
})

test('the Mỹ Khê intro keeps offshore models in the viewport at portrait and landscape aspect ratios',()=>{
  for(const aspect of [.50,16/9])for(const a of [0,.23,.53,.78,.99]){
    const {pos,look}=danangCoastShot(a)
    const cam=new T.PerspectiveCamera((aspect<1?74:54)-4*a,aspect,.1,270)
    cam.position.copy(pos)
    cam.lookAt(look);cam.updateMatrixWorld()
    const seen=danangFleet.filter((b,i)=>{
      const p=danangFleetPose(b,i,4.94+2.1*a)
      const q=new T.Vector3(p.x,p.y+1.25,p.z).project(cam)
      return Math.abs(q.x)<.96 && Math.abs(q.y)<.86 && Math.abs(q.z)<1
    })
    assert.ok(seen.length>=2,`intro composition: aspect=${aspect}, a=${a}`)
  }
})

test('tree batches replace the V3 palms and remain clear of the race corridor',async()=>{
  const old=await Promise.all(['dragon','han','scenery','terrain'].map(key=>readPack(3,key)))
  const [trees]=await coast
  const assets=new Map()
  for(const pack of [...old,trees])pack.scene.traverse(o=>{if(o.name)assets.set(o.name,o)})
  assert.ok(hasDanangV4Trees(assets))
  const {length,path,jump}=courses.danang
  const spline=new T.CatmullRomCurve3(path.map(([x,z])=>new T.Vector3(x,0,z)),true)
  spline.arcLengthDivisions=4000
  const scale=length/spline.getLength()
  const p=(d)=>{
    const k=(d%length+length)%length
    const v=spline.getPointAt(k/length).multiplyScalar(scale)
    v.y=danangHeight(k);return v
  }
  const frame=(d)=>{
    const pos=p(d), dir=p(d+.3).sub(p(d-.3)).normalize()
    const r=new T.Vector3(-dir.z,0,dir.x).normalize(), up=r.clone().cross(dir)
    const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(r,up,dir.clone().negate()))
    return {p:pos,dir,r,up,q,at:(x=0,y=0,z=0)=>pos.clone().addScaledVector(r,x).addScaledVector(up,y).addScaledVector(dir,z)}
  }
  const root=new T.Group()
  mountDanangBlender({scene:root,frame,assets})
  root.updateMatrixWorld(true)
  assert.ok(!root.getObjectByName('Blender • PalmA')&&!root.getObjectByName('Blender • PalmB'))
  const all=root.children.filter(o=>danangTreeNames.some(name=>o.name==='Blender • '+name))
  assert.equal(all.reduce((sum,o)=>sum+o.count,0),danangTreePlanting().length)
  assert.ok(all.length<60)
  let verts=0
  const samples=Array.from({length},(_,i)=>frame(i))
  const v=new T.Vector3(), m=new T.Matrix4(), closest=new T.Vector3()
  for(const o of all){
    const a=o.geometry.attributes.position
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m)
      closest.setFromMatrixPosition(m)
      // Only the nearby strip can intersect this tree's vertices.
      const nearest=danangTreePlanting().reduce((best,pl)=>{
        const f=samples[Math.round(pl.d)%length]
        const x=closest.x-f.p.x,z=closest.z-f.p.z,val=x*x+z*z
        return val<best.val?{val,d:pl.d}:best
      },{val:Infinity,d:0})
      assert.ok(nearest.d<jump-12 || nearest.d>jump+54)
      for(let j=0;j<a.count;j+=2){
        v.fromBufferAttribute(a,j).applyMatrix4(m)
        for(let offset=-15;offset<=15;offset+=2){
          const f=samples[(Math.round(nearest.d)+offset+length)%length]
          const dx=v.x-f.p.x,dz=v.z-f.p.z
          if(dx*dx+dz*dz<5.9**2)assert.ok(v.y>f.p.y+4.5,`tree intrudes into lane: ${nearest.d} ${v.toArray()}`)
        }
        verts++
      }
    }
  }
  assert.ok(verts>35_000)
})

test('if the fleet pack fails to load, the actual map loader retains V3 bridges and V4 trees', async()=>{
  const original=globalThis.fetch
  globalThis.fetch=async (url)=>{
    if(url.includes('/danang-boats.glb.gz'))return new Response(null,{status:404})
    return new Response(await readFile(new URL(url)))
  }
  const warn=console.warn
  const warnings=[]
  console.warn=(...args)=>warnings.push(args)
  try{
    const {getDanangBlender}=await import('./danang-assets-v3.js?optional-boat-test')
    const assets=await getDanangBlender()
    assert.ok(hasDanangV4Trees(assets))
    assert.equal(hasDanangV4Boats(assets),false)
    assert.ok(assets.has('DragonHead') && assets.has('HanBridge'))
    assert.equal(warnings.length,1)
    assert.match(warnings[0][0],/boats/)
  } finally {
    globalThis.fetch=original
    console.warn=warn
  }
})
