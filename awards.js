import * as T from 'three'
import { scene, egypt, courseId, model, rideHeight } from './world.js'
import { note } from './audio.js'
import { celebrate } from './podium.js'
const { sin, cos, PI } = Math
const medals = ['#ffcf48', '#dbf8ff', '#ff9860']
const places = [
  [0, 1.61, 0],
  [-3.66, 1.09, -0.42],
  [3.66, 0.88, -0.42],
]
function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'))
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
function rosette(n, color) {
  return texture(256, 256, (g) => {
    for (const [r, c] of [
      [126, '#19112a'],
      [118, color],
      [102, '#4a2031'],
      [98, '#211a31'],
    ]) {
      g.beginPath()
      g.arc(128, 128, r, 0, 2 * PI)
      g.fillStyle = c
      g.fill()
    }
    g.fillStyle = color
    g.textAlign = 'center'
    g.font = '148px Anton'
    g.fillText(n, 128, 193)
    for (const x of [61, 195]) {
      g.beginPath()
      g.moveTo(x, 110)
      g.lineTo(x + 8, 128)
      g.lineTo(x, 146)
      g.lineTo(x - 8, 128)
      g.fill()
    }
  })
}
function festivalSky() {
  return texture(2048, 1024, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 860)
    for (const [p, c] of [
      [0, '#111438'],
      [0.36, '#332166'],
      [
        0.7,
        ['pirate', 'danang'].includes(courseId)
          ? '#16789a'
          : courseId === 'dino'
            ? '#c44329'
            : egypt
              ? '#d05e40'
              : '#b5396a',
      ],
      [1, '#ffbe50'],
    ])
      sky.addColorStop(p, c)
    g.fillStyle = sky
    g.fillRect(0, 0, 2048, 1024)
    for (let j = 0; j < 620; j++) {
      g.fillStyle = 'rgba(255,244,184,' + (0.24 + Math.random() * 0.69) + ')'
      g.beginPath()
      g.arc(
        Math.random() * 2048,
        Math.random() * 780,
        Math.random() * 2.1,
        0,
        PI * 2,
      )
      g.fill()
    }
    // Hand-drawn gilded cloud banks.
    for (let i = 0; i < 32; i++) {
      const x = 1024 + 1080 * sin(i * 1.49),
        y = 450 + 252 * sin(i * 12.26) + i * 8
      g.fillStyle = '#ffb66629'
      for (let j = 0; j < 3; j++) {
        g.beginPath()
        g.roundRect(x - 125 + j * 53, y + j * 11, 174 + sin(i * 4) * 130, 11, 5)
        g.fill()
      }
    }
  })
}
function particles(stage) {
  const colors = ['#ffda52', '#fffcda', '#f94e62', '#62d9ff', '#ff9acf']
  const paper = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    240,
  )
  const sparks = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    5 * 74 * 7,
  )
  const dummy = new T.Object3D(),
    v = new T.Color()
  for (let i = 0; i < paper.count; i++)
    paper.setColorAt(i, v.set(colors[i % 5]))
  for (let i = 0; i < sparks.count; i++)
    sparks.setColorAt(
      i,
      v
        .set(i % 7 === 0 ? '#fffcc3' : colors[Math.floor(i / 518)])
        .multiplyScalar(1 - (i % 7) * 0.15),
    )
  paper.frustumCulled = sparks.frustumCulled = false
  stage.add(paper, sparks)
  let prev = 0
  return (t) => {
    for (let i = 0; i < paper.count; i++) {
      dummy.position.set(
        7.9 * sin(i * 15.77) + 0.63 * sin(t * 2 + i),
        9 - ((i * 18.75 + t * (1.17 + 0.37 * sin(i))) % 10),
        3.1 * Math.cos(i * 3.43),
      )
      dummy.scale.set(0.055, 0.126, 0.1)
      dummy.rotation.set(t * 4 + i, i * 46 + t * 2.3, i + t * 3)
      dummy.updateMatrix()
      paper.setMatrixAt(i, dummy.matrix)
    }
    for (let j = 0; j < 5; j++) {
      const age = (t + 0.36 + j * 0.57) % 2.85,
        side = j % 2 === 0 ? -1 : 1
      const x = side * [7, 7.4, 4.7, 5, 1.7][j],
        y = [6.35, 6.9, 5.2, 5.5, 7][j]
      if (age < t - prev && prev > 0) note(103, 0.39, 0.16, 0, 'sine', 29)
      for (let k = 0; k < 74; k++) {
        const a = 2.4 * k,
          dx = sin(a),
          dy = cos(a),
          vel = 1.51 + 0.92 * sin(k * 16.3)
        for (let m = 0; m < 7; m++) {
          const u = Math.max(0.001, age - m * 0.022),
            d = vel * (1 - Math.exp(-2.94 * u))
          const s =
            Math.max(0, 1 - u * 0.69) *
            (1 - m * 0.126) *
            (0.91 + 0.16 * sin(28 * u + k))
          dummy.position.set(
            x + dx * d,
            y + dy * d - u * u * 0.91,
            -7 - j * 0.15,
          )
          dummy.rotation.set(0, 0, -a)
          dummy.scale.set(0.055 * s, 0.183 * s, 0.1)
          dummy.updateMatrix()
          sparks.setMatrixAt(j * 518 + k * 7 + m, dummy.matrix)
        }
      }
    }
    prev = t
    paper.instanceMatrix.needsUpdate = sparks.instanceMatrix.needsUpdate = true
  }
}
export function buildStage(renderer) {
  const stage = new T.Scene(),
    cam = new T.PerspectiveCamera(36, 1, 0.1, 150)
  const tags = [...document.querySelectorAll('#names b')]
  stage.background = festivalSky()
  const drawParticles = particles(stage)
  function put(o, x, y, z, s = 1, angle = 0) {
    o.position.set(x, y, z)
    o.scale.setScalar(s)
    o.rotation.set(0, angle, 0)
    stage.add(o)
    return o
  }
  function disk(x, y, z, r, h, color) {
    return put(
      new T.Mesh(
        new T.CylinderGeometry(r, r, h, 80),
        new T.MeshBasicMaterial({ color }),
      ),
      x,
      y,
      z,
    )
  }
  const gold = '#ffbe42',
    ink = '#211629',
    red =
      ['pirate', 'danang'].includes(courseId)
        ? '#067787'
        : courseId === 'dino'
          ? '#195042'
          : egypt
            ? '#145477'
            : '#bf282d'
  for (const [r, h, c] of [
    [14, -0.14, ink],
    [7, -0.12, red],
    [6.6, -0.11, gold],
    [6.5, -0.1, ink],
    [5.9, -0.09, gold],
    [5.87, -0.08, red],
  ])
    disk(0, h, 0, r, 0.14, c)
  for (const side of [-1, 1]) {
    if (courseId === 'pirate') {
      put(model('Galleon'), side * 11, -2.2, -14, 0.86, -side * 0.7)
      put(model('Coconut'), side * 8.5, -0.5, -5, 0.91)
      put(model('Cask'), side * 6.7, 0.56, -3, 0.52)
    } else if (courseId === 'dino') {
      put(model('Volcano'), side * 19, -4, -31, 0.64)
      put(model('Canopy'), side * 9.5, 0, -8, 0.92)
      put(model('Cycad'), side * 6.1, -0.6, -4, 1.23)
    } else if (courseId === 'danang') {
      const x = side * 9.2, z = -5.7
      const palm = put(new T.Mesh(new T.CylinderGeometry(.13, .24, 3.7, 7),
        new T.MeshBasicMaterial({color:'#8c6653'})), x, 1.6, z)
      palm.rotation.z = side * .13
      for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3
        const canopy = put(new T.Mesh(new T.IcosahedronGeometry(1, 0),
          new T.MeshBasicMaterial({color:j%2?'#508665':'#82ac78'})),
          x + Math.cos(a)*.79, 3.44, z + Math.sin(a)*.79, 1, -a)
        canopy.scale.set(1.3, .21, .35)
      }
      for (let j = 0; j < 5; j++) {
        const col = j % 2 ? '#ffb14d' : '#ffd06f'
        put(new T.Mesh(new T.IcosahedronGeometry(.59, 0), new T.MeshBasicMaterial({color:col})),
          side * (6.5 + j * .79), 1.25 + Math.sin(j * .85) * .65, -8.6)
      }
    } else if (egypt) {
      put(model('Pyramid'), side * 8, -2, -16, 6.8, 0.24)
      put(model('Obelisk'), side * 7.36, 0, -3.5, 0.53, -side * 0.24)
      put(model('Palm'), side * 10, 0, -6.4, 0.82)
    } else {
      put(model('Pagoda'), side * 10.67, -0.4, -10.37, 0.535, 0.46)
      put(model('Sakura'), side * 8.59, 0, -3.43, 0.78)
      put(model('Sakura'), side * 6, -0.23, -7, 0.63)
    }
    for (let j = 0; j < 3; j++) {
      const x = side * (5.82 + 0.68 * j),
        z = 0.63 - j * 1.98
      const h = 1.32 + 0.43 * j
      disk(x, h * 0.5, z, 0.081, h, ink)
      disk(x, h, z, 0.158, 0.22, gold)
      if (egypt) put(model('Brazier'), x, h - 0.22, z, 0.51)
      else put(model('Lamp'), x, h + 0.7, z, 1.73)
    }
  }
  for (let j = -10; j <= 10; j++) {
    const x = j * 1.04
    disk(x, 0.52, -4, 0.064, 1.19, red)
    if (j % 2 === 0)
      put(
        model(egypt ? 'Brazier' : 'Lamp'),
        x,
        egypt ? 1 : 1.42,
        -4,
        egypt ? 0.326 : 1.23,
      )
  }
  for (let h of [0.36, 1.09])
    put(
      new T.Mesh(
        new T.BoxGeometry(22, 0.097, 0.17),
        new T.MeshBasicMaterial({ color: gold }),
      ),
      0,
      h,
      -4,
    )
  for (const [i, [x, y, z]] of places.entries()) {
    const c = medals[i]
    for (const [r, h, Y, color] of [
      [1.74, y, y * 0.5, ink],
      [1.77, 0.093, 0.08, c],
      [1.71, y - 0.32, y * 0.5, red],
      [1.785, 0.127, y - 0.164, c],
      [1.81, 0.098, y - 0.073, ink],
      [1.76, 0.05, y - 0.02, c],
      [1.61, 0.026, y, red],
    ])
      disk(x, Y, z, r, h, color)
    const plate = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({ map: rosette(i + 1, c), transparent: true }),
    )
    put(plate, x, y * 0.61, z + 1.83, i ? 0.72 : 0.87)
    for (let j = -3; j <= 3; j++) {
      if (j === 0) continue
      const a = 0.309 * j
      put(
        new T.Mesh(
          new T.OctahedronGeometry(0.088),
          new T.MeshBasicMaterial({ color: c }),
        ),
        x + sin(a) * 1.76,
        y * 0.53,
        z + cos(a) * 1.76,
      ).scale.y = 1.58
    }
  }
  const cup = put(model('ChampionsCup'), 1.19, 1.62, 0.74, 0.675)
  let winners = []
  function enter(order) {
    winners = order
    order.forEach((r, j) => {
      const [x, y, z] = places[j]
      tags[j].textContent = r.name
      tags[j].style.background = medals[j]
      r.root.visible = r.shadow.visible = true
      r.stars.visible = false
      put(
        r.root,
        x - (j === 0 ? 0.29 : 0),
        y,
        z,
        [0, 7].includes(r.kind) ? 0.804 : 0.93,
      )
    })
  }
  function exit() {
    for (const r of winners) {
      scene.add(r.root)
      r.root.scale.setScalar(1)
      r.pilot.rotation.set(0, 0, 0)
      r.gesture()
    }
    winners = []
  }
  function draw(t) {
    cam.aspect = innerWidth / innerHeight
    const zoom = Math.exp(-t * 2.06)
    cam.position.set(
      -1.41 * zoom + 0.43 * sin(0.73 * t),
      4.29 + 0.92 * zoom,
      13.4 + 1.42 * zoom,
    )
    cam.lookAt(0, 2.53, 0)
    cam.fov =
      (2 * Math.atan(Math.max(8.99, 13.52 / cam.aspect) / 26.8) * 180) / PI
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    winners.forEach((r, j) => {
      celebrate(r, t + j * 1.16, j, cam.position, rideHeight[r.kind])
      const [x, , z] = places[j],
        v = new T.Vector3(x, 0.079, z + 1.92).project(cam)
      tags[j].style.left = (v.x + 1) * 50 + '%'
      tags[j].style.top = (1 - v.y) * 50 + '%'
    })
    cup.rotation.y = 0.59 * sin(t * 2.3)
    drawParticles(t)
    renderer.render(stage, cam)
  }
  return { enter, exit, draw }
}
