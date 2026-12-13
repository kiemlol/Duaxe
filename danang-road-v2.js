// A small, shared asphalt tile and distance-batched verge meshes. All geometry
// is generated from the same frames as the six racers, including on crests.
import * as T from 'three'

const edges = [-1, 1]
const navy = '#14263d'
const milk = '#fff1cf'
const silver = '#7c9cac'
const asphalt = 6.15
const sections = {
  quay: ['#d64338', '#ff9662', '#ffdb8a', '#ffffff'],
  dragon: ['#bb561e', '#ffb223', '#ffe994', '#ffefe0'],
  sand: ['#008c99', '#28ded8', '#bdfff5', '#e5ffff'],
  hillside: ['#bc5325', '#ff8540', '#ffe7a5', '#e9f6ef'],
  lantern: ['#315aae', '#4bbbe2', '#cdfdfa', '#f8eeff'],
}
function district(d) {
  return d < 418
    ? 'quay'
    : d < 720
      ? 'dragon'
      : d < 1126
        ? 'sand'
        : d < 1390
          ? 'hillside'
          : d < 1644
            ? 'lantern'
            : 'quay'
}

function roadPaint(c, w, h, marks = true) {
  // Slightly blue tarmac in the shade; warm reflected sky on the racing line.
  const g = c.createLinearGradient(0, 0, w, 0)
  for (const [t, col] of [
    [0, '#242c3b'],
    [0.05, '#394659'],
    [0.16, '#4e5b6c'],
    [0.32, '#445367'],
    [0.48, '#526071'],
    [0.67, '#49576b'],
    [0.87, '#505d70'],
    [1, '#313c50'],
  ])
    g.addColorStop(t, col)
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  // The paint seed is deliberately local: other scenery can never move when
  // the granularity of the pavement changes.
  let seed = 50
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 7800; i++) {
    c.fillStyle = i % 2 ? '#c3dfed20' : '#16233322'
    c.fillRect(rand() * w, rand() * h, rand() * 2 + 1, 1 + 2 * rand())
  }
  for (let j = 0; j < 4; j++) {
    // Wheel polish appears in pairs. Short seam paths never cross a whole lane.
    for (const s of edges) {
      const x = ((j + 0.5) * w) / 4 + s * 27
      const mark = c.createLinearGradient(x - 17, 0, x + 17, 0)
      mark.addColorStop(0, '#0e172800')
      mark.addColorStop(0.5, '#0e17282a')
      mark.addColorStop(1, '#0e172800')
      c.fillStyle = mark
      c.fillRect(x - 17, 0, 34, h)
    }
    c.strokeStyle = '#2635435a'
    c.lineWidth = 1.5
    c.beginPath()
    const y = j * 0.25 * h + rand() * 160
    const x = rand() * (w - 88)
    c.moveTo(x, y)
    for (let i = 1; i < 6; i++) c.lineTo(x + i * 17, y + rand() * 10)
    c.stroke()
  }
  for (const s of edges) {
    const x = s === -1 ? 5 : w - 11
    c.fillStyle = '#fff6cd'
    c.fillRect(x, 0, 6, h)
    c.fillStyle = '#d7d9d6'
    for (let i = 0; i < (marks ? 3 : 0); i++)
      c.fillRect((0.5 + s * 0.248) * w - 2, ((i + 0.31) * h) / 3, 4, 0.102 * h)
  }
  c.fillStyle = '#edc176'
  for (let i = 0; i < (marks ? 3 : 0); i++)
    c.fillRect(w / 2 - 3, ((i + 0.31) * h) / 3, 6, h * 0.102)
}

