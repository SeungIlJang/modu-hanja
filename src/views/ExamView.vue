<script setup>
import { computed, nextTick, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Clock, ChevronRight, Info } from 'lucide-vue-next'
import { LEVELS } from '../data/index.js'
import { EXAMS } from '../data/exam-data.js'
import { GENERATORS } from '../game/exam.js'
import { progress } from '../stores/progress.js'
import { current, startExam } from '../stores/exam.js'
import UnofficialNote from '../components/UnofficialNote.vue'

const router = useRouter()
const level = ref(null)
const starting = ref(false)

const count = spec => spec.areas.reduce((sum, area) => sum + area.types.reduce((total, type) => total + type.count, 0), 0)
const ready = area => area.types.every(type => GENERATORS[type.type])
const info = computed(() => LEVELS.map(number => {
  const spec = EXAMS[number]
  const tests = (progress.tests ?? []).filter(test => test.level === number)
  const readyAreas = spec.areas.filter(ready)
  const readyCount = readyAreas.reduce((sum, area) => sum + area.types.reduce((total, type) => total + type.count, 0), 0)
  return {
    level: number, spec, count: count(spec), tests: tests.slice(-10),
    partial: readyAreas.length < spec.areas.length,
    readyCount, readyMinutes: Math.ceil(spec.minutes * readyCount / count(spec)),
    best: tests.length ? Math.max(...tests.map(test => Math.round(test.score / test.max * 100))) : null
  }
}))
const chosen = computed(() => info.value.find(item => item.level === level.value))
const recent = computed(() => [...(progress.tests ?? [])].reverse().slice(0, 20))

function select(number) {
  level.value = number
  nextTick(() => document.querySelector('.chosen')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
}

function start() {
  startExam(level.value)
  router.push('/exam/run')
}

const dateText = time => new Date(time).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })
</script>

<template>
  <main class="page">
    <header class="page-head"><h1>실전 테스트</h1></header>

    <RouterLink v-if="current.exam" to="/exam/run" class="card resume">
      <Clock :size="24" aria-hidden="true" />
      <span><strong>{{ current.exam.level }}급 시험을 풀고 있어요</strong><br><span class="small muted">이어서 풀기</span></span>
      <ChevronRight :size="24" aria-hidden="true" />
    </RouterLink>

    <p class="small muted">시험과 같은 영역·문항 수·시간·배점으로 풀어요. 푸는 동안에는 정답을 알려 주지 않고, 제출하면 채점과 풀이를 보여 줘요. 실전 답은 완전암기에 반영하지 않아요.</p>

    <ul class="levels">
      <li v-for="item in info" :key="item.level">
        <button type="button" class="card level" :aria-pressed="level === item.level" @click="select(item.level)">
          <span class="level-name">{{ item.level }}급</span>
          <span class="small muted detail">
            {{ item.count }}문항 · {{ item.spec.minutes }}분 · 합격 {{ item.spec.pass }}/{{ item.spec.total }}점
            <template v-if="item.best !== null"><br>최고 {{ item.best }}%</template>
          </span>
          <span class="bars" aria-hidden="true">
            <i v-for="test in item.tests" :key="test.id" :class="{ pass: test.pass }" :style="{ height: `${Math.max(8, test.score / test.max * 100)}%` }" />
          </span>
        </button>
      </li>
    </ul>

    <section v-if="chosen" class="card chosen">
      <h2>{{ chosen.level }}급 실전</h2>
      <table class="spec">
        <thead><tr><th>영역</th><th>문항</th><th>배점</th></tr></thead>
        <tbody>
          <tr v-for="area in chosen.spec.areas" :key="area.key" :class="{ off: !ready(area) }">
            <td>{{ area.name }}<template v-if="!ready(area)"> (준비 중)</template></td>
            <td>{{ area.types.reduce((sum, type) => sum + type.count, 0) }}</td>
            <td>{{ area.points }}점씩</td>
          </tr>
        </tbody>
      </table>
      <p v-if="chosen.partial" class="notice small">
        <Info :size="20" aria-hidden="true" />
        <span>독해 영역은 아직 준비 중이에요. 이번에는 한자·어휘 {{ chosen.readyCount }}문항을 {{ chosen.readyMinutes }}분 동안 풀고, 합격 여부는 판정하지 않아요.</span>
      </p>
      <p v-if="chosen.level === 5" class="small muted">필순 2문항은 획수 문제로 바꿔 내요(쓰기 연습은 이 앱의 범위가 아니에요).</p>
      <p v-if="current.exam" class="small muted">새로 시작하면 풀고 있던 시험은 없어져요.</p>
      <button class="btn btn--primary btn--block" type="button" @click="start">시작하기</button>
    </section>

    <section v-if="recent.length" class="block">
      <h2>지난 시험</h2>
      <ul class="history">
        <li v-for="test in recent" :key="test.id">
          <RouterLink :to="`/exam/result/${test.id}`" class="card row">
            <span class="small muted">{{ dateText(test.date) }}</span>
            <span><strong>{{ test.level }}급</strong> {{ test.score }}/{{ test.max }}점</span>
            <span class="verdict small" :class="{ ok: test.pass === true, no: test.pass === false }">
              {{ test.pass === null ? '판정 없음' : test.pass ? '합격' : '불합격' }}
            </span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <UnofficialNote />
  </main>
</template>

<style scoped>
.resume { display:flex; align-items:center; gap:var(--space-3); text-decoration:none; color:inherit; border-color:var(--accent); }
.resume span { flex:1; }
.levels { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:var(--space-2); }
.level { width:100%; display:flex; align-items:center; gap:var(--space-3); min-height:64px; padding:var(--space-2) var(--space-4); cursor:pointer; text-align:left; box-shadow:none; }
.level[aria-pressed="true"] { border-color:var(--accent); box-shadow:inset 0 0 0 1px var(--accent); }
.level-name { font-weight:800; font-size:calc(var(--text-body) + 3px); min-width:2.4em; }
.detail { flex:1; line-height:1.4; }
.bars { display:flex; align-items:flex-end; gap:2px; height:32px; width:64px; }
.bars { justify-content:flex-end; }
.bars i { flex:none; width:5px; background:var(--line-strong); border-radius:2px 2px 0 0; }
.bars i.pass { background:var(--ok); }
.chosen { display:flex; flex-direction:column; gap:var(--space-3); }
.spec { width:100%; border-collapse:collapse; }
.spec th, .spec td { text-align:left; padding:var(--space-1) var(--space-2); border-bottom:1px solid var(--line); }
.spec .off { color:var(--muted); }
.block { display:flex; flex-direction:column; gap:var(--space-2); }
.history { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:var(--space-2); }
.row { display:flex; align-items:center; gap:var(--space-3); text-decoration:none; color:inherit; box-shadow:none; padding:var(--space-3) var(--space-4); }
.row > span:nth-child(2) { flex:1; }
.verdict { font-weight:700; }
.verdict.ok { color:var(--ok); }
.verdict.no { color:var(--no); }
</style>
