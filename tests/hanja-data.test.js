import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { readCsv } from '../scripts/csv.mjs'

const hanja = JSON.parse(readFileSync('src/data/hanja.json', 'utf8'))
const radicals = JSON.parse(readFileSync('src/data/radicals.json', 'utf8'))
const official = readCsv('data-src/official.csv')
const unihan = Object.fromEntries(readCsv('data-src/unihan.csv').map(row => [row.hanja, row]))
const collator = new Intl.Collator('ko')

test('급수별 배정한자 수가 공식 자료와 같다 (9급 50, 8급 100, 7급 150, 6급 150, 5급 150, 누적 600)', () => {
  const count = level => hanja.filter(item => item.level === level).length
  assert.deepEqual([9, 8, 7, 6, 5].map(count), [50, 100, 150, 150, 150])
  assert.equal(new Set(hanja.map(item => item.h)).size, 600, '중복 한자가 없어야 한다')
})

test('한자와 급수가 공식 목록과 하나하나 같다', () => {
  assert.equal(hanja.length, official.length)
  hanja.forEach((item, index) => {
    assert.equal(item.h, official[index].hanja)
    assert.equal(item.level, Number(official[index].level), item.h)
  })
})

test('공식 첨부파일에서 뽑은 원본이 있으면 그것과도 대조한다', { skip: !existsSync('research/official/extracted.csv') && '원본 없음(research/는 저장소에 넣지 않는다)' }, () => {
  const raw = readCsv('research/official/extracted.csv')
  assert.equal(raw.length, 600)
  raw.forEach((row, index) => {
    const item = hanja[index]
    assert.equal(item.h, row.hanja_nfc_unified)
    assert.equal(item.level, Number(row.level))
    assert.equal(row.hanja.normalize('NFC'), item.h, '호환 한자는 NFC로 통합 한자가 된다')
    if (row.level !== '5') assert.deepEqual([item.hun, item.eum], [row.hun, row.eum], item.h)
  })
})

test('모든 한자는 통합 한자 코드이고, 원문의 호환 한자 코드는 sourceCode에 남아 있다', () => {
  for (const item of hanja) {
    const code = item.h.codePointAt(0)
    assert.ok(code >= 0x4E00 && code <= 0x9FFF, `${item.h}는 통합 한자 영역에 있어야 한다`)
    if (item.sourceCode) assert.equal(String.fromCodePoint(parseInt(item.sourceCode.slice(2), 16)).normalize('NFC'), item.h)
  }
  assert.deepEqual(hanja.filter(item => item.sourceCode).map(item => item.h).sort(), [...'車金樂六兩復宅勞'].sort())
})

test('9~6급 훈·음은 공식 지침서 값이고 5급은 앱이 정한 값으로 표시된다', () => {
  hanja.forEach((item, index) => {
    assert.equal(item.source, item.level === 5 ? 'app' : 'guide', item.h)
    if (item.level !== 5) assert.deepEqual([item.hun, item.eum], [official[index].hun, official[index].eum], item.h)
    assert.ok(item.hun && !/\s|\(/.test(item.hun), `${item.h}의 훈은 괄호 없는 한 낱말: ${item.hun}`)
    assert.match(item.eum, /^[가-힣]$/, `${item.h}의 음은 한 글자`)
  })
})

test('음은 Unihan의 한국 음(kHangul) 중 하나다', () => {
  for (const item of hanja) {
    const readings = unihan[item.h].hangul.split('|')
    assert.ok(readings.includes(item.eum), `${item.h} ${item.eum} ∉ ${readings}`)
    for (const other of item.other ?? []) {
      const eum = other.split(' ').at(-1)
      if (item.h === '車') continue // '차'는 한국 한자음이지만 Unihan kHangul에는 거·차가 모두 있다
      assert.ok(readings.includes(eum), `${item.h}의 다른 음 ${eum}`)
    }
  }
})

// 공식 목록은 급수마다 가나다순이다. 음이 맞으면 목록 순서와 음의 가나다 순서가 어긋나지 않는다.
// 공식 목록이 본음이 아닌 자리에 둔 글자: 六(육), 兩(양), 勞(노)는 두음 자리, 不(부)·復(부)는 다른 음 자리.
const LISTED_AS = { 六: '육', 兩: '양', 勞: '노', 不: '부', 復: '부' }
test('음의 가나다 순서가 공식 목록의 배열과 맞는다 (5급 음 검증)', () => {
  for (const level of [9, 8, 7, 6, 5]) {
    const items = hanja.filter(item => item.level === level)
    for (let index = 1; index < items.length; index++) {
      const before = LISTED_AS[items[index - 1].h] ?? items[index - 1].eum
      const after = LISTED_AS[items[index].h] ?? items[index].eum
      assert.ok(collator.compare(before, after) <= 0, `${level}급 ${items[index - 1].h}(${before}) 다음에 ${items[index].h}(${after})`)
    }
  }
})

test('부수와 획수가 있고, 부수 이름 표에 모든 부수가 있다', () => {
  const numbers = new Set(radicals.map(item => item.n))
  for (const item of hanja) {
    assert.ok(numbers.has(item.radical), `${item.h}의 부수 ${item.radical}`)
    assert.ok(Number.isInteger(item.strokes) && item.strokes > 0 && item.strokes < 30, item.h)
  }
  // 강희자전 귀속으로 바로잡은 글자
  const radicalOf = char => radicals.find(item => item.n === hanja.find(entry => entry.h === char).radical).r
  assert.deepEqual(['最', '章', '萬', '視'].map(radicalOf), ['曰', '立', '艸', '見'])
  // 한국 교재와 같은 획수(초두머리 4획, 책받침 4획 기준)
  const strokesOf = char => hanja.find(entry => entry.h === char).strokes
  assert.deepEqual(['草', '道', '花', '近'].map(strokesOf), [10, 13, 8, 8])
})

test('9급 지침서의 다른 훈은 altHun으로 남아 있다', () => {
  const alt = Object.fromEntries(hanja.filter(item => item.altHun).map(item => [item.h, item.altHun[0]]))
  assert.deepEqual(alt, { 工: '기술자', 果: '열매', 文: '글', 夫: '남편', 魚: '고기', 玉: '구슬', 行: '갈' })
})
