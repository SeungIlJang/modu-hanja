// 완전암기 규칙.
// - 한 방향(한자→뜻과 음, 뜻과 음→한자)에서 연속으로 3번 맞히면 그 방향을 채운다. 틀리면 그 방향을 처음부터 다시 센다.
// - 두 방향을 모두 채우면 완전암기로 옮기고 문제에 내지 않는다.
// - 복습에서 틀리면 완전암기에서 빼고 두 방향 모두 처음부터 센다.
// - 이미 아는 한자는 놀이 중에 도장 단추로 바로 완전암기로 보낼 수 있다(횟수를 세지 않는다).
// - 실전 테스트의 답은 여기로 오지 않는다(실전은 기록만 따로 남긴다).
export const NEED = 3
export const DIRS = ['h2m', 'm2h']

export const entryOf = (progress, h) => progress.chars[h] ?? { h2m: 0, m2h: 0, mastered: false, right: 0, wrong: 0 }
export const isMastered = (progress, h) => Boolean(progress.chars[h]?.mastered)
export const dirDone = (progress, h, dir) => entryOf(progress, h)[dir] >= NEED

// 결과: 'mastered'(이번에 완전암기로 감) | 'returned'(복습에서 틀려 돌아옴) | null
export function recordAnswer(progress, h, dir, correct, now = Date.now()) {
  const entry = { ...entryOf(progress, h) }
  let outcome = null
  if (correct) entry.right++
  else entry.wrong++
  if (entry.mastered) {
    if (!correct) {
      Object.assign(entry, { mastered: false, h2m: 0, m2h: 0, masteredAt: undefined })
      outcome = 'returned'
    }
    entry.reviewedAt = now
  } else {
    entry[dir] = correct ? entry[dir] + 1 : 0
    if (DIRS.every(name => entry[name] >= NEED)) {
      entry.mastered = true
      entry.masteredAt = now
      outcome = 'mastered'
    }
  }
  progress.chars[h] = entry
  return outcome
}

// 횟수를 채우지 않고 바로 완전암기로 보낸다. 되돌리는 함수를 돌려준다. 맞힘·틀림 수는 건드리지 않는다.
export function masterNow(progress, h, now = Date.now()) {
  const before = progress.chars[h] && { ...progress.chars[h] }
  progress.chars[h] = { ...entryOf(progress, h), h2m: NEED, m2h: NEED, mastered: true, masteredAt: now }
  return () => {
    if (before) progress.chars[h] = before
    else delete progress.chars[h]
  }
}

// 사용자가 직접 완전암기에서 꺼내 다시 연습한다.
export function unmaster(progress, h) {
  const entry = entryOf(progress, h)
  progress.chars[h] = { ...entry, mastered: false, h2m: 0, m2h: 0, masteredAt: undefined }
}
