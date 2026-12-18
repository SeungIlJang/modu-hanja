// 한자어·반의어·성어 자료 검사. 사전(libhangul) 대조는 scripts/check-words.mjs에서 따로 한다(개발 PC 전용).
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { readingProblems, IRREGULAR } from '../src/game/dueum.js'
import { readCharsInWord } from '../src/game/vocab.js'
import { readCsv } from '../scripts/csv.mjs'

const LEVELS = [9, 8, 7, 6, 5]
const HANJA = JSON.parse(readFileSync('src/data/hanja.json', 'utf8'))
const byChar = Object.fromEntries(HANJA.map(item => [item.h, item]))
const sounds = JSON.parse(readFileSync('src/data/word-sounds.json', 'utf8'))
const allow = new Set(readCsv('data-src/words-allow.csv').map(row => `${row.w}:${row.r}`))
const eumsOf = char => [byChar[char].eum, ...(byChar[char].other ?? []).map(text => text.split(' ').at(-1)), ...(sounds[char] ?? []).map(sound => sound.eum)]
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const WORDS = LEVELS.flatMap(level => read(`src/data/words/${level}.json`).map(item => ({ ...item, level })))
const MIN = { 9: 100, 8: 200, 7: 300, 6: 330, 5: 370 }

test('급수별 한자어 수가 계획한 만큼 있다', () => {
  for (const level of LEVELS) {
    const count = WORDS.filter(item => item.level === level).length
    assert.ok(count >= MIN[level] * 0.9, `${level}급 ${count}개`)
  }
})

test('한자어는 600자 안의 글자로만 되어 있고, 가장 어려운 글자의 급수 파일에 있다', () => {
  for (const item of WORDS) {
    const levels = [...item.w].map(char => byChar[char]?.level)
    assert.ok(levels.every(Boolean), `${item.w}: 600자 밖 글자`)
    assert.equal(Math.min(...levels), item.level, `${item.w}의 급수`)
  }
})

test('읽기는 글자 음과 두음법칙 규칙에 맞는다(예외는 목록에 있는 것만)', () => {
  for (const item of WORDS) {
    assert.match(item.r, /^[가-힣]+$/, item.w)
    assert.equal([...item.r].length, [...item.w].length, item.w)
    if (allow.has(`${item.w}:${item.r}`)) continue
    assert.deepEqual(readingProblems(item.w, item.r, eumsOf), [], `${item.w} ${item.r}`)
  }
})

test('낱말과 뜻은 겹치지 않고, 뜻은 40자 이하이며 마침표로 끝나지 않는다', () => {
  const words = new Set()
  const meanings = new Set()
  for (const item of WORDS) {
    assert.ok(!words.has(item.w), `낱말 겹침 ${item.w}`)
    assert.ok(!meanings.has(item.m), `뜻 겹침 ${item.w}: ${item.m}`)
    words.add(item.w)
    meanings.add(item.m)
    assert.ok(item.m.length >= 2 && item.m.length <= 40, `${item.w} 뜻 길이`)
    assert.doesNotMatch(item.m, /[.。]$/, item.w)
    assert.ok(!item.m.includes(item.w), `${item.w}: 뜻에 낱말이 그대로 들어 있음`)
  }
  for (const item of WORDS) for (const other of item.syn ?? []) assert.ok(words.has(other), `${item.w}의 syn ${other}가 없음`)
})

test('낱말 속 글자 풀이: 규칙 밖 읽기는 예외 목록의 낱말에만 있다', () => {
  for (const item of WORDS) {
    const parts = readCharsInWord(item, byChar, sounds)
    const irregular = parts.filter(part => part.note === 'irregular')
    if (irregular.length) assert.ok(IRREGULAR[item.w] || allow.has(`${item.w}:${item.r}`), `${item.w} ${item.r}`)
  }
})

test('반의어·상대어: 두 글자 모두 600자 안에 있고, 한 글자에 짝이 둘이 아니다', () => {
  const pairs = read('src/data/antonyms.json')
  const partner = {}
  for (const pair of pairs) {
    for (const text of [pair.a, pair.b]) for (const char of text) assert.ok(byChar[char], `${pair.a}/${pair.b}: ${char}`)
    if (pair.a.length === 1) {
      for (const [x, y] of [[pair.a, pair.b], [pair.b, pair.a]]) {
        assert.ok(!partner[x] || partner[x] === y, `${x}의 짝이 ${partner[x]}, ${y} 둘`)
        partner[x] = y
      }
    } else {
      assert.deepEqual(readingProblems(pair.a, pair.ar, eumsOf), [], pair.a)
      assert.deepEqual(readingProblems(pair.b, pair.br, eumsOf), [], pair.b)
    }
  }
  assert.ok(pairs.length >= 40, `${pairs.length}쌍`)
})

test('성어: 네 글자, 600자 안, 읽기 규칙, 뜻 40자 이하, 겹침 없음', () => {
  const idioms = read('src/data/idioms.json')
  const seen = new Set()
  for (const item of idioms) {
    assert.equal([...item.w].length, 4, item.w)
    for (const char of item.w) assert.ok(byChar[char], `${item.w}: ${char}`)
    assert.deepEqual(readingProblems(item.w, item.r, eumsOf), [], `${item.w} ${item.r}`)
    assert.ok(item.m.length <= 40 && !/[.。]$/.test(item.m), item.w)
    assert.ok(!seen.has(item.w), item.w)
    seen.add(item.w)
  }
  for (const item of idioms) for (const other of item.syn ?? []) assert.ok(seen.has(other), `${item.w}의 syn ${other}가 성어 목록에 없음`)
  assert.ok(idioms.length >= 60, `${idioms.length}개`)
})

test('word-sounds.json의 글자는 600자 안에 있다', () => {
  for (const char of Object.keys(sounds)) if (!char.startsWith('_')) assert.ok(byChar[char], char)
  assert.ok(existsSync('data-src/words-allow.csv'))
})
