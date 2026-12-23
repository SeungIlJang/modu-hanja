<script setup>
// 짝 맞추기: 카드를 두 장씩 뒤집어 한자와 뜻·음의 짝을 찾는다.
import { onBeforeUnmount, reactive, ref } from 'vue'
import { play } from '../../services/sound.js'

const props = defineProps({ q: { type: Object, required: true } })
const emit = defineEmits(['answer', 'next'])
const open = ref([])               // 지금 뒤집어 본 카드(두 장까지)
const found = reactive(new Set())  // 짝을 찾은 카드
const tries = ref(0)
let timer = null

function flip(index) {
  if (found.has(index) || open.value.includes(index) || open.value.length === 2) return
  open.value = [...open.value, index]
  if (open.value.length < 2) return
  tries.value++
  const [a, b] = open.value.map(at => props.q.cards[at])
  if (a.h === b.h) {
    open.value.forEach(at => found.add(at))
    open.value = []
    play('right')
    if (found.size === props.q.cards.length) {
      emit('answer', true, { tries: tries.value })
      timer = setTimeout(() => emit('next'), 1100)
    }
  } else {
    play('wrong')
    timer = setTimeout(() => { open.value = [] }, 1100)
  }
}
const shown = index => found.has(index) || open.value.includes(index)

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <section class="mini-prompt match-head" aria-live="polite">
    <p class="ask small muted">한자와 뜻·음의 짝을 찾아요</p>
    <p class="small">찾은 짝 <strong>{{ found.size / 2 }}</strong> / {{ q.pairs }} · 뒤집은 횟수 <strong>{{ tries }}</strong></p>
  </section>

  <ul class="match-grid" aria-label="카드">
    <li v-for="(card, index) in q.cards" :key="index">
      <button type="button" class="flip" :class="{ shown: shown(index), found: found.has(index), text: card.side === 'm' }"
        :disabled="found.has(index)" :aria-label="shown(index) ? card.label : `뒤집힌 카드 ${index + 1}`" @click="flip(index)">
        <span v-if="shown(index)" :class="{ hanja: card.side === 'h' }">{{ card.label }}</span>
        <span v-else class="back" aria-hidden="true">?</span>
      </button>
    </li>
  </ul>
</template>
