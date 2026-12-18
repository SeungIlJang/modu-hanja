// 실전 테스트: 급수별 시험 구조(src/data/exams/*.json)대로 문제를 만들고 채점한다. 순수 함수라 테스트에서 그대로 쓴다.
// 모든 문제는 5지선다이고 정답은 하나뿐이어야 한다. 오답 보기를 고를 때마다 "이것도 정답이 될 수 있는가"를 검사한다.
import { OPTION_COUNT, shuffle } from './quiz.js'
import { dueum } from './dueum.js'
import { makeWordQuestion } from './vocab.js'
import { parseText, renderSegments, fakesOf } from './reading.js'

export const AREA_NAMES = { hanja: '한자', vocab: '어휘', reading: '독해' }

// 유형 이름(결과 화면, 문서)과 문제 지시문
export const TYPE_NAMES = {
  strokeOrder: '획수(필순 대신)', strokes: '획수', radical: '부수', kind: '짜임', eum: '한자의 음', eum2h: '음에 맞는 한자',
  sameEum: '음이 같은 한자', hun: '한자의 뜻', hun2h: '뜻에 맞는 한자', synonym: '뜻이 비슷한 한자',
  w2r: '한자어의 음', r2w: '음에 맞는 한자어', w2m: '한자어의 뜻', m2w: '뜻에 맞는 한자어',
  sameReading: '음이 같은 한자어', commonChar: '세 낱말에 공통으로 들어가는 한자', antonym: '반의어·상대어',
  idiomBlank: '성어 빈칸', idiomMeaning: '성어의 뜻', meaning2idiom: '뜻에 맞는 성어',
  sentenceEum: '문장 속 한자어의 음', sentenceMeaning: '문장 속 한자어의 뜻', sentenceBlank: '문장 빈칸에 한자어 넣기',
  sentenceWrong: '문장 속 틀린 한자어', sentenceWord: '문장 속 단어를 한자로', sentencePhrase: '문장 속 어구를 한자로', passage: '글 읽고 답하기'
}

// 같은 뜻으로 보일 수 있는 훈을 같게 만든다: 큰·클 → 크, 할·한 → 하, 높을 → 높. 지나치게 많이 묶어도(손·소) 보기에서 빠질 뿐 정답이 둘이 되지는 않는다.
export function hunStem(hun) {
  const text = hun.replace(/\s+/g, '')
  if (/[할한]$/.test(text)) return `${text.slice(0, -1)}하`
  if (/[을은]$/.test(text) && text.length > 1) return text.slice(0, -1)
  const last = text.at(-1)
  const code = last.charCodeAt(0) - 0xAC00
  if (code >= 0 && code < 11172 && (code % 28 === 4 || code % 28 === 8)) return text.slice(0, -1) + String.fromCharCode(0xAC00 + code - (code % 28))
  return text
}

// 한 글자의 모든 훈과 음(대표, 9급 지침서의 다른 훈, 다른 음)
export const hunsOf = item => [item.hun, ...(item.altHun ?? []), ...(item.other ?? []).map(text => text.split(' ').slice(0, -1).join(' '))]
// 음: 대표 음, 다른 음, 낱말 안에서 나는 다른 소리(樂 악 등, examContext가 wordEums로 붙인다)
export const eumsOf = item => [item.eum, ...(item.other ?? []).map(text => text.split(' ').at(-1)), ...(item.wordEums ?? [])]
// 글자마다 한 번만 계산해 둔다(5급은 600자끼리 비교하는 문제가 있어 느려진다)
const cache = new WeakMap()
const keysOf = item => {
  if (!cache.has(item)) {
    cache.set(item, {
      eum: new Set(eumsOf(item).flatMap(eum => [eum, dueum(eum)])),
      hun: new Set(hunsOf(item).flatMap(hun => [hun, hunStem(hun)]))
    })
  }
  return cache.get(item)
}
const eumKeys = item => keysOf(item).eum
const hunKeys = item => keysOf(item).hun
const overlaps = (a, b) => [...a].some(value => b.has(value))
// 훈끼리는 한쪽이 다른 쪽의 앞부분이어도 겹친 것으로 본다(노래 / 노래하, 말 / 말씀). 보기에서 더 많이 빠질 뿐이다.
const hunClash = (a, b) => [...a].some(x => [...b].some(y => x.startsWith(y) || y.startsWith(x)))

// 획수 관례가 책마다 갈리기 쉬운 부수(艸 艹, 辵 辶, 阜·邑 阝)를 가진 글자는 획수 문제에 내지 않는다.
const STROKE_DISPUTED = new Set([140, 162, 163, 170])

// 반의어 문제에서 오답 보기로 내면 안 되는 짝(목록의 짝은 아니지만 자연스러운 짝)
const NATURAL_PAIRS = ['母子', '夜日', '死活', '心物', '亡存', '後先', '下高', '來去', '少老', '功罪', '弟師', '民君', '海山', '陸水', '陸海']

function pick(list, rng) {
  return list[Math.floor(rng() * list.length)]
}

// 후보를 차례로 보며 조건을 지키는 오답 넷을 모은다. 모자라면 null.
function collect(answer, candidates, accept, labelOf) {
  const chosen = [answer]
  const labels = new Set([labelOf(answer)])
  for (const candidate of candidates) {
    if (chosen.length === OPTION_COUNT) break
    if (chosen.includes(candidate) || !accept(candidate, chosen)) continue
    const label = labelOf(candidate)
    if (labels.has(label)) continue
    labels.add(label)
    chosen.push(candidate)
  }
  return chosen.length === OPTION_COUNT ? chosen : null
}

