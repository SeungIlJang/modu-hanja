import { reactive, watch } from 'vue'
import { emptyProgress, loadProgress, saveProgress } from '../game/storage.js'

// 학습 기록. 바뀔 때마다 기기에 저장한다.
export const progress = reactive(loadProgress())

let timer = null
watch(progress, () => {
  clearTimeout(timer)
  timer = setTimeout(() => saveProgress(progress), 200)
}, { deep: true })

// 앱이 백그라운드로 갈 때 바로 저장한다.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveProgress(progress)
})

// 설정의 "기록 지우기". kind: 'tests'(실전 기록만) | 'all'(모든 학습 기록). 지운 뒤 바로 저장한다.
export function clearProgress(kind) {
  if (kind === 'tests') progress.tests = []
  else {
    for (const key of Object.keys(progress)) delete progress[key]
    Object.assign(progress, emptyProgress())
  }
  saveProgress(progress)
}
