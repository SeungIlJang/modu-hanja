<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { Minus, Plus, Info, Sparkles } from 'lucide-vue-next'
import BackHeader from '../components/BackHeader.vue'
import { LEVELS, charsOfLevels } from '../data/index.js'
import { COUNTS } from '../game/round.js'
import { DIRS, dirDone, isMastered } from '../game/mastery.js'
import { progress } from '../stores/progress.js'
import { settings } from '../stores/settings.js'
import { startRound } from '../stores/round.js'

const router = useRouter()
const pick = settings.hanja

const DIRECTIONS = [
  { key: 'h2m', label: '한자 → 뜻·음', hint: '한자를 보고 뜻과 음 고르기' },
  { key: 'm2h', label: '뜻·음 → 한자', hint: '뜻과 음을 보고 한자 고르기' },
  { key: 'mix', label: '섞어서', hint: '두 가지를 섞어서' }
]

const levelInfo = computed(() => LEVELS.map(level => {
  const chars = charsOfLevels([level])
  return { level, total: chars.length, mastered: chars.filter(item => isMastered(progress, item.h)).length }
}))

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

// 이번 설정으로 낼 수 있는 한자 수(완전암기가 아니고, 고른 방향이 아직 안 채워진 것)
const chars = computed(() => charsOfLevels(pick.levels))
const open = computed(() => chars.value.filter(item => !isMastered(progress, item.h) &&
  (pick.direction === 'mix' ? DIRS.some(dir => !dirDone(progress, item.h, dir)) : !dirDone(progress, item.h, pick.direction))).length)
const masteredHere = computed(() => chars.value.filter(item => isMastered(progress, item.h)).length)
const allDone = computed(() => open.value === 0)
const nextLevel = computed(() => levelInfo.value.find(info => info.mastered < info.total && !pick.levels.includes(info.level))?.level)

function start(review = false) {
  if (startRound({ levels: [...pick.levels], direction: pick.direction, count: pick.count, review })) router.push('/hanja/game')
}

function goNext() {
  pick.levels = [nextLevel.value]
}
</script>

<template>
  <main class="page">
    <BackHeader title="한자 놀이" />

    <section class="block">
      <h2 id="level-title">급수 <span class="muted small">여러 개 고를 수 있어요</span></h2>
      <div class="levels" role="group" aria-labelledby="level-title">
        <button v-for="info in levelInfo" :key="info.level" class="chip level" type="button"
          :aria-pressed="pick.levels.includes(info.level)" @click="toggleLevel(info.level)">
          <span class="level-name">{{ info.level }}급</span>
          <span class="small muted">{{ info.mastered }}/{{ info.total }}</span>
        </button>
      </div>
    </section>

    <section class="block">
      <h2 id="dir-title">문제 방향</h2>
      <div class="dirs" role="radiogroup" aria-labelledby="dir-title">
        <button v-for="item in DIRECTIONS" :key="item.key" class="chip dir" type="button" role="radio"
          :aria-checked="pick.direction === item.key" @click="pick.direction = item.key">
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

    <section v-if="allDone" class="card done">
      <Sparkles :size="32" aria-hidden="true" class="done-icon" />
      <h2>고른 급수를 모두 외웠어요!</h2>
      <p class="muted">{{ masteredHere }}자 모두 완전암기예요. 가끔 복습하면 오래 기억해요.</p>
      <div class="done-actions">
        <button class="btn btn--primary" type="button" @click="start(true)">복습 한 판</button>
        <button v-if="nextLevel" class="btn" type="button" @click="goNext">{{ nextLevel }}급으로 가기</button>
      </div>
    </section>

    <template v-else>
      <p v-if="open < pick.count" class="notice small">
        <Info :size="20" aria-hidden="true" />
        <span>아직 못 외운 한자가 {{ open }}자 남아서 이번 판은 {{ open }}문제 안팎이에요.</span>
      </p>
      <p v-else class="small muted center">
        아직 못 외운 한자 {{ open }}자<template v-if="masteredHere"> · 완전암기한 {{ masteredHere }}자 중 몇 자는 복습으로 나와요</template>
      </p>
      <button class="btn btn--primary btn--block start" type="button" @click="start()">시작하기</button>
    </template>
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
.done { display:flex; flex-direction:column; align-items:center; text-align:center; gap:var(--space-3); }
.done-icon { color:var(--accent); }
.done-actions { display:flex; gap:var(--space-2); flex-wrap:wrap; justify-content:center; }
</style>
