// data-src/의 자료를 합쳐 앱이 읽는 src/data/hanja.json과 src/data/radicals.json을 만든다.
// 사용법: node scripts/build-hanja.mjs
//   official.csv          공식 배정한자(급수)와 9~6급 지침서의 훈·음
//   level5-hun-eum.csv    5급 훈·음(공식 자료 없음, 앱이 정함)
//   unihan.csv            Unihan의 부수·획수 (scripts/extract-unihan.mjs)
//   radical-overrides.csv 강희자전과 다른 Unihan 부수 값 바로잡기
//   radicals.csv          부수 이름
import { mkdirSync, writeFileSync } from 'node:fs'
import { readCsv } from './csv.mjs'

const byHanja = rows => Object.fromEntries(rows.map(row => [row.hanja, row]))
const official = readCsv('data-src/official.csv')
const level5 = byHanja(readCsv('data-src/level5-hun-eum.csv'))
const unihan = byHanja(readCsv('data-src/unihan.csv'))
const overrides = byHanja(readCsv('data-src/radical-overrides.csv'))
const radicals = readCsv('data-src/radicals.csv')
const split = value => value ? value.split('·') : []

const hanja = official.map(row => {
  const fromGuide = row.level !== '5'
  const reading = fromGuide ? row : level5[row.hanja]
  if (!reading) throw new Error(`${row.hanja}의 훈·음이 없습니다`)
  const uni = unihan[row.hanja]
  const fix = overrides[row.hanja]
  const item = {
    h: row.hanja,
    level: Number(row.level),
    hun: reading.hun,
    eum: reading.eum,
    // 'guide': 공식 지침서의 훈·음, 'app': 공식 자료가 없어 앱이 정함
    source: fromGuide ? 'guide' : 'app',
    radical: Number(fix?.radical_number ?? uni.radical_number),
    strokes: Number(uni.total_strokes)
  }
  if (row.note) item.note = row.note
  const other = split(reading.other_reading)
  if (other.length) item.other = other
  if (row.guide9_hun) item.altHun = [row.guide9_hun]
  if (row.source_codepoint !== `U+${row.hanja.codePointAt(0).toString(16).toUpperCase()}`) item.sourceCode = row.source_codepoint
  return item
})

const used = new Set(hanja.map(item => item.radical))
const radicalTable = radicals.filter(row => used.has(Number(row.number))).map(row => {
  const item = { n: Number(row.number), r: row.radical, name: row.name }
  if (row.forms) {
    const names = row.form_names.split(' ')
    item.forms = row.forms.split(' ').map((form, index) => ({ f: form, name: names[index] }))
  }
  return item
})
const missing = [...used].filter(number => !radicalTable.some(item => item.n === number))
if (missing.length) throw new Error(`부수 이름이 없습니다: ${missing.join(', ')}`)

mkdirSync('src/data', { recursive: true })
writeFileSync('src/data/hanja.json', '[\n' + hanja.map(item => JSON.stringify(item)).join(',\n') + '\n]\n')
writeFileSync('src/data/radicals.json', '[\n' + radicalTable.map(item => JSON.stringify(item)).join(',\n') + '\n]\n')
console.log(`한자 ${hanja.length}자, 부수 ${radicalTable.length}개`)
