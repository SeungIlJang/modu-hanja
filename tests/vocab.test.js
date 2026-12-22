import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { makeWordQuestion, buildWordRound, isWordMastered, masterWord, recordWord, unmasterWord, WORD_TYPES } from '../src/game/vocab.js'
import { OPTION_COUNT } from '../src/game/quiz.js'

const LEVELS = [9, 8, 7, 6, 5]
const WORDS = LEVELS.flatMap(level => JSON.parse(readFileSync(`src/data/words/${level}.json`, 'utf8')).map(item => ({ ...item, level })))
const byWord = Object.fromEntries(WORDS.map(item => [item.w, item]))

function seeded(seed) {
  let state = seed >>> 0
  return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

const SELECTIONS = [[9], [8], [7], [6], [5], [9, 8, 7, 6, 5]]

test('모든 낱말, 모든 유형에서 보기는 다섯 개이고 정답은 하나뿐이다', () => {
  const rng = seeded(11)
  for (const levels of SELECTIONS) {
    const pool = WORDS.filter(item => levels.includes(item.level))
    for (const word of pool) {
      for (const type of [...WORD_TYPES, 'r2w']) {
        const question = makeWordQuestion(word, type, pool, rng)
        assert.equal(question.options.length, OPTION_COUNT)
        assert.equal(new Set(question.options.map(option => option.label)).size, OPTION_COUNT, `${word.w} ${type} 보기 겹침`)
        assert.equal(question.options[question.answer].w, word.w)
        const others = question.options.filter(option => option.w !== word.w).map(option => byWord[option.w])
        for (const other of others) {
          assert.ok(levels.includes(other.level), '고른 급수 밖 낱말')
          assert.ok(!(word.syn ?? []).includes(other.w) && !(other.syn ?? []).includes(word.w), `${word.w}와 뜻이 같은 ${other.w}`)
          if (type === 'w2r' || type === 'r2w') assert.notEqual(other.r, word.r, `${word.w} ${type}: 읽기가 같은 ${other.w}`)
        }
      }
    }
  }
})

test('한 판: 요청한 수만큼, 처음 보는 낱말과 자주 틀린 낱말이 먼저', () => {
  const pool = WORDS.filter(item => item.level === 9)
  const progress = { words: {} }
  for (const item of pool.slice(0, pool.length - 5)) progress.words[item.w] = { right: 5, wrong: 0 }
  const wrong = pool[0].w
  progress.words[wrong] = { right: 0, wrong: 3 }
  const round = buildWordRound({ words: pool, type: 'mix', count: 10, progress, rng: seeded(3) })
  assert.equal(round.length, 10)
  const picked = new Set(round.map(question => question.w))
  for (const item of pool.slice(pool.length - 5)) assert.ok(picked.has(item.w), `처음 보는 ${item.w}`)
  assert.ok(picked.has(wrong), '자주 틀린 낱말')
  for (const question of round) assert.ok(WORD_TYPES.includes(question.type))
  assert.equal(buildWordRound({ words: pool.slice(0, 3), type: 'w2r', count: 10, progress, rng: seeded(1) }).length, 3)
})

test('낱말 완전암기: 되돌리기, 꺼내기, 복습에서 틀리면 돌아온다', () => {
  const progress = {}
  masterWord(progress, '父母')()
  assert.deepEqual(progress.words, {}, '기록이 없던 낱말은 없던 대로')
  recordWord(progress, '父母', true)
  const undo = masterWord(progress, '父母')
  assert.equal(isWordMastered(progress, '父母'), true)
  assert.equal(recordWord(progress, '父母', true), null)
  assert.equal(isWordMastered(progress, '父母'), true, '복습에서 맞히면 그대로')
  assert.equal(recordWord(progress, '父母', false), 'returned')
  assert.deepEqual(progress.words['父母'], { right: 2, wrong: 1 })
  undo()
  assert.deepEqual(progress.words['父母'], { right: 1, wrong: 0 })
  masterWord(progress, '父母')
  unmasterWord(progress, '父母')
  assert.deepEqual(progress.words['父母'], { right: 1, wrong: 0 })
})

test('완전암기한 낱말은 복습으로만, 한 판의 10% 이내. 다 외웠으면 복습만', () => {
  const pool = WORDS.filter(item => item.level === 9)
  const progress = { words: {} }
  for (const item of pool.slice(0, 20)) masterWord(progress, item.w)
  for (const count of [10, 20, 90]) {
    const round = buildWordRound({ words: pool, type: 'mix', count, progress, rng: seeded(count) })
    const reviews = round.filter(question => question.review)
    assert.ok(reviews.length > 0 && reviews.length <= round.length * 0.1, `${round.length}문제 중 복습 ${reviews.length}`)
    for (const question of round) assert.equal(isWordMastered(progress, question.w), question.review)
    assert.equal(new Set(round.map(question => question.w)).size, round.length)
  }
  for (const item of pool) masterWord(progress, item.w)
  const review = buildWordRound({ words: pool, type: 'w2r', count: 10, progress, rng: seeded(5) })
  assert.equal(review.length, 10)
  assert.ok(review.every(question => question.review))
})

test('맞힘·틀림 기록', () => {
  const progress = { words: {} }
  recordWord(progress, '父母', true)
  recordWord(progress, '父母', false)
  recordWord(progress, '父母', true)
  assert.deepEqual(progress.words['父母'], { right: 2, wrong: 1 })
  const old = {}
  recordWord(old, '山水', false)
  assert.deepEqual(old.words['山水'], { right: 0, wrong: 1 })
})