function finish(chosen, labelOf, rng, rest, optionKind = 'text') {
  const order = shuffle(chosen, rng)
  return { ...rest, optionKind, options: order.map(labelOf), answer: order.indexOf(chosen[0]) }
}

// 비슷한 모양 → 같은 부수 → 나머지 순서로 섞은 글자 후보
function charCandidates(item, pool, rng) {
  const similar = new Set(item.similar ?? [])
  return [
    ...shuffle(pool.filter(entry => similar.has(entry.h)), rng),
    ...shuffle(pool.filter(entry => entry.radical === item.radical && entry.h !== item.h), rng),
    ...shuffle(pool, rng)
  ]
}

const reading = item => `${item.hun} ${item.eum}`

// 조사를 앞말의 받침에 맞춘다: josa('차례 번', '은/는') → '은'. 으로/로는 ㄹ 받침 뒤에서 '로'.
export function josa(text, pair) {
  const [withFinal, withoutFinal] = pair.split('/')
  const last = [...text].reverse().find(char => char >= '가' && char <= '힣')
  if (!last) return withoutFinal
  const final = (last.charCodeAt(0) - 0xAC00) % 28
  if (pair === '으로/로') return final === 0 || final === 8 ? withoutFinal : withFinal
  return final ? withFinal : withoutFinal
}
// '番(차례 번)' 같은 이름 뒤에 조사를 붙인다
const withJosa = (text, pair) => `${text}${josa(text, pair)}`

