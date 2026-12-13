// Đà Nẵng: distance is measured along the circuit. A group only changes its
// event pattern after everyone has cleared the approach, never mid-dodge.
import * as T from 'three'
import { note } from './audio.js'

const { sin, cos, PI, abs } = Math
const { clamp, smoothstep } = T.MathUtils
const teal = 0x2affc3,
  gold = 0xffbe33,
  red = 0xef3826,
  cream = 0xfff6d8
const obstacles = [
  { d: 240, x: -1.4 },
  { d: 650 },
  { d: 1120, x: 1.4 },
  { d: 1260 },
  { d: 1610 },
]
const basketX = (d, t) => 4.85 * sin(t * 1.56 + d)
const markerX = (o, t) => o.x ?? basketX(o.d, t)
const radius = (o) => (o.x == null ? 2.06 : 2.65)
const safeX = (s) => -s.side * 4.05
const gateX = (s) => s.side * 3.25
const jetOn = (s, t) => s.live && t >= s.start + 0.78
const windStrength = (z) => 1 - smoothstep(abs(z), 6, 21)
const free = (r) => !r.finish && !r.fall && !r.stun && !r.fx

// Bake primitive colours and a little top light into a single low-poly mesh.
// No new texture loads, models, scene lights or per-piece draw calls.
function prop(paint) {
  const positions = [],
    colors = []
  const c = new T.Color()
  function add(geo, col, x, y, z, rx = 0, ry = 0, rz = 0) {
    geo.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z)
    const { position: p, normal: n } = geo.attributes
    c.setHex(col)
    const count = geo.index?.count ?? p.count
    for (let i = 0; i < count; i++) {
      const j = geo.index ? geo.index.getX(i) : i
      const k = 0.81 + 0.15 * n.getY(j) + 0.09 * n.getZ(j) - 0.06 * n.getX(j)
      positions.push(p.getX(j), p.getY(j), p.getZ(j))
      colors.push(c.r * k, c.g * k, c.b * k)
    }
    geo.dispose()
  }
  const box = (w, h, depth, ...args) =>
    add(new T.BoxGeometry(w, h, depth), ...args)
  const tube = (rt, rb, h, ...args) =>
    add(new T.CylinderGeometry(rt, rb, h, 16), ...args)
  const hoop = (r, w, ...args) => add(new T.TorusGeometry(r, w, 5, 28), ...args)
  paint({ add, box, tube, hoop })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  )
}

function barrier() {
  return prop(({ box, tube }) => {
    for (const side of [-1, 1]) {
      box(0.68, 0.2, 1.1, 0x282745, side * 1.44, 0.13, 0)
      box(0.2, 1.54, 0.26, 0x3f455a, side * 1.44, 0.86, 0)
      tube(0.12, 0.16, 0.27, gold, side * 1.44, 1.75, 0)
      const x = side * 1.82
      box(0.62, 0.1, 0.62, 0x202444, x, 0.08, 0.78)
      tube(0.06, 0.29, 0.92, 0xff540d, x, 0.57, 0.78)
      tube(0.14, 0.19, 0.18, cream, x, 0.62, 0.78)
    }
    for (const y of [0.61, 1.29]) {
      box(3.92, 0.52, 0.1, cream, 0, y, 0.18)
      for (let n = -2; n <= 2; n++)
        box(0.32, 0.5, 0.13, red, n * 0.75, y, 0.19, 0, 0, -0.52)
    }
  })
}

