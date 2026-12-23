import { createRouter, createWebHashHistory } from 'vue-router'
import PlayView from './views/PlayView.vue'

// 앱(Capacitor)과 GitHub Pages 모두에서 새로고침해도 깨지지 않도록 해시 주소를 쓴다.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: PlayView, meta: { tab: 'play' } },
    { path: '/hanja', component: () => import('./views/HanjaSetupView.vue'), meta: { tab: 'play' } },
    { path: '/hanja/game', component: () => import('./views/HanjaGameView.vue'), meta: { tab: false } },
    { path: '/hanja/result', component: () => import('./views/HanjaResultView.vue'), meta: { tab: 'play' } },
    { path: '/words', component: () => import('./views/WordSetupView.vue'), meta: { tab: 'play' } },
    { path: '/words/game', component: () => import('./views/WordGameView.vue'), meta: { tab: false } },
    { path: '/words/result', component: () => import('./views/WordResultView.vue'), meta: { tab: 'play' } },
    { path: '/games/:kind', component: () => import('./views/GameSetupView.vue'), meta: { tab: 'play' } },
    { path: '/games/:kind/play', component: () => import('./views/GamePlayView.vue'), meta: { tab: false } },
    { path: '/mastery', component: () => import('./views/MasteryView.vue'), meta: { tab: 'mastery' } },
    { path: '/exam', component: () => import('./views/ExamView.vue'), meta: { tab: 'exam' } },
    { path: '/exam/run', component: () => import('./views/ExamRunView.vue'), meta: { tab: false } },
    { path: '/exam/result/:id', component: () => import('./views/ExamResultView.vue'), meta: { tab: 'exam' } },
    { path: '/records', component: () => import('./views/RecordsView.vue'), meta: { tab: 'records' } },
    { path: '/settings', component: () => import('./views/SettingsView.vue'), meta: { tab: false, back: true } },
    { path: '/settings/about', component: () => import('./views/AboutView.vue'), meta: { tab: false, back: true } },
    { path: '/settings/licenses', component: () => import('./views/LicensesView.vue'), meta: { tab: false, back: true } },
    { path: '/:rest(.*)*', redirect: '/' }
  ],
  scrollBehavior: () => ({ top: 0 })
})
