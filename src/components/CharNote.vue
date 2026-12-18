<script setup>
// 한자 하나의 풀이: 글자의 짜임(사실)과 외우기 쉽게(지어낸 이야기). 짜임이 확실하지 않으면 그 사실을 밝힌다.
import { computed } from 'vue'
import { BY_CHAR } from '../data/index.js'
import { readingOf } from '../game/quiz.js'

const props = defineProps({ h: { type: String, required: true } })
const item = computed(() => BY_CHAR[props.h])
const radical = computed(() => {
  const info = item.value.radicalInfo
  return info ? `${info.r} ${info.name}` : ''
})
</script>

<template>
  <div class="note">
    <p class="facts small muted">
      {{ item.level }}급 · 부수 <span class="hanja-inline">{{ radical }}</span> · {{ item.strokes }}획
      <template v-if="item.other?.length"> · 다른 음: {{ item.other.join(', ') }}</template>
    </p>
    <section v-if="item.structure">
      <h3>글자의 짜임 <span v-if="item.kind" class="badge">{{ item.kind }}</span></h3>
      <p>{{ item.structure }}</p>
    </section>
    <section>
      <h3>외우기 쉽게 <span class="badge story">지어낸 이야기</span></h3>
      <p>{{ item.memo }}</p>
      <p v-if="!item.structure" class="small muted">이 글자는 짜임에 대한 설명이 여러 가지라 지어낸 이야기만 실었어요.</p>
    </section>
    <p v-if="item.source === 'app'" class="small muted">5급의 뜻과 음은 공식 지침서가 없어 앱에서 정한 것이에요.</p>
    <span class="sr-only">{{ readingOf(item) }}</span>
  </div>
</template>

<style scoped>
.note { display:flex; flex-direction:column; gap:var(--space-3); }
h3 { margin:0 0 var(--space-1); font-size:var(--text-body); display:flex; align-items:center; gap:var(--space-2); }
.story { background:var(--accent-soft); color:var(--ink); }
.hanja-inline { font-family:var(--font-hanja); }
</style>