function coracle() {
  return prop(({ add, box, tube, hoop }) => {
    // Bamboo rings, blue tarred bilge, woven staves, a paddle and a life ring.
    tube(1.16, 0.69, 0.52, 0x176297, 0, 0.32, 0)
    tube(1.35, 1.16, 0.63, 0xce7430, 0, 0.89, 0)
    tube(1.22, 1.22, 0.02, 0x663725, 0, 1.21, 0)
    for (let i = 0; i < 28; i++) {
      const a = (i * PI) / 14
      box(
        0.095,
        0.66,
        0.047,
        i % 2 ? 0xffbb55 : 0x85342a,
        sin(a) * 1.255,
        0.89,
        cos(a) * 1.255,
        0.29,
        a,
      )
    }
    for (const [r, h, color] of [
      [1.17, 0.59, 0xffb12e],
      [1.26, 0.88, 0xffd470],
      [1.33, 1.21, 0xffd470],
    ])
      hoop(r, h === 1.21 ? 0.094 : 0.04, color, 0, h, 0, PI / 2)
    hoop(0.32, 0.109, 0xff441d, 0, 0.91, 1.34)
    for (let i = 0; i < 4; i++)
      add(
        new T.TorusGeometry(0.32, 0.112, 5, 4, 0.42),
        cream,
        0,
        0.91,
        1.34,
        0,
        0,
        (i * PI) / 2 - 0.21,
      )
    box(2.52, 0.13, 0.36, 0xed9744, 0, 1.32, 0)
    box(0.11, 1.9, 0.11, 0x7f3827, -0.32, 1.51, -0.32, 0, 0, 0.86)
    box(0.32, 0.69, 0.11, gold, -1.09, 2.17, -0.32, 0, 0, 0.86)
  })
}

function arch() {
  return prop(({ box, hoop, add }) => {
    for (const s of [-1, 1]) {
      const x = 2.26 * s
      box(0.26, 3.25, 0.26, 0x1b596a, x, 1.64, 0)
      box(0.084, 3.15, 0.29, teal, x, 1.62, 0)
      // Two festival lanterns on the posts, with brass caps and tassels.
      add(
        new T.SphereGeometry(0.35, 10, 6).scale(1, 1.2, 1),
        red,
        x,
        2.92,
        0.23,
      )
      for (const q of [-1, 1])
        box(0.37, 0.1, 0.29, gold, x, 2.92 + q * 0.4, 0.23)
      box(0.08, 0.5, 0.08, gold, x, 2.31, 0.23)
    }
    add(new T.TorusGeometry(2.26, 0.155, 6, 24, PI), gold, 0, 3.21, 0)
    add(new T.TorusGeometry(2.04, 0.07, 6, 24, PI), teal, 0, 3.21, 0)
    const star = new T.Shape()
    for (let k = 0; k < 10; k++) {
      const a = (k * PI) / 5,
        r = k % 2 ? 0.39 : 0.87
      star[k ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r)
    }
    hoop(0.94, 0.05, cream, 0, 5.28, 0.22)
    add(new T.ShapeGeometry(star), 0xffed56, 0, 5.28, 0.24)
  })
}

// Local coordinates use -Z in the running direction. Keep the visual entry
// gate, safe lane and collision corridor aligned rather than guessing on X/Z.
function laneMark(danger = false) {
  return prop(({ box }) => {
    const w = danger ? 8 : 4.05
    box(w, 0.023, 6, danger ? 0xbd2333 : 0x00625d, 0, 0.095, 0)
    for (const s of [-1, 1]) {
      box(
        0.11,
        0.02,
        6.03,
        danger ? 0xff7a29 : teal,
        s * (w * 0.5 - 0.065),
        0.123,
        0,
      )
      if (danger) {
        for (const x of [-1.99, 1.99])
          box(0.42, 0.03, 3.46, cream, x, 0.13, 0, 0, s * 0.76)
      } else {
        for (const z of [-1.8, 0, 1.8])
          box(2.02, 0.034, 0.52, teal, 0.85 * s, 0.13, z, 0, -s * 0.47)
      }
    }
  })
}

// Reuse one instanced batch per effect, including on the post-race replay.
function particles(root, count) {
  const batch = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
    count,
  )
  batch.frustumCulled = false
  root.add(batch)
  const p = new T.Object3D(),
    color = new T.Color()
  const put = (x, y, z, sx, sy, sz, angle, col) => {
    p.position.set(x, y, z)
    p.scale.set(sx, sy, sz)
    p.rotation.z = angle
    p.updateMatrix()
    batch.setMatrixAt(batch.count, p.matrix)
    batch.setColorAt(batch.count++, color.setHex(col))
  }
  return (paint) => {
    batch.count = 0
    paint(put)
    batch.visible = batch.count > 0
    if (batch.visible)
      batch.instanceMatrix.needsUpdate = batch.instanceColor.needsUpdate = true
  }
}

