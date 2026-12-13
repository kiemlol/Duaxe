// The Windward Keys. One painted, camera-centred panorama; distances are
// milliradians from the start straight. The arch and the sun flank the gate.
export function paintPirate({ c, turn, half, rand, wrap, gradient, fill, polygon }) {
  const tau = 2 * Math.PI
  const sun = 351
  const band = (y, h, color) => {
    c.fillStyle = color
    c.fillRect(-half - 2, y, turn + 4, h)
  }
  const disc = (x, y, r, color, edge, width) => {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    fill(color, edge, width)
  }
  const dash = (x, y, w, h, color) =>
    polygon([[x - w, y], [x - 0.24 * w, y - h], [x + w, y], [x, y + 0.48 * h]], color)

  band(-half, turn, gradient(-1120, 17, [
    [0, '#142351'], [0.25, '#14428a'], [0.5, '#127dc3'],
    [0.69, '#12b4d8'], [0.8, '#48d8dd'], [0.905, '#b2eddb'],
    [0.97, '#ffe6b2'], [1, '#ffc28b'],
  ]))
  // A single late-afternoon coin of light. Its ring is deliberately inked
  // like the disc over Fuji, with a warmer, yellow interior over the bay.
  const glow = c.createRadialGradient(sun, -173, 95, sun, -173, 936)
  glow.addColorStop(0, '#ffec9bd4')
  glow.addColorStop(0.4, '#ffea9a67')
  glow.addColorStop(1, '#f8ee9f00')
  disc(sun, -173, 937, glow)
  const beams = c.createRadialGradient(sun, -173, 100, sun, -173, 775)
  beams.addColorStop(0, '#fff5a933')
  beams.addColorStop(1, '#fff5a900')
  for (const [a, w] of [[-2.85, .12], [-2.68, .024], [-2.26, .075], [-1.65, .036], [-.68, .15], [-.45, .044], [.07, .036]]) {
    c.save()
    c.translate(sun, -173)
    c.rotate(a)
    polygon([[0, 0], [780, -w * 780], [780, 0]], beams)
    c.restore()
  }
  disc(sun, -173, 106, '#fffde5', '#624751', 3.4)
  disc(sun, -173, 100, gradient(-270, -70, [
    [0, '#ff9731'], [0.53, '#ffce46'], [1, '#fff5a1'],
  ]))

  // Brushed wisps high above the towers; keep a clear patch over the start.
  function stream(x, y, span, depth, slope, tint) {
    wrap(x, span * 1.3, () => {
      c.translate(0, y)
      c.rotate(slope)
      polygon([[-span, 0], [-.17 * span, -depth], [0, -.78 * depth],
        [span, 0], [.31 * span, depth * .24], [-.15 * span, depth * .31]], tint)
      dash(.11 * span, depth * 1.36, .45 * span, depth * .24, tint)
    })
  }
  for (let i = 0; i < 85; ++i) {
    const x = (rand() - .5) * turn, y = -192 - rand() * 710
    stream(x, y, 55 + rand() * 277, 1.6 + rand() * 7, -.07 - rand() * .18, '#cdf7fa87')
  }
  stream(437, -131, 327, 7, -.093, '#fff7d9eb')
  stream(357, -112, 160, 2.6, -.093, '#fff7d9')
  stream(-268, -217, 332, 4.5, -.117, '#fff9ce')
  stream(124, -244, 262, 3, -.09, '#fff0c482')

  // A cumulus grows from the leeward side of a flat anvil. Draw the whole
  // contour at once so the interlocking lobes share one bright silver edge.
  function cloud(x, y, h, stretch, flip, low) {
    wrap(x, h * 2.28 * stretch, () => {
      c.translate(0, y)
      c.scale(h * stretch * flip, h)
      c.beginPath()
      c.moveTo(-1.97, 0)
      c.quadraticCurveTo(-1.53, -.04, -1.31, -.125)
      c.bezierCurveTo(-1.26, -.254, -1.08, -.31, -.94, -.275)
      c.quadraticCurveTo(-.862, -.51, -.695, -.45)
      c.bezierCurveTo(-.736, -.645, -.57, -.782, -.42, -.766)
      c.bezierCurveTo(-.3, -1.1, .21, -1.094, .29, -.813)
      c.bezierCurveTo(.471, -.847, .554, -.69, .51, -.594)
      c.bezierCurveTo(.724, -.643, .875, -.482, .85, -.326)
      c.bezierCurveTo(1.07, -.4, 1.21, -.268, 1.24, -.177)
      c.quadraticCurveTo(1.35, -.21, 1.51, -.094)
      c.lineTo(1.95, -.058)
      c.lineTo(.83, -.034)
      c.lineTo(1.35, .018)
      c.lineTo(.18, .053)
      c.lineTo(-.53, .038)
      c.closePath()
      fill(gradient(-1, .04, [[0, '#fffde1'], [.57, '#ffedc7'], [1, '#ffd3ac']]),
        low ? '#dac3a2' : '#577d9b', (low ? 1 : 1.8) / h)
      c.save()
      c.clip()
      c.beginPath()
      c.moveTo(-1.88, .03)
      c.quadraticCurveTo(-1.3, -.037, -1.18, -.159)
      c.quadraticCurveTo(-1, -.134, -.93, -.224)
      c.quadraticCurveTo(-.66, -.138, -.548, -.396)
      c.bezierCurveTo(-.43, -.315, -.214, -.599, -.315, -.753)
      c.quadraticCurveTo(-.194, -.692, -.2, -.59)
      c.bezierCurveTo(-.064, -.802, .194, -.781, .227, -.938)
      c.quadraticCurveTo(.385, -.801, .258, -.66)
      c.quadraticCurveTo(.537, -.646, .412, -.411)
      c.bezierCurveTo(.704, -.568, .832, -.337, .764, -.247)
      c.quadraticCurveTo(.993, -.294, 1.121, -.148)
      c.quadraticCurveTo(1.344, -.09, 1.896, -.066)
      c.lineTo(1.94, .2)
      c.lineTo(-1.88, .2)
      c.closePath()
      fill(gradient(-.91, .034, [[0, '#d5ebea'], [.55, '#abd7e1'], [1, low ? '#f7cbaa' : '#8ab4d7']]))
      c.beginPath()
      c.moveTo(-1.82, 0)
      c.lineTo(-.49, -.077)
      c.quadraticCurveTo(-.284, -.298, -.063, -.263)
      c.bezierCurveTo(-.058, -.476, .213, -.495, .32, -.353)
      c.quadraticCurveTo(.421, -.4, .524, -.217)
      c.quadraticCurveTo(.695, -.287, .79, -.125)
      c.lineTo(1.81, -.07)
      c.lineTo(.32, -.106)
      c.lineTo(.611, -.022)
      c.closePath()
      fill('#fff3c5a6')
      c.restore()
      dash(-1.31, .055, .73, .011, '#fff1d3')
      dash(.84, .107, .56, .01, '#ffefc0')
    })
  }
  // Cirrus filaments high above the bays are most visible in portrait mode.
  for (const [x, y, w, h] of [[-2241, -430, 364, 37], [-1577, -380, 289, 57],
    [-75, -459, 446, 38], [1172, -396, 344, 49], [2352, -377, 455, 65]]) {
    wrap(x, w * 1.5, () => {
      c.translate(0, y)
      c.rotate(-.16)
      c.scale(w, h)
      c.beginPath()
      c.moveTo(-1, .45)
      c.bezierCurveTo(-.27, .36, -.28, -.32, .13, -.31)
      c.quadraticCurveTo(.45, -.96, .91, -.51)
      c.quadraticCurveTo(.44, -.65, .31, .03)
      c.lineTo(.69, -.09)
      c.quadraticCurveTo(.21, .58, -1, .45)
      fill('#cdf6f63d')
      dash(.44, .63, .65, .042, '#daf7f97b')
    })
  }
  // Low cloud sea behind the cliffs, then distinct towers with blue holes
  // between them. Scale and spacing are independent of foreground islands.
  for (let i = 0; i < 25; ++i) {
    cloud(-half + i * turn / 25, -14 - rand() * 31, 33 + rand() * 62, 1.6, i % 2 ? 1 : -1, true)
  }
  for (const args of [
    [-3050, -79, 196, 1.34, 1], [-2801, -71, 118, 1.03, -1],
    [-2338, -138, 207, 1.09, -1], [-1942, -61, 106, 1.17, 1],
    [-1608, -80, 255, 1.06, 1], [-1313, -63, 136, 1.44, -1],
    [-787, -109, 206, 1.25, 1], [-529, -77, 123, 1.84, -1],
    [-117, -76, 52, 2.37, 1], [737, -73, 169, 1.37, -1],
    [896, -133, 252, 1.06, 1], [1346, -92, 88, 1.94, 1],
    [1771, -91, 194, 1.28, -1], [1958, -79, 126, 1.02, -1],
    [2373, -76, 147, 1.38, 1], [2687, -126, 221, 1.16, -1],
  ]) cloud(...args)

  // Hazy blue ridges. Ridges and their lit slopes use the same random
  // stream on the two edges of the equirectangular texture.
  function ridge(x, w, h, layer) {
    wrap(x, w + 2, () => {
      const pts = [], n = 23
      const trend = (rand() - .5) * .64
      for (let i = 0; i <= n; i++) {
        const t = i * 2 / n - 1
        const top = h * (1 - Math.abs(t) ** 1.45) * (.8 + .19 * Math.cos(i * .8) + rand() * .23 + trend * t)
        pts.push([w * t, 7 - top])
      }
      polygon(pts.concat([[w, 12], [-w, 12]]), gradient(-h, 9, layer
        ? [[0, '#397d9f'], [.48, '#519fae'], [1, '#acdcd1']]
        : [[0, '#7eb4c7'], [1, '#e5dcc1']]))
      c.save()
      c.clip()
      for (let i = 0; i < n; i++) {
        if (pts[i][1] < pts[i + 1][1]) {
          const [u, v] = pts[i]
          polygon([pts[i], pts[i+1], [u - v * .13, 11], [u - 8, v * .51]], '#fff5c03a')
        }
      }
      c.restore()
    })
  }
  for (let i = 0; i < 22; i++) ridge(-half + i * turn / 22, 179 + rand() * 128, 31 + rand() * 45, false)
  for (const [x, w, h] of [
    [-3150, 378, 90], [-2777, 210, 75], [-2152, 227, 83], [-1981, 181, 108],
    [-1523, 319, 67], [-1266, 176, 104], [-876, 241, 106], [-296, 167, 69],
    [162, 186, 50], [704, 221, 110], [976, 288, 86], [1432, 249, 81],
    [1694, 217, 102], [2156, 247, 64], [2506, 269, 96], [2850, 183, 82],
  ]) ridge(x, w, h, true)

  // Windward light cuts warm, pale faces out of indigo columns. A clipped
  // stratum uses the actual cliff line; the caves are openings to the sky.
  const arch = [
    [-196, 8], [-175, -18], [-162, -21], [-157, -49], [-142, -58],
    [-122, -60], [-108, -88], [-112, -108], [-97, -112], [-89, -152],
    [-71, -156], [-58, -176], [-42, -174], [-28, -167], [-10, -165],
    [3, -144], [21, -141], [27, -122], [44, -113], [73, -115],
    [86, -133], [104, -124], [121, -119], [119, -106], [137, -97],
    [143, -39], [157, -29], [154, -16], [190, 9],
    [70, 9], [79, -12], [89, -17], [89, -39], [81, -57],
    [53, -75], [34, -74], [12, -61], [6, -46], [1, -44], [-1, -29],
    [5, -9], [17, 9],
  ]
  const stack = [
    [-106, 8], [-88, -13], [-73, -15], [-58, -35], [-57, -78], [-60, -87],
    [-46, -96], [-39, -133], [-24, -147], [-27, -161], [-9, -176],
    [5, -170], [16, -172], [23, -151], [39, -143], [38, -127],
    [51, -115], [48, -90], [60, -81], [54, -62], [67, -29], [78, -24],
    [85, -11], [103, 8],
  ]
  const crag = [
    [-194, 8], [-170, -17], [-161, -55], [-144, -60], [-143, -90],
    [-125, -89], [-118, -116], [-82, -121], [-64, -150], [-43, -151],
    [-36, -165], [-10, -172], [17, -171], [21, -165], [42, -165],
    [50, -156], [67, -146], [65, -128], [76, -119], [78, -86],
    [90, -82], [103, -92], [118, -85], [117, -73], [121, -62],
    [134, -52], [136, -34], [156, -27], [175, 7],
  ]
  const summit = [
    [-211, 7], [-187, -25], [-168, -31], [-153, -54], [-125, -64],
    [-117, -98], [-93, -104], [-82, -142], [-64, -154], [-39, -150],
    [-21, -169], [-3, -164], [16, -177], [40, -171], [53, -155],
    [61, -141], [73, -134], [82, -115], [74, -70], [101, -61],
    [124, -57], [130, -38], [167, -28], [192, 7],
  ]
  function key(x, shape, sx, sy, detail) {
    wrap(x, 230 * Math.abs(sx), () => {
      c.scale(sx, sy)
      const heavy = sy > .65
      const ink = heavy ? '#213d59' : '#31617b'
      const shade = heavy ? '#223960' : '#375d82'
      const top = shape === arch ? shape.slice(0, 29) : shape
      polygon(shape, gradient(-170, 14, [
        [0, heavy ? '#345271' : '#3d6990'], [.55, heavy ? '#246081' : '#39809e'], [1, '#3bb3b4'],
      ]), ink, 2.9 / sy)
      c.save()
      c.clip()
      for (let i = 1; i < top.length; i++) {
        const a = top[i - 1], b = top[i], [u, v] = a
        const light = b[1] - v > 1
        const run = (u / 6) + rand() * 20 - 10
        const base = u + run
        polygon([a, b, [base + 7, 9], [base - 10, 9]],
          light ? (i % 3 === 0 ? '#76c8bf' : '#4b99a9') : (i % 2 ? shade : '#29496b'))
        if (light) polygon([a, b, [u + 3 + run * .45, v * (.16 + rand() * .45)], [u + 5, v + 12]],
          i % 3 === 0 ? '#ffe3a5' : '#b2dfba')
        else polygon([a, [u + 3, v + 11], [base + 2, 10], [base - 4, 10]], '#16365792')
      }
      // Short ledges, cool reflected undersides and bright mineral seams.
      for (let i = 0; i < 55; i++) {
        const u = rand() * 293 - 146, v = -rand() * 144, w = rand() * 14 + 2
        polygon([[u - w, v], [u + w, v - 2], [u + w * .9, v + 1], [u, v + 2.5]],
          i % 3 ? '#18395f66' : '#f7edb553')
      }
      if (detail === 'skull') {
        // Negative spaces in the weathered headland suggest a sailor's skull.
        polygon([[-73, -112], [-48, -148], [-22, -144], [8, -161], [46, -147],
          [68, -131], [57, -92], [66, -74], [48, -61], [31, -58], [26, -36],
          [7, -32], [-18, -37], [-34, -38], [-39, -62], [-60, -67]], '#8ac4b8')
        polygon([[-73, -112], [-40, -139], [7, -151], [-25, -101], [-43, -87],
          [-27, -69], [-35, -48], [-23, -17], [-69, -37]], '#35678b')
        polygon([[57, -124], [68, -131], [57, -92], [66, -74], [31, -61],
          [44, -77], [38, -90]], '#ffe2ac')
        for (const s of [-1, 1]) {
          c.save()
          c.scale(s, 1)
          polygon([[6, -85], [25, -108], [46, -106], [47, -85],
            [32, -72], [17, -73]], '#183354', '#387793', 4)
          polygon([[18, -75], [33, -77], [47, -86], [36, -69]], '#ceecba')
          c.restore()
        }
        polygon([[-10, -59], [-3, -76], [2, -79], [10, -58], [0, -62]], '#213f5b')
        for (let i = -2; i <= 2; i++) polygon([[i * 10, -32], [i * 10 - 2, -53 + Math.abs(i) * 3], [i * 10 + 4, -31]], '#204661')
        polygon([[3, -160], [9, -136], [5, -133], [13, -116], [9, -132], [16, -135]], '#455b67')
      }
      c.restore()
      // Broken jade shelves sit on the top of each cliff, not at sea level.
      for (let i = 2; i < top.length - 2; i++) {
        const [u, v] = top[i], [z, w] = top[i + 1]
        if (z - u < 7 || Math.abs(w - v) > 22 || v > -23) continue
        polygon([[u - 4, v], [u, v - 5], [z - 4, w - 7], [z + 2, w - 2], [z, w + 6],
          [u + 6, v + 8], [u - 4, v + 4]], '#196071', ink, 1.6)
        polygon([[u - 5, v], [u + 1, v - 7], [u + 6, v - 6], [u + 9, v - 11],
          [z, w - 6], [z + 4, w], [z - 1, w + 3], [u + 2, v + 1]], '#3d9f7c')
        polygon([[u + 3, v - 8], [z - 1, w - 10], [z + 7, w - 3], [z - 3, w - 5]], '#e5e579')
      }
      if (detail === 'falls') {
        for (const [u, v, size] of [[-21, -164, 10], [-9, -167, 4], [80, -78, 6]]) {
          polygon([[u - 5, v - 2], [u + size, v], [u + size + 2, -45], [u + size + 15, 6],
            [u - 12, 6], [u, -54]], '#79e8e9')
          polygon([[u, v], [u + 3, v], [u + 6, -6], [u - 5, 7]], '#ecffe4')
          for (let i = 0; i < 8; i++) disc(u + (rand() - .5) * 38, 1 - rand() * 8, 3 + rand() * 8, '#d0ffefcf')
        }
      }
    })
  }
  key(-2721, stack, -.46, .53)
  key(-2672, stack, -.32, .34)
  key(-2450, crag, -1.14, .68)
  key(-1790, stack, .74, .91)
  key(-1628, stack, -.49, .66)
  key(-1501, crag, .72, .42)
  key(-1125, crag, 1.12, 1.05, 'falls')
  key(-748, stack, -.57, .51)
  key(-398, arch, 1.05, .97)
  key(247, stack, -.4, .34)
  key(676, stack, -.81, .74)
  key(819, stack, .5, .49)
  key(1121, crag, -.66, .53)
  key(1427, summit, -.98, 1.04, 'skull')
  key(1640, stack, -.42, .5)
  key(2125, arch, -1.27, .75)
  key(2383, stack, .64, .84)
  key(2917, crag, -.92, .94, 'falls')

  band(-55, 63, gradient(-55, 8, [[0, '#7beae700'], [.63, '#81efdf3b'], [1, '#abf0cbca']]))
  band(6, half, gradient(6, 32, [
    [0, '#59c4cf'], [.21, '#72dbdf'], [.76, '#97f2f8'], [1, '#93effe'],
  ]))
  for (let i = 0; i < 176; i++) {
    const x = (rand() - .5) * turn
    wrap(x, 74, () => {
      dash(0, 6 + rand() * 19, rand() * 65 + 7, rand() * 2.1 + .9,
        Math.abs(x - sun) < 135 ? '#fff8c4' : '#e0ffffae')
    })
  }
  for (const [x, y, w] of [[-2335, -46, 255], [-1440, -37, 194], [-528, -48, 107],
    [-391, -31, 116], [735, -53, 160], [1476, -24, 224], [2320, -41, 204], [3041, -45, 175]]) {
    stream(x, y, w, 3.8, -.02, '#ffedbe97')
  }

  // Small topsails in the gaps between keys. These are marks on the same
  // painted skyline, well behind the physical galleons alongside the course.
  for (const [x, s] of [[-2886, .8], [-2028, 1.05], [-1976, .54], [-120, -.84], [1924, .82]]) {
    wrap(x, 50, () => {
      c.translate(0, 8)
      c.scale(s, Math.abs(s))
      const hull = '#356077', ivory = '#fff9ce'
      polygon([[-33, -10], [9, -7], [32, -11], [21, 0], [-22, 0]], hull)
      for (const [u, v] of [[-14, -35], [7, -49]]) {
        polygon([[u - 1.5, -7], [u, v - 2], [u + 1, -7]], hull)
        polygon([[u, v - 2], [u + 18, v], [u, v + 4]], '#ce6953')
        c.beginPath()
        c.moveTo(u + 1, v + 7)
        c.quadraticCurveTo(u - 23, -12, u - 18, -12)
        c.lineTo(u + 1, -12)
        c.quadraticCurveTo(u - 4, -21, u + 1, v + 7)
        fill(ivory, '#548196', 1.3)
      }
      polygon([[10, -40], [27, -17], [14, -14]], '#e6b887')
      dash(-5, 0, 46, 1.5, '#e3ffef')
    })
  }

  // Sweeping forked wings, in small loose flocks rather than a tiled pattern.
  for (const [x, y, n, size] of [[-2873, -140, 4, 1], [-2075, -178, 6, 1.15],
    [-1186, -233, 4, .87], [-265, -200, 5, .83], [125, -169, 3, 1.14],
    [972, -187, 5, 1.09], [1868, -126, 4, .76], [2490, -177, 6, .89]]) {
    wrap(x, 250, () => {
      for (let i = 0; i < n; i++) {
        c.save()
        c.translate(i * 31, y + (i - 2) ** 2 * 3 - rand() * 14)
        c.rotate((rand() - .5) * .79)
        const s = (.6 + rand() * .58) * size
        c.scale(s, s)
        c.beginPath()
        c.moveTo(-15, -5)
        c.quadraticCurveTo(-7, -8, 0, 0)
        c.quadraticCurveTo(5, -7, 14, -5)
        c.quadraticCurveTo(5, -4, 1, 4)
        c.quadraticCurveTo(-7, -4, -15, -5)
        fill('#183b5b')
        c.restore()
      }
    })
  }
}
