import { courses, ids } from './courses.js'
import { skins } from './lobby-profile.js'
import { renderCollection } from './lobby-collections.js'
import { renderTracks, renderPostcard } from './lobby-tracks.js'
import { renderCommand } from './lobby-command.js'
import "./lobby-collections.css"
import "./lobby-tracks.css"
import "./lobby-command.css"
import { animalNames } from './opening.js'
import japan from './lobby-art/track-japan.webp?inline'
import egypt from './lobby-art/track-egypt.webp?inline'
import pirate from './lobby-art/track-pirate.webp?inline'
import dino from './lobby-art/track-dino.webp?inline'
import danang from './lobby-art/track-danang.webp?inline'
const art = { japan, egypt, pirate, dino, danang }
const labels = {japan:'Đỉnh Phú Sĩ',egypt:'Thung lũng Anubis',pirate:'Vịnh Hải Tặc',dino:'Đảo Khủng Long',danang:'Đà Nẵng · Sông Hàn'}
const features = {japan:'Cổng chuông & thác cầu vồng',egypt:'Bẫy đá & tượng Anubis',pirate:'Kraken & hải cảng tàu đắm',dino:'T-Rex & miệng núi lửa',danang:'Cầu Rồng & bờ biển Mỹ Khê'}
const $ = id => document.getElementById(id)
export function garage(store, options) {
  const container = $('garage'), content = $('garage-content'), model = $('garage-model')
  const controls = [...container.querySelectorAll('[data-garage-tab]')]
  const linkedCourse = ids.includes(options.course)
  let page = options.mounts ? 'mounts' : linkedCourse ? 'race' : 'home'
  const previous = options.career?.snapshot().recent?.[0]?.courseId
  let course = linkedCourse ? options.course : ids.includes(previous) ? previous : 'danang'
  let item = 'vortex', profilesTab = 'overview', settingsTab = 'play'
  let trial = store.value.skin, busy = false, angle = 0, drag
  let spotlight = 'danang', spotlightTimer
  const spotlights = ['danang', 'dino', 'japan', 'pirate', 'egypt']
  const status = (message = '') => {
    $('garage-status').textContent = message
    $('garage-status').hidden = !message
  }
  const getSkin = () => skins[page === 'skins' ? trial : store.value.skin]
  const focusTitle = () => content.querySelector('h1')?.focus({ preventScroll:true })
  const motion = () => {
    const reduce = store.value.motion || options.systemMotion?.matches
    container.dataset.motion = reduce ? 'reduced' : 'full'
    clearInterval(spotlightTimer)
    if (page !== 'home' || reduce) return
    spotlightTimer = setInterval(() => {
      const tile = content.querySelector('[data-action="feature"]')
      if (!tile || document.hidden || tile.matches(':hover, :focus, :active')) return
      spotlight = spotlights[(spotlights.indexOf(spotlight)+1)%spotlights.length]
      const img = tile.querySelector('img')
      img.src = art[spotlight]
      tile.querySelector('b').textContent = labels[spotlight]
      img.animate([{opacity:.25,scale:1.06}, {opacity:1,scale:1}], {duration:520, easing:'ease-out'})
    }, 7000)
  }
  options.systemMotion?.addEventListener?.('change',motion)
  container.dataset.preview = 'idle'
  function render(focus = false) {
    const raceScroll = page === 'race' ? content.querySelector('.garage-tracklist')?.scrollTop : 0
    container.dataset.page = page
    const career = options.career?.snapshot()
    if (page === 'race' && container.dataset.coursePreview !== course) {
      container.dataset.coursePreview = course
      container.style.setProperty('--course-art', `url("${art[course]}")`)
    }
    const levelBadge = $('garage-level')
    if (levelBadge && career) {
      levelBadge.textContent = `CẤP ${career.level}`
      levelBadge.title = career.title + ' · ' + career.xp + ' XP'
    }
    container.dataset.skin = page==='skins' ? trial : store.value.skin
    const p = store.value, skin = getSkin()
    container.style.setProperty('--livery', skin.color)
    $('garage-mount').textContent = animalNames[p.mount]
    if (page === 'mounts') {
      $('garage-poster').style.backgroundPosition = `${(p.mount%3)*50}% ${Math.floor(p.mount/3)*50}%`
      if (container.dataset.preview !== '3d') model.setAttribute('aria-label', 'Ảnh mẫu: ' + animalNames[p.mount])
    }
    $('garage-equipped').textContent = skins[p.skin].name
    $('garage-back').hidden = page === 'home'
    $('garage-kicker').textContent = {home:'SẢNH CHÍNH', race:'CHỌN ĐƯỜNG ĐUA', mounts:'ĐỘI HÌNH XUẤT PHÁT', skins:'XƯỞNG TÙY CHỈNH', inventory:'BỘ SƯU TẬP', profile:'THÀNH TÍCH CÁ NHÂN', settings:'TÙY CHỌN TRÒ CHƠI'}[page]
    for (const b of controls) b.setAttribute('aria-pressed', String(b.dataset.garageTab === page))
    if (page === 'home') content.innerHTML = `
      <h1 class="sr-only" tabindex="-1">Sảnh chính Sakura Sky Cup</h1>
      <button type="button" class="garage-cta" data-action="race"><span><b>ĐUA THƯỜNG</b><small>Đua với 5 đối thủ máy</small></span><strong aria-hidden="true">❯❯</strong></button>
      <button type="button" class="garage-spotlight" data-action="feature"><img src="${art[spotlight]}" alt=""><span><small>ĐƯỜNG ĐUA NỔI BẬT</small><b>${labels[spotlight]}</b> <i aria-hidden="true">↗</i></span></button>`
    if (page === 'race') {
      const ctx = {course,busy,courses,ids,art,labels,features,p,career,store}
      content.innerHTML = renderTracks(ctx)
      const postcard = container.querySelector('.race-postcard')
      if (postcard) postcard.innerHTML = renderPostcard(ctx)
    }
    if (['mounts','skins','inventory'].includes(page))
      content.innerHTML = renderCollection(page,{p,trial,item})
    if (['profile','settings'].includes(page))
      content.innerHTML = renderCommand(page,{p,career,store,profilesTab,settingsTab,labels,art,animalNames})
    if (raceScroll) content.querySelector('.garage-tracklist').scrollTop = raceScroll
    motion()
    options.update?.(p)
    if (focus) focusTitle()
  }
  function open(next, focus = true) {
    if (busy) return
    if (next==='skins' && page!=='skins') trial = store.value.skin
    if (next !== 'mounts') drag = null
    const changed = next !== page
    page = next
    status()
    content.scrollTop = 0
    render(focus)
    if (changed && page !== 'home' && container.dataset.motion==='full')
      content.animate?.([{opacity:.4,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],
        {duration:210,easing:'cubic-bezier(.2,.7,.3,1)'})
    options.onRoute?.(page)
  }
  function restoreFocus(selector) {
    content.querySelector(selector)?.focus({ preventScroll:true })
  }
  container.addEventListener('click', async (event) => {
    const b = event.target.closest('button')
    if (!b || busy) return
    if (b.dataset.garageTab) return open(b.dataset.garageTab)
    if (b.id === 'garage-back') return open('home')
    const { collectItem, profilesTab:profileTarget, settingsTab:settingsTarget, openCourse, equipTitle } = b.dataset
    if (equipTitle && options.career?.equipTitle(equipTitle)) {
      render()
      status('Đã gắn danh hiệu ' + equipTitle + '.')
      const badge = Array.from(content.querySelectorAll('[data-equip-title]')).find(el=>el.dataset.equipTitle===equipTitle && !el.disabled)
      ;(badge ?? content.querySelector('[data-profiles-tab="missions"]'))?.focus({preventScroll:true})
      return
    }
    if (openCourse && ids.includes(openCourse)) {
      course = openCourse
      return open('race')
    }
    if (collectItem || profileTarget || settingsTarget) {
      if (collectItem) item = collectItem
      if (profileTarget) profilesTab = profileTarget
      if (settingsTarget) settingsTab = settingsTarget
      status()
      if (profileTarget || settingsTarget) content.scrollTop = 0
      render()
      const id = collectItem ? ['collect-item',collectItem] : profileTarget ? ['profiles-tab',profileTarget] : ['settings-tab',settingsTarget]
      return restoreFocus(`[data-${id[0]}="${id[1]}"]`)
    }
    if (b.dataset.course) {
      status()
      course = b.dataset.course
      render()
      return restoreFocus(`[data-course="${course}"]`)
    }
    if (b.dataset.skin) {
      status()
      trial = b.dataset.skin
      render()
      return restoreFocus(`[data-skin="${trial}"]`)
    }
    if (b.dataset.mount != null) {
      store.set({mount:Number(b.dataset.mount)})
      render()
      status('Đã trang bị ' + animalNames[store.value.mount] + '.')
      return restoreFocus(`[data-mount="${store.value.mount}"]`)
    }
    if (b.dataset.action === 'feature') { course = spotlight; return open('race') }
    if (['race','skins','mounts'].includes(b.dataset.action)) return open(b.dataset.action)
    if (b.dataset.action === 'equip') {
      store.set({skin:trial})
      render()
      status('Đã trang bị ' + skins[trial].name + '.')
      return restoreFocus(`[data-skin="${trial}"]`)
    }
    if (b.dataset.action !== 'start') return
    busy = true
    status()
    render()
    content.setAttribute('aria-busy','true')
    try { await options.start(course) }
    catch (error) { status(error?.message || 'Chưa mở được đường đua. Vui lòng thử lại.') }
    finally {
      busy = false
      content.removeAttribute('aria-busy')
      if (document.body.dataset.mode === 'lobby') {
        render()
        restoreFocus('[data-action="start"]')
      }
    }
  })
  function preference(e) {
    const input = e.target
    if (!input.dataset.pref) return
    const value = input.type === 'checkbox' ? input.checked : input.type === 'range' ? Number(input.value) : input.value
    store.set({[input.dataset.pref]:value})
    if (input.type === 'range') $('garage-vol-label').textContent = value + '%'
    if (input.dataset.pref === 'motion') motion()
    options.update?.(store.value)
  }
  content.addEventListener('input', preference)
  model.addEventListener('pointerdown', (e) => {
    if (container.dataset.preview !== '3d') return
    model.setPointerCapture(e.pointerId)
    drag = [e.clientX,angle]
  })
  model.addEventListener('pointermove', (e) => { if (drag) angle = drag[1] + (e.clientX-drag[0])*0.013 })
  model.addEventListener('lostpointercapture', () => { drag = null })
  addEventListener('keydown', (event)=> {
    if (document.body.dataset.mode==='lobby' && event.key==='Escape' && page!=='home') open('home')
  })
  render()
  return {
    model,
    get page() { return page },
    get angle() { return angle },
    preview(status) {
      container.dataset.preview = status
      const note = $('garage-preview-label')
      if (note) note.textContent = status === 'loading' ? 'ĐANG TẢI 3D…' : status === 'poster' ? 'ẢNH MẪU' : ''
      model.setAttribute('aria-label', status === '3d' ? 'Mô hình tay đua. Kéo để xoay.' : 'Ảnh mẫu: ' + animalNames[store.value.mount])
    },
    show(id, next = 'home') {
      if (ids.includes(id)) course=id
      document.body.dataset.mode='lobby'
      if (next==='profile') profilesTab='overview'
      open(next==='profile'?'profile':'home')
    },
  }
}
