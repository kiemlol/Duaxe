let ctx,
  master,
  wind,
  enabled = true,
  volume = 0.8,
  beat = 0,
  next = 0
export function audio() {
  if (!ctx) {
    const ac = window.AudioContext || window.webkitAudioContext
    if (!ac) return
    ctx = new ac()
    master = ctx.createGain()
    master.gain.value = enabled ? 0.34 * volume : 0
    master.connect(ctx.destination)
    let noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
      data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource(),
      low = ctx.createBiquadFilter()
    low.frequency.value = 840
    wind = ctx.createGain()
    wind.gain.value = 0
    src.buffer = noise
    src.loop = true
    src.connect(low).connect(wind).connect(master)
    src.start()
  }
  if (ctx.state === 'suspended') ctx.resume()
}
export function setVolume(value) {
  volume = Math.min(1, Math.max(0, value))
  if (volume > 0) enabled = true
  if (ctx) master.gain.setTargetAtTime(enabled ? 0.34 * volume : 0,ctx.currentTime,0.018)
}
export function mute() {
  audio()
  enabled = !enabled
  if (ctx)
    master.gain.setTargetAtTime(enabled ? 0.34 * volume : 0, ctx.currentTime, 0.018)
  return enabled
}
export function note(
  f,
  len = 0.27,
  vol = 0.28,
  delay = 0,
  type = 'triangle',
  end = f,
) {
  if (!ctx || !enabled) return
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime + delay
  osc.type = type
  osc.frequency.setValueAtTime(f, t)
  osc.frequency.exponentialRampToValueAtTime(end, t + len)
  gain.gain.setValueAtTime(0.001, t)
  gain.gain.linearRampToValueAtTime(vol, t + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
  osc.connect(gain).connect(master)
  osc.start(t)
  osc.stop(t + len + 0.01)
}
export function chord(f = 440) {
  ;[1, 1.25, 1.5, 2].forEach((k, i) => note(f * k, 0.42, 0.29, i * 0.073))
}
export function music(
  speed,
  playing,
  course = 'japan',
  finalLap = false,
  replay = false,
) {
  if (!ctx) return
  wind.gain.setTargetAtTime(playing ? speed * 0.0025 : 0, ctx.currentTime, 0.09)
  if (!playing || !enabled) return
  const desert = course === 'egypt',
    pirate = course === 'pirate',
    dino = course === 'dino'
  const t = ctx.currentTime
  if (next < t) next = t
  while (next < t + 0.11) {
    let k = beat++ % 32,
      delay = next - t
    const bar = Math.floor((beat - 1) / 32) % 4
    const step =
      (pirate ? 0.168 : dino ? 0.19 : desert ? 0.177 : 0.182) *
      (finalLap ? 0.81 : replay ? 1.18 : 1)
    const bass = (
      pirate
        ? [146.83, 174.61, 130.81, 110]
        : dino
          ? [110, 87.31, 98, 82.41]
          : desert
            ? [146.83, 146.83, 196, 155.56]
            : [146.83, 110, 130.81, 98]
    )[k >> 3]
    if (k % 8 === 0) {
      // A sustained two-note backing with a soft bowed attack.
      for (const ratio of [1, 1.502, 2.005]) {
        const o = ctx.createOscillator(),
          v = ctx.createGain()
        o.type = 'triangle'
        o.frequency.value = bass * ratio
        v.gain.setValueAtTime(0, next)
        v.gain.linearRampToValueAtTime(0.038, next + 0.165)
        v.gain.exponentialRampToValueAtTime(0.001, next + step * 9)
        o.connect(v).connect(master)
        o.start(next)
        o.stop(next + step * 9)
      }
    }
    if (bar % 2 || finalLap) {
      if (k % 4 === 3) note(bass * 3, 0.26, 0.082, delay, 'sine')
      if (k % 4 === 2) note(286, 0.102, 0.142, delay, 'triangle', 113)
    }
    if (finalLap) {
      if (k % 2) note(173, 0.16, 0.22, delay, 'sine', 51)
      note(bass * [4, 6, 8, 6][k % 4], 0.141, 0.048, delay, 'sine')
    }
    if (pirate || dino) {
      const accent = k % 8
      if ((pirate ? [0, 3, 6] : [0, 2, 5, 6]).includes(accent))
        note(dino ? 130 : 201, 0.28, 0.47, delay, 'sine', dino ? 38 : 68)
      if ((pirate ? [2, 5, 7] : [1, 4, 7]).includes(accent))
        note(dino ? 257 : 816, 0.109, 0.155, delay, 'triangle', dino ? 89 : 457)
      if (accent % 4 === 0) note(bass, 0.52, 0.19, delay)
      const riff = pirate
        ? [2, 3, 4, 5, 0, 4, 3, 2, 3, 0, 4, 5, 6, 4, 0, 3]
        : [2, 0, 3, 0, 0, 2, 3, 4, 0, 3, 0, 2, 0, 1.5, 0, 2]
      const f = bass * riff[(k + (bar % 2) * 8) % 16]
      if (f) {
        note(
          f,
          pirate ? 0.34 : 0.54,
          0.178,
          delay,
          pirate ? 'triangle' : 'sine',
        )
        note(f * (pirate ? 2.005 : 1.504), 0.17, 0.064, delay + 0.014, 'sine')
      }
      next += step
      continue
    }
    if (desert) {
      const tune =
        bar >= 2
          ? [
              440, 0, 466, 523, 466, 440, 392, 0, 370, 392, 440, 0, 370, 311,
              294, 0, 392, 440, 0, 466, 523, 587, 622, 587, 523, 466, 440, 370,
              0, 311, 294, 0,
            ]
          : [
              294, 311, 370, 392, 0, 370, 311, 0, 294, 0, 440, 466, 440, 0, 392,
              370, 392, 0, 466, 523, 587, 0, 523, 466, 440, 392, 370, 0, 311,
              294, 0, 0,
            ]
      if ([0, 3, 6].includes(k % 8)) note(167, 0.243, 0.53, delay, 'sine', 53)
      if ([2, 5, 7].includes(k % 8))
        note(643, 0.083, 0.105, delay, 'triangle', 313)
      if (k % 4 === 0)
        note([146.83, 146.83, 196, 155.56][k >> 3], 0.59, 0.19, delay)
      if (tune[k]) {
        note(tune[k], 0.45, 0.17, delay, 'triangle', tune[k] * 0.995)
        note(tune[k] * 2.01, 0.225, 0.06, delay + 0.011, 'sine')
      }
      next += step
      continue
    }
    if (k % 4 === 0 || k % 8 === 5) note(151, 0.31, 0.44, delay, 'sine', 48)
    if (k % 2 === 0) note([146.83, 110, 130.81, 98][k >> 3], 0.36, 0.16, delay)
    let pitch = [
      587, 0, 659, 880, 0, 988, 880, 0, 659, 0, 587, 0, 440, 0, 494, 523, 587,
      0, 784, 0, 988, 1175, 0, 880, 784, 659, 0, 587, 0, 440, 0, 0,
    ][k]
    if (bar === 1 || bar === 3)
      pitch = [
        880, 0, 784, 659, 587, 0, 440, 587, 659, 880, 0, 988, 880, 659, 0, 440,
        523, 587, 659, 0, 784, 1047, 988, 880, 784, 0, 659, 587, 494, 0, 440, 0,
      ][k]
    if (pitch) {
      note(pitch, 0.41, 0.103, delay)
      note(pitch * 2.008, 0.1, 0.036, delay, 'sine')
      if (bar === 2 || finalLap)
        note(pitch / 2, 0.39, 0.093, delay + 0.07, 'triangle')
    }
    next += step
  }
}

export function fanfare(awards) {
  if (!awards) {
    chord(392)
    chord(196)
    return
  }
  const parts = [
    294, 370, 440, 0, 587, 0, 494, 440, 392, 494, 587, 0, 740, 0, 659, 0, 587,
  ]
  parts.forEach((f, i) => {
    if (!f) return
    const t = 0.12 + i * 0.135,
      l = i === 16 ? 1.9 : 0.48
    note(f, l, 0.245, t)
    note(f * 1.502, l, 0.072, t + 0.02, 'sine')
    note(f / 2, l, 0.176, t + 0.016)
    if (i % 4 === 0) note(182, 0.53, 0.52, t, 'sine', 45)
  })
}
