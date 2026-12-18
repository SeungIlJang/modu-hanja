import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { acceptedReadings, makeQuestion, OPTION_COUNT, readingOf } from '../src/game/quiz.js'

const notes = Object.assign({}, ...[9, 8, 7, 6, 5].map(level => JSON.parse(readFileSync(`src/data/notes/${level}.json`, 'utf8'))))
const HANJA = JSON.parse(readFileSync('src/data/hanja.json', 'utf8')).map(item => ({ ...item, ...notes[item.h] }))
const byChar = Object.fromEntries(HANJA.map(item => [item.h, item]))

// 시드가 있는 난수(같은 결과를 다시 볼 수 있게)
function seeded(seed) {
  let state = seed >>> 0
  return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

const SELECTIONS = [[9], [8], [7], [6], [5], [9, 8], [6, 5], [9, 8, 7, 6, 5]]

test('모든 한자, 두 방향, 여러 급수 조합에서 보기는 다섯 개이고 정답은 하나뿐이며 서로 겹치지 않는다', () => {
  const rng = seeded(7)
  let checked = 0
  for (const levels of SELECTIONS) {
    const pool = HANJA.filter(item => levels.includes(item.level))
    for (const item of pool) {
      for (const dir of ['h2m', 'm2h']) {
        const question = makeQuestion(item, dir, pool, rng)
        assert.equal(question.options.length, OPTION_COUNT)
        assert.equal(question.options[question.answer].h, item.h)
        assert.equal(new Set(question.options.map(option => option.label)).size, OPTION_COUNT, `${item.h} 보기가 겹친다`)
        assert.equal(new Set(question.options.map(option => option.h)).size, OPTION_COUNT)
        // 고른 급수 밖의 한자가 나오지 않는다
        for (const option of question.options) assert.ok(levels.includes(byChar[option.h].level), `${option.h}는 고른 급수 밖이다`)
        // 정답이 하나뿐: 오답 가운데 문제의 뜻·음으로도 맞는 것이 없다
        const accepted = acceptedReadings(item)
        for (const [index, option] of question.options.entries()) {
          if (index === question.answer) continue
          const other = byChar[option.h]
          if (dir === 'm2h') assert.ok(!acceptedReadings(other).has(question.prompt), `${question.prompt}: ${other.h}도 맞는다`)
          else assert.ok(!accepted.has(option.label), `${item.h}: ${option.label}도 맞는다`)
        }
        checked++
      }
    }
  }
  assert.ok(checked > 3000)
})

test('뜻과 음이 같은 한자 쌍이 없어서 뜻과 음→한자 문제의 답이 하나로 정해진다', () => {
  const seen = new Map()
  for (const item of HANJA) {
    for (const text of acceptedReadings(item)) {
      assert.ok(!seen.has(text), `${text}: ${seen.get(text)}와 ${item.h}`)
      seen.set(text, item.h)
    }
  }
})

test('오답 보기는 모양이 비슷한 한자와 음이 같은 한자를 먼저 쓴다', () => {
  const pool = HANJA
  const item = byChar['日']
  let similar = 0
  for (let seed = 1; seed <= 50; seed++) {
    const question = makeQuestion(item, 'h2m', pool, seeded(seed))
    similar += question.options.filter(option => item.similar.includes(option.h)).length
  }
  assert.ok(similar / 50 >= 1.5, '비슷한 한자가 평균 두 개 가까이 들어간다')
})

test('9급 지침서의 다른 훈(열매 과)과 다른 음(성 김)도 정답으로 인정하는 뜻·음이다', () => {
  assert.ok(acceptedReadings(byChar['果']).has('열매 과'))
  assert.ok(acceptedReadings(byChar['金']).has('성 김'))
  assert.equal(readingOf(byChar['金']), '쇠 금')
})
