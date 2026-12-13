const { sin } = Math
// Extra clearance above race height for the podium cap, outlines and the
// lowest point of each mount's animated feet, fins or wings.
const clearance = [0.12, 0.069, 0.11, 0.082, 0.069, 0.04, 0.112, 0.086, 0.027]

export function celebrate(r, t, place, camera, height) {
  // Racers come from arbitrary track and replay orientations, including falls.
  // Rebuild all three axes in stage space, keeping the shadow level.
  const { x, z } = r.root.position
  const yaw = Math.PI + Math.atan2(camera.x - x, camera.z - z)
  r.root.rotation.set(0, yaw, 0)
  r.body.scale.setScalar(1)
  const k = r.kind
  const beat = sin(t * 4.74),
    wave = sin(t * 7.3),
    hop = Math.max(0, beat),
    pulse = Math.max(0, sin(t * 2.37))
  const stride = [0.68, 1.69, 1.87, 1.14, 1.33, 0.93, 1.18, 0.87, 1.47][k]
  let raise = 0,
    roll = 0,
    pitch = 0
  switch (k) {
    case 0:
      raise = 0.24 + 0.235 * beat
      roll = 0.072 * wave
      break
    case 1:
      raise = 0.43 * hop
      pitch = 0.19 * hop
      break
    case 2:
      raise = 0.11 * pulse
      pitch = 0.09 * pulse
      break
    case 3:
      pitch = 0.045 * wave
      break
    case 4:
      raise = 0.29 * hop
      roll = 0.11 * hop
      break
    case 5:
      raise = 0.16 + 0.13 * wave
      pitch = 0.125 * beat
      break
    case 6:
      roll = 0.049 * wave
      pitch = 0.066 * pulse
      break
    case 7:
      raise = 0.18 + 0.16 * beat
      roll = 0.13 * wave
      break
    case 8:
      raise = 0.41 * hop
      pitch = 0.16 * hop
      roll = 0.06 * hop
      break
  }
  r.body.position.set(0, height + clearance[k] + raise, 0)
  r.body.rotation.set(pitch, 0, roll)
  r.pilot.rotation.set(-0.08 - pitch * 0.72, 0, -roll * 0.65)
  r.pose(t * stride, 0, 24, Math.min(1, raise * 2))
  r.sash.rotation.set(0.13 * wave, 0.24 * beat, 0)
  r.gesture(
    0.09 * beat,
    0.067 * sin(2 * t),
    place === 2 ? 0.34 : 1.9 + 0.38 * wave,
    place === 1 ? 0.25 : 2.11 + 0.32 * beat,
    0.48 + 0.22 * wave,
  )
  r.shadow.scale.set(1 - 0.47 * raise, 1.14 - 0.43 * raise, 1)
}
