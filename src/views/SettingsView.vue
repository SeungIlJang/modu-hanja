<script setup>
import { computed, ref } from 'vue'
import { ChevronRight } from 'lucide-vue-next'
import BackHeader from '../components/BackHeader.vue'
import UnofficialNote from '../components/UnofficialNote.vue'
import { settings } from '../stores/settings.js'
import { clearProgress, progress } from '../stores/progress.js'
import { abandonExam, current } from '../stores/exam.js'
import { update } from '../stores/update.js'
import { updateNote, versionLabel } from '../game/liveUpdate.js'

// 기록 지우기: 무엇을 지울지 고른 뒤 한 번 더 확인한다
const clearing = ref(null)   // null | 'tests' | 'all'
const cleared = ref('')
const CLEAR = {
  tests: { label: '실전 기록만 지우기', ask: '지난 실전 테스트 기록과 점수를 모두 지울까요? 완전암기와 놀이 기록은 남아요.', done: '실전 기록을 지웠어요.' },
  all: { label: '모든 기록 지우기', ask: '완전암기, 자주 틀리는 한자, 공부한 날, 실전 기록을 모두 지울까요? 풀고 있던 시험도 없어져요. 되돌릴 수 없어요.', done: '모든 기록을 지웠어요.' }
}
function confirmClear() {
  clearProgress(clearing.value)
  if (clearing.value === 'all' && current.exam) abandonExam()
  cleared.value = CLEAR[clearing.value].done
  clearing.value = null
}
const counts = computed(() => ({ chars: Object.keys(progress.chars ?? {}).length, tests: (progress.tests ?? []).length, days: (progress.days ?? []).length }))
const version = computed(() => versionLabel(update))
const note = computed(() => updateNote(update))

const THEMES = [{ key: 'system', label: '기기 설정' }, { key: 'light', label: '밝게' }, { key: 'dark', label: '어둡게' }]
const SIZES = [{ key: 'normal', label: '보통' }, { key: 'large', label: '크게' }, { key: 'xlarge', label: '더 크게' }]
</script>

<template>
  <main class="page page--full">
    <BackHeader title="설정" />

    <section class="block">
      <h2 id="theme">화면 모드</h2>
      <div class="row" role="radiogroup" aria-labelledby="theme">
        <button v-for="item in THEMES" :key="item.key" type="button" role="radio" class="chip"
          :aria-checked="settings.theme === item.key" @click="settings.theme = item.key">{{ item.label }}</button>
      </div>
    </section>

    <section class="block">
      <h2 id="size">글자 크기</h2>
      <div class="row" role="radiogroup" aria-labelledby="size">
        <button v-for="item in SIZES" :key="item.key" type="button" role="radio" class="chip"
          :aria-checked="settings.size === item.key" @click="settings.size = item.key">{{ item.label }}</button>
      </div>
    </section>

    <section class="block">
      <label class="switch card">
        <span>효과음</span>
        <input v-model="settings.sound" type="checkbox" role="switch" />
      </label>
      <label class="switch card">
        <span>움직임 효과</span>
        <input v-model="settings.motion" type="checkbox" role="switch" />
      </label>
    </section>

    <section class="block">
      <h2>기록 지우기</h2>
      <p class="small muted">지금 기록: 공부한 한자 {{ counts.chars }}자 · 공부한 날 {{ counts.days }}일 · 실전 {{ counts.tests }}번</p>
      <template v-if="!clearing">
        <button v-for="(item, key) in CLEAR" :key="key" type="button" class="btn btn--block" :class="{ danger: key === 'all' }" @click="clearing = key; cleared = ''">{{ item.label }}</button>
      </template>
      <div v-else class="card confirm" role="alertdialog" aria-labelledby="clear-ask">
        <p id="clear-ask">{{ CLEAR[clearing].ask }}</p>
        <div class="confirm-actions">
          <button type="button" class="btn" @click="clearing = null">그대로 두기</button>
          <button type="button" class="btn btn--primary danger-fill" @click="confirmClear">지우기</button>
        </div>
      </div>
      <p v-if="cleared" class="small" role="status">{{ cleared }}</p>
    </section>

    <section class="block">
      <h2>앱 정보</h2>
      <RouterLink to="/settings/about" class="card link-row">안내(비공식 앱, 개인 정보)<ChevronRight :size="22" aria-hidden="true" /></RouterLink>
      <RouterLink to="/settings/licenses" class="card link-row">출처·라이선스<ChevronRight :size="22" aria-hidden="true" /></RouterLink>
      <p v-if="version" class="small muted version">{{ version }}<template v-if="note"> · {{ note }}</template></p>
    </section>

    <UnofficialNote />
  </main>
</template>

<style scoped>
.block { display:flex; flex-direction:column; gap:var(--space-2); }
.row { display:grid; grid-template-columns:repeat(3, 1fr); gap:var(--space-2); }
.switch { display:flex; align-items:center; justify-content:space-between; min-height:var(--touch); padding:var(--space-2) var(--space-4); box-shadow:none; cursor:pointer; }
.switch input { width:28px; height:28px; accent-color:var(--accent); }
.confirm { display:flex; flex-direction:column; gap:var(--space-3); box-shadow:none; border-color:var(--no); }
.confirm p { margin:0; }
.confirm-actions { display:grid; grid-template-columns:1fr 1fr; gap:var(--space-2); }
.danger { color:var(--no); }
.danger-fill { background:var(--no); border-color:var(--no); }
.link-row { display:flex; align-items:center; justify-content:space-between; min-height:var(--touch); padding:var(--space-2) var(--space-4); color:inherit; text-decoration:none; box-shadow:none; }
.version { overflow-wrap:anywhere; }
</style>
