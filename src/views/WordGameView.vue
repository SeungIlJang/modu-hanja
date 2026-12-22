<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { X, Check, Circle, Flame, ArrowRight, Stamp, Undo2 } from 'lucide-vue-next'
import WordChars from '../components/WordChars.vue'
import { WORD_BY, wordsOfLevels } from '../data/words.js'
import { isWordMastered, makeWordQuestion, masterWord, recordWord } from '../game/vocab.js'
import { recordDay } from '../game/storage.js'
import { progress } from '../stores/progress.js'
import { settings } from '../stores/settings.js'
import { wordRound as round } from '../stores/wordRound.js'
import { play } from '../services/sound.js'

const router = useRouter()
if (!round.questions.length) router.replace('/words')

const pool = wordsOfLevels(round.config?.levels ?? [])
const index = ref(0)
const question = ref(null)
const chosen = ref(null)
const toast = ref(null)        // { type: 'mastered' | 'returned', w }
const undoSend = ref(null)     // 도장 단추로 바로 보낸 뒤 되돌리는 함수
const quitting = ref(false)
let timer = null
let toastTimer = null

const ASK = { w2r: '이 한자어는 어떻게 읽을까요?', w2m: '이 한자어의 뜻은?', m2w: '이 뜻에 맞는 한자어는?' }
const current = computed(() => round.questions[index.value])
const word = computed(() => current.value && WORD_BY[current.value.w])
const answered = computed(() => chosen.value !== null)
const correct = computed(() => answered.value && chosen.value === question.value.answer)
// 이미 완전암기인 복습 문제와 방금 틀린 낱말에는 도장 단추를 두지 않는다.
const canSend = computed(() => word.value && !isWordMastered(progress, word.value.w) && (!answered.value || correct.value))
const total = computed(() => round.questions.length)
const chosenWord = computed(() => answered.value && !correct.value ? WORD_BY[question.value.options[chosen.value].w] : null)

watch(index, () => {
  if (!current.value) return
  question.value = makeWordQuestion(word.value, current.value.type, pool)
  chosen.value = null
  undoSend.value = null
}, { immediate: true })

function choose(option) {
  if (answered.value || undoSend.value) return
  chosen.value = option
  const ok = option === question.value.answer
  const outcome = recordWord(progress, current.value.w, ok)
  recordDay(progress)
  round.answers.push({ w: current.value.w, type: current.value.type, correct: ok })
  round.streak = ok ? round.streak + 1 : 0
  round.bestStreak = Math.max(round.bestStreak, round.streak)
  if (outcome === 'returned') {
    round.returned.push(current.value.w)
    toast.value = { type: 'returned', w: current.value.w }
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { toast.value = null }, 2200)
  }
  play(ok ? 'right' : 'wrong')
  if (ok) timer = setTimeout(next, 650)
  else nextTick(() => document.querySelector('.explain')?.scrollIntoView({ behavior: settings.motion ? 'smooth' : 'auto', block: 'start' }))
}

// 바로 완전암기로 보내고 다음 문제로 간다. 잘못 눌렀으면 넘어가기 전에 되돌릴 수 있다.
function sendNow() {
  if (!canSend.value) return
  clearTimeout(timer)
  clearTimeout(toastTimer)
  const { w } = current.value
  undoSend.value = masterWord(progress, w)
  round.mastered.push(w)
  toast.value = { type: 'mastered', w }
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
  if (index.value + 1 >= total.value) router.replace('/words/result')
  else {
    index.value++
    window.scrollTo({ top: 0 })
  }
}

function quit() {
  clearTimeout(timer)
  router.replace(round.answers.length || round.mastered.length ? '/words/result' : '/words')
}

onBeforeUnmount(() => { clearTimeout(timer); clearTimeout(toastTimer) })

const stateOf = number => {
  if (!answered.value) return null
  if (number === question.value.answer) return 'right'
  if (number === chosen.value) return 'wrong'
  return 'rest'
}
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
          {{ ASK[current.type] }}
        </p>
        <button v-if="canSend" class="send small" type="button" aria-label="바로 완전암기로 보내기" @click="sendNow">
          <Stamp :size="22" aria-hidden="true" /> 완전암기
        </button>
      </div>
      <div v-if="current.type === 'm2w'" class="reading meaning" :key="index">{{ question.prompt }}</div>
      <div v-else class="hero hero--word hanja" :key="index">{{ question.prompt }}</div>
    </section>

    <ol class="options">
      <li v-for="(option, number) in question.options" :key="option.w">
        <button type="button" class="option" :class="[stateOf(number), { wordOption: current.type === 'm2w' }]"
          :disabled="answered || Boolean(undoSend)" @click="choose(number)">
          <span class="mark" aria-hidden="true">
            <Check v-if="stateOf(number) === 'right'" :size="22" :stroke-width="3" />
            <X v-else-if="stateOf(number) === 'wrong'" :size="22" :stroke-width="3" />
          </span>
          <span :class="{ hanja: current.type === 'm2w' }">{{ option.label }}</span>
          <span v-if="stateOf(number) === 'right'" class="sr-only">정답</span>
          <span v-if="stateOf(number) === 'wrong'" class="sr-only">고른 답, 오답</span>
        </button>
      </li>
    </ol>

    <p v-if="answered && correct" class="verdict ok" role="status">
      <Circle :size="22" :stroke-width="3" aria-hidden="true" /> 정답!
    </p>

    <section v-if="answered && !correct" class="explain card" role="status">
      <div>
        <p class="small muted">정답</p>
        <p class="answer-line"><span class="hanja answer-word">{{ word.w }}</span> <strong>{{ word.r }}</strong></p>
        <p>{{ word.m }}</p>
        <p v-if="chosenWord" class="small muted">고른 답: <span class="hanja">{{ chosenWord.w }}</span> {{ chosenWord.r }} — {{ chosenWord.m }}</p>
      </div>
      <WordChars :w="word.w" />
      <button class="btn btn--primary btn--block" type="button" @click="next">
        {{ index + 1 >= total ? '결과 보기' : '다음' }} <ArrowRight :size="20" aria-hidden="true" />
      </button>
    </section>

    <Transition name="pop">
      <div v-if="toast" class="toast" :class="toast.type" role="status">
        <template v-if="toast.type === 'mastered'">
          <span class="stamp stamp--word hanja">{{ toast.w }}</span>
          <span><strong>완전암기!</strong> 이제 가끔 복습으로만 나와요.</span>
          <button v-if="undoSend" class="btn undo" type="button" @click="undo">
            <Undo2 :size="20" aria-hidden="true" /> 되돌리기
          </button>
        </template>
        <template v-else>
          <span class="hanja big">{{ toast.w }}</span>
          <span>다시 연습할 낱말로 돌아갔어요.</span>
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
