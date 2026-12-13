import * as T from 'three'
import { note } from './audio.js'
const V = T.Vector3,
  { sin, cos, PI } = Math
const { smoothstep: step, clamp, lerp } = T.MathUtils
const up = new V(0, 1, 0)
function mesh(parent, geometry, color, opacity = 1) {
  const m = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
      side: T.DoubleSide,
    }),
  )
  parent.add(m)
  return m
}
function ring(root, r, w, col) {
  const m = mesh(root, new T.RingGeometry(r - w, r, 40), col, 0.89)
  m.rotation.x = -PI / 2
  m.position.y = 0.088
  return m
}
function baseGroup(s, scene) {
  const root = new T.Group()
  root.position.copy(s.base.p)
  root.quaternion.copy(s.base.q)
  scene.add(root)
  return root
}
// A single continuous skin and one instanced draw for both sucker rows.
// The strike follows the original six control points and timing, independent of art.
function arm(root, index, sculpt) {
  const main = index === 0,
    count = sculpt ? 28 : 21,
    palette = sculpt
      ? [
          0x43216d, 0x8b245c, 0xdb356b, 0xff6687, 0xff9390, 0xff708c,
          0xe33471, 0x922256, 0x462575, 0x5734a4, 0x217bb0, 0x4be7e3,
          0x3284c9, 0x6658bf, 0x493396, 0x2a195e,
        ]
      : [
          0xaa2768, 0xe84484, 0xff6790, 0xff8b94, 0xf44f77, 0xb22969,
          0x831666, 0x691953, 0x931853, 0xb3265d,
        ],
    radial = palette.length,
    geo = new T.BufferGeometry(),
    colors = [],
    indices = [],
    angles = [],
    radius = [],
    first = sculpt ? 3 : 2,
    second = sculpt ? 5 : 3
  for (let i = 0; i <= count; i++) {
    const u = i / count
    radius.push((main ? 1.41 : 1.06) * (0.064 + Math.pow(1 - u, 0.56)))
    for (let j = 0; j < radial; j++) {
      const phase = (2 * PI * j) / radial + (sculpt ? 0.36 * sin(7 * u + index) : 0)
      angles.push(cos(phase), sin(phase))
      const color = new T.Color(palette[j])
      if (sculpt) {
        color.multiplyScalar(0.91 + 0.09 * cos(i * 1.63))
        if (i % 3 === 1 && j === 9) color.set(0x74e6ed)
      }
      colors.push(color.r, color.g, color.b)
      if (i) {
        const a = i * radial + j,
          b = i * radial + ((j + 1) % radial)
        indices.push(a - radial, b - radial, a, b - radial, b, a)
      }
    }
  }
  const end = count * radial
  for (let j = 1; j < radial - 1; j++) indices.push(end, end + j, end + j + 1)
  const pos = new T.Float32BufferAttribute(new Float32Array(colors.length), 3)
  pos.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', pos)
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  const tube = mesh(root, geo, 0xffffff)
  tube.material.vertexColors = true
  const cup = new T.InstancedMesh(
    sculpt?.geometry ?? new T.TorusGeometry(0.21, 0.077, 5, 10),
    sculpt?.material ?? new T.MeshBasicMaterial({ color: 0xffddaf }),
    count * 2,
  )
  cup.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(cup)
  // An encounter may run for a remote AI. Cull at the site, never from
  // stale bind-pose bounds. Both reflected poses fit inside this sphere.
  geo.boundingSphere = cup.boundingSphere = new T.Sphere(new V(0, 5, 0), 29)
  const dummy = new T.Object3D(),
    forward = new V(0, 0, 1),
    normal = new V(),
    a = new V(),
    b = new V(),
    tangent = new V(),
    offset = main ? 0 : index === 1 ? 4 : -10,
    path = Array.from({ length: main ? 6 : 5 }, () => new V()),
    curve = new T.CatmullRomCurve3(path),
    points = Array.from({ length: count + 1 }, () => new V())
  return (s, t, slam) => {
    if (main) {
      path[0].set(12, -4, -2)
      path[1].set(9.4, 7, -4)
      path[2].set(6.4, 13 - 11 * slam, -2)
      path[3].set(2.3, 14 - 13.1 * slam, 0.45)
      path[4].set(-1, 10 - 9.28 * slam, 1.32)
      path[5].set(-1.82, 11.4 - 10.23 * slam, 2.27)
    } else {
      const wave = sin(t * 4 + index)
      path[0].set(11, -5, 0)
      path[1].set(15, 2, 0)
      path[2].set(17 + index, 7, 1)
      path[3].set(16 + index + wave * 2, 11 + index * 0.9, 3)
      path[4].set(14 + index + wave, 9 + index, 4)
    }
    for (let i = 0; i < path.length; i++) {
      path[i].x *= s.side
      path[i].y += 0.38 * sin(t * 5 + i) * (1 - slam)
      path[i].z += offset
    }
    for (let i = 0; i <= count; i++) curve.getPoint(i / count, points[i])
    cup.count = 0
    for (let i = 0; i <= count; i++) {
      tangent
        .subVectors(points[Math.min(i + 1, count)], points[Math.max(i - 1, 0)])
        .normalize()
      a.crossVectors(forward, tangent).normalize()
      b.crossVectors(tangent, a)
      const p = points[i], r = radius[i]
      for (let j = 0; j < radial; j++) {
        const k = i * radial + j
        normal.copy(a).multiplyScalar(angles[2 * k]).addScaledVector(b, angles[2 * k + 1])
        pos.setXYZ(k, p.x + normal.x * r, p.y + normal.y * r, p.z + normal.z * r)
        if ((j === first || j === second) && i < count) {
          dummy.position.copy(p).addScaledVector(normal, r)
          dummy.quaternion.setFromUnitVectors(forward, normal)
          dummy.scale.setScalar(r)
          dummy.updateMatrix()
          cup.setMatrixAt(cup.count++, dummy.matrix)
        }
      }
    }
    cup.instanceMatrix.needsUpdate = pos.needsUpdate = true
  }
}
export function kraken(s, model, scene, art) {
  const root = baseGroup(s, scene),
    monster = new T.Group(),
    mantle = art ? art.mantle.clone(false) : model('Kraken')
  root.add(monster)
  monster.add(mantle)
  const arms = [0, 1, 2].map((i) => arm(monster, i, art?.cup))
  const warning = mesh(root, new T.BoxGeometry(9.32, 0.024, 20), 0xff3019, 0.65)
  const splash = ring(root, 1, 0.16, 0xffeb80)
  const pieces = Array.from({ length: 30 }, (_, i) =>
    mesh(
      root,
      i % 2
        ? new T.OctahedronGeometry(0.51)
        : new T.BoxGeometry(0.39, 0.34, 2.18),
      i % 2 ? 0xabfaff : 0xe08342,
    ),
  )
  const foam = new T.Group()
  scene.add(foam)
  const wake = ring(foam, 1, 0.12, 0xedffff)
  const drops = Array.from({ length: 22 }, (_, i) =>
    mesh(foam, new T.OctahedronGeometry(0.31), i % 2 ? 0xbaffff : 0xffffff),
  )
  return {
    root,
    foam,
    water(position, u) {
      const dt = u - 0.75
      if (dt < 0) return
      foam.visible = true
      foam.position.set(position.x, -4.79, position.z)
      wake.scale.setScalar(1 + dt * 8)
      wake.material.opacity = 1 - step(dt, 0.1, 0.56)
      drops.forEach((m, j) => {
        const phase = dt * (1.63 + (j % 3) * 0.21),
          rad = 0.75 + phase * 3
        m.position.set(
          cos(j * 2.4) * rad,
          Math.max(0, 4 * phase * (1 - phase)) * (1.65 + (j % 5) * 0.6),
          sin(j * 2.4) * rad,
        )
        m.scale.set(1, 2.4, 1).multiplyScalar(Math.max(0, 1.42 - phase * 1.28))
        m.rotation.z = cos(j * 2.4) * (0.47 - phase)
      })
    },
    animate(t, hit) {
      const side = s.side,
        slam = step(hit, -0.43, 0) * (1 - step(hit, 0.23, 0.89))
      monster.position.y =
        -20 * (1 - step(t, 0, 0.49) * (1 - step(t, s.end - 0.78, s.end)))
      mantle.position.set(side * 12, 0.31 * sin(t * 4), -3)
      mantle.rotation.set(0.16 * slam, -side * 0.73, side * 0.16 * slam)
      for (const pose of arms) pose(s, t, slam)
      warning.visible = hit < 0
      warning.position.set(side * 2.34, 0.13, 0)
      warning.material.opacity = 0.5 + 0.18 * sin(t * 23)
      splash.visible = hit >= 0 && hit < 0.44
      splash.position.x = side * 2.3
      splash.scale.setScalar(1 + Math.max(hit, 0) * 20)
      pieces.forEach((o, i) => {
        o.visible = hit >= 0 && hit < 1
        if (o.visible) {
          o.position.set(
            side * 2 + cos(5 * i) * (hit * 10 + 1),
            hit * (12 + (i % 8)) - 23 * hit * hit,
            sin(5 * i) * (hit * 9 + 2),
          )
          o.rotation.set(hit * 7 + i, hit * 4, hit * 6)
          o.scale.setScalar(1 - hit)
        }
      })
    },
  }
}
export const hazards = {
  pirate: [
    ['anchor', 166],
    ['cask', 458],
    ['anchor', 765],
    ['cask', 861],
    ['anchor', 1094],
    ['cask', 1262],
    ['anchor', 1388],
    ['anchor', 1662],
    ['cask', 1723],
  ],
  dino: [
    ['vent', 162, -2],
    ['meteor', 535, 1],
    ['vent', 641, 3],
    ['vent', 758, -1],
    ['meteor', 1025, -2],
    ['vent', 1164, 1],
    ['meteor', 1600, 2],
    ['vent', 1742, -2],
    ['meteor', 1880, 0],
    ['vent', 1994, 3],
  ],
}
export function hazardState([kind, d, x], t) {
  if (kind === 'anchor') {
    const angle = 0.95 * sin(2.11 * t + d)
    return {
      angle,
      x: 6.19 * sin(angle),
      h: 7.4 - 6.19 * cos(angle),
      active: Math.abs(angle) < 0.88,
      r: 1.94,
    }
  }
  if (kind === 'cask')
    return { x: 5.47 * sin(1.84 * t + d), active: true, r: 1.85 }
  const meteor = kind === 'meteor',
    u = (t + d * 0.3) % (meteor ? 3.68 : 3.02)
  return {
    x,
    active: u >= 1.22 && u < (meteor ? 2.34 : 2.54),
    warn: u < 1.22,
    u,
    r: meteor ? 2.22 : 2.31,
  }
}
export function obstacles(env, valley) {
  const { dino, model, scene, frame, gap, dinoModels } = env
  const list = hazards[dino ? 'dino' : 'pirate'].map((data) => {
    const [kind, d] = data
    const root = baseGroup({ base: frame(d) }, scene)
    const shadow = ring(root, 1.49, 0.19, 0xffdb54)
    const marker = mesh(root, new T.CircleGeometry(1.4, 28), 0x322036, 0.52)
    marker.rotation.x = -PI / 2
    marker.position.y = 0.06
    const obj =
      kind === 'vent'
        ? dinoModels?.has('LavaVent') ? model('LavaVent') : mesh(root, new T.ConeGeometry(1.86, 5, 9), 0xff6e14)
        : model({ anchor: 'Anchor', cask: 'Cask', meteor: 'Meteor' }[kind])
    root.add(obj)
    if (kind === 'anchor') {
      const chain = new T.Group()
      chain.position.y = 7.4
      root.add(chain)
      chain.add(obj)
      obj.position.y = -6.19
      for (let i = 0; i < 12; i++) {
        const link = mesh(
          chain,
          new T.TorusGeometry(0.182, 0.057, 5, 9),
          i % 2 ? 0xdd9035 : 0x263251,
        )
        link.position.y = -i * 0.379
        link.scale.y = 1.53
        link.rotation.y = i % 2 ? 0.88 : -0.37
      }
    }
    const fragments = dino
      ? Array.from({ length: 11 }, (_, i) => {
          const size=0.24 + (i % 4) * 0.055
          if(dinoModels?.has('Cinder')){
            const part=model('Cinder')
            part.scale.setScalar(size)
            root.add(part)
            return part
          }
          return mesh(root,new T.OctahedronGeometry(size),[0xff4c16,0xffcc21,0xfff099][i % 3])
        })
      : []
    return { data, kind, d, root, obj, shadow, marker, fragments }
  })
  valley.stoneHit = (r, t) => {
    if (r.safe > t || r.fx?.type === 'launch') return false
    for (const o of list) {
      if (Math.abs(gap(o.d - r.d)) > 2.01) continue
      const h = hazardState(o.data, t)
      if (h.active && Math.abs(h.x - r.x) < h.r) {
        if (!r.i)
          valley.hitLabel = {
            anchor: 'TRÚNG MỎ NEO',
            cask: 'VA THÙNG GỖ',
            vent: 'DUNG NHAM',
            meteor: 'ĐÁ NÚI LỬA',
          }[o.kind]
        return true
      }
    }
    return false
  }
  const lane = valley.lane
  valley.lane = (r, x, t) => {
    const normal = lane(r, x, t)
    if (normal !== x) return normal
    for (const o of list) {
      const z = gap(o.d - r.d)
      if (z > 0 && z < 39 && (Math.floor(t / 4) + r.i) % 3) {
        const h = hazardState(o.data, t + z / Math.max(10, r.v))
        if (h.active && Math.abs(h.x - x) < h.r + 0.56)
          return h.x > 0 ? -4.3 : 4.3
      }
    }
    return x
  }
  function animate(t,d) {
    for (const { root, kind, data, obj, shadow, marker, fragments } of list) {
      root.visible = Math.abs(gap(data[1] - d)) < 136
      if (!root.visible) continue
      const { x, angle, u, active, warn } = hazardState(data, t)
      shadow.position.x = marker.position.x = x
      if (kind === 'anchor') obj.parent.rotation.z = angle
      if (kind === 'cask') {
        obj.position.set(x, 1.31, 0)
        obj.rotation.set(PI / 2, 0, -x / 1.32, 'ZXY')
      }
      if (!dino) continue
      marker.material.color.set(active ? 0xffec36 : warn ? 0xff2b0d : 0x311531)
      marker.material.opacity = warn ? 0.59 + 0.32 * sin(t * 20) : 0.69
      shadow.material.color.set(warn ? 0xffb722 : active ? 0xff6322 : 0x65172a)
      shadow.scale.setScalar(warn ? 1.87 - u * 0.49 : 1.23)
      marker.scale.setScalar(1.35)
      obj.visible = kind === 'meteor' ? warn || active : active
      if (kind === 'meteor') {
        obj.position.set(x, 1.28 + Math.max(0, 1.22 - u) ** 2 * 23, 0)
        obj.rotation.set(t, 0, t * 2)
        obj.scale.setScalar(1 - step(u, 2.02, 2.34))
      } else {
        const h = 0.69 + 0.27 * sin(t * 18)
        obj.position.set(x, h * 2.3, 0)
        obj.scale.y = h
      }
      fragments.forEach((m, j) => {
        m.visible = active
        const f = (t * 1.63 + j * 0.238) % 1
        m.position.set(
          x + cos(j * 2.4) * f * 2,
          (kind === 'meteor' ? 3 : 6) * sin(f * PI),
          sin(j * 2.4) * f * 2,
        )
        m.rotation.set(j, t * 4, j + t)
      })
    }
  }
  animate.hide = () => { for(const {root} of list)root.visible=false }
  return animate
}
// Both the chase and the start cinematic use the same five authored pivots.
function makeRex(model,scene){
  const root=new T.Group(),
    body=model('RexTorso'),head=model('RexHead'),jaw=model('RexJaw'),tail=model('RexTail')
  root.add(body)
  body.add(head,tail)
  head.add(jaw)
  const legs=[-1,1].map(side=>{
    const leg=model('RexLeg')
    root.add(leg)
    leg.position.x=side*1.44
    return leg
  })
  scene.add(root)
  return {root,body,head,jaw,tail,legs}
}

