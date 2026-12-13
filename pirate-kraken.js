import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { gunzipSync } from 'three/addons/libs/fflate.module.js'

// Requested only while building Pirate Bay, alongside its original island
// library. Vite fingerprints this URL; file:// uses the same embedded bytes.
export async function getKrakenArt() {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 6000)
  try {
    const data = document.getElementById('pirateBlenderData')
    const url = data
      ? JSON.parse(data.textContent).kraken
      : new URL('./models/pirate-kraken/pirate-kraken.glb.gz', import.meta.url)
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw Error('HTTP ' + response.status)
    const bytes = gunzipSync(new Uint8Array(await response.arrayBuffer()))
    const { scene } = await new GLTFLoader().parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      '',
    )
    const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
    function read(name) {
      const part = scene.getObjectByName(name)
      if (!part?.isMesh || part.children.length || !part.geometry.hasAttribute('color'))
        throw Error('Thiếu chi tiết ' + name)
      part.material = material
      return part
    }
    return { mantle: read('Kraken'), cup: read('KrakenSucker') }
  } catch (error) {
    console.warn('Vịnh Hải Tặc: dùng Kraken dự phòng.', error.message)
    return null
  } finally {
    clearTimeout(timer)
  }
}