// ───── 한자 영역 ─────
const HANJA_TYPES = {
  strokes(ctx, rng, used, type) {
    const item = pick(ctx.chars.filter(entry => !used.has(entry.h) && !STROKE_DISPUTED.has(entry.radical)), rng)
    // 정답을 포함한 연속된 다섯 수(1획 아래로는 내려가지 않음)
    const start = Math.max(1, item.strokes - Math.floor(rng() * OPTION_COUNT))
    const numbers = Array.from({ length: OPTION_COUNT }, (_, index) => start + index)
    return {
      key: item.h, ask: '다음 한자의 총 획수는?', prompt: item.h, promptKind: 'hanja', optionKind: 'text',
      options: numbers.map(number => `${number}획`), answer: numbers.indexOf(item.strokes),
      explain: { text: `${withJosa(`${item.h}(${reading(item)})`, '은/는')} ${item.strokes}획이에요.`, h: item.h },
      note: type === 'strokeOrder' ? '필순 문제 대신 낸 획수 문제예요.' : undefined
    }
  },

  radical(ctx, rng, used) {
    const item = pick(ctx.chars.filter(entry => !used.has(entry.h) && entry.radicalInfo), rng)
    const own = ctx.radicals[item.radical]
    const parts = (item.parts ?? []).map(part => ctx.radicalByChar[part]).filter(Boolean)
    const others = charCandidates(item, ctx.chars, rng).map(entry => ctx.radicals[entry.radical])
    // 오답 부수는 그 급수까지의 한자가 쓰는 부수에서만(낯선 부수를 내지 않는다)
    const all = shuffle([...new Set(ctx.chars.map(entry => entry.radical))].map(n => ctx.radicals[n]), rng)
    const known = new Set(all.map(radical => radical.n))
    const chosen = collect(own, [...parts, ...others, ...all], candidate => candidate.n !== own.n && known.has(candidate.n), radical => radical.n)
    const label = radical => (radical.forms?.length ? `${radical.r}(${radical.forms.map(form => form.f).join('·')})` : radical.r)
    return chosen && finish(chosen, label, rng, {
      key: item.h, ask: '다음 한자의 부수는?', prompt: item.h, promptKind: 'hanja',
      explain: { text: `${item.h}(${reading(item)})의 부수는 ${withJosa(`${own.r}(${own.name})`, '이에요/예요')}.`, h: item.h }
    }, 'hanja')
  },

  kind(ctx, rng, used) {
    const known = ctx.chars.filter(entry => entry.kind)
    const kinds = [...new Set(known.map(entry => entry.kind))].filter(kind => known.some(entry => entry.kind !== kind))
    const kind = pick(kinds, rng)
    const item = pick(known.filter(entry => entry.kind === kind && !used.has(entry.h)), rng)
    if (!item) return null
    const chosen = collect(item, shuffle(known, rng), candidate => candidate.kind !== kind, entry => entry.h)
    return chosen && finish(chosen, entry => entry.h, rng, {
      key: item.h, ask: `다음 중 ${kind}의 방법으로 만든 한자는?`, prompt: null, promptKind: null,
      explain: { text: `${withJosa(`${item.h}(${reading(item)})`, '은/는')} ${withJosa(kind, '으로/로')} 만든 글자예요. ${item.structure ?? ''}`.trim(), h: item.h, others: chosen.slice(1).map(entry => `${entry.h} ${entry.kind}`) }
    }, 'hanja')
  },

  eum(ctx, rng, used) {
    const item = pick(ctx.chars.filter(entry => !used.has(entry.h)), rng)
    const mine = eumKeys(item)
    const candidates = charCandidates(item, ctx.chars, rng).map(entry => entry.eum)
    const chosen = collect(item.eum, candidates, eum => !mine.has(eum) && !mine.has(dueum(eum)), eum => eum)
    return chosen && finish(chosen, eum => eum, rng, {
      key: item.h, ask: '다음 한자의 음(소리)은?', prompt: item.h, promptKind: 'hanja',
      explain: { text: `${withJosa(item.h, '은/는')} '${reading(item)}'${josa(reading(item), '이에요/예요')}.`, h: item.h }
    })
  },

  eum2h(ctx, rng, used) {
    const item = pick(ctx.chars.filter(entry => !used.has(entry.h)), rng)
    const mine = eumKeys(item)
    const chosen = collect(item, charCandidates(item, ctx.chars, rng), candidate => !overlaps(eumKeys(candidate), mine), entry => entry.h)
    return chosen && finish(chosen, entry => entry.h, rng, {
      key: item.h, ask: '음(소리)이 다음과 같은 한자는?', prompt: item.eum, promptKind: 'text',
      explain: { text: `'${item.eum}'${josa(item.eum, '으로/로')} 읽는 한자는 ${withJosa(`${item.h}(${reading(item)})`, '이에요/예요')}.`, h: item.h }
    }, 'hanja')
  },

  sameEum(ctx, rng, used) {
    // 음이 같은 짝은 시험 자료마다 한 번만 찾아 둔다
    ctx.sameEum ??= new Map(ctx.chars.map(entry => [entry.h, ctx.chars.filter(other => other.h !== entry.h && overlaps(eumKeys(other), eumKeys(entry)))]))
    const item = pick(ctx.chars.filter(entry => !used.has(entry.h) && ctx.sameEum.get(entry.h).length), rng)
    if (!item) return null
    const mine = eumKeys(item)
    const answer = pick(ctx.sameEum.get(item.h), rng)
    const chosen = collect(answer, charCandidates(item, ctx.chars, rng), candidate => candidate.h !== item.h && !overlaps(eumKeys(candidate), mine), entry => entry.h)
    return chosen && finish(chosen, entry => entry.h, rng, {
      key: item.h, ask: '다음 한자와 음(소리)이 같은 한자는?', prompt: item.h, promptKind: 'hanja',
      explain: { text: `${withJosa(`${item.h}(${reading(item)})`, '과/와')} ${withJosa(`${answer.h}(${reading(answer)})`, '은/는')} 음이 같아요.`, h: answer.h }
    }, 'hanja')
  },

  hun(ctx, rng, used) {
    const item = pick(ctx.chars.filter(entry => !used.has(entry.h)), rng)
    const mine = hunKeys(item)
    const group = ctx.synonymOf(item.h)
    const candidates = charCandidates(item, ctx.chars, rng).filter(entry => !group.has(entry.h))
    const chosen = collect(item, candidates, candidate => !hunClash(hunKeys(candidate), mine), entry => hunStem(entry.hun))
    return chosen && finish(chosen, entry => entry.hun, rng, {
      key: item.h, ask: '다음 한자의 뜻(훈)은?', prompt: item.h, promptKind: 'hanja',
      explain: { text: `${withJosa(item.h, '은/는')} '${reading(item)}'${josa(reading(item), '이에요/예요')}.`, h: item.h }
    })
  },

  hun2h(ctx, rng, used) {
    const item = pick(ctx.chars.filter(entry => !used.has(entry.h)), rng)
    const target = new Set([item.hun, hunStem(item.hun)])
    const group = ctx.synonymOf(item.h)
    const chosen = collect(item, charCandidates(item, ctx.chars, rng),
      candidate => !group.has(candidate.h) && !hunClash(hunKeys(candidate), target), entry => entry.h)
    return chosen && finish(chosen, entry => entry.h, rng, {
      key: item.h, ask: '뜻(훈)이 다음과 같은 한자는?', prompt: item.hun, promptKind: 'text',
      explain: { text: `'${item.hun}'의 뜻을 가진 한자는 ${withJosa(`${item.h}(${reading(item)})`, '이에요/예요')}.`, h: item.h }
    }, 'hanja')
  },

  synonym(ctx, rng, used) {
    const inPool = new Set(ctx.chars.map(entry => entry.h))
    const item = pick(ctx.chars.filter(entry => !used.has(entry.h) && [...ctx.synonymOf(entry.h)].some(h => h !== entry.h && inPool.has(h))), rng)
    if (!item) return null
    const group = ctx.synonymOf(item.h)
    const answer = ctx.byChar[pick([...group].filter(h => h !== item.h && inPool.has(h)), rng)]
    const keys = new Set([...hunKeys(item), ...hunKeys(answer)])
    const chosen = collect(answer, charCandidates(item, ctx.chars, rng),
      candidate => candidate.h !== item.h && !group.has(candidate.h) && !hunClash(hunKeys(candidate), keys), entry => entry.h)
    return chosen && finish(chosen, entry => entry.h, rng, {
      key: item.h, ask: '다음 한자와 뜻이 비슷한 한자는?', prompt: item.h, promptKind: 'hanja',
      explain: { text: `${withJosa(`${item.h}(${reading(item)})`, '과/와')} ${withJosa(`${answer.h}(${reading(answer)})`, '은/는')} 뜻이 비슷해요.`, h: answer.h }
    }, 'hanja')
  }
}
HANJA_TYPES.strokeOrder = HANJA_TYPES.strokes

// ───── 어휘 영역 ─────
const KINDS = { w2r: 'text', r2w: 'hanja', w2m: 'text', m2w: 'hanja' }
const ASKS = { w2r: '다음 한자어의 음(읽기)은?', r2w: '음(읽기)이 다음과 같은 한자어는?', w2m: '다음 한자어의 뜻은?', m2w: '다음 뜻에 맞는 한자어는?' }

function fromWordQuestion(question, ask, item, rng, promptKind, optionKind) {
  return {
    key: item.w, ask, prompt: question.prompt, promptKind, optionKind,
    options: question.options.map(option => option.label), answer: question.answer,
    explain: { text: `${item.w}(${item.r}): ${item.m}`, w: item.w }
  }
}

const wordType = type => (ctx, rng, used) => {
  const item = pick(ctx.words.filter(entry => !used.has(entry.w)), rng)
  const question = makeWordQuestion(item, type, ctx.words, rng)
  return fromWordQuestion(question, ASKS[type], item, rng, type === 'w2r' || type === 'w2m' ? 'hanja' : 'text', KINDS[type])
}

