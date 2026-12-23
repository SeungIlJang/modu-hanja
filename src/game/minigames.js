// 게임 6종(글자 조립, 짝 맞추기, 닮은 글자 찾기, 낱말 잇기, 반대말 짝짓기, 사자성어 빈칸)의 문제를 만든다.
// 순수 함수라 테스트에서 그대로 쓴다. 게임의 답은 완전암기 횟수에 넣지 않고 맞힘·틀림 수만 남긴다.
import { acceptedReadings, readingOf, shuffle } from './quiz.js'
import { entryOf } from './mastery.js'

export const GAMES = ['build', 'match', 'find', 'chain', 'opposite', 'idiom']
export const ROUND = 10
// 한 판을 만들려면 고른 급수에 이만큼은 있어야 한다.
export const MIN = { build: 4, match: 6, find: 4, chain: 4, opposite: 3, idiom: 4 }
const TRAY = 6

const take = (list, count, rng) => shuffle(list, rng).slice(0, count)
// 낱말·성어·반대말 짝의 급수: 그 안에서 가장 어려운 한자의 급수
const hardest = (text, byChar) => Math.min(...[...text].map(h => byChar[h].level))

// 자료에서 게임이 함께 쓰는 값들을 한 번 만들어 둔다.
export function gameData({ chars, words, idioms, antonyms }) {
  const byChar = Object.fromEntries(chars.map(item => [item.h, item]))
  const byEum = {}
  for (const item of chars) (byEum[item.eum] ??= []).push(item.h)
  return {
    chars, byChar, byEum, words,
    wordBy: Object.fromEntries(words.map(item => [item.w, item])),
    idioms: idioms.map(item => ({ ...item, level: hardest(item.w, byChar) })),
    antonyms: antonyms.map(item => ({ ...item, level: hardest(item.a + item.b, byChar) })),
    parts: [...new Set(chars.flatMap(item => item.parts ?? []))]
  }
}

// 고른 급수에서 그 게임에 쓸 수 있는 것
export function itemsOf(kind, levels, data) {
  const inLevels = item => levels.includes(item.level)
  if (kind === 'build') return data.chars.filter(item => inLevels(item) && (item.parts?.length ?? 0) >= 2)
  if (kind === 'chain') return data.words.filter(inLevels)
  if (kind === 'idiom') return data.idioms.filter(inLevels)
  if (kind === 'opposite') return data.antonyms.filter(inLevels)
  return data.chars.filter(inLevels)
}

// 정답 조각에 헷갈릴 조각을 더해 섞는다. 정답에 같은 조각이 둘이면 둘 다 넣는다.
function fillTray(answer, candidates, size, rng) {
  const tray = [...answer]
  for (const h of candidates) {
    if (tray.length >= size) break
    if (!tray.includes(h)) tray.push(h)
  }
  return shuffle(tray, rng)
}

// 그 글자와 헷갈리기 쉬운 글자: 모양이 닮은 글자와 음이 같은 글자
const nearOf = (h, data) => [...(data.byChar[h]?.similar ?? []), ...(data.byEum[data.byChar[h]?.eum] ?? [])]

// 글자 조립: 훈·음을 보고 부품을 모은다(차례는 따지지 않는다).
export function makeBuild(item, data, rng = Math.random) {
  const near = (item.similar ?? []).flatMap(h => data.byChar[h]?.parts ?? [])
  return {
    type: 'slot', key: item.h, ask: '조각을 모아 글자를 만들어요', title: readingOf(item),
    slots: item.parts.map(() => null), answer: [...item.parts], ordered: false,
    tray: fillTray(item.parts, [...shuffle(near, rng), ...shuffle(data.parts, rng)], TRAY, rng),
    reveal: { big: item.h, line: readingOf(item), text: item.structure }
  }
}

// 낱말 잇기: 뜻과 읽기를 보고 글자를 차례로 놓는다.
export function makeChain(word, data, rng = Math.random) {
  const chars = [...word.w]
  // 그 글자로 바꿔도 읽기가 같은 다른 낱말(또는 뜻이 같은 낱말)이 되면 답이 둘이 되므로 뺀다.
  const makesOther = h => chars.some((_, index) => {
    const other = chars.map((char, at) => (at === index ? h : char)).join('')
    return data.wordBy[other]?.r === word.r || word.syn?.includes(other)
  })
  const learned = data.chars.filter(item => item.level >= word.level).map(item => item.h)
  const candidates = [...shuffle(chars.flatMap(h => nearOf(h, data)), rng), ...shuffle(learned, rng)].filter(h => !chars.includes(h) && !makesOther(h))
  return {
    type: 'slot', key: word.w, ask: '뜻에 맞게 글자를 차례로 놓아요', title: word.m, sub: word.r, long: true,
    slots: chars.map(() => null), answer: chars, ordered: true,
    tray: fillTray(chars, candidates, chars.length <= 3 ? TRAY : 8, rng),
    reveal: { big: word.w, line: word.r, text: word.m }
  }
}

