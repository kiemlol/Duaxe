import { launchWindow, tiers, driftFill } from './handling.js'
const $ = (id) => document.getElementById(id)
export function driveHud() {
  const panel = $('signal'),
    strip = $('response'),
    label = strip.querySelector('b'),
    button = $('slideKey')
  panel.style.setProperty('--zone', (1 - launchWindow / 3) * 100 + '%')
  const coarse = matchMedia('(pointer:coarse)')
  function reset() {
    strip.hidden = true
    button.textContent = 'DRIFT'
    button.classList.remove('fly')
    panel.classList.remove('timed', 'armed')
    $('drift').style.setProperty('--drift', '0%')
  }
  function lights(left, s, held) {
    const go = left <= 0,
      hot = left <= launchWindow
    const key = coarse.matches ? 'GAS' : 'W / ↑'
    panel.classList.toggle('timed', hot && !go)
    panel.classList.toggle('armed', s.armed)
    panel.style.setProperty('--at', Math.min(100, 100 * (1 - left / 3)) + '%')
    panel.querySelector('span').textContent = s.armed
      ? 'GIỮ GA!'
      : held
        ? 'NHẢ GA · NHẤN LẠI Ở VÙNG XANH'
        : hot
          ? 'NHẤN ' + key + ' NGAY!'
          : 'NHẤN ' + key + ' Ở VÙNG XANH'
  }
  function show(text, color, fill = null, steps = false) {
    strip.hidden = false
    if (label.textContent !== text) label.textContent = text
    strip.style.setProperty('--glow', color)
    strip.classList.toggle('bar', fill !== null)
    strip.classList.toggle('steps', steps)
    strip.style.setProperty('--fill', (fill || 0) * 100 + '%')
  }
  function race(s, clock, d, take, land, me, heat) {
    const end = take + (land - take) * 0.62
    const canJump =
      me.v > 15 &&
      d >= take - 14 &&
      d <= end &&
      !me.fall &&
      !me.fx &&
      !me.stun &&
      s.jumpStart < 0
    const call = canJump ? 'FLIP' : 'DRIFT'
    if (button.textContent !== call) button.textContent = call
    button.classList.toggle('fly', canJump)
    if (
      me.stun ||
      me.fall ||
      ['vortex', 'slip', 'transit'].includes(me.fx?.type)
    ) {
      strip.hidden = true
      return
    }
    if (s.jumpStart >= 0)
      show('NHÀO LỘN  ' + Math.round(360 * s.angle) + '°', '#ffe052', s.angle)
    else if (canJump)
      show(
        coarse.matches ? 'NHẤN FLIP' : 'Q  /  SHIFT   ·   NHÀO LỘN',
        '#67fff1',
        (end - d) / (end - take + 14),
      )
    else if (s.side)
      show(
        heat > 0.82 ? 'THẢ DRIFT!' : tiers[s.tier].name,
        heat > 0.82 ? '#ff7256' : tiers[s.tier].color,
        driftFill(s),
        true,
      )
    else if (clock - s.burstAt < 1.04) show(s.burst, tiers[s.burstTier].color)
    else if (s.draft > 0) show('BÁM ĐUÔI', '#6bedff', s.draft)
    else strip.hidden = true
  }
  return { lights, race, reset }
}