const VOCAB_TYPES = {
  w2r: wordType('w2r'), r2w: wordType('r2w'), w2m: wordType('w2m'), m2w: wordType('m2w'),

  sameReading(ctx, rng, used) {
    const byReading = new Map()
    for (const item of ctx.words) byReading.set(item.r, [...(byReading.get(item.r) ?? []), item])
    const item = pick(ctx.words.filter(entry => !used.has(entry.w) && byReading.get(entry.r).length > 1), rng)
    if (!item) return null
    const answer = pick(byReading.get(item.r).filter(other => other.w !== item.w), rng)
    const candidates = shuffle(ctx.words.filter(entry => entry.w.length === item.w.length), rng)
    const chosen = collect(answer, candidates, candidate => candidate.r !== item.r, entry => entry.w)
    return chosen && finish(chosen, entry => entry.w, rng, {
      key: item.w, ask: '다음 한자어와 음(읽기)이 같은 한자어는?', prompt: item.w, promptKind: 'hanja',
      explain: { text: `${item.w}(${item.r}): ${item.m} / ${answer.w}(${answer.r}): ${answer.m}`, w: answer.w }
    }, 'hanja')
  },

  commonChar(ctx, rng, used) {
    // 두 글자 낱말 셋에 같은 한자가 들어가는 문제. 읽기를 함께 보여 주므로 음이 다른 글자는 빈칸에 들어갈 수 없다.
    // 글자 → 그 글자가 제 음으로 읽히는 두 글자 낱말(數字 숫자처럼 소리가 바뀐 낱말은 뺀다). 시험 자료마다 한 번만 만든다.
    if (!ctx.wordsByChar) {
      ctx.wordsByChar = new Map()
      for (const item of ctx.words.filter(entry => entry.w.length === 2 && entry.w[0] !== entry.w[1])) {
        for (const h of item.w) {
          if (eumKeys(ctx.byChar[h]).has([...item.r][[...item.w].indexOf(h)])) ctx.wordsByChar.set(h, [...(ctx.wordsByChar.get(h) ?? []), item])
        }
      }
    }
    const byChar = ctx.wordsByChar
    const h = pick([...byChar.keys()].filter(char => !used.has(char) && byChar.get(char).length >= 3), rng)
    if (!h) return null
    const words = shuffle(byChar.get(h), rng).slice(0, 3)
    const said = new Set(words.map(item => [...item.r][[...item.w].indexOf(h)]))
    const item = ctx.byChar[h]
    const chosen = collect(item, charCandidates(item, ctx.chars, rng),
      candidate => !overlaps(eumKeys(candidate), said) && ![...said].some(syllable => dueum(candidate.eum) === syllable), entry => entry.h)
    return chosen && finish(chosen, entry => entry.h, rng, {
      key: h, ask: '세 낱말의 □에 공통으로 들어갈 한자는?',
      prompt: words.map(word => ({ text: word.w.replace(h, '□'), reading: word.r })), promptKind: 'blanks',
      explain: { text: words.map(word => `${word.w}(${word.r}): ${word.m}`).join(' / '), h }
    }, 'hanja')
  },

  antonym(ctx, rng, used) {
    const pair = pick(ctx.antonyms.filter(entry => !used.has(entry.a) && !used.has(entry.b)), rng)
    const [from, to] = rng() < 0.5 ? [pair.a, pair.b] : [pair.b, pair.a]
    if (from.length === 1) {
      const partners = new Set(ctx.antonyms.filter(entry => entry.a === from || entry.b === from).flatMap(entry => [entry.a, entry.b]))
      for (const natural of NATURAL_PAIRS) if (natural.includes(from)) for (const char of natural) partners.add(char)
      const answer = ctx.byChar[to]
      const group = ctx.synonymOf(to)
      const toKeys = hunKeys(answer)
      const chosen = collect(answer, charCandidates(ctx.byChar[from], ctx.chars, rng),
        candidate => !partners.has(candidate.h) && !group.has(candidate.h) && !hunClash(hunKeys(candidate), toKeys), entry => entry.h)
      return chosen && finish(chosen, entry => entry.h, rng, {
        key: from, ask: '다음 한자와 뜻이 반대 또는 상대되는 한자는?', prompt: from, promptKind: 'hanja',
        explain: { text: `${withJosa(`${from}(${reading(ctx.byChar[from])})`, '과/와')} ${withJosa(`${to}(${reading(answer)})`, '은/는')} 뜻이 반대 또는 상대돼요.`, h: to }
      }, 'hanja')
    }
    const fromReading = from === pair.a ? pair.ar : pair.br
    const toReading = from === pair.a ? pair.br : pair.ar
    // 오답: 문제 낱말과 글자를 함께 쓰는 낱말(성공 → 성장)을 먼저. 정답 낱말과 글자를 함께 쓰거나 뜻이 비슷한 낱말, 다른 반의어 짝의 낱말은 뺀다.
    const pairWords = new Set(ctx.antonyms.filter(entry => entry.a.length > 1).flatMap(entry => [entry.a, entry.b]))
    const toSyn = new Set(ctx.allWords.find(entry => entry.w === to)?.syn ?? [])
    const sameLength = ctx.words.filter(entry => entry.w.length === to.length && !pairWords.has(entry.w) && !toSyn.has(entry.w) && ![...entry.w].some(h => to.includes(h)))
    const candidates = [...shuffle(sameLength.filter(entry => [...entry.w].some(h => from.includes(h))), rng), ...shuffle(sameLength, rng)]
    const chosen = collect({ w: to }, candidates, candidate => candidate.w !== from, entry => entry.w)
    return chosen && finish(chosen, entry => entry.w, rng, {
      key: from, ask: '다음 한자어와 뜻이 반대 또는 상대되는 한자어는?', prompt: `${from}(${fromReading})`, promptKind: 'hanja',
      explain: { text: `${withJosa(`${from}(${fromReading})`, '과/와')} ${withJosa(`${to}(${toReading})`, '은/는')} 뜻이 반대 또는 상대돼요.` }
    }, 'hanja')
  },

  idiomBlank(ctx, rng, used) {
    const item = pick(ctx.idioms.filter(entry => !used.has(entry.w)), rng)
    const position = Math.floor(rng() * 4)
    const chars = [...item.w]
    const answer = ctx.byChar[chars[position]]
    const known = new Set([...ctx.idioms.map(entry => entry.w), ...ctx.allWords.map(entry => entry.w)])
    const makes = candidate => known.has(chars.map((char, index) => (index === position ? candidate.h : char)).join(''))
    const chosen = collect(answer, charCandidates(answer, ctx.chars, rng), candidate => !makes(candidate), entry => entry.h)
    return chosen && finish(chosen, entry => entry.h, rng, {
      key: item.w, ask: '다음 성어의 □에 들어갈 한자는?',
      prompt: chars.map((char, index) => (index === position ? '□' : char)).join(''), promptKind: 'hanja',
      explain: { text: `${item.w}(${item.r}): ${item.m}`, h: answer.h }
    }, 'hanja')
  },

  idiomMeaning(ctx, rng, used) {
    const item = pick(ctx.idioms.filter(entry => !used.has(entry.w)), rng)
    return fromWordQuestion(makeWordQuestion(item, 'w2m', ctx.idioms, rng), '다음 성어의 뜻은?', item, rng, 'hanja', 'text')
  },

  meaning2idiom(ctx, rng, used) {
    const item = pick(ctx.idioms.filter(entry => !used.has(entry.w)), rng)
    return fromWordQuestion(makeWordQuestion(item, 'm2w', ctx.idioms, rng), '다음 뜻에 맞는 성어는?', item, rng, 'text', 'hanja')
  }
}

