import {
  L,
  wrap,
  airborne,
  parcels,
  valley,
  gap,
  TAKEOFF,
  LANDING,
} from './world.js'
import { note, chord } from './audio.js'

export const catalog = {
  vortex: [
    'LỐC XOÁY',
    '#45eaff',
    'Hút các tay đua trong phạm vi 24 m, xoay họ quanh tâm lốc rồi hất lên cao.',
  ],
  eggs: [
    'TRỨNG TRƠN',
    '#ffcd36',
    'Rải ba quả trứng sau lưng. Ai cán trúng sẽ trượt ngang, xoay hai vòng và mất tốc.',
  ],
  ink: [
    'BOM MỰC',
    '#e095ff',
    'Bắn mực vào tối đa ba đối thủ gần nhất. Vết mực che một phần tầm nhìn trong 3,6 giây.',
  ],
  portal: [
    'CỔNG DỊCH CHUYỂN',
    '#41ffcf',
    'Lái qua tâm cổng xanh để bay ra từ cổng tím cách đó khoảng 70 m. Lệch khỏi cổng sẽ bỏ lỡ cú dịch chuyển.',
  ],
  swap: [
    'HOÁN ĐỔI',
    '#ff8558',
    'Đổi vị trí với tay đua xếp ngay trước bạn. Giữ lại vật phẩm nếu chưa có mục tiêu hợp lệ.',
  ],
}
const clamp = (n, a, b) => Math.max(a, Math.min(n, b))
const mix = (a, b, k) => a + (b - a) * k
export const unit = (x) => clamp(x, 0, 1)
export const smooth = (x) => unit(x) ** 2 * (3 - 2 * unit(x))
const solid = (d) =>
  !airborne(d) &&
  !valley?.sites.some((s) => s.dog && Math.abs(gap(s.d - d)) < 12)
