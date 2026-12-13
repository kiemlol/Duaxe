// Static scenery batches are filled once. WebGL culls each batch for each
// camera, including the rear-view window, without rewriting instances.
import * as T from 'three'
export const dinoFarNames=['Canopy','Cycad','Rib','Bank','Rock','Volcano'].map(n=>n+'Far')
export const dinoLodRange={Canopy:65,Cycad:46,Rib:73,Bank:52,Rock:57,Volcano:87}
const step=34
const warm=new T.Color(.91,.44,.37), normal=new T.Color(1,1,1)
const heat=(d)=>d>695&&d<1040||d>1600&&d<1840

export function makeDinoBatches({scene,name,objects,full,far,wrap}) {
  const buckets=new Map()
  for (const item of objects) {
    const d=wrap(item.d)
    const key=Math.floor(d/step)
    if(!buckets.has(key))buckets.set(key,[])
    buckets.get(key).push({d,m:item.m})
  }
  return [...buckets.values()].map(items=>{
    const mesh=new T.InstancedMesh(full.geometry,full.material,items.length)
    mesh.name=name+' / lot'
    let min=Infinity,max=-Infinity
    items.forEach(({d,m},i)=>{
      mesh.setMatrixAt(i,m)
      if(name==='Bank')mesh.setColorAt(i,heat(d)?warm:normal)
      min=Math.min(min,d);max=Math.max(max,d)
    })
    mesh.computeBoundingSphere()
    mesh.boundingSphere.radius+=1 // keep both Blender levels inside the culling bound
    const center=(min+max)/2, reach=(max-min)/2
    mesh.visible=false
    scene.add(mesh)
    return {mesh,full,far,center,reach,near:dinoLodRange[name]??70,lower:false}
  })
}

export function updateDinoBatches(batches,d,gap,sweep,sites,viewPosition) {
  const rear=sweep?90:16, front=sweep?219:199
  for(const batch of batches) {
    const {mesh,center,reach,full,far,near}=batch
    const delta=gap(center-d)
    mesh.visible=delta+reach>=-rear&&delta-reach<front||
      sites.some(s=>s.live&&Math.abs(gap(s.d-center))<58+reach)
    if(!mesh.visible||!far)continue
    // Use geometric distance to the actual camera, not the current racer.
    // The sphere accounts for a close palm at the end of an otherwise far lot.
    const bound=mesh.boundingSphere
    const distance=Math.max(0,viewPosition.distanceTo(bound.center)-bound.radius*.58)
    useDinoDistance(batch,distance,near,full,far)
  }
}

export function useDinoDistance(batch,distance,near=batch.near,full=batch.full,far=batch.far){
  const lower=distance>near+(batch.lower?-7:7)
  if(lower===batch.lower||!far)return
  batch.lower=lower
  batch.mesh.geometry=lower?far.geometry:full.geometry
  batch.mesh.material=lower?far.material:full.material
}

export function dinoVolcanoLod(mesh,far){
  if(!far)return ()=>{}
  const state={mesh,full:{geometry:mesh.geometry,material:mesh.material},far,near:dinoLodRange.Volcano,lower:false}
  return view=>{
    // Measure from the foot, with allowance for the cone's big footprint.
    useDinoDistance(state,Math.max(0,view.distanceTo(mesh.position)-17))
  }
}
