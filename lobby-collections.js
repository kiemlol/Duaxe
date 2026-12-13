import { animalNames } from './opening.js'
import { skins } from './lobby-profile.js'
import { catalog } from './powers.js'
import { icon } from './arsenal.js'

// Character notes, not performance ratings. Ordering matches Mount0…8 and
// the cells of the four Blender contact sheets.
const companions = [
  ['#98dcef', 'Sứ giả mùa xuân', 'Đôi cánh trắng báo hiệu mùa đua mới.'],
  ['#ffab65', 'Tinh linh đền cổ', 'Ba chiếc đuôi như ba đốm lửa giữa rừng.'],
  ['#aaa4ff', 'Vệ sĩ tí hon', 'Chiếc sừng cong kiêu hãnh như mũ võ sĩ.'],
  ['#59daba', 'Chúa đầm lầy', 'Sống lưng đỏ rực nổi bật trên lớp vảy ngọc.'],
  ['#ffe08b', 'Bạn đường tinh nghịch', 'Đi đâu cũng mang theo chiếc lá đội đầu.'],
  ['#ff908f', 'Linh vật may mắn', 'Vảy đỏ trắng gợi màu cờ hội bên sông.'],
  ['#fc8061', 'Kỵ binh sa mạc', 'Bộ giáp đỏ viền vàng và chiếc đuôi vút cao.'],
  ['#5adbdc', 'Hoa tiêu biển sâu', 'Tám xúc tu đồng bộ theo nhịp lõi phát sáng.'],
  ['#ffb6d7', 'Sứ giả đồng cỏ', 'Má hồng, đốm hoa đào và chiếc chuông vàng.'],
]

const tricks = {
  vortex: ['Khống chế', 'Canh lúc đoàn đua tụ lại ở khúc cua để hút được nhiều đối thủ.'],
  eggs: ['Đặt bẫy', 'Đợi người phía sau bám sát rồi thả trứng ngay trên đường họ đang chạy.'],
  ink: ['Cản tầm nhìn', 'Dùng ngay trước đoạn nhiều chướng ngại để đối thủ khó chọn đường né.'],
  portal: ['Bứt phá', 'Mở cổng khi xe đã đi thẳng. Giữ hướng cho tới lúc qua tâm cổng.'],
  swap: ['Vượt hạng', 'Đợi đối thủ phía trước bỏ xa một đoạn rồi đổi chỗ để thu hẹp cách biệt.'],
}

const seal = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5.5 5.5L20 6.8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" fill="none"/></svg>`
const dock = type => `<svg aria-hidden="true" viewBox="0 0 50 50"><use href="#dock-${type}"/></svg>`
const header = (type, title, extra) => `
  <div class="cc-head"><h1 tabindex="-1">${dock(type)}${title}</h1>${extra}</div>`
const route = (action, name, label='') => `
  <button type="button" class="cc-route" data-action="${action}">
    ${dock(action === 'mounts' ? 'mount' : 'skin')}
    <span>${label ? `<small>${label}</small>` : ''}${name}</span>
    <svg class="cc-arrow" aria-hidden="true" viewBox="0 0 14 20"><path d="m3 3 7 7-7 7" fill="none" stroke="currentColor" stroke-width="3"/></svg>
  </button>`
const sprite = n => `<span class="cc-sprite" aria-hidden="true" style="background-position:${(n % 3) * 50}% ${Math.floor(n / 3) * 50}%"></span>`

function mounts(p) {
  const [,role,story] = companions[p.mount]
  return `<div class="cc cc-stable">
    ${header('mount','Thú cưỡi',route('skins','Đổi skin'))}
    <div class="cc-team" role="group" aria-label="Chọn thú cưỡi để trang bị">
      ${animalNames.map((name,n) => `
      <button type="button" class="cc-companion" style="--hue:${companions[n][0]}" data-mount="${n}"
        aria-pressed="${p.mount === n}" aria-label="${name}, ${p.mount === n ? 'đang cưỡi' : 'trang bị'}">
        <span class="cc-index" aria-hidden="true">0${n+1}</span>
        <span class="cc-portrait">${sprite(n)}</span><b>${name}</b>
        ${p.mount === n ? `<span class="cc-seal">${seal}</span>` : ''}
      </button>`).join('')}
    </div>
    <div class="cc-story" aria-live="polite">
      <b>${role}</b><span>${story}</span>
    </div>
  </div>`
}

