// 독해 문장의 표시 방법을 읽고 화면용 조각으로 바꾼다. 순수 함수라 검사 스크립트와 테스트에서도 그대로 쓴다.
//
// 문장 표기 (src/data/reading/<급수>.json):
//   [漢字語]        자료에 있는 한자어. 화면에는 보통 읽기(한글)로 나오고, 문제의 대상일 때만 한자·밑줄·빈칸 등으로 바뀐다.
//   <우리말|漢字>   우리말 낱말이나 어구와 그 뜻을 나타내는 한자(한 글자) 또는 한자어. 화면에는 우리말이 나온다.
// 그 밖의 글자는 그대로 나온다(문장에 한자를 맨몸으로 쓰지 않는다).
import { dueum } from './dueum.js'

const MARK = /\[([^\]\[<>|]+)\]|<([^<>|\[\]]+)\|([^<>|\[\]]+)>/g

export function parseText(text) {
  const segments = []
  let last = 0
  for (const match of text.matchAll(MARK)) {
    if (match.index > last) segments.push({ t: 'text', text: text.slice(last, match.index) })
    if (match[1]) segments.push({ t: 'word', w: match[1] })
    else segments.push({ t: 'native', text: match[2], w: match[3] })
    last = match.index + match[0].length
  }
  if (last < text.length) segments.push({ t: 'text', text: text.slice(last) })
  return segments
}

// 표시 조각 만들기. show: 조각 번호 → { as: 'hanja'|'reading'|'blank'|'native', text?, label?, under? }
// 지정하지 않은 한자어는 읽기로, 우리말은 그대로 보여 준다.
export function renderSegments(segments, wordBy, show = new Map()) {
  return segments.map((segment, index) => {
    if (segment.t === 'text') return { text: segment.text }
    const how = show.get(index)
    const plain = segment.t === 'word' ? wordBy(segment.w).r : segment.text
    if (!how) return { text: plain }
    const piece = { under: how.under ?? true, label: how.label }
    if (how.as === 'hanja') return { ...piece, text: how.text ?? segment.w, hanja: true }
    if (how.as === 'blank') return { ...piece, text: '□'.repeat([...segment.w].length), blank: true }
    return { ...piece, text: how.text ?? plain }
  })
}

// 표시 조각 → 한 줄 글(시험 기록, 검사용)
export const plainText = pieces => pieces.map(piece => `${piece.label ?? ''}${piece.text}`).join('')

// 읽기는 같지만 실제로 쓰지 않는 한자 조합(가짜 보기). 글자 하나를 같은 음의 다른 글자로 바꾼 것을 먼저, 그다음 둘을 바꾼 것.
// chars: 바꿔 넣을 수 있는 글자(그 급수까지), known: 실제 낱말(앱 낱말·성어·homophones.json). 실제 낱말이 되는 조합은 버린다.
// onlyOne이면 한 글자만 바꾼 것만 돌려준다(틀린 한자어 고르기).
export function fakesOf(word, chars, known, shuffle, rng, onlyOne = false) {
  const letters = [...word.w]
  const syllables = [...word.r]
  if (letters.length !== syllables.length) return []
  const alternatives = letters.map((h, index) => shuffle(chars.filter(item => item.h !== h && (item.eum === syllables[index] || dueum(item.eum) === syllables[index])), rng).map(item => item.h))
  const make = replace => letters.map((h, index) => replace[index] ?? h).join('')
  const singles = shuffle(alternatives.flatMap((list, index) => list.map(h => make({ [index]: h }))), rng)
  const doubles = []
  if (!onlyOne) {
    for (let i = 0; i < letters.length; i++) {
      for (let j = i + 1; j < letters.length; j++) {
        for (const a of alternatives[i].slice(0, 3)) for (const b of alternatives[j].slice(0, 3)) doubles.push(make({ [i]: a, [j]: b }))
      }
    }
  }
  return [...new Set([...singles, ...shuffle(doubles, rng)])].filter(text => text !== word.w && !known.has(text))
}

// 한자어 뒤에 바로 붙은 조사가 읽기의 받침과 맞는지. 맞지 않으면 문제 문자열을 돌려준다.
const STRICT = [['은', '는'], ['을', '를'], ['과', '와'], ['이', '가'], ['으로', '로']]
export function josaProblem(reading, after) {
  const last = [...reading].at(-1)
  const code = last.charCodeAt(0) - 0xAC00
  if (code < 0 || code >= 11172) return null
  const final = code % 28
  for (const [withFinal, withoutFinal] of STRICT) {
    for (const josa of [withFinal, withoutFinal]) {
      // 조사 뒤에 한글이 더 이어지면(이다, 이에요, 은행 등) 검사하지 않는다. 단 '으로/로'는 뒤에 '서·써·부터'가 붙어도 본다.
      const rest = after.slice(josa.length)
      if (!after.startsWith(josa)) continue
      const tail = /^[가-힣]/.test(rest) && !(josa.endsWith('로') && /^(서|써|부터|는|도|만)/.test(rest))
      if (tail) continue
      const good = josa === '으로' || josa === '로'
        ? (final === 0 || final === 8 ? '로' : '으로')
        : (final ? withFinal : withoutFinal)
      if (josa !== good) return `${reading} 뒤에는 '${good}'`
      return null
    }
  }
  return null
}