function dragonShow(site, frame) {
  const root = site.root,
    danger = laneMark(true),
    safe = laneMark()
  root.add(danger, safe)
  const draw = particles(root, 100)
  const mouth = frame(449)
    .at(-8, 6.5)
    .sub(site.base.p)
    .applyQuaternion(site.base.q.clone().invert())
  return (t) => {
    const water = site.side === 1
    const colors = water
      ? [0x26cfff, 0x9dfaff, 0xffffff]
      : [0xff4a09, 0xff9b08, 0xffef79]
    const x = 2.58 * site.side
    danger.position.x = x
    safe.position.x = safeX(site)
    danger.visible = safe.visible = site.live
    // The flyover can preview the effect without arming any collisions.
    const progress = site.live ? smoothstep(t - site.start, 0.3, 0.78) : 1
    draw((put) => {
      for (let i = 0; i < 56; i++) {
        const a = i * 2.4,
          u = ((i * 0.618 + t * 1.64) % 1) * progress
        const offset = 0.18 + u * (0.41 + (i % 4) * 0.29)
        const r = (0.29 + u * 0.68) * (i % 4 === 0 ? 0.43 : 1)
        put(
          mouth.x * (1 - u) + x * u + cos(a) * offset,
          mouth.y * (1 - u) +
            0.69 * u +
            (water ? 6.3 : 3.9) * u * (1 - u) +
            sin(a) * offset,
          mouth.z * (1 - u) + 0.48 * cos(3 * a) * offset,
          r,
          r,
          r * 1.47,
          a,
          colors[i % 3],
        )
      }
      if (progress < 1) return
      for (let i = 0; i < 42; i++) {
        const u = (i * 0.739 + t * 1.54) % 1,
          a = i * 2.4
        const r = 0.4 * (1 - u * 0.77)
        put(
          x + 3.88 * cos(a) * u,
          0.45 + sin(u * PI) * (1.3 + (i % 5) * 0.54),
          2.7 * sin(a) * u,
          r,
          r * 2.7,
          r,
          -cos(a) * 0.63,
          colors[i % 3],
        )
      }
    })
  }
}

function crosswind(site) {
  const draw = particles(site.root, 54)
  // Stripe the moving windsocks so they also read against the sea and sky.
  const sock = prop(({ tube }) => {
    for (let i = 0; i < 6; i++) {
      const r = 0.54 - i * 0.059
      tube(
        r - 0.059,
        r,
        0.55,
        i % 2 ? cream : red,
        i * 0.55 + 0.27,
        0,
        0,
        0,
        0,
        -PI / 2,
      )
    }
  })
  const mast = prop(({ tube }) => tube(0.055, 0.095, 4.6, 0x244765, 0, 2.3, 0))
  const flags = [-1, 1].map((s) => {
    const pole = mast.clone(),
      flag = sock.clone()
    site.root.add(pole, flag)
    pole.position.set(s * 6.59, 0, 0)
    flag.position.copy(pole.position)
    flag.position.y = 4.54
    return flag
  })
  return (t) => {
    flags.forEach((flag, i) => {
      flag.rotation.z = (site.side > 0 ? 0 : PI) + 0.09 * sin(t * 5 + i)
    })
    draw((put) => {
      for (let i = 0; i < 54; i++) {
        const u = (i * 0.618 + t * 0.82) % 1,
          x = (u * 2 - 1) * 8
        const y = 0.64 + 0.49 * (i % 6) + 0.3 * sin(i + x * 0.49),
          z = 18 * sin(i * 2.41)
        put(
          x * site.side,
          y,
          z,
          (i % 3 ? 1.18 : 0.37) * sin(u * PI),
          0.054,
          0.07,
          0.15 * site.side * cos(i + x * 0.49),
          i % 3 ? 0xe8ffff : 0xffd852,
        )
      }
    })
  }
}

