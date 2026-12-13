import * as T from 'three'
import { rideHeight, sky } from './world.js'

// Reuse the racing skeletons and animation clips, without advancing the race.
export function createGallery(renderer, racers, leave) {
  const $ = (id) => document.getElementById(id)
  const order = [6, 7, 8, 3, 5, 1, 2, 4, 0]
  const labels = [
    'HẠC ĐỈNH ĐỎ',
    'CÁO BA ĐUÔI',
    'BỌ CÁNH CỨNG',
    'CÁ SẤU',
    'TANUKI',
    'CÁ KOI',
    'BÒ CẠP',
    'BẠCH TUỘC MÁY',
    'BÒ ĐỐM HỒNG',
  ]
  const stage = new T.Scene(),
    display = new T.Group()
  const camera = new T.PerspectiveCamera(35, 1, 0.05, 300)
  const dome = sky.clone()
  dome.rotation.y += 1.64
  stage.add(dome, display)
  // Concentric lacquer bands and a circular wood deck.
  for (const [radius, height, y, color] of [
    [3.36, 0.44, -0.38, 0x211a32],
    [3.34, 0.154, -0.147, 0xb12a29],
    [3.35, 0.033, -0.177, 0xffc850],
    [3.31, 0.09, -0.052, 0x351f32],
    [3.17, 0.016, 0, 0xffc455],
    [3.12, 0.016, 0.003, 0x883a29],
    [3.06, 0.016, 0.006, 0xf1af6c],
    [2.93, 0.012, 0.011, 0xb86b4e],
    [2.9, 0.012, 0.014, 0xe69a62],
  ]) {
    let m = new T.Mesh(
      new T.CylinderGeometry(radius, radius, height, 128),
      new T.MeshBasicMaterial({ color }),
    )
    m.position.y = y
    stage.add(m)
  }
  let shadow = new T.Mesh(
    new T.CircleGeometry(1, 48),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.24,
      color: 0x2a1634,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.027
  display.add(shadow)
  let index = 0,
    pet,
    phase = 0,
    playing = true,
    ridden = false,
    angle = 2.48,
    tilt = 0.245,
    drag = null
  function restore() {
    if (!pet) return
    pet.root.add(pet.body)
    pet.pilot.visible = true
    pet = null
  }
  function pick(n) {
    restore()
    index = (n + order.length) % order.length
    pet = racers.find((r) => r.kind === order[index])
    display.add(pet.body)
    pet.body.position.set(0, rideHeight[pet.kind], 0)
    pet.body.rotation.set(0, 0, 0)
    pet.pilot.visible = ridden
    pet.pilot.rotation.set(0, 0, 0)
    pet.gesture()
    shadow.scale.set(
      pet.kind >= 6
        ? [1.12, 1.29, 0.82][pet.kind - 6]
        : pet.kind === 2
          ? 0.86
          : 0.655,
      pet.kind === 3 ? 1.783 : 1.226,
      1,
    )
    shadow.position.z = pet.kind === 5 ? 0.247 : 0.08
    $('number').textContent = '0' + (index + 1) + ' / 09'
    $('species').textContent = labels[pet.kind]
    $('equipPet').textContent = pet === racers[0] ? 'ĐANG CƯỠI' : 'CHỌN CƯỠI'
    phase = 0.125
  }
  function close(chosen) {
    restore()
    drag = null
    document.body.classList.remove('view-pets')
    $('stable').hidden = true
    if (location.hash === '#mounts')
      try {
        history.replaceState(null, '', location.pathname + location.search)
      } catch {}
    leave(chosen)
  }
  function tick(dt) {
    if (!pet) return
    if (playing)
      phase +=
        dt * [0.81, 1.44, 2.12, 1.15, 1.34, 1.07, 1.34, 0.81, 1.2][pet.kind]
    display.rotation.y = angle
    pet.pose(phase, 0, 47, 0)
    pet.sash.rotation.x = 0.054 * Math.cos(phase * 6.28)
    camera.aspect = innerWidth / innerHeight
    const w = [5.92, 4.82, 4.29, 5.17, 4.12, 4.31, 5.12, 4.78, 4.98][pet.kind]
    const height =
      (ridden ? 4.15 : 3.31) +
      [0.78, 0.05, 0.42, 0.22, 0.08, 0, 0.54, 0.68, 0.47][pet.kind]
    const dist = Math.max(height, w / camera.aspect) * 1.72
    const target = (ridden ? 1.213 : 0.896) + (pet.kind >= 6 ? 0.266 : 0)
    camera.position.set(
      0,
      target + Math.sin(tilt) * dist,
      Math.cos(tilt) * dist,
    )
    camera.lookAt(0, target, 0)
    camera.updateProjectionMatrix()
    dome.position.copy(camera.position)
    renderer.render(stage, camera)
  }
  $('prevPet').onclick = () => pick(index - 1)
  $('nextPet').onclick = () => pick(index + 1)
  $('exitPet').onclick = () => close()
  $('equipPet').onclick = () => close(pet)
  $('playPet').onclick = () => {
    playing = !playing
    $('playPet').textContent = playing ? 'TẠM DỪNG' : 'PHÁT'
  }
  $('riderPet').onclick = () => {
    ridden = !ridden
    pet.pilot.visible = ridden
    $('riderPet').textContent = ridden ? 'ẨN KỴ SĨ' : 'HIỆN KỴ SĨ'
  }
  const pad = $('turntable')
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    drag = [e.clientX, e.clientY, angle, tilt]
  }
  pad.onpointermove = (e) => {
    if (!drag) return
    $('turnHint').hidden = true
    angle =
      drag[2] +
      ((e.clientX - drag[0]) * Math.PI * 2) / Math.min(850, innerWidth)
    tilt = T.MathUtils.clamp(
      drag[3] + (e.clientY - drag[1]) * 0.004,
      0.04,
      0.66,
    )
  }
  pad.onlostpointercapture = () => {
    drag = null
  }
  return {
    tick,
    open() {
      dome.material = sky.material
      $('stable').hidden = false
      document.body.classList.add('view-pets')
      pick(index)
    },
    key(k) {
      if (k === 'ArrowRight' || k === 'KeyD') pick(index + 1)
      if (k === 'ArrowLeft' || k === 'KeyA') pick(index - 1)
      if (k === 'Space') $('playPet').click()
      if (k === 'Escape') close()
    },
  }
}
