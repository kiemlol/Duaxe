// Cylindrical painting, with the sun and dune ridges fixed in world space.
export function desert(size) {
  const el = document.createElement('canvas'),
    w = 4096,
    h = 2048,
    c = el.getContext('2d', { willReadFrequently: true })
  el.width = size
  el.height = size / 2
  c.scale(size / w, size / w)
  let n = 452
  const rnd = () =>
    (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
  const sky = c.createLinearGradient(0, 520, 0, 1112)
  ;['#183474', '#1162a3', '#1ca6c3', '#8de1d3', '#ffe498', '#ffba69'].forEach(
    (v, i) => sky.addColorStop([0, 0.25, 0.45, 0.65, 0.84, 1][i], v),
  )
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  function circle(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    c.fill()
  }
  for (let i = 0; i < 3; i++)
    circle(2316, 851, 113 - 16 * i, ['#ffffc736', '#fffed064', '#fffadb'][i])
  for (let k = 0; k < 220; k++) {
    let x = rnd() * w,
      y = 620 + rnd() * 347,
      l = 21 + rd() * 258
    function rd() {
      return rnd() ** 3
    }
    for (let shift of [-w, 0, w]) {
      c.fillStyle = k % 4 ? '#fffada65' : '#fffacbab'
      c.beginPath()
      c.moveTo(x + shift, y)
      c.lineTo(x + shift + l, y - 9)
      c.lineTo(x + shift + l * 0.42, y + rnd() * 5)
      c.fill()
    }
  }
  for (let k = 0; k < 3; k++) {
    const col = ['#de8874', '#c36a54', '#e79454'][k]
    c.fillStyle = col
    c.beginPath()
    c.moveTo(0, 2048)
    for (let x = 0; x <= 4096; x += 8) {
      let a = (Math.PI * x) / 2048
      const y =
        1008 +
        k * 24 +
        19 * Math.cos(9 * a + k) +
        13 * Math.sin(26 * a + k) +
        6 * Math.sin(41 * a)
      c.lineTo(x, y)
    }
    c.lineTo(4096, h)
    c.fill()
  }
  for (let i = 0; i < 25; i++) {
    let x = rnd() * 4096,
      b = 1070 + 55 * rnd(),
      r = 50 + 101 * rnd()
    for (let dx of [-4096, 0, 4096]) {
      for (let side of [-1, 1]) {
        c.beginPath()
        c.moveTo(x + dx, b - r)
        c.lineTo(x + dx + r * side, b)
        c.lineTo(x + dx + r * 0.25, b)
        c.fillStyle = side > 0 ? '#ed9d57' : '#ac5247'
        c.fill()
      }
    }
  }
  for (let i = 0; i < 11; i++) {
    let y = 1060 + i * 55
    for (let j = 0; j < 2; j++) {
      c.fillStyle = j ? '#ffca75' : '#ef9c52'
      c.beginPath()
      c.moveTo(0, h)
      for (let x = 0; x <= w; x += 16) {
        let a = (x * Math.PI) / 2048
        c.lineTo(
          x,
          y +
            j * 12 +
            (22 + 10 * j) * Math.sin(7 * a + 4 * i) +
            11 * Math.cos(a * 13 + i),
        )
      }
      c.lineTo(w, h)
      c.fill()
    }
  }
  return el
}