function fireworks(site) {
  const gate = arch(),
    mark = laneMark()
  site.root.add(gate, mark)
  const draw = particles(site.root, 240)
  const colors = [0xff4284, 0xffda45, 0x34ffff, 0xff8c2b]
  return (t) => {
    gate.position.x = mark.position.x = gateX(site)
    draw((put) => {
      for (let k = 0; k < 5; k++) {
        const reward = k === 4
        const u = reward ? (t - site.throwAt) / 1.55 : (t * 0.49 + k * 0.63) % 1
        if (u < 0 || u > 1) continue
        const x = reward ? 0 : (k % 2 ? 1 : -1) * (12 + k * 3)
        const y = reward ? 8 : 14 + (k % 3) * 4,
          z = reward ? -23 : -29 - k * 9
        const radius = (reward ? 12 : 9) * (1 - (1 - u) ** 3)
        for (let j = 0; j < 24; j++) {
          const a = (j * PI) / 12,
            r = radius * (j % 2 ? 1 : 0.67)
          for (let tail = 0; tail < 2; tail++) {
            const b = r * (1 - tail * 0.18),
              w = (1 - u) * (tail ? 0.13 : 0.31)
            put(
              x + cos(a) * b,
              y + sin(a) * b - u * u * 4,
              z + sin(3 * a) * 1.56,
              w,
              w * 3.5,
              w,
              a - PI / 2,
              tail ? cream : colors[reward ? j % 4 : k],
            )
          }
        }
      }
    })
  }
}

