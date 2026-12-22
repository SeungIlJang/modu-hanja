<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { Minus, Plus } from 'lucide-vue-next'
import BackHeader from '../components/BackHeader.vue'
import { LEVELS } from '../data/index.js'
import { wordsOfLevels } from '../data/words.js'
import { COUNTS } from '../game/round.js'
import { isWordMastered, unmasterWord, wordRoundPlan } from '../game/vocab.js'
import { progress } from '../stores/progress.js'
import { settings } from '../stores/settings.js'
import { startWordRound } from '../stores/wordRound.js'

const router = useRouter()
const pick = settings.words

const TYPES = [
  { key: 'w2r', label: '읽기 고르기', hint: '한자어를 어떻게 읽을까' },
  { key: 'w2m', label: '뜻 고르기', hint: '한자어의 뜻은 무엇일까' },
  { key: 'm2w', label: '뜻에 맞는 한자어', hint: '뜻을 보고 한자어 찾기' },
  { key: 'mix', label: '섞어서', hint: '세 가지를 섞어서' }
]

const levelInfo = computed(() => LEVELS.map(level => {
  const words = wordsOfLevels([level])
  return { level, total: words.length, mastered: words.filter(item => isWordMastered(progress, item.w)).length }
}))
const plan = computed(() => wordRoundPlan(wordsOfLevels(pick.levels), pick.count, progress))
const size = computed(() => plan.value.fresh + plan.value.review)
const masteredWords = computed(() => wordsOfLevels(pick.levels).filter(item => isWordMastered(progress, item.w)))

function toggleLevel(level) {
  const set = new Set(pick.levels)
  if (set.has(level)) { if (set.size > 1) set.delete(level) }
  else set.add(level)
  pick.levels = LEVELS.filter(item => set.has(item))
}

const step = delta => {
  const index = COUNTS.indexOf(pick.count) + delta
  if (index >= 0 && index < COUNTS.length) pick.count = COUNTS[index]
}

function start() {
  if (startWordRound({ levels: [...pick.levels], type: pick.type, count: pick.count })) router.push('/words/game')
}
</script>

<template>
  <main class="page">
    <BackHeader title="어휘 놀이" />

    <section class="block">
      <h2 id="level-title">급수 <span class="muted small">여러 개 고를 수 있어요</span></h2>
      <div class="levels" role="group" aria-labelledby="level-title">
        <button v-for="info in levelInfo" :key="info.level" class="chip level" type="button"
          :aria-pressed="pick.levels.includes(info.level)" @click="toggleLevel(info.level)">
          <span class="level-name">{{ info.level }}급</span>
          <span class="small muted">{{ info.mastered }}/{{ info.total }}</span>
        </button>
      </div>
      <p class="small muted">그 급수에서 새로 배우는 한자가 들어간 낱말이에요.</p>
    </section>

    <section class="block">
      <h2 id="type-title">놀이 방법</h2>
      <div class="dirs" role="radiogroup" aria-labelledby="type-title">
        <button v-for="item in TYPES" :key="item.key" class="chip dir" type="button" role="radio"
          :aria-checked="pick.type === item.key" @click="pick.type = item.key">
          <span>{{ item.label }}</span>
          <span class="small muted">{{ item.hint }}</span>
        </button>
      </div>
    </section>

    <section class="block">
      <h2 id="count-title">문제 수</h2>
      <div class="stepper card" aria-labelledby="count-title">
        <button class="icon-btn" type="button" aria-label="10문제 줄이기" :disabled="pick.count === COUNTS[0]" @click="step(-1)">
          <Minus :size="24" aria-hidden="true" />
        </button>
        <output aria-live="polite"><strong>{{ pick.count }}</strong>문제</output>
        <button class="icon-btn" type="button" aria-label="10문제 늘리기" :disabled="pick.count === COUNTS.at(-1)" @click="step(1)">
          <Plus :size="24" aria-hidden="true" />
        </button>
      </div>
    </section>

    <p v-if="!plan.learning" class="notice small">고른 급수의 낱말을 모두 완전암기했어요! 이번 판은 복습 {{ size }}문제예요.</p>
    <p v-else-if="size < pick.count" class="notice small">아직 못 외운 낱말이 {{ plan.learning }}개 남아서 이번 판은 {{ size }}문제예요.</p>
    <p v-else class="small muted center">처음 보는 낱말과 자주 틀린 낱말이 먼저 나와요</p>
    <button class="btn btn--primary btn--block start" type="button" @click="start">시작하기</button>

    <details v-if="masteredWords.length" class="card mastered">
      <summary>완전암기한 낱말 {{ masteredWords.length }}개</summary>
      <ul>
        <li v-for="item in masteredWords" :key="item.w">
          <span class="hanja word">{{ item.w }}</span>
          <span class="read">{{ item.r }}</span>
          <button class="btn small" type="button" :aria-label="`${item.r} 완전암기에서 꺼내기`" @click="unmasterWord(progress, item.w)">꺼내기</button>
        </li>
      </ul>
    </details>
  </main>
</template>

<style scoped>
.block { display:flex; flex-direction:column; gap:var(--space-3); }
.levels { display:grid; grid-template-columns:repeat(5, 1fr); gap:var(--space-2); }
.level { display:flex; flex-direction:column; align-items:center; padding:var(--space-2) 0; line-height:1.3; }
.level-name { font-size:calc(var(--text-body) + 1px); }
.dirs { display:flex; flex-direction:column; gap:var(--space-2); }
.dir { display:flex; justify-content:space-between; align-items:center; gap:var(--space-3); text-align:left; flex-wrap:wrap; }
.stepper { display:flex; align-items:center; justify-content:space-between; padding:var(--space-2); }
.stepper output { font-size:calc(var(--text-body) + 2px); }
.stepper strong { font-size:calc(var(--text-title) + 4px); margin-right:2px; }
.icon-btn:disabled { opacity:.35; cursor:default; }
.start { font-size:calc(var(--text-body) + 2px); min-height:60px; }
.center { text-align:center; }
.mastered { padding:0 var(--space-4); box-shadow:none; }
.mastered summary { min-height:var(--touch); display:list-item; line-height:var(--touch); font-weight:700; cursor:pointer; }
.mastered ul { list-style:none; margin:0; padding:0 0 var(--space-3); display:flex; flex-direction:column; gap:var(--space-2); }
.mastered li { display:flex; align-items:center; gap:var(--space-3); }
.mastered .word { font-size:calc(var(--text-body) + 7px); color:var(--stamp); }
.mastered .read { flex:1; font-weight:700; }
</style>
