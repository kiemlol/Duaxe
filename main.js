import { courses, ids } from './courses.js'
import { createPowers, locked } from './powers.js'
import { createPowerFX } from './powerFX.js'
import { arsenal } from './arsenal.js'
import { recorder } from './replay.js'
import { film } from './film.js'
import {
  makeOpening,
  animalNames,
  introDuration,
  pop,
  wipe,
} from './opening.js'
import './style.css'
import './presentation.css'
import './powers.css'
import './handling.css'
import './islands.css'
import './lobby.css'
import './career-results.css'
import { createCareer } from './career.js'
import { garage } from './lobby.js'
import { profileStore, qualityRatio, skins, timeLabel } from './lobby-profile.js'
import { showroom, mountPreview, paintLivery, clearMountDye } from './lobby-stage.js'
import {
  launchWindow,
  tiers,
  initialDrive,
  clearSlide,
  slide,
  driftFill,
  draft,
  jumpInput,
  clearJump,
  spinJump,
  impact,
  dynamics,
} from './handling.js'
import { createTrails } from './tracks.js'
import { driveHud } from './driveHud.js'
import { direct, cutaway } from './guardians.js'
import { createGallery } from './gallery.js'
import { progress } from './library.js'
import * as T from 'three'
import {
  scene,
  sky,
  activate,
  getCourse,
  circuit,
  egypt,
  courseId,
  valley,
  camera,
  V,
  L,
  wrap,
  gap,
  bend,
  frame,
  airborne,
  altitude,
  bellHit,
  bellAngle,
  bells,
  fans,
  STUN,
  TAKEOFF,
  LANDING,
  initModels,
  updateWorld,
  parcels,
  pads,
  rider,
  rideHeight,
  swapMounts,
  blossom,
} from './world.js'
const $ = (id) => document.getElementById(id)
const clamp = T.MathUtils.clamp, mix = T.MathUtils.lerp
const link = new URLSearchParams(location.search)
const prefs = profileStore(undefined, link.get('mount'))
const career = createCareer()
if (link.has('mount')) {
  const current = new URL(location.href)
  current.searchParams.delete('mount')
  try { history.replaceState(history.state,'',current.href) } catch {}
}
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)')
const reduced = { get matches() { return prefs.value.motion || systemMotion.matches } }
const queryMap = ids.includes(link.get('map')) ? link.get('map') : null
let renderer, models, lineup, state = 'lobby', firstRequest, lobbyVolume
let raceHandler = id => new Promise((resolve,reject) => { firstRequest({id,resolve,reject}) })
function resize() {
  if (!renderer || state === 'lobby') return
  renderer.setPixelRatio(qualityRatio(prefs.value.graphics,devicePixelRatio,innerWidth))
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
function updateLoadout(p,skin) {
  if (!lineup) return
  const player = lineup[0], previous = player.kind
  if (previous!==p.mount) {
    clearMountDye(player)
    swapMounts(player,lineup.find(r=>r.kind===p.mount))
  }
  paintLivery(player,skin)
}
const setPreview = mountPreview({
  load: prepareModels,
  report: status => lobby.preview(status),
  angle: () => lobby.angle,
})
const lobby = garage(prefs,{
  career,
  course:queryMap,
  mounts:location.hash==='#mounts',
  systemMotion,
  start(id) {
    setPreview(false)
    audio()
    return raceHandler(id)
  },
  update(p) {
    if (lobbyVolume !== p.volume) { lobbyVolume=p.volume; setVolume(p.volume/100) }
    document.body.dataset.throttle=p.throttle?'on':'off'
    // Trial palettes are 2D. Never recolor an AI rig or commit an unconfirmed skin.
    updateLoadout(p,skins[p.skin])
  },
  onRoute: page => {
    setPreview(page === 'mounts')
    if (page !== 'mounts' && location.hash === '#mounts') {
      try { history.replaceState(history.state,'',location.pathname+location.search) } catch {}
    }
  },
})
// Initial deep links are handled after garage() creates its DOM and API.
setPreview(lobby.page === 'mounts')
function prepareModels() {
  return models ??= (async () => {
    if (!renderer) {
      const canvas=$('game')
      if (!canvas.getContext('webgl2', {alpha:true,antialias:true})) throw Error('Thiết bị hoặc trình duyệt này chưa hỗ trợ WebGL 2 để đua.')
      renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
    }
    await initModels()
    lineup=Array.from({length:9},(_,i)=>({i,...rider(i)}))
    updateLoadout(prefs.value,skins[prefs.value.skin])
    return showroom(renderer,lineup[0],lobby.model,()=>reduced.matches,rideHeight)
  })().catch(error=>{models=undefined;throw error})
}
const waitRace=()=>new Promise(resolve=>{
  firstRequest=resolve
})
let pending=waitRace()
let openingRequest
while (true) {
  openingRequest=await pending
  $('loading').hidden=false
  try {
    await prepareModels()
    progress(84,'Đang dựng '+courses[openingRequest.id].name)
    activate(await getCourse(openingRequest.id))
    break
  } catch(error) {
    console.warn(error)
    pending=waitRace()
    $('loading').hidden=true
    openingRequest.reject(new Error(error?.message?.includes('WebGL') ? error.message : 'Chưa thể tải đường đua. Kiểm tra kết nối và thử lại.'))
  }
}
let requestId = 0,
  switching = false
function syncCourse() {
  document.body.classList.toggle('egypt', egypt)
  document.body.dataset.course = courseId
  document.title = courses[courseId].name + ' • Sakura Sky Cup'
  for (const id of ids) $('to-' + id).hidden = id === courseId

}
syncCourse()
function rememberSelection() {
  const url = new URL(location.href)
  url.searchParams.set('map', courseId)
  url.searchParams.delete('mount')
  url.hash = ''
  try {
    history.replaceState(history.state, '', url.href)
  } catch {}
}
function busy(id) {
  switching = !!id
  for (const key of ids.map((key) => 'to-' + key))
    $(key).setAttribute('aria-busy', String(key === id))
  $('startShow').disabled = $('pickRide').disabled = switching
  $('reset').disabled =
    $('resume').disabled =
    $('openHelp').disabled =
    $('galleryButton').disabled =
      switching
}
async function chooseCourse(id) {
  if (!['paused', 'ready'].includes(state)) return
  const target = id.replace(/^to-/, '')
  const token = ++requestId
  $('mapHint').hidden = true
  if (target === courseId) {
    busy(null)
    return true
  }
  busy(id)
  try {
    const next = await getCourse(target)
    if (token !== requestId || !['paused', 'ready'].includes(state)) return
    // Keep the last frame on screen until the entire new course is usable.
    activate(next)
    reset()
    syncCourse()
    rememberSelection()
    petals.material.color.set(courses[courseId].color)
    lines.visible = petals.visible = false
    opening.restart()
    draw()
    pop($('startShow'))
    $('game').animate([{ opacity: 0.76 }, { opacity: 1 }], {
      duration: 175,
      easing: 'ease-out',
    })
    note(egypt ? 392 : 523, 0.2, 0.13)
    return true
  } catch (error) {
    console.error(error)
    if (token === requestId) {
      $('mapHint').textContent = 'Chưa thể mở đường đua. Vui lòng chọn lại.'
      $('mapHint').hidden = false
    }
  } finally {
    if (token === requestId) busy(null)
  }
}
for (const id of ids.map((key) => 'to-' + key))
  $(id).onclick = () => chooseCourse(id)
const names = ['HAYATE', 'KITSUNE', 'KABUTO', 'RYU', 'TANUKI', 'KOI'],
  colors = ['#fff1c9', '#ff973c', '#8872f5', '#32d2ae', '#f4579a', '#51c5ec']
const racers = names.map((name, i) => {
  const row = document.createElement('div')
  row.className = 'row' + (i ? '' : ' me')
  row.innerHTML =
    '<b></b><canvas class="flower" width="44" height="44"></canvas>' + name
  blossom(row.children[1].getContext('2d'), 22, 22, 21, colors[i])
  $('board').append(row)
  return Object.assign(lineup[i], { name, row })
})
const me = racers[0],
  map = $('map').getContext('2d')
let prevState,
  clock,
  time = 0,
  speed,
  steer,
  drift,
  boost,
  energy,
  dizzy,
  heat,
  noticeTime,
  spin,
  launch,
  lap,
  rank,
  usedPad
let bump = 0
const keys = new Set()
const fingers = new Map()
function clearInput() {
  keys.clear()
  fingers.clear()
  $('slideKey').classList.remove('held')
}
const drive = initialDrive(),
  tracks = createTrails(racers),
  dashboard = driveHud()
const opening = makeOpening(renderer, racers)
const reel = recorder(racers)
const powers = createPowers(racers, announce),
  visuals = createPowerFX(racers),
  showItem = arsenal()
let lapUntil = 0,
  stageClock = 0,
  goUntil = 0,
  autoGas = false,
  previousLamp = '',
  post = null
function mode(next) {
  state = next
  if (!['racing', 'replay', 'finishShot'].includes(next)) {
    visuals.hide()
    tracks.hide()
    for (const r of racers) r.body.scale.setScalar(1)
  }
  if (next === 'ready' || next === 'intro') {
    valley?.update(0)
    for (const r of racers) r.shadow.scale.set(0.97, 1.16, 1)
  }
  document.body.dataset.mode = next
  if(next==='ready') resize()
  $('film').hidden = !['intro', 'finishShot'].includes(next)
  $('player').hidden = next !== 'replay'
  $('results').hidden = next !== 'awards'
  if (['intro', 'count', 'ready'].includes(next))
    $('cast').hidden = $('warning').hidden = true
  $('rideTitle').textContent = animalNames[me.kind].toUpperCase()
  $('signal').hidden = next !== 'count'
  $('lastLap').hidden = $('photo').hidden = true
}
function setLamps(num) {
  if (previousLamp === num) return
  previousLamp = num
  const panel = $('signal')
  panel.hidden = false
  panel.classList.toggle('go', !num)
  panel
    .querySelectorAll('i')
    .forEach((el, k) => el.classList.toggle('on', k < 4 - num))
  panel.querySelector('strong').textContent = num || 'GO!'
  dashboard.lights(launch, drive, down('KeyW', 'ArrowUp'))
  pop(panel.querySelector('strong'))
}
function startIntro() {
  audio()
  if (!prefs.value.cinematic) {
    autoGas = true
    countdown()
    return
  }
  mode('intro')
  opening.restart()
  stageClock = 0
  autoGas = true
  wipe()
  chord(294)
}
function countdown() {
  career.beginRace()
  mode('count')
  stageClock = 0
  launch = 3
  previousLamp = ''
  setLamps(3)
  note(440)
  $('gasLabel').textContent = 'TĂNG TỐC'
}
$('startShow').onclick = startIntro
$('pickRide').onclick = () => {
  audio()
  showGallery()
}
$('skip').onclick = () => (state === 'intro' ? countdown() : post?.skip())

function reset() {
  career.cancelRace()
  $('mapHint').hidden = true
  valley?.reset()
  lapUntil = goUntil = stageClock = 0
  reel.clear()
  autoGas = false
  post?.clear()
  $('cast').hidden = $('warning').hidden = true
  racers.forEach((r, i) =>
    Object.assign(r, {
      d: [0, 4.9, 3.2, 9, 13.6, 16.7][i],
      x: [0, -3.15, 3.17, 2.37, -2.6, 0.5][i],
      v: 0,
      slow: 0,
      gait: i * 0.193,
      idle: i * 0.19,
      stun: 0,
      finish: null,
      fall: null,
      safe: 0,
      returned: false,
    }),
  )
  parcels.forEach((p) => (p.ready = 0))
  speed = steer = drift = boost = dizzy = heat = clock = noticeTime = spin = 0
  bump = 0
  usedPad = -1
  lap = 1
  energy = 1
  Object.assign(drive, initialDrive())
  tracks.clear()
  dashboard.reset()
  powers.reset()
  showItem(null)
  launch = 0
  mode('ready')
  $('gasLabel').textContent = 'XUẤT PHÁT'
  clearInput()
  $('menu').close()
  $('notice').textContent = ''
}
reset()
const format = timeLabel
function standings() {
  let sorted = [...racers].sort((a, b) =>
    a.finish && b.finish ? a.finish - b.finish : b.d - a.d,
  )
  rank = sorted.indexOf(me) + 1
  for (let [i, r] of sorted.entries()) {
    r.row.style.order = i
    r.row.firstElementChild.textContent = i + 1
  }
  $('rank').textContent = rank
  $('timer').textContent = format(clock)
  $('lap').textContent = lap + ' / 3'
  $('km').textContent = Math.round(speed * 3.6)
  for (let [id, n] of Object.entries({
    energy,
    heat,
    dizzy: dizzy / (me.stun > 0 ? STUN : 1.4),
  }))
    $(id).style.width = clamp(n * 100, 0, 100) + '%'
  $('drift').style.setProperty('--drift', drift * 100 + '%')
  showItem(me.item)
  if (state === 'count')
    dashboard.lights(launch, drive, down('KeyW', 'ArrowUp'))
  if (state === 'racing')
    dashboard.race(drive, clock, wrap(me.d), TAKEOFF, LANDING, me, heat)
}
function minimap() {
  map.clearRect(0, 0, 352, 352)
  const xy = (p) =>
    courseId === 'danang'
      ? [77 + p.x * 0.49, 232 + p.z * 0.49]
      : courses[courseId].path
      ? courseId === 'dino'
        ? [49 + p.x * 0.46, 250 + p.z * 0.46]
        : [89 + p.x * 0.47, 202 + p.z * 0.47]
      : egypt
        ? [47 + p.x * 0.576, 253 + p.z * 0.576]
        : [67 + p.x * 0.547, 278 + p.z * 0.547]
  map.beginPath()
  map.lineJoin = 'round'
  circuit.forEach((p) => map.lineTo(...xy(p)))
  map.closePath()
  for (let [w, c] of [
    [27, '#171425'],
    [19, '#fff3d0'],
    [4, '#905e57'],
  ]) {
    map.strokeStyle = c
    map.lineWidth = w
    map.stroke()
  }
  if (courseId === 'danang') {
    map.save()
    map.lineCap = 'round'
    const legs = [[0,83,'#f0c476'],[83,145,'#ee9b5c'],[145,227,'#5ac7d2'],
      [227,278,'#92be85'],[278,330,'#dc88ab'],[330,360,'#f0c476']]
    for (const [start,end,color] of legs) {
      map.beginPath()
      for(let i=start;i<=end;i++) map.lineTo(...xy(circuit[i]))
      map.strokeStyle=color
      map.lineWidth=9
      map.stroke()
    }
    const [x,y]=xy(circuit[0])
    map.fillStyle='#1c2947'
    map.fillRect(x-9,y-7,18,14)
    map.fillStyle='#fff4d6'
    for(let row=0;row<2;row++)for(let col=0;col<4;col++)
      if((row+col)%2===0)map.fillRect(x-8+col*4,y-6+row*6,4,6)
    map.restore()
  }
  if (valley)
    for (const s of valley.sites) {
      const [x, y] = xy(s.base.p)
      map.fillStyle = s.live ? '#ff331d' : '#f4b81e'
      map.strokeStyle = '#102443'
      map.lineWidth = 3
      map.beginPath()
      map.arc(x, y, 8, 0, 7)
      map.fill()
      map.stroke()
    }
  for (let r of [...racers].reverse()) {
    const [x, y] = xy(frame(r.d).p)
    map.beginPath()
    map.arc(x, y, r.i ? 9 : 16, 0, Math.PI * 2)
    map.fillStyle = r.i ? colors[r.i] : '#d62724'
    map.fill()
    map.lineWidth = 4
    map.strokeStyle = '#21182c'
    map.stroke()
    if (!r.i) blossom(map, x, y, 11, '#fff5d5')
  }
}
function draw(view) {
  if (state === 'ready') {
    opening.home(time)
    return
  }
  if (state === 'intro') {
    opening.intro(stageClock)
    return
  }
  const a = frame(me.d),
    u = wrap(me.d),
    jump = altitude(u)
  valley?.update(clock)
  const events = view?.events || powers.events
  const rear = !me.fall && events.find((o) => o.type === 'rear')
  for (let r of racers) {
    r.body.scale.setScalar(1)
    r.root.visible =
      (rear && Math.abs(r.d - rear.d) < 56) ||
      (valley &&
        valley.sites.some((s) => s.live && Math.abs(gap(s.d - r.d)) < 34)) ||
      (view && Math.abs(gap(r.d - me.d)) < 70) ||
      r === me ||
      (gap(r.d - me.d) > -1.8 && gap(r.d - me.d) < 144)
    if (!r.root.visible) continue
    const b = frame(r.d),
      v = wrap(r.d),
      h = altitude(v)
    r.gesture(
      0.024 * Math.sin(time * 5 + r.i),
      r.i ? 0.16 * Math.sin(time * 2 + r.i) : -steer * 0.21,
    )
    r.pilot.rotation.x = state === 'count' ? -0.17 * (1 - launch / 3) : -0.05
    r.root.position.copy(b.at(r.x))
    r.root.quaternion.copy(b.q)
    r.body.position.y =
      rideHeight[r.kind] + (r.kind ? 0 : Math.sin(time * 4) * 0.052) + h
    r.shadow.visible = !airborne(v)
    if (r.fall) valley.pose(r, clock)
    r.stars.visible = r.stun > 0
    r.stars.rotation.y = time * 4.8
    for (let star of r.stars.children) star.rotation.y = -r.stars.rotation.y
    r.pose(r.gait, r.idle, r.i ? r.v : speed, Math.min(1, h * 1.8))
    r.shadow.scale.set(
      [0.91, 0.69, 0.95, 0.76, 0.75, 0.81, 1.05, 1.345, 0.88][r.kind] -
        h * 0.084,
      [3, 5, 6, 7, 8].includes(r.kind) ? 1.58 : 1.11,
      1,
    )
    r.body.rotation.set(
      (r.kind ? 0 : -0.038) + h * 0.03,
      r.i
        ? r.stun > 0
          ? (4 * Math.PI * r.stun) / STUN
          : Math.sin(time * 2 + r.i) * 0.048
        : spin - steer * 0.194 - drive.yaw * 0.37,
      r.i
        ? 0.019 * Math.sin(time * 3 + r.i)
        : -steer * 0.224 - drive.yaw * 0.103,
    )
    r.pilot.rotation.z = Math.sin(4 * time) * 0.019 - (r.i ? 0 : steer * 0.176)
    r.sash.rotation.set(
      0.22 * Math.cos(time * 12),
      0.22 * Math.sin(time * 8),
      0,
    )
  }
  if (drive.jumpStart >= 0 && jump > 0 && !me.fall) {
    const theta = drive.angle * 2 * Math.PI,
      tuck = Math.sin(Math.PI * drive.angle)
    if (drive.roll) me.body.rotateZ(-theta * drive.roll)
    else me.body.rotateX(-theta)
    me.body.position.y += tuck * 1.23
    me.gesture(-0.4 * tuck, 0, 0.93 * tuck, 1.43 * tuck, 0.41 * tuck)
  }
  const landed = clock - drive.landAt
  if (landed >= 0 && landed < 0.29 && !me.fall)
    me.body.position.y -= 0.19 * Math.sin((landed * Math.PI) / 0.29)
  if (state !== 'count') visuals.draw(events, clock, state === 'racing')
  const raised =
    me.fx?.type === 'vortex'
      ? Math.sin(Math.PI * clamp((clock - me.fx.start) / 1.57, 0, 1))
      : 0
  const flyingOut =
    me.fx?.type === 'launch'
      ? Math.sin(Math.PI * clamp((clock - me.fx.start) / 0.81, 0, 1))
      : 0
  const glide =
    T.MathUtils.smoothstep(u, TAKEOFF - 17, TAKEOFF + 4) *
    (1 - T.MathUtils.smoothstep(u, LANDING - 20, LANDING + 8))
  camera.position.copy(
    a.at(
      me.x * 0.83,
      3.52 +
        raised * 3.04 +
        flyingOut * 1.67 +
        jump * 0.63 +
        0.71 * glide +
        (me.kind >= 6 ? 0.44 : 0),
      -7.39 -
        raised * 4 -
        flyingOut * 2.81 -
        2.55 * glide -
        (me.kind >= 6 ? 0.94 : 0),
    ),
  )
  camera.quaternion.copy(a.q)
  // On the ramp keep the far landing visible while the crane pitches up.
  const lift =
    clamp((u - TAKEOFF + 38) / 25, 0, 1) * clamp((LANDING + 28 - u) / 30, 0, 1)
  camera.rotateX(-0.204 - lift * (0.74 * Math.asin(a.dir.y) + 0.033))
  camera.rotateZ(-steer * 0.062)
  camera.fov =
    57 +
    Math.max(0, 1.35 - camera.aspect) * 34 +
    drive.zoom * (reduced.matches ? 4 : 11.4)
  if (!reduced.matches && !me.fall && (!view || view.lens === 2)) {
    const elapsed = clock - drive.hitAt
    if (elapsed >= 0 && elapsed < 0.32) {
      const j = drive.impact * (1 - elapsed / 0.32) ** 2
      camera.translateX(Math.sin(elapsed * 94) * j * 0.118)
      camera.translateY(Math.sin(elapsed * 127) * j * 0.08)
      camera.rotateZ(Math.sin(elapsed * 77) * j * 0.016)
    }
  }
  camera.updateProjectionMatrix()
  let remote
  if (
    !view ||
    (valley &&
      (me.fall || (view.lens === 0 && ['dog', 'mummy'].includes(view.type))))
  ) {
    remote = valley && direct(valley, racers, camera, clock, gap, view?.site)
    if (view && me.fall && view.lens) {
      const s = me.fall.s
      const focus = me.root.position.clone().addScaledVector(s.base.up, 1.1)
      if (view.lens === 1) {
        camera.position
          .copy(focus)
          .addScaledVector(s.base.up, 14)
          .addScaledVector(s.base.dir, -3)
      } else {
        camera.position
          .copy(focus)
          .addScaledVector(s.base.dir, -6)
          .addScaledVector(s.base.up, 2.79)
      }
      camera.lookAt(focus)
      camera.fov = camera.aspect >= 1 ? 54 : 76
      camera.updateProjectionMatrix()
    }
  } else if (
    view.lens !== 2 &&
    !(
      view.lens === 0 &&
      ['drift', 'vortex', 'portal', 'ink', 'swap', 'eggs'].includes(view.type)
    )
  ) {
    const side = me.x > 0 ? -1 : 1,
      t = view.u,
      wide = Math.max(1, 1.04 / camera.aspect)
    let x,
      y,
      z,
      fov = 44
    if (view.lens === 1) {
      x = me.x + 0.7 * side
      y = 13 + jump
      z = -5
    } else if (view.type === 'finish') {
      x = clamp(me.x + side * (4.71 + 1.1 * t), -5.8, 5.8)
      y = 2.56 + 0.91 * t
      z = 5.26 - 6.21 * t
      fov = me.kind >= 6 ? 52 : 46
    } else if (['jump', 'trick'].includes(view.type)) {
      x = me.x * 0.61 + side * 3.24 * Math.sin(t * Math.PI)
      y = 3.8 + jump * 0.74
      z = -8
      fov = 56
    } else if (view.type === 'hit') {
      x = me.x * 0.55 + side * 3.3
      y = 4.1
      z = -7
      fov = 56
    } else {
      x = clamp(me.x + side * (2.5 + 3 * t), -5.49, 5.49)
      y = 2.61 + 0.92 * t + jump
      z = 6.65 - 3.41 * t
      fov = me.kind >= 6 ? 56 : 49
    }
    camera.position.copy(a.at(x, y, z))
    camera.lookAt(
      a.at(
        me.x,
        (me.kind === 7 ? 1.72 : 1.29) + jump,
        ['jump', 'trick'].includes(view.type) && view.lens === 0 ? 2.84 : 0,
      ),
    )
    camera.fov = fov + Math.min(39, (wide - 1) * 32)
    camera.updateProjectionMatrix()
  }
  if (view?.lens === 0) {
    if (rear && ['eggs', 'vortex'].includes(view.type)) {
      visuals.focus(camera, rear, clock)
    } else if (view.type === 'portal' && me.fx?.type === 'launch') {
      camera.position.copy(a.at(me.x * 0.5 + 3.7, 4.82, 9))
      camera.lookAt(a.at(me.x, 2.75))
      camera.fov = 53
      camera.updateProjectionMatrix()
    }
  }
  if (view?.type === 'rex' && view.lens === 0) valley.replayCamera(camera, me)
  sky.position.copy(camera.position)
  updateWorld(
    view?.site && view.lens === 0 ? view.site.d : me.d,
    time,
    clock,
    !!view || !!rear || !!remote,
  )
  if (!view) {
    standings()
    minimap()
  } else {
    // Keep the tracking lens out of pickups or another racer on a tight pass.
    for (const box of parcels)
      if (
        box.mesh.visible &&
        box.mesh.position.distanceToSquared(camera.position) < 5.4
      )
        box.mesh.visible = false
    for (const other of racers)
      if (
        other.i &&
        other.root.visible &&
        other.root.position
          .clone()
          .addScaledVector(a.up, 1.31)
          .distanceToSquared(camera.position) < 5.68
      )
        other.root.visible = false
  }
  if (state !== 'count') tracks.draw(view?.traces, drive, clock, boost)
  // The rear lens needs the pack behind the player. Keep it out of the chase camera.
  if (rear && !view)
    for (const r of racers) if (r.i && r.d < me.d - 1.8) r.root.visible = false
  renderer.render(scene, camera)
  if (rear && !view) {
    for (const r of racers)
      if (r.i && Math.abs(r.d - rear.d) < 56) r.root.visible = true
    visuals.inset(renderer, rear, clock)
  }
  if (remote && !view) {
    valley.mirror?.()
    cutaway(renderer, scene, sky, camera)
  }
}
onresize = () => {
  if (state === 'lobby') return
  resize()
  if (post?.active()) post.tick(0)
  else if (state === 'gallery') gallery.tick(0)
  else draw()
}
import { audio, note, chord, music, mute, setVolume } from './audio.js'
function announce(msg, len = 1.06) {
  $('notice').textContent = msg
  noticeTime = len
}
function burst(label, tier = 0) {
  drive.burstAt = clock
  drive.burst = label
  drive.burstTier = tier
}
function perfect() {
  if (drive.perfect) return
  drive.armed = false
  drive.perfect = true
  speed = Math.max(speed, 23)
  turbo(1.47, '', 70)
  burst('XUẤT PHÁT HOÀN HẢO', 3)
  chord(523)
}
function turbo(duration, msg, cap = 68, flame = 0) {
  drive.cap = boost ? Math.max(drive.cap, cap) : cap
  drive.flame = flame || drive.flame
  boost = Math.max(boost, duration)
  if (msg) announce(msg, 0.78)
  note(300, 0.53, 0.36, 0, 'sine', 1280)
}
function useItem() {
  if (state !== 'racing' || !me.item || dizzy > 0) return
  me.v = speed
  powers.activate(me, clock)
  showItem(me.item)
}
function pause() {
  if (switching) return
  if (state === 'paused') {
    mode(prevState)
    $('menu').close()
    return
  }
  if (!['ready', 'count', 'racing'].includes(state)) return
  prevState = state
  mode('paused')
  clearInput()
  drive.armed = false
  music(0, false)
  showMenu(
    'TẠM DỪNG',
    'Giữ W hoặc GAS, lái A / D, phanh S. Nhả ga rồi nhấn lại khi vạch xuất phát vào vùng xanh.<br><br>Giữ Shift khi rẽ hoặc trượt ngón từ GAS sang DRIFT. Thả ở nấc xanh, tím hoặc vàng. Bám sát đuôi đối thủ để tăng tốc. Nhấn Q, Shift hoặc FLIP khi bay để nhận thưởng lúc đáp.<br><br>Space hoặc ✦ dùng Hanabi. F hoặc chạm ô quà để dùng vật phẩm.<br><br>' +
      courses[courseId].help,
  )
}
function showMenu(title, content) {
  let m = $('menu')
  m.querySelector('h1').textContent = title
  m.querySelector('article').innerHTML = content
  m.showModal()
}
$('menu').oncancel = (e) => {
  e.preventDefault()
  if (state === 'paused') pause()
}
$('resume').onclick = pause
$('reset').onclick = reset
$('pause').onclick = pause
$('sound').onclick = () => {
  $('waves').setAttribute(
    'd',
    mute() ? 'M15 8Q19 12 15 16M18 5Q25 12 18 19' : 'M15 9L22 16M15 16L22 9',
  )
  note(659)
}
$('item').onclick = useItem
const down = (...list) => list.some((k) => keys.has(k))
function press(k) {
  if ($('itemHelp').open) {
    if (k === 'Escape') $('itemHelp').close()
    return
  }
  if (switching || state === 'lobby') return
  if (state === 'gallery') {
    gallery.key(k)
    return
  }
  audio()
  if (state === 'intro') {
    if (['KeyW', 'ArrowUp', 'Escape', 'Space', 'Enter'].includes(k)) {
      if (k === 'KeyW' || k === 'ArrowUp') keys.add(k)
      countdown()
    }
    return
  }
  if (post?.key(k)) return
  if (k === 'Escape' || k === 'KeyP') {
    pause()
    return
  }
  if (k === 'KeyR') {
    reset()
    return
  }
  if (state === 'paused') return
  const gasPress = (k === 'KeyW' || k === 'ArrowUp') && !down('KeyW', 'ArrowUp')
  keys.add(k)
  if (state === 'count' && gasPress) drive.armed = launch <= launchWindow
  if (state === 'racing' && gasPress && clock < 0.12) perfect()
  if (state === 'ready' && down('KeyW', 'ArrowUp', 'Enter')) {
    if (k === 'Enter') startIntro()
    else countdown()
    return
  }
  if (state !== 'racing') return
  if (k === 'KeyF') useItem()
  if (
    ['KeyQ', 'ShiftLeft', 'ShiftRight', 'TouchSlide'].includes(k) &&
    !me.fall &&
    !me.fx &&
    dizzy <= 0 &&
    speed > 15
  ) {
    const axis =
      Number(down('KeyD', 'ArrowRight')) - Number(down('KeyA', 'ArrowLeft'))
    if (jumpInput(drive, wrap(me.d), TAKEOFF, LANDING, axis, me.kind))
      note(494, 0.45, 0.18, 0, 'triangle', 1320)
  }
  if (
    !me.fall &&
    !locked(me) &&
    k === 'Space' &&
    energy >= 0.999 &&
    dizzy <= 0
  ) {
    energy = 0
    turbo(2.76, 'HANABI!')
    chord()
  }
}
addEventListener('keydown', (e) => {
  if (state === 'lobby') return
  if (e.code === 'Escape' || e.code === 'Space' || e.code.startsWith('Arrow'))
    e.preventDefault()
  if (
    e.code === 'Enter' &&
    document.activeElement?.matches('button:focus-visible')
  )
    return
  if (!e.repeat) press(e.code)
})
function release(key) {
  keys.delete(key)
  if (state === 'count' && !down('KeyW', 'ArrowUp')) drive.armed = false
}
addEventListener('keyup', (e) => release(e.code))
addEventListener('blur', () => {
  clearInput()
  if (state === 'racing' || state === 'count') pause()
})
// Keep throttle captured while the right thumb travels from GAS to DRIFT and back.
function updateThumb() {
  const active = [...fingers.values()].some((p) => p.slide)
  if (active && !keys.has('TouchSlide')) press('TouchSlide')
  if (!active) release('TouchSlide')
  $('slideKey').classList.toggle('held', active)
}
for (const el of document.querySelectorAll('[data-key]')) {
  const key = el.dataset.key
  const pedal = ['ShiftLeft', 'KeyW'].includes(key)
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId)
    const finger = { pedal, slide: key === 'ShiftLeft', key }
    fingers.set(e.pointerId, finger)
    if (!pedal || key === 'KeyW') press(key)
    if (pedal) updateThumb()
  }
  el.onpointermove = (e) => {
    const finger = fingers.get(e.pointerId)
    if (!finger?.pedal || state !== 'racing') return
    const hit = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest('[data-key]')?.dataset.key
    if (hit !== 'ShiftLeft' && hit !== 'KeyW') return
    if (hit === 'KeyW' && finger.key !== 'KeyW') {
      finger.key = 'KeyW'
      press('KeyW')
    }
    finger.slide = hit === 'ShiftLeft'
    updateThumb()
  }
  el.onlostpointercapture = (e) => {
    const finger = fingers.get(e.pointerId)
    if (!finger) return
    fingers.delete(e.pointerId)
    if (finger.pedal) updateThumb()
    if (
      finger.key !== 'ShiftLeft' &&
      ![...fingers.values()].some((f) => f.key === finger.key)
    )
      release(finger.key)
  }
}
oncontextmenu = (e) => e.preventDefault()
function finish() {
  clearInput()
  me.finish = clock - (me.d - L * 3) / Math.max(0.001, speed)
  me.safe = Infinity
  $('flash')
    .getAnimations()
    .forEach((a) => a.cancel())
  // Complete the other racers' runs off camera, including active falls.
  for (let j = 0; j < 5400 && racers.some((r) => !r.finish); j++) {
    clock += 1 / 30
    valley?.tick(racers, clock, () => {})
    moveRivals(1 / 30)
    powers.tick(clock, 1 / 30, true)
  }
  const order = [...racers].sort(
    (a, b) => (a.finish ?? Infinity) - (b.finish ?? Infinity) || b.d - a.d,
  )
  const best = prefs.record(courses[courseId].record, me.finish) ?? me.finish
  const reward = career.recordRace({
    courseId, place: order.indexOf(me) + 1, time: me.finish, mount: me.kind,
  })
  post.finish(order, reel.seal(), best, reward)
}
function paintTake(s, view) {
  ;({ clock, time, speed, steer, boost, drift, spin } = s)
  Object.assign(drive, s.drive)
  effects()
  draw({ ...view, events: s.events, traces: s.traces })
}
function step(dt) {
  time += dt
  for (const r of racers) {
    const velocity = r.i ? r.v : speed
    if (r.kind === 0) {
      r.gait += dt * (0.38 + 0.53 * Math.min(1, velocity / 14))
      continue
    }
    const pace = clamp(velocity / 49, 0, 1.3)
    const hz = [0, 2.55, 3.25, 2.17, 2.48, 1.65, 2.46, 1.29, 1.94][r.kind]
    r.gait += dt * hz * Math.sqrt(pace) * (airborne(r.d) ? 0.3 : 1)
    r.idle += dt * 0.38 * (1 - clamp(pace * 3, 0, 1))
  }
  if (state === 'ready') return
  if (state === 'count') {
    const last = Math.ceil(launch)
    launch -= dt
    if (launch <= 0) {
      mode('racing')
      if (drive.armed && down('KeyW', 'ArrowUp')) perfect()
      setLamps(0)
      goUntil = 0.67
      note(880, 0.6)
      bump = 0
    } else if (Math.ceil(launch) !== last) {
      setLamps(Math.ceil(launch))
      note(440)
    }
    return
  }
  clock += dt
  if (clock >= goUntil) $('signal').hidden = true
  noticeTime -= dt
  if (noticeTime <= 0) $('notice').textContent = ''
  boost = Math.max(0, boost - dt)
  dizzy = Math.max(0, dizzy - dt)
  bump -= dt
  me.stun = Math.max(0, me.stun - dt)
  me.v = speed
  valley?.tick(racers, clock, announce)
  if (valley?.chomped) {
    speed = me.v
    steer = drift = boost = 0
    dizzy = me.stun
    impact(drive, clock, 1)
    valley.chomped = false
  }
  if (me.returned) {
    speed = me.v
    me.returned = false
    $('flash')
      .getAnimations()
      .forEach((a) => a.cancel())
    $('flash').animate([{ opacity: 0.92 }, { opacity: 0 }], { duration: 402 })
  }
  if (me.fall) {
    speed = steer = drift = dizzy = spin = boost = 0
  } else if (locked(me)) {
    steer = drift = spin = boost = dizzy = 0
  } else movePlayer(dt)
  moveRivals(dt)
  me.v = speed
  powers.tick(clock, dt)
  speed = me.v
  if (powers.tryPickup(me, clock) === 'energy') {
    energy = Math.min(1, energy + 0.22)
    note(880)
  }
  if (
    me.fall ||
    locked(me) ||
    dizzy > 0 ||
    me.fx?.type === 'swap' ||
    me.fx?.type === 'launch'
  ) {
    clearSlide(drive)
    clearJump(drive)
    drift = 0
    drive.draft = 0
    drive.leader = -1
  }
  if (me.fx?.type === 'slip' && clock - me.fx.start < dt * 0.5)
    impact(drive, clock, 0.6)
  dynamics(drive, dt, speed, boost)
  tracks.sample(clock, drive)
  updateLap()
  const final = me.d >= L * 3
  reel.push(
    {
      clock,
      time,
      speed,
      steer,
      boost,
      drift,
      spin,
      events: powers.events,
      drive,
      traces: tracks.history,
    },
    final,
  )
  if (final) finish()
}
function movePlayer(dt) {
  const flying = airborne(me.d)
  if (me.stun > 0)
    $('notice').textContent =
      (valley?.hitLabel || 'CHOÁNG') + '  ' + me.stun.toFixed(1) + ' s'
  const gas = down('KeyW', 'ArrowUp', 'TouchSlide') || prefs.value.throttle || (autoGas && clock < 1.8),
    brake = down('KeyS', 'ArrowDown')
  const axis =
    me.stun > 0
      ? 0
      : Number(down('KeyD', 'ArrowRight')) - Number(down('KeyA', 'ArrowLeft'))
  const previousTier = drive.tier
  const released = slide(
    drive,
    dt,
    down('ShiftLeft', 'ShiftRight', 'TouchSlide'),
    axis,
    !flying &&
      !brake &&
      speed > 17 &&
      dizzy <= 0 &&
      drive.jumpStart < 0 &&
      !me.fx,
  )
  const sliding = !!drive.side
  if (released) {
    const level = tiers[released]
    turbo(level.duration, '', level.cap, released)
    burst(level.name + '  +', released)
  } else if (drive.tier > previousTier)
    note([0, 494, 659, 988][drive.tier], 0.29, 0.19, 0, 'sine', 1320)
  drift = driftFill(drive)
  if (
    draft(
      drive,
      racers,
      clock,
      dt,
      gas &&
        !brake &&
        !sliding &&
        !flying &&
        speed > 16 &&
        dizzy <= 0 &&
        !me.fx,
    )
  ) {
    turbo(1.05, '', 63)
    burst('BÁM ĐUÔI  +', 1)
  }
  steer = mix(steer, axis, 1 - Math.exp(-dt * (sliding ? 4.8 : 10)))
  if (sliding) {
    heat += dt * 0.31
  } else {
    drift = 0
    heat = Math.max(0, heat - dt * 0.197)
  }
  if (heat >= 1) {
    heat = drift = boost = 0
    dizzy = 1.4
    announce('QUÁ NHIỆT!')
    note(280, 0.56, 0.26, 0, 'triangle', 70)
  }
  energy = Math.min(1, energy + dt * (sliding ? 0.184 : 0.068))
  let target =
    me.stun > 0
      ? 4
      : brake && !flying
        ? 0
        : dizzy > 0
          ? 24
          : boost > 0
            ? drive.cap
            : gas
              ? sliding
                ? 45
                : 49 + drive.draft * 6.5
              : 0
  speed += clamp(
    target - speed,
    -(brake ? 46 : 19) * dt,
    (boost ? 57 : 26) * dt,
  )
  if (flying) speed = Math.max(speed, 42)
  const curve = flying ? 0 : bend(me.d)
  if (me.stun <= 0 && !flying)
    for (let fan of fans) {
      const z = gap(fan.d - me.d)
      if (Math.abs(z) < 10) me.x -= fan.side * dt * 5.8 * (1 - Math.abs(z) / 10)
    }
  me.x +=
    dt *
    ((steer * (sliding ? 8.1 : 10.61) + drive.yaw * 0.88) *
      Math.min(1, speed * 0.093) -
      curve * speed * 0.425)
  if (Math.abs(me.x) > 5.94) {
    me.x = Math.sign(me.x) * 5.94
    if (!flying && bump <= 0 && speed > 17) {
      impact(drive, clock, 0.78)
      clearSlide(drive)
      drift = 0
      speed *= 0.674
      boost = 0
      heat = Math.min(0.99, heat + 0.235)
      bump = 0.799
      note(132, 0.276, 0.35, 0, 'triangle', 34)
    }
    me.x *= 0.992
  }
  spin = dizzy > 0 ? Math.PI * 4 * (dizzy / (me.stun > 0 ? STUN : 1.4)) : 0
  me.d += speed * dt
  const d = wrap(me.d)
  if (!flying && airborne(d)) {
    speed = Math.max(42, speed)
    note(240, 0.48, 0.215, 0, 'sine', 970)
  } else if (flying && !airborne(d)) {
    if (drive.jumpStart >= 0) {
      drive.landAt = clock
      clearJump(drive)
      impact(drive, clock, 0.32)
      energy = Math.min(1, energy + 0.25)
      turbo(1.35, '', 70)
      burst('NHÀO LỘN  +25%', 3)
      chord(587)
    }
    note(154, 0.24, 0.21, 0, 'triangle', 54)
  }
  if (airborne(d)) spinJump(drive, d, LANDING)
  if (
    me.stun <= 0 &&
    (bellHit(me.x, d, clock) || valley?.stoneHit(me, clock))
  ) {
    impact(drive, clock, 1)
    dizzy = me.stun = courseId !== 'japan' ? 1.36 : STUN
    steer = drift = boost = 0
    speed = 4
    announce((valley?.hitLabel || 'CHOÁNG') + '  ' + me.stun + ' s', me.stun)
    for (let k of [1, 2.01, 2.6, 4.17])
      note(158 * k, 2.41, 0.54 / k, 0, 'sine', 156 * k)
  }
  if (me.stun <= 0 && valley?.takeFestivalBoost?.()) {
    turbo(1.65, 'PHÁO HOA SÔNG HÀN!', 70)
    energy = Math.min(1, energy + 0.2)
  }
  for (let [pos, x] of pads)
    if (
      me.stun <= 0 &&
      Math.abs(pos - d) < 3.8 &&
      Math.abs(x - me.x) < 1.98 &&
      pos !== usedPad
    ) {
      usedPad = pos
      turbo(1.38, 'BOOST!')
      energy = Math.min(1, energy + 0.19)
    }
}
function updateLap() {
  const newLap = Math.min(3, Math.floor(me.d / L) + 1)
  if (newLap !== lap) {
    const goingBack = newLap < lap
    lap = newLap
    if (goingBack) {
      lapUntil = 0
      return
    }
    if (lap === 3) {
      lapUntil = clock + 1.61
      $('lastLap').hidden = false
      pop($('lastLap'))
    } else announce('VÒNG ' + lap + ' / 3', 1.39)
    chord(523)
  }
}
function moveRivals(dt) {
  for (let r of racers.slice(1)) {
    if (r.fall) continue
    if (r.finish) {
      r.v = Math.max(0, r.v - dt * 62)
      r.d += r.v * dt
      continue
    }
    if (locked(r)) {
      if (r.d >= L * 3) r.finish = clock
      continue
    }
    r.slow -= dt
    r.stun = Math.max(0, r.stun - dt)
    const delta = r.d - me.d
    let goal =
      46.61 +
      r.i * 1.194 +
      Math.sin(r.d * 0.028 + r.i) * 2.53 +
      clamp(-delta * 0.04, -4.55, 4.069)
    if (clock - r.inkAt < 3.6) goal *= 0.81
    if (r.slow > 0) goal *= 0.39
    r.v += clamp(goal - r.v, -24 * dt, dt * (16 + r.i))
    if (r.stun > 0) r.v = 4
    r.d += r.v * dt
    if (
      r.stun <= 0 &&
      (bellHit(r.x, r.d, clock) || valley?.stoneHit(r, clock))
    ) {
      r.stun = courseId !== 'japan' ? 1.36 : STUN
      r.v = 4
    }
    if (r.d >= L * 3 && !r.finish)
      r.finish = clock - (r.d - L * 3) / Math.max(0.001, r.v)
    let lane =
      [0, -3.92, 3.9, 1.96, -1.99, 0][r.i] +
      Math.sin(r.d * 0.026 + 2 * r.i) * 1.632
    if (Math.abs(delta) < 5 && Math.abs(lane - me.x) < 1.59) {
      const side = me.x > 4 ? -1 : me.x < -4 ? 1 : r.x < me.x ? -1 : 1
      lane = me.x + side * 1.89
    }
    // Some competitors predict the swing; the others rely on their racing line.
    for (let b of bells) {
      let z = gap(b.d - r.d)
      if (z > 0 && z < 32 && r.i % 2) {
        let predicted =
          6.93 * Math.sin(bellAngle(b, clock + z / Math.max(10, r.v)))
        if (Math.abs(lane - predicted) < 1.93) lane = predicted > 0 ? -2.8 : 2.8
      }
    }
    lane = powers.lane(r, lane, clock)
    if (valley) lane = valley.lane(r, lane, clock)
    if (r.stun <= 0)
      r.x = mix(r.x, lane, 1 - Math.exp(-dt * (Math.abs(delta) < 5 ? 5 : 2)))
    if (
      !me.fall &&
      !locked(me) &&
      me.safe <= clock &&
      r.safe <= clock &&
      Math.abs(delta) < 1.466 &&
      Math.abs(r.x - me.x) < 1.19 &&
      me.stun <= 0 &&
      r.stun <= 0
    ) {
      if (boost > 0) {
        if (r.slow <= 0) impact(drive, clock, 0.28)
        r.slow = 1
      } else if (bump <= 0 && speed > 15) {
        bump = 0.6
        me.x = clamp(me.x + (me.x < r.x ? -0.65 : 0.65), -5.88, 5.88)
        impact(drive, clock, 0.47)
        speed *= 0.929
        note(147, 0.166, 0.2)
      }
    }
  }
}
// Instanced blossom petals around the track and golden speed trails
const fx = new T.Object3D(),
  petals = new T.InstancedMesh(
    new T.CircleGeometry(1, 5),
    new T.MeshBasicMaterial({
      color: courses[courseId].color,
      side: T.DoubleSide,
    }),
    97,
  )
