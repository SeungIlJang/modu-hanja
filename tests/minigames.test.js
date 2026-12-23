import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GAMES, MIN, ROUND, buildGame, gameData, itemsOf, makeBuild, makeChain, makeFind, makeIdiom, makeMatch, makeOpposite, tally } from '../src/game/minigames.js'
import { acceptedReadings } from '../src/game/quiz.js'
import { emptyProgress } from '../src/game/storage.js'
import { isMastered, masterNow } from '../src/game/mastery.js'

const read = path => JSON.parse(readFileSync(path, 'utf8'))
const LEVELS = [9, 8, 7, 6, 5]
const notes = Object.assign({}, ...LEVELS.map(level => read(`src/data/notes/${level}.json`)))
const chars = read('src/data/hanja.json').map(item => ({ ...item, ...notes[item.h] }))
const words = LEVELS.flatMap(level => read(`src/data/words/${level}.json`).map(item => ({ ...item, level })))
const data = gameData({ chars, words, idioms: read('src/data/idioms.json'), antonyms: read('src/data/antonyms.json') })

function seeded(seed) {
  let state = seed >>> 0
  return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}
const counts = list => list.reduce((map, h) => map.set(h, (map.get(h) ?? 0) + 1), new Map())
// 정답 조각이 모두(같은 조각이 둘이면 둘 다) 들어 있고, 나머지는 정답에 없는 서로 다른 조각이다
function checkTray(question, size) {
  assert.equal(question.tray.length, size, `${question.key} 조각 수`)
  const tray = counts(question.tray)
  const answer = counts(question.answer)
  for (const [h, count] of tray) assert.equal(count, answer.get(h) ?? 1, `${question.key}의 ${h}`)
  for (const h of answer.keys()) assert.ok(tray.has(h), `${question.key}에 ${h} 없음`)
}

test('글자 조립: 부품이 둘 이상인 모든 글자에서 조각 6개에 정답 부품이 다 있다', () => {
  const rng = seeded(1)
  const list = itemsOf('build', LEVELS, data)
  assert.ok(list.length > 390)
  for (const item of list) {
    const question = makeBuild(item, data, rng)
    checkTray(question, 6)
    assert.deepEqual(question.answer, item.parts)
    assert.equal(question.slots.length, item.parts.length)
    assert.ok(question.reveal.text, `${item.h} 짜임 풀이`)
  }
})

test('낱말 잇기: 모든 낱말에서 다른 글자로 바꿔 읽기가 같은 낱말을 만들 수 없다', () => {
  const rng = seeded(2)
  for (const word of words) {
    const question = makeChain(word, data, rng)
    checkTray(question, word.w.length <= 3 ? 6 : 8)
    assert.equal(question.answer.join(''), word.w)
    for (const h of question.tray.filter(h => !word.w.includes(h))) {
      [...word.w].forEach((_, index) => {
        const other = [...word.w].map((char, at) => (at === index ? h : char)).join('')
        assert.notEqual(data.wordBy[other]?.r, word.r, `${word.w} → ${other}`)
        assert.ok(!word.syn?.includes(other), `${word.w}와 뜻이 같은 ${other}`)
      })
    }
  }
})

test('사자성어 빈칸: 두 칸이 비고, 헷갈릴 조각에 그 성어의 글자가 없다', () => {
  const rng = seeded(3)
  for (const idiom of data.idioms) {
    const question = makeIdiom(idiom, data, rng)
    checkTray(question, 6)
    assert.equal(question.slots.filter(slot => slot === null).length, 2)
    let at = 0
    assert.equal(question.slots.map(slot => slot ?? question.answer[at++]).join(''), idiom.w)
    for (const h of question.tray.filter(h => !question.answer.includes(h))) assert.ok(!idiom.w.includes(h), `${idiom.w}의 ${h}`)
  }
})

