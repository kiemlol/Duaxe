// Only the last few seconds and one candidate for each event are retained.
// World objects never get cloned. A fall points to the same landmark on playback.
import {
  airborne,
  L,
  egypt,
  courseId,
  valley,
  parcels,
  swapMounts,
} from './world.js'
const lerp = (a, b, t) => a + (b - a) * t
const titles = {
  trick: 'NHÀO LỘN 360°',
  drift: 'DRIFT VÀNG',
  vortex: 'LỐC XOÁY',
  eggs: 'TRỨNG TRƠN',
  ink: 'BOM MỰC',
  swap: 'HOÁN ĐỔI',
  portal: 'CỔNG DỊCH CHUYỂN',
  get dog() {
    return courseId === 'pirate' ? 'KRAKEN PHÁ CẦU' : 'CÚ ĐẬP CỦA ANUBIS'
  },
  rex: 'T-REX TRUY ĐUỔI',
  mummy: 'BÀN TAY XÁC ƯỚP',
  get jump() {
    if (courseId === 'danang') return 'BAY QUA BỜ BIỂN MỸ KHÊ'
    return courseId === 'pirate'
      ? 'VƯỢT EO BIỂN'
      : courseId === 'dino'
        ? 'VƯỢT DUNG NHAM'
        : egypt
          ? 'VƯỢT SÔNG NILE'
          : 'BAY QUA HAI THÁC'
  },
  pass: 'VƯỢT HẠNG',
  turbo: 'TĂNG TỐC',
  get hit() {
    if (courseId === 'danang') return 'CHƯỚNG NGẠI SÔNG HÀN'
    return courseId === 'pirate'
      ? 'BẪY HẢI TẶC'
      : courseId === 'dino'
        ? 'HIỂM HỌA NÚI LỬA'
        : egypt
          ? 'ĐÁ LĂN'
          : 'VA CHUÔNG'
  },
  finish: 'CÁN ĐÍCH',
}
export function recorder(racers) {
  let ring, clips, pending, last
  function clear() {
    ring = []
    clips = new Map()
    pending = new Map()
    last = -1
  }
  clear()
  function add(type, frames, cue) {
    if (frames.length < 2) return
    const start = frames[0].clock,
      end = frames.at(-1).clock
    const site =
      type === 'dog'
        ? frames.find((f) => f.racers[0].fall?.s.dog)?.racers[0].fall.s
        : null
    clips.set(type, {
      type,
      site,
      cue,
      title: titles[type],
      start,
      end,
      duration: end - start,
      frames,
    })
  }
  function push(state, final) {
    const t = state.clock
    if (!final && t - last < 0.044) return
    last = t
    state.drive = { ...state.drive }
    state.events = state.events.slice()
    state.traces = state.traces.slice()
    const prev = ring.at(-1)
    state.racers = racers.map(
      ({ d, x, v, stun, kind, gait, idle, fall, fx, inkAt, epoch }) => ({
        fx,
        inkAt,
        epoch,
        d,
        x,
        v,
        stun,
        kind,
        gait,
        idle,
        fall,
      }),
    )
    state.sites = valley?.sites.map(
      ({
        live,
        start,
        end,
        impact,
        side,
        throwAt,
        grip,
        z,
        rd,
        rx,
        bite,
        done,
        hit,
      }) => ({
        rd,
        rx,
        bite,
        done,
        hit,
        live,
        start,
        end,
        impact,
        side,
        throwAt,
        grip,
        z,
      }),
    )
    state.boxes = parcels.map((p) => p.ready)
    ring.push(state)
    if (ring.length > 190) ring.shift()
    if (!prev) return
    const r = racers[0],
      old = prev.racers[0]
    function event(type, before, after) {
      if (!pending.has(type) && !clips.has(type))
        pending.set(type, [
          t - before,
          t + after,
          type === 'dog'
            ? r.fall
              ? r.fall.s.start + r.fall.s.impact
              : t + 1.1
            : type === 'mummy'
              ? t + 1.03
              : t,
        ])
    }
    for (const [i, b] of racers.entries()) {
      const oldR = prev.racers[i],
        fx = b.fx
      if (fx && oldR.fx !== fx && (fx.owner === 0 || !i)) {
        if (fx.type === 'vortex') event('vortex', 0.81, 1.94)
        if (fx.type === 'slip') event('eggs', 1.35, 1.71)
        if (fx.type === 'swap') event('swap', 1.06, 1.6)
        if (fx.type === 'transit') event('portal', 1.36, 1.39)
      }
      if (!i && oldR.inkAt !== b.inkAt) event('ink', 0.87, 1.45)
    }
    if (
      state.events.some(
        (e) => e.type === 'splash' && !e.owner && e.start > prev.clock,
      )
    )
      event('ink', 0.97, 1.39)
    if (
      courseId === 'dino' &&
      state.sites.some(
        (s, j) => s.live && !prev.sites[j].live && Math.abs(s.rd - r.d) < 71,
      )
    )
      event('rex', 0.42, 5.64)
    if (
      courseId === 'pirate' &&
      state.sites.some(
        (s, j) =>
          s.live &&
          !prev.sites[j].live &&
          Math.abs(valley.sites[j].d - (r.d % L)) < 120,
      )
    ) {
      event('dog', 0.21, 3.05)
    }
    if (!old.fall && r.fall) {
      const site = r.fall.s
      const before = site.dog ? Math.max(1.78, t - site.start + 0.12) : 1.78
      event(site.dog ? 'dog' : 'mummy', before, site.dog ? 1.68 : 2.84)
    }
    if (!airborne(old.d) && airborne(r.d)) event('jump', 0.85, 2.18)
    if (state.drive.landAt > prev.drive.landAt) event('trick', 1.57, 1.05)
    if (state.drive.flame === 3 && prev.drive.flame !== 3)
      event('drift', 1.64, 1.32)
    if (!old.stun && r.stun) event('hit', 1.35, 1.62)
    if (!prev.boost && state.boost) event('turbo', 0.37, 2.25)
    if (
      t > 2 &&
      state.speed > 30 &&
      racers.some((b, i) => i && b.d < r.d && prev.racers[i].d >= old.d)
    )
      event('pass', 1.37, 1.04)
    for (const [type, [from, to, cue]] of pending) {
      if (t >= to) {
        add(
          type,
          ring.filter((f) => f.clock >= from),
          cue,
        )
        pending.delete(type)
      }
    }
    if (final)
      add(
        'finish',
        ring.filter((f) => f.clock > t - 2.45),
      )
  }
  function seal() {
    const end = clips.get('finish'),
      takes = []
    for (const type of [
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
    ]) {
      const shot = clips.get(type)
      if (
        shot &&
        shot.end <= end.start + 0.27 &&
        !takes.some(
          (c) => c.start < shot.end - 0.28 && c.end > shot.start + 0.28,
        )
      )
        takes.push(shot)
      if (takes.length === 4) break
    }
    return [...takes.sort((a, b) => a.start - b.start), end]
  }
  return { push, clear, seal }
}
export function changeLineup(stable, kinds) {
  kinds.forEach((kind, i) => {
    if (stable[i].kind !== kind)
      swapMounts(
        stable[i],
        stable.find((r) => r.kind === kind),
      )
  })
}
export function sample(take, u, stable) {
  const t = take.start + take.duration * u,
    fs = take.frames
  let i = 1
  while (i < fs.length - 1 && fs[i].clock < t) i++
  const a = fs[i - 1],
    b = fs[i],
    k = Math.min(1, Math.max(0, (t - a.clock) / (b.clock - a.clock)))
  const base = k >= 0.99999 ? b : a
  changeLineup(
    stable,
    base.racers.map((r) => r.kind),
  )
  base.racers.forEach(({ fall }, j) => {
    const r = stable[j],
      p = a.racers[j],
      q = b.racers[j]
    r.fall = fall
    r.fx = base.racers[j].fx
    r.inkAt = base.racers[j].inkAt
    const amount =
      p.epoch !== q.epoch || p.fall !== q.fall || p.kind !== q.kind
        ? Number(base === b)
        : k
    for (const key of ['d', 'x', 'v', 'stun', 'gait', 'idle'])
      r[key] = lerp(p[key], q[key], amount)
  })
  valley?.sites.forEach((s, j) => {
    Object.assign(s, base.sites[j])
    if (s.rex && a.sites[j].live && b.sites[j].live)
      for (const key of ['rx', 'rd'])
        s[key] = lerp(a.sites[j][key], b.sites[j][key], k)
  })
  parcels.forEach((p, j) => (p.ready = base.boxes[j]))
  const drive = { ...base.drive }
  for (const key of ['angle', 'yaw', 'zoom', 'draft'])
    if (key !== 'angle' || a.drive.jumpStart === b.drive.jumpStart)
      drive[key] = lerp(a.drive[key], b.drive[key], k)
  const out = { clock: t, events: base.events, drive, traces: base.traces }
  for (const key of ['speed', 'steer', 'time', 'boost', 'drift', 'spin'])
    out[key] = lerp(a[key], b[key], k)
  return out
}
