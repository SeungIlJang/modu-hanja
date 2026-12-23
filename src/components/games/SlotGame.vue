<script setup>
// 칸 채우기(글자 조립, 낱말 잇기, 사자성어 빈칸): 아래 조각을 눌러 빈칸을 채운다. 다 채우면 바로 채점한다.
import { computed, onBeforeUnmount, ref } from 'vue'
import { ArrowRight, Circle } from 'lucide-vue-next'
import { play } from '../../services/sound.js'

const props = defineProps({ q: { type: Object, required: true }, last: Boolean })
const emit = defineEmits(['answer', 'next'])

// 빈칸마다 놓은 조각의 번호(tray의 자리). 비어 있으면 null.
const placed = ref(props.q.answer.map(() => null))
const result = ref(null)   // null: 푸는 중 | true | false
let timer = null

// 칸마다 보일 글자. 틀렸으면 빈칸에 정답을 보여 준다.
const cells = computed(() => {
  let at = 0
  return props.q.slots.map(fixed => {
    if (fixed !== null) return { h: fixed, fixed: true }
    const blank = at++
    const tile = placed.value[blank]
    if (result.value === false) return { h: props.q.answer[blank], blank }
    return { h: tile === null ? '' : props.q.tray[tile], blank }
  })
})

function put(tile) {
  if (result.value !== null || placed.value.includes(tile)) return
  const blank = placed.value.indexOf(null)
  if (blank < 0) return
  placed.value[blank] = tile
  if (!placed.value.includes(null)) timer = setTimeout(check, 350)
}

function takeBack(blank) {
  if (result.value !== null || blank === undefined) return
  clearTimeout(timer)
  placed.value[blank] = null
}

function check() {
  const got = placed.value.map(tile => props.q.tray[tile])
  const want = props.q.answer
  const ok = props.q.ordered ? got.every((h, index) => h === want[index]) : [...got].sort().join() === [...want].sort().join()
  result.value = ok
  play(ok ? 'right' : 'wrong')
  emit('answer', ok)
  if (ok) timer = setTimeout(() => emit('next'), 1600)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <section class="prompt mini-prompt" aria-live="polite">
    <p class="ask small muted">{{ q.ask }}</p>
    <div class="reading" :class="{ meaning: q.long }">{{ q.title }}</div>
    <p v-if="q.sub" class="sub">{{ q.sub }}</p>
  </section>

  <div class="slots" :class="{ ok: result === true, no: result === false }" role="group" aria-label="채울 칸">
    <template v-for="(cell, index) in cells" :key="index">
      <span v-if="cell.fixed" class="slot fixed hanja">{{ cell.h }}</span>
      <button v-else type="button" class="slot hanja" :class="{ filled: cell.h }" :disabled="result !== null || !cell.h"
        :aria-label="cell.h ? `${cell.h} 빼기` : '빈칸'" @click="takeBack(cell.blank)">{{ cell.h }}</button>
    </template>
  </div>

  <ul v-if="result === null" class="tray" :class="{ wide: q.tray.length > 6 }" aria-label="조각">
    <li v-for="(h, tile) in q.tray" :key="tile">
      <button type="button" class="piece hanja" :disabled="placed.includes(tile)" @click="put(tile)">{{ h }}</button>
    </li>
  </ul>

  <section v-else class="reveal card" :class="{ no: result === false }" role="status">
    <p v-if="result" class="verdict ok"><Circle :size="22" :stroke-width="3" aria-hidden="true" /> 정답!</p>
    <p v-else class="small muted">정답</p>
    <div class="reveal-row">
      <span class="reveal-big hanja" :class="{ word: q.reveal.big.length > 1 }">{{ q.reveal.big }}</span>
      <p class="reveal-line">{{ q.reveal.line }}</p>
    </div>
    <p>{{ q.reveal.text }}</p>
    <button v-if="!result" class="btn btn--primary btn--block" type="button" @click="emit('next')">
      {{ last ? '결과 보기' : '다음' }} <ArrowRight :size="20" aria-hidden="true" />
    </button>
  </section>
</template>
