// 한자어·반의어·성어 검토 문서(docs/WORDS_REVIEW.md)를 만든다.  npm run review:words
import { readFileSync, writeFileSync } from 'node:fs'
import { readCharsInWord } from '../src/game/vocab.js'

const LEVELS = [9, 8, 7, 6, 5]
const hanja = JSON.parse(readFileSync('src/data/hanja.json', 'utf8'))
const byChar = Object.fromEntries(hanja.map(item => [item.h, item]))
const sounds = JSON.parse(readFileSync('src/data/word-sounds.json', 'utf8'))
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const notes = readFileSync('data-src/words-review-notes.md', 'utf8')

const lines = [
  '# 한자어·반의어·성어 검토 문서',
  '',
  '> 자동으로 만든 문서다(`npm run review:words`). 고칠 때는 `src/data/words/*.json`, `src/data/antonyms.json`, `src/data/idioms.json`을 고친다.',
  '> 뜻은 모두 앱에서 새로 쓴 것이다. 낱말이 있는지와 읽기는 libhangul 사전과 두음법칙 규칙으로 기계 검사했다. 뜻이 맞는지는 사람의 검토가 필요하다.',
  '',
  notes.trim(),
  ''
]

const soundNote = word => readCharsInWord(word, byChar, sounds)
  .filter(part => part.said !== byChar[part.h].eum)
  .map(part => `${part.h} ${byChar[part.h].eum}→${part.said}`).join(', ')

for (const level of LEVELS) {
  const list = read(`src/data/words/${level}.json`)
  lines.push(`## ${level}급 한자어 (${list.length}개)`, '', '| 한자어 | 읽기 | 뜻 | 소리 바뀜 | 뜻이 비슷해 함께 내지 않는 낱말 |', '|---|---|---|---|---|')
  for (const word of list) lines.push(`| ${word.w} | ${word.r} | ${word.m} | ${soundNote(word)} | ${(word.syn ?? []).join(', ')} |`)
  lines.push('')
}

const antonyms = read('src/data/antonyms.json')
lines.push(`## 반의어·상대어 (${antonyms.length}쌍)`, '', '| 가 | 나 |', '|---|---|')
for (const pair of antonyms) lines.push(pair.ar ? `| ${pair.a} ${pair.ar} | ${pair.b} ${pair.br} |` : `| ${pair.a} ${byChar[pair.a].hun} ${byChar[pair.a].eum} | ${pair.b} ${byChar[pair.b].hun} ${byChar[pair.b].eum} |`)
lines.push('')

const idioms = read('src/data/idioms.json')
lines.push(`## 성어 (${idioms.length}개)`, '', '| 성어 | 읽기 | 뜻 |', '|---|---|---|')
for (const item of idioms) lines.push(`| ${item.w} | ${item.r} | ${item.m} |`)
lines.push('')

writeFileSync('docs/WORDS_REVIEW.md', lines.join('\n'))
console.log('docs/WORDS_REVIEW.md')
