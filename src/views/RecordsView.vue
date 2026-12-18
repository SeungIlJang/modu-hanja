<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { Flame } from 'lucide-vue-next'
import { BY_CHAR, LEVELS, charsOfLevels } from '../data/index.js'
import { WORD_BY } from '../data/words.js'
import { readingOf } from '../game/quiz.js'
import { isMastered } from '../game/mastery.js'
import { currentStreak, dayKey } from '../game/storage.js'
import { examSummary, recentDays, weakChars, weakWords } from '../game/records.js'
import { progress } from '../stores/progress.js'
import { settings } from '../stores/settings.js'
import { startRound } from '../stores/round.js'

const router = useRouter()
const streak = computed(() => currentStreak(progress.days))
const week = computed(() => recentDays(progress.days, 14, new Date(), dayKey))
const levels = computed(() => LEVELS.map(level => {
  const chars = charsOfLevels([level])
  return { level, total: chars.length, mastered: chars.filter(item => isMastered(progress, item.h)).length }
}))
const chars = computed(() => weakChars(progress))
const words = computed(() => weakWords(progress, WORD_BY))
const exams = computed(() => examSummary(progress.tests, LEVELS))
const empty = computed(() => !progress.days.length)

// 자주 틀리는 한자만 모아 한 판(설정의 방향을 따른다)
function practiceWeak() {
  const list = chars.value.map(item => item.h)
  if (startRound({ levels: [...new Set(list.map(h => BY_CHAR[h].level))], chars: list, direction: settings.hanja.direction, count: list.length * 2 })) router.push('/hanja/game')
}
const percent = test => Math.round(test.score / test.max * 100)
</script>

<template>
  <main class="page">
    <header class="page-head"><h1>기록</h1></header>

    <section class="card streak-card">
      <Flame :size="32" aria-hidden="true" />
      <div>
        <p><strong>{{ streak }}</strong>일 연속 공부 중</p>
        <p class="small muted">모두 {{ progress.days.length }}일 공부했어요</p>
      </div>
    </section>
    <ol class="days" aria-label="최근 14일">
      <li v-for="item in week" :key="item.key" :class="{ on: item.studied }">
        <span class="small">{{ item.day }}</span>
        <span class="sr-only">{{ item.studied ? '공부함' : '안 함' }}</span>
      </li>
    </ol>

    <p v-if="empty" class="card muted">아직 기록이 없어요. 놀이나 실전 테스트를 하면 여기에 쌓여요.</p>

    <section class="block">
      <h2>급수별 완전암기</h2>
      <ul class="level-list">
        <li v-for="info in levels" :key="info.level" class="level-row">
          <span class="level-name">{{ info.level }}급</span>
          <span class="bar" aria-hidden="true"><span :style="{ width: `${info.mastered / info.total * 100}%` }" /></span>
          <span class="small count">{{ info.mastered }}/{{ info.total }}</span>
        </li>
      </ul>
    </section>

    <section v-if="chars.length" class="block">
      <h2>자주 틀리는 한자</h2>
      <ul class="weak-grid">
        <li v-for="item in chars" :key="item.h" class="weak-cell">
          <span class="hanja">{{ item.h }}</span>
          <span class="small">{{ readingOf(BY_CHAR[item.h]) }}</span>
          <span class="small muted">{{ item.wrong }}번 틀림</span>
        </li>
      </ul>
      <button class="btn btn--block" type="button" @click="practiceWeak">이 한자들 연습하기</button>
    </section>

    <section v-if="words.length" class="block">
      <h2>자주 틀리는 한자어</h2>
      <ul class="word-list">
        <li v-for="item in words" :key="item.w" class="card word-row">
          <span class="hanja word">{{ item.w }}</span>
          <span class="meaning"><strong>{{ item.r }}</strong> <span class="small muted">{{ item.m }}</span></span>
          <span class="small muted count">틀림 {{ item.wrong }}</span>
        </li>
      </ul>
    </section>

    <section v-if="exams.length" class="block">
      <h2>실전 테스트</h2>
      <table class="exam-table">
        <thead><tr><th>급수</th><th>본 횟수</th><th>합격</th><th>최고</th><th>최근</th></tr></thead>
        <tbody>
          <tr v-for="item in exams" :key="item.level">
            <td><strong>{{ item.level }}급</strong></td>
            <td>{{ item.count }}번</td>
            <td>{{ item.passed }}번</td>
            <td>{{ item.best }}%</td>
            <td><RouterLink :to="`/exam/result/${item.last.id}`">{{ percent(item.last) }}%</RouterLink></td>
          </tr>
        </tbody>
      </table>
      <RouterLink to="/exam" class="small">지난 시험 모두 보기</RouterLink>
    </section>

    <p class="muted small">기록은 이 기기 안에만 저장돼요. 앱을 지우면 기록도 함께 지워져요.</p>
  </main>
</template>

<style scoped>
.streak-card { display:flex; align-items:center; gap:var(--space-3); color:var(--accent); }
.streak-card p { color:var(--ink); margin:0; }
.streak-card strong { font-size:calc(var(--text-title) + 4px); color:var(--accent); }
.days { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(14, 1fr); gap:3px; }
.days li { display:flex; justify-content:center; padding:4px 0; border-radius:6px; background:var(--surface-2); color:var(--muted); font-variant-numeric:tabular-nums; }
.days li.on { background:var(--accent-fill); color:#1C1916; font-weight:700; }
.block { display:flex; flex-direction:column; gap:var(--space-2); }
.level-list { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:var(--space-2); }
.level-row { display:flex; align-items:center; gap:var(--space-3); }
.level-name { font-weight:700; min-width:2.6em; }
.level-row .bar { flex:1; }
.count { min-width:4em; text-align:right; font-variant-numeric:tabular-nums; }
.weak-grid { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(auto-fill, minmax(96px, 1fr)); gap:var(--space-2); }
.weak-cell { display:flex; flex-direction:column; align-items:center; gap:2px; padding:var(--space-2); background:var(--surface); border:1.5px solid var(--line); border-radius:var(--radius-s); text-align:center; }
.weak-cell .hanja { font-size:36px; line-height:1.2; }
.word-list { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:var(--space-2); }
.word-row { display:flex; align-items:center; gap:var(--space-3); padding:var(--space-2) var(--space-3); box-shadow:none; }
.word { font-size:24px; min-width:3.2em; }
.meaning { flex:1; line-height:1.4; }
.exam-table { width:100%; border-collapse:collapse; font-variant-numeric:tabular-nums; }
.exam-table th, .exam-table td { text-align:left; padding:var(--space-1) var(--space-2); border-bottom:1px solid var(--line); }
.exam-table th { font-size:var(--text-small); color:var(--muted); font-weight:600; }
</style>
