import { changeLineup, sample } from './replay.js'
import { buildStage } from './awards.js'
import { wipe, pop, course, animalNames } from './opening.js'
import { music, note, fanfare } from './audio.js'
import { courseId } from './world.js'
const $ = (id) => document.getElementById(id)
const speeds = [1, 0.5, 0.25, 1.5],
  lenses = ['ĐẠO DIỄN', 'TRÊN CAO', 'BÁM ĐUÔI']
export function film(renderer, stable, mode, paint, reset, retry, format) {
  const stages = new Map()
  const award = document.createElement('div')
  award.id = 'career-award'
  award.setAttribute('role', 'status')
  award.hidden = true
  $('results').append(award)
  function showReward(reward) {
    award.hidden = !reward
    if (!reward) return
    const { xp, snapshot, unlocked, leveled } = reward
    const { level, levelXP, nextXP } = snapshot
    const gain = document.createElement('strong')
    gain.textContent = '+' + xp + ' XP'
    const rank = document.createElement('b')
    rank.textContent = 'CẤP ' + level + (leveled ? ' ↑' : '')
    const meter = document.createElement('span')
    meter.style.setProperty('--amount', (levelXP / nextXP) * 100 + '%')
    meter.setAttribute('role', 'progressbar')
    meter.setAttribute('aria-label', 'Tiến độ lên cấp')
    meter.setAttribute('aria-valuemax', nextXP)
    meter.setAttribute('aria-valuenow', levelXP)
    const note = document.createElement('small')
    note.textContent = unlocked.length
      ? 'Mở: ' + unlocked.at(-1) + (unlocked.length > 1 ? ' +1' : '')
      : levelXP + ' / ' + nextXP + ' XP tới cấp ' + (level + 1)
    award.replaceChildren(gain, rank, meter, note)
  }
  let phase,
    stage,
    takes,
    lineup,
    sorted,
    elapsed,
    index,
    paused,
    rate,
    lens,
    auto
  function switchTo(n) {
    mode(n)
    phase = n
    elapsed = 0
  }
  function clear() {
    award.hidden = true
    $('timings').close()
    stage?.exit()
    if (lineup) changeLineup(stable, lineup)
    phase = lineup = takes = null
    music(0, false)
  }
  function finish(order, clips, best, reward) {
    showReward(reward)
    lineup = stable.map((r) => r.kind)
    takes = clips
    sorted = order
    const me = stable[0],
      rank = order.indexOf(me) + 1
    $('courseName').textContent = course() + '   •   3 VÒNG'
    $('timingList').replaceChildren(
      ...order.map((r, i) => {
        const line = document.createElement('div')
        if (r === me) line.classList.add('mine')
        const parts = [
          String(i + 1),
          r.name,
          animalNames[r.kind],
          r.finish ? format(r.finish) : '—',
          i === 0
            ? '★'
            : r.finish
              ? '+' + (r.finish - order[0].finish).toFixed(3)
              : '',
        ]
        for (const text of parts) {
          const cell = document.createElement('span')
          cell.textContent = text
          line.append(cell)
        }
        return line
      }),
    )
    switchTo('finishShot')
    music(0, false)
    fanfare(false)
    const [flag, title, detail] = $('caption').children
    flag.textContent = course() + '   /   3 VÒNG'
    title.textContent = rank === 1 ? 'CHIẾN THẮNG!' : 'HẠNG ' + rank + ' / 6'
    detail.hidden = false
    const rival = rank === 1 ? order[1] : order[rank - 2]
    const delta = Math.abs(rival.finish - me.finish)
    detail.textContent =
      format(me.finish) +
      (delta < 0.24
        ? '    •    CÁCH ' + rival.name + '  ' + delta.toFixed(3) + ' S'
        : '')
    pop(title)
    const result = $('victory').children
    result[0].textContent = course() + '   /   TRAO GIẢI'
    result[1].textContent =
      rank === 1 ? 'NHÀ VÔ ĐỊCH!' : 'BẠN VỀ HẠNG ' + rank + ' / 6'
    result[2].textContent =
      format(me.finish) +
      '   •   ' +
      (me.finish === best ? 'KỶ LỤC MỚI' : 'KỶ LỤC  ' + format(best))
  }
  function awards() {
    changeLineup(stable, lineup)
    switchTo('awards')
    if (!stages.has(courseId)) stages.set(courseId, buildStage(renderer))
    stage = stages.get(courseId)
    stage.enter(sorted.slice(0, 3))
    music(0, false)
    fanfare(true)
    wipe()
    pop($('victory').children[1])
    stage.draw(0)
  }
  function controls() {
    $('playTake').textContent = paused ? '▶' : 'Ⅱ'
    $('playTake').setAttribute('aria-label', paused ? 'Phát' : 'Tạm dừng')
    $('rate').textContent = speeds[rate] + '×'
    $('lens').textContent = lenses[lens]
  }
  function cue(i) {
    if (i >= takes.length) {
      awards()
      return
    }
    index = Math.max(0, i)
    elapsed = 0
    paused = false
    const label = $('playback').lastElementChild
    label.textContent =
      index + 1 + ' / ' + takes.length + '    ' + takes[index].title
    pop(label)
    controls()
    note(391, 0.15, 0.1, 0, 'triangle', 91)
  }
  function startReplay(short = false) {
    stage?.exit()
    auto = short
    switchTo('replay')
    rate = lens = 0
    const pick = [
      'dog',
      'rex',
      'mummy',
      'trick',
      'drift',
      'vortex',
      'portal',
      'eggs',
      'swap',
      'jump',
      'ink',
      'pass',
      'hit',
      'turbo',
      'finish',
    ]
      .map((type) => takes.findIndex((t) => t.type === type))
      .find((i) => i >= 0)
    cue(short ? pick : 0)
    wipe()
    tick(0)
  }
  function toggle() {
    paused = !paused
    if (paused) music(0, false)
    controls()
  }
  function tick(dt) {
    if (phase === 'awards') {
      elapsed += dt
      stage.draw(elapsed)
      return
    }
    if (phase === 'finishShot') {
      elapsed += dt
      if (elapsed >= 2.77) {
        if (takes.length > 1) startReplay(true)
        else awards()
        return
      }
      const end = takes.at(-1),
        u = elapsed / 2.77
      $('takebar').firstElementChild.style.transform = 'scaleX(' + u + ')'
      // Ease out the last half-second of real motion into a moving freeze-frame.
      const progress =
        1 -
        (Math.min(0.34, end.duration) / end.duration) *
          (1 - Math.min(1, u * 1.35)) ** 2
      paint(sample(end, progress, stable), { type: 'finish', u, lens: 0 })
      return
    }
    if (paused && dt > 0) return
    const prev = elapsed
    if (!paused) elapsed += dt * speeds[rate]
    if (elapsed > takes[index].duration) {
      if (auto || index + 1 === takes.length) {
        awards()
        return
      }
      cue(index + 1)
    }
    const take = takes[index],
      u = elapsed / take.duration
    $('seek').value = Math.round(u * 1000)
    const snap = sample(take, u, stable)
    const localSound = take.cue - take.start
    if (!paused && prev < localSound && elapsed >= localSound) {
      if (take.type === 'hit') {
        note(146, 0.98, 0.52)
        note(293, 1.25, 0.26)
      }
      if (['jump', 'trick', 'drift', 'turbo'].includes(take.type))
        note(196, 0.52, 0.19, 0, 'sine', 958)
      if (take.type === 'dog') {
        note(164, 0.82, 0.72, 0, 'triangle', 23)
        note(81, 0.57, 0.28, 0.09, 'sawtooth', 29)
      }
      if (take.type === 'mummy') note(462, 1.23, 0.31, 0, 'sine', 48)
      if (take.type === 'pass') note(232, 0.27, 0.18, 0, 'triangle', 460)
    }
    paint(snap, { type: take.type, site: take.site, u, lens })
    music(snap.speed * 0.45, !paused, courseId, false, true)
  }
  $('seek').oninput = (e) => {
    elapsed = (takes[index].duration * Number(e.target.value)) / 1000
    paused = true
    controls()
    tick(0)
  }
  $('playTake').onclick = toggle
  $('backTake').onclick = () => {
    auto = false
    cue(index - 1)
  }
  $('nextTake').onclick = () => {
    auto = false
    cue(index + 1)
  }
  $('rate').onclick = () => {
    rate = (rate + 1) % speeds.length
    controls()
  }
  $('lens').onclick = () => {
    lens = (lens + 1) % lenses.length
    controls()
    tick(0)
  }
  $('toAwards').onclick = awards
  $('recap').onclick = () => startReplay()
  $('scores').onclick = () => {
    $('timings').showModal()
    $('timings').animate(
      [
        { translate: '0 19px', opacity: 0 },
        { translate: '0 0', opacity: 1 },
      ],
      { duration: 179 },
    )
    note(587, 0.21, 0.16)
  }
  $('dismiss').onclick = () => $('timings').close()
  $('again').onclick = retry
  $('lobby').onclick = reset
  function key(k) {
    if (!phase) return false
    if ($('timings').open) {
      if (['Escape', 'Space', 'KeyT'].includes(k)) $('timings').close()
      return true
    }
    if (k === 'KeyR') retry()
    else if (phase === 'awards') {
      if (k === 'KeyT') $('scores').click()
      if (k === 'Enter') retry()
      if (k === 'Space') startReplay()
      if (k === 'Escape') reset()
    } else if (
      k === 'Escape' ||
      k === 'Enter' ||
      (phase === 'finishShot' && k === 'Space')
    )
      awards()
    else if (phase === 'replay') {
      if (k === 'Space') toggle()
      if (k === 'ArrowLeft') $('backTake').click()
      if (k === 'ArrowRight') $('nextTake').click()
      if (k === 'KeyC') $('lens').click()
    }
    return true
  }
  return { clear, tick, finish, key, skip: awards, active: () => !!phase }
}
