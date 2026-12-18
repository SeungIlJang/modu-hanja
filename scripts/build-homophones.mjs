// 독해 문제의 "읽기는 같지만 없는 한자 조합" 보기가 실제로 있는 낱말이 되지 않게, 앱 낱말과 읽기가 같은 실제 낱말 목록을 만든다.
//   node scripts/build-homophones.mjs   → src/data/homophones.json
// 개발 PC 전용(research/libhangul/hanja.txt 필요). libhangul 낱말 중 배정한자 600자로만 된 2~4글자 낱말을
// 글자의 대표 음(첫소리에는 두음법칙도)으로 읽었을 때, 또는 libhangul이 적은 읽기가 앱 낱말·성어의 읽기와 같으면 넣는다.
// 앱이 만드는 가짜 보기는 늘 그런 읽기를 가지므로, 이 목록과 앱 낱말에 없으면 libhangul에도 없는 조합이다.
import { readFileSync, writeFileSync } from 'node:fs'
import { dueum } from '../src/game/dueum.js'

const VARIANTS = { 豊: '豐', 畵: '畫' }
const hanja = JSON.parse(readFileSync('src/data/hanja.json', 'utf8'))
const eumOf = Object.fromEntries(hanja.map(item => [item.h, item.eum]))
const ours = []
for (const level of [9, 8, 7, 6, 5]) ours.push(...JSON.parse(readFileSync(`src/data/words/${level}.json`, 'utf8')))
ours.push(...JSON.parse(readFileSync('src/data/idioms.json', 'utf8')))
const readings = new Set(ours.map(item => item.r))
const ourWords = new Set(ours.map(item => item.w))

// 글자마다 가능한 소리: 대표 음과 그 두음 형태(어느 자리든). 가짜 보기를 만드는 규칙과 같다.
const sounds = char => [...new Set([eumOf[char], dueum(eumOf[char])])]
function readingsOf(word) {
  let list = ['']
  for (const char of word) list = list.flatMap(head => sounds(char).map(sound => head + sound))
  return list
}

const found = new Set()
for (const line of readFileSync('research/libhangul/hanja.txt', 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue
  const [reading, raw] = line.split(':')
  if (!raw) continue
  const word = raw.normalize('NFC').replace(/[豊畵]/g, char => VARIANTS[char])
  const chars = [...word]
  if (chars.length < 2 || chars.length > 4 || !chars.every(char => eumOf[char]) || ourWords.has(word)) continue
  if (readings.has(reading) || readingsOf(word).some(text => readings.has(text))) found.add(word)
}
const list = [...found].sort()
writeFileSync('src/data/homophones.json', `${JSON.stringify(list).replace(/","/g, '",\n"').replace('[', '[\n').replace(/]$/, '\n]')}\n`)
console.log(`homophones: ${list.length}개 → src/data/homophones.json`)
