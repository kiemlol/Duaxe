import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
export const V = T.Vector3,
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(57, 1, 0.1, 310)
const basic = new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide,
})

import { courses } from './courses.js'
import { buildIslands, islandSky } from './islands.js'
import { buildEgypt } from './egypt.js'
import { buildDanang, danangSky, danangHeight } from './danang.js'
import { getDanangBlender } from './danang-assets-v3.js'
import { hasDanangV4Boats, hasDanangV4Trees } from './danang-coast-v4.js'
import { createDanangEvents } from './danang-events.js'
import { dinoPackNames, getDinoArt, lightDinoArt } from './dino-art.js'
import { getKrakenArt } from './pirate-kraken.js'
import { makeDinoBatches, updateDinoBatches } from './dino-lod.js'
import { createSky } from './sky.js'
import { library, progress } from './library.js'
const atlas = {}
export const STUN = 2.6
function texture(w, h, draw) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d'), w, h)
  let tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function blossom(c, x, y, r, color) {
  c.save()
  c.translate(x, y)
  c.fillStyle = color
  for (let j = 0; j < 5; j++) {
    c.beginPath()
    c.ellipse(0, -r * 0.52, r * 0.36, r * 0.503, 0, 0, Math.PI * 2)
    c.fill()
    c.rotate(Math.PI * 0.4)
  }
  c.fillStyle = '#ffd36a'
  c.beginPath()
  c.arc(0, 0, 0.232 * r, 0, Math.PI * 2)
  c.fill()
  c.restore()
}
const ink = new T.MeshBasicMaterial({ color: 0x1b1427, side: T.BackSide })

// Positions for the ink shell and shaded colors were baked by pack.mjs.
// Share indices and skinning buffers between the body and its silhouette.
function prepare(mesh) {
  const geo = mesh.geometry,
    border = new T.BufferGeometry()
  border.setAttribute('position', geo.getAttribute('_ink'))
  geo.deleteAttribute('_ink')
  border.setIndex(geo.index)
  for (const key of ['skinIndex', 'skinWeight'])
    if (geo.hasAttribute(key)) border.setAttribute(key, geo.getAttribute(key))
  atlas[mesh.name] = [geo, border]
}
const solid = new T.MeshBasicMaterial({ vertexColors: true })
export function model(name) {
  let o = new T.Mesh(atlas[name][0], solid)
  o.add(new T.Mesh(atlas[name][1], ink))
  return o
}
const shadowMat = new T.MeshBasicMaterial({
  color: 0x351c34,
  transparent: true,
  opacity: 0.295,
  depthWrite: false,
})
const actors = new Map()
const mounts = [
  'Crane',
  'Kitsune',
  'Kabuto',
  'Crocodile',
  'Tanuki',
  'Koi',
  'Scorpion',
  'MechaOctopus',
  'BlossomCalf',
]
const seatHeight = [0.284, 0.445, 0.51, 0.44, 0.445, 0.529, 0.467, 0.687, 0.712]
export const rideHeight = [
  1.015, 0.841, 0.68, 0.619, 0.784, 0.92, 0.685, 1.252, 0.967,
]
function loadMounts(gltf) {
  for (let i = 0; i < mounts.length; i++) {
    const name = mounts[i]
    const rig = gltf.scene.getObjectByName(name + '_Rig')
    const mesh = rig.getObjectByName('Mount' + i)
    const outline = new T.SkinnedMesh(atlas[mesh.name][1], ink)
    outline.bind(mesh.skeleton, mesh.bindMatrix)
    mesh.material = solid
    mesh.parent.add(outline)
    outline.frustumCulled = mesh.frustumCulled = false
    const back = rig.getObjectByName(name + '_Back')
    const seat = new T.Group()
    seat.rotation.x = Math.PI / 2
    back.add(seat)
    const clip = gltf.animations.find((c) => c.name.startsWith(name + '_'))
    const mixer = new T.AnimationMixer(rig)
    const legs = [],
      rest = []
    for (const tr of clip.tracks) {
      const joint = tr.name.slice(name.length + 1)
      ;(/^(Leg|[RL]\d)/.test(joint) ? legs : rest).push(tr)
    }
    const loop = (label, tracks) =>
      mixer.clipAction(new T.AnimationClip(label, clip.duration, tracks)).play()
    const stride = legs.length ? loop('Stride', legs) : null
    const swim = loop('Body', rest)
    const folding = mesh.skeleton.bones.filter((b) =>
      /^(Leg.*Shin|[RL]\d0)/.test(b.name.slice(name.length + 1)),
    )
    const previous = folding.map((b) => b.quaternion.clone())
    let folded = false
    function pose(phase, idle, pace, air) {
      if (stride) stride.time = (phase % 1) * clip.duration
      swim.time = ((phase + idle) % 1) * clip.duration
      if (folded) folding.forEach((b, k) => b.quaternion.copy(previous[k]))
      swim.setEffectiveWeight(
        i === 0 ? 0.24 + 0.76 * Math.min(1, pace / 18) : 1,
      )
      mixer.update(0)
      // Restore sampled poses before applying any additional lift on the next frame.
      folded = i > 0 && air > 0 && !!stride
      if (folded)
        folding.forEach((b, k) => {
          previous[k].copy(b.quaternion)
          b.rotateX(-0.67 * air)
        })
      if (i === 5) rig.position.y = 0.054 * Math.sin(idle * 5 + phase * 6.28)
    }
    actors.set(i, { mount: rig, seat, pose })
  }
}

