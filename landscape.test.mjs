import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import * as T from 'three'
import { createSky } from './sky.js'

// Record the actual paint commands without needing a browser or an extra
// dependency in the offline game. Catch NaNs, leaked transforms, and scenery
// that changes on reload because it used the race's or the global RNG.
function record(id, w = 932, h = 430, dpr = 3) {
  const hash = createHash('sha256')
  let stack = 0, canvases = 0
  const write = (op, args) => {
    for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value), op)
    hash.update(op + ':' + args.join(',') + ';')
  }
  const ctx = new Proxy({}, {
    get: (obj, name) => {
      if (name in obj) return obj[name]
      return (...args) => {
        write(name, args)
        if (name === 'save') stack++
        if (name === 'restore') assert.ok(--stack >= 0)
        if (name.endsWith('Gradient')) return { addColorStop: (...s) => write('stop', s) }
      }
    },
    set: (obj, name, value) => {
      write(name, [value])
      obj[name] = value
      return true
    },
  })
  globalThis.document = { createElement(type) {
    assert.equal(type, 'canvas')
    canvases++
    return { getContext(kind) { assert.equal(kind, '2d'); return ctx } }
  } }
  Object.assign(globalThis, { innerWidth: w, innerHeight: h, devicePixelRatio: dpr })
  const sky = createSky(id)
  assert.equal(stack, 0)
  assert.equal(canvases, 1)
  return { sky, digest: hash.digest('hex') }
}

const rebuilt = ['pirate', 'dino', 'danang']

test('the five race panoramas are distinct, deterministic and stable across phone rotation', () => {
  const ids = ['japan', 'egypt', ...rebuilt]
  const digests = ids.map(id => record(id).digest)
  assert.equal(new Set(digests).size, ids.length)
  ids.forEach((id, i) => assert.equal(record(id, 430, 932).digest, digests[i]))
})

test('each new sky stays a single camera-centred, unfogged dome with the original phone texture budget', () => {
  for (const id of rebuilt) {
    const { sky } = record(id)
    const { map, side, fog, depthWrite } = sky.material
    assert.equal(sky.children.length, 0)
    assert.equal(side, T.BackSide)
    assert.equal(fog, false)
    assert.equal(depthWrite, false)
    assert.equal(map.colorSpace, T.SRGBColorSpace)
    assert.equal(map.wrapS, T.RepeatWrapping)
    assert.equal(map.image.width, 2560)
    assert.equal(map.image.height, 1280)
    const wide = record(id, 1920, 1080, 1).sky.material.map
    assert.ok(wide.image.width <= 3072)
    assert.equal(wide.image.width, 2 * wide.image.height)
    // Check both directions beside the ±π seam, as seen in rear views.
    sky.position.set(206, 9, -24)
    sky.updateMatrixWorld()
    for (const yaw of [0, Math.PI/2, -Math.PI/2, 3.14, -3.14]) {
      const ray = new T.Raycaster(sky.position, new T.Vector3(Math.sin(yaw), 0, -Math.cos(yaw)))
      const [hit] = ray.intersectObject(sky)
      assert.ok(hit && Math.abs(hit.uv.x - (.5 + yaw / (2*Math.PI))) < .0001)
      assert.ok(Math.abs(hit.uv.y - .5) < .0001)
    }
  }
})
