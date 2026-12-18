import test from 'node:test'
import assert from 'node:assert/strict'
import { currentStreak, emptyProgress, KEY, loadProgress, migrate, recordDay, saveProgress, VERSION } from '../src/game/storage.js'

const memory = () => {
  const data = {}
  return { getItem: key => data[key] ?? null, setItem: (key, value) => { data[key] = value }, data }
}

test('저장 형식에 버전이 있고, 저장한 것을 그대로 다시 읽는다', () => {
  const storage = memory()
  const progress = emptyProgress()
  progress.chars['山'] = { h2m: 2, m2h: 0, mastered: false, right: 2, wrong: 0 }
  assert.equal(saveProgress(progress, storage), true)
  assert.equal(JSON.parse(storage.data[KEY]).version, VERSION)
  assert.deepEqual(loadProgress(storage), progress)
})

test('비어 있거나 망가진 기록은 새 기록으로 시작한다', () => {
  assert.deepEqual(loadProgress(memory()), emptyProgress())
  const broken = memory()
  broken.setItem(KEY, '{not json')
  assert.deepEqual(loadProgress(broken), emptyProgress())
  assert.deepEqual(migrate({ chars: {} }), emptyProgress(), '버전 없는 자료는 읽지 않는다')
})

test('앱보다 새 형식의 기록은 덮어쓰지 않는다', () => {
  const storage = memory()
  storage.setItem(KEY, JSON.stringify({ version: VERSION + 1, chars: { 山: {} } }))
  const progress = loadProgress(storage)
  assert.equal(progress.readOnly, true)
  assert.equal(saveProgress(progress, storage), false)
  assert.equal(JSON.parse(storage.data[KEY]).version, VERSION + 1)
})

test('연속 학습 일수: 오늘까지 이어진 날 수, 오늘 아직 안 했으면 어제까지', () => {
  const progress = emptyProgress()
  for (const day of [10, 11, 12, 14, 15]) recordDay(progress, new Date(2026, 11, day))
  recordDay(progress, new Date(2026, 11, 15))
  assert.deepEqual(progress.days, ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-14', '2026-12-15'])
  assert.equal(currentStreak(progress.days, new Date(2026, 11, 15, 20)), 2)
  assert.equal(currentStreak(progress.days, new Date(2026, 11, 16, 9)), 2, '오늘 아직 안 했어도 어제까지 이어짐')
  assert.equal(currentStreak(progress.days, new Date(2026, 11, 17)), 0)
  assert.equal(currentStreak(['2026-12-31', '2027-01-01'], new Date(2027, 0, 1)), 2, '해가 바뀌어도 이어짐')
})
