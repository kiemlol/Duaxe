import * as T from 'three'
import { createEncounters } from './guardians.js'

export function buildEgypt(env) {
  const { scene, frame, L, face, batch, put, bend, rnd, pads, model } = env
  const sites = [300, 644, 1086, 1400, 1754].map((d, i) => ({
    d,
    dog: !!(i % 2),
    base: frame(d),
    tiles: [],
  }))
  const deep = '#142644',
    gold = '#ffbf37',
    teal = '#0c8994',
    ivory = '#ffedaf',
    red = '#b63c26'
  const rock = '#aa5939'
  // A separate sandstone deck for each breakable third of the span.
  for (let d = 0; d < L; d += 2) {
    if (d >= 736 && d < 784) continue
    const site = sites.find((s) => s.dog && d >= s.d - 10 && d < s.d + 10)
    let a = frame(d),
      b = frame(d + 2)
    const strip = (x, y, X, Y, c) =>
      face(a.at(x, y), a.at(X, Y), b.at(X, Y), b.at(x, y), c)
    if (!site) {
      let col = d % 8 === 0 ? '#edb770' : d % 8 === 2 ? '#edb46f' : '#efb975'
      if (d >= 1144 && d < 1256) col = d % 4 ? '#bd7851' : '#c88152'
      strip(-7, 0, 7, 0, col)
      for (let x of [-4.51, -1.5, 1.5, 4.51])
        strip(x, 0.006, x + 0.022, 0.006, '#c4804e')
      if (d % 4 === 0)
        for (let j = 0; j < 5; j++) {
          let x = j * 3 - 7.5,
            z = (j % 2) * 1.23
          face(
            a.at(x, 0.011, z),
            a.at(x + 3, 0.011, z),
            a.at(x + 3, 0.011, z + 0.032),
            a.at(x, 0.011, z + 0.032),
            '#bf7845',
          )
        }
      strip(-7, -1.18, 7, -1.18, '#813f31')
      for (const s of [-1, 1]) {
        if (d % 8 === 0) strip(s * 3.46, 0.023, s * 3.59, 0.023, ivory)
        for (let [x, x2, y, col] of [
          [5.92, 6.04, 0.014, ivory],
          [6.04, 6.84, 0.02, teal],
          [6.14, 6.22, 0.028, gold],
          [6.82, 7.13, 0.025, deep],
          [6.9, 7.03, 0.034, gold],
        ])
          strip(s * x, y, s * x2, y, col)
        strip(s * 7, 0, s * 7, -1.22, rock)
        strip(s * 7, -0.18, s * 7, -0.35, deep)
        strip(s * 7.006, -0.4, s * 7.006, -0.53, gold)
        face(
          a.at(s * 6.26, 0.039),
          a.at(s * 6.77, 0.039),
          b.at(s * 6.53, 0.039),
          b.at(s * 6.53, 0.039),
          d % 4 ? gold : ivory,
        )
        if (d !== 734 && d !== 784) {
          strip(s * 6.94, 0.21, s * 6.94, 0.566, deep)
          strip(s * 6.939, 0.376, s * 6.939, 0.49, teal)
          strip(s * 6.92, 0.566, s * 7.06, 0.566, gold)
          if (d % 4 === 0) put('Post', d, 7 * s)
        }
      }
    }
    if (d % 64 === 62) batch()
  }
  // Stone joints follow the curved centreline so no road remains under the gap.
  for (const site of sites.filter((s) => s.dog)) {
    for (let j = 0; j < 5; j++)
      for (let col = -1; col <= 1; col++) {
        let a = frame(site.d - 10 + 4 * j),
          b = frame(site.d - 6 + 4 * j)
        let lo = col * 4.7 - 2.35,
          hi = lo + 4.7
        let v = [a.at(lo), a.at(hi), b.at(hi), b.at(lo)]
        let center = v.reduce(
          (p, x) => p.addScaledVector(x, 0.25),
          new T.Vector3(),
        )
        let pos = [],
          colors = []
        function quad(a, b, c, d, color) {
          let rgb = new T.Color(color)
          for (let p of [a, b, c, a, c, d]) {
            pos.push(...p.clone().sub(center).toArray())
            colors.push(...rgb.toArray())
          }
        }
        let bottom = v.map((p) => p.clone().add(new T.Vector3(0, -1.27, 0)))
        quad(...v, deep)
        quad(...bottom, rock)
        for (let i = 0; i < 4; i++) {
          let k = (i + 1) % 4
          quad(v[i], v[k], bottom[k], bottom[i], rock)
        }
        const inlay = (f, y, color) =>
          quad(
            ...v.map((p) =>
              p
                .clone()
                .lerp(center, f)
                .add(new T.Vector3(0, y, 0)),
            ),
            color,
          )
        inlay(0.018, 0.018, '#daa65e')
        inlay(0.088, 0.03, '#945334')
        inlay(0.112, 0.04, '#f0b765')
        const g = new T.BufferGeometry()
        for (let [k, arr] of [
          ['position', pos],
          ['color', colors],
        ])
          g.setAttribute(k, new T.Float32BufferAttribute(arr, 3))
        let mesh = new T.Mesh(
          g,
          new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
        )
        mesh.position.copy(center)
        scene.add(mesh)
        site.tiles.push({ mesh, center, col, j, r: rnd() })
      }
  }
  for (let i = -10; i < 10; i++)
    for (let j = 0; j < 3; j++) {
      let p = (x, y) => frame(-0.96 + y * 0.64).at(x * 0.65, 0.052)
      face(
        p(i, j),
        p(i + 1, j),
        p(i + 1, j + 1),
        p(i, j + 1),
        (i + j) % 2 ? ivory : deep,
      )
    }
  for (let [d, x] of pads) {
    let p = (u, z, y = 0.05) => frame(d + z).at(x + u, y)
    for (let k = -4; k < 4; k++)
      face(p(-1.72, k), p(1.72, k), p(1.72, k + 1), p(-1.72, k + 1), red)
    for (let j of [-3.2, -0.66, 1.81])
      for (let s of [-1, 1])
        face(
          p(0, j + 0.84, 0.089),
          p(s * 1.55, j, 0.089),
          p(s * 1.55, j + 0.93, 0.089),
          p(0, j + 1.84, 0.089),
          gold,
        )
  }
  batch()
  // Across the Nile, boats sit in bands of reflected light below the leap.
  const river = frame(760)
  function bank(x, z, y = -15) {
    let p = river.at(x, 0, z)
    p.y = y
    return p
  }
  for (let z = -238; z < 238; z += 14)
    for (let x = -224; x < 224; x += 14) {
      const dune = (x, z) =>
        new T.Vector3(
          x * 2 + 219,
          -21 +
            Math.sin(z * 0.084 + x * 0.013) * 1.82 +
            1.332 * Math.sin(x * 0.173 - z * 0.12),
          z * 2 - 160,
        )
      const a = dune(x, z),
        b = dune(x + 14, z),
        c = dune(x + 14, z + 14),
        e = dune(x, z + 14)
      face(a, b, c, e, b.y + c.y > a.y + e.y ? '#ffc369' : '#eca354')
    }
  for (let x = -310; x < 310; x += 10) {
    const bankEdge = (x, side) =>
      side * (51 + 7 * Math.sin(x * 0.061 + side) + 3 * Math.cos(0.12 * x))
    for (let side of [-1, 1]) {
      const pt = (x, a, y) => bank(x, bankEdge(x, side) + side * a, y)
      face(
        pt(x, -2, -15.5),
        pt(x + 10, -2, -15.5),
        pt(x + 10, 1, -14.43),
        pt(x, 1, -14.43),
        '#f8edab',
      )
      face(
        pt(x, 1, -14.43),
        pt(x + 10, 1, -14.43),
        pt(x + 10, 6, -13),
        pt(x, 6, -13),
        '#fabc56',
      )
      face(
        pt(x, 6, -13),
        pt(x + 10, 6, -13),
        pt(x + 10, 19, -25),
        pt(x, 19, -25),
        '#d99347',
      )
      for (let j = 0; j < 8; j++) {
        const q = (x, k) => bank(x, (bankEdge(x, side) * k) / 8)
        face(
          q(x, j),
          q(x + 10, j),
          q(x + 10, j + 1),
          q(x, j + 1),
          [
            '#11839f',
            '#148ca2',
            '#1597af',
            '#149db2',
            '#0fa4b1',
            '#1aa9b5',
            '#2bb9bd',
            '#51cebe',
          ][j],
        )
        const z = (bankEdge(x, side) * (j + rnd())) / 8
        face(
          bank(x, z, -14.94),
          bank(x + 5, z + 0.13, -14.94),
          bank(x + 4, z + 0.49, -14.94),
          bank(x + 2, z + 0.45, -14.94),
          '#80e6d4',
        )
      }
    }
  }
  batch()
  for (const [x, z, r] of [
    [-17, -31, 0.69],
    [24, -21, -0.59],
    [-28, 16, 0.5],
    [15, 29, 0.76],
    [-78, 1, 1.94],
    [68, -8, 2.1],
  ]) {
    let boat = model('Felucca')
    boat.position.copy(bank(x, z, -14.95))
    boat.scale.setScalar(1.82)
    boat.rotation.y = r
    scene.add(boat)
  }
  for (let d of [23, 471, 720, 806, 1144, 1256, 1580, 1950])
    put('SunGate', d, 0)
  for (let d of [
    9, 38, 105, 246, 372, 532, 688, 819, 988, 1127, 1306, 1492, 1676, 1820,
    1974,
  ])
    for (const s of [-1, 1]) put('Obelisk', d, s * 10.8, -0.8, 1.2)
  for (let d = 1144; d < 1256; d += 8) {
    for (const s of [-1, 1]) put('Lotus', d, s * 9.39, 0, 1.085)
    const a = frame(d),
      b = frame(d + 8)
    face(
      a.at(-11, 9.84),
      a.at(11, 9.84),
      b.at(11, 9.84),
      b.at(-11, 9.84),
      d % 16 ? '#222046' : '#153353',
    )
    for (let i = -9; i < 10; i += 3)
      face(
        a.at(i, 9.81),
        a.at(i + 0.14, 9.81),
        b.at(i + 0.14, 9.81),
        b.at(i, 9.81),
        gold,
      )
  }
  batch()
  for (let d = 0; d < L; d += 8) {
    if ((d > 727 && d < 794) || sites.some((s) => Math.abs(s.d - d) < 34))
      continue
    for (let s of [-1, 1]) {
      if (d % 32 === 0) put('Brazier', d, s * 7.85, -0.05, 0.91)
      if (d >= 1144 && d < 1256) continue
      if (d % 40 === 0 || d < 68 || d > 1870)
        put('Lotus', d, s * 12.9, -0.85, 0.72 + 0.63 * rnd())
      if (rnd() < 0.47)
        put(
          'Palm',
          d,
          s * (14 + 8 * rnd()),
          -2.71,
          0.88 + rnd() * 0.88,
          rnd() * 6,
        )
      if (rnd() < 0.75) {
        const dist = 21 + rnd() * 15
        put('Mesa', d, s * dist, -2 - rnd() * 7, 2.2 + 1.61 * rnd(), rnd() * 6)
      }
      if (d % 16 === 0) put('Pier', d, s * 4.87, -1.01)
    }
    const t = bend(d)
    if (d % 16 === 0 && Math.abs(t) > 0.203)
      put('Turn', d, t > 0 ? -7.38 : 7.38, 1.18, 0.97, t > 0 ? 0 : Math.PI)
  }
  // Monuments are positioned relative to the whole valley, not the player.
  for (let [x, z, h] of [
    [-78, -139, 75],
    [86, -85, 46],
    [104, -238, 54],
    [-82, -355, 56],
    [143, -531, 114],
    [294, -264, 68],
    [411, -514, 67],
    [537, -355, 84],
    [520, -117, 59],
    [348, -100, 33],
    [288, 107, 70],
    [31, 223, 79],
    [-78, 30, 48],
    [244, -176, 29],
  ]) {
    let m = model('Pyramid')
    m.scale.set(h, h * 1.055, h)
    m.position.set(x, -18, z)
    m.rotation.y = 0.23
    scene.add(m)
  }

  return createEncounters(env, sites)
}
