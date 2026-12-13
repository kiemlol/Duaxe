// Use the same module loader as the game so the model pack URL resolves under Node.
import { createServer } from 'vite'
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
const app = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
after(() => app.close())
const { createPowers, locked } = await app.ssrLoadModule('./powers.js')
const world = await app.ssrLoadModule('./world.js')
function race(item, distances = [100, 109, 112, 125, 84, 60]) {
  const L = 1600,
    wrap = (d) => ((d % L) + L) % L
  world.activate({
    root: new Group(),
    L,
    wrap,
    gap: (d) => wrap(d + 800) - 800,
    TAKEOFF: 494,
    LANDING: 542,
    airborne: (d) => wrap(d) >= 494 && wrap(d) < 542,
    parcels: [],
  })
  const rs = distances.map((d, i) => ({ d, i, x: 0, safe: 0, v: 50 }))
  const powers = createPowers(rs, () => {})
  powers.reset()
  const me = rs[0]
  me.item = item
  const use = () => powers.activate(me, 0)
  const tick = (t) => powers.tick(t, 1 / 90)
  return { rs, me, use, tick, powers }
}
test('vortex pulls nearby rivals on both sides, releases and grants brief immunity', () => {
  const { rs, use, tick } = race('vortex')
  assert.ok(use())
  assert.deepEqual(rs.map(locked), [false, true, true, false, true, false])
  tick(0.66)
  assert.equal(rs[1].d, rs[4].d)
  tick(1.6)
  assert.ok(rs.every((r) => !locked(r)))
  assert.ok(rs[1].immune > 1.6)
})
test('eggs spread behind the caster, slow one victim each and expire on reset', () => {
  const { me, rs, powers, use, tick } = race('eggs')
  assert.ok(use())
  const eggs = powers.events.filter((e) => e.type === 'egg')
  assert.equal(new Set(eggs.map((e) => e.x)).size, 3)
  assert.ok(eggs.every((e) => e.d < me.d))
  me.d = rs[4].d = eggs[0].d
  tick(0.4)
  assert.equal(me.fx, null)
  assert.equal(rs[4].fx.type, 'slip')
  tick(1)
  assert.ok(rs[4].v < 20)
  tick(2)
  assert.equal(rs[4].fx, null)
  powers.reset()
  assert.deepEqual(powers.events, [])
})
test('ink targets the closest three and wears off', () => {
  const { rs, use, tick, powers } = race('ink')
  use()
  tick(0.55)
  assert.ok(rs.every((r) => r.inkAt < 0))
  tick(0.57)
  assert.deepEqual(
    rs.map((r) => r.inkAt > 0),
    [false, true, true, false, true, false],
  )
  assert.notEqual(powers.lane(rs[1], 0, 1), 0)
  assert.equal(powers.lane(rs[1], 0, 4.2), 0)
})
test('a portal requires steering through it, then exits 70 m ahead', () => {
  for (const x of [0, 4]) {
    const { me, powers, use, tick } = race('portal')
    assert.ok(use())
    const gate = powers.events[0]
    me.x = x
    me.d = gate.d
    tick(0.7)
    tick(0.91)
    assert.equal(me.d, gate.d + (x ? 0 : 70))
    assert.equal(me.fx?.type, x ? undefined : 'launch')
    assert.equal(me.epoch, x ? 0 : 1)
  }
})
test('portals avoid the gap and cannot jump past the finish', () => {
  const { me, use, powers } = race('portal')
  me.d = 415
  use()
  assert.equal(world.airborne(powers.events[0].exit), false)
  powers.reset()
  me.item = 'portal'
  me.d = 4780
  assert.equal(use(), false)
  assert.equal(me.item, 'portal')
})
test('swap exchanges lane and race distance with exactly the next racer, including over the lap line', () => {
  const { me, rs, use } = race('swap', [1598, 1630, 1603, 1512])
  rs[2].x = -3
  assert.ok(use())
  assert.deepEqual(
    rs.map((r) => [r.d, r.x]),
    [
      [1603, -3],
      [1630, 0],
      [1598, 0],
      [1512, 0],
    ],
  )
  const first = race('swap', [300, 290])
  assert.equal(first.use(), false)
  assert.equal(first.me.item, 'swap')
})
