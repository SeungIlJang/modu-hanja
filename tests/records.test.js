// 기록 화면 계산
import test from 'node:test'
import assert from 'node:assert/strict'
import { examSummary, recentDays, weakChars, weakWords } from '../src/game/records.js'
import { dayKey } from '../src/game/storage.js'

test('자주 틀리는 한자: 틀린 정도 순서, 맞힌 것이 훨씬 많으면 빠진다', () => {
  const progress = { chars: {
    一: { right: 0, wrong: 3 }, 二: { right: 2, wrong: 3, mastered: true }, 三: { right: 10, wrong: 2 }, 四: { right: 0, wrong: 0 }, 五: { right: 0, wrong: 1 }
  } }
  assert.deepEqual(weakChars(progress).map(item => item.h), ['一', '二', '五'])
  assert.equal(weakChars(progress, 1).length, 1)
  assert.equal(weakChars(progress)[1].mastered, true)
  assert.deepEqual(weakChars({}), [])
})

test('자주 틀리는 한자어: 자료에 없는 낱말은 뺀다', () => {
  const progress = { words: { 家長: { right: 0, wrong: 2 }, 없음: { right: 0, wrong: 5 } } }
  const list = weakWords(progress, { 家長: { w: '家長', r: '가장', m: '집안의 어른' } })
  assert.deepEqual(list.map(item => [item.w, item.wrong]), [['家長', 2]])
})

test('실전 요약: 본 횟수, 합격(판정 없음 제외), 최고, 최근', () => {
  const tests = [
    { id: 1, level: 9, score: 70, max: 140, pass: false },
    { id: 2, level: 9, score: 120, max: 140, pass: true },
    { id: 3, level: 8, score: 100, max: 160, pass: null }
  ]
  const [nine, eight] = examSummary(tests, [9, 8, 7])
  assert.deepEqual([nine.count, nine.passed, nine.best, nine.last.id], [2, 1, 86, 2])
  assert.deepEqual([eight.count, eight.passed], [1, 0])
  assert.equal(examSummary(tests, [9, 8, 7]).length, 2)
})

test('최근 날짜: 오늘을 끝으로 n일', () => {
  const today = new Date(2026, 2, 2)
  const list = recentDays(['2026-03-01', '2026-02-27'], 4, today, dayKey)
  assert.deepEqual(list.map(item => [item.key, item.studied]), [['2026-02-27', true], ['2026-02-28', false], ['2026-03-01', true], ['2026-03-02', false]])
})
