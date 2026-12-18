// 개발 PC 전용: libhangul hanja.txt(BSD)에서 급수별 한자어 후보를 뽑는다. 결과는 research/(저장소 밖)에만 쓴다.
// 후보 = 그 급수까지의 한자로만 된 2~4자 낱말 중 그 급수 한자가 하나 이상 들어간 것.
// libhangul이 다른 자형으로 적은 글자 → 배정한자 자형
const VARIANTS = { 豊: '豐', 畵: '畫' }
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const hanja = JSON.parse(readFileSync('src/data/hanja.json', 'utf8'))
const levelOf = Object.fromEntries(hanja.map(item => [item.h, item.level]))
const out = {}
const seen = new Set()
for (const line of readFileSync('research/libhangul/hanja.txt', 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue
  const [reading, rawWord] = line.split(':')
  const word = rawWord?.normalize('NFC').replace(/[豊畵]/g, char => VARIANTS[char])
  if (!word || word.length < 2 || word.length > 4 || [...word].length !== reading.length) continue
  const levels = [...word].map(char => levelOf[char])
  if (levels.some(level => !level)) continue
  const level = Math.min(...levels)
  const key = `${word}:${reading}`
  if (seen.has(key)) continue
  seen.add(key)
  ;(out[level] ??= []).push(`${word}\t${reading}`)
}
mkdirSync('research/word-candidates', { recursive: true })
for (const [level, list] of Object.entries(out)) {
  writeFileSync(`research/word-candidates/${level}.tsv`, list.join('\n') + '\n')
  console.log(`${level}급 후보 ${list.length}개`)
}
