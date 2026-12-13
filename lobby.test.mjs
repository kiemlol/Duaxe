import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {PROFILE_KEY, defaults, skins, normalizeProfile, profileStore, qualityRatio, timeLabel} from './lobby-profile.js'
import {paintLivery, clearMountDye} from './lobby-stage.js'
import {courses,ids} from './courses.js'
function memory(initial={}) {
  const map = new Map(Object.entries(initial))
  return {getItem: k=>map.get(k),setItem: (k,v)=>map.set(k,v)}
}
test('settings and skin survive a reload; malformed data falls back to the stock rig', ()=>{
  const storage=memory()
  const profile=profileStore(storage)
  assert.deepEqual(profile.value,defaults)
  profile.set({skin:'tide',mount:7,volume:35,throttle:true,cinematic:false,graphics:'smooth'})
  assert.deepEqual(profileStore(storage).value,{...defaults,skin:'tide',mount:7,volume:35,throttle:true,cinematic:false,graphics:'smooth'})
  storage.setItem(PROFILE_KEY,'{!')
  assert.deepEqual(profileStore(storage).value,defaults)
  assert.deepEqual(normalizeProfile({skin:'toString',mount:42,volume:500,graphics:'fast'}),{...defaults,volume:100})
})
test('records keep the fastest time independently for every existing course', ()=>{
  const env=profileStore(memory())
  for(const [i,id] of ids.entries()){
    const key=courses[id].record
    assert.equal(env.best(key),null)
    assert.equal(env.record(key,80+i),80+i)
    assert.equal(env.record(key,90+i),80+i)
    assert.equal(env.record(key,75+i),75+i)
    assert.equal(env.record(key,NaN),75+i)
  }
  assert.equal(timeLabel(76.25),'1:16.25')
})
test('blocked storage still supports equipping and best times for the session',()=>{
  const error=()=>{throw Error('denied')}
  const profile=profileStore({getItem:error,setItem:error})
  assert.equal(profile.set({skin:'night'}).skin,'night')
  assert.equal(profile.record('best',65),65)
  assert.equal(profile.record('best',75),65)
  assert.equal(profile.best('best'),65)
})
test('performance modes keep the original balanced resolution and a capped mobile target',()=>{
  assert.equal(qualityRatio('auto',3,390),1.5)
  assert.equal(qualityRatio('smooth',3,390),1)
  assert.equal(qualityRatio('sharp',3,390),2)
  assert.equal(qualityRatio('smooth',2,1920),.75)
})
test('one livery paints just the player meshes and is reversible when changing mounts',()=>{
  const g=new T.BufferGeometry().setAttribute('color',new T.Float32BufferAttribute([.6,.6,.6],3))
  const material=new T.MeshBasicMaterial({vertexColors:true})
  const mount=new T.SkinnedMesh(g,material)
  const outline=new T.Mesh(g,new T.MeshBasicMaterial())
  const pilot=new T.Mesh(g,material)
  const sash=new T.Mesh(g,material)
  mount.add(outline,pilot); pilot.add(sash)
  const ai=new T.SkinnedMesh(g,material),player={mount,pilot,sash}
  paintLivery(player,skins.tide)
  const color=m=>Array.from(m.geometry.getAttribute('color').array)
  assert.notDeepEqual(color(pilot),color(mount))
  assert.notDeepEqual(color(pilot),color(sash))
  assert.equal(outline.geometry,g)
  assert.equal(ai.geometry,g)
  clearMountDye(player)
  assert.equal(mount.geometry,g)
  assert.notEqual(pilot.geometry,g)
  paintLivery(player,skins.original)
  assert.equal(sash.geometry,g)
  assert.equal(pilot.geometry,g)
})
