<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { RotateCcw } from 'lucide-vue-next'
import BackHeader from '../components/BackHeader.vue'
import ExamQuestion from '../components/ExamQuestion.vue'
import { TYPE_NAMES } from '../game/exam.js'
import { progress } from '../stores/progress.js'

const route = useRoute()
const test = computed(() => (progress.tests ?? []).find(entry => entry.id === route.params.id))
const onlyWrong = ref(true)
const list = computed(() => {
  if (!test.value?.review) return []
  const { questions, answers } = test.value.review
  return questions.map((question, index) => ({ question, chosen: answers[index] }))
    .filter(entry => !onlyWrong.value || entry.chosen !== entry.question.answer)
})
// 유형별로 틀린 수(무엇을 더 연습할지)
const weak = computed(() => {
  if (!test.value?.review) return []
  const counts = {}
  test.value.review.questions.forEach((question, index) => {
    const entry = (counts[question.type] ??= { type: question.type, wrong: 0, count: 0 })
    entry.count++
    if (test.value.review.answers[index] !== question.answer) entry.wrong++
  })
  return Object.values(counts).filter(entry => entry.wrong).sort((a, b) => b.wrong / b.count - a.wrong / a.count)
})
const minutes = sec => `${Math.floor(sec / 60)}분 ${sec % 60}초`
</script>

<template>
  <main class="page">
    <BackHeader title="실전 결과" to="/exam" />
    <p v-if="!test" class="muted">이 기록을 찾을 수 없어요.</p>
    <template v-else>
      <section class="card verdict-card" :class="{ ok: test.pass === true, no: test.pass === false }">
        <p class="small muted">{{ test.level }}급 · {{ new Date(test.date).toLocaleString('ko-KR') }} · {{ minutes(test.usedSec) }}</p>
        <p class="verdict">
          <template v-if="test.pass === null">판정 없음</template>
          <template v-else-if="test.pass">합격</template>
          <template v-else>불합격</template>
        </p>
        <p class="score"><strong>{{ test.score }}</strong> / {{ test.max }}점</p>
        <p v-if="test.partial" class="small muted">독해 영역이 빠진 시험이라 합격 여부는 판정하지 않았어요. 합격선은 {{ test.total }}점 만점에 {{ test.passLine }}점이에요.</p>
        <p v-else class="small muted">합격선 {{ test.passLine }}점 ({{ test.total }}점 만점)</p>
      </section>

      <table class="areas">
        <thead><tr><th>영역</th><th>맞힘</th><th>점수</th></tr></thead>
        <tbody>
          <tr v-for="area in test.areas" :key="area.key">
            <td>{{ area.name }}</td><td>{{ area.right }}/{{ area.count }}</td><td>{{ area.score }}/{{ area.max }}</td>
          </tr>
        </tbody>
      </table>

      <section v-if="weak.length" class="block">
        <h2>많이 틀린 유형</h2>
        <ul class="weak">
          <li v-for="entry in weak.slice(0, 5)" :key="entry.type">{{ TYPE_NAMES[entry.type] }} <span class="muted small">{{ entry.wrong }}/{{ entry.count }} 틀림</span></li>
        </ul>
      </section>

      <section v-if="test.review" class="block">
        <div class="review-head">
          <h2>풀이</h2>
          <label class="small"><input v-model="onlyWrong" type="checkbox"> 틀린 문제만</label>
        </div>
        <p v-if="!list.length" class="muted">틀린 문제가 없어요!</p>
        <ExamQuestion v-for="entry in list" :key="entry.question.number" :question="entry.question" :chosen="entry.chosen" review class="card" />
      </section>
      <p v-else class="small muted">오래된 시험이라 문제는 남아 있지 않아요(최근 10번만 남겨요).</p>

      <RouterLink to="/exam" class="btn btn--primary btn--block"><RotateCcw :size="20" aria-hidden="true" /> 다시 풀기</RouterLink>
    </template>
  </main>
</template>

<style scoped>
.verdict-card { text-align:center; display:flex; flex-direction:column; gap:var(--space-1); padding:var(--space-5) var(--space-4); }
.verdict-card.ok { border-color:var(--ok); }
.verdict-card.no { border-color:var(--no); }
.verdict { font-size:calc(var(--text-title) + 6px); font-weight:800; }
.ok .verdict { color:var(--ok); }
.no .verdict { color:var(--no); }
.score strong { font-size:44px; color:var(--accent); }
.areas { width:100%; border-collapse:collapse; }
.areas th, .areas td { text-align:left; padding:var(--space-2); border-bottom:1px solid var(--line); }
.block { display:flex; flex-direction:column; gap:var(--space-3); }
.weak { margin:0; padding-left:var(--space-5); }
.review-head { display:flex; justify-content:space-between; align-items:center; }
.review-head label { display:flex; align-items:center; gap:var(--space-2); min-height:var(--touch); cursor:pointer; }
.review-head input { width:22px; height:22px; accent-color:var(--accent); }
</style>
