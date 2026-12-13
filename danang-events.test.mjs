import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { createDanangEvents } from './danang-events.js'

const L = 1800
const frame = (d) => ({
  p: new T.Vector3(0, 0, -d),
  q: new T.Quaternion(),
  at: (x = 0, y = 0, z = 0) => new T.Vector3(x, y, -d - z),
})
const rider = (d, x = 0, i = 0) => ({ i, d, x, v: 49, safe: 0, stun: 0 })
function setup() {
  const scene = new T.Group()
  const gap = (d) => d - Math.round(d / L) * L
  return { scene, events: createDanangEvents({ L, frame, scene, gap }) }
}

test('Cầu Rồng warns early, leaves one lane open and alternates between packs', () => {
  const { events } = setup()
  for (let lap = 0; lap < 3; lap++) {
    const start = 10 + lap * 40
    const me = rider(lap * L + 350),
      rival = rider(lap * L + 368, 0, 1)
    const rs = [me, rival]
    events.tick(rs, start)
    const dragon = events.sites.find((s) => s.d === 440)
    assert.equal(dragon.live, true)
    assert.equal(dragon.side, lap % 2 ? 1 : -1)
    rival.d = lap * L + 396
    const escape = events.lane(rival, 0, start + 0.2)
    assert.ok(escape * dragon.side < -2)
    me.d = rival.d = lap * L + 440
    assert.equal(events.stoneHit(me, start + 0.5), false)
    me.x = escape
    assert.equal(events.stoneHit(me, start + 1.4), false)
    me.x = 0
    me.safe = start + 1.55
    assert.equal(events.stoneHit(me, start + 1.5), false)
    assert.equal(events.stoneHit(me, start + 1.6), true)
    assert.match(events.hitLabel, lap % 2 ? /NƯỚC/ : /LỬA/)
    assert.equal(events.stoneHit(rival, start + 1.6), true)
    // No repeated impact when stun wears off near the trailing edge.
    assert.equal(events.stoneHit(me, start + 1.6 + 1.36), false)
    me.d = rival.d = lap * L + 478
    events.tick(rs, start + 3.6)
    assert.equal(dragon.live, false)
  }
})

test('roadworks and baskets collide at their visible X only, even across laps', () => {
  const { scene, events } = setup()
  for (const d of [240, 650, 1120, 1260, 1610]) {
    const r = rider(d + L)
    const t = d / 49
    events.scenery(d, 1000, t)
    const root = scene.children.find((g) => g.position.z === -d)
    assert.ok(root.visible)
    r.x = root.children[0].position.x
    r.fx = { type: 'launch' }
    assert.equal(events.stoneHit(r, t), false)
    r.fx = null
    const x = r.x
    r.x = x > 0 ? -4.9 : 4.9
    assert.equal(events.stoneHit(r, t), false)
    r.x = x
    assert.equal(events.stoneHit(r, t), true)
    assert.match(events.hitLabel, d === 240 || d === 1120 ? /RÀO/ : /THÚNG/)
  }
})

test('crosswind opposes steering, stops outside its zone, respects protection', () => {
  const { events } = setup()
  const me = rider(770),
    ai = rider(770, 0, 1),
    outside = rider(810, 0, 2)
  ai.safe = 1
  for (let j = 1; j <= 30; j++) events.tick([me, ai, outside], j / 90)
  assert.ok(me.x < -1.8 && me.x > -2.1)
  assert.equal(ai.x, 0)
  assert.equal(outside.x, 0)
  assert.ok(events.lane(ai, 0, 0.3) > 0)
})

test('festival awards at most one turbo per lap, supports AI, and resets', () => {
  const { events } = setup()
  const me = rider(1420, 3),
    ai = rider(1420, -3, 1)
  events.tick([me, ai], 1)
  assert.equal(events.takeFestivalBoost(), false)
  assert.ok(ai.v > 49)
  me.x = -3
  events.tick([me], 1.01)
  assert.equal(events.takeFestivalBoost(), true)
  assert.equal(events.takeFestivalBoost(), false)
  events.tick([me], 1.02)
  assert.equal(events.takeFestivalBoost(), false)
  events.tick([rider(1560)], 5)
  me.d += L
  me.x = 3
  events.tick([me], 42)
  assert.equal(events.takeFestivalBoost(), true)
  events.reset()
  assert.equal(events.takeFestivalBoost(), false)
  assert.ok(events.sites.every((s) => !s.live))
  events.tick([rider(1420, -3)], 1)
  assert.equal(events.takeFestivalBoost(), true)
})

test('instanced animation remains bounded, finite and rewindable', () => {
  const { events, scene } = setup()
  for (const site of events.sites) {
    const me = rider(site.d - 80)
    events.tick([me], 1)
    me.d += 80
    me.x = -3
    events.tick([me], 2)
    const snapshots = []
    for (const t of [2.38, 2.85, 2.38]) {
      events.update(t)
      events.scenery(site.d, 99, t)
      const data = []
      site.root.traverseVisible((m) => {
        if (!m.isInstancedMesh) return
        assert.ok(m.count > 0 && m.count <= m.instanceMatrix.count)
        data.push(...m.instanceMatrix.array.slice(0, m.count * 16))
      })
      assert.ok(data.length && data.every(Number.isFinite))
      snapshots.push(data)
    }
    assert.deepEqual(snapshots[0], snapshots[2])
    assert.notDeepEqual(snapshots[0], snapshots[1])
  }
  events.reset()
  assert.ok(scene.children.every((m) => !m.visible))
})
