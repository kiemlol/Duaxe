// Career data is separate from the v8 garage and the five legacy time records.
// Only a completed race has a reliable placing; never invent one from a time.
import { ids } from './courses.js'

export const CAREER_KEY = 'sakura-career-v1'
export const XP_PER_LEVEL = 120
const finishXP = [80, 65, 55, 40, 40, 40]
const debutXP = 20
const baseTitle = 'Tân binh'
const validPlace = n => Number.isInteger(n) && n >= 1 && n <= 6
const validMount = n => Number.isInteger(n) && n >= 0 && n < 9
const validTime = n => Number.isFinite(n) && n > 0 && n <= 86_400_000
const validStamp = n => Number.isSafeInteger(n) && n >= 0 && n < 8.64e15

function clean(raw) {
  const results = {}
  for (const id of ids) {
    const counts = raw?.results?.[id]
    results[id] = finishXP.map((_, i) => {
      const n = counts?.[i]
      return Number.isSafeInteger(n) && n > 0 && n <= 1e9 ? n : 0
    })
  }
  const recent = []
  if (Array.isArray(raw?.recent)) {
    for (const entry of raw.recent.slice(0, 5)) {
      if (!entry || !ids.includes(entry.courseId)) continue
      const {courseId, place, time, mount, at, xp} = entry
      if (!validPlace(place) || !validTime(time) || !validMount(mount) || !validStamp(at)) continue
      if (!results[courseId][place - 1]) continue
      const base = finishXP[place - 1]
      if (xp !== base && xp !== base + debutXP) continue
      recent.push({courseId, place, time, mount, at, xp})
    }
  }
  return {results, recent, customTitle: typeof raw?.customTitle === 'string' ? raw.customTitle : null}
}

function summarize(data, storageOK) {
  const medals = {}
  let xp = 0, tracks = 0, races = 0, wins = 0, podiums = 0
  for (const id of ids) {
    const counts = data.results[id]
    const bestPlace = counts.findIndex(n => n > 0) + 1 || null
    const total = counts.reduce((a, b) => a + b, 0)
    medals[id] = {
      bestPlace, races: total, wins: counts[0],
      medal: bestPlace ? ['gold','silver','bronze'][bestPlace - 1] ?? null : null,
    }
    if (!total) continue
    tracks++
    races += total
    wins += counts[0]
    podiums += counts[0] + counts[1] + counts[2]
    xp += debutXP + counts.reduce((sum,n,i) => sum + finishXP[i] * n, 0)
  }
  const challenges = [
    ['debut','Lần đầu cán đích','Hoàn thành một cuộc đua.',races,1,'Tay đua Sakura'],
    ['podium','Ánh đèn bục đua','Về trong top 3 ở ba cuộc đua.',podiums,3,'Ngôi sao bục đua'],
    ['tour','Vòng quanh thế giới','Về đích trên cả 5 đường đua.',tracks,ids.length,'Lữ khách bầu trời'],
  ].map(([id,name,description,count,goal,reward]) => ({
    id, name, description, goal, reward, progress: Math.min(count, goal), complete: count >= goal,
  }))
  const titles = [baseTitle, ...challenges.filter(c => c.complete).map(c => c.reward)]
  return {
    xp, level: 1 + Math.floor(xp / XP_PER_LEVEL), levelXP: xp % XP_PER_LEVEL, nextXP: XP_PER_LEVEL,
    title: titles.includes(data.customTitle) ? data.customTitle : titles.at(-1),
    races, wins, podiums, tracks, titles, medals, challenges, storageOK,
    recent: data.recent.map(r => ({...r})),
  }
}

export function createCareer(storage) {
  const backend = () => storage === undefined ? globalThis.localStorage : storage
  let data = clean(), active = false, storageOK = true, lastRead
  // Read again before any mutation, so a stale idle tab does not replace a
  // result saved in another tab. Never discard in-memory results after failure.
  function refresh() {
    if (!storageOK) return
    let serialized
    try { serialized = backend().getItem(CAREER_KEY) }
    catch { storageOK = false; return }
    if (serialized === lastRead) return
    lastRead = serialized
    try { data = clean(JSON.parse(serialized)) }
    catch { data = clean() }
  }
  function save() {
    if (!storageOK) return
    try {
      const serialized = JSON.stringify(data)
      backend().setItem(CAREER_KEY, serialized)
      lastRead = serialized
    } catch { storageOK = false }
  }
  function snapshot() { refresh(); return summarize(data,storageOK) }
  function equipTitle(title) {
    if (!snapshot().titles.includes(title)) return false
    data.customTitle = title
    save()
    return true
  }
  // A new attempt is armed by countdown, never by opening a course, leaving
  // the garage, replaying a clip, or revisiting the awards screen.
  function beginRace() { active = true }
  function cancelRace() { active = false }
  function recordRace({courseId,place,time,mount,at = Date.now()} = {}) {
    if (!active || !ids.includes(courseId) || !validPlace(place) ||
        !validTime(time) || !validMount(mount) || !validStamp(at)) return null
    active = false
    const before = snapshot()
    const first = before.medals[courseId].races === 0
    const xp = finishXP[place - 1] + (first ? debutXP : 0)
    data.results[courseId][place - 1]++
    data.recent.unshift({courseId, place, time, mount, at, xp})
    data.recent.length = Math.min(data.recent.length,5)
    save()
    const after = summarize(data,storageOK)
    return {
      xp, first, place, leveled: after.level > before.level, snapshot: after,
      unlocked: after.titles.filter(t => !before.titles.includes(t)),
    }
  }
  return { snapshot, equipTitle, beginRace, cancelRace, recordRace }
}
