// 스토어 앱의 라이브 업데이트(화면 번들 바꾸기) 판단과 안내 문구. 순수 함수라 테스트에서 그대로 쓴다.
// own: 지금 돌고 있는 번들의 ota-version.json, latest: 사이트의 ota/latest.json

export function updateDecision(own, latest) {
  if (!own?.version) return { update: false, reason: 'no-own' }
  if (!latest?.version || !latest.url) return { update: false, reason: 'no-latest' }
  // 플러그인이 검증 값 없는 번들은 받지 않는다
  if (!latest.checksum) return { update: false, reason: 'no-checksum' }
  // 다른 앱 껍데기(네이티브 기능 묶음)용으로 만든 번들은 이 앱에 없는 기능을 부를 수 있다
  if (own.nativeApi !== latest.nativeApi) return { update: false, reason: 'native-mismatch' }
  if (own.version === latest.version) return { update: false, reason: 'same' }
  return { update: true, reason: 'newer' }
}

// 놀이 탭 위쪽에 잠깐 보여 줄 안내. 빈 문자열이면 보여 주지 않는다.
export function updateMessage({ status, percent }) {
  if (status === 'downloading') {
    const known = Number.isFinite(percent) && percent >= 0 && percent <= 100
    return known ? `업데이트 중입니다… ${Math.round(percent)}%` : '업데이트 중입니다…'
  }
  if (status === 'applying') return '업데이트 중입니다. 곧 새 화면으로 바뀌어요.'
  if (status === 'ready') return '업데이트를 받았어요. 다음에 앱을 열 때 바뀌어요.'
  return ''
}

// 안내 아래에 보여 줄 버전: 지금 화면 → 받는 화면. 버전은 앞 8자만 보인다.
export function updateVersions({ version, next }) {
  const short = text => (text ? String(text).slice(0, 8) : '')
  if (!version && !next) return ''
  if (!next) return `지금 버전 ${short(version)}`
  if (!version) return `새 버전 ${short(next)}`
  return `지금 버전 ${short(version)} → 새 버전 ${short(next)}`
}

// 설정 화면의 버전 줄: 번들 버전, 만든 날, 앱 버전
export function versionLabel({ version, built, native }) {
  if (!version) return ''
  const parts = [`화면 ${version.slice(0, 8)}`]
  const date = built ? new Date(built) : null
  if (date && !Number.isNaN(date.getTime())) parts.push(`${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()}. 만듦`)
  if (native) parts.push(`앱 ${native}`)
  return parts.join(' · ')
}

// 업데이트가 어디까지 왔는지. 안 된 이유도 말로 남긴다(조용히 실패하면 원인을 찾을 수 없다).
const BLOCKED = {
  'no-own': '이 번들에 버전 파일이 없어 확인할 수 없어요',
  'no-latest': '최신 버전 정보를 받지 못했어요(인터넷 연결 확인)',
  'no-checksum': '올라온 버전에 검증 값이 없어요',
  'native-mismatch': '새 버전은 스토어에서 앱을 업데이트해야 받을 수 있어요'
}
export function updateNote({ status, error }) {
  if (status === 'checking') return '업데이트 확인 중…'
  if (status === 'current') return '최신 버전이에요'
  if (status === 'downloading') return '새 버전 받는 중'
  if (status === 'applying') return '새 버전으로 바꾸는 중'
  if (status === 'ready') return '다음에 열 때 새 버전으로 바뀌어요'
  if (status === 'blocked') return BLOCKED[error] ?? '업데이트를 확인할 수 없어요'
  if (status === 'failed') return error ? `업데이트 실패: ${error}` : '업데이트 실패'
  return ''
}

// 스토어 앱(Capacitor 앱 껍데기) 안인지. @capacitor/core를 읽기 전에 판단해야 해서 껍데기가 넣어 두는 연결 객체를 본다.
export function isStoreApp(win) {
  return Boolean(win?.androidBridge || win?.webkit?.messageHandlers?.bridge || win?.Capacitor?.isNativePlatform?.())
}
