import { courses, ids } from './courses.js'
import { skins, timeLabel } from './lobby-profile.js'
import { animalNames } from './opening.js'
import { catalog } from './powers.js'
import { icon } from './arsenal.js'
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
  let course = linkedCourse ? options.course : 'danang'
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
    if (page === 'race' && container.dataset.coursePreview !== course) {
      container.dataset.coursePreview = course
      container.style.setProperty('--course-art', `url("${art[course]}")`)
      for (const [id, text] of [
        ['garage-course-name', labels[course]],
        ['garage-course-feature', features[course]],
        ['garage-course-length', courses[course].length.toLocaleString('vi-VN') + ' m'],
      ]) {
        const el = $(id)
        if (el) el.textContent = text
      }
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
    if (page === 'race') content.innerHTML = `
      <h1 tabindex="-1">Đua thường</h1><p>6 tay đua · 3 vòng · Có vật phẩm</p>
      <div class="garage-tracklist" aria-label="Các đường đua">${ids.map((id) => `
        <button type="button" data-course="${id}" aria-pressed="${id===course}"><img src="${art[id]}" alt="">
        <span><b>${labels[id]}</b><small>${features[id]}</small></span><em>${courses[id].length.toLocaleString('vi-VN')} m</em></button>`).join('')}</div>
      <button type="button" class="garage-cta garage-cta-small" data-action="start" ${busy?'disabled':''}><span><b>${busy?'ĐANG MỞ ĐƯỜNG ĐUA…':'XUẤT PHÁT'}</b><small>${labels[course]}</small></span><strong aria-hidden="true">❯❯</strong></button>`
    if (page === 'skins') content.innerHTML = `
      <h1 tabindex="-1">Skin</h1><p>Bốn bảng màu có sẵn. Chỉ đổi ngoại hình, không cộng tốc độ.</p>
      <div class="garage-swatches" aria-label="Các skin">${Object.entries(skins).map(([id,s]) => `
        <button type="button" data-skin="${id}" style="--swatch:${s.color}" aria-pressed="${trial===id}"><i aria-hidden="true"></i><b>${s.name}</b><small>${p.skin===id?'Đang trang bị':'Đã sở hữu'}</small></button>`).join('')}</div>
      <p class="garage-skin-desc">${skin.text}</p>
      <button type="button" class="garage-cta garage-cta-small" data-action="equip" ${p.skin===trial?'disabled':''}><span><b>${p.skin===trial?'ĐANG TRANG BỊ':'TRANG BỊ'}</b><small>${skin.name}</small></span><strong aria-hidden="true">✓</strong></button>
      ${trial===p.skin ? '<button type="button" data-action="mounts" class="garage-link">Xem trên thú cưỡi ›</button>' : ''}`
    if (page === 'mounts') content.innerHTML = `
      <h1 tabindex="-1">Thú cưỡi</h1><p>Chọn để trang bị · 9 thú cưỡi</p>
      <div class="garage-collection">${animalNames.map((name,k) => `
        <button type="button" data-mount="${k}" aria-pressed="${p.mount===k}">
          <i aria-hidden="true">${String(k+1).padStart(2,'0')}</i><span>${name}</span>
          <small>${p.mount===k?'Đang cưỡi':'Trang bị'}</small>
        </button>`).join('')}</div>
      <button type="button" data-action="skins" class="garage-link">Đổi skin ›</button>`
    if (page === 'inventory') content.innerHTML = `
      <h1 tabindex="-1">Túi đồ</h1>
      <div class="garage-toggle">
        <button type="button" data-action="mounts" class="garage-link">Thú cưỡi · ${animalNames[p.mount]} ›</button>
        <button type="button" data-action="skins" class="garage-link">Skin · ${skin.name} ›</button>
      </div>
      <p>Vật phẩm nhặt trong trận, không tích trữ sau khi về đích.</p>
      <div class="garage-catalog">${Object.entries(catalog).map(([key,[name,color,desc]])=>
        `<div style="--accent:${color}">${icon(key).replace('<svg ', '<svg width="42" height="42" ')}<span><b>${name}</b><small>${desc}</small></span></div>`
      ).join('')}</div>`
    if (page === 'profile') content.innerHTML = `
      <h1 tabindex="-1">Hồ sơ</h1><p>Hayate · Kỷ lục trên trình duyệt này</p>
      <div class="garage-records">${ids.map(id => {
        const record = store.best(courses[id].record)
        return `<div><span>${labels[id]}</span><b>${record===null?'Chưa có':timeLabel(record)}</b></div>`
      }).join('')}</div><p>Hoàn thành 3 vòng để lưu kỷ lục cá nhân.</p>`
    if (page === 'settings') content.innerHTML = `
      <h1 tabindex="-1">Cài đặt</h1>
      <div class="garage-options">
        <label for="garage-volume">Âm lượng <output id="garage-vol-label">${p.volume}%</output></label>
        <input id="garage-volume" data-pref="volume" type="range" min="0" max="100" step="5" value="${p.volume}">
        <label for="garage-quality">Đồ họa</label><select id="garage-quality" data-pref="graphics"><option value="auto" ${p.graphics==='auto'?'selected':''}>Cân bằng</option><option value="smooth" ${p.graphics==='smooth'?'selected':''}>Ưu tiên mượt</option><option value="sharp" ${p.graphics==='sharp'?'selected':''}>Ưu tiên nét</option></select>
        <label class="garage-check"><span><b>Tự giữ ga</b><small>Có thể phanh bất cứ lúc nào</small></span><input type="checkbox" data-pref="throttle" ${p.throttle?'checked':''}></label>
        <label class="garage-check"><span><b>Cảnh giới thiệu</b><small>Tắt để vào đếm ngược ngay</small></span><input type="checkbox" data-pref="cinematic" ${p.cinematic?'checked':''}></label>
        <label class="garage-check"><span><b>Giảm chuyển động</b><small>Tắt xoay tự động và rung máy quay</small></span><input type="checkbox" data-pref="motion" ${p.motion?'checked':''}></label>
      </div><div class="garage-controls">Bàn phím: W A S D · Shift drift · F vật phẩm<br>Điện thoại: chạm nút lái, ga, drift trên màn hình.</div>`
    if (raceScroll) content.querySelector('.garage-tracklist').scrollTop = raceScroll
    motion()
    options.update?.(p)
    if (focus) focusTitle()
  }
  function open(next, focus = true) {
    if (busy) return
    if (next==='skins' && page!=='skins') trial = store.value.skin
    if (next !== 'mounts') drag = null
    page = next
    status()
    content.scrollTop = 0
    render(focus)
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
    show(id) {
      if (ids.includes(id)) course=id
      document.body.dataset.mode='lobby'
      open('home')
    },
  }
}