// Keep each decal in the same local basis as its ramp or timing line.
export function buildDanangRoad({
  scene,
  frame,
  L,
  pads,
  face,
  batch,
  TAKEOFF,
  LANDING,
  texture,
  hanBlender = false,
  dragonBlender = false,
}) {
  const tile = texture(512, 1024, (c,w,h)=>roadPaint(c,w,h,!dragonBlender))
  tile.wrapT = T.RepeatWrapping
  tile.anisotropy = 4
  tile.colorSpace = T.SRGBColorSpace
  const deck = new T.MeshBasicMaterial({
    map: tile,
    side: T.DoubleSide,
    vertexColors: true,
  })
  const points = [],
    uv = [],
    rgba = [],
    triangles = []
  const tint = new T.Color()
  const fs = Array.from({ length: L / 2 + 1 }, (_, i) => frame(i * 2))
  const normal = new T.Vector3(0, 1, 0)
  let count = 0
  function slab(d, f, ink) {
    tint.set(ink)
    for (const s of edges) {
      const u = f.at(asphalt * s)
      points.push(u.x, u.y, u.z)
      uv.push(s < 0 ? 0 : 1, d / 24)
      rgba.push(tint.r, tint.g, tint.b)
      count++
    }
  }
  function finishSurface() {
    if (!triangles.length) return
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setAttribute('color', new T.Float32BufferAttribute(rgba, 3))
    geometry.setIndex(triangles)
    const mesh = new T.Mesh(geometry, deck)
    mesh.name = 'Đà Nẵng • Asphalt'
    scene.add(mesh)
    points.length = triangles.length = uv.length = rgba.length = count = 0
  }

  function beam(p, q, w, shade, lit, faceTint = shade) {
    const delta = q.clone().sub(p).normalize()
    const r =
      Math.abs(delta.y) > 0.998
        ? new T.Vector3(w, 0, 0)
        : delta.clone().cross(normal).setLength(w)
    const up = r.clone().cross(delta).setLength(w)
    const ring = (v) =>
      [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ].map(([u, h]) => v.clone().addScaledVector(r, u).addScaledVector(up, h))
    const base = ring(p),
      end = ring(q)
    for (let j = 0; j < 4; j++) {
      const next = (j + 1) % 4
      face(
        base[j],
        base[next],
        end[next],
        end[j],
        [lit, faceTint, shade, shade][j],
      )
    }
    face(...end, lit)
  }
  function fixtures(f, s, kind, key) {
    const [dye, mid, lit] = sections[kind]
    const at = (x, y, z = 0) => f.at(s * x, y, z)
    const mast = kind === 'sand' ? 4.45 : 5.6
    const pole = kind === 'dragon' ? 7.78 : 8.02
    const tip = at(pole - 0.15, mast)
    const stem = at(pole, mast - 1.05)
    beam(at(pole, -0.2), stem, 0.079, navy, '#b4c3d0', silver)
    beam(stem, tip, 0.08, navy, silver)
    beam(at(pole - 0.15, mast), at(6.31, mast + 0.38), 0.09, navy, silver)
    beam(
      at(6.1, mast + 0.36),
      at(6.92, mast + 0.21),
      0.155,
      '#ffa757',
      milk,
      lit,
    )
    beam(at(pole, 0.09), at(pole, 1.03), 0.154, navy, mid, dye)
    // Interleaved tapered pennants, with a two-tone chevron.
    if (key % 2 === 0 || kind === 'dragon') return
    const top = mast - 0.92
    const unit = (p, offset) => at(pole - p[0], top + p[1], offset)
    const patch = (pts, ink, z = -0.108) =>
      face(...pts.map((p) => unit(p, z)), ink)
    patch(
      [
        [0.1, 0],
        [1.13, 0],
        [1.08, -1.97],
        [0.1, -2.24],
      ],
      dye,
      -0.095,
    )
    patch(
      [
        [0.1, -0.1],
        [1.12, -0.1],
        [1.1, -0.36],
        [0.1, -0.36],
      ],
      mid,
    )
    patch(
      [
        [0.18, -1.5],
        [0.98, -0.86],
        [1.07, -1.03],
        [0.18, -1.8],
      ],
      lit,
    )
    // Pull the inset ink toward approaching riders to avoid coplanar shimmer.
    const emblem = [
      at(pole - 0.14, top - 0.49, -0.108),
      at(pole - 0.45, top - 0.49, -0.108),
      at(pole - 0.74, top - 0.85, -0.108),
      at(pole - 0.49, top - 1.07, -0.108),
    ]
    face(...emblem, milk)
  }
  // Teal and gold reflectors form a visible horizontal rhythm, not a wall
  // of roadside signs. Broken rails at the jump are deliberate.
  for (let d = 0; d < L; d += 2) {
    if (d === TAKEOFF) finishSurface()
    if (d >= TAKEOFF && d < LANDING) continue
    const a = fs[d / 2],
      b = fs[d / 2 + 1]
    const kind = district(d)
    const [dye, mid, lit, base] = sections[kind]
    const hanRails = hanBlender && d >= 1458 && d < 1582
    const viaduct = kind === 'dragon' || kind === 'lantern'
    const launch = d >= TAKEOFF - 16 && d < TAKEOFF
    const arrival = d >= LANDING && d < LANDING + 14
    const i = count
    slab(d, a, base)
    slab(d + 2, b, base)
    triangles.push(i, i + 1, i + 3, i, i + 3, i + 2)
    const strip = (x, y, X, Y, ink) =>
      face(a.at(x, y), a.at(X, Y), b.at(X, Y), b.at(x, y), ink)
    for (const s of edges) {
      const side = (x, y, X, Y, ink) => strip(s * x, y, s * X, Y, ink)
      // Vertical fascia with an inset shadow line, alternating rumble stones.
      side(6.15, 0, 6.23, 0.066, '#293649')
      side(6.23, 0.066, 6.95, 0.102, d % 4 ? milk : dye)
      side(6.95, 0.102, 7.08, 0.12, mid)
      side(7.08, 0.12, 7.57, 0.13, '#36465a')
      side(7.57, 0.13, 7.57, -0.84, navy)
      side(7.57, -0.59, 7.61, -0.48, viaduct ? mid : silver)
      if (!hanRails) {
      const bar = (x, h, w, color, cap) => {
        side(x, h, x, h + w, color)
        side(x, h + w, x + 0.21, h + w, cap)
      }
      bar(
        7.18,
        0.18,
        0.22,
        kind === 'hillside' ? '#594545' : navy,
        viaduct ? dye : silver,
      )
      if (kind === 'sand') {
        bar(7.31, 0.54, 0.126, '#388796', '#c0e6d9')
      } else if (kind === 'dragon') {
        bar(7.27, 0.95, 0.16, mid, lit)
        side(7.32, 0.61, 7.32, 0.66, dye)
      } else if (kind === 'lantern') {
        bar(7.3, 0.93, 0.122, '#3c76aa', lit)
        side(7.31, 0.65, 7.31, 0.71, mid)
      } else {
        bar(7.28, 0.77, 0.195, kind === 'quay' ? '#597080' : '#905945', milk)
      }
      if (d % 4 === 0 && d !== LANDING) {
        const h = viaduct ? 1.12 : kind === 'sand' ? 0.72 : 1
        beam(
          a.at(s * 7.395, 0.12),
          a.at(s * 7.395, h),
          0.088,
          navy,
          lit,
          silver,
        )
        const light = (x, y) => a.at(s * x, y, -0.11)
        face(
          light(7.23, h - 0.09),
          light(7.49, h - 0.09),
          light(7.49, h + 0.045),
          light(7.23, h + 0.045),
          lit,
        )
        if (viaduct && d !== LANDING && d + 4 !== TAKEOFF) {
          const next = fs[(d + 4) / 2]
          face(
            a.at(s * 7.38, 0.36),
            a.at(s * 7.38, 0.48),
            next.at(s * 7.38, 0.97),
            next.at(s * 7.38, 0.85),
            dye,
          )
        }
      }
      }
      if (launch || arrival) {
        const row = launch ? '#ffd65c' : '#72efed'
        side(5.58, 0.014, 5.94, 0.014, row)
        if (d % 4 === 0) {
          const pt = (x, z) => a.at(s * x, 0.022, z)
          face(
            pt(4.42, 0.24),
            pt(5.31, 1.6),
            pt(5.44, 1.6),
            pt(4.86, 0.24),
            row,
          )
        }
      }
      if (
        d % 24 === 0 &&
        !hanRails &&
        !launch &&
        !arrival &&
        !(d > 397 && d < 472) &&
        !(d > 1349 && d < 1445) &&
        !(d > 734 && d < 776) &&
        !(d > 1160 && d < 1192)
      )
        fixtures(a, s, kind, d / 24)
      // Curves reflect the actual spline instead of a fixed sequence of turns.
      if (d % 12 === 0 && !hanRails && !launch && !arrival && d > 33 && d < L - 40) {
        const k = fs[(d + 12) / 2].dir.dot(fs[(d - 12) / 2].r)
        if (Math.abs(k) > 0.254 && Math.sign(k) === -s) {
          const p = (x, y, z = 0) => a.at(x * s, y, z)
          beam(p(7.72, 0.17), p(7.72, 1.8), 0.06, navy, silver)
          face(p(7, 1.03), p(8.38, 1.03), p(8.38, 2.32), p(7, 2.32), navy)
          for (const m of edges) {
            const q = (x, y) => p(x, 1.67 + y * m, -0.057)
            face(q(7.08, 0), q(7.63, 0.52), q(8.09, 0.52), q(7.57, 0), lit)
          }
        }
      }
    }
    if (viaduct && d % 24 === 0) {
      for (const [z, ink] of [
        [0, navy],
        [0.13, silver],
      ]) {
        const p = (x, u) => a.at(x, 0.013, z + u)
        face(p(-6.15, 0), p(6.15, 0), p(6.15, 0.096), p(-6.15, 0.096), ink)
      }
    }
    if (d % 80 === 78 || d === TAKEOFF - 2 || d === L - 2) batch()
    if (d % 240 === 238 || d === L - 2) finishSurface()
  }

  // Grid slots correspond to the six actual starting lanes, not extra pickups.
  function rect(d, z, lo, hi, h, ink) {
    const a = frame(d),
      b = frame(z)
    face(a.at(lo, h), a.at(hi, h), b.at(hi, h), b.at(lo, h), ink)
  }
  for (const [d, x] of [
    [0, 0],
    [4.9, -3.15],
    [3.2, 3.17],
    [9, 2.37],
    [13.6, -2.6],
    [16.7, 0.5],
  ]) {
    rect(d + 1.45, d + 1.59, x - 1.16, x + 1.16, 0.028, '#ffdf92')
    for (const s of edges)
      rect(d + 0.33, d + 1.45, x + s * 1.16, x + s * 1.04, 0.028, '#f1e9ce')
  }
  for (let row = 0; row < 4; row++)
    for (let i = -10; i < 10; i++)
      rect(
        row * 0.6 - 1.2,
        (row + 1) * 0.6 - 1.2,
        i * 0.61,
        (i + 1) * 0.61,
        0.037,
        (i + row) % 2 ? '#f9f6e8' : navy,
      )
  for (const s of edges) rect(s * 1.22, s * 1.38, -6.1, 6.1, 0.027, '#f1c363')
  for (const d of [TAKEOFF - 14, TAKEOFF - 8, LANDING + 6, LANDING + 12]) {
    const a = frame(d)
    const landing = d > TAKEOFF
    for (const s of edges) {
      const p = (x, y, z = 0) => a.at(s * x, y, z)
      const h = d === TAKEOFF - 8 || d === LANDING + 6 ? 4.1 : 2.58
      const ink = landing ? '#39cbdd' : '#efa832'
      beam(p(7.52, 0.18), p(7.52, h), 0.28, navy, ink, '#34526b')
      beam(p(7.52, h), p(6.82, h + 0.68), 0.19, ink, milk, ink)
      beam(
        p(7.53, h - 0.68, -0.31),
        p(7.53, h - 0.12, -0.31),
        0.205,
        ink,
        milk,
        ink,
      )
      for (let i = 0; i < 3; i++) {
        const q = (x, y) => p(x, y, -0.31)
        const y = 0.79 + i * 0.38
        face(
          q(7.3, y),
          q(7.73, y + 0.18),
          q(7.73, y + 0.36),
          q(7.3, y + 0.18),
          milk,
        )
      }
    }
  }
  for (const end of [TAKEOFF, LANDING]) {
    const a = frame(end)
    const p = (x, y) => a.at(x, y)
    face(p(-7.58, -0.84), p(7.58, -0.84), p(7.58, 0), p(-7.58, 0), navy)
    for (const j of [-1, 1]) {
      const len = end === TAKEOFF ? -1 : 1
      const ink = end === TAKEOFF ? '#ffcf52' : '#6df3ec'
      for (let i = 0; i < 3; i++)
        rect(
          end + len * (0.15 + i * 0.64),
          end + len * (0.44 + i * 0.64),
          j * 0.18,
          j * 5.92,
          0.02,
          ink,
        )
    }
  }
  batch()

  // Fit the turquoise pads to the road at one-metre intervals so their edge
  // and the race simulation agree, even on the climb before the second bridge.
  for (const [d, x] of pads) {
    for (let k = -4; k < 4; k++) {
      rect(d + k, d + k + 1, x - 1.74, x + 1.74, 0.034, '#172d48')
      rect(
        d + k,
        d + k + 1,
        x - 1.54,
        x + 1.54,
        0.039,
        k % 2 ? '#006e85' : '#087e8f',
      )
    }
    for (const s of edges) {
      for (const z of [-4, 0])
        rect(d + z, d + z + 3.75, x + s * 1.55, x + s * 1.67, 0.046, '#79f5df')
      for (let z = -3.33; z < 3; z += 2.33) {
        const p = (X, Z) => frame(d + z + Z).at(x + X * s, 0.058)
        face(p(0, 1.02), p(1.33, 0.01), p(1.33, 0.73), p(0, 1.74), '#c8ffeb')
      }
    }
  }
  batch()
}