// ───── 독해 영역 ─────
// 문장·지문은 src/data/reading/<급수>.json(표기는 src/game/reading.js). 문장 하나는 시험지에 한 번만 나온다(key = 문장 id).
const LABELS = '㉠㉡㉢㉣㉤㉥'
const NUMBERS = '①②③④⑤'
const FAKE_NOTE = '나머지 보기는 같은 음의 다른 글자로 바꾼 것으로, 쓰지 않는 한자어예요.'
const wordExplain = word => `${word.w}(${word.r}): ${word.m}`
const poolOf = (ctx, word) => (word.idiom ? ctx.idioms : ctx.words)
const isWord = segment => segment.t === 'word'
const isNativeChar = segment => segment.t === 'native' && [...segment.w].length === 1
const isNativeWord = segment => segment.t === 'native' && [...segment.w].length > 1

// 문장에서 조건에 맞는 표시 하나 고르기 → { item, index, segment }
// 열에 일곱은 그 급수 파일의 문장에서 고른다(쉬운 급수 문장만 나오지 않게)
function pickMark(list, rng, used, test, level) {
  const marksIn = items => items.filter(item => !used.has(item.id)).flatMap(item => item.segs.map((segment, index) => ({ item, index, segment })).filter(mark => test(mark.segment) && !used.has(`t:${mark.segment.w}`)))
  const own = level !== undefined && rng() < 0.7 ? marksIn(list.filter(item => item.level === level)) : []
  const marks = own.length ? own : marksIn(list)
  return marks.length ? pick(marks, rng) : null
}
const show = entries => new Map(entries)
const sentencePrompt = (ctx, item, entries) => renderSegments(item.segs, w => ctx.wordBy.get(w), show(entries))

// 낱말 문제(음·뜻)를 문장 문제로. makeWordQuestion이 보기 다섯을 못 만들면 null.
function wordInSentence(ctx, rng, word, type) {
  try {
    return makeWordQuestion(word, type, poolOf(ctx, word), rng)
  } catch {
    return null
  }
}

// 가짜 보기 넷 + 정답(같은 음의 다른 글자로 바꾼 조합 중 실제 낱말이 아닌 것)
function spellOptions(ctx, rng, word) {
  ctx.fakes ??= new Map()
  if (!ctx.fakes.has(word.w)) ctx.fakes.set(word.w, fakesOf(word, ctx.chars, ctx.known, shuffle, rng))
  const fakes = ctx.fakes.get(word.w)
  if (fakes.length < OPTION_COUNT - 1) return null
  const chosen = [word.w, ...shuffle(fakes, rng).slice(0, OPTION_COUNT - 1)]
  const order = shuffle(chosen, rng)
  return { options: order, answer: order.indexOf(word.w) }
}

// 낱말의 한 음절에 들어갈 한자(지문 문제): 같은 음의 다른 글자로, 바꿔 넣어도 실제 낱말이 되지 않는 것만 오답으로
function charOfOptions(ctx, rng, word) {
  const letters = [...word.w]
  const syllables = [...word.r]
  if (letters.length !== syllables.length) return null
  for (const position of shuffle(letters.map((_, index) => index), rng)) {
    const answer = ctx.byChar[letters[position]]
    const syllable = syllables[position]
    const others = ctx.chars.filter(item => item.h !== answer.h && (item.eum === syllable || dueum(item.eum) === syllable) &&
      !ctx.known.has(letters.map((h, index) => (index === position ? item.h : h)).join('')))
    if (others.length < OPTION_COUNT - 1) continue
    const chosen = [answer, ...shuffle(others, rng).slice(0, OPTION_COUNT - 1)]
    return { answer, syllable, chosen }
  }
  return null
}

