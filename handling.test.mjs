import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  slide,
  driftFill,
  draft,
  initialDrive,
  tiers,
  jumpInput,
  spinJump,
  clearJump,
  dynamics,
} from './handling.js'
test('a tap cannot earn a boost, each level releases only once', () => {
  for (const [seconds, n] of [
    [0.2, 0],
    [0.4, 1],
    [1, 2],
    [1.4, 3],
  ]) {
    const s = initialDrive()
    for (let i = 0; i < seconds * 90; i++) slide(s, 1 / 90, true, -1)
    assert.equal(s.tier, n)
    assert.ok(driftFill(s) >= n / 3)
    assert.equal(slide(s, 0.01, false, 0), n)
    assert.equal(slide(s, 0.01, false, 0), 0)
    assert.equal(driftFill(s), 0)
    if (n >= 2) {
      assert.ok(tiers[n].duration > tiers[n - 1].duration)
      assert.ok(tiers[n].cap > tiers[n - 1].cap)
    }
  }
})
test('steering starts drift and permits countersteer but an interruption cancels it', () => {
  const s = initialDrive()
  slide(s, 2, true, 0)
  assert.equal(s.charge, 0)
  slide(s, 0.4, true, 1)
  slide(s, 0.2, true, 0)
  slide(s, 0.5, true, -1)
  assert.equal(s.side, 1)
  assert.equal(s.tier, 2)
  assert.equal(slide(s, 0.01, false, 0, false), 0)
  assert.equal(s.tier, 0)
})
test('draft rewards only a sustained, aligned chase of a moving racer, then cools down', () => {
  const s = initialDrive(),
    r = { i: 1, d: 117, v: 42, x: 0 },
    rs = [{ i: 0, d: 99, x: 0 }, r]
  assert.equal(draft(s, rs, 0, 0.31, true), false)
  assert.ok(s.draft > 0.44)
  r.x = -3
  assert.equal(draft(s, rs, 0.31, 0.35, true), false)
  assert.equal(s.draft, 0)
  r.x = 0
  assert.equal(draft(s, rs, 1, 0.62, true), true)
  assert.equal(draft(s, rs, 2, 0.8, true), false)
  for (const props of [
    { d: 98 },
    { d: 129 },
    { v: 0 },
    { finish: 1 },
    { fall: {} },
  ]) {
    assert.equal(draft(s, [rs[0], { ...r, ...props }], 7, 1, true), false)
  }
})
test('trick window includes ramp input, locks out a second trick and finishes on both courses', () => {
  for (const start of [494, 736]) {
    const s = initialDrive(),
      end = start + 48
    assert.ok(!jumpInput(s, start - 15, start, end, -1, 1))
    assert.ok(!jumpInput(s, end - 15, start, end, -1, 1))
    assert.ok(jumpInput(s, start - 5, start, end, -1, 1))
    assert.ok(!jumpInput(s, start + 10, start, end, 1, 1))
    assert.equal(s.roll, -1)
    spinJump(s, start + 24, end)
    assert.ok(s.angle > 0.45 && s.angle < 0.6)
    spinJump(s, end - 0.4, end)
    assert.equal(s.angle, 1)
    clearJump(s)
    assert.equal(s.jumpStart, -1)
  }
})
test('boost zoom is smoothed and returns to cruise', () => {
  const s = initialDrive()
  dynamics(s, 0.05, 70, 1)
  assert.ok(s.zoom > 0 && s.zoom < 0.4)
  dynamics(s, 0.5, 70, 1)
  assert.ok(s.zoom > 0.9)
  dynamics(s, 2, 0, 0)
  assert.ok(s.zoom < 0.01)
})
