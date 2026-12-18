<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronLeft, ChevronRight, LayoutGrid, Clock } from 'lucide-vue-next'
import ExamQuestion from '../components/ExamQuestion.vue'
import { current, submitExam, abandonExam } from '../stores/exam.js'

const router = useRouter()
if (!current.exam) router.replace('/exam')

const now = ref(Date.now())
const timer = setInterval(() => { now.value = Date.now() }, 1000)
onBeforeUnmount(() => clearInterval(timer))

const exam = computed(() => current.exam)
const questions = computed(() => exam.value?.paper.questions ?? [])
const question = computed(() => questions.value[exam.value?.index ?? 0])
const left = computed(() => Math.max(0, Math.ceil(((exam.value?.endsAt ?? 0) - now.value) / 1000)))
const clock = computed(() => `${Math.floor(left.value / 60)}:${String(left.value % 60).padStart(2, '0')}`)
const unanswered = computed(() => exam.value?.answers.filter(answer => answer === null).length ?? 0)
const showGrid = ref(false)
const confirming = ref(false)
const quitting = ref(false)

// 시간이 다 되면 그때까지 고른 답으로 제출한다
watch(left, value => { if (value === 0 && current.exam) finish() })

function choose(index) {
  current.exam.answers[current.exam.index] = index
}
function go(index) {
  if (index < 0 || index >= questions.value.length) return
  current.exam.index = index
  showGrid.value = false
  window.scrollTo({ top: 0 })
}
function finish() {
  const id = submitExam()
  router.replace(`/exam/result/${id}`)
}
function quit() {
  abandonExam()
  router.replace('/exam')
}
</script>

<template>
  <main v-if="exam" class="page page--full run">
    <header class="run-head">
      <span class="clock" :class="{ low: left < 60 }" role="timer" :aria-label="`남은 시간 ${clock}`">
        <Clock :size="20" aria-hidden="true" /> {{ clock }}
      </span>
      <span class="small muted">안 푼 문제 {{ unanswered }}</span>
      <button class="btn btn--primary submit" type="button" @click="confirming = true">제출</button>
    </header>

    <ExamQuestion :question="question" :chosen="exam.answers[exam.index]" :total="questions.length" @choose="choose" />

    <nav class="pager" aria-label="문제 이동">
      <button class="btn" type="button" :disabled="exam.index === 0" @click="go(exam.index - 1)">
        <ChevronLeft :size="20" aria-hidden="true" /> 이전
      </button>
      <button class="btn" type="button" :aria-expanded="showGrid" @click="showGrid = !showGrid">
        <LayoutGrid :size="20" aria-hidden="true" /> 전체
      </button>
      <button class="btn" type="button" :disabled="exam.index === questions.length - 1" @click="go(exam.index + 1)">
        다음 <ChevronRight :size="20" aria-hidden="true" />
      </button>
    </nav>

    <section v-if="showGrid" class="card grid-box">
      <p class="small muted">칠해진 번호는 답을 고른 문제예요.</p>
      <ol class="numbers">
        <li v-for="(item, index) in questions" :key="index">
          <button type="button" class="num" :class="{ done: exam.answers[index] !== null, here: index === exam.index }"
            :aria-label="`${index + 1}번${exam.answers[index] !== null ? ', 답함' : ', 안 풂'}`" @click="go(index)">{{ index + 1 }}</button>
        </li>
      </ol>
      <button class="btn btn--ghost small" type="button" @click="quitting = true">시험 그만두기</button>
    </section>

    <div v-if="confirming" class="dialog-back" @click.self="confirming = false">
      <div class="dialog card" role="alertdialog" aria-labelledby="submit-title">
        <h2 id="submit-title">답안을 제출할까요?</h2>
        <p v-if="unanswered" class="muted">아직 안 푼 문제가 {{ unanswered }}개 있어요. 안 푼 문제는 틀린 것으로 채점해요.</p>
        <p v-else class="muted">모든 문제에 답했어요.</p>
        <div class="dialog-actions">
          <button class="btn" type="button" @click="confirming = false">더 풀기</button>
          <button class="btn btn--primary" type="button" @click="finish">제출하기</button>
        </div>
      </div>
    </div>

    <div v-if="quitting" class="dialog-back" @click.self="quitting = false">
      <div class="dialog card" role="alertdialog" aria-labelledby="quit-title">
        <h2 id="quit-title">시험을 그만둘까요?</h2>
        <p class="muted">채점하지 않고 기록에도 남기지 않아요.</p>
        <div class="dialog-actions">
          <button class="btn" type="button" @click="quitting = false">계속 풀기</button>
          <button class="btn btn--primary" type="button" @click="quit">그만두기</button>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.run { gap:var(--space-4); }
.run-head {
  position:sticky; top:0; z-index:5; display:flex; align-items:center; gap:var(--space-3);
  margin:0 calc(-1 * var(--space-4)); padding:calc(env(safe-area-inset-top) + var(--space-2)) var(--space-4) var(--space-2);
  background:var(--bg); border-bottom:1.5px solid var(--line);
}
.clock { display:inline-flex; align-items:center; gap:var(--space-1); font-weight:800; font-size:calc(var(--text-body) + 3px); font-variant-numeric:tabular-nums; }
.clock.low { color:var(--no); }
.run-head .small { flex:1; }
.submit { min-height:44px; }
.pager { display:grid; grid-template-columns:1fr auto 1fr; gap:var(--space-2); }
.pager .btn:disabled { opacity:.4; }
.grid-box { display:flex; flex-direction:column; gap:var(--space-3); }
.numbers { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(auto-fill, minmax(48px, 1fr)); gap:var(--space-2); }
.num {
  width:100%; min-height:48px; border-radius:var(--radius-s); border:1.5px solid var(--line); background:var(--surface);
  font-weight:700; cursor:pointer; font-variant-numeric:tabular-nums;
}
.num.done { background:var(--accent-soft); border-color:var(--accent); }
.num.here { outline:3px solid var(--ink); outline-offset:1px; }
</style>
