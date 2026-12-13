import { createHash } from 'node:crypto'
// Convert the Blender exports once, leaving the editable GLBs intact.
// Bake the exact cel shading and the duplicate-position smoothing used for ink.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { Vector3 } from 'three'

const sun = new Vector3(-0.48, 0.86, 0.32).normalize()
const stroke = {
  Rock: 0.048,
  Sakura: 0.028,
  Pine: 0.03,
  Pagoda: 0.042,
  Torii: 0.036,
  Lamp: 0.026,
  Turn: 0.02,
}
function pack(name) {
  const src = readFileSync('public/' + name + '.glb')
  const length = src.readUInt32LE(12)
  const json = JSON.parse(src.toString('utf8', 20, 20 + length))
  const bin = src.subarray(28 + length)
  function view(index, Type, components) {
    const a = json.accessors[index],
      v = json.bufferViews[a.bufferView]
    if (
      v.byteStride ||
      a.sparse ||
      a.componentType !== (Type === Float32Array ? 5126 : 5123)
    )
      throw Error('Unexpected Blender vertex format')
    return new Type(
      bin.buffer,
      bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0),
      a.count * components,
    )
  }
  for (const node of json.nodes) {
    if (node.mesh == null) continue
    const [prim] = json.meshes[node.mesh].primitives,
      attr = prim.attributes
    const p = view(attr.POSITION, Float32Array, 3),
      n = view(attr.NORMAL, Float32Array, 3),
      c = view(attr.COLOR_0, Uint16Array, 4)
    const width = stroke[node.name] ?? (node.skin != null ? 0.008 : 0.012)
    const shared = new Map(),
      norms = []
    for (let i = 0; i < p.length / 3; i++) {
      const normal = new Vector3().fromArray(n, i * 3)
      const key = new Vector3()
        .fromArray(p, i * 3)
        .toArray()
        .map((x) => Math.round(x * 1000))
        .join(',')
      if (!shared.has(key)) shared.set(key, new Vector3())
      norms.push(shared.get(key).add(normal))
      const d = normal.dot(sun),
        light = d < -0.32 ? 0.49 : d < 0.05 ? 0.71 : d < 0.42 ? 0.918 : 1.085
      for (let j = 0; j < 3; j++)
        c[i * 4 + j] = Math.min(
          65535,
          Math.round(c[i * 4 + j] * (j === 2 ? light * 0.84 + 0.16 : light)),
        )
    }
    // The unlit material doesn't need normals at run time. Reuse their storage.
    for (let i = 0; i < norms.length; i++) {
      new Vector3()
        .fromArray(p, i * 3)
        .addScaledVector(norms[i].normalize(), width)
        .toArray(n, i * 3)
    }
    attr._INK = attr.NORMAL
    delete attr.NORMAL
  }
  let head = JSON.stringify(json)
  head += ' '.repeat((4 - (Buffer.byteLength(head) % 4)) % 4)
  const encoded = Buffer.from(head)
  const header = src.subarray(0, 20)
  header.writeUInt32LE(28 + encoded.length + bin.length, 8)
  header.writeUInt32LE(encoded.length, 12)
  return Buffer.concat([header, encoded, src.subarray(20 + length)])
}
mkdirSync('packed', { recursive: true })
const packed = gzipSync(Buffer.concat(['race', 'egypt', 'islands'].map(pack)), {
  level: 9,
})
writeFileSync('packed/cup.bin', packed)
console.log('Shared model library', packed.length, 'bytes')
writeFileSync(
  'packed/info.json',
  JSON.stringify({
    hash: createHash('sha256').update(packed).digest('hex'),
    size: packed.length,
  }),
)
