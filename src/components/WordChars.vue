<script setup>
// 한자어를 이루는 글자마다 뜻과 음. 낱말 안에서 다르게 읽히면 그것도 알려 준다.
import { computed } from 'vue'
import { WORD_BY, charsInWord } from '../data/words.js'

const props = defineProps({ w: { type: String, required: true } })
const parts = computed(() => charsInWord(WORD_BY[props.w]))
</script>

<template>
  <section>
    <h3>글자마다 뜻과 음</h3>
    <ul class="parts">
      <li v-for="(part, index) in parts" :key="index">
        <span class="hanja char">{{ part.h }}</span>
        <span>
          <strong>{{ part.hun }} {{ part.eum }}</strong>
          <span v-if="part.note === 'dueum'" class="small muted"> · 여기서는 '{{ part.said }}'로 읽어요(두음법칙)</span>
          <span v-else-if="part.note === 'irregular'" class="small muted"> · 이 낱말에서는 '{{ part.said }}'로 읽어요</span>
        </span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
h3 { margin:0 0 var(--space-2); font-size:var(--text-body); }
.parts { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:var(--space-2); }
.parts li { display:flex; align-items:center; gap:var(--space-3); }
.char {
  flex:none; width:48px; height:48px; display:grid; place-items:center; font-size:32px;
  border:1.5px solid var(--line-strong); border-radius:var(--radius-s); background:var(--surface-2);
}
</style>