export function rider(i) {
  const root = new T.Group(),
    body = new T.Group(),
    pilot = model('Rider' + (i < 6 ? i : 0)),
    mount = actors.get(i).mount,
    shadow = new T.Mesh(new T.CircleGeometry(1, 32), shadowMat)
  shadow.rotation.x = -Math.PI / 2
  shadow.scale.set(0.88, 1.11, 1)
  shadow.position.y = 0.079
  root.add(body, shadow)
  body.add(mount)
  const seat = actors.get(i).seat
  // Pivot around the neck and shoulder joints authored in Blender.
  const joint = (part, x, y, z) => {
    const group = new T.Group(),
      mesh = model(part + (i < 6 ? i : 0))
    group.position.set(x, y, z)
    mesh.position.copy(group.position).negate()
    group.add(mesh)
    pilot.add(group)
    return group
  }
  const head = joint('Helmet', 0, 0.733, -0.038),
    left = joint('Left', -0.31, 0.5, 0),
    right = joint('Right', 0.31, 0.5, 0)
  function gesture(nod = 0, gaze = 0, l = 0, r = 0, spread = 0) {
    head.rotation.set(nod, gaze, 0.022 * Math.sin(gaze * 3))
    left.rotation.set(l, spread, -spread * 0.36)
    right.rotation.set(r, -spread, spread * 0.36)
  }
  seat.add(pilot)
  pilot.position.y = seatHeight[i]
  const sash = model('Scarf')
  sash.position.set(0, 0.706, 0.26)
  pilot.add(sash)
  const stars = new T.Group()
  const star = new T.Shape()
  for (let k = 0; k < 10; k++) {
    let rad = k % 2 ? 0.085 : 0.208,
      theta = (k * Math.PI) / 5
    let x = Math.sin(theta) * rad,
      y = Math.cos(theta) * rad
    if (k) star.lineTo(x, y)
    else star.moveTo(x, y)
  }
  star.closePath()
  const g = new T.ExtrudeGeometry(star, {
    depth: 0.034,
    bevelSize: 0.011,
    bevelThickness: 0.008,
    bevelSegments: 1,
  })
  for (let k = 0; k < 5; k++) {
    let mesh = new T.Mesh(
      g,
      new T.MeshBasicMaterial({ color: k % 2 ? 0xffc232 : 0xffdf5c }),
    )
    let angle = k * Math.PI * 0.4
    mesh.position.set(
      Math.sin(angle) * 0.717,
      2.947 + 0.1 * Math.sin(2 * angle),
      Math.cos(angle) * 0.717,
    )
    stars.add(mesh)
  }
  root.add(stars)
  if (i < 6) scene.add(root)
  return {
    root,
    body,
    mount,
    pilot,
    sash,
    shadow,
    stars,
    kind: i,
    gesture,
    pose: actors.get(i).pose,
  }
}
// Exchange the two rigs without changing race state or the identities of the pilots.
export function swapMounts(a, b) {
  if (a === b) return
  const kinds = [b.kind, a.kind]
  for (const [idx, r] of [a, b].entries()) {
    r.kind = kinds[idx]
    const actor = actors.get(r.kind)
    r.body.add(actor.mount)
    actor.seat.add(r.pilot)
    r.pilot.position.y = seatHeight[r.kind]
    r.mount = actor.mount
    r.pose = actor.pose
  }
}

// The renderer, actors and animated skeletons stay alive for the entire session.
// Every track captures its own distances, obstacles, scenery and random seed.
export let courseId,
  blenderArt,
  danangSeaArt,
  dinoArtCount,
  egypt,
  L,
  wrap,
  gap,
  frame,
  bend,
  pads,
  parcels,
  TAKEOFF,
  LANDING,
  airborne,
  altitude,
  bells,
  fans,
  bellAngle,
  bellHit,
  valley,
  updateWorld,
  sky,
  circuit
const tracks = new Map()
let root, extra, islandBytes, islandLoading
export function activate(track) {
  if (root) scene.remove(root)
  ;({
    courseId,
    blenderArt,
    danangSeaArt,
    dinoArtCount,
    egypt,
    L,
    wrap,
    gap,
    frame,
    bend,
    pads,
    parcels,
    TAKEOFF,
    LANDING,
    airborne,
    altitude,
    bells,
    fans,
    bellAngle,
    bellHit,
    valley,
    updateWorld,
    sky,
    circuit,
  } = track)
  root = track.root
  scene.fog = track.fog
  scene.add(root)
}

