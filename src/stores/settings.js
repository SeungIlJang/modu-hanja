import { reactive, watch } from 'vue'

// 화면 설정. 학습 기록(progress)과 따로 저장한다.
const KEY = 'modu-hanja-settings'
const DEFAULTS = {
  version: 1,
  theme: 'system',   // 'system' | 'light' | 'dark'
  size: 'normal',    // 'normal' | 'large' | 'xlarge'
  sound: true,
  motion: true,
  // 한자 놀이에서 마지막으로 고른 것
  hanja: { levels: [9], direction: 'mix', count: 20 },
  // 어휘 놀이에서 마지막으로 고른 것
  words: { levels: [9], type: 'mix', count: 20 },
  // 게임에서 마지막으로 고른 급수
  games: { levels: [8] }
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return saved?.version === 1 ? { ...DEFAULTS, ...saved, hanja: { ...DEFAULTS.hanja, ...saved.hanja }, words: { ...DEFAULTS.words, ...saved.words }, games: { ...DEFAULTS.games, ...saved.games } } : structuredClone(DEFAULTS)
  } catch {
    return structuredClone(DEFAULTS)
  }
}

export const settings = reactive(load())

const dark = window.matchMedia?.('(prefers-color-scheme: dark)')
export function applySettings() {
  const root = document.documentElement
  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && dark?.matches)
  root.dataset.theme = isDark ? 'dark' : 'light'
  root.dataset.size = settings.size
  root.dataset.motion = settings.motion ? 'on' : 'off'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#1C1916' : '#F7F1E6')
}

dark?.addEventListener?.('change', applySettings)
watch(settings, () => {
  applySettings()
  try { localStorage.setItem(KEY, JSON.stringify(settings)) } catch { /* 저장 공간이 없으면 이번 실행에만 적용 */ }
}, { deep: true })
