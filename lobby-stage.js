import * as T from 'three'

const originals = new WeakMap()
function dye(root, color, amount, skinned = false) {
  root.traverse((mesh) => {
    if (!mesh.isMesh || (skinned && !mesh.isSkinnedMesh) || !mesh.material.vertexColors || !mesh.geometry.getAttribute('color')) return
    if (!originals.has(mesh)) originals.set(mesh, { base: mesh.geometry, cache: new Map() })
    const {base,cache}=originals.get(mesh)
    if (color == null) { mesh.geometry=base; return }
    if (!cache.has(color)) {
      const g = base.clone(), attr = g.getAttribute('color'), tint = new T.Color(color)
      for (let i=0;i<attr.count;i++) {
        const r=attr.getX(i), g0=attr.getY(i), b=attr.getZ(i)
        const tone=.22*r+.69*g0+.09*b
        const level=Math.min(1,.64+.46*Math.sqrt(tone))
        const weight=amount*Math.min(1,tone*7)
        attr.setXYZ(i,r+(tint.r*level-r)*weight,g0+(tint.g*level-g0)*weight,b+(tint.b*level-b)*weight)
      }
      cache.set(color,g)
    }
    mesh.geometry = cache.get(color)
  })
}
export function paintLivery(player, skin) {
  const [main, scarf] = skin.tint || []
  // Mount, pilot and scarf use separate baked vertex-color meshes. Outlines stay intact.
  dye(player.mount,main,.43,true)
  dye(player.pilot,main,.84)
  dye(player.sash,scarf,.96)
}
export function clearMountDye(player) {
  dye(player.mount,undefined,0,true)
}
export function showroom(renderer, player, element, reduced, rideHeight) {
  const stage=new T.Scene(), holder=new T.Group()
  const camera=new T.PerspectiveCamera(32,1,.1,55)
  stage.add(holder)
  let last=-Infinity, w=0, h=0
  return {
    open() {
      element.append(renderer.domElement)
      holder.add(player.body)
      last=-Infinity; w=h=0
    },
    close() {
      document.body.prepend(renderer.domElement)
      player.root.add(player.body)
      player.body.position.set(0,0,0)
      player.body.rotation.set(0,0,0)
      player.root.visible=true
    },
    draw(now,angle) {
      if (now-last<30 || document.hidden) return false
      const box=element.getBoundingClientRect()
      if (box.width<2 || box.height<2) return false
      const width=Math.floor(box.width), height=Math.floor(box.height)
      if (width!==w || height!==h) {
        w=width; h=height
        renderer.setPixelRatio(Math.min(devicePixelRatio,1.25))
        renderer.setSize(w,h,false)
        camera.aspect=w/h
        camera.updateProjectionMatrix()
      }
      last=now
      const t=reduced() ? 0 : now*.001
      const k=player.kind, widthNeed=[5.0,4.4,4.3,4.8,4.3,4.65,5.15,5.4,4.8][k]
      const heightNeed=[3.55,3.25,3.12,3.12,3.1,3.1,3.4,3.95,3.55][k]
      const target=[1.29,1.26,1.3,1.04,1.11,1.15,1.2,1.64,1.4][k]
      const view=Math.max(heightNeed,widthNeed/camera.aspect)
      const distance=view/(2*Math.tan(Math.PI*16/180))
      camera.position.set(0,target+distance*.137,distance)
      camera.lookAt(0,target,0)
      holder.rotation.y=2.44+angle+Math.sin(t*.65)*.27
      player.body.position.set(0,rideHeight[k]+(k===0?Math.sin(t*2.8)*.05:0),0)
      player.body.rotation.set(0,0,.02*Math.sin(t*2.1))
      player.pilot.rotation.set(-.065,0,0)
      player.pose(.12+t*(k===0?.35:.10),t*.18,k===0?7:16,0)
      player.gesture(Math.sin(t*2)*.051,Math.sin(t*1.38)*.13)
      player.sash.rotation.set(.11*Math.sin(t*3.2),.11*Math.cos(t*2.1),0)
      renderer.render(stage,camera)
      return true
    },
  }
}

// The loader is shared with the race, which can start before the showroom's
// request has settled. Only the current visit may take ownership of the rig.
export function mountPreview({ load, report, angle, raf = requestAnimationFrame, cancel = cancelAnimationFrame }) {
  let active = false, generation = 0, frame = null, studio
  const release = () => {
    if (frame !== null) cancel(frame)
    frame = null
    studio?.close()
    studio = undefined
  }
  return (enabled) => {
    if (active === enabled) return
    active = enabled
    const token = ++generation
    if (!enabled) {
      release()
      report('idle')
      return
    }
    report('loading')
    let displayed = false
    function fallback() {
      if (generation !== token) return
      release()
      report('poster')
    }
    function draw(now) {
      if (generation !== token) return
      frame = null
      try {
        if (studio.draw(now, angle()) && !displayed) {
          displayed = true
          report('3d')
        }
        frame = raf(draw)
      } catch {
        fallback()
      }
    }
    load().then(ready => {
      if (generation !== token) return
      studio = ready
      studio.open()
      frame = raf(draw)
    }).catch(fallback)
  }
}
