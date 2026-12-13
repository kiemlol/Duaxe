import { desert } from './desert.js'
import { paintPirate } from './landscape-pirate.js'
import { paintDino } from './landscape-dino.js'
import { paintDanang } from './landscape-danang.js'
import * as T from 'three'

// One full turn spans 2π radians. The illustration uses milliradians,
// with north at x=0 and the level horizon at y=0.
const turn = Math.PI * 2000
const half = turn / 2

function panorama(width, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = width / 2
  const c = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  c.translate(width / 2, width / 4)
  c.scale(width / turn, width / turn)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  let seed = 301
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  // Draw edge-crossing strokes on both sides with identical random detail.
  function wrap(x, radius, paint) {
    const start = seed
    for (const offset of [-turn, 0, turn]) {
      if (Math.abs(x + offset) > half + radius) continue
      seed = start
      c.save()
      c.translate(x + offset, 0)
      paint()
      c.restore()
    }
  }
  function gradient(top, bottom, stops) {
    const g = c.createLinearGradient(0, top, 0, bottom)
    for (const [p, col] of stops) g.addColorStop(p, col)
    return g
  }
  function fill(color, ink, line = 1.3) {
    c.fillStyle = color
    c.fill()
    if (ink) {
      c.strokeStyle = ink
      c.lineWidth = line
      c.stroke()
    }
  }
  function polygon(points, color, ink, line) {
    c.beginPath()
    for (let [x, y] of points) c.lineTo(x, y)
    c.closePath()
    fill(color, ink, line)
  }
  paint({ c, turn, half, rand, wrap, gradient, fill, polygon })
  return canvas
}

