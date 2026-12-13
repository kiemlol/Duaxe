// Simulation times are measured on the race clock, including during slow motion.
export const launchWindow = 0.38
export const tiers = [
  { color: '#f6eed0', name: 'DRIFT' },
  { color: '#28caff', name: 'DRIFT I', duration: 0.69, cap: 58 },
  { color: '#b972ff', name: 'DRIFT II', duration: 1.17, cap: 64 },
  { color: '#ffcd28', name: 'DRIFT III', duration: 1.81, cap: 71 },
]
const limits = [0, 0.3, 0.74, 1.29]
const clamp = (n) => Math.max(0, Math.min(1, n))
export function initialDrive() {
  return {
    charge: 0,
    tier: 0,
    side: 0,
    yaw: 0,
    flame: 0,
    cap: 68,
    draft: 0,
    leader: -1,
    nextDraft: 0,
    perfect: false,
    armed: false,
    jumpStart: -1,
    roll: 0,
    angle: 0,
    landAt: -10,
    impact: 0,
    hitAt: -10,
    zoom: 0,
    burstAt: -10,
    burst: '',
    burstTier: 0,
  }
}
export function clearSlide(s) {
  s.tier = s.charge = s.side = 0
}
export function slide(s, dt, hold, axis, valid = true) {
  if (!valid) {
    clearSlide(s)
    return 0
  }
  if (!hold) {
    const reward = s.tier
    clearSlide(s)
    return reward
  }
  if (!s.side) s.side = axis
  if (!s.side) return 0
  // Once the rear slips, ease off the steering or countersteer to hold the racing line.
  s.charge = Math.min(limits[3], s.charge + dt * (axis ? 0.99 : 0.78))
  while (s.tier < 3 && s.charge >= limits[s.tier + 1]) s.tier++
  return 0
}
export function driftFill(s) {
  const n = s.tier
  return n === 3
    ? 1
    : (n + (s.charge - limits[n]) / (limits[n + 1] - limits[n])) / 3
}
export function draft(s, rs, t, dt, valid) {
  const me = rs[0]
  let target = null
  if (valid && t >= s.nextDraft) {
    for (const r of rs) {
      const gap = r.d - me.d
      if (
        !r.i ||
        gap < 2 ||
        gap > 25 ||
        r.finish ||
        r.fall ||
        r.stun ||
        r.v < 14 ||
        r.fx ||
        Math.abs(r.x - me.x) > 1.7 + gap * 0.032 + (s.leader === r.i ? 0.35 : 0)
      )
        continue
      if (!target || r.d < target.d) target = r
    }
  }
  if (!target) {
    s.leader = -1
    s.draft = 0
    return false
  }
  if (s.leader !== target.i) s.draft = 0
  s.leader = target.i
  s.draft = clamp(s.draft + dt / 0.61)
  if (s.draft < 1) return false
  s.nextDraft = t + 2.8
  s.draft = 0
  s.leader = -1
  return true
}
export function jumpInput(s, d, takeoff, landing, axis, kind) {
  if (
    s.jumpStart >= 0 ||
    d < takeoff - 14 ||
    d > takeoff + (landing - takeoff) * 0.62
  )
    return false
  s.jumpStart = Math.max(takeoff, d)
  s.roll = axis || [1, 0, -1, 1, 0, -1, 1, -1, 0][kind]
  return true
}
export function clearJump(s) {
  s.angle = 0
  s.jumpStart = -1
  s.roll = 0
}
export function spinJump(s, d, landing) {
  if (s.jumpStart < 0) return
  const progress = clamp((d - s.jumpStart) / ((landing - s.jumpStart) * 0.96))
  s.angle = progress * progress * (3 - 2 * progress)
}
export function impact(s, t, power) {
  s.hitAt = t
  s.impact = power
}
export function dynamics(s, dt, v, boost) {
  const zoom = clamp((v - 40) / 30) * 0.56 + (boost ? 0.44 : s.draft * 0.22)
  s.zoom += (zoom - s.zoom) * (1 - Math.exp(-dt * (zoom > s.zoom ? 6.2 : 3.45)))
  s.yaw += (s.side - s.yaw) * (1 - Math.exp(-dt * 8.3))
  if (!boost) s.flame = 0
}
