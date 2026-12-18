// 독해 자료 검사.  node scripts/check-reading.mjs [급수... | 파일.json...]
//   파일을 주면 그 파일만 검사한다(급수는 파일의 level). 작성 중인 초안을 따로 검사할 때 쓴다.
// 검사: 표기([한자어], <우리말|한자>) 문법, 낱말이 자료에 있고 그 급수 안인지, 문장에 맨 한자가 없는지,
//       한자어 바로 뒤 조사(은/는, 을/를, 이/가, 과/와, 으로/로), 길이, 겹치는 문장.
// 통계: 문장·지문 수(목표 대비), 빈칸·한자 표기 문제에 쓸 수 있는 낱말, 5개 이상 한자어가 든 문장(틀린 한자어 고르기), 어구 표기.
import { existsSync, readFileSync } from 'node:fs'
import { parseText, josaProblem, fakesOf } from '../src/game/reading.js'
import { shuffle } from '../src/game/quiz.js'

const LEVELS = [8, 7, 6, 5]
// 계획한 문장 수(지문은 6급 6개, 5급 12개)
const TARGET = { 8: { sentences: 30, passages: 0 }, 7: { sentences: 60, passages: 0 }, 6: { sentences: 100, passages: 6 }, 5: { sentences: 200, passages: 12 } }
const args = process.argv.slice(2)
const files = args.filter(arg => arg.endsWith('.json'))
const only = args.filter(arg => !arg.endsWith('.json')).map(Number)
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const hanja = read('src/data/hanja.json')
const charBy = Object.fromEntries(hanja.map(item => [item.h, item]))
const wordBy = new Map()
for (const level of [9, 8, 7, 6, 5]) for (const item of read(`src/data/words/${level}.json`)) wordBy.set(item.w, { ...item, level })
for (const item of read('src/data/idioms.json')) if (!wordBy.has(item.w)) wordBy.set(item.w, { ...item, level: Math.min(...[...item.w].map(h => charBy[h].level)), idiom: true })
const known = new Set([...wordBy.keys(), ...read('src/data/homophones.json')])
const HAN = /\p{Script=Han}/u

const problems = []
const seen = new Map()
let rng = 1
const random = () => ((rng = (rng * 16807) % 2147483647) / 2147483647)

const jobs = files.length
  ? files.map(path => ({ path, level: read(path).level }))
  : LEVELS.filter(level => !only.length || only.includes(level)).map(level => ({ path: `src/data/reading/${level}.json`, level }))
for (const { path, level } of jobs) {
  if (!existsSync(path)) { console.log(`${level}급: 파일 없음`); continue }
  const data = read(path)
  const chars = hanja.filter(item => item.level >= level)
  const stats = { sentences: 0, passages: 0, blankable: 0, five: 0, phrase: 0, nativeChar: 0, words: new Set() }
  const check = (text, where, isPassage) => {
    const report = message => problems.push(`${level}급 ${where}: ${message} | ${text.slice(0, 40)}`)
    const key = text.replace(/\s+/g, '')
    if (seen.has(key)) report(`겹침(${seen.get(key)})`)
    seen.set(key, `${level}급 ${where}`)
    const segments = parseText(text)
    const marks = segments.filter(segment => segment.t !== 'text')
    if (!marks.length) report('표시한 한자어가 없음')
    let plain = ''
    segments.forEach((segment, index) => {
      if (segment.t === 'text') {
        if (HAN.test(segment.text)) report(`표시 밖 한자: ${segment.text.match(/\p{Script=Han}+/u)[0]}`)
        if (/[\[\]<>|]/.test(segment.text)) report('괄호 표기 오류')
        plain += segment.text
        return
      }
      const item = wordBy.get(segment.w)
      if (segment.t === 'native') {
        plain += segment.text
        if ([...segment.w].length === 1) {
          if (!charBy[segment.w]) report(`없는 한자 ${segment.w}`)
          else if (charBy[segment.w].level < level) report(`${segment.w}는 ${charBy[segment.w].level}급 한자`)
          else stats.nativeChar++
        } else if (!item) report(`자료에 없는 한자어 ${segment.w}`)
        else if (item.level < level) report(`${segment.w}는 ${item.level}급 낱말`)
        else stats.phrase++
        return
      }
      if (!item) return report(`자료에 없는 한자어 ${segment.w}`)
      if (item.level < level) report(`${segment.w}는 ${item.level}급 낱말`)
      if (item.idiom && level !== 5) report(`성어 ${segment.w}는 5급에서만`)
      plain += item.r
      stats.words.add(segment.w)
      const next = segments[index + 1]
      const josa = next?.t === 'text' ? josaProblem(item.r, next.text) : null
      if (josa) report(`조사: ${segment.w}(${item.r}) ${josa}`)
    })
    const max = isPassage ? 480 : 90
    if (plain.length > max) report(`너무 김(${plain.length}자)`)
    if (isPassage && plain.length < 120) report(`지문이 짧음(${plain.length}자)`)
    if (isPassage && marks.length < 5) report('지문에 표시가 5개보다 적음')
    if (marks.filter(mark => mark.t === 'word').length >= 5) stats.five++
    return marks
  }
  data.sentences.forEach((text, index) => { stats.sentences++; check(text, `문장 ${index + 1}`, false) })
  ;(data.passages ?? []).forEach((text, index) => { stats.passages++; check(text, `지문 ${index + 1}`, true) })
  for (const w of stats.words) if (fakesOf(wordBy.get(w), chars, known, shuffle, random).length >= 4) stats.blankable++
  const target = TARGET[level]
  console.log(`${level}급: 문장 ${stats.sentences}/${target.sentences}, 지문 ${stats.passages}/${target.passages}, 쓴 한자어 ${stats.words.size}개(빈칸·표기 문제 가능 ${stats.blankable}), ` +
    `한자어 5개 이상 ${stats.five}, 어구→한자어 ${stats.phrase}, 우리말→한자 ${stats.nativeChar}`)
}

if (problems.length) {
  console.log(`\n문제 ${problems.length}개`)
  for (const line of problems) console.log(`- ${line}`)
  process.exitCode = 1
} else console.log('문제 없음')
