// 한자어 자료 검사(개발 PC 전용, libhangul hanja.txt가 research/에 있어야 한다).
//   node scripts/check-words.mjs [급수...]
// 검사: 낱말이 libhangul에 그 읽기로 있는지(없으면 data-src/words-allow.csv에 이유와 함께 적는다),
//       급수 파일이 맞는지, 600자 밖 글자, 겹치는 낱말·뜻, 뜻 길이, 급수별 글자마다 낱말이 몇 개인지.
// libhangul이 다른 자형으로 적은 글자 → 배정한자 자형
const VARIANTS = { 豊: '豐', 畵: '畫' }
import { existsSync, readFileSync } from 'node:fs'
import { readCsv } from './csv.mjs'
import { readingProblems } from '../src/game/dueum.js'

const LEVELS = [9, 8, 7, 6, 5]
const only = process.argv.slice(2).map(Number)
const hanja = JSON.parse(readFileSync('src/data/hanja.json', 'utf8'))
const levelOf = Object.fromEntries(hanja.map(item => [item.h, item.level]))
const sounds = JSON.parse(readFileSync('src/data/word-sounds.json', 'utf8'))
const eumsOf = char => {
  const item = hanja.find(entry => entry.h === char)
  return [item.eum, ...(item.other ?? []).map(text => text.split(' ').at(-1)), ...(sounds[char] ?? []).map(sound => sound.eum)]
}

const dict = new Map()
for (const line of readFileSync('research/libhangul/hanja.txt', 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue
  const [reading, word] = line.split(':')
  if (!word) continue
  const key = word.normalize('NFC').replace(/[豊畵]/g, char => VARIANTS[char])
  if (!dict.has(key)) dict.set(key, new Set())
  dict.get(key).add(reading)
}
const allow = new Set(existsSync('data-src/words-allow.csv') ? readCsv('data-src/words-allow.csv').map(row => `${row.w}:${row.r}`) : [])

const problems = []
const words = new Map()
const meanings = new Map()
const perChar = {}
for (const level of LEVELS) {
  const path = `src/data/words/${level}.json`
  if (!existsSync(path)) continue
  const list = JSON.parse(readFileSync(path, 'utf8'))
  for (const { w, r, m } of list) {
    const where = `${level}급 ${w}`
    const chars = [...w]
    if (chars.some(char => !levelOf[char])) { problems.push(`${where}: 600자 밖 글자`); continue }
    const wordLevel = Math.min(...chars.map(char => levelOf[char]))
    if (wordLevel !== level) problems.push(`${where}: ${wordLevel}급 파일에 있어야 함`)
    if (!/^[가-힣]+$/.test(r) || [...r].length !== chars.length) problems.push(`${where}: 읽기 '${r}' 글자 수가 다름`)
    if (!dict.get(w)?.has(r) && !allow.has(`${w}:${r}`)) problems.push(`${where}: libhangul에 '${r}' 읽기가 없음 (있는 읽기: ${[...(dict.get(w) ?? [])].join(', ') || '없음'})`)
    const bad = readingProblems(w, r, eumsOf)
    if (bad.length && !allow.has(`${w}:${r}`)) problems.push(`${where}: 읽기 '${r}'가 글자 음 규칙과 다름(자리 ${bad.join(',')})`)
    if (words.has(w)) problems.push(`${where}: 낱말 겹침(${words.get(w)}급)`)
    words.set(w, level)
    if (!m || m.length > 40) problems.push(`${where}: 뜻 길이 ${m?.length ?? 0}`)
    if (/[.。]$/.test(m)) problems.push(`${where}: 뜻 끝에 마침표`)
    if (meanings.has(m)) problems.push(`${where}: 뜻이 ${meanings.get(m)}와 같음`)
    meanings.set(m, w)
    for (const char of new Set(chars)) (perChar[char] ??= []).push(w)
  }
  if (!only.length || only.includes(level)) {
    const levelChars = hanja.filter(item => item.level === level).map(item => item.h)
    // 그 급수까지 배운 사람이 볼 수 있는 낱말(그 급수와 더 쉬운 급수의 낱말)
    const few = levelChars.filter(char => (perChar[char]?.length ?? 0) < 2)
    console.log(`${level}급 낱말 ${list.length}개. 낱말이 2개 안 되는 글자 ${few.length}자: ${few.map(char => `${char}${perChar[char]?.length ?? 0}`).join(' ')}`)
  }
}
console.log(`모두 ${words.size}개`)
if (problems.length) {
  console.log(problems.join('\n'))
  process.exitCode = 1
}
