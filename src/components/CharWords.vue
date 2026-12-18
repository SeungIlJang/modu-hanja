<script setup>
// 이 한자가 들어간 낱말 2~3개(그 급수까지 배운 한자로 된 것만).
import { computed } from 'vue'
import { wordsWithChar } from '../data/words.js'

const props = defineProps({ h: { type: String, required: true } })
const words = computed(() => wordsWithChar(props.h, 3))
</script>

<template>
  <section v-if="words.length" class="char-words">
    <h3>이 한자가 들어간 낱말</h3>
    <ul>
      <li v-for="word in words" :key="word.w">
        <span class="hanja word">{{ word.w }}</span>
        <span class="read">{{ word.r }}</span>
        <span class="small muted mean">{{ word.m }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
h3 { margin:0 0 var(--space-2); font-size:var(--text-body); }
ul { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:var(--space-2); }
li { display:grid; grid-template-columns:auto auto 1fr; gap:var(--space-1) var(--space-3); align-items:baseline; }
.word { font-size:calc(var(--text-body) + 7px); }
.read { font-weight:700; }
.mean { grid-column:1 / -1; margin-top:-2px; }
</style>
