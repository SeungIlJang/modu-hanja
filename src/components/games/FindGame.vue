<script setup>
// 닮은 글자 찾기: 판에서 뜻·음에 맞는 글자 하나를 누른다.
import { computed, onBeforeUnmount, ref } from 'vue'
import { ArrowRight, Circle } from 'lucide-vue-next'
import { BY_CHAR } from '../../data/index.js'
import { readingOf } from '../../game/quiz.js'
import { play } from '../../services/sound.js'

const props = defineProps({ q: { type: Object, required: true }, last: Boolean })
const emit = defineEmits(['answer', 'next'])
const chosen = ref(null)
let timer = null

const correct = computed(() => chosen.value === props.q.answer)
const chosenItem = computed(() => chosen.value !== null && !correct.value ? BY_CHAR[props.q.cells[chosen.value]] : null)

function choose(index) {
  if (chosen.value !== null) return
  chosen.value = index
  play(correct.value ? 'right' : 'wrong')
  emit('answer', correct.value)
  if (correct.value) timer = setTimeout(() => emit('next'), 900)
}
const stateOf = index => chosen.value === null ? null : index === props.q.answer ? 'right' : index === chosen.value ? 'wrong' : 'rest'

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <section class="prompt mini-prompt" aria-live="polite">
    <p class="ask small muted">이 뜻과 음의 한자를 찾아요</p>
    <div class="reading">{{ q.title }}</div>
  </section>

  <ul class="find-grid" aria-label="글자 판">
    <li v-for="(h, index) in q.cells" :key="index">
      <button type="button" class="piece hanja" :class="stateOf(index)" :disabled="chosen !== null" @click="choose(index)">{{ h }}</button>
    </li>
  </ul>

  <p v-if="chosen !== null && correct" class="verdict ok" role="status"><Circle :size="22" :stroke-width="3" aria-hidden="true" /> 정답!</p>
  <section v-if="chosenItem" class="reveal card no" role="status">
    <p>고른 글자는 <span class="hanja reveal-inline">{{ chosenItem.h }}</span> <strong>{{ readingOf(chosenItem) }}</strong>이에요.</p>
    <p>찾는 글자는 <span class="hanja reveal-inline">{{ q.key }}</span> <strong>{{ q.title }}</strong>, 초록색 칸이에요.</p>
    <button class="btn btn--primary btn--block" type="button" @click="emit('next')">
      {{ last ? '결과 보기' : '다음' }} <ArrowRight :size="20" aria-hidden="true" />
    </button>
  </section>
</template>
