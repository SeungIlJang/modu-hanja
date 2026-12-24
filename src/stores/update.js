import { reactive } from 'vue'

// 지금 돌고 있는 번들과 스토어 앱의 라이브 업데이트 상태. 설정 화면과 놀이 탭이 보여 준다.
// status: 'idle'(웹, 또는 시작 전) | 'checking' | 'current' | 'downloading' | 'applying' | 'ready'
//         | 'blocked'(업데이트할 수 없음, error에 이유 코드) | 'failed'(error에 메시지)
export const update = reactive({ status: 'idle', percent: null, version: null, next: null, built: null, native: null, error: '' })

// version: 지금 돌고 있는 화면 버전, next: 받고 있는(받아 둔) 새 버전

// 번들 안의 버전 파일을 읽는다. 배포용 빌드(웹·앱)에는 늘 있다.
export async function loadVersion() {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}ota-version.json`, { cache: 'no-store' })
    if (!response.ok) return null
    const own = await response.json()
    update.version = own.version ?? null
    update.built = own.built ?? null
    return own
  } catch {
    return null
  }
}
