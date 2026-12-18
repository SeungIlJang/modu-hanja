// 한자어 자료. 급수 파일(words/*.json)의 낱말은 그 낱말에서 가장 어려운 한자의 급수에 속한다.
import words9 from './words/9.json'
import words8 from './words/8.json'
import words7 from './words/7.json'
import words6 from './words/6.json'
import words5 from './words/5.json'
import sounds from './word-sounds.json'
import { BY_CHAR } from './index.js'
import { readCharsInWord } from '../game/vocab.js'

const files = { 9: words9, 8: words8, 7: words7, 6: words6, 5: words5 }
export const WORDS = Object.entries(files).flatMap(([level, list]) => list.map(item => ({ ...item, level: Number(level) })))
export const WORD_BY = Object.fromEntries(WORDS.map(item => [item.w, item]))
export const wordsOfLevels = levels => WORDS.filter(item => levels.includes(item.level))

// 낱말 속 글자마다 그 낱말에서의 훈·음(game/vocab.js의 readCharsInWord)
export const charsInWord = word => readCharsInWord(word, BY_CHAR, sounds)

// 한자 하나가 들어간 낱말 중 그 급수까지 배운 사람이 읽을 수 있는 것(그 급수와 더 쉬운 급수의 낱말).
export function wordsWithChar(h, limit = 3, rng = Math.random) {
  const level = BY_CHAR[h].level
  const list = WORDS.filter(item => item.level >= level && item.w.includes(h))
  // 짧은 낱말을 먼저, 같은 길이 안에서는 섞어서
  return list.map(item => ({ item, key: item.w.length + rng() })).sort((a, b) => a.key - b.key).slice(0, limit).map(entry => entry.item)
}
