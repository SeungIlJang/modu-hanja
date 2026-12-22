<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { X, Check, Circle, Flame, ArrowRight, Stamp, Undo2 } from 'lucide-vue-next'
import CharNote from '../components/CharNote.vue'
import CharWords from '../components/CharWords.vue'
import { BY_CHAR, charsOfLevels } from '../data/index.js'
import { makeQuestion, readingOf } from '../game/quiz.js'
import { isMastered, masterNow, recordAnswer } from '../game/mastery.js'
import { recordDay } from '../game/storage.js'
import { progress } from '../stores/progress.js'
import { round } from '../stores/round.js'
import { play } from '../services/sound.js'
import { settings } from '../stores/settings.js'

const router = useRouter()
if (!round.questions.length) router.replace('/hanja')

const pool = charsOfLevels(round.config?.levels ?? [])
const index = ref(0)
const question = ref(null)
const chosen = ref(null)       // 고른 보기 번호
const toast = ref(null)        // { type: 'mastered' | 'returned', h }
const undoSend = ref(null)     // 도장 단추로 바로 보낸 뒤 되돌리는 함수
const quitting = ref(false)
let timer = null
let toastTimer = null

const current = computed(() => round.questions[index.value])
const item = computed(() => current.value && BY_CHAR[current.value.h])
const answered = computed(() => chosen.value !== null)
const correct = computed(() => answered.value && chosen.value === question.value.answer)
// 이미 완전암기인 복습 문제와 방금 틀린 한자에는 도장 단추를 두지 않는다.
const canSend = computed(() => item.value && !isMastered(progress, item.value.h) && (!answered.value || correct.value))
const total = computed(() => round.questions.length)

watch(index, () => {
  if (!current.value) return
  question.value = makeQuestion(item.value, current.value.dir, pool)
  chosen.value = null
  undoSend.value = null
}, { immediate: true })

function choose(option) {
  if (answered.value || undoSend.value) return
  chosen.value = option
  const ok = option === question.value.answer
  const { h, dir, review } = current.value
  const outcome = recordAnswer(progress, h, dir, ok)
  recordDay(progress)
  round.answers.push({ h, dir, review, correct: ok, chosen: question.value.options[option].h })
  round.streak = ok ? round.streak + 1 : 0
  round.bestStreak = Math.max(round.bestStreak, round.streak)
  if (outcome === 'mastered') round.mastered.push(h)
  if (outcome === 'returned') round.returned.push(h)
  toast.value = outcome ? { type: outcome, h } : null
  clearTimeout(toastTimer)
  if (outcome) toastTimer = setTimeout(() => { toast.value = null }, 2200)
  play(outcome === 'mastered' ? 'stamp' : ok ? 'right' : 'wrong')
  // 맞히면 곧바로 다음 문제. 완전암기 도장이 찍히면 조금 더 보여 준다.
  if (ok) timer = setTimeout(next, outcome === 'mastered' ? 1400 : 650)
  else nextTick(() => document.querySelector('.explain')?.scrollIntoView({ behavior: settings.motion ? 'smooth' : 'auto', block: 'start' }))
}

// 3번씩 맞히지 않아도 바로 완전암기로 보내고 다음 문제로 간다. 잘못 눌렀으면 넘어가기 전에 되돌릴 수 있다.
function sendNow() {
  if (!canSend.value) return
  clearTimeout(timer)
  clearTimeout(toastTimer)
  const { h } = current.value
  undoSend.value = masterNow(progress, h)
  round.mastered.push(h)
  toast.value = { type: 'mastered', h }
  play('stamp')
  timer = setTimeout(next, 2000)
}

function undo() {
  clearTimeout(timer)
  undoSend.value()
  undoSend.value = null
  round.mastered.pop()
  toast.value = null
  if (answered.value) timer = setTimeout(next, 650)
}

function next() {
  clearTimeout(timer)
  toast.value = null
  if (index.value + 1 >= total.value) router.replace('/hanja/result')
  else {
    index.value++
    window.scrollTo({ top: 0 })
  }
}

function quit() {
  clearTimeout(timer)
  router.replace(round.answers.length || round.mastered.length ? '/hanja/result' : '/hanja')
}

onBeforeUnmount(() => { clearTimeout(timer); clearTimeout(toastTimer) })

const stateOf = number => {
  if (!answered.value) return null
  if (number === question.value.answer) return 'right'
  if (number === chosen.value) return 'wrong'
  return 'rest'
}
const chosenItem = computed(() => answered.value && !correct.value ? BY_CHAR[question.value.options[chosen.value].h] : null)
</script>

