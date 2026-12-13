import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { gunzipSync } from 'three/addons/libs/fflate.module.js'
import { dinoFarNames } from './dino-lod.js'

export const dinoPackNames={
  rex:['RexTorso','RexHead','RexJaw','RexLeg','RexTail'],
  flora:['Canopy','Cycad','Rib'],
  geology:['Volcano','Rock','Bank'],
  props:['Meteor','LavaVent','Cinder','AshPuff','Turn','Gift','DinoGate'],
}
const allNames={...dinoPackNames, lod:dinoFarNames}
const urls={
  rex:new URL('./models/dino-v1/dino-rex.glb.gz',import.meta.url).href,
  flora:new URL('./models/dino-v1/dino-flora.glb.gz',import.meta.url).href,
  geology:new URL('./models/dino-v1/dino-geology.glb.gz',import.meta.url).href,
  props:new URL('./models/dino-v1/dino-props.glb.gz',import.meta.url).href,
  lod:new URL('./models/dino-v1/dino-lod.glb.gz',import.meta.url).href,
}
const selfLit=new Set(['LavaVent','Cinder'])
let loading
export function makeDinoMaterials() {
  return {
    stone:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91}),
    organic:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86}),
    distant:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    glow:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
  }
}

export function getDinoArt() {
  if(loading)return loading
  const el=typeof document==='undefined' ? null : document.getElementById('dinoBlenderData')
  const offline=el ? JSON.parse(el.textContent) : null
  const materials=makeDinoMaterials()
  const loader=new GLTFLoader()
  async function read(key,url){
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),7500)
    try{
      const response=await fetch(offline?.[key]??url,{signal:controller.signal})
      if(!response.ok)throw Error('HTTP '+response.status)
      const bytes=gunzipSync(new Uint8Array(await response.arrayBuffer()))
      const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
      return allNames[key].map(name=>{
        const part=scene.getObjectByName(name)
        if(!part?.isMesh || part.children.length || !part.geometry.getAttribute('color'))
          throw Error('Mô hình không hợp lệ: '+name)
        part.material=key==='lod' ? materials.distant : selfLit.has(name) ? materials.glow :
          key==='props' || key==='geology' ? materials.stone : materials.organic
        return [name,part]
      })
    } catch(error){
      console.warn('Đảo Khủng Long: dùng đồ họa cũ cho '+key,error.message)
      return []
    } finally{
      clearTimeout(timer)
    }
  }
  loading=Promise.all(Object.entries(urls).map(([key,url])=>read(key,url)))
    .then(pairs=>new Map(pairs.flat())).catch(error=>{loading=undefined;throw error})
  return loading
}

export function lightDinoArt(scene) {
  scene.add(new T.HemisphereLight(0xffe4b1,0xad8099,1.75))
  const sun=new T.DirectionalLight(0xffd1a0,2.25)
  sun.position.set(80,135,-60);scene.add(sun)
  const edge=new T.DirectionalLight(0xf9a481,.68)
  edge.position.set(-85,42,35);scene.add(edge)
}

export const dinoRexShot=(frame,a)=>{
  const fr=frame(153)
  // Use the travel-facing convention from the chase; show silhouette and jaw
  // instead of pointing down the spine. Clear of the nearest fossil arch.
  return {
    dino:153,
    pos:fr.at(9.3-1.4*a,7.0-1.05*a,14+5*a),
    look:fr.at(-.65,5.0,1.5),
  }
}