async function loadModels(buffer) {
  const file = await new GLTFLoader().parseAsync(buffer, '')
  file.scene.traverse((m) => {
    if (m.isMesh) prepare(m)
  })
  return file
}

export async function initModels() {
  const fonts = Promise.all([
    document.fonts.load('161px Anton', 'SAKURA XUẤT PHÁT'),
    document.fonts.load('800 69px "Be Vietnam Pro"', 'ĐÀ NẴNG CẦU RỒNG MỸ KHÊ SƠN TRÀ SÔNG HÀN'),
  ]).catch(() => {})
  const bytes = await library()
  progress(72, 'Đang chuẩn bị thú cưỡi')
  // GLB's own header gives the byte length of each packed library.
  const boundary = new DataView(bytes).getUint32(8, true)
  const split = boundary + new DataView(bytes).getUint32(boundary + 8, true)
  extra = bytes.slice(boundary, split)
  islandBytes = bytes.slice(split)
  const [shared] = await Promise.all([
    loadModels(bytes.slice(0, boundary)),
    fonts,
  ])
  loadMounts(shared)
}
export function getCourse(id, background = false) {
  if (!tracks.has(id)) {
    const pending = createCourse(id, background).catch((error) => {
      tracks.delete(id)
      throw error
    })
    tracks.set(id, pending)
  }
  return tracks.get(id)
}
async function createCourse(courseId, background) {
  const course = courses[courseId],
    egypt = courseId === 'egypt',
    danang = courseId === 'danang',
    island = !!course.path && !danang,
    dino = courseId === 'dino'
  const pirateArt = courseId === 'pirate' ? getKrakenArt() : null
  const dinosaurArt = dino ? getDinoArt().catch(error=>{console.warn(error);return null}) : null
  const blender = danang ? await getDanangBlender().catch((error)=>{
    console.warn('Đà Nẵng: tải mô hình Blender chưa thành công, dùng bản dự phòng.',error)
    return null
  }) : null
  if (island && islandBytes) {
    await (islandLoading ??= loadModels(islandBytes).catch((e) => {
      islandLoading = null
      throw e
    }))
    islandBytes = null
    islandLoading = null
  }
  const rest = () =>
    background ? new Promise((done) => setTimeout(done, 0)) : Promise.resolve()
  if (egypt && extra) {
    await loadModels(extra)
    extra = null
    await rest()
  }
  const scene = new T.Group()
  const dinoModels = await dinosaurArt
  const onCourseModel = name => {
    const asset = dinoModels?.get(name)
    if(!asset)return model(name)
    return asset.clone(false)
  }
  if(dinoModels?.size)lightDinoArt(scene)
  const fog = danang
    ? new T.Fog(0xaeb3cc, 106, 268)
    : island
    ? new T.Fog(dino ? 0xffac76 : 0xcaf9f9, 60, 195)
    : egypt
      ? new T.Fog(0xffd595, 81, 214)
      : new T.Fog(0xffe7c6, 65, 203)
  let valley = null
  const props = {},
    groups = [],
    gifts = []
  let seed = 487
  function rnd() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const L = course.length,
    wrap = (d) => ((d % L) + L) % L,
    gap = (d) => wrap(d + L / 2) - L / 2
  const spline = new T.CatmullRomCurve3(
    (
      course.path ||
      (egypt
        ? [
            [0, 0],
            [0, -90],
            [48, -171],
            [1, -265],
            [35, -363],
            [137, -408],
            [224, -351],
            [310, -416],
            [438, -397],
            [456, -300],
            [383, -218],
            [441, -125],
            [410, -21],
            [306, 2],
            [259, -90],
            [186, -116],
            [136, -49],
            [168, 54],
            [109, 121],
            [12, 86],
            [0, 40],
          ]
        : [
            [0, 0],
            [0, -105],
            [38, -221],
            [16, -344],
            [60, -444],
            [208, -480],
            [303, -401],
            [315, -225],
            [419, -121],
            [388, -19],
            [226, 0],
            [90, 78],
            [4, 72],
            [0, 32],
          ])
    ).map(([x, z]) => new V(x, 0, z)),
    true,
  )
  spline.arcLengthDivisions = 4000
  const scale = L / spline.getLength()
  const hill = (d, a, b, h) =>
    d > a && d < b ? h * Math.sin(((d - a) / (b - a)) * Math.PI) ** 2 : 0
  const height = (d) =>
    danang ? danangHeight(d) : island
      ? hill(d, 85, 268, 4) +
        hill(d, 353, 575, 5) +
        hill(d, course.jump - 95, course.jump + 136, 11) +
        hill(d, 998, 1212, 5) +
        hill(d, 1254, 1430, 6) +
        hill(d, 1580, 1790, 6) +
        (dino ? hill(d, 1850, 2085, 7) : 0)
      : egypt
        ? hill(d, 50, 250, 6) +
          hill(d, 348, 594, 11) -
          hill(d, 811, 903, 3) +
          hill(d, 689, 816, 6) +
          hill(d, 839, 1046, 9) +
          hill(d, 1080, 1310, 11) +
          hill(d, 1420, 1646, 8) +
          hill(d, 1790, 1954, 6)
        : hill(d, 52, 220, 6) +
          hill(d, 270, 485, 9) +
          hill(d, 410, 590, 9) +
          hill(d, 458, 530, 4.3) -
          hill(d, 770, 1100, 6) +
          hill(d, 1120, 1340, 10) +
          hill(d, 1350, 1550, 5)
  function center(d) {
    d = wrap(d)
    let p = spline.getPointAt(d / L).multiplyScalar(scale)
    p.y = height(d)
    return p
  }
  function frame(d) {
    let p = center(d),
      dir = center(d + 0.3)
        .sub(center(d - 0.3))
        .normalize(),
      r = new V(-dir.z, 0, dir.x).normalize(),
      up = r.clone().cross(dir)
    return {
      p,
      dir,
      r,
      up,
      at: (x = 0, y = 0, z = 0) =>
        p
          .clone()
          .addScaledVector(r, x)
          .addScaledVector(up, y)
          .addScaledVector(dir, z),
      q: new T.Quaternion().setFromRotationMatrix(
        new T.Matrix4().makeBasis(r, up, dir.clone().negate()),
      ),
    }
  }
  function bend(d) {
    return frame(d + 10).dir.dot(frame(d - 6).r)
  }
  const pads = (island || danang)
    ? course.pads
    : egypt
      ? [
          [43, 0],
          [101, -3],
          [167, 3],
          [352, 0],
          [425, -3],
          [514, 3],
          [586, -4],
          [708, 3],
          [806, -2],
          [879, 0],
          [987, 3],
          [1120, -3],
          [1210, 0],
          [1282, 3],
          [1476, -3],
          [1530, 0],
          [1610, 3],
          [1786, -3],
          [1878, 0],
          [1964, 2],
        ]
      : [
          [43, 0],
          [92, -4],
          [170, 3],
          [248, -2],
          [296, 0],
          [407, 0],
          [472, 0],
          [596, 3],
          [731, -3],
          [812, 3],
          [902, 0],
          [982, -3],
          [1060, 3],
          [1138, -2],
          [1200, 0],
          [1290, 4],
          [1384, -2],
          [1462, 3],
          [1535, 0],
        ]
  const parcels = (
    (island || danang)
      ? course.boxes
      : egypt
        ? [
            70, 200, 372, 537, 692, 855, 1014, 1160, 1302, 1450, 1578, 1820,
            1940,
          ]
        : [71, 203, 361, 570, 680, 852, 1093, 1242, 1370, 1570]
  ).flatMap((d) =>
    ([361, 570, 852, 1370].includes(d)
      ? [-4.8, -1.6, 1.6, 4.8]
      : [-4, 0, 4]
    ).map((x) => ({ d, x, ready: 0 })),
  )
  function gate() {
    let map = texture(1536, 288, (c, w, h) => {
      c.fillStyle = '#151122'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#ffc165'
      c.lineWidth = 9
      c.strokeRect(18, 18, w - 36, h - 36)
      c.fillStyle = '#fff6d9'
      c.font = '161px Anton'
      c.textAlign = 'center'
      c.fillText('SAKURA SKY CUP', w / 2, 214, 1105)
      for (let x of [141, w - 141]) blossom(c, x, h / 2, 81, '#f4362d')
    })
    let o = new T.Mesh(
      new T.PlaneGeometry(10.58, 1.984),
      new T.MeshBasicMaterial({ map }),
    )
    let a = frame(17.5)
    o.position.copy(a.at(0, 6.688, -0.58))
    o.quaternion.copy(a.q)
    scene.add(o)
  }
  function put(name, d, x, y = 0, s = 1, angle = 0) {
    const a = frame(d),
      q = a.q.multiply(
        new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), angle),
      )
    if (
      egypt &&
      ['Obelisk', 'Palm', 'Lotus', 'Brazier', 'SunGate'].includes(name)
    ) {
      if (name === 'SunGate') {
        for (let side of [-1, 1]) put('Pier', d, side * 10.7, -3, 1.89)
      } else if (name === 'Palm') put('Mesa', d, x, y + 0.16, 1.978)
      else
        put(
          'Pier',
          d,
          x,
          y - 0.24,
          name === 'Brazier' ? 0.54 : name === 'Lotus' ? s * 1.204 : 1.212,
        )
    }
    ;(props[name] ??= []).push({
      d,
      m: new T.Matrix4().compose(a.at(x, y), q, new V(s, s, s)),
    })
  }
  const dinoBatches=[]
  function instances() {
    for (let [name, objects] of Object.entries(props)) {
      const authored = dinoModels?.get(name)
      if(authored){
        dinoBatches.push(...makeDinoBatches({scene,name,objects,full:authored,
          far:dinoModels.get(name+'Far'),wrap}))
        continue
      }
      const layers=atlas[name]
      layers.forEach((geo, i) => {
        let mesh = new T.InstancedMesh(geo, i ? ink : solid, objects.length)
        mesh.frustumCulled = false
        scene.add(mesh)
        groups.push({ mesh, objects, end: i ? 73 : 199 })
      })
    }
  }
  let verts = [],
    colors = []
  const palette = {}
  function face(a, b, c, d, color) {
    let rgb = (palette[color] ??= new T.Color(color).toArray())
    for (let p of [a, b, c, a, c, d]) {
      verts.push(p.x, p.y, p.z)
      colors.push(...rgb)
    }
  }
  function batch() {
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    scene.add(new T.Mesh(g, basic))
    verts = []
    colors = []
  }
  const wood = ['#d99058', '#df995e', '#e6a16a', '#df9861', '#e19b62'],
    red = '#c82820',
    dark = '#26192a',
    ivory = '#fff0ca'
  // Hazard coordinates use the same track frames for collisions, shadows and drawing.
  const TAKEOFF = course.jump,
    LANDING = TAKEOFF + 48
  const airborne = (d) => wrap(d) >= TAKEOFF && wrap(d) < LANDING
  function altitude(d) {
    const t = (wrap(d) - TAKEOFF) / (LANDING - TAKEOFF)
    return airborne(d) ? 4 * t * (1 - t) * 2.18 : 0
  }
  const bells = (egypt || island || danang ? [] : [338, 1346]).map((d, i) => ({
    d,
    phase: i * 1.79,
    base: frame(d),
  }))
  const fans =
    egypt || island || danang
      ? []
      : [
          { d: 394, side: 1 },
          { d: 908, side: -1 },
        ]
  const bellAngle = (bell, t) => 0.646 * Math.sin(2.47 * t + bell.phase)
  function bellHit(x, d, t) {
    for (const b of bells) {
      const dz = gap(d - b.d - 0.53)
      if (Math.abs(dz) > 1.75) continue
      const angle = bellAngle(b, t)
      // Closest point on the inclined bell's axis to the rider's torso.
      const reach = T.MathUtils.clamp(
        x * Math.sin(angle) + 6.82 * Math.cos(angle),
        5.96,
        7.42,
      )
      const dx = x - reach * Math.sin(angle),
        dy = 6.82 - reach * Math.cos(angle)
      if (dx * dx + dz * dz + dy * dy < 1.61 ** 2) return b
    }
  }
  const mistCount = 208
  let spray,
    waterTime = { value: 0 },
    fallsBase
  function obstacles() {
    for (let b of bells) {
      put('Torii', b.d, 0)
      put('BellSign', b.d - 32, -7.16, 0.18, 1.15)
      b.pivot = new T.Group()
      b.pivot.position.copy(b.base.at(0, 8.25, 0.53))
      b.pivot.quaternion.copy(b.base.q)
      b.mesh = model('Bell')
      b.pivot.add(b.mesh)
      b.shadow = new T.Mesh(new T.CircleGeometry(1.32, 28), shadowMat)
      b.shadow.quaternion.copy(b.base.q)
      b.shadow.rotateX(-Math.PI / 2)
      scene.add(b.pivot, b.shadow)
    }
    for (let f of fans) {
      put('FanSign', f.d - 16, 7.23 * f.side, 0.13)
      f.mesh = model('Fan')
      f.base = frame(f.d)
      f.mesh.position.copy(f.base.at(8.67 * f.side, 3.32))
      scene.add(f.mesh)
    }
  }
  function waterfalls() {
    // Floating cliffs frame a free span. Keep both cascades vertical even on the descent.
    const a = frame(512),
      root = new T.Group()
    root.position.copy(a.p)
    root.rotation.y = Math.atan2(-a.dir.x, -a.dir.z)
    scene.add(root)
    fallsBase = root
    for (const side of [-1, 1]) {
      for (let [x, z, h, s] of [
        [14, 0, 9, 1.13],
        [19, 1, 13, 1.23],
        [15, -5, 11, 0.98],
        [18, 7, 8, 0.94],
        [24, -4, 9, 1.26],
      ]) {
        let rock = model('Crag')
        rock.scale.setScalar(s)
        rock.position.set(side * (x + 3.67), h, z)
        root.add(rock)
        if (x !== 14) {
          let tree = model('Pine')
          tree.scale.setScalar(0.59)
          tree.position.set(side * (x + 3.67), h, z)
          root.add(tree)
        }
      }
      // Custom curved water surface, above the rim then down into the cloud layer.
      const profile = [
        [14, 9.33],
        [10.38, 9.34],
        [9.73, 9.26],
        [9.18, 8.92],
        [8.86, 8.32],
        [8.76, 7.54],
        [8.68, 6],
        [8.61, 1],
        [8.52, -8],
        [8.18, -24],
        [7.91, -45],
      ]
      const data = [],
        uv = [],
        idx = []
      for (let j = 0; j < profile.length; j++) {
        let [x, y] = profile[j]
        for (let k = 0; k <= 24; k++) {
          let t = k / 24
          data.push(
            side * (x + 4.86 * (1 - t) + 0.143 * Math.sin(k * 3.2)),
            y,
            2.32 - 3.51 * t,
          )
          uv.push(t, 9.33 - y)
          if (k && j) {
            let l = j * 25 + k
            idx.push(l - 26, l - 25, l, l, l - 1, l - 26)
          }
        }
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(data, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geo.setIndex(idx)
      const mat = new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { clock: waterTime },
        vertexShader: `varying vec2 flow;
    void main(){flow=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 flow;
    uniform float clock;
    void main(){
      float u=flow.x,v=flow.y;
      float band=floor(u*18.);
      float n=fract(sin(band*57.1)*427.51);
      float foam=fract((v-clock*(9.+n*12.))/11.+n);
      vec3 c=mix(vec3(.031,.156,.38),vec3(.18,.69,.92),n);
      c=mix(c,vec3(.61,.96,1.),.39*step(.86,foam));
      if(u<.064||u>.96)c=vec3(.39,.86,1.);
      if(v<.37+n*.64)c=vec3(.85,.97,1.);
      c=mix(c,vec3(1.,.772,.529),smoothstep(13.,34.,v));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
      })
      const surface = new T.Mesh(geo, mat)
      root.add(surface)
      for (let i = 0; i < 14; i++) {
        const cap = new T.Mesh(
          new T.DodecahedronGeometry(0.39 + 0.22 * Math.sin(i * 34)),
          new T.MeshBasicMaterial({ color: i % 3 ? 0xdaf7ff : 0xffffff }),
        )
        cap.position.set(
          side * (13.56 - i * 0.355),
          8.92 + 0.157 * Math.sin(i * 2),
          2.32 - i * 0.271,
        )
        root.add(cap)
      }
    }
    spray = new T.InstancedMesh(
      new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({ color: 0xeaffff }),
      mistCount,
    )
    spray.frustumCulled = false
    root.add(spray)
  }
  const drop = new T.Object3D()
  function animateObstacles(d, t, clock) {
    for (let b of bells) {
      b.mesh.rotation.z = bellAngle(b, clock)
      b.shadow.position.copy(
        b.base.at(6.93 * Math.sin(b.mesh.rotation.z), 0.056, 0.53),
      )
      b.pivot.visible = b.shadow.visible = Math.abs(gap(d - b.d)) < 171
    }
    for (let f of fans) {
      f.mesh.quaternion.copy(f.base.q)
      f.mesh.rotateZ(t * 3.5 * f.side)
      f.mesh.visible = Math.abs(gap(d - f.d)) < 163
    }
    fallsBase.visible = gap(512 - d) < 193 && gap(512 - d) > -25
    if (!fallsBase.visible) return
    waterTime.value = t
    for (let i = 0; i < mistCount; i++) {
      const phase = (i * 0.61803 + t * (0.52 + 0.18 * Math.sin(i))) % 1
      const s = i % 2 ? 1 : -1
      drop.position.set(
        s * (10.515 + 2.3 * Math.sin(71 * i) - phase * 2.7),
        9.22 - 22 * phase ** 2,
        1.62 * Math.sin(32 * i) + 2.03,
      )
      drop.scale.setScalar(0.032 + 0.035 * (1 + Math.sin(i * 4.38)))
      drop.scale.y *= 1 + phase * 1.6
      drop.updateMatrix()
      spray.setMatrixAt(i, drop.matrix)
    }
    spray.instanceMatrix.needsUpdate = true
  }

  function road() {
    for (let d = 0; d < L; d += 2) {
      if (airborne(d)) continue
      const a = frame(d),
        b = frame(d + 2),
        water = d >= 558 && d < 895,
        tunnel = d >= 918 && d < 1160
      const strip = (x, y, X, Y, c) =>
        face(a.at(x, y), a.at(X, Y), b.at(X, Y), b.at(x, y), c)
      strip(
        -7,
        0,
        7,
        0,
        tunnel
          ? '#565578'
          : water
            ? d % 6
              ? '#37abbd'
              : '#3bb1bf'
            : wood[Math.floor(rnd() * 5)],
      )
      if (!water && !tunnel) {
        for (let x of [-5.68, 0, 5.68])
          strip(x, 0.006, x + 0.029, 0.006, '#a45e40')
        face(
          a.at(-7, 0.003),
          a.at(7, 0.003),
          a.at(7, 0.003, 0.034),
          a.at(-7, 0.003, 0.034),
          '#c27b4f',
        )
      }
      if (tunnel)
        for (let k = 0; k < 24; k++) {
          const pt = (fr, t, off = 0, z = 0) =>
            fr.at(
              Math.cos((t * Math.PI) / 12) * (9 + off),
              3.81 + Math.sin((t * Math.PI) / 12) * (9 + off),
              z,
            )
          face(
            pt(a, k),
            pt(a, k + 1),
            pt(b, k + 1),
            pt(b, k),
            k % 2 ? '#282342' : '#312748',
          )
          if (d % 8 === 0)
            face(
              pt(a, k, -0.1),
              pt(a, k + 1, -0.1),
              pt(a, k + 1, -0.1, 0.44),
              pt(a, k, -0.1, 0.44),
              red,
            )
        }
      for (let s of [-1, 1]) {
        if (d % 6 === 0)
          strip(s * 3.51, 0.013, s * 3.62, 0.013, water ? '#9ce8e3' : ivory)
        strip(
          s * 6.15,
          0.009,
          s * 7.21,
          0.009,
          tunnel && d % 4 ? ivory : '#881e25',
        )
        strip(s * 6.31, 0.017, s * 6.475, 0.017, '#ffbe41')
        strip(s * 6.54, 0.017, s * 7.02, 0.017, tunnel ? red : ivory)
        strip(s * 7.035, 0, s * 7.035, -0.66, dark)
        if (!tunnel) {
          for (let y of [0.137, 0.788]) {
            strip(s * 6.886, y, s * 6.886, y + 0.167, '#b32325')
            strip(s * 6.887, y + 0.167, s * 7.041, y + 0.167, '#f74a2b')
            strip(s * 6.881, y - 0.035, s * 6.881, y, dark)
          }
          for (let [y, h, r, c] of [
            [0, 1.034, 0.12, red],
            [1.032, 0.14, 0.156, dark],
          ]) {
            const corner = (k, H) =>
              a.at(
                s * 6.98 + (k % 4 < 2 ? r : -r),
                H,
                k % 4 === 1 || k % 4 === 2 ? r : -r,
              )
            for (let k = 0; k < 4; k++)
              face(
                corner(k, y),
                corner(k, y + h),
                corner(k + 1, y + h),
                corner(k + 1, y),
                k % 2 ? c : dark,
              )
            face(...[0, 1, 2, 3].map((k) => corner(k, y + h)), dark)
          }
          if (d % 8 === 0) put('Lamp', d, s * 6.98, 1.464)
        }
        if (water) {
          let x = s * (1 + rnd() * 5),
            r = 0.15 + rnd() * 0.29
          const point = (k) =>
            a.at(x + Math.sin(k * 0.7854) * r, 0.024, Math.cos(k * 0.7854) * r)
          for (let i = 0; i < 7; i++)
            face(
              point(i),
              point(i + 1),
              a.at(x, 0.024),
              a.at(x, 0.024),
              '#559458',
            )
          if (rnd() < 0.41)
            for (let i = 0; i < 7; i++)
              face(
                a.at(x, 0.03),
                point(i).lerp(a.at(x, 0.03), 0.58),
                point(i + 0.44).lerp(a.at(x, 0.435), 0.55),
                point(i + 1).lerp(a.at(x, 0.03), 0.58),
                i % 2 ? '#ff89aa' : '#ffe6db',
              )
        }
      }
      if (d % 80 === 78) batch()
    }
    for (let j = 0; j < 3; j++)
      for (let i = -10; i < 10; i++) {
        let p = (x, y) => frame(-0.963 + y * 0.642).at(x * 0.65, 0.028)
        face(
          p(i, j),
          p(i + 1, j),
          p(i + 1, j + 1),
          p(i, j + 1),
          (i + j) % 2 ? ivory : '#18152a',
        )
      }
    for (let [d, x] of pads) {
      const p = (X, z, y = 0.032) => frame(d + z).at(x + X, y)
      for (let i = -4; i < 4; i++)
        face(p(-1.655, i), p(1.655, i), p(1.655, i + 1), p(-1.655, i + 1), red)
      for (let i of [-3, -0.55, 1.9])
        for (let s of [-1, 1])
          face(
            p(0, i + 0.85, 0.061),
            p(1.48 * s, i, 0.061),
            p(1.48 * s, i + 0.884, 0.061),
            p(0, i + 1.734, 0.061),
            '#ffbc38',
          )
    }
    for (let k = 0; k < 48; k++)
      for (let j = 0; j < 6; j++) {
        let a = frame(515),
          p = (i, r) =>
            a.at(
              Math.cos((i * Math.PI) / 48) * (10.7 + r * 0.379),
              Math.sin((i * Math.PI) / 48) * (10.33 + r * 0.379) - 1.86,
            )
        face(
          p(k, j),
          p(k + 1, j),
          p(k + 1, j + 1),
          p(k, j + 1),
          ['#8450bd', '#4672db', '#43cacb', '#ffe254', '#ff8729', red][j],
        )
      }
    batch()
  }
  function landscape() {
    for (let d of [17.5, 189, 1168, 1551]) put('Torii', d, 0)
    for (let [d, x] of [
      [42, 31],
      [158, -29],
      [306, 46],
      [627, -38],
      [859, 26],
      [1240, -22],
      [1500, 26],
    ]) {
      put('Rock', d, x, -2.83, 2.82)
      put('Pagoda', d, x, -2.38, 1.21, 0.366)
    }
    for (let d = 9; d < L; d += 9)
      for (let s of [-1, 1]) {
        if (
          (d > 287 && d < 565 && (s < 0 || d > 405 || rnd() < 0.72)) ||
          (d > 905 && d < 1160)
        )
          continue
        if (rnd() < 0.17) continue
        let x = s * (10.28 + 5 * rnd()),
          y = -3.67 + rnd() * 2.83,
          size = 0.7 + rnd() * 0.79
        if (d > 12) put('Rock', d, x, y, size)
        let kind = rnd() < 0.33 ? 'Pine' : 'Sakura',
          rot = rnd() * 6
        if (d > 21 || (s < 0 && d > 12))
          put(kind, d, x, y, size * (d < 55 ? 0.72 : 1), rot)
        if (rnd() < 0.36 && d > 20) put('Rock', d + 3, x * 2.5, y - 4, 2.35)
      }
    for (let d of [342, 354, 397]) {
      put('Rock', d, 12, -2, 1.46)
      put('Sakura', d, 11, -1.4, 1.156)
    }
    // Support the landing deck with tapered columns.
    for (let side of [-1, 1]) {
      put('Rock', 551, side * 3, -1.12, 1.19)
      put('Rock', 580, side * 3, -1.1, 1.61)
    }
    for (let d of [244, 395, 602, 846, 1280, 1518]) put('Koi', d, 8)
    for (let d = 110; d < 1590; d += 16) {
      const t = bend(d)
      if (
        (Math.abs(t) > 0.149 || (d >= 300 && d < 450)) &&
        !airborne(d) &&
        (d < 910 || d > 1160)
      )
        put('Turn', d, t > 0 ? -7.56 : 7.56, 1.07, 1, t > 0 ? 0 : Math.PI)
    }
    placeGifts()
  }
  function placeGifts() {
    for (let o of parcels) {
      o.mesh = onCourseModel('Gift')
      scene.add(o.mesh)
      o.a = frame(o.d)
      gifts.push(o)
    }
  }
  function updateWorld(d, t, clock, sweep = false) {
    if(!sweep)valley?.previewRex?.(null,t)
    if (island || danang) valley.scenery(d,t,clock,sweep,dino?camera.position:null)
    if(dinoBatches.length)updateDinoBatches(dinoBatches,d,gap,sweep,valley.sites,camera.position)
    if (!island && !danang && !egypt) animateObstacles(d,t,clock)
    for (let { mesh, objects, end } of groups) {
      let n = 0
      for (let obj of objects) {
        let dist = gap(obj.d - d)
        if (
          (dist >= (sweep ? -90 : egypt ? -36 : -16) &&
            dist < (sweep ? end + 20 : end)) ||
          (valley &&
            valley.sites.some((s) => s.live && Math.abs(gap(s.d - obj.d)) < 58))
        )mesh.setMatrixAt(n++,obj.m)
      }
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = true
    }
    for (let o of gifts) {
      let z = gap(o.d - d)
      o.mesh.visible = z < 142 && z > -9 && clock >= o.ready
      if (o.mesh.visible) {
        o.mesh.position.copy(o.a.at(o.x, 1 + 0.146 * Math.sin(4 * t + o.x)))
        o.mesh.rotation.y = t * 2
      }
    }
  }

  if (danang) {
    const landscape = buildDanang({ scene, frame, gap, L, pads, face, batch, TAKEOFF, LANDING, texture, rnd, blender })
    valley = createDanangEvents({ scene, frame, gap, L })
    const animateEvents = valley.scenery
    valley.scenery = (d, t, clock, sweep) => {
      landscape(d, t, sweep)
      animateEvents.call(valley, d, t, clock)
    }
    placeGifts()
  } else if (island) {
    valley = buildIslands({
      scene,
      frame,
      gap,
      bend,
      L,
      pads,
      face,
      batch,
      model:onCourseModel,
      krakenArt: pirateArt ? await pirateArt : null,
      dinoModels,
      put,
      rnd,
      dino,
      TAKEOFF,
      LANDING,
      texture,
    })
    placeGifts()
  } else if (egypt) {
    valley = buildEgypt({
      scene,
      frame,
      gap,
      bend,
      L,
      pads,
      face,
      batch,
      model,
      put,
      rnd,
    })
    placeGifts()
  } else {
    gate()
    road()
    await rest()
    landscape()
    obstacles()
    waterfalls()
  }
  instances()
  await rest()
  const sky = createSky(egypt, danang ? danangSky() : island ? islandSky(dino) : null)
  scene.add(sky)
  const circuit = Array.from({ length: L / 5 + 1 }, (_, i) => frame(i * 5).p)
  return {
    root: scene,
    fog,
    courseId,
    blenderArt: !blender ? 0 : hasDanangV4Trees(blender) && hasDanangV4Boats(blender) ? 4 : 3,
    danangSeaArt: hasDanangV4Boats(blender),
    dinoArtCount: dinoModels ? Object.values(dinoPackNames).filter(pack=>pack.every(name=>dinoModels.has(name))).length : 0,
    egypt,
    L,
    wrap,
    gap,
    frame,
    bend,
    pads,
    parcels,
    TAKEOFF,
    LANDING,
    airborne,
    altitude,
    bells,
    fans,
    bellAngle,
    bellHit,
    valley,
    updateWorld,
    sky,
    circuit,
  }
}
