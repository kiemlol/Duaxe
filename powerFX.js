import * as T from 'three'
import { scene, frame, altitude, camera, sky } from './world.js'
import { unit, smooth, swirlD, swirlX } from './powers.js'
const { sin, cos, PI } = Math,
  tau = PI * 2
const $ = (id) => document.getElementById(id)
const glow = '#faffdc',
  dark = '#211433',
  mint = '#32ffeb',
  purple = '#913bff'
const sphere = new T.SphereGeometry(1, 16, 12),
  diamond = new T.OctahedronGeometry(1)
function mesh(g, geo, color, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
  )
  g.add(m)
  m.position.set(x, y, z)
  return m
}
function ball(g, c, x, y, z, w, h = w, l = w) {
  const m = mesh(g, sphere, c, x, y, z)
  m.scale.set(w, h, l)
  return m
}
function ring(g, c, r, width, y = 0, length = tau) {
  return mesh(g, new T.TorusGeometry(r, width, 6, 54, length), c, 0, y)
}
function sparkle(g, c, x, y, z, size) {
  const m = mesh(g, diamond, c, x, y, z)
  m.scale.set(size, size * 1.74, size)
  return m
}
function place(g, d, x, h = 0) {
  const f = frame(d)
  g.position.copy(f.at(x, h + altitude(d)))
  g.quaternion.copy(f.q)
  g.scale.setScalar(1)
}
function gate(g) {
  const core = new T.Mesh(
    new T.CircleGeometry(2.48, 64),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { t: { value: 0 }, outlet: { value: 0 } },
      vertexShader:
        'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v; uniform float t; uniform float outlet;
  void main(){
   float r=length(v), a=atan(v.y,v.x)+2.36*log(.12+r)-t*3.2;
   float waves=.47+.53*sin(a*5.+sin(a*3.-r*6.));
   vec3 tint=mix(vec3(.05,.96,.87),vec3(.74,.29,1.),outlet);
   vec3 col=mix(vec3(.10,.035,.28),tint,r*.5+waves*.37);
   col+=vec3(.63,.92,1.)*(smoothstep(.88,1.,r)+.39*pow(abs(waves),6.));
   gl_FragColor=vec4(col,.38+.53*smoothstep(.08,.88,r));
  }`,
    }),
  )
  g.add(core)
  ring(g, dark, 2.55, 0.175)
  const rim = ring(g, mint, 2.54, 0.116)
  ring(g, glow, 2.41, 0.042)
  const runes = new T.Group()
  g.add(runes)
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12
    const m = ring(
      runes,
      j % 3 ? glow : mint,
      2.84,
      j % 3 ? 0.036 : 0.077,
      0,
      0.33,
    )
    m.rotation.z = a
    sparkle(
      runes,
      '#fffac0',
      cos(a - 0.084) * 2.81,
      sin(a - 0.084) * 2.81,
      0,
      0.117,
    ).rotation.z = a - PI / 2
  }
  const streaks = []
  for (let j = 0; j < 18; j++)
    streaks.push(sparkle(g, j % 3 ? glow : mint, 0, 0, 0, 0.07))
  return (e, t, u) => {
    const exit = e.type === 'exit'
    place(g, e.d, e.x, 2.32)
    const open =
      e.type === 'closing'
        ? 1 - smooth(u / 0.39)
        : smooth(u / 0.21) * (1 - smooth(1 - (e.end - t) / 0.29))
    g.scale.setScalar(0.01 + open)
    rim.material.color.set(exit ? '#e99fff' : mint)
    core.material.uniforms.t.value = t
    core.material.uniforms.outlet.value = Number(exit)
    core.visible = !exit
    runes.rotation.z = t * (exit ? -1.62 : 1.62)
    streaks.forEach((m, j) => {
      const a = j * 2.4 + t,
        s = (t * 1.91 + j * 0.38) % 1
      m.position.set(
        cos(a) * (2.32 + s * 0.55),
        sin(a) * (2.32 + s * 0.55),
        s * (exit ? -5 : 3),
      )
      m.scale.set(0.044, 0.054, 0.53 * sin(PI * s))
    })
  }
}
function twister(g) {
  const pieces = []
  for (let k = 0; k < 10; k++) {
    const verts = [],
      indices = []
    for (let j = 0; j <= 48; j++) {
      const w = j / 48,
        a = w * PI * 1.68 + k * 2.43
      const y = 0.11 + k * 0.47 + w * 0.85,
        rad = 0.67 + 0.318 * y + sin(k * 18) * 0.24
      for (let h of [0, 1]) {
        const r = rad + h * 0.27 * sin(PI * w)
        verts.push(
          r * cos(a),
          y + h * (k % 3 ? 0.64 : 0.33) * sin(w * PI),
          r * sin(a),
        )
      }
      const n = j * 2
      if (j) indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setIndex(indices)
    const ribbon = mesh(g, geo, [glow, '#19caee', '#3189f4', mint][k % 4])
    ribbon.material.transparent = true
    ribbon.material.opacity = k % 3 ? 0.77 : 0.95
    ribbon.material.depthWrite = false
    pieces.push(ribbon)
  }
  for (let k = 0; k < 24; k++)
    pieces.push(sparkle(g, k % 4 ? glow : '#ffac2f', 0, 0, 0, 0.108))
  return (e, t, u) => {
    place(g, swirlD(e, u), swirlX(e))
    g.scale.setScalar(smooth(u / 0.17) * smooth((1.7 - u) / 0.44))
    pieces.forEach((o, i) => {
      if (i < 10) o.rotation.y = -(10 + i * 0.31) * t
      else {
        const f = (u * 1.13 + i * 0.245) % 1,
          a = i * 2.97 + u * 9,
          r = 1.07 + f * 2.24
        o.position.set(cos(a) * r, 5.83 * f, sin(a) * r)
        o.rotation.set(a, 0, a)
      }
    })
  }
}
function egg(g) {
  ball(g, '#ffb940', 0, 0.047, 0, 0.92, 0.039, 0.67)
  ball(g, '#fff4cd', 0, 0.095, 0, 0.84, 0.064, 0.63)
  const shell = new T.Group()
  g.add(shell)
  ball(shell, '#ffb539', 0, 0, 0, 0.478, 0.62, 0.478)
  ball(shell, '#fff7d9', 0, 0.079, 0, 0.49, 0.617, 0.49)
  for (const s of [-1, 1])
    ball(shell, dark, s * 0.18, 0.09, 0.438, 0.054, 0.114, 0.048)
  ball(shell, '#ff7113', 0, -0.071, 0.47, 0.115, 0.065, 0.067)
  const halo = ring(g, '#ffd54e', 0.91, 0.022, 0.13)
  halo.rotation.x = PI / 2
  return (e, t, u) => {
    const f = smooth((u - e.delay) / 0.156)
    place(
      g,
      e.fromD + (e.d - e.fromD) * f,
      e.fromX + (e.x - e.fromX) * f,
      (1 - f) * 1.15 + sin(PI * f) * 1.44,
    )
    g.scale.setScalar(smooth((u - e.delay) / 0.077) * smooth((e.end - t) / 0.3))
    shell.position.y = 0.67 + 0.04 * sin(8 * t)
    shell.rotation.set((1 - f) * tau, 0, 0.21 * sin(t * 5))
    halo.scale.setScalar(0.94 + 0.119 * sin(t * 7))
  }
}
function bomb(g) {
  ball(g, '#271136', 0, 0, 0, 0.395)
  ball(g, '#ad58ff', 0.09, 0.17, 0.18, 0.209)
  const tail = []
  for (let k = 0; k < 7; k++)
    tail.push(ball(g, k % 2 ? purple : '#271136', 0, 0, 0, 0.23 - k * 0.023))
  return (e, t, u, rs) => {
    const target = rs[e.to]
    function point(a) {
      const d = e.d + (target.d - e.d) * a
      return frame(d).at(
        e.x + (target.x - e.x) * a,
        altitude(d) + 1.45 + sin(PI * a) * 4.1,
      )
    }
    const f = unit(u / 0.56)
    g.position.copy(point(f))
    tail.forEach((m, i) =>
      m.position.copy(point(Math.max(0, f - 0.017 * (1 + i)))).sub(g.position),
    )
  }
}
function splash(g) {
  const drops = Array.from({ length: 18 }, () => ball(g, dark, 0, 0, 0, 0.16))
  return (e, t, u, rs) => {
    const ink = e.type === 'splash',
      f = unit(u / 0.62)
    const r = rs[e.to]
    place(g, ink ? r.d : e.d, ink ? r.x : e.x, ink ? 1.45 : 0.23)
    drops.forEach((m, i) => {
      const j = i * 2.4
      m.material.color.set(
        ink ? (i % 3 ? '#371458' : '#953cff') : i % 2 ? glow : '#ffac1f',
      )
      m.position.set(
        cos(j) * f * 2.75,
        sin(PI * f) * (1.4 + 0.78 * cos(i)),
        sin(j) * f * 2.35,
      )
      const s = (1 - f) * 0.26
      m.scale.set(s, 2 * s, s)
      m.rotation.z = j
    })
  }
}
function aura(g) {
  const rings = [],
    specks = []
  for (let j = 0; j < 4; j++) {
    const b = ring(g, glow, 1.55, 0.047, 0, 4.66)
    rings.push(b)
  }
  for (let j = 0; j < 14; j++) specks.push(sparkle(g, mint, 0, 0, 0, 0.088))
  return (e, t, u, rs) => {
    const r = rs[e.to],
      swap = e.type === 'swap',
      ink = e.type === 'ink',
      slip = e.type === 'slip'
    place(g, r.d, r.x)
    const color = ink
      ? '#571181'
      : swap
        ? e.side === 1
          ? '#ff9631'
          : mint
        : slip
          ? '#ffd338'
          : '#9c7aff'
    const fade = smooth((e.end - t) / 0.29)
    rings.forEach((m, j) => {
      m.visible = !ink
      m.material.color.set(j % 2 ? color : glow)
      m.rotation.set(
        PI / 2 + 0.16 * sin(j * 3),
        0.13 * cos(j * 2),
        t * 10 + j * 2.4,
      )
      const f = (j * 0.25 + u * 1.89) % 1
      m.position.y = slip ? 0.13 + 0.54 * f : 3.8 * f + 0.16
      m.scale.setScalar((slip ? 1.19 : 1) * (0.73 + 0.34 * fade))
    })
    specks.forEach((m, j) => {
      const a = j * 2.47 + t * 4,
        f = (u * 1.59 + j * 0.153) % 1
      m.material.color.set(j % 2 || ink ? color : glow)
      m.position.set(
        1.53 * cos(a),
        ink ? 2.21 - f * 1.7 : slip ? 0.27 + f : 3.8 * f,
        1.45 * sin(a),
      )
      m.scale.set(0.071, ink ? 0.19 : 0.127, 0.071).multiplyScalar(fade)
    })
  }
}
// Effects are pooled by geometry, and use the race clock so pause and scrubbing work.
export function createPowerFX(rs) {
  const group = new T.Group(),
    pool = {}
  scene.add(group)
  const me = rs[0],
    rear = new T.PerspectiveCamera(55, 3, 0.08, 198)
  const overlay = $('inkScreen'),
    mirror = $('mirror'),
    warp = $('warpScreen')
  const blot =
    '<svg viewBox="-120 -120 240 240"><path fill="#160b28" stroke="#481866" stroke-width="4" d="M-58 -30Q-128 -91 -59 -55Q-30 -33 -37 -76Q-50 -133 -22 -98Q-1 -35 17 -65Q61 -126 42 -66Q32 -38 79 -56Q117 -72 96 -41Q44 -18 78 0Q133 21 95 30Q51 22 64 55Q86 110 47 73Q15 44 9 93Q4 134 -5 89Q-4 44 -40 66Q-96 99 -63 48Q-42 18 -92 27Q-150 24 -99 7Q-43 0 -84 -21Z"/><path fill="#542282" d="M-53 -25Q-33 -4 -51 17Q-36 -3 -6 -12Z"/><ellipse fill="#9e54c5" cx="-28" cy="-27" rx="13" ry="5" transform="rotate(-31)"/><g fill="#1f1033"><circle cx="-111" cy="-56" r="11"/><circle cx="84" cy="87" r="12"/><circle cx="106" cy="61" r="6"/><circle cx="11" cy="-100" r="9"/></g></svg>'
  overlay.innerHTML = blot.repeat(4)
  let showRear = false,
    behind
  function hide() {
    group.visible = false
    overlay.hidden = mirror.hidden = warp.hidden = true
    showRear = false
  }
  function draw(events, t, live) {
    const used = {}
    behind = null
    group.visible = true
    function show(kind, e) {
      const list = (pool[kind] ??= [])
      const n = used[kind] ?? 0
      used[kind] = n + 1
      if (!list[n]) {
        const g = new T.Group()
        group.add(g)
        list.push({
          g,
          update: { egg, bomb, gate, twister, splash, aura }[kind](g),
        })
      }
      list[n].g.visible = true
      list[n].update(e, t, t - e.start, rs)
      if (
        kind === 'twister' &&
        live &&
        !e.owner &&
        swirlD(e, t - e.start) - me.d < -1.5
      ) {
        list[n].g.visible = false
        behind = list[n].g
      }
    }
    const track = events.find((e) => e.type === 'rear')
    showRear = !!track && live && !me.fall
    if (showRear)
      mirror.firstElementChild.textContent = track.focus
        ? 'LỐC XOÁY'
        : 'PHÍA SAU'
    mirror.hidden = !showRear
    for (const e of events) {
      if (t < e.start || t >= e.end || e.type === 'rear') continue
      if (e.type !== 'bomb' && Math.abs(e.d - me.d) > 143) continue
      show(
        {
          gate: 'gate',
          closing: 'gate',
          exit: 'gate',
          vortex: 'twister',
          splash: 'splash',
          crack: 'splash',
        }[e.type] || e.type,
        e,
      )
    }
    for (const r of rs) {
      if (r.fall || Math.abs(r.d - me.d) > 92) continue
      if (r.inkAt + 3.6 > t)
        show('aura', {
          type: 'ink',
          start: r.inkAt,
          end: r.inkAt + 3.6,
          to: r.i,
        })
      const e = r.fx
      if (!e) continue
      const u = t - e.start
      if (e.type === 'vortex') {
        const lift = unit((u - 0.54) / 1.03)
        r.body.position.y +=
          0.78 * sin(PI * unit(u / 0.84)) + 4.5 * sin(lift * PI)
        r.body.rotation.y += tau * 2 * smooth(u / 1.57)
        r.body.rotation.z += 0.48 * sin(u * 12) * sin(PI * unit(u / 1.57))
        r.gesture(-0.2, 0, 1.8, 1.9, 0.53)
      } else if (e.type === 'transit') {
        r.body.scale.setScalar(1 - 0.97 * smooth(u / 0.205))
        r.body.position.y += 0.94 * smooth(u / 0.205)
      } else {
        const len = e.type === 'launch' ? 0.81 : e.type === 'swap' ? 0.73 : 1.45
        show('aura', { ...e, end: e.start + len, to: r.i })
        const f = unit(u / len)
        if (e.type === 'launch') {
          r.body.scale.setScalar(0.14 + 0.86 * smooth(u / 0.17))
          r.body.position.y += 2.15 * sin(PI * f) + 0.91 * (1 - f)
          r.body.rotation.x += 0.31 * cos(PI * f)
        } else if (e.type === 'slip') {
          r.body.rotation.y += tau * 2 * smooth(f) * e.side
          r.body.rotation.z += 0.79 * sin(PI * f) * e.side
          r.pilot.rotation.z += 0.34 * sin(PI * f) * e.side
          r.gesture(0.25, 0, 1.9, 1.4, 0.56)
        } else {
          r.body.position.y += 1.03 * sin(PI * f)
          r.body.rotation.y += e.side * tau * smooth(f)
        }
      }
    }
    for (const [kind, list] of Object.entries(pool))
      for (let j = used[kind] || 0; j < list.length; j++)
        list[j].g.visible = false
    const ink = t - me.inkAt
    overlay.hidden = !live || ink >= 3.6 || ink < 0
    if (!overlay.hidden) {
      overlay.style.opacity = String(0.95 * smooth((3.6 - ink) / 0.86))
      ;[
        [28, 39, 39, -8],
        [67, 60, 35, 24],
        [54, 23, 21, -28],
        [43, 74, 16, 52],
      ].forEach(([x, y, w, a], i) => {
        const s = overlay.children[i].style
        s.left = x + '%'
        s.top = y + ink * (2.4 + i * 0.31) + '%'
        s.width = 'min(' + w + 'vw,' + w * 1.66 + 'vh)'
        s.transform =
          'translate(-50%,-50%) rotate(' +
          a +
          'deg) scale(' +
          (0.4 + 0.6 * smooth((ink - i * 0.03) / 0.1)) +
          ')'
      })
    }
    const effect = me.fx
    warp.hidden =
      !live || !effect || !['transit', 'launch', 'swap'].includes(effect.type)
    if (!warp.hidden) {
      const u = t - effect.start
      warp.style.opacity = String(
        effect.type === 'transit' ? smooth(u / 0.14) : 1 - smooth(u / 0.49),
      )
      warp.style.filter = effect.type === 'swap' ? 'hue-rotate(142deg)' : 'none'
    }
  }
  function focus(cam, e, t) {
    const u = t - e.start
    const center = e.focus
      ? swirlD(e, u)
      : e.d - 6 + smooth((u - 0.21) / 1.53) * 22
    const height = altitude(center)
    cam.position.copy(
      frame(center + 13).at(
        e.focus ? -3.7 : e.x * 0.47,
        (e.focus ? 6.81 : 5.48) + height,
      ),
    )
    cam.lookAt(frame(center).at(e.x * 0.66, (e.focus ? 2.91 : 0.72) + height))
    cam.fov = 42
    cam.updateProjectionMatrix()
  }
  function inset(renderer, e, t) {
    if (!showRear) return
    const rect = mirror.getBoundingClientRect(),
      x = Math.round(rect.left),
      y = Math.round(innerHeight - rect.bottom),
      w = Math.round(rect.width),
      h = Math.round(rect.height)
    rear.aspect = w / h
    focus(rear, e, t)
    if (behind) behind.visible = true
    sky.position.copy(rear.position)
    renderer.setScissorTest(true)
    renderer.setViewport(x, y, w, h)
    renderer.setScissor(x, y, w, h)
    renderer.render(scene, rear)
    renderer.setScissorTest(false)
    renderer.setViewport(0, 0, innerWidth, innerHeight)
    sky.position.copy(camera.position)
  }
  return { draw, hide, inset, focus }
}
