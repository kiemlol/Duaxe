import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { buildDanangLandscape } from './danang-landscape-v2.js'
import { courses } from './courses.js'
import { danangHeight } from './danang.js'

const {path,length:L}=courses.danang
const curve = new T.CatmullRomCurve3(path.map(([x,z])=>new T.Vector3(x,0,z)),true)
curve.arcLengthDivisions=4000
const scale=L/curve.getLength()
function center(d) {
  const u=((d%L)+L)%L
  const p=curve.getPointAt(u/L).multiplyScalar(scale)
  p.y=danangHeight(u)
  return p
}
function frame(d) {
  const p=center(d)
  const dir=center(d+.3).sub(center(d-.3)).normalize()
  const r = new T.Vector3(-dir.z,0,dir.x).normalize()
  return {p,r,dir,at:x=>p.clone().addScaledVector(r,x)}
}
test('Bạch Đằng, Mỹ Khê and Sơn Trà are batched and outside the race corridor', ()=>{
  const scene=new T.Group(), root=buildDanangLandscape({scene,frame,texture:()=>new T.Texture()})
  const names=root.children.map(m=>m.name).join(' ')
  for(const district of ['Bạch Đằng','Mỹ Khê','Sơn Trà','Nhà thờ hồng']) assert.ok(names.includes(district))
  const samples = new Map()
  const cell=(x,z)=>Math.floor(x/10)+','+Math.floor(z/10)
  for (let d=0;d<L;d+=1) {
    const q=center(d)
    for(const x of [-10,0,10]) for (const z of [-10,0,10]){
      const key = cell(q.x+x,q.z+z)
      if(!samples.has(key))samples.set(key,[])
      samples.get(key).push(q)
    }
  }
  let triangles=0
  const clearance = {}
  for(const m of root.children){
    const position=m.geometry.getAttribute('position')
    triangles+=position.count/3
    assert.equal(position.count%3,0)
    for (const attr of Object.values(m.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      for(const a of samples.get(cell(x,z))||[]){
        if(y<a.y-.35 || y>a.y+4.3)continue
        const distance=(a.x-x)**2+(a.z-z)**2
        if(distance < 7.5**2 && (!clearance[m.name]||distance<clearance[m.name][0])) clearance[m.name]=[distance,x,y,z]
      }
    }
  }
  assert.deepEqual(clearance,{})
  assert.ok(root.children.length<45)
  assert.ok(triangles<100000)
  console.log({triangles, clusters:root.children.length})
})
