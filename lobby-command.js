import { courses, ids } from './courses.js'
import { skins, timeLabel, defaults } from './lobby-profile.js'

// Pure markup: the garage handles navigation, settings, and the save file.
// Never infer career stats from a legacy lap time (the placing wasn't saved).
const text = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;')
const number = n => Math.max(0, Math.trunc(Number(n) || 0))
const sprite = id => `<svg aria-hidden="true" viewBox="0 0 50 50"><use href="#dock-${id}"/></svg>`
const artFor = ({art}, id) => ids.includes(id) && art?.[id] ? `<img src="${text(art[id])}" alt="">` : ''
const trackName = ({labels}, id) => text(labels?.[id] || courses[id]?.name || 'Đường đua')
const rideName = ({animalNames}, mount) => text(animalNames?.[mount] || `Thú cưỡi ${number(mount)+1}`)
const date = at => {
  const d = new Date(at)
  if (!Number.isFinite(d.getTime())) return ''
  const pair = n => String(n).padStart(2,'0')
  return `${pair(d.getDate())}/${pair(d.getMonth()+1)} · ${pair(d.getHours())}:${pair(d.getMinutes())}`
}
const icons = {
  sound:'<path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>',
  screen:'<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M7 21h10M12 18v3M6 12l4-4M8 15l3-3"/>',
  throttle:'<path d="M3 18A10 10 0 1 1 21 18h-7m-4 0H3m4-8 1 1m4-4v2m0 7 5-6"/><circle cx="12" cy="16" r="2" fill="currentColor"/>',
  cinematic:'<path d="M3 9h18v11H3zM3 9 2 5l18-3 1 4ZM7 5l2 3m4-4 2 3"/><path d="M10 12v5l5-2.5z" fill="currentColor"/>',
  motion:'<path d="M3 7h8M1 12h7m-4 5h7M13 9v6m6-6v6" stroke-width="2.8"/>',
  touch:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M10 18h4M9 5h6"/>',
  keyboard:'<rect x="1" y="5" width="22" height="14" rx="2"/><path d="M5 9h.2m3 0h.2m3 0h.2m3 0h.2m3 0h.2M5 12h.2m3 0h.2m3 0h.2m3 0h.2m3 0h.2M8 15h8"/>',
  flag:'<path d="M4 21V4m0 1c5-6 11 4 17-1v10c-6 5-12-5-17 1Z"/><path d="M5 5q3-1 7 .5v5L5 10zm7 5q5 2 8-.4v4l-8 .4z" fill="currentColor" stroke="none"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  next:'<path d="m5 5 7 7-7 7M13 5l7 7-7 7" stroke-width="3.5"/>',
  check:'<path d="m4 12 5 5 11-11" stroke-width="3.5"/>',
}
const icon = id => `<svg class="cmd-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${icons[id]}</svg>`

