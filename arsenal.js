import { catalog } from './powers.js'
const drawings = {
  empty:
    '<path d="M10 30H54V57H10ZM6 19H58V30H6Z" fill="#655d87"/><path d="M28 19V57H36V19Z" fill="#eee7fb"/><path d="M32 19C4 20 14 -3 25 8L32 17L39 8C51 -3 60 20 32 19Z" fill="none" stroke="#eee7fb" stroke-width="4"/>',
  vortex:
    '<path d="M6 21Q-1 5 37 5Q64 6 60 18Q60 27 44 30Q66 32 42 41Q50 44 33 50Q20 53 33 59Q12 61 17 51L24 44Q7 41 16 34Q-3 33 7 24Z" fill="#208bcf"/><path d="M7 16C10 2 69 4 58 20Q51 31 12 32Q29 29 40 23Q10 27 7 16Z" fill="#72eaff" stroke="none"/><path d="M14 15C14 9 50 7 51 15C49 22 22 22 23 16Q26 13 39 15" stroke="#f6ffff" fill="#106bc1" stroke-width="3"/><path fill="#a5ffff" stroke="none" d="M7 25Q-1 36 50 28Q38 39 9 36L19 32Q3 31 7 25M18 39Q30 40 44 35C42 43 14 43 19 54Q12 51 23 43Z"/><path d="M5 9L7 14L1 13M51 44L57 39L59 46" fill="#fff" stroke="none"/>',
  eggs: '<path fill="#fa8c1b" d="M3 45Q2 39 10 40Q12 31 25 36Q52 24 58 39Q69 43 55 51Q42 62 22 57Q0 57 9 50Z"/><path fill="#fff2cb" stroke="none" d="M6 44Q7 39 17 41Q40 29 54 39Q64 42 52 47Q52 54 33 52Q18 58 12 51L17 47Z"/><path fill="#fff8d4" d="M11 36C3 18 18 2 26 6C36 11 38 21 34 33Q29 44 11 36Z"/><path fill="#ffa62d" d="M9 26L18 29L21 20L26 29L34 25L35 33Q26 48 11 36Z"/><path d="M26 43C28 29 49 30 51 42Q49 51 36 50Q27 50 26 43Z" fill="#ffad0b"/><path fill="white" stroke="none" d="M30 41Q33 34 42 37L37 38L34 43ZM15 21Q15 12 23 10L19 21Z"/><path d="M42 20Q40 9 50 13Q58 17 54 25L49 21L46 25Z" fill="#fff4d2"/>',
  ink: '<path d="M17 41Q-4 40 6 32L14 31Q-5 10 18 22Q16 2 24 16L29 23Q32 8 42 13Q44 19 41 24Q59 13 56 24L47 31Q67 32 59 38L49 41Q62 53 49 52L41 48Q43 67 32 57L27 50Q13 63 17 48Q3 51 9 44Z" fill="#a044ff"/><circle cx="31" cy="35" r="18" fill="#241546"/><path d="M16 34Q22 14 39 23Q25 23 21 35Z" fill="#bd89ff" stroke="none"/><path fill="white" stroke="none" d="M22 35L30 38Q29 46 24 43ZM41 34L39 42Q34 45 33 38Z"/><circle cx="50" cy="7" r="4" fill="#d693ff"/><circle cx="7" cy="14" r="3" fill="#c78aff"/>',
  portal:
    '<g transform="rotate(21 32 32)"><ellipse cx="32" cy="32" rx="21" ry="29" fill="#10ae99"/><ellipse cx="32" cy="32" rx="16" ry="26" fill="#211554" stroke="#91ffec" stroke-width="3.8"/><path d="M22 47C10 23 38 7 41 29Q35 26 33 40Q32 49 22 47Z" fill="#9a4bff" stroke="none"/><ellipse cx="30" cy="32" rx="6" ry="10" fill="#2e1a60" stroke="#e6a9ff"/></g><path d="M28 37L42 27L41 20L60 20L55 38L49 33L30 41Z" fill="#fff7bf"/><path d="M9 18L11 10L14 17L21 19L14 21L11 28L9 21L2 19ZM46 47L48 41L50 47L56 49L50 51L47 56L45 51L40 49Z" fill="white" stroke="none"/>',
  swap: '<path d="M3 35Q2 10 32 11V2L55 19L32 35V25Q15 24 3 35Z" fill="#ff7727"/><path d="M7 26Q13 11 35 14V8L47 18L34 16Q16 16 7 26Z" fill="#ffe16c" stroke="none"/><path d="M61 29Q61 54 32 53V62L9 45L32 28V38Q48 39 61 29Z" fill="#1edddc"/><path d="M15 45L29 34V41Q45 42 54 37Q48 45 26 45L27 40Z" fill="#c1ffff" stroke="none"/>',
}
export const icon = (key) =>
  '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#17132e" stroke-width="2.65" stroke-linejoin="round" stroke-linecap="round">' +
  drawings[key] +
  '</g></svg>'
const $ = (id) => document.getElementById(id)
export function arsenal() {
  const button = $('item'),
    help = $('itemHelp')
  $('guideList').innerHTML = Object.entries(catalog)
    .map(
      ([k, [label, c, desc]]) =>
        '<div style="--accent:' +
        c +
        '">' +
        icon(k) +
        '<div><b>' +
        label +
        '</b><p>' +
        desc +
        '</p></div></div>',
    )
    .join('')
  $('openHelp').onclick = () => help.showModal()
  $('closeHelp').onclick = () => help.close()
  let last
  return (key) => {
    if (last === key) return
    last = key
    const [name, color, desc] = catalog[key] || [
      '',
      '#948fae',
      'Nhặt hộp quà trên đường đua',
    ]
    button.dataset.power = key || 'empty'
    button.setAttribute('aria-label', name ? name + '. ' + desc : desc)
    button.title = name ? name + ' · ' + desc : desc
    button.style.setProperty('--accent', color)
    $('emblem').innerHTML = icon(key || 'empty')
    $('loot').textContent = name
    if (key)
      button.animate(
        [
          { scale: '.73', rotate: '-10deg' },
          { scale: '1.15', offset: 0.57 },
          { scale: '1' },
        ],
        { duration: 315 },
      )
  }
}
