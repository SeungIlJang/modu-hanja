import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isMastered, masterNow, recordAnswer, unmaster } from '../src/game/mastery.js'
import { buildReviewRound, buildRound } from '../src/game/round.js'
import { emptyProgress } from '../src/game/storage.js'

const HANJA = JSON.parse(readFileSync('src/data/hanja.json', 'utf8'))
const level9 = HANJA.filter(item => item.level === 9)
const rng = () => 0.42
const answer = (progress, h, dir, times, correct = true) => {
  let outcome = null
  for (let index = 0; index < times; index++) outcome = recordAnswer(progress, h, dir, correct) ?? outcome
  return outcome
}

test('연속 3번 맞히면 그 방향을 채우고, 두 방향을 모두 채워야 완전암기다', () => {
  const progress = emptyProgress()
  answer(progress, '山', 'h2m', 3)
  assert.equal(isMastered(progress, '山'), false, '한 방향만으로는 아니다')
  answer(progress, '山', 'm2h', 2)
  assert.equal(isMastered(progress, '山'), false)
  assert.equal(recordAnswer(progress, '山', 'm2h', true), 'mastered')
  assert.equal(isMastered(progress, '山'), true)
})

test('중간에 틀리면 그 방향만 처음부터 다시 센다', () => {
  const progress = emptyProgress()
  answer(progress, '水', 'h2m', 3)
  answer(progress, '水', 'm2h', 2)
  recordAnswer(progress, '水', 'm2h', false)
  assert.equal(progress.chars['水'].m2h, 0)
  assert.equal(progress.chars['水'].h2m, 3, '다른 방향은 그대로')
  answer(progress, '水', 'm2h', 2)
  assert.equal(isMastered(progress, '水'), false)
  answer(progress, '水', 'm2h', 1)
  assert.equal(isMastered(progress, '水'), true)
})

test('복습에서 틀리면 완전암기에서 빠지고 두 방향 모두 다시 센다. 맞히면 그대로다', () => {
  const progress = emptyProgress()
  answer(progress, '火', 'h2m', 3)
  answer(progress, '火', 'm2h', 3)
  assert.equal(recordAnswer(progress, '火', 'h2m', true), null)
  assert.equal(isMastered(progress, '火'), true)
  assert.equal(recordAnswer(progress, '火', 'm2h', false), 'returned')
  assert.equal(isMastered(progress, '火'), false)
  assert.deepEqual([progress.chars['火'].h2m, progress.chars['火'].m2h], [0, 0])
})

test('사용자가 직접 완전암기에서 꺼낼 수 있다', () => {
  const progress = emptyProgress()
  answer(progress, '木', 'h2m', 3)
  answer(progress, '木', 'm2h', 3)
  unmaster(progress, '木')
  assert.equal(isMastered(progress, '木'), false)
  assert.equal(progress.chars['木'].h2m, 0)
})

test('도장 단추로 횟수를 채우지 않고 바로 완전암기로 보내고, 되돌리면 이전 기록 그대로다', () => {
  const progress = emptyProgress()
  masterNow(progress, '金')()
  assert.equal('金' in progress.chars, false, '기록이 없던 한자는 없던 대로')
  answer(progress, '金', 'h2m', 2)
  const before = { ...progress.chars['金'] }
  const undo = masterNow(progress, '金')
  assert.equal(isMastered(progress, '金'), true)
  assert.equal(progress.chars['金'].right, 2, '맞힌 수는 늘지 않는다')
  undo()
  assert.deepEqual(progress.chars['金'], before)
  masterNow(progress, '金')
  const { questions } = buildRound({ chars: level9, direction: 'mix', count: 50, progress, rng })
  assert.ok(!questions.some(question => question.h === '金' && !question.review))
  assert.equal(recordAnswer(progress, '金', 'h2m', false), 'returned', '복습에서 틀리면 돌아온다')
})

const masterAll = (progress, items) => items.forEach(item => { answer(progress, item.h, 'h2m', 3); answer(progress, item.h, 'm2h', 3) })

test('완전암기한 한자는 새 문제로 나오지 않고, 복습은 한 판의 10% 이내다', () => {
  const progress = emptyProgress()
  masterAll(progress, level9.slice(0, 20))
  for (const count of [10, 20, 30]) {
    const { questions } = buildRound({ chars: level9, direction: 'mix', count, progress, rng })
    assert.equal(questions.length, count)
    const reviews = questions.filter(question => question.review)
    assert.ok(reviews.length <= count * 0.1, `${count}문제 중 복습 ${reviews.length}`)
    for (const question of questions) assert.equal(isMastered(progress, question.h), question.review)
    assert.equal(new Set(questions.map(question => question.h)).size, count, '한 판에 같은 한자는 한 번')
  }
})

test('한 방향을 이미 채운 한자는 그 방향 문제로 내지 않는다', () => {
  const progress = emptyProgress()
  answer(progress, '日', 'h2m', 3)
  const { questions } = buildRound({ chars: level9, direction: 'h2m', count: 50, progress, rng })
  assert.ok(!questions.some(question => question.h === '日'))
  const mixed = buildRound({ chars: level9, direction: 'mix', count: 50, progress, rng })
  assert.equal(mixed.questions.find(question => question.h === '日').dir, 'm2h')
})

test('남은 한자가 고른 문제 수보다 적으면 남은 만큼만 내고 이유를 알려 준다', () => {
  const progress = emptyProgress()
  masterAll(progress, level9.slice(0, 45))
  const round = buildRound({ chars: level9, direction: 'mix', count: 20, progress, rng })
  assert.equal(round.questions.filter(question => !question.review).length, 5)
  assert.ok(round.questions.filter(question => question.review).length <= Math.floor(round.questions.length * 0.1))
  assert.equal(round.notice.type, 'fewer')
  assert.equal(round.notice.available, round.questions.length)
  assert.equal(round.notice.requested, 20)
})

test('모두 외웠으면 문제 대신 축하하고, 복습 판은 외운 한자만 낸다', () => {
  const progress = emptyProgress()
  masterAll(progress, level9)
  const round = buildRound({ chars: level9, direction: 'mix', count: 10, progress, rng })
  assert.deepEqual(round.questions, [])
  assert.equal(round.notice.type, 'done')
  const review = buildReviewRound({ chars: level9, direction: 'h2m', count: 10, progress, rng })
  assert.equal(review.length, 10)
  assert.ok(review.every(question => question.review && question.dir === 'h2m'))
})
