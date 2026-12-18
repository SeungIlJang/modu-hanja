// 한자 문제 하나를 만든다. 순수 함수라 테스트에서 그대로 쓴다.
// dir: 'h2m' 한자를 보고 뜻과 음 고르기 / 'm2h' 뜻과 음을 보고 한자 고르기
export const OPTION_COUNT = 5

export const readingOf = item => `${item.hun} ${item.eum}`

// 정답으로 인정하는 뜻·음. 대표 훈음, 9급 지침서의 다른 훈, 다른 음(성 김, 다시 부 등).
export function acceptedReadings(item) {
  const set = new Set([readingOf(item)])
  for (const hun of item.altHun ?? []) set.add(`${hun} ${item.eum}`)
  for (const other of item.other ?? []) set.add(other)
  return set
}

export function shuffle(list, rng = Math.random) {
  const copy = [...list]
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(rng() * (index + 1))
    ;[copy[index], copy[other]] = [copy[other], copy[index]]
  }
  return copy
}

// 오답 보기 후보: 모양이 비슷한 한자 → 음이 같은 한자 → 같은 급수 한자 → 나머지. 모두 고른 급수(pool) 안에서만.
function candidates(item, pool, rng) {
  const inPool = new Map(pool.map(entry => [entry.h, entry]))
  const similar = shuffle((item.similar ?? []).map(char => inPool.get(char)).filter(Boolean), rng)
  const sameEum = shuffle(pool.filter(entry => entry.eum === item.eum && entry.h !== item.h), rng)
  const sameLevel = shuffle(pool.filter(entry => entry.level === item.level), rng)
  const rest = shuffle(pool, rng)
  return [...similar.slice(0, 2), ...sameEum.slice(0, 2), ...similar.slice(2), ...sameLevel, ...rest]
}

export function makeQuestion(item, dir, pool, rng = Math.random) {
  const accepted = acceptedReadings(item)
  const chosen = [item]
  const labels = new Set([dir === 'h2m' ? readingOf(item) : item.h])
  for (const entry of candidates(item, pool, rng)) {
    if (chosen.length === OPTION_COUNT) break
    if (chosen.some(picked => picked.h === entry.h)) continue
    const entryReadings = acceptedReadings(entry)
    // 정답이 하나뿐이어야 한다: 오답의 뜻·음이 정답으로 인정되는 뜻·음과 겹치면 안 된다(양쪽 방향 모두).
    if ([...entryReadings].some(text => accepted.has(text))) continue
    const label = dir === 'h2m' ? readingOf(entry) : entry.h
    if (labels.has(label)) continue
    labels.add(label)
    chosen.push(entry)
  }
  if (chosen.length < OPTION_COUNT) throw new Error(`${item.h}의 보기를 다섯 개 만들 수 없습니다`)
  const options = shuffle(chosen, rng).map(entry => ({ h: entry.h, label: dir === 'h2m' ? readingOf(entry) : entry.h }))
  return {
    h: item.h,
    dir,
    prompt: dir === 'h2m' ? item.h : readingOf(item),
    options,
    answer: options.findIndex(option => option.h === item.h)
  }
}