export function createDanangEvents({ scene, frame, gap, L }) {
  function place(d) {
    const root = new T.Group(),
      base = frame(d)
    root.position.copy(base.p)
    root.quaternion.copy(base.q)
    root.visible = false
    scene.add(root)
    return { d, root, base }
  }
  const dragon = place(440),
    wind = place(770),
    festival = place(1420)
  const sites = [dragon, wind, festival]
  dragon.paint = dragonShow(dragon, frame)
  wind.paint = crosswind(wind)
  festival.paint = fireworks(festival)
  const boat = coracle(),
    fence = barrier()
  const list = obstacles.map((o) => {
    const item = place(o.d),
      moving = o.x == null
    const obj = (moving ? boat : fence).clone()
    const shadow = new T.Mesh(
      new T.CircleGeometry(moving ? 1.43 : 1.95, 24),
      new T.MeshBasicMaterial({
        color: 0x2b1634,
        transparent: true,
        opacity: 0.47,
        depthWrite: false,
      }),
    )
    shadow.rotation.x = -PI / 2
    shadow.position.y = 0.064
    if (!moving) shadow.scale.y = 0.46
    item.root.add(obj, shadow)
    item.paint = (t) => {
      obj.position.x = shadow.position.x = markerX(o, t)
      if (moving) {
        obj.rotation.z = sin(4.8 * t + o.d) * 0.16
        obj.rotation.y = cos(t * 2.1 + o.d) * 0.41
        obj.position.y = 0.1 * abs(sin(4.8 * t + o.d))
      }
    }
    return item
  })
  const all = [...list, ...sites]
  const prizes = new Map(),
    recovery = new Map()
  let last, earned
  const valley = {
    sites,
    tick,
    direct,
    reset,
    scenery,
    lane,
    stoneHit,
    update() {}, // updateWorld supplies both the camera distance and replay clock.
    takeFestivalBoost() {
      const result = earned
      earned = false
      return result
    },
  }
  function reset() {
    last = 0
    earned = false
    prizes.clear()
    recovery.clear()
    valley.hitLabel = ''
    for (const s of sites) {
      // start/side/throwAt/live are also the fields recorded by replay.js.
      Object.assign(s, {
        live: false,
        start: Infinity,
        side: -1,
        throwAt: Infinity,
        warned: false,
      })
    }
    for (const o of all) o.root.visible = false
  }

  function tick(racers, t) {
    const dt = clamp(t - last, 0, 0.05)
    last = t
    earned = false
    for (const s of sites) {
      // Lock a single shared pattern for riders approaching in a pack.
      const rider = racers.find(
        (r) => !r.finish && abs(gap(s.d - r.d) - 36) <= 60,
      )
      if (rider && !s.live) {
        const lap = Math.floor(rider.d / L)
        s.start = t
        s.side = lap % 2 ? 1 : -1
        s.throwAt = Infinity
      }
      s.live = !!rider
      const me = racers[0]
      const warn = me && !me.finish && abs(gap(s.d - me.d) - 43) < 40
      if (warn && !s.warned) {
        note(
          s === festival ? 587 : 370,
          0.23,
          0.17,
          0,
          'sine',
          s === festival ? 880 : 494,
        )
        note(s === festival ? 880 : 494, 0.22, 0.12, 0.14, 'sine')
      }
      s.warned = warn
    }
    for (const r of racers) {
      if (!free(r)) continue
      const force = windStrength(gap(wind.d - r.d))
      if (force && r.safe <= t)
        r.x += wind.side * 5.8 * dt * force * clamp(r.v / 22, 0, 1)
      const lap = Math.floor(r.d / L)
      if (
        abs(gap(festival.d - r.d)) <= 2.9 &&
        abs(r.x - gateX(festival)) < 2.05 &&
        prizes.get(r.i)?.lap !== lap
      ) {
        prizes.set(r.i, { lap, until: t + 1.65 })
        if (!r.i) {
          earned = true
          festival.throwAt = t
          for (const [i, f] of [587, 740, 880, 1175].entries())
            note(f, 0.26, 0.16, i * 0.073, 'sine')
        }
      }
      const win = prizes.get(r.i)
      if (r.i && win?.until > t && !(r.slow > 0))
        r.v = Math.max(r.v, Math.min(70, r.v + dt * 81))
    }
  }

  function stoneHit(r, t) {
    if (r.safe > t || recovery.get(r.i) > t || !free(r)) return false
    let label = ''
    if (
      jetOn(dragon, t) &&
      abs(gap(dragon.d - r.d)) <= 3 &&
      r.x * dragon.side > -1.42
    ) {
      label = dragon.side === 1 ? 'RỒNG PHUN NƯỚC' : 'RỒNG PHUN LỬA'
    }
    for (const o of obstacles) {
      if (abs(gap(o.d - r.d)) <= 1.72 && abs(r.x - markerX(o, t)) < radius(o))
        label = o.x == null ? 'VA THUYỀN THÚNG' : 'VA RÀO CHẮN'
    }
    // At the stunned pace (4 m/s) one hit must carry a rider beyond
    // the whole six-metre spray zone before another impact is possible.
    if (label) recovery.set(r.i, t + 1.8)
    if (label && !r.i) valley.hitLabel = label
    return !!label
  }

  function lane(r, desired, t) {
    const z = gap(dragon.d - r.d)
    if (dragon.live && z >= -4 && z < 65) return safeX(dragon)
    if (abs(gap(wind.d - r.d) - 9) < 29) return desired * 0.37 - 2 * wind.side
    if (festival.live && abs(gap(festival.d - r.d) - 23) < 26 && r.i % 3)
      return gateX(festival)
    for (const o of obstacles) {
      const dz = gap(o.d - r.d)
      if (dz < -2 || dz > 43 || !(r.i % 4)) continue
      const x = markerX(o, t + dz / Math.max(10, r.v))
      if (abs(x - desired) < radius(o) + 0.75 || abs(x - r.x) < radius(o))
        return x > 0 ? -4.1 : 4.1
    }
    return desired
  }

  function direct([r]) {
    const warning = document.getElementById('warning')
    document.getElementById('cast').hidden = true
    let text = ''
    const ahead = (s, from, to) => {
      const z = gap(s.d - r.d)
      return z < from && z > to
    }
    if (ahead(dragon, 92, 3))
      text =
        dragon.side < 0
          ? 'RỒNG PHUN LỬA  •  NÉ PHẢI ▶'
          : '◀ NÉ TRÁI  •  RỒNG PHUN NƯỚC'
    else if (ahead(wind, 72, -19))
      text =
        wind.side < 0 ? 'GIÓ BIỂN  •  GHÌ PHẢI ▶' : '◀ GHÌ TRÁI  •  GIÓ BIỂN'
    else if (ahead(festival, 83, 3))
      text =
        festival.side < 0
          ? '◀ CỔNG PHÁO HOA  •  TĂNG TỐC'
          : 'TĂNG TỐC  •  CỔNG PHÁO HOA ▶'
    warning.hidden = !text
    if (text && text !== warning.textContent) warning.textContent = text
  }

  function scenery(d, _time, clock) {
    for (const o of all) {
      const z = gap(o.d - d)
      o.root.visible =
        z >= -52 && z < 146 && (o !== dragon || dragon.live || !last)
      if (o.root.visible) o.paint(clock)
    }
  }
  reset()
  return valley
}
