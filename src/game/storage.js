// 기록은 기기 안(localStorage)에만 저장한다. 형식이 바뀌면 VERSION을 올리고 migrate에 옮기는 법을 더한다.
export const KEY = 'modu-hanja'
export const VERSION = 1

// chars: 한자별 완전암기 기록, words: 한자어별 맞힘·틀림과 완전암기, days: 공부한 날, tests: 실전 테스트 기록
export const emptyProgress = () => ({ version: VERSION, chars: {}, words: {}, days: [], tests: [] })

export function migrate(data) {
  if (!data || typeof data !== 'object' || !Number.isInteger(data.version)) return emptyProgress()
  // 앱보다 새 형식(앱을 되돌린 경우 등)은 읽지 않고, 덮어쓰지 않도록 표시한다.
  if (data.version > VERSION) return { ...emptyProgress(), readOnly: true }
  const result = { ...emptyProgress(), ...data }
  // version 1이 첫 형식이다. 다음 형식이 생기면 여기서 단계별로 옮긴다: if (result.version === 1) { ...; result.version = 2 }
  result.version = VERSION
  return result
}

export function loadProgress(storage = globalThis.localStorage) {
  try {
    return migrate(JSON.parse(storage?.getItem(KEY) ?? 'null'))
  } catch {
    return emptyProgress()
  }
}

export function saveProgress(progress, storage = globalThis.localStorage) {
  if (progress.readOnly) return false
  try {
    storage?.setItem(KEY, JSON.stringify(progress))
    return true
  } catch {
    return false
  }
}

// 학습한 날(기기의 날짜). 연속 학습 일수에 쓴다.
export const dayKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export function recordDay(progress, date = new Date()) {
  const key = dayKey(date)
  if (!progress.days.includes(key)) progress.days = [...progress.days, key].sort().slice(-400)
}

// 오늘(또는 어제)까지 하루도 빠지지 않고 학습한 날 수. 오늘 아직 안 했어도 어제까지 이어졌으면 끊기지 않은 것으로 본다.
export function currentStreak(days, today = new Date()) {
  const set = new Set(days)
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (!set.has(dayKey(day))) day.setDate(day.getDate() - 1)
  let streak = 0
  while (set.has(dayKey(day))) {
    streak++
    day.setDate(day.getDate() - 1)
  }
  return streak
}