function medal(type) {
  const [base,shade,glint,name] = ({
    gold: ['#ffce3c','#e27125','#fff7bc','Vàng'],
    silver: ['#eafaff','#7892bb','#fff','Bạc'],
    bronze: ['#ffa960','#a74431','#ffe4a4','Đồng'],
  })[type] || ['#584462','#392a4b','#94748f','Chưa có huy chương']
  return `<svg class="cmd-medal" role="img" aria-label="${name}" viewBox="0 0 52 62">
    <g stroke="#19142a" stroke-width="2.5" stroke-linejoin="round">
      <path d="m12 33-7 26 11-5 6 6 6-24m12-3 7 26-11-5-6 6-6-24" fill="${type?'#fa4d47':'#49345c'}"/>
      <path d="m15 37-4 15 5-2 3 3 3-14m15-2 4 15-5-2-3 3-3-14" fill="${glint}" stroke="none"/>
      <path d="m26 2 7 4 7 1 3 7 5 6-2 7 1 7-6 5-4 6-7 1-7 2-6-4-7-2-3-7-4-6 2-8 1-7 6-4 5-6Z" fill="${shade}"/>
      <circle cx="26" cy="24" r="18" fill="${base}" stroke="${glint}"/>
      <path d="m26 10 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="${glint}" stroke="${shade}"/>
      <path d="m26 13 3 7-3 4-10-3 7-1Z" fill="${base}" stroke="none"/>
    </g></svg>`
}
function gauge(current, total, label) {
  const goal = Math.max(1,number(total)), progress = Math.min(goal,number(current))
  return `<span class="cmd-gauge" role="progressbar" aria-label="${label}" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="${goal}"><span style="width:${100*progress/goal}%"></span></span>`
}
function tabBar(isProfile,active) {
  const tabs = isProfile ? {overview:'Tổng quan',missions:'Thử thách',records:'Kỷ lục'} : {play:'Tùy chỉnh',controls:'Cách chơi'}
  const title = isProfile ? 'Hồ sơ' : 'Cài đặt'
  return `<div class="cmd-top">
    <h1 tabindex="-1">${title}</h1>
    <div class="cmd-tabs" role="group" aria-label="${title}">${Object.entries(tabs).map(([id,label]) =>
      `<button type="button" data-${isProfile?'profiles':'settings'}-tab="${id}" aria-pressed="${active===id}">${label}</button>`).join('')}</div>
  </div>`
}
function history(ctx) {
  const {recent} = ctx.career
  return `<div class="cmd-block cmd-history">
    <div class="cmd-head">Đua gần đây ${recent.length ? `<small>${recent.length} trận</small>` : ''}</div>
    ${recent.length ? recent.map(r => `<div class="cmd-finish">
      <strong class="cmd-place cmd-place-${number(r.place)}">#${number(r.place)}</strong>
      <span>${trackName(ctx,r.courseId)}<small>${rideName(ctx,r.mount)} · ${date(r.at)}</small></span>
      <span>${timeLabel(r.time)}<small>+${number(r.xp)} XP</small></span>
    </div>`).join('') :
    `<div class="cmd-debut">${sprite('shrine')}<span>Chưa có kết quả<small>Về đích lần đầu để mở danh hiệu Tay đua Sakura.</small></span>
      <button type="button" data-action="race" class="cmd-go">Đua ngay ${icon('next')}</button></div>`}
  </div>`
}
function overview(ctx) {
  const {p,career:c} = ctx
  const done = c.challenges.filter(m=>m.complete).length
  const stats = [[c.races,'Trận đua'],[c.wins,'Về nhất'],[c.podiums,'Top 3'],[number(c.tracks)+'/'+ids.length,'Đường đua']]
  return `<div class="cmd-license">
    <div class="cmd-identity">
      <div class="cmd-name">HAYATE <span>CẤP ${number(c.level)}</span></div>
      <button type="button" class="cmd-badge" data-profiles-tab="missions" aria-label="Đổi danh hiệu: ${text(c.title)}">${sprite('profile')} ${text(c.title)} ${icon('next')}</button>
      <div class="cmd-xp"><span>${number(c.levelXP)} / ${number(c.nextXP)} XP</span><span>Cấp ${number(c.level)+1}</span></div>
      ${gauge(c.levelXP,c.nextXP,'Kinh nghiệm cấp hiện tại')}
    </div>
    <div class="cmd-team">
      <button type="button" data-action="mounts">${sprite('mount')}${rideName(ctx,p.mount)}</button>
      <button type="button" data-action="skins">${sprite('skin')}${text(skins[p.skin]?.name || skins.original.name)}</button>
    </div></div>
    <div class="cmd-stats">${stats.map(([n,label])=>`<div><strong>${text(n)}</strong>${label}</div>`).join('')}</div>
    <div class="cmd-split">
      <button type="button" data-profiles-tab="missions" class="cmd-shortcut">${sprite('profile')}<span>Thử thách<small>Hoàn thành ${done}/${c.challenges.length}</small></span>${icon('next')}</button>
      <button type="button" data-profiles-tab="records" class="cmd-shortcut">${icon('flag')}<span>Kỷ lục<small>${Object.values(c.medals).filter(m=>m.medal).length}/${ids.length} huy chương</small></span>${icon('next')}</button>
    </div>${history(ctx)}`
}
function titleButton(c,title) {
  const selected = title === c.title
  return `<button type="button" class="cmd-title" data-equip-title="${text(title)}" aria-pressed="${selected}" ${selected?'disabled':''}>
    ${selected ? icon('check') : ''} ${selected?'Đang gắn':'Gắn'}<span class="sr-only"> danh hiệu ${text(title)}</span></button>`
}
function missions(ctx) {
  const {career:c} = ctx
  const done = c.challenges.filter(m=>m.complete).length
  return `<div class="cmd-block">
    <div class="cmd-head">Bộ danh hiệu <small>${done+1}/${c.challenges.length+1} đã mở</small></div>
    <div class="cmd-initial">${sprite('helmet')}<span>Tân binh<small>Danh hiệu khởi đầu</small></span>${titleButton(c,'Tân binh')}</div>
    <div class="cmd-missions">${c.challenges.map((m,i)=>`
      <div class="cmd-mission" data-complete="${m.complete}">
        <div class="cmd-task">${medal(['bronze','silver','gold'][i])}<span>${text(m.name)}<small>${text(m.description)}</small></span></div>
        <div class="cmd-progress">${gauge(m.progress,m.goal,text(m.name))}<span>${number(m.progress)}/${number(m.goal)}</span></div>
        <div class="cmd-prize"><span><small>Danh hiệu</small>${text(m.reward)}</span>
          ${m.complete ? titleButton(c,m.reward) : `<span class="cmd-locked">${icon('lock')} Khóa</span>`}</div>
      </div>`).join('')}</div>
  </div>
  <div class="cmd-rule"><span>${icon('flag')}</span><span>${number(c.nextXP)} XP mỗi cấp · ${number(c.xp)} XP tích lũy<small>Về đích +40 XP. Hạng 1, 2, 3 được cộng thêm 40, 25, 15 XP. Lần đầu hoàn thành mỗi đường đua: +20 XP.</small></span>
    <button type="button" class="cmd-go" data-action="race">Đua ngay ${icon('next')}</button></div>`
}
function records(ctx) {
  return `<div class="cmd-block">
    <div class="cmd-head">Kỷ lục cá nhân <small>${ids.length} đường đua</small></div>
    <div class="cmd-note">Thời gian tốt nhất trên trình duyệt này. Chọn một đường đua để thử phá kỷ lục.</div>
    <div class="cmd-records">${ids.map(id => {
      const best = ctx.store?.best(courses[id].record), m = ctx.career.medals[id]
      return `<button type="button" class="cmd-track" data-open-course="${id}"><span class="sr-only">Chọn đường đua: </span>
        ${artFor(ctx,id)}
        <span class="cmd-track-name">${trackName(ctx,id)}<small>${m?.bestPlace ? `Cao nhất: #${number(m.bestPlace)} · ${number(m.races)} trận` : best ? 'Kỷ lục cũ' : 'Chưa về đích'}</small></span>
        <span class="cmd-time">${best ? timeLabel(best) : '–:––.––'}</span>${medal(m?.medal)}
        ${icon('next')}</button>`
    }).join('')}</div>
  </div>`
}
function toggle(p,key,art,label,hint) {
  return `<label class="cmd-setting">
    ${icon(art)}<span>${label}<small id="cmd-hint-${key}">${hint}</small></span>
    <input type="checkbox" class="cmd-toggle" data-pref="${key}" ${p[key]?'checked':''} aria-label="${label}" aria-describedby="cmd-hint-${key}">
  </label>`
}
function settings(p) {
  return `<div class="cmd-prefs">
    <div class="cmd-av">
      <div class="cmd-adjust">
        <label for="garage-volume">${icon('sound')} Âm lượng <output id="garage-vol-label" for="garage-volume">${number(p.volume)}%</output></label>
        <input id="garage-volume" data-pref="volume" type="range" min="0" max="100" step="5" value="${number(p.volume)}">
        <small>Âm thanh trong trận đua</small>
      </div>
      <div class="cmd-adjust">
        <label for="garage-quality">${icon('screen')} Đồ họa</label>
        <select id="garage-quality" data-pref="graphics">
          ${Object.entries({smooth:'Ưu tiên mượt',auto:'Cân bằng',sharp:'Ưu tiên nét'}).map(([id,label]) =>
            `<option value="${id}" ${id===p.graphics?'selected':''}>${label}</option>`).join('')}
        </select>
        <small class="cmd-note-auto">Cân đối độ nét và tốc độ khung hình.</small>
        <small class="cmd-note-smooth">Giảm độ phân giải để đua mượt hơn.</small>
        <small class="cmd-note-sharp">Hình ảnh rõ hơn, máy cần xử lý nhiều hơn.</small>
      </div>
    </div>
    <div class="cmd-switches">
      ${toggle(p,'throttle','throttle','Tự động ga','Không cần giữ GAS. Nút PHANH sẽ hiện khi đua trên màn hình cảm ứng.')}
      ${toggle(p,'cinematic','cinematic','Phim mở màn','Ngắm toàn cảnh đường đua trước khi đếm ngược.')}
      ${toggle(p,'motion','motion','Giảm chuyển động','Hạn chế hoạt ảnh ở sảnh và hiệu ứng camera khi đua.')}
    </div>
  </div>`
}
function controls() {
  const touch = [
    ['◀ ▶','Đánh lái'],['GAS','Giữ để tăng tốc'],['PHANH','Hiện khi bật tự động ga'],
    ['DRIFT','Trượt qua khúc cua'],['✦','Hanabi khi đầy năng lượng'],['Ô vật phẩm','Chạm để sử dụng'],
  ]
  const keys = [
    ['A D','Đánh lái'],['W S','Ga / phanh'],['Shift','Giữ để drift'],['Q','Nhào lộn khi bay'],
    ['Space','Kích hoạt Hanabi'],['F','Dùng vật phẩm'],['Esc / P','Tạm dừng'],
  ]
  const guide = (id,title,rows) => `<div class="cmd-block"><div class="cmd-head">${icon(id)} ${title}</div>
    ${rows.map(([key,action])=>`<div class="cmd-guide"><span>${key}</span>${action}</div>`).join('')}</div>`
  return `<div class="cmd-guides">${guide('touch','Cảm ứng',touch)}${guide('keyboard','Bàn phím',keys)}</div>
  <div class="cmd-rule">${sprite('mount')}<span>Thoát cua nhanh<small>Giữ hướng rẽ và trượt ngón tay từ GAS sang DRIFT. Khi thanh drift lên một nấc, trượt về GAS để tăng tốc.</small></span></div>`
}
export function renderCommand(page,ctx) {
  const profile = page==='profile', tab = profile ? ctx.profilesTab || 'overview' : ctx.settingsTab || 'play'
  const content = profile ? (tab==='records'?records(ctx):tab==='missions'?missions(ctx):overview(ctx))
    : tab==='controls' ? controls() : settings(ctx.p || defaults)
  const warning = ctx.career?.storageOK === false ? '<div class="cmd-warning" role="status">Không thể lưu trên trình duyệt này. Tiến độ mới chỉ được giữ trong phiên chơi.</div>' : ''
  return `<div class="cmd-room">${tabBar(profile,tab)}${warning}<div class="cmd-body">${content}</div></div>`
}