export function locked(r) {
  return (
    r.fx?.type === 'vortex' || r.fx?.type === 'slip' || r.fx?.type === 'transit'
  )
}
export const swirlD = (e, t) => e.d + 13 + Math.min(1, t) * 12
export const swirlX = (e) => e.x * 0.63
export function createPowers(rs, announce) {
  const me = rs[0]
  let events = [],
    nextAI = 0,
    quiet = false
  const cast = (type, t, len, data) =>
    events.push({ type, start: t, end: t + len, ...data })
  function reset() {
    events = []
    nextAI = 4
    quiet = false
    for (const r of rs)
      Object.assign(r, {
        item: null,
        fx: null,
        inkAt: -50,
        immune: 0,
        epoch: 0,
        bag: [],
        useAt: 0,
        findAt: 0,
        prevBox: null,
      })
  }
  function message(text, seconds) {
    if (!quiet) announce(text, seconds)
  }
  function target(r) {
    let next
    for (const other of rs)
      if (other.d > r.d && !other.finish && (!next || other.d < next.d))
        next = other
    return next
  }
  function vulnerable(r, t) {
    return (
      !r.finish &&
      !r.fall &&
      !r.stun &&
      !r.fx &&
      r.safe <= t &&
      r.immune <= t &&
      r.d < L * 3
    )
  }
  function usable(type, r, t) {
    switch (type) {
      case 'swap':
        return !!target(r)
      case 'eggs':
        return rs.some((o) => o.d < r.d)
      case 'portal':
        return r.d < 3 * L - 50 - clamp(r.v * 0.7, 17, 40)
      case 'vortex':
        return rs.some(
          (o) =>
            o !== r &&
            vulnerable(o, t) &&
            Math.hypot(o.d - r.d, o.x - r.x) < 24,
        )
      default:
        return true
    }
  }
  function loot(r, t) {
    if (!r.bag.length) {
      r.bag = Object.keys(catalog)
      for (let j = r.bag.length - 1; j > 0; j--) {
        const k = Math.floor(Math.random() * (j + 1))
        ;[r.bag[k], r.bag[j]] = [r.bag[j], r.bag[k]]
      }
    }
    const i = r.bag.findIndex((type) => usable(type, r, t))
    if (i < 0) {
      r.bag = []
      return loot(r, t)
    }
    return r.bag.splice(i, 1)[0]
  }
  function tryPickup(r, t) {
    if (r.finish || r.fall || locked(r) || t < r.findAt) return
    const d = wrap(r.d)
    for (const box of parcels) {
      if (Math.abs(box.d - d) > 1.32 || Math.abs(box.x - r.x) > 1.22) continue
      if (r.i) {
        // Each AI has its own pickup cooldown and cannot empty the player's row.
        if (r.item || box === r.prevBox) continue
        r.prevBox = box
      } else {
        if (t < box.ready) continue
        box.ready = t + 6
        if (r.item) {
          if (!usable(r.item, r, t)) r.item = null
          else return 'energy'
        }
      }
      r.item = loot(r, t)
      r.useAt = t + 1.05 + Math.random() * 1.93
      r.findAt = t + 0.32
      if (!r.i) {
        chord(392)
        message(catalog[r.item][0], 1.13)
      }
      return 'pickup'
    }
  }
  function activate(r, t) {
    if (!r.item || r.finish || r.fall || r.stun || r.fx) return false
    const type = r.item,
      x = r.x,
      d = r.d,
      owner = r.i,
      origin = { x, d, owner }
    const deny = (msg) => {
      if (!owner) message(msg, 1)
      return false
    }
    const near = rs
      .filter((o) => o !== r && vulnerable(o, t))
      .sort((a, b) => Math.abs(a.d - d) - Math.abs(b.d - d))
    const audible = !quiet && (!owner || Math.abs(me.d - d) < 42)
    let msg = catalog[type][0]
    if (type === 'eggs') {
      if (!solid(d) || !solid(d - 12)) return deny('CHỜ ĐOẠN ĐƯỜNG BẰNG')
      const centre = clamp(x, -3.25, 3.25)
      for (const [i, dx] of [0, -2.65, 2.65].entries()) {
        cast('egg', t, 10, {
          ...origin,
          fromX: x,
          fromD: d,
          x: i === 0 ? x : centre + dx,
          d: d - 3 - i * 3.25,
          delay: i * 0.035,
        })
        if (audible) note(492 + i * 115, 0.21, 0.24, i * 0.078, 'sine', 142)
      }
      if (!owner) cast('rear', t, 1.92, origin)
    } else if (type === 'vortex') {
      const victims = near.filter((o) => Math.hypot(o.d - d, o.x - x) < 24)
      if (!victims.length) return deny('CHƯA CÓ AI TRONG TẦM')
      cast('vortex', t, 1.7, origin)
      if (!owner) cast('rear', t, 1.74, { ...origin, focus: 'vortex' })
      for (const o of victims) {
        o.fx = {
          type,
          start: t,
          ...origin,
          fromD: o.d,
          fromX: o.x,
          side: o.x >= swirlX(origin) ? 1 : -1,
        }
        o.immune = t + 3.55
        if (!o.i) message('BỊ HÚT VÀO LỐC!', 1.49)
      }
      if (audible) {
        note(123, 1.14, 0.42, 0, 'triangle', 765)
        note(342, 0.75, 0.21, 0.6, 'sine', 67)
      }
      msg += '  × ' + victims.length
    } else if (type === 'ink') {
      const victims = near
        .filter((o) => t - o.inkAt > 4.1 && (!owner || Math.abs(d - o.d) < 90))
        .slice(0, 3)
      if (!victims.length) return deny('CHƯA CÓ MỤC TIÊU')
      for (const o of victims) cast('bomb', t, 0.56, { ...origin, to: o.i })
      if (audible) note(190, 0.37, 0.28, 0, 'triangle', 812)
      msg += '  × ' + victims.length
    } else if (type === 'portal') {
      const entry = d + clamp(r.v * 0.7, 17, 40)
      // Prefer 70 m, falling back to the closest safe section on either side of the gap.
      let exit
      for (let offset = 0; offset <= 44 && exit === undefined; offset++) {
        exit = [entry + 70 - offset, entry + 70 + offset].find(
          (d) =>
            d < 3 * L - 24 &&
            solid(d) &&
            solid(d + 6) &&
            Math.abs(gap(d - TAKEOFF)) >= 13 &&
            Math.abs(gap(d - LANDING)) >= 8,
        )
      }
      if (exit === undefined) return deny('QUÁ GẦN ĐÍCH')
      if (events.some((e) => e.type === 'gate' && e.owner === owner))
        return deny('CỔNG ĐANG MỞ')
      cast('gate', t, 6, { owner, d: entry, x: clamp(x, -4.15, 4.15), exit })
      msg = 'LÁI QUA CỔNG  +' + Math.round(exit - entry) + ' M'
      if (audible) {
        note(218, 0.64, 0.24, 0, 'triangle', 940)
        note(659, 0.74, 0.17, 0.12)
      }
    } else if (type === 'swap') {
      const o = target(r)
      if (!o) return deny('KHÔNG CÓ AI PHÍA TRƯỚC')
      if (!vulnerable(o, t) || !solid(o.d) || !solid(d) || o.d >= 3 * L - 9)
        return deny('CHƯA THỂ HOÁN ĐỔI')
      if (owner && o.d - d > 46) return false
      const oldX = o.x,
        oldD = o.d
      o.x = x
      o.d = d
      r.x = oldX
      r.d = oldD
      for (const p of [r, o]) {
        p.epoch++
        p.fx = { type, start: t, owner, side: p === r ? 1 : -1 }
        p.immune = t + 2.8
        p.safe = t + 0.54
      }
      if (!o.i) message('ĐỔI CHỖ VỚI ' + r.name, 1.24)
      msg = 'ĐỔI CHỖ VỚI ' + o.name
      if (audible || (!quiet && !o.i)) {
        note(970, 0.29, 0.23, 0, 'sine', 258)
        note(329, 0.42, 0.32, 0.14, 'triangle', 989)
      }
    } else return false
    r.item = null
    if (!owner) message(msg, 1.17)
    return true
  }
  function updateEffect(r, t, dt) {
    const e = r.fx
    if (!e) return
    if (r.fall || r.finish) {
      r.fx = null
      return
    }
    const u = t - e.start
    if (e.type === 'vortex') {
      const pull = smooth(u / 0.64),
        release = smooth((u - 0.78) / 0.79)
      r.d = mix(e.fromD, swirlD(e, u), pull) + release * 9
      r.x = mix(
        e.fromX,
        swirlX(e) + e.side * (2.3 - release) * Math.cos(u * 10),
        pull,
      )
      r.v = 6 + release * 17
      if (u >= 1.57) r.fx = null
    } else if (e.type === 'slip') {
      r.v = Math.max(6, e.pace * (1 - 0.73 * smooth(u / 0.41)))
      r.d += r.v * dt
      r.x = clamp(
        e.x +
          e.side *
            1.7 *
            Math.sin(4.85 * u) *
            Math.sin(unit(u / 1.45) * Math.PI),
        -5.8,
        5.8,
      )
      if (u >= 1.45) r.fx = null
    } else if (e.type === 'transit') {
      if (u >= 0.205) {
        r.d = e.exit
        r.x = e.x
        r.epoch++
        r.fx = { ...e, type: 'launch', start: t }
        r.v = Math.max(40, r.v)
        r.safe = t + 0.84
        if (!r.i && !quiet) {
          message('DỊCH CHUYỂN  +' + Math.round(e.exit - e.entry) + ' M')
          chord(523)
        }
      }
    } else if (u >= (e.type === 'launch' ? 0.81 : 0.73)) r.fx = null
  }
  function tick(t, dt, silent = false) {
    quiet = silent
    for (const r of rs) updateEffect(r, t, dt)
    const keep = []
    for (const e of events) {
      const u = t - e.start
      if (e.type === 'bomb' && t >= e.end) {
        const o = rs[e.to]
        if (!o.fall && !o.finish && t - o.inkAt > 4) {
          o.inkAt = t
          cast('splash', t, 0.63, { d: o.d, x: o.x, to: o.i, owner: e.owner })
          if (!o.i) {
            message('DÍNH MỰC!', 1.2)
            if (!quiet) note(340, 0.44, 0.33, 0, 'triangle', 44)
          }
        }
        continue
      }
      if (t >= e.end) continue
      if (e.type === 'egg' && u > e.delay + 0.055) {
        const hit = rs.find(
          (r) =>
            r.i !== e.owner &&
            vulnerable(r, t) &&
            Math.abs(r.d - e.d) < 1.45 &&
            Math.abs(r.x - e.x) < 1.19,
        )
        if (hit) {
          hit.fx = {
            type: 'slip',
            start: t,
            side: hit.x < e.x ? -1 : 1,
            x: hit.x,
            pace: hit.v,
            owner: e.owner,
          }
          hit.immune = t + 3.1
          cast('crack', t, 0.61, { x: e.x, d: e.d })
          if (!hit.i || !e.owner) {
            message(!hit.i ? 'TRƯỢT TRỨNG!' : hit.name + ' TRƯỢT TRỨNG!', 1.28)
            if (!quiet) note(835, 0.54, 0.22, 0, 'triangle', 85)
          }
          continue
        }
      }
      if (e.type === 'gate') {
        const rider = rs[e.owner]
        if (rider.finish || rider.fall || rider.d > e.d + 2) continue
        if (
          rider.d >= e.d - 0.46 &&
          Math.abs(rider.x - e.x) < 2.34 &&
          !rider.fx &&
          !rider.stun
        ) {
          rider.fx = {
            type: 'transit',
            start: t,
            entry: e.d,
            x: e.x,
            exit: e.exit,
          }
          rider.d = e.d
          rider.x = e.x
          rider.immune = t + 1.8
          rider.safe = t + 1.06
          cast('exit', t, 1.34, { owner: e.owner, x: e.x, d: e.exit })
          cast('closing', t, 0.39, { owner: e.owner, x: e.x, d: e.d })
          if (!e.owner && !quiet) note(933, 0.21, 0.32, 0, 'sine', 54)
          continue
        }
      }
      keep.push(e)
    }
    events = keep
    for (const r of rs.slice(1)) {
      if (r.finish || r.fall) continue
      tryPickup(r, t)
      if (r.item && t >= nextAI && t >= r.useAt && !r.stun && !r.fx) {
        if (activate(r, t)) {
          nextAI = t + 2.82
          r.findAt = t + 10 + Math.random() * 5
        } else {
          if (t - r.useAt > 5) r.item = null
        }
      }
    }
  }
  function lane(r, base, t) {
    const gate = events.find((e) => e.type === 'gate' && e.owner === r.i)
    if (gate) return gate.x
    const age = t - r.inkAt
    return age < 3.6
      ? clamp(base + 2.6 * Math.sin(age * 4.5 + r.i), -5.6, 5.6)
      : base
  }
  return {
    reset,
    activate,
    tick,
    tryPickup,
    lane,
    get events() {
      return events
    },
  }
}
