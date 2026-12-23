<script setup>
// 칸 채우기(글자 조립, 낱말 잇기, 사자성어 빈칸): 아래 조각을 눌러 빈칸을 채운다. 다 채우면 바로 채점한다.
import { computed, onBeforeUnmount, ref } from 'vue'
import { ArrowRight, Check, Circle, X } from 'lucide-vue-next'
import { play } from '../../services/sound.js'

const props = defineProps({ q: { type: Object, required: true }, last: Boolean })
const emit = defineEmits(['answer', 'next'])

// 빈칸마다 놓은 조각의 번호(tray의 자리). 비어 있으면 null.
const placed = ref(props.q.answer.map(() => null))
const result = ref(null)   // null: 푸는 중 | true | false
let timer = null

const got = computed(() => placed.value.map(tile => (tile === null ? '' : props.q.tray[tile])))
// 채점한 뒤 칸마다 맞았는지. 차례를 따지지 않는 문제는 정답 조각에 있는 것만 맞은 것으로 본다(같은 조각은 있는 수만큼).
const marks = computed(() => {
  if (result.value === null) return []
  if (props.q.ordered) return got.value.map((h, index) => h === props.q.answer[index])
  const left = [...props.q.answer]
  return got.value.map(h => {
    const at = left.indexOf(h)
    if (at >= 0) left.splice(at, 1)
    return at >= 0
  })
})
// 칸마다 보일 글자. 틀려도 내가 놓은 글자를 그대로 두고 맞은 칸·틀린 칸을 표시한다(정답은 아래 카드에서 보여 준다).
const cells = computed(() => {
  let at = 0
  return props.q.slots.map(fixed => {
    if (fixed !== null) return { h: fixed, fixed: true }
    const blank = at++
    return { h: got.value[blank], blank, mark: marks.value[blank] }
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
  result.value = true   // marks가 칸마다 채점하도록 먼저 채점 상태로 바꾼다
  const ok = marks.value.every(Boolean)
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
      <button v-else type="button" class="slot hanja" :class="{ filled: cell.h, right: cell.mark === true, wrong: cell.mark === false }"
        :disabled="result !== null || !cell.h"
        :aria-label="result !== null ? `${cell.h} ${cell.mark ? '맞음' : '틀림'}` : cell.h ? `${cell.h} 빼기` : '빈칸'" @click="takeBack(cell.blank)">
        {{ cell.h }}
        <span v-if="result !== null" class="slot-mark" aria-hidden="true">
          <Check v-if="cell.mark" :size="16" :stroke-width="4" /><X v-else :size="16" :stroke-width="4" />
        </span>
      </button>
    </template>
  </div>

  <ul v-if="result === null" class="tray" :class="{ wide: q.tray.length > 6 }" aria-label="조각">
    <li v-for="(h, tile) in q.tray" :key="tile">
      <button type="button" class="piece hanja" :disabled="placed.includes(tile)" @click="put(tile)">{{ h }}</button>
    </li>
  </ul>

  <section v-else class="reveal card" :class="{ no: result === false }" role="status">
    <p v-if="result" class="verdict ok"><Circle :size="22" :stroke-width="3" aria-hidden="true" /> 정답!</p>
    <template v-else>
      <p class="verdict no"><X :size="24" :stroke-width="3" aria-hidden="true" /> 틀렸어요</p>
      <p class="small muted">정답은 이거예요</p>
    </template>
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