// 우리말 → 한 글자: 뜻(훈)이 겹치거나 뜻이 비슷한 묶음의 글자는 오답에서 뺀다
function nativeCharOptions(ctx, rng, h) {
  const answer = ctx.byChar[h]
  const group = ctx.synonymOf(h)
  const mine = hunKeys(answer)
  return collect(answer, charCandidates(answer, ctx.chars, rng), candidate => !group.has(candidate.h) && !hunClash(hunKeys(candidate), mine), entry => entry.h)
}

const READING_TYPES = {
  sentenceEum(ctx, rng, used) {
    const mark = pickMark(ctx.sentences, rng, used, isWord, ctx.level)
    if (!mark) return null
    const word = ctx.wordBy.get(mark.segment.w)
    const question = wordInSentence(ctx, rng, word, 'w2r')
    return question && {
      key: mark.item.id, target: mark.segment.w, ask: '다음 문장에서 밑줄 친 한자어의 음(읽기)은?', prompt: sentencePrompt(ctx, mark.item, [[mark.index, { as: 'hanja' }]]), promptKind: 'sentence',
      optionKind: 'text', options: question.options.map(option => option.label), answer: question.answer, explain: { text: wordExplain(word) }
    }
  },

  sentenceMeaning(ctx, rng, used) {
    const mark = pickMark(ctx.sentences, rng, used, isWord, ctx.level)
    if (!mark) return null
    const word = ctx.wordBy.get(mark.segment.w)
    const question = wordInSentence(ctx, rng, word, 'w2m')
    return question && {
      key: mark.item.id, target: mark.segment.w, ask: '다음 문장에서 밑줄 친 한자어의 뜻으로 알맞은 것은?', prompt: sentencePrompt(ctx, mark.item, [[mark.index, { as: 'hanja' }]]), promptKind: 'sentence',
      optionKind: 'text', options: question.options.map(option => option.label), answer: question.answer, explain: { text: wordExplain(word) }
    }
  },

  sentenceBlank(ctx, rng, used) {
    const mark = pickMark(ctx.sentences, rng, used, isWord, ctx.level)
    if (!mark) return null
    const word = ctx.wordBy.get(mark.segment.w)
    const spell = spellOptions(ctx, rng, word)
    return spell && {
      key: mark.item.id, target: mark.segment.w, ask: '다음 문장의 빈칸에 들어갈 알맞은 한자어는?', prompt: sentencePrompt(ctx, mark.item, [[mark.index, { as: 'blank' }]]), promptKind: 'sentence',
      optionKind: 'hanja', ...spell, explain: { text: `${wordExplain(word)}. ${FAKE_NOTE}` }
    }
  },

  sentenceWord(ctx, rng, used) {
    const mark = pickMark(ctx.sentences, rng, used, isWord, ctx.level)
    if (!mark) return null
    const word = ctx.wordBy.get(mark.segment.w)
    const spell = spellOptions(ctx, rng, word)
    return spell && {
      key: mark.item.id, target: mark.segment.w, ask: '다음 문장에서 밑줄 친 낱말을 한자로 바르게 쓴 것은?', prompt: sentencePrompt(ctx, mark.item, [[mark.index, { as: 'reading' }]]), promptKind: 'sentence',
      optionKind: 'hanja', ...spell, explain: { text: `${wordExplain(word)}. ${FAKE_NOTE}` }
    }
  },

  // 한자어 다섯을 한자로 보여 주고 그중 하나를 같은 음의 다른 글자로 틀리게 쓴다(나머지 넷은 자료의 바른 낱말)
  sentenceWrong(ctx, rng, used) {
    const items = shuffle(ctx.sentences.filter(item => !used.has(item.id) && item.segs.filter(isWord).length >= OPTION_COUNT), rng)
      .sort((a, b) => (b.level === ctx.level) - (a.level === ctx.level))
    for (const item of items) {
      const marks = item.segs.map((segment, index) => ({ segment, index })).filter(mark => isWord(mark.segment))
      const picked = shuffle(marks, rng).slice(0, OPTION_COUNT).sort((a, b) => a.index - b.index)
      const words = picked.map(mark => ctx.wordBy.get(mark.segment.w))
      if (new Set(words.map(word => word.w)).size < OPTION_COUNT) continue
      const wrongAt = shuffle(words.map((_, index) => index), rng).find(index => !used.has(`t:${words[index].w}`) && fakesOf(words[index], ctx.chars, ctx.known, shuffle, rng, true).length)
      if (wrongAt === undefined) continue
      const fake = pick(fakesOf(words[wrongAt], ctx.chars, ctx.known, shuffle, rng, true), rng)
      const written = words.map((word, index) => (index === wrongAt ? fake : word.w))
      const word = words[wrongAt]
      return {
        key: item.id, target: word.w, ask: '다음 문장에서 한자를 잘못 쓴 한자어는?',
        prompt: sentencePrompt(ctx, item, picked.map((mark, index) => [mark.index, { as: 'hanja', text: written[index], label: NUMBERS[index], under: false }])), promptKind: 'sentence',
        optionKind: 'hanja', options: written, answer: wrongAt,
        explain: { text: `${withJosa(`${fake}(${word.r})`, '은/는')} 글자를 잘못 쓴 것이에요. 바르게 쓰면 ${withJosa(`${word.w}(${word.r})`, '이에요/예요')}. 뜻: ${word.m}` }
      }
    }
    return null
  },

  sentencePhrase(ctx, rng, used) {
    const mark = pickMark(ctx.sentences, rng, used, segment => isNativeChar(segment) || isNativeWord(segment), ctx.level)
    if (!mark) return null
    const prompt = sentencePrompt(ctx, mark.item, [[mark.index, { as: 'native' }]])
    const text = mark.segment.text
    if (isNativeChar(mark.segment)) {
      const chosen = nativeCharOptions(ctx, rng, mark.segment.w)
      const answer = ctx.byChar[mark.segment.w]
      return chosen && finish(chosen, entry => entry.h, rng, {
        key: mark.item.id, target: mark.segment.w, ask: '다음 문장에서 밑줄 친 말의 뜻을 가진 한자는?', prompt, promptKind: 'sentence',
        explain: { text: `'${text}'의 뜻을 가진 한자는 ${withJosa(`${answer.h}(${reading(answer)})`, '이에요/예요')}.`, h: answer.h }
      }, 'hanja')
    }
    const word = ctx.wordBy.get(mark.segment.w)
    const question = wordInSentence(ctx, rng, word, 'm2w')
    return question && {
      key: mark.item.id, target: mark.segment.w, ask: '다음 문장에서 밑줄 친 말의 뜻을 가장 잘 나타낸 한자어는?', prompt, promptKind: 'sentence',
      optionKind: 'hanja', options: question.options.map(option => option.w), answer: question.answer, explain: { text: wordExplain(word) }
    }
  },

  // 지문 하나로 여러 문제(최대 3개). ㉠㉡㉢은 지문에 나오는 차례대로 붙인다.
  passage(ctx, rng, used, type, remaining = 3) {
    const fresh = ctx.passages.filter(entry => !used.has(entry.id))
    const item = pick(fresh.filter(entry => entry.level === ctx.level).length && rng() < 0.7 ? fresh.filter(entry => entry.level === ctx.level) : fresh, rng)
    if (!item) return null
    const want = Math.min(3, remaining)
    const marks = shuffle(item.segs.map((segment, index) => ({ segment, index })).filter(mark => mark.segment.t !== 'text'), rng)
    const plans = []
    const kindsUsed = new Set()
    // 우리말 표시가 있으면 그중 하나는 꼭 묻는다
    for (const mark of [marks.find(entry => entry.segment.t === 'native'), ...marks].filter(Boolean)) {
      if (plans.length === want) break
      if (plans.some(plan => plan.mark.index === mark.index || plan.mark.segment.w === mark.segment.w) || used.has(`t:${mark.segment.w}`)) continue
      const plan = planPassageMark(ctx, rng, mark, kindsUsed)
      if (!plan) continue
      kindsUsed.add(plan.kind)
      plans.push(plan)
    }
    if (plans.length < want) return null
    plans.sort((a, b) => a.mark.index - b.mark.index)
    plans.forEach((plan, index) => { plan.label = LABELS[index] })
    const prompt = sentencePrompt(ctx, item, plans.map(plan => [plan.mark.index, { as: plan.as, label: plan.label }]))
    return plans.map((plan, index) => ({ ...plan.question(plan.label), key: index === 0 ? item.id : `${item.id}#${index}`, target: plan.mark.segment.w, prompt, promptKind: 'passage' }))
  }
}