const lines = new T.InstancedMesh(
  new T.BoxGeometry(),
  new T.MeshBasicMaterial({
    color: 0xffea9e,
    transparent: true,
    opacity: 0.84,
  }),
  44,
)
scene.add(petals, lines)
lines.frustumCulled = petals.frustumCulled = false
function effects() {
  let a = frame(me.d)
  petals.visible = !me.fall && (egypt || wrap(me.d) < 917 || wrap(me.d) > 1159)
  for (let i = 0; i < 97; i++) {
    let z = ((((i * 21.772 - me.d - time * 3) % 59) + 59) % 59) - 3,
      x = 12 * Math.sin(i * 115.23 + time * 0.31)
    fx.position.copy(a.at(x, (((i * 13.57 - time * 1.6) % 12) + 12) % 12, z))
    fx.scale.set(egypt ? 0.031 : 0.057, egypt ? 0.055 : 0.114, 0.03)
    fx.rotation.set(i * 33 + time * 2.2, time * 3 + i, i * 0.86 + time)
    fx.updateMatrix()
    petals.setMatrixAt(i, fx.matrix)
  }
  petals.instanceMatrix.needsUpdate = true
  lines.visible = !!boost || drive.draft > 0.05
  if (lines.visible) {
    for (let i = 0; i < 44; i++) {
      const s = i % 2 ? 1 : -1,
        t = (i * 0.371 + time * 2.26) % 1
      fx.position.copy(
        a.at(
          me.x + s * (0.613 + t * 0.85),
          0.52 + altitude(me.d) + Math.sin(i * 5.71 + t) * 0.34,
          -t * 3.58,
        ),
      )
      fx.quaternion.copy(a.q)
      fx.rotateY(s * 0.176)
      fx.scale.set(0.023, 0.024, 0.28 * t)
      fx.updateMatrix()
      lines.setMatrixAt(i, fx.matrix)
    }
    lines.instanceMatrix.needsUpdate = true
    lines.material.color.set(
      drive.flame
        ? tiers[drive.flame].color
        : drive.draft
          ? '#9aefff'
          : '#fff1b4',
    )
  }
}
let returnState
const stable = lineup
post = film(
  renderer,
  stable,
  mode,
  paintTake,
  returnToGarage,
  () => {
    reset()
    autoGas = true
    countdown()
  },
  format,
)
const gallery = createGallery(renderer, stable, (chosen) => {
  if (chosen) {
    prefs.set({mount:chosen.kind})
    updateLoadout(prefs.value,skins[prefs.value.skin])
    rememberSelection()
  }
  mode(returnState)
  if (chosen && state === 'paused') mode(prevState)
  draw()
  if (state === 'paused') {
    $('menu').showModal()
  }
})
function showGallery() {
  if (switching) return
  if (!['ready', 'racing', 'count', 'paused'].includes(state)) return
  if (state === 'racing' || state === 'count') pause()
  returnState = state
  $('menu').close()
  mode('gallery')
  clearInput()
  gallery.open()
}
$('galleryButton').onclick = showGallery
function returnToGarage() {
  if (switching) return
  clearInput()
  $('menu').close()
  reset()
  mode('lobby')
  cancelAnimationFrame(raceFrame)
  const url=new URL(location.href)
  url.searchParams.delete('map')
  url.searchParams.delete('mount')
  url.hash=''
  try { history.replaceState(history.state,'',url.href) } catch {}
  document.title='Sakura Sky Cup • Sảnh chính'
  lobby.show(courseId)
}
$('garageReturn').onclick=$('pauseLobby').onclick=returnToGarage
raceHandler=async id=>{
  $('loading').hidden=false
  try {
    progress(84,'Đang dựng '+courses[id].name)
    const track=await getCourse(id)
    activate(track)
    reset()
    syncCourse()
    petals.material.color.set(courses[id].color)
    lines.visible=petals.visible=false
    rememberSelection()
    startIntro()
    last = performance.now()
    raceFrame = requestAnimationFrame(loop)
  } catch(error) {
    console.warn(error)
    throw Error('Chưa thể tải đường đua. Kiểm tra kết nối và thử lại.')
  } finally { $('loading').hidden=true }
}
rememberSelection()
startIntro()
progress(100,'Sẵn sàng')
$('loading').hidden=true
openingRequest.resolve()
let last = performance.now()
function loop(now) {
  let dt = Math.min(0.16, (now - last) * 0.001)
  last = now
  if (state === 'lobby') return
  if (post.active()) post.tick(dt)
  else if (state === 'gallery') gallery.tick(dt)
  else if (state === 'intro') {
    stageClock += dt
    time += dt
    if (stageClock >= introDuration) {
      countdown()
      effects()
      draw()
    } else {
      opening.intro(stageClock)
      music(0, true, courseId)
    }
  } else if (state !== 'paused') {
    const photo =
      state === 'racing' &&
      speed > 15 &&
      me.d > L * 3 - 13 &&
      racers.some(
        (r) =>
          r.i &&
          Math.abs(me.d - r.d) < 11 &&
          (!r.finish || clock - r.finish < 0.24),
      )
    $('photo').hidden = !photo
    if (photo) dt *= 0.29
    while (dt > 0 && !post.active()) {
      let h = Math.min(dt, 1 / 90)
      step(h)
      dt -= h
    }
    if (post.active()) post.tick(0)
    else {
      $('lastLap').hidden = clock >= lapUntil
      effects()
      draw()
      music(speed, state === 'racing', courseId, lap === 3)
    }
  }
  raceFrame = requestAnimationFrame(loop)
}
let raceFrame = requestAnimationFrame(loop)
