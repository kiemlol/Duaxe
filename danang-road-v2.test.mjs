import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { buildDanangRoad } from './danang-road-v2.js'
import { courses } from './courses.js'

test('road batches preserve the water jump, keep both verges out of the lanes and share one asphalt atlas', () => {
  const { length: L, pads, jump: TAKEOFF } = courses.danang
  const LANDING = TAKEOFF + 48,
    scene = new T.Group()
  let batches = 0,
    quads = 0,
    paint = 0,
    textures = 0
  const frame = (d) => ({
    dir: new T.Vector3(0, 0, -1),
    r: new T.Vector3(1, 0, 0),
    at: (x = 0, y = 0, z = 0) => new T.Vector3(x, y, -d - z),
  })
  function texture(w, h, draw) {
    textures++
    draw(
      {
        createLinearGradient() {
          return { addColorStop() {} }
        },
        fillRect() {
          paint++
        },
        beginPath() {},
        lineTo() {},
        moveTo() {},
        stroke() {},
      },
      w,
      h,
    )
    return new T.Texture()
  }
  const face = (...args) => {
    quads++
    for (const p of args.slice(0, 4)) {
      assert.ok(p.toArray().every(Number.isFinite))
      if (p.y > 0.13)
        assert.ok(
          Math.abs(p.x) > 5.94,
          'raised geometry intrudes into racing line',
        )
      if (Math.abs(p.x) < 6)
        assert.ok(-p.z <= TAKEOFF || -p.z >= LANDING, 'solid road over the gap')
    }
  }
  buildDanangRoad({
    scene,
    frame,
    L,
    pads,
    face,
    batch: () => batches++,
    TAKEOFF,
    LANDING,
    texture,
  })
  assert.equal(textures, 1)
  assert.ok(paint > 1000)
  assert.ok(quads > 11000 && quads < 40000)
  assert.ok(batches > 16 && batches < 32)
  assert.ok(scene.children.length > 4 && scene.children.length <= 12)
  let length = 0
  for (const mesh of scene.children) {
    const pos = mesh.geometry.attributes.position
    assert.equal(mesh.material.map, scene.children[0].material.map)
    assert.equal(pos.count, mesh.geometry.attributes.uv.count)
    assert.equal(pos.count, mesh.geometry.attributes.color.count)
    for (let i = 0; i < pos.count; i += 4) {
      const d = -pos.getZ(i),
        end = -pos.getZ(i + 2)
      assert.ok(d >= LANDING || end <= TAKEOFF)
      assert.ok(pos.getX(i) < -6.14 && pos.getX(i + 1) > 6.14)
      length += end - d
    }
  }
  assert.equal(length, L - 48)
})