export function dinosaurPreview({model,scene,frame}){
  const {root,body,head,jaw,tail,legs}=makeRex(model,scene)
  root.name='Blender • T-Rex / mở màn'
  root.visible=false
  const shadow=mesh(root,new T.CircleGeometry(1,28),0x2c1222,.36)
  shadow.rotation.x=-PI/2
  shadow.scale.set(2.67,4.2,1)
  shadow.position.y=.034
  return (d,t)=>{
    root.visible=d!==null
    if(d===null)return
    const fr=frame(d)
    root.position.copy(fr.at(0))
    root.quaternion.copy(fr.q)
    root.rotateY(PI)
    const a=clamp((t-2.7)/2.24,0,1)
    body.position.y=4.44+.095*sin(t*4)
    body.rotation.x=.032+.071*sin(a*PI)
    head.position.set(0,2.04,2.54)
    head.rotation.set(.095-.22*sin(a*PI),-.20*sin(a*PI),.045*sin(t*2))
    jaw.rotation.x=.16+.63*sin(a*PI)**2
    tail.position.set(0,.14,-2.18)
    tail.rotation.set(.027,.18*sin(a*2.4),0)
    legs.forEach((leg,j)=>{
      leg.position.y=4.31
      leg.rotation.x=j===0 ? .22 : -.21
    })
  }
}

