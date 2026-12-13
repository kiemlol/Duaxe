export const PROFILE_KEY = 'sakura-garage-v1'
export const skins = {
  original: { name: 'Sakura gốc', color: '#f5dcc6', tint: null, text: 'Bảng màu nguyên bản của tay đua.' },
  tide: { name: 'Sóng Sông Hàn', color: '#52dbe3', tint: [0x21bfdc, 0x73e6ef], text: 'Áo giáp lam ngọc và khăn xanh băng.' },
  ember: { name: 'Hổ Phách', color: '#ffad59', tint: [0xf99032, 0xffbd62], text: 'Áo giáp hổ phách và khăn vàng cam.' },
  night: { name: 'Tử Lôi', color: '#c6a7ff', tint: [0x976aff, 0xcd98ff], text: 'Áo giáp tím điện và khăn tím sáng.' },
}
export const defaults = { skin: 'original', mount: 0, volume: 80, graphics: 'auto', motion: false, throttle: false, cinematic: true }
export function normalizeProfile(raw) {
  const d = raw && typeof raw === 'object' ? raw : {}
  return {
    skin: Object.hasOwn(skins, d.skin) ? d.skin : defaults.skin,
    mount: Number.isInteger(d.mount) && d.mount >= 0 && d.mount < 9 ? d.mount : defaults.mount,
    volume: Number.isFinite(d.volume) ? Math.round(Math.min(100, Math.max(0, d.volume))) : defaults.volume,
    graphics: ['auto','smooth','sharp'].includes(d.graphics) ? d.graphics : defaults.graphics,
    motion: d.motion === true,
    throttle: d.throttle === true,
    cinematic: d.cinematic !== false,
  }
}
// A legacy race URL can select a mount for this visit, but only an explicit
// equip action may replace the saved mount (not a skin or sound setting).
export function profileStore(storage, linkedMount = null) {
  const getStorage = () => storage === undefined ? globalThis.localStorage : storage
  let value = { ...defaults }
  const session = new Map()
  try { value = normalizeProfile(JSON.parse(getStorage().getItem(PROFILE_KEY))) } catch {}
  let guestMount = typeof linkedMount === 'string' && /^[0-8]$/.test(linkedMount)
    ? Number(linkedMount) : null
  const current = () => guestMount === null ? value : { ...value, mount: guestMount }
  let selected = current()
  return {
    get value() { return selected },
    set(patch) {
      if (Number.isInteger(patch.mount) && patch.mount >= 0 && patch.mount < 9) guestMount = null
      value = normalizeProfile({ ...value, ...patch })
      try { getStorage().setItem(PROFILE_KEY, JSON.stringify(value)) } catch {}
      selected = current()
      return selected
    },
    best(key) {
      try {
        const value = Number(getStorage().getItem(key))
        const best=Math.min(Number.isFinite(value) && value > 0 ? value : Infinity, session.get(key) ?? Infinity)
        return Number.isFinite(best) ? best : null
      } catch { return session.get(key) ?? null }
    },
    record(key, time) {
      if (!Number.isFinite(time) || time <= 0) return this.best(key)
      const best = Math.min(this.best(key) ?? Infinity, time)
      session.set(key,best)
      try { getStorage().setItem(key, best) } catch {}
      return best
    },
  }
}
export const timeLabel = (seconds) => {
  const cs = Math.floor(seconds * 100)
  return Math.floor(cs / 6000) + ':' + String(Math.floor(cs / 100) % 60).padStart(2,'0') + '.' + String(cs % 100).padStart(2,'0')
}
export function qualityRatio(setting, dpr, width) {
  if (setting === 'smooth') return Math.min(dpr, 1, 1440 / width)
  if (setting === 'sharp') return Math.min(dpr, 2, 2560 / width)
  return Math.min(dpr, 1.5, 1920 / width)
}