// 사자성어 빈칸: 네 글자 중 두 칸을 채운다.
export function makeIdiom(idiom, data, rng = Math.random) {
  const chars = [...idiom.w]
  const blanks = take([0, 1, 2, 3], 2, rng).sort()
  const answer = blanks.map(index => chars[index])
  const avoid = new Set([...chars, ...(idiom.syn ?? []).flatMap(w => [...w])])
  const learned = data.chars.filter(item => item.level >= idiom.level).map(item => item.h)
  const candidates = [...shuffle(answer.flatMap(h => nearOf(h, data)), rng), ...shuffle(learned, rng)].filter(h => !avoid.has(h))
  return {
    type: 'slot', key: idiom.w, ask: '빈칸에 들어갈 글자를 차례로 놓아요', title: idiom.m, sub: idiom.r, long: true,
    slots: chars.map((h, index) => (blanks.includes(index) ? null : h)), answer, ordered: true,
    tray: fillTray(answer, candidates, TRAY, rng),
    reveal: { big: idiom.w, line: idiom.r, text: idiom.m }
  }
}

// 닮은 글자 찾기: 닮은 글자로 가득한 판에서 훈·음에 맞는 글자 하나를 찾는다.
export function makeFind(item, data, rng = Math.random, size = 16) {
  const accepted = acceptedReadings(item)
  const differs = other => other.h !== item.h && ![...acceptedReadings(other)].some(text => accepted.has(text))
  let kinds = take((item.similar ?? []).map(h => data.byChar[h]).filter(other => other && differs(other)), 3, rng)
  if (!kinds.length) kinds = take(data.chars.filter(other => other.level === item.level && differs(other)), 2, rng)
  const cells = shuffle([item.h, ...Array.from({ length: size - 1 }, (_, index) => kinds[index % kinds.length].h)], rng)
  return { type: 'find', key: item.h, title: readingOf(item), cells, answer: cells.indexOf(item.h) }
}

// 짝 맞추기: 한자 카드와 훈·음 카드를 짝짓는다. 한 판 안에서 뜻·음이 겹치는 글자는 함께 내지 않는다.
export function makeMatch(chars, rng = Math.random, pairs = 6) {
  const chosen = []
  for (const item of shuffle(chars, rng)) {
    if (chosen.length === pairs) break
    const readings = acceptedReadings(item)
    if (chosen.some(other => [...acceptedReadings(other)].some(text => readings.has(text)))) continue
    chosen.push(item)
  }
  const cards = shuffle(chosen.flatMap(item => [{ h: item.h, side: 'h', label: item.h }, { h: item.h, side: 'm', label: readingOf(item) }]), rng)
  return { type: 'match', key: chosen.map(item => item.h).join(''), pairs: chosen.length, cards }
}

// 반대말 짝짓기: 왼쪽과 오른쪽을 반대 뜻끼리 잇는다. 한 판 안에서 짝이 둘로 보일 수 있는 것은 함께 내지 않는다.
export function makeOpposite(pairs, data, rng = Math.random, count = 5) {
  const linked = new Set(data.antonyms.flatMap(pair => [`${pair.a}|${pair.b}`, `${pair.b}|${pair.a}`]))
  const chosen = []
  const items = []
  for (const pair of shuffle(pairs, rng)) {
    if (chosen.length === count) break
    if ([pair.a, pair.b].some(text => items.includes(text))) continue
    if (items.some(text => linked.has(`${text}|${pair.a}`) || linked.has(`${text}|${pair.b}`))) continue
    chosen.push(pair)
    items.push(pair.a, pair.b)
  }
  const face = (text, reading) => ({ t: text, r: reading ?? readingOf(data.byChar[text]) })
  const sides = chosen.map(pair => {
    const both = [face(pair.a, pair.ar), face(pair.b, pair.br)]
    return rng() < 0.5 ? both : both.reverse()
  })
  const right = shuffle(sides.map(side => side[1]), rng)
  return {
    type: 'link', key: chosen.map(pair => pair.a + pair.b).join(' '), used: chosen,
    left: sides.map(side => side[0]), right, pair: sides.map(side => right.indexOf(side[1]))
  }
}

// 한 판의 문제들. 고른 급수에 쓸 것이 모자라면 빈 배열.
export function buildGame(kind, levels, data, rng = Math.random) {
  const list = itemsOf(kind, levels, data)
  if (list.length < MIN[kind]) return []
  if (kind === 'build') return take(list, ROUND, rng).map(item => makeBuild(item, data, rng))
  if (kind === 'chain') return take(list, ROUND, rng).map(item => makeChain(item, data, rng))
  if (kind === 'idiom') return take(list, ROUND, rng).map(item => makeIdiom(item, data, rng))
  if (kind === 'find') return take(list, ROUND, rng).map(item => makeFind(item, data, rng))
  if (kind === 'match') return [makeMatch(list, rng)]
  const first = makeOpposite(list, data, rng)
  const rest = list.filter(pair => !first.used.includes(pair))
  const second = rest.length >= MIN.opposite ? makeOpposite(rest, data, rng) : null
  return second && second.left.length >= MIN.opposite ? [first, second] : [first]
}

// 게임에서 맞히거나 틀린 것을 기록에 더한다. 완전암기 상태와 연속 횟수는 건드리지 않는다.
export function tally(progress, kind, key, correct) {
  const field = correct ? 'right' : 'wrong'
  if (kind === 'build' || kind === 'find') {
    const entry = { ...entryOf(progress, key) }
    entry[field]++
    progress.chars[key] = entry
  } else if (kind === 'chain') {
    progress.words ??= {}
    const entry = { right: 0, wrong: 0, ...progress.words[key] }
    entry[field]++
    progress.words[key] = entry
  }
}
