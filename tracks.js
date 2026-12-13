import * as T from 'three'
import {
  scene,
  frame,
  gap,
  altitude,
  airborne,
  LANDING,
  egypt,
  courseId,
} from './world.js'
import { tiers } from './handling.js'
const { PI, sin, cos } = Math
const tau = 2 * PI
const sides = [-1, 1]
const noise = (n) => (((sin(n * 463.87) * 875.34) % 1) + 1) % 1
// Lateral stance, length to rear contact, width of skid, gait impulses and trail tint.
// The silhouettes are in the same order as the nine Blender rigs.
const profiles = [
  [0.32, 1.28, 0.081, 2, 0xffedce],
  [0.48, 0.81, 0.156, 4, 0xfc8941],
  [0.68, 0.87, 0.097, 6, 0x997aff],
  [0.74, 1.06, 0.22, 4, 0x5bf8cf],
  [0.43, 0.82, 0.18, 4, 0xd27b49],
  [0.47, 1.36, 0.132, 3, 0x55cfff],
  [0.89, 1.02, 0.092, 8, 0xff7438],
  [1.06, 1.08, 0.117, 6, 0x76efff],
  [0.54, 1.15, 0.21, 4, 0xff9abe],
]
// A small alpha mask per gait, instanced on the road. No external image downloads.
function imprint(k) {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const g = c.getContext('2d')
  g.fillStyle = g.strokeStyle = 'white'
  g.lineCap = 'round'
  g.lineJoin = 'round'
  function oval(x, y, w, h, a = 0) {
    g.beginPath()
    g.ellipse(x, y, w, h, a, 0, tau)
    g.fill()
  }
  function stroke(x, y, end, z, w) {
    g.lineWidth = w
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(end, z)
    g.stroke()
  }
  switch (k) {
    case 0: // crane, long splayed toes
      for (const i of [-1, 0, 1])
        stroke(48, 64, 48 + 32 * i, 10 + 14 * Math.abs(i), 8)
      stroke(48, 58, 41, 84, 7)
      break
    case 1:
    case 4:
      oval(48, 61, k === 1 ? 20 : 27, 18)
      for (let i = 0; i < 4; i++)
        oval(
          18 + 20 * i,
          21 + Math.abs(i - 1.5) * 11,
          8,
          k === 1 ? 13 : 10,
          (i - 1.5) * 0.26,
        )
      break
    case 2:
    case 6:
      for (let i = 0; i < (k === 6 ? 2 : 3); i++)
        stroke(27 + i * 18, 68 - i * 4, 17 + i * 23, 24 - i * 6, 9)
      if (k === 6) stroke(58, 66, 79, 54, 12)
      break
    case 3:
      oval(47, 59, 25, 17)
      for (let i = -2; i <= 2; i++)
        stroke(48 + i * 10, 56, 48 + i * 19, 17 + Math.abs(i) * 9, 7)
      break
    case 5:
    case 7:
      g.lineWidth = 7
      g.beginPath()
      g.ellipse(48, 49, 37, k === 5 ? 19 : 34, 0, 0, tau)
      g.stroke()
      if (k === 7) oval(48, 49, 17, 16)
      else {
        stroke(21, 65, 9, 78, 4)
        stroke(74, 65, 85, 78, 4)
      }
      break
    case 8:
      for (const side of sides) oval(48 + side * 16, 48, 13, 31, -side * 0.19)
  }
  return new T.CanvasTexture(c)
}
function watery(d, kind) {
  const z = gap(d - LANDING)
  return (
    (z >= 0 &&
      z < (courseId === 'japan' ? 353 : courseId === 'dino' ? 0 : 25)) ||
    [3, 5, 7].includes(kind)
  )
}
export function createTrails(rs) {
  const me = rs[0],
    group = new T.Group(),
    history = [],
    pools = []
  scene.add(group)
  const temp = new T.Object3D(),
    ink = new T.Color(),
    normal = new T.Vector3(0, 0, 1)
  const tangent = new T.Vector3(),
    across = new T.Vector3(),
    basis = new T.Matrix4()
  function pool(geometry, n, opacity = 1, map = null) {
    const mesh = new T.InstancedMesh(
      geometry,
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        map,
        opacity,
        side: T.DoubleSide,
      }),
      n,
    )
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.material.forceSinglePass = true
    group.add(mesh)
    pools.push(mesh)
    return mesh
  }
  const plane = new T.PlaneGeometry(1, 1)
  const prints = profiles.map(() => null)
  const scars = pool(plane, 600, 0.57)
  const spray = pool(new T.OctahedronGeometry(1), 700, 0.89)
  const smoke = pool(new T.IcosahedronGeometry(1), 340, 0.52)
  const jets = pool(new T.ConeGeometry(1, 1, 6).rotateX(PI / 2), 100)
  const bubbles = pool(new T.TorusGeometry(1, 0.095, 3, 10), 40, 0.83)
  const flash = pool(new T.TorusGeometry(1, 0.022, 4, 44), 8, 0.92)
  function stamp(mesh, color, x, y, z) {
    if (mesh.count === mesh.instanceMatrix.count) return
    temp.scale.set(x, y, z)
    temp.updateMatrix()
    mesh.setMatrixAt(mesh.count, temp.matrix)
    mesh.setColorAt(mesh.count++, ink.set(color))
  }
  function place(p, x, y, z) {
    temp.position.set(x, y, z).applyQuaternion(p.q).add(p.at)
    temp.quaternion.copy(p.q)
  }
  function sample(t, s) {
    const prev = history.at(-1)
    if (prev && t - prev.t < 0.018) return
    const row = { t, points: [] }
    for (const r of rs) {
      if (
        r.fall ||
        r.v < 5 ||
        airborne(r.d) ||
        Math.abs(r.d - me.d) > 95 ||
        ['launch', 'vortex', 'transit', 'swap'].includes(r.fx?.type)
      )
        continue
      const k = r.kind,
        [w, l, , beats] = profiles[k],
        a = frame(r.d)
      const phase = Math.floor(r.gait * beats),
        last = prev?.points[r.i]
      const slide = r.fx?.type === 'slip' || (!r.i && s.side) || r.stun
      const wet = watery(r.d, k)
      const p = (row.points[r.i] = {
        q: a.q,
        at: a.at(r.x),
        k,
        phase,
        contact: !last || last.phase !== phase,
        slide,
        wet,
        d: r.d,
        x: r.x,
        t,
        dye: r.i ? 0 : s.tier,
        seed: Math.floor(t * 100) + r.i * 23,
        offset:
          (r.i ? 0 : -s.yaw * 0.47) + (k === 5 ? 0.31 * sin(r.gait * tau) : 0),
        epoch: r.epoch,
      })
      p.edges = sides.map((side) =>
        new T.Vector3(p.offset + side * w, 0.045, l * 0.18)
          .applyQuaternion(a.q)
          .add(p.at),
      )
    }
    history.push(row)
    if (history.length > 35) history.shift()
  }
  function streak(p, prev, fade) {
    if (
      !prev ||
      prev.k !== p.k ||
      p.epoch !== prev.epoch ||
      Math.abs(prev.d - p.d) > 4.2
    )
      return
    const [, , width, , tint] = profiles[p.k]
    for (const j of [0, 1]) {
      const end = p.edges[j],
        start = prev.edges[j]
      tangent.subVectors(end, start)
      const size = tangent.length()
      if (size < 0.01) continue
      tangent.normalize()
      normal.set(0, 1, 0).applyQuaternion(p.q)
      across.crossVectors(tangent, normal).normalize()
      normal.crossVectors(across, tangent)
      temp.quaternion.setFromRotationMatrix(
        basis.makeBasis(across, tangent, normal),
      )
      temp.position.lerpVectors(end, start, 0.5)
      stamp(
        scars,
        p.wet ? 0x40c4e9 : 0x402638,
        width * fade * (p.slide ? 1.77 : 1),
        size + 0.05,
        1,
      )
      if ([2, 3, 6, 7].includes(p.k)) {
        const spread = (j ? 1 : -1) * (p.k === 7 ? 0.36 : 0.19)
        temp.position.addScaledVector(across, spread)
        stamp(
          scars,
          p.wet ? 0xf0ffff : tint,
          width * 0.63 * fade,
          size * (p.k === 6 ? 0.43 : 0.91),
          1,
        )
        temp.position.addScaledVector(across, -spread)
      }
      temp.position
        .addScaledVector(across, (j ? 1 : -1) * width * 0.85 * fade)
        .addScaledVector(normal, 0.008)
      stamp(
        scars,
        p.dye ? tiers[p.dye].color : p.wet ? 0xd4ffff : tint,
        width * 0.48 * fade,
        size + 0.05,
        1,
      )
    }
  }
  function mark(p, age, fade, hero) {
    const [w, l, , , tint] = profiles[p.k]
    const side = p.phase % 2 === 0 ? 1 : -1,
      sign = p.k === 6 ? 1.12 : 1
    const wet = p.wet
    if (p.contact) {
      const mesh = (prints[p.k] ??= pool(plane, 100, 0.6, imprint(p.k)))
      place(p, side * w * sign + p.offset, 0.058, l * 0.3)
      temp.rotateX(-PI / 2)
      temp.rotateZ(-side * (p.k === 6 ? 0.7 : 0.22))
      const size =
        (p.k === 0 ? 0.76 : p.k === 5 || p.k === 7 ? 0.79 : 0.68) *
        Math.sqrt(fade)
      stamp(mesh, wet ? 0xe0ffff : 0x452635, size, size, 1)
    }
    if (age > 0.32 || hero || (!p.contact && !wet)) return
    const count = (wet ? 2 : 1) + (p.slide ? 2 : 0)
    for (let j = 0; j < count; j++) {
      const seed = p.seed * 5 + j,
        s = j % 2 ? side : -side
      const r = noise(seed),
        f = age / 0.4
      const water = wet && j !== 2
      const height = water
        ? (4.8 + r * 3.9) * age - 18 * age * age
        : (1.45 + r * 1.9) * age
      if (height < 0) continue
      place(
        p,
        p.offset + s * (w + 0.05 + age * (1.1 + 2 * r)),
        0.09 + height,
        l + age * (1.3 + noise(seed + 2) * 3.6),
      )
      temp.rotateZ(-s * (0.24 + r * 0.51))
      temp.rotateX(0.43)
      if (water) {
        const sz = (0.052 + r * 0.052) * (1 - f)
        stamp(spray, j % 2 ? 0x68d7ff : 0xe3ffff, sz, 0.23 * (1 - f), sz)
      } else if (
        (p.slide && j > 1) ||
        p.k === 6 ||
        p.k === 2 ||
        p.k === 0 ||
        p.k === 7
      ) {
        const c = p.dye ? tiers[p.dye].color : tint
        temp.rotateY(s * 0.32)
        stamp(
          spray,
          c,
          0.047 * (1 - f),
          0.038 * (1 - f),
          (0.13 + r * 0.19) * (1 - f),
        )
      } else {
        const sz =
          (p.slide ? 0.237 : 0.16) * (0.6 + r) * sin(PI * (0.19 + f * 0.81))
        stamp(
          smoke,
          egypt ? 0xffce79 : j === 0 ? 0xffedc0 : 0xefad73,
          sz,
          sz * 0.78,
          sz,
        )
      }
    }
  }
  // The fresh spray carries forward with the mount. Older marks stay fixed to the surface.
  function plume(p, s, t) {
    const k = me.kind,
      [w, l, , beats, tint] = profiles[k],
      water = watery(me.d, k)
    const cadence = me.gait * beats
    const count = water
      ? [12, 12, 11, 17, 12, 22, 10, 14, 14][k]
      : s.side
        ? 12
        : 9
    for (const side of sides)
      for (let j = 0; j < count; j++) {
        const a = noise(2 * j + side),
          b = noise(17 + j * 4),
          f = (t * (water ? 2.93 : 3.62) + b) % 1
        const reach = water
          ? k === 3
            ? 1.38
            : k === 7
              ? 1.23
              : 1.96
          : s.side
            ? 1.27
            : 0.78
        const plume = (k === 5 ? sin(tau * me.gait) * 0.39 : 0) - s.yaw * 0.47
        const contact = 0.69 + 0.3 * cos(cadence * PI + side * PI * 0.5)
        const h = water
          ? (0.32 + a * (k === 7 ? 1.82 : k === 3 ? 0.68 : 1.15)) * sin(PI * f)
          : f * (0.24 + a * 1.02)
        const x = plume + side * (w + 0.65 * a + f * reach * (0.38 + b))
        place(p, x, 0.12 + h, l * 0.39 + f * (1.76 + b))
        temp.rotateZ(-side * (0.39 + f * 0.21))
        temp.rotateX(0.43 - f)
        const scale = (1 - f) * contact
        if (water) {
          const size = (0.055 + a * 0.105) * (1 - f)
          if (k === 7 && j % 2 === 1) {
            temp.rotateX(f - 0.43)
            stamp(bubbles, j % 3 ? 0xafffff : 0xff9af7, size, size, 1)
          } else
            stamp(
              spray,
              j % 3 ? 0xf2ffff : tint,
              size,
              size * (k === 5 ? 3.1 + b : 1.63 + b),
              size,
            )
          if (k === 5 && j % 5 === 1) {
            temp.rotateZ(0.9 * side)
            stamp(bubbles, 0xffc85a, 0.075, 0.075, 1)
          }
        } else if (
          j % 3 === 0 ||
          ((k === 2 || k === 6 || k === 0) && j % 3 === 1)
        ) {
          if (k === 0) {
            temp.rotateX(f * 5)
            stamp(
              spray,
              j % 3 === 1 ? 0x282441 : 0xfff4d7,
              0.081 * scale,
              0.033 * scale,
              0.29 * scale,
            )
            continue
          }
          if (k === 4) {
            temp.rotateY(5 * f)
            stamp(
              spray,
              j % 2 ? 0x679948 : 0xeaa43c,
              0.15 * scale,
              0.05 * scale,
              0.25 * scale,
            )
            continue
          }
          temp.rotateY(0.33 * side)
          stamp(
            spray,
            s.tier ? tiers[s.tier].color : tint,
            scale * 0.096,
            scale * 0.061,
            scale * (0.19 + b * 0.14),
          )
        } else {
          const size =
            (s.side ? 0.284 : 0.22) *
            (0.72 + a) *
            sin(PI * (0.11 + f * 0.89)) *
            contact
          stamp(
            smoke,
            egypt
              ? 0xffdb86
              : j % 3 === 1
                ? 0xffedc6
                : [
                    0xf7daa4, 0xff9843, 0xb8a6de, 0xbaf1b1, 0xdb9556, 0x8ed4ff,
                    0xc07444, 0x97d6f9, 0xffafa6,
                  ][k],
            size,
            size * 0.8,
            size,
          )
        }
      }
  }
  function flames(p, s, t, boost) {
    const [w, l] = profiles[me.kind],
      level = s.tier || s.flame
    if (!level && !boost) return
    const hue = level ? tiers[level].color : 0xff8234
    const amount = (level ? 0.81 + 0.14 * level : 0.74) * (boost ? 1.16 : 1)
    for (const side of sides) {
      const x = side * (w + 0.29) - s.yaw * 0.47,
        z = l * 0.72
      for (let j = 0; j < 5; j++) {
        const a = t * 39 + j * 7 + side,
          r = (0.23 + 0.059 * level) * (j ? 0.49 : 1) * amount
        const len =
          (1.09 + 0.21 * level) *
          amount *
          (j ? 0.57 : 0.93) *
          (1 + 0.19 * cos(a))
        const dx = j ? 0.23 * sin(a * 0.21) : 0
        for (let core = 0; core < 2; core++) {
          place(
            p,
            x + dx + side * 0.1,
            0.31 + 0.12 * sin(j * 4) + core * 0.084,
            z + 0.42 * len - core * 0.13,
          )
          temp.rotateY(side * 0.19 - s.yaw * 0.17 + dx)
          temp.rotateX(-0.19 - 0.17 * sin(a * 0.22))
          const width = r * (core ? 0.57 : 1)
          stamp(
            jets,
            core ? 0xfffbd7 : hue,
            width,
            width,
            len * (core ? 0.83 : 1),
          )
        }
      }
      for (let i = 0; i < 12; i++) {
        const f = (t * 2.24 + i * 0.618) % 1
        place(
          p,
          x + side * (0.22 + f * (0.34 + noise(i))),
          0.2 + f * (0.3 + noise(i + 1) * 1.27),
          z + f * 2.59,
        )
        temp.rotateY(side * 0.27)
        temp.rotateX(-0.37)
        stamp(
          spray,
          i % 3 ? hue : 0xfff5cd,
          0.042 * (1 - f),
          0.056 * (1 - f),
          0.19 * (1 - f),
        )
      }
    }
  }
  function draw(rows = history, s, t, boost) {
    group.visible = true
    for (const mesh of pools) mesh.count = 0
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j],
        age = t - row.t
      if (age < 0 || age > 0.81) continue
      const fade = 1 - age / 0.81
      row.points.forEach((p, i) => {
        if (p.d - me.d < -15 || p.d - me.d > 58) return
        if (p.wet || p.slide) streak(p, rows[j - 1]?.points[i], fade)
        mark(p, age, fade, !i)
      })
    }
    const a = frame(me.d)
    const hero = { q: a.q, at: a.at(me.x, altitude(me.d)) }
    if (!me.fall && !me.fx && !me.stun) {
      if (me.v > 6 && !airborne(me.d)) plume(hero, s, t)
      flames(hero, s, t, boost)
      if (s.leader > 0) {
        const r = rs[s.leader],
          dist = r.d - me.d
        for (const side of sides)
          for (let j = 0; j < 14; j++) {
            const f = (t * 1.66 + j * 0.618) % 1
            place(
              hero,
              (r.x - me.x) * (1 - f) + side * (0.68 + f * 1.37),
              0.42 + noise(j) * 1.25,
              -dist * (1 - f) + 1,
            )
            temp.rotateY(side * 0.12)
            stamp(spray, 0xbaefff, 0.032, 0.024, 0.64 * sin(f * PI))
          }
      }
      if (s.angle > 0) {
        for (const side of sides) {
          place(hero, 0, 1.55, 0.26)
          temp.rotateY(0.42 * side)
          temp.rotateX(s.angle * tau)
          stamp(flash, side > 0 ? 0xffdf54 : 0x82ffff, 1.8, 1.8, 1)
        }
      }
      const f = (t - s.landAt) / 0.46
      if (f >= 0 && f < 1) {
        place(hero, 0, 0.14, 1.6 * f)
        temp.rotateX(-PI / 2)
        stamp(flash, 0xfff493, 1.02 + 2.6 * f, 1.3 + 2.4 * f, 1 - f)
        for (let j = 0; j < 32; j++) {
          const m = 0.06 * (1 - f),
            u = j * 2.4
          place(
            hero,
            cos(u) * (1 + f * 2.6),
            0.18 + sin(f * PI) * noise(j) * 1.53,
            sin(u) * (1.32 + 2 * f) + f * 1.6,
          )
          stamp(spray, j % 2 ? 0xffdf48 : 0xeaffff, m, m * 3, m)
        }
      }
    }
    for (const mesh of pools) {
      mesh.visible = mesh.count > 0
      if (mesh.visible)
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    }
  }
  function hide() {
    group.visible = false
  }
  return {
    draw,
    sample,
    hide,
    history,
    clear() {
      history.length = 0
      hide()
    },
  }
}