// 지문 속 표시 하나로 낼 문제를 정한다. kind: spell(한자 표기) · charOf(한 음절의 한자) · meaning(뜻) · nativeChar · nativeWord
function planPassageMark(ctx, rng, mark, kindsUsed) {
  const { segment } = mark
  if (isNativeChar(segment)) {
    const chosen = nativeCharOptions(ctx, rng, segment.w)
    const answer = ctx.byChar[segment.w]
    return chosen && {
      mark, kind: 'nativeChar', as: 'native',
      question: label => finish(chosen, entry => entry.h, rng, {
        ask: `${label}'${segment.text}'의 뜻을 가진 한자는?`,
        explain: { text: `'${segment.text}'의 뜻을 가진 한자는 ${withJosa(`${answer.h}(${reading(answer)})`, '이에요/예요')}.`, h: answer.h }
      }, 'hanja')
    }
  }
  if (isNativeWord(segment)) {
    const word = ctx.wordBy.get(segment.w)
    const question = wordInSentence(ctx, rng, word, 'm2w')
    return question && {
      mark, kind: 'nativeWord', as: 'native',
      question: label => ({ ask: `${label}'${segment.text}'의 뜻을 가장 잘 나타낸 한자어는?`, optionKind: 'hanja', options: question.options.map(option => option.w), answer: question.answer, explain: { text: wordExplain(word) } })
    }
  }
  const word = ctx.wordBy.get(segment.w)
  const kinds = shuffle(['spell', 'charOf', 'meaning'], rng).sort((a, b) => kindsUsed.has(a) - kindsUsed.has(b))
  for (const kind of kinds) {
    if (kind === 'spell') {
      const spell = spellOptions(ctx, rng, word)
      if (spell) {
        return {
          mark, kind, as: 'reading',
          question: label => ({ ask: `${label}'${word.r}'${josa(word.r, '을/를')} 한자로 바르게 쓴 것은?`, optionKind: 'hanja', ...spell, explain: { text: `${wordExplain(word)}. ${FAKE_NOTE}` } })
        }
      }
    }
    if (kind === 'charOf') {
      const found = charOfOptions(ctx, rng, word)
      if (found) {
        const { answer, syllable, chosen } = found
        return {
          mark, kind, as: 'reading',
          question: label => finish(chosen, entry => entry.h, rng, {
            ask: `${label}'${word.r}'${josa(word.r, '을/를')} 한자로 쓸 때 '${syllable}'에 알맞은 한자는?`,
            explain: { text: `${wordExplain(word)}. '${syllable}'${josa(syllable, '은/는')} ${withJosa(`${answer.h}(${reading(answer)})`, '이에요/예요')}.`, h: answer.h }
          }, 'hanja')
        }
      }
    }
    if (kind === 'meaning') {
      const question = wordInSentence(ctx, rng, word, 'w2m')
      if (question) {
        return {
          mark, kind, as: 'hanja',
          question: label => ({ ask: `${label} ${word.w}의 뜻으로 알맞은 것은?`, optionKind: 'text', options: question.options.map(option => option.label), answer: question.answer, explain: { text: wordExplain(word) } })
        }
      }
    }
  }
  return null
}

