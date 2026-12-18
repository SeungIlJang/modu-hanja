// Unihan에서 배정한자의 부수·획수·한글 음만 뽑아 data-src/unihan.csv로 저장한다.
// 사용법: node scripts/extract-unihan.mjs <Unihan.zip을 푼 폴더>
// Unihan: https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip (Unicode License V3)
// CJKRadicals.txt도 같은 폴더에 둔다: https://www.unicode.org/Public/UCD/latest/ucd/CJKRadicals.txt
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readCsv } from './csv.mjs'

const dir = process.argv[2]
if (!dir) throw new Error('Unihan 폴더를 지정하세요')

const wanted = new Set(readCsv('data-src/official.csv').map(row => row.hanja))
const fields = { kRSUnicode: 'rs', kTotalStrokes: 'strokes', kHangul: 'hangul' }
const data = {}
for (const file of ['Unihan_IRGSources.txt', 'Unihan_Readings.txt']) {
  for (const line of readFileSync(join(dir, file), 'utf8').split('\n')) {
    const [code, field, value] = line.split('\t')
    if (!code.startsWith('U+') || !fields[field]) continue
    const char = String.fromCodePoint(parseInt(code.slice(2), 16))
    if (!wanted.has(char)) continue
    ;(data[char] ??= {})[fields[field]] = value.trim()
  }
}

// 강희 부수 번호 → 부수 글자(통합 한자)
const radicals = {}
for (const line of readFileSync(join(dir, 'CJKRadicals.txt'), 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue
  const [num, , unified] = line.split(';').map(part => part.trim())
  if (!num.endsWith("'")) radicals[num] = String.fromCodePoint(parseInt(unified, 16))
}

const rows = ['hanja,radical_number,radical,extra_strokes,total_strokes,hangul']
for (const char of wanted) {
  const item = data[char]
  if (!item?.rs || !item?.strokes) throw new Error(`Unihan에 ${char}의 값이 없습니다`)
  // 첫 값이 전통 자형 기준이다. 작은따옴표가 붙은 값은 간체 부수라 쓰지 않는다.
  const rs = item.rs.split(' ').find(value => !value.includes("'"))
  const [num, extra] = rs.split('.')
  // 획수가 둘이면 첫째는 간체(중국), 둘째는 번체(대만) 기준이다. 한국은 번체 쪽과 같다.
  const strokes = item.strokes.split(' ').at(-1)
  const hangul = (item.hangul ?? '').split(' ').map(value => value.split(':')[0]).join('|')
  rows.push([char, num, radicals[num], extra, strokes, hangul].join(','))
}
writeFileSync('data-src/unihan.csv', rows.join('\n') + '\n')
console.log(rows.length - 1, '자를 썼습니다')