// Miniature kabuto badges share the paint and scarf swatches with paintLivery.
// The large preview is an actual pre-render, not another WebGL canvas.
const kabuto = `<svg class="cc-kabuto" aria-hidden="true" viewBox="0 0 104 88" stroke="#1b162e" stroke-width="3.5" stroke-linejoin="round">
  <path d="M24 40Q24 8 53 8Q82 9 81 40L92 68 72 78H33L12 68Z" fill="var(--dye)"/>
  <path d="M24 44l-7 13 21 8m43-21 7 13-21 8M14 65l23 7m53-7-23 7" fill="none"/>
  <path d="M30 38h44l-4 28-18 15-18-15Z" fill="#272137"/>
  <path d="M34 47l13 6-2 5-10-5Zm36 0-13 6 2 5 10-5Z" fill="#fff8bd" stroke="none"/>
  <path d="M22 34h60l6 10H16Z" fill="var(--scarf)"/>
  <path d="M31 33Q14 24 12 4l20 17 13 7h14l13-7L92 4Q90 24 73 33Z" fill="#ffcf57"/>
  <path d="M52 13 65 27 52 41 39 27Z" fill="#ffe494"/><path d="M52 20l6 7-6 7-6-7Z" stroke="none" fill="var(--dye)"/>
  <path d="M32 61l20 6 20-6-1 10-19 10-19-10Z" fill="var(--scarf)"/>
</svg>`
function skinWorkshop(p, trial) {
  const id = Object.hasOwn(skins,trial) ? trial : p.skin
  const chosen = skins[id], wearing = p.skin === id
  return `<div class="cc cc-workshop" style="--hue:${chosen.color}">
    ${header('skin','Skin',`<span class="cc-current">Đang dùng <b>${skins[p.skin].name}</b></span>`)}
    <div class="cc-studio">
      <div class="cc-preview" aria-live="polite">
        <div class="cc-scene">${sprite(p.mount)}</div>
        <div class="cc-caption">
          <small>${wearing ? 'ĐANG TRANG BỊ' : 'THỬ MÀU'} · ${animalNames[p.mount]}</small>
          <strong>${chosen.name}</strong><p>${chosen.text}</p>
        </div>
      </div>
      <div class="cc-dyes" role="group" aria-label="Thử màu cho tay đua và thú cưỡi">
        ${Object.entries(skins).map(([key,skin]) => {
          const [dye,scarf] = skin.tint || [0xc33233,0xf44a3e]
          return `<button type="button" class="cc-dye" data-skin="${key}" aria-pressed="${key===id}"
              style="--hue:${skin.color};--dye:#${dye.toString(16).padStart(6,'0')};--scarf:#${scarf.toString(16).padStart(6,'0')}">
            ${kabuto}<span><b>${skin.name}</b><span class="cc-chips" aria-hidden="true"></span></span>
            ${p.skin === key ? `<span class="cc-seal">${seal}</span><span class="sr-only">Đang dùng</span>` : ''}
          </button>`
        }).join('')}
      </div>
      <div class="cc-paint">
        ${route('mounts','Thú cưỡi')}
        <button type="button" class="garage-cta cc-equip" data-action="equip" ${wearing ? 'disabled' : ''}>
          ${wearing ? seal : ''}<b>${wearing ? 'ĐÃ TRANG BỊ' : 'TRANG BỊ'}</b>
        </button>
      </div>
    </div>
  </div>`
}

function inventory(p, item) {
  const key = Object.hasOwn(catalog,item) ? item : 'vortex'
  const [name,hue,description] = catalog[key]
  const [role,tip] = tricks[key]
  return `<div class="cc cc-bag" style="--hue:${hue}">
    ${header('bag','Túi đồ',`<span class="cc-total">${Object.keys(catalog).length} vật phẩm đua</span>`)}
    <div class="cc-guide">
      <div class="cc-slots" role="group" aria-label="Xem cách dùng từng vật phẩm">
        ${Object.entries(catalog).map(([id,[title,color]]) => `
          <button type="button" class="cc-slot" data-collect-item="${id}" aria-label="${title}" aria-pressed="${id===key}" style="--hue:${color}">
            ${icon(id)}<span><b>${title}</b><small>${tricks[id][0]}</small></span>
          </button>`).join('')}
      </div>
      <div class="cc-item" aria-live="polite">
        <div class="cc-banner">
          <div class="cc-power">${icon(key)}</div>
          <div><small>${role}</small><strong>${name}</strong></div>
        </div>
        <div class="cc-notes">
          <p>${description}</p>
          <p class="cc-tip"><b>Mẹo đua</b> ${tip}</p>
        </div>
      </div>
    </div>
    <div class="cc-rules">${icon('empty')}<span>Mỗi trận bắt đầu với túi trống. Nhặt hộp quà, rồi chạm ô vật phẩm hoặc nhấn <b>F</b> để dùng.</span></div>
    <div class="cc-gear">
      ${route('mounts',animalNames[p.mount],'Thú cưỡi')}
      ${route('skins',skins[p.skin].name,'Skin')}
    </div>
  </div>`
}

export function renderCollection(page,{p,trial,item}) {
  if (page === 'mounts') return mounts(p)
  if (page === 'skins') return skinWorkshop(p,trial)
  if (page === 'inventory') return inventory(p,item)
  return ''
}