test('닮은 글자 찾기: 찾을 글자는 한 칸뿐이고, 다른 칸은 뜻·음이 겹치지 않는다', () => {
  const rng = seeded(4)
  for (const item of chars) {
    const question = makeFind(item, data, rng)
    assert.equal(question.cells.length, 16)
    assert.equal(question.cells.filter(h => h === item.h).length, 1)
    assert.equal(question.cells[question.answer], item.h)
    const accepted = acceptedReadings(item)
    for (const h of new Set(question.cells)) {
      if (h !== item.h) assert.ok(![...acceptedReadings(data.byChar[h])].some(text => accepted.has(text)), `${item.h}와 ${h}`)
    }
  }
})

test('짝 맞추기: 여섯 쌍, 한 판 안에서 뜻·음이 겹치지 않는다', () => {
  for (const levels of [[9], [8], [5], LEVELS]) {
    for (let seed = 1; seed <= 40; seed++) {
      const board = makeMatch(itemsOf('match', levels, data), seeded(seed))
      assert.equal(board.cards.length, 12)
      assert.equal(new Set(board.cards.map(card => card.label)).size, 12)
      const picked = board.cards.filter(card => card.side === 'h').map(card => data.byChar[card.h])
      for (const a of picked) for (const b of picked) {
        if (a !== b) assert.ok(![...acceptedReadings(a)].some(text => acceptedReadings(b).has(text)), `${a.h}와 ${b.h}`)
      }
    }
  }
})

test('반대말 짝짓기: 왼쪽마다 오른쪽 짝이 하나뿐이다', () => {
  const linked = new Set(data.antonyms.flatMap(pair => [`${pair.a}|${pair.b}`, `${pair.b}|${pair.a}`]))
  for (const levels of LEVELS.map(level => [level]).concat([LEVELS])) {
    for (let seed = 1; seed <= 40; seed++) {
      const board = makeOpposite(itemsOf('opposite', levels, data), data, seeded(seed))
      assert.ok(board.left.length >= MIN.opposite, `${levels} ${board.left.length}쌍`)
      assert.deepEqual([...board.pair].sort(), board.left.map((_, index) => index))
      board.left.forEach((left, at) => board.right.forEach((right, index) => {
        assert.equal(linked.has(`${left.t}|${right.t}`), board.pair[at] === index, `${left.t}–${right.t}`)
      }))
      for (const face of [...board.left, ...board.right]) assert.ok(face.r, `${face.t} 읽기`)
    }
  }
})

test('한 판: 쓸 것이 모자란 급수는 빈 판, 아니면 정해진 수만큼', () => {
  assert.deepEqual(buildGame('build', [9], data, seeded(1)), [], '9급은 조립할 글자가 모자라다')
  assert.deepEqual(buildGame('idiom', [9], data, seeded(1)), [])
  for (const kind of GAMES) {
    const game = buildGame(kind, LEVELS, data, seeded(7))
    assert.equal(game.length, kind === 'match' ? 1 : kind === 'opposite' ? 2 : ROUND, kind)
    assert.equal(new Set(game.map(question => question.key)).size, game.length, `${kind}: 같은 문제 없음`)
  }
  const [first, second] = buildGame('opposite', LEVELS, data, seeded(9))
  assert.ok(!first.used.some(pair => second.used.includes(pair)), '두 판에 같은 짝이 없다')
})

test('게임 기록은 맞힘·틀림만 더하고 완전암기는 건드리지 않는다', () => {
  const progress = emptyProgress()
  masterNow(progress, '明')
  tally(progress, 'build', '明', false)
  tally(progress, 'find', '明', true)
  assert.equal(isMastered(progress, '明'), true)
  assert.deepEqual([progress.chars['明'].right, progress.chars['明'].wrong, progress.chars['明'].h2m], [1, 1, 3])
  tally(progress, 'chain', '父母', false)
  assert.deepEqual(progress.words['父母'], { right: 0, wrong: 1 })
  tally(progress, 'idiom', '十中八九', true)
  tally(progress, 'match', '山', true)
  assert.equal('山' in progress.chars, false)
})
