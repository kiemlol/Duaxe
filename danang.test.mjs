import test from 'node:test'
import assert from 'node:assert/strict'
import { CatmullRomCurve3, Matrix4, Quaternion, Vector3, Group, Texture } from 'three'
import { courses } from './courses.js'
import { danangHeight, buildDanang } from './danang.js'

const c=courses.danang
const spline=new CatmullRomCurve3(c.path.map(([x,z])=>new Vector3(x,0,z)),true)
spline.arcLengthDivisions=4000
const scale=c.length/spline.getLength()
const wrap=d=>((d%c.length)+c.length)%c.length
const gap=d=>wrap(d+c.length/2)-c.length/2
const center=d=>{d=wrap(d);const p=spline.getPointAt(d/c.length).multiplyScalar(scale);p.y=danangHeight(d);return p}
const frame=d=>{
  const p=center(d),dir=center(d+.3).sub(center(d-.3)).normalize()
  const r=new Vector3(-dir.z,0,dir.x).normalize(),up=r.clone().cross(dir)
  return {p,dir,r,up,q:new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(r,up,dir.clone().negate())),
    at:(x=0,y=0,z=0)=>p.clone().addScaledVector(r,x).addScaledVector(up,y).addScaledVector(dir,z)}
}
test('five courses; Đà Nẵng retains a closed, navigable, 1.8 km route with clear pickups',()=>{
  assert.equal(Object.keys(courses).length,5)
  assert.equal(c.length,1800)
  assert.equal(new Set(Object.values(courses).map(c=>c.record)).size,5)
  assert.ok(center(0).distanceTo(center(c.length))<1e-8)
  assert.ok(center(449).y>2)
  for(const d of [...c.intro,...c.boxes,...c.pads.map(([d])=>d)]) assert.ok(d>=0 && d<c.length)
  for(const d of [...c.boxes,...c.pads.map(([d])=>d)]) assert.ok(d<c.jump-5 || d>c.jump+53)
  const samples=Array.from({length:180},(_,i)=>center(i*10))
  for(let i=0;i<samples.length;i++)for(let j=i+4;j<samples.length;j++){
    if(j-i>samples.length-4)continue
    assert.ok(samples[i].distanceTo(samples[j])>16,'overlapping road at '+i+'/'+j)
  }
})
test('map constructs landmark geometry, river material, signs and stable animation',()=>{
  const scene=new Group()
  let faces=0,batches=0, seed=32
  const track=buildDanang({scene,frame,gap,L:c.length,pads:c.pads,
    face:(...args)=>{faces++;for(const p of args.slice(0,4))assert.ok(p.toArray().every(Number.isFinite))},
    batch:()=>batches++, TAKEOFF:c.jump,LANDING:c.jump+48,
    texture:()=>new Texture(),rnd:()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}})
  assert.ok(faces>3500 && batches>18)
  const instances = scene.children.filter(x=>x.isInstancedMesh).reduce((n,x)=>n+x.count,0)
  assert.ok(instances > 350 && instances < 3000)
  assert.ok(scene.children.some(x=>x.name.includes('Asphalt')))
  assert.ok(scene.children.filter(x=>x.isMesh && x.material.map).length>=6)
  track(0,3)
  const river=scene.children.find(x=>x.material?.isShaderMaterial)
  assert.equal(river.material.uniforms.uTime.value,3)
})