// The dinosaur runs from the back of the group. It commits to a lane before lunging.
export function dinosaur({ model, scene, frame, gap }) {
  const sites = [265, 1280].map((d) => ({ base: frame(d), d, rex: true }))
  const {root,body,head,jaw,tail,legs}=makeRex(model,scene)
  const shadow = mesh(root, new T.CircleGeometry(1, 24), 0x2c1222, 0.51)
  shadow.rotation.x = -PI / 2
  shadow.scale.set(2.35, 5, 1)
  shadow.position.y = 0.08
  const zone = mesh(scene, new T.PlaneGeometry(4.8, 15), 0xff3313, 0.57)
  const active = () => sites.find((s) => s.live)
  const valley = {
    sites,
    reset,
    tick,
    update,
    lane,
    direct,
    replayCamera,
    chomped: false,
  }
  function reset() {
    for (const s of sites)
      Object.assign(s, {
        live: false,
        start: Infinity,
        ready: 0,
        bite: Infinity,
        done: false,
        hit: false,
        rx: 0,
        rd: 0,
      })
    root.visible = zone.visible = valley.chomped = false
  }
  function tick(rs, t, announce) {
    let s = active()
    const me = rs[0]
    if (!s) {
      for (const candidate of sites) {
        const group = rs.filter(
          (r) =>
            !r.finish &&
            gap(r.d - candidate.d) >= 0 &&
            gap(r.d - candidate.d) < 45,
        )
        if (!group.length || candidate.ready > t) continue
        const lead = group.reduce((a, b) => (a.d > b.d ? a : b))
        const back = rs
          .filter((r) => !r.finish && r.d <= lead.d && lead.d - r.d < 25)
          .sort((a, b) => a.d - b.d)[0]
        s = candidate
        Object.assign(s, {
          live: true,
          start: t,
          last: t,
          ready: t + 5.9,
          rx: back.x,
          rd: back.d - 24,
          target: back.i,
          bite: Infinity,
          done: false,
          hit: false,
        })
        if (Math.abs(me.d - s.rd) < 74) note(189, 0.88, 0.43, 0, 'sawtooth', 43)
        break
      }
    }
    if (!s) return
    const dt = Math.max(0, t - s.last),
      age = t - s.start
    s.last = t
    const pack = rs
      .filter((r) => !r.finish && r.d - s.rd >= 4 && r.d - s.rd < 66)
      .sort((a, b) => a.d - b.d)
    const rider = pack[0]
    if (!s.done) {
      if (!Number.isFinite(s.bite) && rider) {
        s.target = rider.i
        s.rx = lerp(s.rx, rider.x, 1 - Math.exp(-dt * 4.5))
        if (rider.d - s.rd < 17 && age > 0.61) {
          s.bite = t + 0.89
          s.rx = rider.x
          if (Math.abs(me.d - s.rd) < 46)
            note(97, 0.77, 0.49, 0, 'sawtooth', 294)
        }
      }
      const pace = Number.isFinite(s.bite) ? 58 : 55
      s.rd += dt * pace
      if (rider && rider.d - s.rd < 8) s.rd = rider.d - 8
      if (t >= s.bite) {
        s.done = true
        for (const r of rs) {
          const distance = r.d - s.rd
          if (
            r.finish ||
            r.safe > t ||
            r.stun ||
            r.fx ||
            distance < 3 ||
            distance > 12 ||
            Math.abs(r.x - s.rx) > 2.4
          )
            continue
          r.stun = 1.36
          r.v = 4
          r.safe = t + 1.82
          s.hit = true
          if (!r.i) {
            valley.chomped = true
            valley.hitLabel = 'T-REX VỒ TRÚNG'
            note(175, 0.67, 0.68, 0, 'triangle', 23)
          }
        }
        if (!s.hit && Math.abs(me.d - s.rd) < 45) announce('THOÁT T-REX!', 0.91)
      }
    } else s.rd += dt * 13
    if (
      age > 5.8 ||
      t - s.bite > 1.02 ||
      (!rider && age > 0.3 && !s.done && s.bite === Infinity)
    ) {
      s.live = false
      if (!s.done && me.d - s.rd > 35 && me.d - s.rd < 85)
        announce('CẮT ĐUÔI T-REX!', 0.87)
    }
  }
  function update(t) {
    const s = active()
    root.visible = !!s
    zone.visible = false
    if (!s) return
    const a = frame(s.rd),
      age = t - s.start,
      phase = age * 11.7,
      u = t - s.bite
    const snap = step(u, -0.29, 0.04) * (1 - step(u, 0.04, 0.61))
    root.position.copy(a.at(s.rx))
    root.quaternion.copy(a.q)
    root.rotateY(PI)
    body.position.set(
      0.19 * sin(phase),
      4.44 + 0.24 * cos(phase * 2) - snap * 0.81,
      0,
    )
    body.rotation.set(
      0.05 * sin(phase * 2) + 0.25 * snap,
      0.056 * sin(phase),
      0.043 * cos(phase),
    )
    head.position.set(0, 2.04 + 0.23 * sin(phase), 2.54 + snap * 0.9)
    head.rotation.set(
      0.14 + snap * 0.26 + 0.095 * cos(phase * 2),
      0.137 * sin(phase * 0.55),
      0,
    )
    jaw.rotation.x =
      0.22 +
      0.21 * sin(phase * 0.83) +
      0.63 * step(u, -0.85, -0.37) * (1 - step(u, -0.18, 0.055))
    tail.position.set(0, 0.14, -2.18)
    tail.rotation.set(0.05 * cos(phase), sin(phase) * 0.35, 0)
    legs.forEach((leg, j) => {
      const q = phase + j * PI
      leg.position.y = 4.33 + 0.79 * Math.max(0, cos(q))
      leg.rotation.x = 0.49 * sin(q)
    })
    zone.visible = u >= -0.91 && u < 0
    if (zone.visible) {
      const b = frame(s.rd + 12)
      zone.position.copy(b.at(s.rx, 0.12))
      zone.quaternion.copy(b.q)
      zone.rotateX(-PI / 2)
      zone.material.opacity = 0.44 + 0.23 * sin(t * 24)
    }
  }
  function lane(r, x, t) {
    const s = active()
    return s &&
      s.bite - t < 0.76 &&
      !s.done &&
      Math.abs(r.d - s.rd) < 22 &&
      r.i % 3 !== 0
      ? s.rx > 0
        ? -4
        : 4
      : x
  }
  function sight(cam, s, dist = 24) {
    const a = frame(s.rd)
    cam.position.copy(a.at(s.rx * 0.34 + 4.96, 5.14, dist))
    cam.lookAt(a.at(s.rx * 0.85, 4.12, 4.01))
    cam.fov = 48
    cam.updateProjectionMatrix()
  }
  function direct(rs, cam, inset, t) {
    const s = active(),
      me = rs[0],
      panel = document.getElementById('cast'),
      hint = document.getElementById('warning')
    panel.hidden = hint.hidden = true
    if (!s) return
    const dist = me.d - s.rd
    // Never let the jaws block the forward driving view.
    root.visible = dist < -1 || dist > 18
    if (dist > 68 || dist < -45) return
    sight(inset, s, clamp(dist + 6, 20, 31))
    panel.hidden = false
    panel.textContent =
      'T-REX   •   ' + Math.max(0, Math.round(dist - 7)) + ' M'
    if (!s.done && dist > 0 && dist < 41) {
      hint.hidden = false
      hint.textContent = Number.isFinite(s.bite)
        ? s.rx > 0
          ? '◀  NÉ TRÁI!'
          : 'NÉ PHẢI!  ▶'
        : 'T-REX  •  TĂNG TỐC!'
    }
    return s
  }
  function replayCamera(cam, me) {
    const s = active()
    if (s) sight(cam, s, clamp(me.d - s.rd + 8, 20, 35))
  }
  valley.mirror = () => {
    root.visible = !!active()
  }
  reset()
  return valley
}
