import { courses, ids } from './courses.js'
import { skins, timeLabel } from './lobby-profile.js'
import { animalNames } from './opening.js'
import { catalog } from './powers.js'
import hayate from './lobby-art/hayate.webp?inline'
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
  let page = 'home', course = ids.includes(options.course) ? options.course : 'danang'
  let trial = store.value.skin, busy = false, inventory = 'collection', angle = 0, drag
  const status = (message = '') => {
    $('garage-status').textContent = message
    $('garage-status').hidden = !message
  }
  $('garage-poster').src = hayate
  const getSkin = () => skins[page === 'skins' ? trial : store.value.skin]
  const focusTitle = () => content.querySelector('h1')?.focus({ preventScroll:true })
  function render(focus = false) {
    container.dataset.page = page
    container.dataset.skin = page==='skins' ? trial : store.value.skin
    const p = store.value, skin = getSkin()
    container.style.setProperty('--livery', skin.color)
    $('garage-mount').textContent = animalNames[p.mount]
    $('garage-equipped').textContent = (page === 'skins' && trial !== p.skin ? 'THỬ • ' : '') + skin.name
    $('garage-back').hidden = page === 'home'
    $('garage-kicker').textContent = {home:'TRUNG TÂM ĐIỀU PHỐI', race:'CHỌN ĐƯỜNG ĐUA', skins:'XƯỞNG TÙY CHỈNH', inventory:'BỘ SƯU TẬP', profile:'THÀNH TÍCH CÁ NHÂN', settings:'TÙY CHỌN TRÒ CHƠI'}[page]
    for (const b of controls) b.setAttribute('aria-pressed', String(b.dataset.garageTab === page))
    if (page === 'home') content.innerHTML = `
      <span class="garage-eyebrow">01 / CHẾ ĐỘ CHƠI</span><h1 tabindex="-1">LÊN ĐƯỜNG<span>!</span></h1>
      <p>Qua cổng torii, băng cầu Rồng, thoát khỏi T-Rex. Chọn đường đua của bạn.</p>
      <button type="button" class="garage-cta" data-action="race"><span><b>ĐUA THƯỜNG</b><small>Đua với 5 đối thủ máy</small></span><strong aria-hidden="true">❯❯</strong></button>
      <button type="button" class="garage-spotlight" data-action="feature"><img src="${art.danang}" alt=""><span><small>ĐIỂM ĐẾN NỔI BẬT</small><b>Đà Nẵng · Sông Hàn</b> <i aria-hidden="true">↗</i></span></button>`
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
      <button type="button" class="garage-cta garage-cta-small" data-action="equip" ${p.skin===trial?'disabled':''}><span><b>${p.skin===trial?'ĐANG TRANG BỊ':'TRANG BỊ'}</b><small>${skin.name}</small></span><strong aria-hidden="true">✓</strong></button>`
    if (page === 'inventory') content.innerHTML = `
      <h1 tabindex="-1">Túi đồ</h1>
      <div class="garage-toggle"><button type="button" data-inventory="collection" aria-pressed="${inventory==='collection'}">Thú cưỡi &amp; skin</button><button type="button" data-inventory="items" aria-pressed="${inventory==='items'}">Vật phẩm đua</button></div>
      ${inventory === 'collection' ? `<p>9 thú cưỡi · 4 skin sẵn dùng</p><div class="garage-collection">${animalNames.map((name,k) => `<button type="button" data-mount="${k}" aria-pressed="${p.mount===k}"><i aria-hidden="true">${String(k+1).padStart(2,'0')}</i><span>${name}</span><small>${p.mount===k?'Đang cưỡi':'Trang bị'}</small></button>`).join('')}</div><button type="button" data-action="skins" class="garage-link">Mở bộ sưu tập skin ›</button>` : `<p>Nhặt trong trận, không tích trữ sau khi về đích.</p><div class="garage-catalog">${Object.values(catalog).map(([name,color,desc])=>`<div><b>${name}</b><small>${desc}</small></div>`).join('')}</div>`}
      `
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
    options.update?.(p, skin)
    if (focus) focusTitle()
  }
  function open(next, focus = true) {
    if (busy) return
    if (next==='skins' && page!=='skins') trial = store.value.skin
    page = next
    status()
    render(focus)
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
      trial = b.dataset.skin
      render()
      return restoreFocus(`[data-skin="${trial}"]`)
    }
    if (b.dataset.inventory) {
      inventory = b.dataset.inventory
      render()
      return restoreFocus(`[data-inventory="${inventory}"]`)
    }
    if (b.dataset.mount != null) {
      store.set({mount:Number(b.dataset.mount)})
      render()
      status('Đã trang bị ' + animalNames[store.value.mount] + '.')
      return restoreFocus(`[data-mount="${store.value.mount}"]`)
    }
    if (b.dataset.action === 'feature') { course = 'danang'; return open('race') }
    if (['race','skins'].includes(b.dataset.action)) return open(b.dataset.action)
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
    options.update?.(store.value,getSkin())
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
  if (options.inventory) open('inventory', false)
  else if (options.course) open('race', false)
  else render()
  return {
    model, get angle() { return angle }, get skin() { return getSkin() },
    preview(live) {
      container.dataset.preview = live ? '3d' : 'poster'
      model.setAttribute('aria-label',live ? 'Mô hình tay đua. Kéo để xoay.' : 'Ảnh mẫu Hayate và hạc đỉnh đỏ.')
    },
    show(id) {
      if (ids.includes(id)) course=id
      document.body.dataset.mode='lobby'
      open('home')
    },
  }
}
