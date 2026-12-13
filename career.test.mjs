import test from 'node:test'
import assert from 'node:assert/strict'
import { createCareer, CAREER_KEY } from './career.js'
import { courses, ids } from './courses.js'
import { profileStore } from './lobby-profile.js'

function memory() {
  const data = new Map()
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
  }
}
const result = { courseId: 'japan', time: 92.015, place: 1, mount: 3, at: 100 }
function finish(career, place = 1, courseId = 'japan', at = 100) {
  career.beginRace()
  return career.recordRace({ ...result, place, courseId, at })
}

test('v8 saves retain equipped skin, mount and times; a time alone does not imply a ranked finish', () => {
  const storage = memory()
  const old = profileStore(storage)
  old.set({ mount: 7, skin: 'tide' })
  for (const id of ids) old.record(courses[id].record, 78.75)
  const career = createCareer(storage)
  const before = career.snapshot()
  assert.equal(before.title, 'Tân binh')
  assert.equal(before.races, 0)
  assert.equal(before.tracks, 0)
  assert.equal(before.xp, 0)
  assert.equal(before.level, 1)
  assert.deepEqual(before.challenges.map(c => c.complete), [false, false, false])
  assert.equal(storage.getItem(CAREER_KEY), null)
  finish(career)
  const again = profileStore(storage)
  assert.equal(again.value.mount, 7)
  assert.equal(again.value.skin, 'tide')
  for (const id of ids) assert.equal(again.best(courses[id].record), 78.75)
})

test('one award per live countdown: no credits on opening, aborting, repeating the callback or replaying', () => {
  const career = createCareer(memory())
  assert.equal(career.recordRace(result), null)
  career.beginRace()
  career.cancelRace()
  assert.equal(career.recordRace(result), null)
  assert.equal(career.snapshot().races, 0)
  assert.equal(finish(career).xp, 100)
  assert.equal(career.recordRace(result), null)
  assert.equal(career.snapshot().races, 1)
  career.beginRace()
  career.beginRace()
  assert.equal(career.recordRace(result).xp, 80)
  assert.equal(career.recordRace(result), null)
  assert.equal(career.snapshot().races, 2)
})

test('XP for each placing, first-track bonus once, exact level boundary, best medal never downgraded', () => {
  const career = createCareer(memory())
  const first = finish(career, 6)
  assert.equal(first.xp, 60)
  assert.equal(first.first, true)
  assert.equal(first.snapshot.medals.japan.bestPlace, 6)
  assert.equal(first.snapshot.medals.japan.medal, null)
  const second = finish(career, 5, 'danang')
  assert.equal(second.leveled, true)
  assert.equal(second.snapshot.level, 2)
  assert.equal(second.snapshot.levelXP, 0)
  assert.equal(second.snapshot.nextXP, 120)
  const repeats = [4, 3, 2, 1, 6].map(n => finish(career, n))
  assert.deepEqual(repeats.map(r => r.xp), [40, 55, 65, 80, 40])
  assert.deepEqual(repeats.map(r => r.snapshot.medals.japan.medal), [null, 'bronze', 'silver', 'gold', 'gold'])
  const view = career.snapshot()
  assert.deepEqual(view.medals.japan, { bestPlace: 1, races: 6, wins: 1, medal: 'gold' })
  assert.equal(view.xp, 400)
  assert.equal(view.wins, 1)
  assert.equal(view.races, 7)
  assert.equal(view.podiums, 3)
  assert.equal(view.tracks, 2)
})

test('challenges only unlock once, award two simultaneous milestones and respect a pinned title', () => {
  const storage = memory()
  const career = createCareer(storage)
  assert.equal(career.equipTitle('Tay đua Sakura'), false)
  const first = finish(career, 2)
  assert.deepEqual(first.unlocked, ['Tay đua Sakura'])
  assert.equal(first.snapshot.title, 'Tay đua Sakura')
  assert.deepEqual(finish(career, 3, 'danang').unlocked, [])
  assert.equal(career.equipTitle('Tân binh'), true)
  finish(career, 4, 'pirate')
  finish(career, 5, 'egypt')
  assert.deepEqual(career.snapshot().challenges.map(c => c.progress), [1, 2, 4])
  const last = finish(career, 1, 'dino')
  assert.deepEqual(last.unlocked, ['Ngôi sao bục đua', 'Lữ khách bầu trời'])
  assert.equal(last.snapshot.title, 'Tân binh')
  assert.deepEqual(finish(career).unlocked, [])
  assert.equal(career.equipTitle('Ngôi sao bục đua'), true)
  assert.equal(career.equipTitle('not a title'), false)
  const restored = createCareer(storage).snapshot()
  assert.deepEqual(restored.challenges.map(c => c.progress), [1, 3, 5])
  assert.equal(restored.title, 'Ngôi sao bục đua')
})

test('only five newest results persist; snapshots cannot mutate state and a stale tab refreshes', () => {
  const storage = memory()
  const career = createCareer(storage)
  const other = createCareer(storage)
  other.snapshot()
  for (let i = 1; i <= 5; ++i) finish(career, i, 'danang', i)
  finish(other, 6, 'pirate', 6)
  const view = career.snapshot()
  assert.deepEqual(view.recent.map(r => r.at), [6, 5, 4, 3, 2])
  assert.deepEqual(view.recent[0], { ...result, courseId: 'pirate', at: 6, place: 6, xp: 60 })
  assert.equal(view.races, 6)
  assert.deepEqual(view, createCareer(storage).snapshot())
  view.recent[0].time = 0
  view.medals.danang.wins = 77
  assert.equal(career.snapshot().recent[0].time, 92.015)
  assert.equal(career.snapshot().medals.danang.wins, 1)
})

test('broken storage and quota failures keep session awards and titles usable', () => {
  const blocked = () => { throw new Error('storage disabled') }
  for (const storage of [{ getItem: blocked }, { getItem: () => null, setItem: blocked }]) {
    const career = createCareer(storage)
    assert.equal(finish(career, 1).snapshot.storageOK, false)
    assert.equal(finish(career, 1).snapshot.xp, 180)
    assert.equal(career.equipTitle('Tân binh'), true)
    assert.equal(career.snapshot().title, 'Tân binh')
    assert.equal(career.snapshot().races, 2)
  }
})

test('malformed payloads and invalid race inputs cannot forge medals, awards or display titles', () => {
  const storage = memory()
  storage.setItem(CAREER_KEY, 'broken')
  assert.equal(createCareer(storage).snapshot().xp, 0)
  storage.setItem(CAREER_KEY, JSON.stringify({
    xp: 999, customTitle: '<img>', results: { japan: [-1, 0.5, '20', 1e40], other: [1] },
    recent: [null, result, { ...result, xp: 100 }, { ...result, courseId: 'constructor' }],
  }))
  const career = createCareer(storage)
  const clean = career.snapshot()
  assert.equal(clean.xp, 0)
  assert.equal(clean.title, 'Tân binh')
  assert.deepEqual(clean.recent, [])
  career.beginRace()
  for (const bad of [{ place: 7 }, { place: 1.5 }, { mount: 9 }, { courseId: '__proto__' },
    { time: 0 }, { time: Infinity }, { time: NaN }, { at: -1 }]) {
    assert.equal(career.recordRace({ ...result, ...bad }), null)
  }
  assert.equal(career.snapshot().races, 0)
  assert.equal(career.recordRace(result).xp, 100)
})