export const GENERATORS = { ...HANJA_TYPES, ...VOCAB_TYPES, ...READING_TYPES }

// 그 급수 시험에 쓸 자료(그 급수와 더 쉬운 급수). data: { hanja, radicals, words, idioms, antonyms, synonyms, sounds, reading, homophones }
export function examContext(level, data) {
  const sounds = data.sounds ?? {}
  const hanja = data.hanja.map(item => (sounds[item.h] ? { ...item, wordEums: sounds[item.h].map(sound => sound.eum) } : item))
  const chars = hanja.filter(item => item.level >= level)
  const inPool = new Set(chars.map(item => item.h))
  const groups = data.synonyms.map(group => new Set(group))
  const radicals = Object.fromEntries(data.radicals.map(item => [item.n, item]))
  return {
    level,
    chars,
    byChar: Object.fromEntries(hanja.map(item => [item.h, item])),
    radicals,
    radicalByChar: Object.fromEntries(data.radicals.map(item => [item.r, item])),
    words: data.words.filter(item => item.level >= level),
    allWords: data.words,
    idioms: data.idioms.filter(item => [...item.w].every(h => inPool.has(h))),
    antonyms: data.antonyms.filter(pair => [...pair.a, ...pair.b].every(h => inPool.has(h))),
    // 독해: 그 급수와 더 쉬운 급수의 문장·지문. 문장 id는 s<급수>-<번호>, 지문은 p<급수>-<번호>
    sentences: (data.reading ?? []).filter(file => file.level >= level).flatMap(file => file.sentences.map((text, index) => ({ id: `s${file.level}-${index + 1}`, level: file.level, segs: parseText(text) }))),
    passages: (data.reading ?? []).filter(file => file.level >= level).flatMap(file => (file.passages ?? []).map((text, index) => ({ id: `p${file.level}-${index + 1}`, level: file.level, segs: parseText(text) }))),
    wordBy: new Map([...data.idioms.map(item => [item.w, { ...item, idiom: true }]), ...data.words.map(item => [item.w, item])]),
    // 실제 낱말(가짜 보기가 되면 안 되는 것): 앱 낱말·성어와 libhangul에서 뽑은 같은 읽기 낱말
    known: new Set([...data.words.map(item => item.w), ...data.idioms.map(item => item.w), ...(data.homophones ?? [])]),
    synonymOf: h => new Set(groups.filter(group => group.has(h)).flatMap(group => [...group]))
  }
}

// 문제를 만들 자료가 있는지(독해 자료가 없는 급수는 그 영역을 빼고 낸다)
const SENTENCE_TYPES = new Set(['sentenceEum', 'sentenceMeaning', 'sentenceBlank', 'sentenceWrong', 'sentenceWord', 'sentencePhrase'])
function ready(type, ctx) {
  if (!GENERATORS[type]) return false
  if (SENTENCE_TYPES.has(type)) return ctx.sentences.length > 0
  if (type === 'passage') return ctx.passages.length > 0
  return true
}

// 시험지 만들기. 아직 문제를 만들 수 없는 영역(독해)은 빼고, 빠진 영역이 있으면 partial과 줄인 시간을 돌려준다.
export function buildExam(spec, ctx, rng = Math.random) {
  const questions = []
  const used = new Set()
  const areas = []
  const allCount = spec.areas.reduce((sum, area) => sum + area.types.reduce((total, type) => total + type.count, 0), 0)
  for (const area of spec.areas) {
    if (!area.types.every(type => ready(type.type, ctx))) continue
    areas.push(area.key)
    for (const { type, count } of area.types) {
      for (let made = 0, tries = 0; made < count; tries++) {
        if (tries > count * 40) throw new Error(`${spec.level}급 ${type} 문제를 만들 수 없습니다`)
        // 지문 문제는 한 번에 여러 개가 나온다(남은 수만큼까지)
        const result = [GENERATORS[type](ctx, rng, used, type, count - made)].flat().filter(Boolean).slice(0, count - made)
        for (const question of result) {
          used.add(question.key)
          // 독해: 같은 낱말을 한 시험지에서 두 번 묻지 않는다
          if (question.target) used.add(`t:${question.target}`)
          questions.push({ ...question, area: area.key, type, number: questions.length + 1, points: area.points })
          made++
        }
      }
    }
  }
  const partial = areas.length < spec.areas.length
  const minutes = partial ? Math.ceil(spec.minutes * questions.length / allCount) : spec.minutes
  return { level: spec.level, minutes, partial, areas, questions }
}

// 채점. answers[i]는 i번 문제에서 고른 보기 번호(안 고르면 null).
export function scoreExam(spec, exam, answers) {
  const areas = spec.areas.filter(area => exam.areas.includes(area.key)).map(area => {
    const list = exam.questions.map((question, index) => ({ question, index })).filter(entry => entry.question.area === area.key)
    const right = list.filter(entry => answers[entry.index] === entry.question.answer).length
    return { key: area.key, name: area.name, right, count: list.length, score: right * area.points, max: list.length * area.points }
  })
  const score = areas.reduce((sum, area) => sum + area.score, 0)
  const max = areas.reduce((sum, area) => sum + area.max, 0)
  return { areas, score, max, pass: exam.partial ? null : score >= spec.pass, passLine: spec.pass, total: spec.total }
}
