import { CapacitorUpdater as updater } from '@capgo/capacitor-updater'
import { router } from '../router.js'
import { current } from '../stores/exam.js'
import { update } from '../stores/update.js'
import { updateDecision } from '../game/liveUpdate.js'

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
// 바로 바꿔도 되는 때: 탭 첫 화면(놀이·완전암기·실전·기록)에 있고 풀고 있는 시험이 없을 때.
// 놀이 한 판, 결과 화면(기억에만 있음), 시험 중에는 다음에 앱을 열 때 바꾼다.
const IDLE_PATHS = new Set(['/', '/mastery', '/exam', '/records'])
const idle = () => IDLE_PATHS.has(router.currentRoute.value.path) && !current.exam
const readLatest = () => fetch(`${__SITE_URL__}ota/latest.json`, { cache: 'no-store' })
  .then(response => (response.ok ? response.json() : null)).catch(() => null)

// 스토어 앱 안에서만 돈다. 네이티브 쪽은 @capgo/capacitor-updater(autoUpdate 끔).
// 결과는 모두 update 상태에 남긴다. 실패해도 앱은 지금 번들로 계속 돈다.
export async function startLiveUpdate(own) {
  try {
    // 실행할 때마다 가장 먼저 알린다. 안 하면 플러그인이 새 번들을 고장 난 것으로 보고 되돌린다.
    await updater.notifyAppReady()
    update.status = 'checking'
    updater.current().then(info => { update.native = info?.native ?? null }).catch(() => {})
    const latest = await readLatest()
    const decision = updateDecision(own, latest)
    if (!decision.update) {
      update.status = decision.reason === 'same' ? 'current' : 'blocked'
      update.error = decision.reason === 'same' ? '' : decision.reason
      return
    }
    update.next = latest.version
    update.status = 'downloading'
    const listener = await updater.addListener('download', event => { update.percent = event?.percent ?? null })
    // 플러그인이 압축 파일을 이 SHA-256 값으로 검증한 뒤 푼다
    const bundle = await updater.download({ url: latest.url, version: latest.version, checksum: latest.checksum })
    listener?.remove?.()
    if (idle()) {
      update.status = 'applying'
      await wait(1200)
      // set()은 번들을 바꾸고 앱을 다시 읽는다. 그 뒤 코드는 돌지 않는다.
      if (idle()) return await updater.set({ id: bundle.id })
    }
    await updater.next({ id: bundle.id })
    update.status = 'ready'
  } catch (error) {
    update.status = 'failed'
    update.error = String(error?.message ?? error).slice(0, 140)
  }
}
