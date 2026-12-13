import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createEncounters } from './guardians.js'
import {
  hazards,
  hazardState,
  kraken,
  dinosaur,
  obstacles,
} from './wildlife.js'
import { courses } from './courses.js'

const frame = (d) => ({
  p: new T.Vector3(0, 0, -d),
  q: new T.Quaternion(),
  at: (x = 0, y = 0, z = 0) => new T.Vector3(x, y, -d - z),
})
function course(id) {
  const L = courses[id].length
  return {
    gap: (n) => n - Math.round(n / L) * L,
    scene: new T.Group(),
    model: () => new T.Group(),
    frame,
    dino: id === 'dino',
  }
}
const rider = (i, d, x = 0, v = 49) => ({
  i,
  d,
  x,
  v,
  safe: 0,
  stun: 0,
  root: new T.Group(),
  shadow: new T.Group(),
})
const quiet = () => {}

test('Kraken breaks two lanes, rescues fallen riders and restores the bridge', () => {
  const s = {
    d: 312,
    base: frame(312),
    kraken: true,
    dog: true,
    tiles: [-1, 0, 1].map((col) => ({
      col,
      mesh: new T.Group(),
      center: new T.Vector3(),
      j: 0,
      r: 0.5,
    })),
  }
  const encounters = createEncounters(
    { ...course('pirate'), guardian: kraken },
    [s],
  )
  const racers = [rider(0, 32), rider(1, 66)]
  encounters.tick(racers, 0, quiet)
  assert.equal(s.live, false)
  racers[0].d = 249
  encounters.tick(racers, 0.3, quiet)
  assert.equal(s.live, true)
  const crash = s.start + s.impact + 0.01
  racers[0].d = 307
  racers[1].d = 311
  racers[1].x = -4 * s.side
  racers.push(rider(2, 1840 + 308, s.side * 4))
  encounters.tick(racers, crash, quiet)
  assert.ok(racers[0].fall && racers[2].fall)
  assert.ok(!racers[1].fall)
  encounters.update(crash + 0.96)
  encounters.pose(racers[0], crash + 0.96)
  assert.ok(s.foam.visible)
  assert.deepEqual(
    s.tiles.filter((t) => t.mesh.visible).map((t) => t.col),
    [-s.side],
  )
  encounters.tick(racers, crash + 1.35, quiet)
  assert.equal(racers[0].d, 331)
  assert.equal(racers[2].d, 2171)
  assert.ok(!racers[0].fall)
  encounters.tick(racers, crash + 3.6, quiet)
  encounters.update(crash + 3.6)
  assert.ok(s.tiles.every((t) => t.mesh.visible && t.mesh.position.y === 0))
})
function pursuit(v, dodge = false, bot = false) {
  const hunt = dinosaur(course('dino'))
  const r = rider(bot ? 1 : 0, 265, 0, v)
  const rs = bot ? [rider(0, 57), r] : [r]
  const s = hunt.sites[0]
  for (let j = 0; j < 540; j++) {
    if (dodge && Number.isFinite(s.bite)) r.x = 4
    hunt.tick(rs, j / 90, quiet)
    if (!r.stun) r.d += v / 90
  }
  assert.equal(s.live, false)
  return [r.stun, hunt.chomped]
}
test('T-Rex can catch a player or AI, but a lane change and a boost each work', () => {
  assert.deepEqual(pursuit(49), [1.36, true])
  assert.deepEqual(pursuit(49, false, true), [1.36, false])
  assert.deepEqual(pursuit(49, true), [0, false])
  assert.deepEqual(pursuit(68), [0, false])
})
for (const id of ['dino', 'pirate'])
  test(id + ' obstacles use the visible lane, warning and cooldown', () => {
    const valley = { lane: (r, x) => x }
    const update = obstacles(course(id), valley)
    for (const data of hazards[id]) {
      const r = rider(0, data[1])
      let hits = 0
      for (let j = 0; j < 160; j++) {
        const t = j * 0.025,
          h = hazardState(data, t)
        update(t, r.d)
        r.x = h.x
        r.safe = 0
        assert.equal(valley.stoneHit(r, t), h.active)
        if (h.warn) assert.equal(h.active, false)
        r.x = h.x < 0 ? 5.4 : -5.4
        assert.ok(!valley.stoneHit(r, t))
        r.x = h.x
        r.safe = t + 0.1
        assert.ok(!valley.stoneHit(r, t))
        if (h.active) hits++
      }
      assert.ok(hits > 0)
    }
  })
