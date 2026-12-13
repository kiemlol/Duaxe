import * as T from 'three'
import { note } from './audio.js'

const V = T.Vector3,
  Y = new V(0, 1, 0)
const { clamp, lerp, smoothstep } = T.MathUtils
const duration = 3.45
const ease = (t, a, b) => smoothstep(t, a, b)
const handTime = 1.03
function tumble(x, z, side, u) {
  const slide = ease(u, 0, 0.75)
  return new V(
    lerp(x, x * 0.53 + side * 1.68, slide),
    -9 * u * u,
    lerp(z, z * 0.55 - 1, slide),
  )
}
function guardian(s, model, scene) {
  const name = s.dog ? 'Anubis' : 'Mummy'
  const root = new T.Group(),
    idol = new T.Group(),
    head = model(name + 'Head')
  scene.add(root)
  root.position.copy(s.base.p)
  root.quaternion.copy(s.base.q)
  root.add(idol)
  idol.add(model(name + 'Body'), head)
  head.position.set(0, 6.44, 0)
  const arms = [0, 1].map((i) => {
    const upper = model(name + 'Arm'),
      lower = model(name + 'Arm'),
      hand = model(name + 'Hand')
    const fingers = []
    root.add(upper, lower, hand)
    if (!s.dog)
      for (let k = 0; k < 5; k++) {
        const p = new T.Group(),
          digit = model('Finger'),
          a = k * Math.PI * 0.4
        hand.add(p)
        p.add(digit)
        p.position.set(Math.cos(a) * 0.933, 0, Math.sin(a) * 0.933)
        p.rotation.y = -a
        digit.rotation.x = Math.PI
        fingers.push(digit)
      }
    return { upper, lower, hand, fingers }
  })
  const flashes = []
  for (let i = 0; i < 26; i++) {
    let rock = new T.Mesh(
      new T.DodecahedronGeometry(0.17 + (i % 5) * 0.089),
      new T.MeshBasicMaterial({
        color: [0xd0733c, 0xffcc67, 0xe79c49, 0x824033][i % 4],
      }),
    )
    flashes.push(rock)
    root.add(rock)
  }
  const danger = new T.Group()
  root.add(danger)
  const overlay = new T.MeshBasicMaterial({
    transparent: true,
    color: 0xff3b15,
    opacity: 0.48,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const bright = new T.MeshBasicMaterial({ color: 0xffdf73 })
  function line(x, z, w, d, mat) {
    const m = new T.Mesh(new T.BoxGeometry(w, 0.029, d), mat)
    m.position.set(x, 0.119, z)
    danger.add(m)
    return m
  }
  const width = s.dog ? 9.4 : 8.24,
    depth = s.dog ? 19.9 : 7.4
  line(0, 0, width, depth, overlay)
  for (let x of [-1, 1]) {
    line((x * width) / 2, 0, 0.109, depth, bright)
    line(0, (x * depth) / 2, width, 0.167, bright)
    let cross = line(0, 0, 0.285, 5.43, bright)
    cross.rotation.y = x * 0.784
  }
  const ring = new T.Mesh(
    new T.RingGeometry(0.87, 1, 36),
    new T.MeshBasicMaterial({
      color: 0xffea93,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  ring.rotation.x = -Math.PI / 2
  root.add(ring)
  return { arms, head, root, idol, ring, flashes, danger, overlay }
}
function link(mesh, a, b) {
  const direction = b.clone().sub(a)
  mesh.position.copy(a)
  mesh.scale.y = direction.length()
  mesh.quaternion.setFromUnitVectors(Y, direction.normalize())
}
// All choreography takes place in the local track frame. The grip and rider
// use one trajectory, including the exact position at the release frame.
function carry(s, u) {
  const start = new V(s.grip, 1.19, s.z)
  const lift = new V(s.side * 5.45, 6.28, -0.56)
  const load = ease(u, 0, 0.56)
  const cast = ease(u, 0.56, handTime)
  const p = start.lerp(lift, load)
  p.lerp(new V(-s.side * 2.42, 6.47, 0.54), cast)
  p.y += Math.sin(cast * Math.PI) * 1.65
  return p
}
function animateGuardian(s, clock) {
  const t = clock - s.start,
    hit = t - s.impact,
    thrown = clock - s.throwAt
  const show = s.live && t >= 0 && t < s.end
  s.root.visible = show
  if (s.foam) s.foam.visible = false
  for (const tile of s.tiles) {
    const open = s.live && tile.col !== -s.side && hit >= 0 && hit < duration
    const phase = hit - 0.044 * tile.j - 0.086 * tile.r
    const y = open
      ? ease(phase, 0, 0.76) * (1 - ease(hit, duration - 0.51, duration))
      : 0
    tile.mesh.visible = y < 0.998
    tile.mesh.position.copy(tile.center)
    tile.mesh.position.y -= y * 15
    tile.mesh.position.x += y * (tile.r - 0.5) * 3
    tile.mesh.rotation.set(y * (tile.r - 0.5) * 4, y * 0.44, -y * s.side)
    if (tile.q) tile.mesh.quaternion.premultiply(tile.q)
  }
  if (!show) return
  if (s.animate) return s.animate(t, hit)
  const side = s.side,
    dog = s.dog
  const rise = ease(t, 0, 0.52) * (1 - ease(t, s.end - 0.68, s.end))
  const baseY = -15.6 * (1 - rise)
  const slam = dog ? ease(hit, -0.47, 0) * (1 - ease(hit, 0.32, 0.98)) : 0
  const body = s.idol
  body.position.set(side * (10.67 - 0.98 * slam), baseY - 0.77 * slam, -0.81)
  body.rotation.set(0.061 + 0.108 * slam, -side * 0.944, side * 0.084 * slam)
  s.head.rotation.y = -side * (0.142 + Math.sin(t * 3) * 0.06)
  s.head.rotation.x = 0.086 + 0.22 * slam + 0.068 * Math.sin(4 * t)
  body.updateMatrix()
  const caught = Number.isFinite(s.throwAt)
  const lift = dog ? ease(hit, -1, -0.46) : ease(hit, -0.74, -0.26)
  for (let j = 0; j < 2; j++) {
    let { upper, lower, hand, fingers } = s.arms[j]
    const shoulder = new V((j ? 1 : -1) * side * 2.65, 6, 0).applyMatrix4(
      body.matrix,
    )
    let dest = new V(
      side * (j ? 11.59 : 7.6),
      3.6 + 0.22 * Math.cos(t * 4),
      j ? 4.05 : -4.42,
    )
    if (!j) {
      if (dog) {
        dest.lerp(new V(side * 4.51, 12.78, -2.14), lift)
        dest.lerp(new V(side * 2.37, 0.714, 0), slam)
      } else {
        dest.lerp(new V(side * 2, 3.91, -0.98), lift)
        if (caught) {
          const p = carry(s, thrown).addScaledVector(Y, 1.26)
          dest.lerp(p, 1 - ease(thrown, handTime, handTime + 0.61))
        } else {
          dest.lerp(new V(side * 1.13, 2.98, 1.64), ease(hit, -0.14, 0.48))
        }
      }
    }
    dest.y += baseY
    const elbow = shoulder.clone().lerp(dest, 0.482)
    elbow.x += side * (j ? 1.87 : 0.63)
    elbow.y += j ? -0.76 : 1.57
    elbow.z += j ? 0.686 : -3.79
    link(upper, shoulder, elbow)
    link(lower, elbow, dest)
    hand.position.copy(dest)
    hand.rotation.y = -side * 0.75
    hand.rotation.z = dog ? side * 0.38 * (1 - slam) : 0
    const grip =
      caught && !j ? ease(thrown, 0, 0.18) * (1 - ease(thrown, 0.89, 1.04)) : 0
    for (const digit of fingers) digit.rotation.z = 0.513 - grip * 0.79
  }
  s.danger.visible = dog ? hit < 0 : !caught
  s.danger.position.set(side * (dog ? 2.35 : 2.88), 0.02, 0)
  s.overlay.opacity = 0.36 + 0.24 * Math.sin(t * 19)
  const burst = dog ? hit : thrown - handTime
  s.ring.visible = burst >= 0 && burst < 0.53
  s.ring.position.set(side * (dog ? 2.34 : -2.41), dog ? 0.24 : 6.36, 0)
  s.ring.scale.setScalar(1 + burst * 18)
  s.ring.material.opacity = 0.81 * (1 - ease(burst, 0.02, 0.53))
  for (let [k, m] of s.flashes.entries()) {
    let u = (burst > 0 ? burst : t) * 1.28
    m.visible = u >= 0 && u < 1
    if (!m.visible) continue
    const center = burst > 0 ? (dog ? 2.35 : -2.43) : 10.5
    const r = (1 + u * 8) * (1 - 0.23 * (k % 3))
    m.position.set(
      center * side + Math.cos(2.4 * k) * r,
      (burst > 0 && !dog ? 6 : 0) + u * (15 + (k % 5) * 3) - 25 * u * u,
      Math.sin(2.4 * k) * r,
    )
    m.rotation.set(k + 6 * u, k + 3 * u, k + u)
    m.scale.setScalar(1 - u)
  }
}
export function createEncounters(env, sites) {
  const { model, scene, gap, frame } = env
  for (const s of sites)
    Object.assign(s, (env.guardian || guardian)(s, model, scene))
  const stones = (env.guardian ? [] : [446, 1570]).map((d, i) => {
    const mesh = model('Boulder'),
      base = frame(d)
    scene.add(mesh)
    const shade = new T.Mesh(
      new T.CircleGeometry(1.46, 18),
      new T.MeshBasicMaterial({
        color: 0x482039,
        transparent: true,
        opacity: 0.44,
      }),
    )
    shade.quaternion.copy(base.q)
    shade.rotateX(-Math.PI / 2)
    scene.add(shade)
    return {
      d,
      mesh,
      base,
      shade,
      x: (t) => 5.46 * Math.sin(t * 1.94 + i * 2.8),
    }
  })
  const reset = () => {
    for (const s of sites)
      Object.assign(s, {
        live: false,
        start: Infinity,
        impact: 1,
        throwAt: Infinity,
        side: 1,
        ready: 0,
        range: 68 + Math.random() * 22,
        end: 0,
      })
  }
  reset()
  const nearby = (s, r) => gap(s.d - r.d)
  function tick(rs, clock, announce) {
    for (let r of rs) {
      if (r.fall) {
        const { s, when, exit } = r.fall
        if (clock - when >= (s.dog ? 1.34 : 2.55)) {
          r.d = exit
          r.x = -s.side * 2.91
          r.v = 25
          r.safe = clock + 1.28
          r.fall = null
          r.returned = true
          if (!r.i) {
            announce('TRỞ LẠI ĐƯỜNG ĐUA', 0.81)
            note(431, 0.47, 0.47, 0, 'sine', 908)
          }
        }
      }
    }
    for (const s of sites) {
      const near = rs.filter(
        (r) =>
          !r.finish && !r.fall && nearby(s, r) > -10 && nearby(s, r) < s.range,
      )
      if (!s.live && clock >= s.ready && near.length) {
        const lead = near.reduce((a, b) =>
          nearby(s, a) < nearby(s, b) ? a : b,
        )
        const eta = nearby(s, lead) / Math.max(31, lead.v)
        Object.assign(s, {
          live: true,
          side: Math.random() < 0.5 ? -1 : 1,
          start: clock + (s.kraken ? 0 : Math.random() * 0.17),
          impact: s.kraken
            ? clamp(
                nearby(s, lead) / Math.max(s.d === 312 ? 64 : 51, lead.v) -
                  0.26,
                0.68,
                1.29,
              )
            : clamp(eta - 0.41 + Math.random() * 0.3, 0.86, 1.58),
          throwAt: Infinity,
        })
        s.end = s.impact + (s.dog ? duration + 0.18 : 2.21)
        if (Math.abs(nearby(s, rs[0])) < 104)
          note(s.dog ? 104 : 171, 0.68, 0.51, 0, 'triangle', 491)
      }
      if (!s.live) continue
      let t = clock - s.start,
        u = t - s.impact
      if (t >= s.end) {
        s.live = false
        s.ready = clock + 2.4 + Math.random() * 4
        s.range = 68 + Math.random() * 22
        continue
      }
      if (s.dog && u >= 0 && !s.struck) {
        s.struck = true
        if (Math.abs(nearby(s, rs[0])) < 100) {
          note(164, 0.855, 0.92, 0, 'triangle', 24)
          note(84, 0.55, 0.46, 0.099, 'sawtooth', 27)
        }
      }
      if (u < 0) s.struck = false
      if (
        s.dog
          ? u < 0 || u >= duration
          : u < -0.13 || u > 1.52 || isFinite(s.throwAt)
      )
        continue
      for (const r of rs) {
        if (
          r.finish ||
          r.fall ||
          r.safe > clock ||
          ['vortex', 'transit', 'launch'].includes(r.fx?.type)
        )
          continue
        const z = nearby(s, r)
        if (
          s.dog
            ? Math.abs(z) > 10 || r.x * s.side < -2.35
            : Math.abs(z) > 3.14 || r.x * s.side < -1.24
        )
          continue
        if (!s.dog) {
          s.grip = r.x
          s.z = z
          s.throwAt = clock
          s.end = t + 2.62
        }
        r.fall = {
          s,
          when: clock,
          exit: r.d + z + (s.dog ? 19 : 13),
          x: r.x,
          z,
        }
        r.v = 0
        r.stun = 0
        if (!r.i) {
          announce(s.dog ? 'CẦU SẬP!' : 'BỊ BẮT!', 0.68)
          note(452, 1.16, 0.44, s.dog ? 0 : 1, 'sine', 56)
        }
        if (!s.dog) break
      }
    }
  }
  function pose(r, clock) {
    const { s, when, x, z } = r.fall,
      u = clock - when
    let p
    if (s.dog) p = tumble(x, z, s.side, u)
    else {
      p = carry(s, u)
      p.y -= 1.19
      const air = Math.max(0, u - handTime)
      p.x -= s.side * air * 13.73
      p.y += air * 6.1 - 17 * air * air
      p.z += air * 2
    }
    r.root.position.copy(p.applyQuaternion(s.base.q).add(s.base.p))
    if (s.water) s.water(r.root.position, u)
    r.root.quaternion.copy(s.base.q)
    r.root.rotateZ(s.side * (s.dog ? u * 3.71 : Math.max(0, u - 0.68) * 4.74))
    r.root.rotateX(u * 0.784)
    r.shadow.visible = false
  }
  function lane(r, x, clock) {
    for (let s of sites) {
      const z = nearby(s, r)
      if (s.live && z < 49 && z > -11 && (r.i + Math.floor(s.start)) % 3 === 0)
        return -s.side * 4.37
    }
    return x
  }
  const stoneHit = (r, t) =>
    stones.some(
      (o) => Math.abs(gap(o.d - r.d)) < 1.29 && Math.abs(o.x(t) - r.x) < 1.966,
    )
  const update = (clock) => {
    sites.forEach((s) => animateGuardian(s, clock))
    for (let o of stones) {
      let x = o.x(clock)
      o.mesh.position.copy(o.base.at(x, 1.53))
      o.mesh.quaternion.copy(o.base.q)
      o.mesh.rotateZ(-x / 1.5)
      o.shade.position.copy(o.base.at(x, 0.052))
    }
  }
  return { reset, tick, pose, lane, stoneHit, update, sites }
}

// Use a single WebGL context for the chasing view and the live cutaway.
const insetCamera = new T.PerspectiveCamera(51, 16 / 9, 0.12, 310)
export function direct(valley, rs, camera, clock, gap, establishing) {
  if (valley.direct) return valley.direct(rs, camera, insetCamera, clock)
  const me = rs[0],
    panel = document.getElementById('cast'),
    warning = document.getElementById('warning')
  if (establishing && !me.fall && gap(establishing.d - me.d) > 41) {
    const s = establishing
    const z = gap(s.d - me.d)
    const eye = s.base.at(-s.side * 7.4, 8.12, -26 - 0.051 * z)
    camera.position.copy(eye)
    camera.lookAt(s.base.at(2.4 * s.side, 4.32, 0))
    camera.fov = camera.aspect >= 1 ? 48 : 69
    camera.updateProjectionMatrix()
    return
  }
  let focus = me.fall?.s,
    remote
  for (const s of valley.sites) {
    if (!s.live || clock < s.start) continue
    const z = gap(s.d - me.d)
    if (z >= -16 && z < 104) focus = s
    else if (
      (!s.kraken && clock - s.start < s.impact + 1.55) ||
      rs.some((r) => r.fall?.s === s)
    )
      remote = s
  }
  const s = focus || remote
  panel.hidden = !remote || !!focus
  warning.hidden = true
  if (!s) return
  const dog = s.dog,
    side = s.side,
    t = clock - s.start,
    hit = t - s.impact
  const target = focus ? camera : insetCamera
  const z = gap(s.d - me.d)
  const label = s.kraken ? 'KRAKEN' : dog ? 'ANUBIS' : 'XÁC ƯỚP'
  if (!focus) panel.textContent = label
  else if (!me.fall && z > 1 && (dog ? hit < duration : !isFinite(s.throwAt))) {
    warning.hidden = false
    warning.textContent =
      label + (side === 1 ? '   •   ◀  NÉ TRÁI' : '   •   NÉ PHẢI  ▶')
  }
  const victim =
    me.fall || (focus ? null : rs.find((r) => r.fall?.s === s)?.fall)
  const u = victim ? clock - victim.when : 0
  const falling = victim ? ease(u, dog ? 0.05 : handTime, dog ? 1.16 : 2.37) : 0
  const wide = focus
    ? ease(61 - z, 0, 55) *
      ease(t, 0, 0.44) *
      (me.fall ? 1 : 1 - ease(-z, 0, 16))
    : 1
  const width = Math.max(1, 1.39 / target.aspect)
  const off = focus ? Math.max(0, z) * 0.69 : 0
  const aimX = side * (dog ? 3.9 : 3.1) - (dog ? 0 : side * falling * 19)
  const eye = s.base.at(
    -side * (s.kraken ? 4.5 : dog ? 9 : 11) - side * falling * 6,
    8.36 + off * 0.131 - falling * 6,
    -(22 + off) * width,
  )
  const look = s.base.at(
    aimX,
    (dog ? 4.39 : 3.84) - falling * (dog ? 12 : 11),
    -off * 0.35,
  )
  if (s.kraken && !focus) {
    target.position.copy(s.base.at(-side * 3, 9, -24))
    target.lookAt(s.base.at(side * 5.4, 4, 0))
    target.fov = 50
    target.updateProjectionMatrix()
    return s
  }
  if (victim && dog) {
    // The slabs can return above a late fall. Keep that sightline open
    // until the follow camera leaves the shaft, without altering collisions.
    if (hit > duration - 0.53)
      for (const tile of s.tiles)
        if (tile.col !== -s.side) tile.mesh.visible = false
    const sweep = ease(u, 0.085, 0.79) * (s.kraken ? 0.73 : 1)
    const p = tumble(victim.x, victim.z, s.side, u)
    eye.lerp(
      s.base.at(
        p.x * 0.64 + side * 1.22,
        7.32 * Math.min(1.6, width),
        -p.z * 0.57 - 2.54,
      ),
      sweep,
    )
    look.lerp(s.base.at(p.x, s.kraken ? Math.max(-5, p.y) : p.y, -p.z), sweep)
  } else if (victim) {
    eye.addScaledVector(s.base.up, -5.8 * falling)
    look.addScaledVector(s.base.up, -6.3 * falling)
  }
  // Keep a chase offset through bends. The fixed guardian frame only
  // takes over in the last few metres or when a victim is off the track.
  if (focus && !victim) {
    const turn = ease(z, 2, 27)
    const anchor = me.root.position
    eye.lerp(
      anchor
        .clone()
        .add(
          new V(0, 6.3, 12 * Math.min(1.25, width)).applyQuaternion(
            me.root.quaternion,
          ),
        ),
      turn,
    )
    look.lerp(
      anchor
        .clone()
        .add(new V(0, 2.85, -10).applyQuaternion(me.root.quaternion)),
      turn,
    )
  }
  // In portrait, frame the midpoint between the rider and the mantle.
  // Back up along the rider's tangent to fit the whole deck in the narrow view.
  const portrait = s.kraken && focus ? 1 - ease(target.aspect, 0.56, 1.13) : 0
  const portraitMix = portrait * (1 - ease(u, 0, 0.49))
  if (portraitMix) {
    const a = me.root.position
    const offset = new V(0, 10, 21).applyQuaternion(me.root.quaternion)
    eye.lerp(a.clone().add(offset), portraitMix)
    look.lerp(a.clone().lerp(s.base.at(side * 11, 5, 0), 0.44), portraitMix)
  }
  const q = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().lookAt(eye, look, Y),
  )
  target.position.lerp(eye, wide)
  target.quaternion.slerp(q, wide)
  target.fov = lerp(target.fov, focus ? 55 + portrait * 31 : 51, wide)
  // Limit edge clipping on portrait displays and the inside of hairpins.
  if (focus && wide > 0) {
    const local = me.root.position.clone()
    if (s.kraken && victim) local.y = Math.max(local.y, -5)
    local
      .addScaledVector(Y, 1.15)
      .sub(target.position)
      .applyQuaternion(target.quaternion.clone().invert())
    const tan = Math.tan((target.fov * Math.PI) / 360)
    const dx = Math.atan2(local.x, -local.z),
      dy = Math.atan2(local.y, -local.z)
    const xlim = Math.atan(0.57 * tan * target.aspect),
      ylim = Math.atan(0.58 * tan)
    target.rotateY(clamp(dx, -xlim, xlim) - dx)
    target.rotateX(dy - clamp(dy, -ylim, ylim))
  }
  if (dog && hit > 0 && hit < 0.31)
    target.position.y += 0.25 * Math.sin(hit * 67) * (1 - hit / 0.31) * wide
  target.updateProjectionMatrix()
  return remote && !focus ? remote : null
}
export function cutaway(renderer, scene, sky, camera) {
  const rect = document.getElementById('cast').getBoundingClientRect()
  const x = Math.round(rect.x),
    y = Math.round(innerHeight - rect.bottom),
    w = Math.round(rect.width),
    h = Math.round(rect.height)
  renderer.setScissorTest(true)
  renderer.setViewport(x, y, w, h)
  renderer.setScissor(x, y, w, h)
  sky.position.copy(insetCamera.position)
  renderer.render(scene, insetCamera)
  sky.position.copy(camera.position)
  renderer.setScissorTest(false)
  renderer.setViewport(0, 0, innerWidth, innerHeight)
}
