<script setup>
// 반대말 짝짓기: 왼쪽과 오른쪽에서 하나씩 눌러 반대 뜻끼리 짝짓는다.
import { computed, reactive, ref } from 'vue'
import { ArrowRight } from 'lucide-vue-next'
import { play } from '../../services/sound.js'

const props = defineProps({ q: { type: Object, required: true }, last: Boolean })
const emit = defineEmits(['answer', 'next'])
const pick = reactive({ left: null, right: null })
const done = reactive(new Map())   // 왼쪽 번호 → 짝지은 차례(1부터)
const mistakes = ref(0)
const shake = ref(false)

const finished = computed(() => done.size === props.q.left.length)
const orderOf = (side, index) => side === 'left' ? done.get(index) : done.get(props.q.pair.indexOf(index))

function choose(side, index) {
  if (orderOf(side, index) || shake.value) return
  pick[side] = pick[side] === index ? null : index
  if (pick.left === null || pick.right === null) return
  if (props.q.pair[pick.left] === pick.right) {
    done.set(pick.left, done.size + 1)
    play('right')
    pick.left = pick.right = null
    if (finished.value) emit('answer', mistakes.value === 0, { mistakes: mistakes.value })
  } else {
    mistakes.value++
    play('wrong')
    shake.value = true
    setTimeout(() => { shake.value = false; pick.left = pick.right = null }, 500)
  }
}
</script>

<template>
  <section class="mini-prompt match-head" aria-live="polite">
    <p class="ask small muted">뜻이 반대인 것끼리 하나씩 눌러 짝지어요</p>
    <p class="small">찾은 짝 <strong>{{ done.size }}</strong> / {{ q.left.length }} · 틀린 횟수 <strong>{{ mistakes }}</strong></p>
  </section>

  <div class="link" :class="{ shake }">
    <ul v-for="side in ['left', 'right']" :key="side" :aria-label="side === 'left' ? '왼쪽' : '오른쪽'">
      <li v-for="(face, index) in q[side]" :key="face.t">
        <button type="button" class="link-item" :class="{ done: orderOf(side, index) }" :aria-pressed="pick[side] === index"
          :disabled="Boolean(orderOf(side, index))" @click="choose(side, index)">
          <span v-if="orderOf(side, index)" class="order" aria-hidden="true">{{ orderOf(side, index) }}</span>
          <span class="hanja">{{ face.t }}</span>
          <span v-if="orderOf(side, index)" class="small">{{ face.r }}</span>
        </button>
      </li>
    </ul>
  </div>

  <button v-if="finished" class="btn btn--primary btn--block" type="button" @click="emit('next')">
    {{ last ? '결과 보기' : '다음 판' }} <ArrowRight :size="20" aria-hidden="true" />
  </button>
</template>
