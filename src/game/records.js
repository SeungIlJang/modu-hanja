// 기록 화면에 보여 줄 값. 순수 함수라 테스트에서 그대로 쓴다.

// 틀린 정도: 틀린 횟수에서 맞힌 횟수의 절반을 뺀 값. 한 번도 안 틀렸으면 목록에 넣지 않는다.
const weakness = entry => entry.wrong - entry.right / 2

// 자주 틀리는 한자: [{ h, right, wrong, mastered }] 많이 틀린 차례(같으면 틀린 횟수가 많은 것 먼저)
export function weakChars(progress, limit = 12) {
  return Object.entries(progress.chars ?? {})
    .filter(([, entry]) => entry.wrong > 0 && weakness(entry) > 0)
    .map(([h, entry]) => ({ h, right: entry.right, wrong: entry.wrong, mastered: Boolean(entry.mastered) }))
    .sort((a, b) => weakness(b) - weakness(a) || b.wrong - a.wrong || a.h.localeCompare(b.h))
    .slice(0, limit)
}

// 자주 틀리는 한자어: 자료에 있는 낱말만(자료에서 빠진 낱말의 옛 기록은 보이지 않는다)
export function weakWords(progress, wordBy, limit = 10) {
  return Object.entries(progress.words ?? {})
    .filter(([w, entry]) => wordBy[w] && entry.wrong > 0 && weakness(entry) > 0)
    .map(([w, entry]) => ({ ...wordBy[w], right: entry.right, wrong: entry.wrong }))
    .sort((a, b) => weakness(b) - weakness(a) || b.wrong - a.wrong || a.w.localeCompare(b.w))
    .slice(0, limit)
}

// 급수별 실전 기록 요약. 판정하지 않은 시험(pass === null)은 합격 횟수에 넣지 않는다.
export function examSummary(tests, levels) {
  return levels.map(level => {
    const list = (tests ?? []).filter(test => test.level === level)
    const percent = test => Math.round(test.score / test.max * 100)
    return {
      level,
      count: list.length,
      passed: list.filter(test => test.pass === true).length,
      best: list.length ? Math.max(...list.map(percent)) : null,
      last: list.length ? list.at(-1) : null
    }
  }).filter(item => item.count > 0)
}

// 오늘을 끝으로 한 최근 n일 동안 공부한 날 표시: [{ key, studied }] (오래된 날부터)
export function recentDays(days, n, today = new Date(), keyOf) {
  const set = new Set(days)
  return Array.from({ length: n }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (n - 1 - index))
    const key = keyOf(date)
    return { key, day: date.getDate(), studied: set.has(key) }
  })
}
