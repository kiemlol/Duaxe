import { CatmullRomCurve3, Vector3 } from 'three'
import { timeLabel } from './lobby-profile.js'
import { coursePosters } from './lobby-art/course-posters.js'

// Japan and Egypt still keep their original control points in world.js.
// The other three courses have them on the course itself.
const originalPaths = {
  japan: [[0,0],[0,-105],[38,-221],[16,-344],[60,-444],[208,-480],[303,-401],[315,-225],[419,-121],[388,-19],[226,0],[90,78],[4,72],[0,32]],
  egypt: [[0,0],[0,-90],[48,-171],[1,-265],[35,-363],[137,-408],[224,-351],[310,-416],[438,-397],[456,-300],[383,-218],[441,-125],[410,-21],[306,2],[259,-90],[186,-116],[136,-49],[168,54],[109,121],[12,86],[0,40]],
}
const guides = {
  japan: ['#ffadc8','Cổng chuông','Thác cầu vồng','Né chuông, rồi chỉnh hướng bay giữa hai thác nước.'],
  egypt: ['#ffd062','Đá lăn','Đền Anubis','Khi Anubis đập cầu, lái sang phần cầu còn nguyên.'],
  pirate: ['#63ede2','Mỏ neo','Kraken','Tránh thùng lăn. Khi Kraken nổi lên, rời vùng đỏ trên cầu.'],
  dino: ['#ff9862','T-Rex','Đá rơi','Nhìn gương. Thấy dấu cắn thì tăng tốc hoặc đổi làn ngay.'],
  danang: ['#69ecff','Cầu Rồng','Gió tạt','Giữ lái khi gió tạt. Qua cổng pháo hoa để tăng tốc.'],
}
const medalLabels = { gold:'Huy chương vàng', silver:'Huy chương bạc', bronze:'Huy chương đồng' }
const medal = name => `<svg viewBox="0 0 32 36" class="r9-medal r9-${name}" aria-hidden="true">
  <path d="m3 1 9 1 4 8 5-8 8-1-8 15H11Z" fill="#ee5361" stroke="#1d1632" stroke-width="2"/>
  <path d="M8 3l6 10M24 3l-6 10" stroke="#ffd092" stroke-width="2"/>
  <circle cx="16" cy="22" r="12.5" fill="currentColor" stroke="#1d1632" stroke-width="2"/>
  <circle cx="16" cy="22" r="9" fill="none" stroke="#211432" opacity=".25"/>
  <path d="m16 14 2 5 6 .7-4.4 3.7 1.1 5.4L16 26l-5 2.8 1.2-5.4L8 19.7l5.8-.7Z" fill="#492341"/>
  <path d="M8 16q4-5 10-4" stroke="#fff9cb" stroke-width="2.5" fill="none" stroke-linecap="round"/>
</svg>`
const flag = `<svg viewBox="0 0 36 35" fill="currentColor" aria-hidden="true">
  <path d="M5 33 10 3" stroke="currentColor" stroke-linecap="round" stroke-width="4"/>
  <path fill="#fff9d9" stroke="currentColor" stroke-width="2" d="M10 4C18-1 21 10 34 5l-3 17c-12 4-18-6-24 0Z"/>
  <path d="M10 4q4-2 8 0l-1 6-8-1Zm7 6 7 2-1 6-7-2Zm8-4q5 1 9-1l-1 6-9 1ZM8 15l8 1-1 5-8 1Zm15 3 9-1-1 5-9 1Z"/>
</svg>`
const routes = new WeakMap()
function trace(id, track) {
  if (routes.has(track)) return routes.get(track)
  const points = track.path || originalPaths[id]
  const curve = new CatmullRomCurve3(points.map(([x,z]) => new Vector3(x,0,z)), true)
  curve.arcLengthDivisions = 4000
  const route = curve.getSpacedPoints(132)
  const xs = route.map(p=>p.x), zs = route.map(p=>p.z)
  const left = Math.min(...xs), top = Math.min(...zs)
  const width = Math.max(...xs) - left, height = Math.max(...zs) - top
  const scale = Math.min(106 / width, 88 / height)
  const xy = ({x,z}) => [(63 + (x-left-width/2)*scale).toFixed(1), (57 + (z-top-height/2)*scale).toFixed(1)]
  const [x,z] = xy(route[0]), [jx,jz] = xy(curve.getPointAt(track.jump / track.length))
  const path = 'M' + route.map(xy).join('L') + 'Z'
  const result = `<svg viewBox="0 0 126 114" class="r9-map" aria-hidden="true">
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">
      <path d="${path}" stroke="#150d2d" stroke-width="11"/>
      <path d="${path}" stroke="currentColor" stroke-width="6"/>
      <path d="${path}" stroke="white" stroke-width="4" pathLength="100" stroke-dasharray="8 92" class="r9-lap"/>
    </g>
    <g transform="translate(${jx} ${jz})">
      <path d="M0-8 8 0 0 8-8 0Z" fill="#ffcf43" stroke="#1a1025" stroke-width="2"/>
      <path d="M-3 2 0-2 3 2" stroke="#1a1025" fill="none" stroke-width="2"/>
    </g>
    <g transform="translate(${x} ${z})">
      <circle r="7" fill="#ff505c" stroke="#251935" stroke-width="2"/><circle r="3.3" fill="#fff6d8"/>
    </g>
  </svg>`
  routes.set(track,result)
  return result
}
const distance = n => n.toLocaleString('vi-VN') + ' m'
const landscape = id => `<svg class="r9-landscape" aria-hidden="true" viewBox="0 0 720 420" preserveAspectRatio="xMidYMid slice"><use href="#r9-art-${id}"/></svg>`

