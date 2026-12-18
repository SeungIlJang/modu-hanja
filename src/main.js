import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router.js'
import { applySettings } from './stores/settings.js'
import { loadVersion } from './stores/update.js'
import { isStoreApp } from './game/liveUpdate.js'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/app.css'
import './styles/game.css'

applySettings()
// 지금 번들의 버전(설정 화면에 보여 줌). 스토어 앱은 실행할 때마다 새 번들이 있는지 확인한다.
const version = loadVersion()
if (isStoreApp(window)) {
  Promise.all([import('./services/liveUpdate.js'), version]).then(([{ startLiveUpdate }, own]) => startLiveUpdate(own)).catch(() => {})
}
createApp(App).use(router).mount('#app')