<template>
  <main v-if="question" class="page page--full game-page">
    <header class="top">
      <button class="icon-btn" type="button" aria-label="그만하기" @click="quitting = true">
        <X :size="28" aria-hidden="true" />
      </button>
      <div class="progress" :aria-label="`${total}문제 중 ${index + 1}번째`">
        <div class="bar"><span :style="{ width: `${(index + (answered ? 1 : 0)) / total * 100}%` }" /></div>
        <span class="small count">{{ index + 1 }} / {{ total }}</span>
      </div>
      <span class="streak small" :class="{ hot: round.streak >= 3 }" aria-label="연속으로 맞힌 수">
        <Flame :size="20" aria-hidden="true" />{{ round.streak }}
      </span>
    </header>

    <section class="prompt" aria-live="polite">
      <div class="ask-row">
        <p class="ask small muted">
          <span v-if="current.review" class="badge">복습</span>
          {{ current.dir === 'h2m' ? '이 한자의 뜻과 음은?' : '이 뜻과 음의 한자는?' }}
        </p>
        <button v-if="canSend" class="send small" type="button" aria-label="바로 완전암기로 보내기" @click="sendNow">
          <Stamp :size="22" aria-hidden="true" /> 완전암기
        </button>
      </div>
      <div v-if="current.dir === 'h2m'" class="hero hanja" lang="zh-Hant" :key="index">{{ question.prompt }}</div>
      <div v-else class="reading" :key="index">{{ question.prompt }}</div>
    </section>

    <ol class="options" :class="{ grid: current.dir === 'm2h' }">
      <li v-for="(option, number) in question.options" :key="option.h">
        <button type="button" class="option" :class="[stateOf(number), { hanjaOption: current.dir === 'm2h' }]"
          :disabled="answered || Boolean(undoSend)" @click="choose(number)">
          <span class="mark" aria-hidden="true">
            <Check v-if="stateOf(number) === 'right'" :size="22" :stroke-width="3" />
            <X v-else-if="stateOf(number) === 'wrong'" :size="22" :stroke-width="3" />
          </span>
          <span :class="{ hanja: current.dir === 'm2h' }">{{ option.label }}</span>
          <span v-if="stateOf(number) === 'right'" class="sr-only">정답</span>
          <span v-if="stateOf(number) === 'wrong'" class="sr-only">고른 답, 오답</span>
        </button>
      </li>
    </ol>

    <p v-if="answered && correct" class="verdict ok" role="status">
      <Circle :size="22" :stroke-width="3" aria-hidden="true" /> 정답!
    </p>

    <section v-if="answered && !correct" class="explain card" role="status">
      <div class="answer-row">
        <span class="answer-tile hanja">{{ item.h }}</span>
        <div>
          <p class="small muted">정답</p>
          <p class="answer-reading">{{ readingOf(item) }}</p>
          <p v-if="chosenItem" class="small muted">고른 답: <span class="hanja">{{ chosenItem.h }}</span> {{ readingOf(chosenItem) }}</p>
        </div>
      </div>
      <CharNote :h="item.h" />
      <CharWords :h="item.h" />
      <button class="btn btn--primary btn--block" type="button" @click="next">
        {{ index + 1 >= total ? '결과 보기' : '다음' }} <ArrowRight :size="20" aria-hidden="true" />
      </button>
    </section>

    <Transition name="pop">
      <div v-if="toast" class="toast" :class="toast.type" role="status">
        <template v-if="toast.type === 'mastered'">
          <span class="stamp hanja">{{ toast.h }}</span>
          <span><strong>완전암기!</strong> 이제 가끔 복습으로만 나와요.</span>
          <button v-if="undoSend" class="btn undo" type="button" @click="undo">
            <Undo2 :size="20" aria-hidden="true" /> 되돌리기
          </button>
        </template>
        <template v-else>
          <span class="hanja big">{{ toast.h }}</span>
          <span>다시 연습할 한자로 돌아갔어요.</span>
        </template>
      </div>
    </Transition>

    <div v-if="quitting" class="dialog-back" @click.self="quitting = false">
      <div class="dialog card" role="alertdialog" aria-labelledby="quit-title">
        <h2 id="quit-title">그만할까요?</h2>
        <p class="muted">지금까지 푼 문제는 저장돼요.</p>
        <div class="dialog-actions">
          <button class="btn" type="button" @click="quitting = false">계속하기</button>
          <button class="btn btn--primary" type="button" @click="quit">그만하기</button>
        </div>
      </div>
    </div>
  </main>
</template>