export function renderPostcard({course, courses, labels}) {
  const track = courses[course], [accent, point, hazard, note] = guides[course]
  return `<div class="r9-poster" style="--r9-accent:${accent}">
    ${landscape(course)}
    <span class="r9-region">${track.region}</span>
    <span class="r9-route">${trace(course,track)}
      <span class="r9-key"><b>Xuất phát</b><b>Điểm bay</b></span>
    </span>
    <div class="r9-guide">
      <span class="r9-markers"><span id="garage-course-length">${distance(track.length)} / vòng</span>
        <span>${point}</span><span>${hazard}</span></span>
      <strong id="garage-course-name">${labels[course]}</strong>
      <span id="garage-course-feature">
        <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3">
          <circle cx="16" cy="16" r="14"/><path d="m19 4-12 14h8l-1 10 11-14h-8Z" stroke="none" fill="currentColor"/>
        </svg>
        ${note}
      </span>
    </div>
  </div>`
}

export function renderTracks({course,busy,courses,ids,labels,career,store}) {
  const {medals = {}} = career || {}
  const tally = ids.filter(id => medals[id]?.medal).length
  const best = store?.best?.(courses[course].record)
  const place = medals[course]?.bestPlace
  const time = best && Number.isFinite(best) ? timeLabel(best) : ''
  const goal = place ? 'Hạng tốt nhất: ' + place : 'Top 3 nhận huy chương'
  const row = (id,i) => {
    const active = id === course, earned = medals[id]?.medal
    return `<button type="button" style="--r9-accent:${guides[id][0]}" data-course="${id}" aria-pressed="${active}" ${busy ? 'disabled' : ''}>
      <span class="r9-mini">${landscape(id)}<b aria-hidden="true">${String(i+1).padStart(2,'0')}</b></span>
      <span class="r9-label"><b>${labels[id]}</b><small>${distance(courses[id].length)}<span> · ${guides[id][1]}</span></small></span>
      ${earned ? medal(earned)+'<span class="sr-only">'+medalLabels[earned]+'</span>' : ''}
      <svg class="r9-tick" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
        <path d="${active ? 'm5 12 5 5 9-10' : 'm9 6 6 6-6 6'}"/></svg>
    </button>`
  }
  return `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${coursePosters}</defs></svg>
    <div class="r9-title">
      <h1 tabindex="-1">Đua thường</h1>
      <span>3 vòng · 5 đối thủ máy</span>
      <span class="r9-count" aria-label="${tally} trên ${ids.length} đường đua có huy chương" title="Số đường đua đã giành huy chương">${medal('gold')}${tally}/${ids.length}</span>
    </div>
    <div class="garage-tracklist" aria-label="Chọn đường đua">${ids.map(row).join('')}</div>
    <div class="r9-record" aria-live="polite" aria-atomic="true">
      <span class="sr-only">${labels[course]}. ${guides[course][3]}</span>
      <span>${time ? 'Kỷ lục <b>'+time+'</b>' : 'Cự ly <b>'+distance(courses[course].length*3)+'</b>'}</span>
      <span>${goal}</span>
    </div>
    <button data-action="start" type="button" class="garage-cta garage-cta-small" ${busy ? 'disabled' : ''}>
      ${flag}<b>${busy ? 'ĐANG TẢI…' : 'XUẤT PHÁT'}</b>
      <svg viewBox="0 0 36 30" aria-hidden="true" fill="currentColor"><path d="m3 3 9 12-9 12h8l9-12-9-12Zm13 0 9 12-9 12h8l9-12-9-12Z"/></svg>
    </button>`
}
