// 한자어 문제 하나를 만든다. 순수 함수라 테스트에서 그대로 쓴다.
// type: 'w2r' 한자어 → 읽기 / 'w2m' 한자어 → 뜻 / 'm2w' 뜻 → 한자어 / 'r2w' 읽기 → 한자어(실전용)
import { shuffle, OPTION_COUNT } from './quiz.js'
import { dueum } from './dueum.js'

export const WORD_TYPES = ['w2r', 'w2m', 'm2w']

const labelOf = (type, word) => (type === 'w2r' ? word.r : type === 'w2m' ? word.m : word.w)
const promptOf = (type, word) => (type === 'm2w' ? word.m : type === 'r2w' ? word.r : word.w)

// 오답 후보: 글자를 함께 쓰는 낱말(헷갈리기 쉬움) → 같은 길이 → 나머지. 모두 pool 안에서.
// 길이가 다른 보기는 글자 수만 보고도 답을 거를 수 있으므로 같은 길이를 먼저 쓴다.
function candidates(word, pool, rng) {
  const chars = new Set(word.w)
  const sameLength = shuffle(pool.filter(item => item.w.length === word.w.length), rng)
  const sharing = sameLength.filter(item => item.w !== word.w && [...item.w].some(char => chars.has(char)))
  return [...sharing.slice(0, 3), ...sameLength, ...shuffle(pool, rng)]
}

// 정답이 둘이 되지 않도록 보기에서 빼야 하는 낱말인지
function conflicts(type, word, other) {
  if (other.w === word.w) return true
  if (word.syn?.includes(other.w) || other.syn?.includes(word.w)) return true
  // 읽기가 같은 낱말(고대 高大/古代)은 읽기를 묻거나 읽기로 찾는 문제에서 함께 낼 수 없다
  if ((type === 'w2r' || type === 'r2w') && other.r === word.r) return true
  return false
}

export function makeWordQuestion(word, type, pool, rng = Math.random) {
  const chosen = [word]
  const labels = new Set([labelOf(type, word)])
  for (const other of candidates(word, pool, rng)) {
    if (chosen.length === OPTION_COUNT) break
    if (chosen.some(item => item.w === other.w) || conflicts(type, word, other)) continue
    // 보기 서로 간에도 정답 후보가 겹치지 않게(뜻이 같은 낱말 둘이 오답으로 함께 나오는 것은 괜찮다)
    const label = labelOf(type, other)
    if (labels.has(label)) continue
    labels.add(label)
    chosen.push(other)
  }
  if (chosen.length < OPTION_COUNT) throw new Error(`${word.w}의 보기를 다섯 개 만들 수 없습니다`)
  const options = shuffle(chosen, rng).map(item => ({ w: item.w, label: labelOf(type, item) }))
  return { w: word.w, type, prompt: promptOf(type, word), options, answer: options.findIndex(option => option.w === word.w) }
}

// 한 판에 낼 낱말: 아직 안 풀어 본 낱말과 자주 틀린 낱말을 앞에 둔다.
export function buildWordRound({ words, type, count, progress, rng = Math.random }) {
  const score = item => {
    const entry = progress.words?.[item.w]
    if (!entry) return rng()                      // 처음 보는 낱말: 0~1
    return 1 + entry.right - entry.wrong * 2 + rng()
  }
  const picked = words
    .map(item => ({ item, key: score(item) }))
    .sort((a, b) => a.key - b.key)
    .slice(0, count)
    .map(({ item }) => ({ w: item.w, type: type === 'mix' ? WORD_TYPES[Math.floor(rng() * WORD_TYPES.length)] : type }))
  return shuffle(picked, rng)
}

export function recordWord(progress, w, correct) {
  progress.words ??= {}
  const entry = { right: 0, wrong: 0, ...progress.words[w] }
  if (correct) entry.right++
  else entry.wrong++
  progress.words[w] = entry
}

// 낱말 속 글자마다 그 낱말에서의 훈·음. 例: 音樂 → 樂 '노래 악', 老人 → 老 '늙을 로'(note 'dueum', 여기서는 '노')
// note: 'dueum'(두음법칙 등으로 바뀐 소리) | 'irregular'(규칙 밖 읽기, 例: 十月 시월)
export function readCharsInWord(word, byChar, sounds) {
  const syllables = [...word.r]
  return [...word.w].map((h, index) => {
    const item = byChar[h]
    const said = syllables[index]
    const base = { h, hun: item.hun, eum: item.eum, said }
    if (said === item.eum) return base
    const other = item.other?.find(text => text.endsWith(` ${said}`))
    if (other) return { ...base, hun: other.slice(0, -2), eum: said }
    const sound = sounds[h]?.find(entry => entry.eum === said)
    if (sound) return { ...base, hun: sound.hun, eum: said }
    if (dueum(item.eum) === said) return { ...base, note: 'dueum' }
    return { ...base, note: 'irregular' }
  })
}