function paintFuji({ c, rand, wrap, gradient, fill, polygon }) {
  c.fillStyle = gradient(-960, 152, [
    [0, '#123356'],
    [0.32, '#175983'],
    [0.54, '#078799'],
    [0.67, '#32b8b2'],
    [0.79, '#9cddbd'],
    [0.88, '#ffe398'],
    [0.97, '#ffbd80'],
    [1, '#ffe7b1'],
  ])
  c.fillRect(-half - 1, -half, turn + 2, turn + 2)
  const sunX = 321,
    sunY = -201
  const halo = c.createRadialGradient(sunX, sunY, 180, sunX, sunY, 710)
  halo.addColorStop(0, '#ffce7a52')
  halo.addColorStop(1, '#ffe98c00')
  c.fillStyle = halo
  c.fillRect(sunX - 710, sunY - 710, 1420, 1420)
  c.beginPath()
  c.arc(sunX, sunY, 189, 0, Math.PI * 2)
  fill('#fff4ca', '#312330', 4)
  c.beginPath()
  c.arc(sunX, sunY, 183, 0, Math.PI * 2)
  fill(
    gradient(-380, 0, [
      [0, '#ee3620'],
      [0.54, '#ff4922'],
      [1, '#ff782e'],
    ]),
  )
  // Long, tapered streaks above the mountains.
  function streak(x, y, length, thick, slope, tint) {
    wrap(x, length, () => {
      c.translate(0, y)
      c.rotate(slope)
      polygon(
        [
          [-length * 0.54, 0],
          [-length * 0.13, -thick * 0.49],
          [length * 0.046, -thick * 0.4],
          [length * 0.49, 0],
          [length * 0.1, thick * 0.22],
          [0, thick * 0.54],
        ],
        tint,
      )
      polygon(
        [
          [-length * 0.35, thick],
          [length * 0.22, thick * 0.74],
          [-length * 0.19, thick * 1.36],
        ],
        tint,
      )
    })
  }
  for (let i = 0; i < 95; i++) {
    const x = (rand() - 0.5) * turn,
      y = -60 - rand() * 650
    streak(
      x,
      y,
      90 + rand() * 588,
      1 + rand() * 9,
      -rand() * 0.214,
      rand() < 0.45 ? '#fff8dabe' : '#f0fff77a',
    )
  }
  streak(440, -172, 677, 8, -0.092, '#ffe5a5e8')
  streak(135, -145, 544, 3, -0.092, '#fff4cdcc')
  streak(-560, -198, 491, 6, -0.111, '#fff2cc')
  for (let j = 0; j < 9; j++) {
    const x = j * 702 - 2980,
      y = -207 - rand() * 156
    wrap(x, 150, () => {
      for (let i = 0; i < 6; i++) {
        let u = i * 24,
          v = y + Math.abs(i - 2) * 12 + rand() * 17,
          sz = 3 + rand() * 6
        c.beginPath()
        c.moveTo(u - sz, v)
        c.quadraticCurveTo(u - sz * 0.3, v, u, v + sz * 0.44)
        c.quadraticCurveTo(u + sz * 0.6, v - sz * 0.18, u + sz, v)
        c.lineWidth = 1.55
        c.strokeStyle = '#233953ce'
        c.stroke()
      }
    })
  }
  // Jagged snow caps and dark radial ridges, painted from far to near.
  function peak(x, y, w, kind) {
    wrap(x, w + 8, () => {
      let h = 143 - y
      const rim = [],
        snow = []
      let shades =
        kind === 0
          ? ['#387991', '#5a9fa8', '#34647b', '#80b5b9']
          : ['#173959', '#286485', '#102a49', '#2e819d', '#144565']
      const rows = kind ? 45 : 19
      for (let j = 0; j <= rows; j++) {
        let u = (j / rows) * 2 - 1,
          a = Math.abs(u)
        let dx = u * w
        let top =
          y +
          Math.max(0, a - 0.095) ** 0.81 * h * 1.096 +
          (rand() - 0.5) * h * 0.038
        let edge = top + (143 - top) * (0.08 + rand() ** 2 * 0.405)
        rim.push([dx, top])
        snow.push([dx * (1 + ((edge - top) / h) * 0.84), edge])
      }
      c.beginPath()
      for (const p of rim) c.lineTo(...p)
      c.lineTo(w, 165)
      c.lineTo(-w, 165)
      c.closePath()
      fill(shades[0], kind ? '#1d2c39' : '#475365', kind ? 3 : 1.2)
      c.save()
      c.clip()
      for (let i = 0; i < rows; i++) {
        let p = rim[i],
          q = rim[i + 1],
          end = (i - rows / 2) * w * 0.124
        const tone = shades[Math.floor(rand() * shades.length)]
        polygon([p, q, [end + w * 0.123, 165], [end, 165]], tone)
        if (i % 2)
          polygon(
            [p, [end, 153], [end + w * 0.039, 153]],
            kind ? '#4997ae' : '#a6c2be',
          )
      }
      polygon(rim.concat(snow.reverse()), kind ? '#fff6d9' : '#fff1cf')
      for (let i = 1; i < rows; i += 3) {
        let [u, v] = rim[i]
        polygon(
          [
            [u, v + 1],
            [u * 1.19, v + (143 - v) * 0.19],
            [u * 1.69, v + (143 - v) * 0.59],
          ],
          '#b0d4dc',
        )
      }
      c.restore()
    })
  }
  for (let i = 0; i < 24; i++)
    peak(-half + (turn * i) / 24, 28 + rand() * 53, 235 + rand() * 178, 0)
  for (let [x, y, w] of [
    [-2940, -80, 370],
    [-2400, -30, 295],
    [-2160, -138, 349],
    [-1440, -57, 301],
    [-1230, -28, 222],
    [-896, -36, 292],
    [690, 8, 305],
    [1560, -51, 312],
    [1830, -115, 332],
    [2240, -35, 331],
    [2740, -39, 323],
    [-289, -171, 507],
  ])
    peak(x, y, w, 1)
  for (let i = 0; i < 32; i++)
    streak(
      (rand() - 0.5) * turn,
      18 + rand() * 94,
      104 + rand() * 500,
      2 + rand() * 4,
      -0.012,
      '#fff1caa8',
    )
  // Cloud banks are continuous closed silhouettes. Their apparent size
  // increases towards the ground to show the height of the suspended road.
  for (let [row, Y] of [
    86, 104, 133, 183, 259, 358, 521, 747, 1080, 1470,
  ].entries()) {
    const size = 18 * 1.52 ** row
    const count = Math.ceil(turn / size)
    const step = turn / count
    let baseline = Y + size * 0.18
    c.fillStyle = '#ffe3b5'
    c.fillRect(-half - 2, baseline, turn + 4, 1600 - baseline)
    for (let i = 0; i < count; i++) {
      const x = i * step - half + (rand() - 0.5) * step * 0.31
      const y = Y + (rand() - 0.5) * size * 0.46
      const r = size * (0.76 + rand() * 0.62)
      wrap(x, r * 1.5, () => {
        c.save()
        c.translate(0, y)
        c.scale(r, r)
        c.beginPath()
        c.moveTo(-1.1, 0.3)
        c.bezierCurveTo(-1.01, 0.11, -0.89, -0.1, -0.63, -0.04)
        c.bezierCurveTo(-0.49, -0.2, -0.34, -0.21, -0.27, -0.18)
        c.bezierCurveTo(-0.1, -0.54, 0.43, -0.54, 0.53, -0.205)
        c.bezierCurveTo(0.86, -0.26, 0.94, -0.047, 1.12, 0.13)
        c.lineTo(1.13, 0.7)
        c.lineTo(-1.1, 0.7)
        c.closePath()
        fill(
          gradient(-0.4, 0.5, [
            [0, '#fff4ce'],
            [0.54, '#ffe0b0'],
            [1, '#ffbf8f'],
          ]),
          row < 2 ? '#d58f67' : '#995452',
          Math.min(2, 0.68 + row * 0.22) / r,
        )
        c.beginPath()
        c.moveTo(-0.89, 0.32)
        c.bezierCurveTo(-0.75, 0.15, -0.43, 0.32, -0.39, 0.04)
        c.bezierCurveTo(-0.33, 0.12, -0.15, 0.088, -0.1, -0.12)
        c.bezierCurveTo(0.18, -0.015, 0.39, -0.1, 0.43, -0.22)
        c.bezierCurveTo(0.51, -0.03, 0.71, -0.11, 0.91, 0.15)
        c.lineTo(0.89, 0.52)
        c.lineTo(-0.9, 0.52)
        c.closePath()
        fill('#ffbf8f9c')
        c.restore()
      })
    }
  }
}

const landscapes = { pirate: paintPirate, dino: paintDino, danang: paintDanang }

// The course cache retains one painted dome per visited track. Use the original
// 2560 px budget on phones, including wide notched screens at high DPR. Larger
// desktops get a little extra definition without keeping three more 4K maps.
export function createSky(courseId = 'japan') {
  const paint = landscapes[courseId]
  const width = Math.max(innerWidth, innerHeight)
  const size = paint
    ? width > 1360 ? 3072 : 2560
    : width * Math.min(devicePixelRatio, 1.5) <= 1360 ? 2560 : 4096
  const map = new T.CanvasTexture(
    courseId === 'egypt' ? desert(size) : panorama(size, paint || paintFuji),
  )
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  const dome = new T.Mesh(
    new T.SphereGeometry(222, 128, 64),
    new T.MeshBasicMaterial({
      map,
      side: T.BackSide,
      depthWrite: false,
      fog: false,
    }),
  )
  dome.name = 'Horizon'
  dome.scale.x = -1
  dome.rotation.y = -Math.PI / 2
  dome.renderOrder = 100
  return dome
}
