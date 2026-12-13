import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { celebrate } from './podium.js'

function racer(kind) {
  const r = {
    kind,
    root: new Group(),
    body: new Group(),
    pilot: new Group(),
    sash: new Group(),
    shadow: new Group(),
    pose() {},
    gesture() {},
  }
  r.root.add(r.body, r.shadow)
  return r
}

test('the podium discards replay orientation and portal scaling', () => {
  const camera = new Vector3(-1.41, 5.21, 14.82)
  for (const [place, x] of [-0.29, -3.66, 3.66].entries()) {
    const r = racer(0)
    r.root.position.set(x, 1, 0)
    const facing = camera.clone().sub(r.root.position).setY(0).normalize()
    for (const angles of [
      [0, 0, 0],
      [Math.PI, 0, Math.PI],
      [1.34, -1, 2.3],
    ]) {
      r.root.rotation.set(...angles)
      r.body.scale.setScalar(0.03)
      r.body.position.set(1, -4, -3)
      r.body.rotation.set(2, 1, 0)
      celebrate(r, 0, place, camera, 1)
      assert.ok(
        new Vector3(0, 0, -1).applyQuaternion(r.root.quaternion).dot(facing) >
          0.99999,
      )
      assert.ok(
        new Vector3(0, 1, 0).applyQuaternion(r.root.quaternion).y > 0.99999,
      )
      assert.deepEqual(r.body.scale.toArray(), [1, 1, 1])
      assert.equal(r.body.position.x, 0)
      assert.equal(r.body.position.z, 0)
    }
  }
})

test('all nine mounts stay forward and maintain podium clearance throughout the celebration', () => {
  const camera = new Vector3(0, 4.29, 13.4)
  for (let kind = 0; kind < 9; kind++) {
    const r = racer(kind)
    for (let frame = 0; frame < 300; frame++) {
      celebrate(r, frame / 30, 0, camera, 1)
      assert.ok(r.body.position.y > 1.013)
      assert.equal(r.body.rotation.y, 0)
      assert.ok(Math.abs(r.pilot.rotation.y) < 0.01)
      assert.ok(
        new Vector3(0, 0, -1).applyQuaternion(r.body.quaternion).z < -0.96,
      )
    }
  }
})
