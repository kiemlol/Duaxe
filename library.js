import url from './packed/cup.bin?url'
import info from './packed/info.json'
import { gunzipSync } from 'three/addons/libs/fflate.module.js'

const $ = (id) => document.getElementById(id)
export function progress(n, text) {
  const value = Math.round(n)
  $('loadValue').textContent = value + '%'
  $('loadLabel').textContent = text
  $('loadTrack').setAttribute('aria-valuenow', value)
  $('loadFill').style.width = value + '%'
}
function openLibrary() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('sakura-sky-cup', 1)
    let expired = false
    const timer = setTimeout(() => {
      expired = true
      resolve(null)
    }, 900)
    request.onupgradeneeded = () => request.result.createObjectStore('packs')
    request.onerror = () => {
      clearTimeout(timer)
      reject(request.error)
    }
    request.onsuccess = () => {
      clearTimeout(timer)
      const db = request.result
      if (expired) {
        db.close()
        return
      }
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}
function read(db) {
  return new Promise((resolve, reject) => {
    const request = db.transaction('packs').objectStore('packs').get('models')
    const timer = setTimeout(() => resolve(null), 900)
    request.onsuccess = () => {
      clearTimeout(timer)
      resolve(request.result)
    }
    request.onerror = () => {
      clearTimeout(timer)
      reject(request.error)
    }
  })
}
function store(db, data) {
  // Replace the previous version atomically, only after validation.
  return new Promise((resolve, reject) => {
    const tx = db.transaction('packs', 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
    tx.objectStore('packs').put({ hash: info.hash, data }, 'models')
  })
}
async function download() {
  const label = 'Đang tải mô hình'
  progress(5, label)
  const response = await fetch(url, { cache: 'no-cache', priority: 'high' })
  if (!response.ok) throw Error('Game data ' + response.status)
  if (!response.body) return response.arrayBuffer()
  const bytes = new Uint8Array(info.size)
  const reader = response.body.getReader()
  let count = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    bytes.set(value, count)
    count += value.length
    progress(
      5 + (58 * count) / info.size,
      label +
        ' · ' +
        (count / 1e6).toFixed(1) +
        ' / ' +
        (info.size / 1e6).toFixed(1) +
        ' MB',
    )
  }
  if (count !== info.size) throw Error('Incomplete download')
  return bytes.buffer
}
async function inflate(data) {
  if (data?.byteLength !== info.size) throw Error('Invalid model pack size')
  if (globalThis.crypto?.subtle) {
    const hash = await crypto.subtle.digest('SHA-256', data)
    const hex = Array.from(new Uint8Array(hash), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join('')
    if (hex !== info.hash) throw Error('Invalid model pack hash')
  }
  if (typeof DecompressionStream === 'function') {
    const stream = new Response(data).body.pipeThrough(
      new DecompressionStream('gzip'),
    )
    return new Response(stream).arrayBuffer()
  }
  return gunzipSync(new Uint8Array(data)).buffer
}
export async function library() {
  const embedded = $('cupData')
  if (embedded) {
    progress(30, 'Đang đọc mô hình ngoại tuyến')
    const data = embedded.textContent.trim()
    const bytes = Uint8Array.fromBase64
      ? Uint8Array.fromBase64(data)
      : Uint8Array.from(atob(data), (s) => s.charCodeAt(0))
    progress(63, 'Đang giải nén mô hình')
    return inflate(bytes.buffer)
  }
  progress(3, 'Đang kiểm tra mô hình đã lưu')
  // Storage may be denied or evicted. The same loader still works without it.
  const db = await openLibrary().catch(() => null)
  const local = db && (await read(db).catch(() => null))
  if (local?.hash === info.hash) {
    progress(52, 'Đang đọc mô hình đã lưu')
    try {
      const bytes = await inflate(local.data)
      $('loading').dataset.source = 'local'
      db.close()
      return bytes
    } catch {
      /* replace an incomplete or corrupt entry below */
    }
  }
  let data, bytes
  try {
    data = await download()
    progress(64, 'Đang giải nén mô hình')
    bytes = await inflate(data)
  } catch (error) {
    db?.close()
    throw error
  }
  if (db) {
    progress(69, 'Đang lưu mô hình trên thiết bị')
    // Storage runs alongside scene construction, never on the critical path.
    store(db, data)
      .catch(() => {})
      .finally(() => db.close())
  }
  return bytes
}
