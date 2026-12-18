<script setup>
// 실전 문제 하나. 풀 때는 고른 보기만 표시하고, 다시 볼 때(review)는 정답·고른 답·풀이를 보여 준다.
import { computed } from 'vue'
import { Check, X } from 'lucide-vue-next'
import { AREA_NAMES } from '../game/exam.js'
import CharNote from './CharNote.vue'

const props = defineProps({
  question: { type: Object, required: true },
  chosen: { type: Number, default: null },
  review: { type: Boolean, default: false },
  total: { type: Number, default: 0 }
})
const emit = defineEmits(['choose'])
const singleHanja = computed(() => props.question.optionKind === 'hanja' && props.question.options.every(label => [...label].length === 1))

const stateOf = index => {
  if (!props.review) return index === props.chosen ? 'picked' : null
  if (index === props.question.answer) return 'right'
  if (index === props.chosen) return 'wrong'
  return 'rest'
}
</script>

<template>
  <article class="exam-q">
    <p class="small muted head">
      <strong class="number">{{ question.number }}</strong><template v-if="total"> / {{ total }}</template>
      · {{ AREA_NAMES[question.area] }}
    </p>
    <h2 class="ask">{{ question.ask }}</h2>
    <p v-if="question.note" class="small muted">{{ question.note }}</p>

    <div v-if="question.promptKind === 'hanja'" class="prompt-box hanja">{{ question.prompt }}</div>
    <div v-else-if="question.promptKind === 'text'" class="prompt-box text">{{ question.prompt }}</div>
    <template v-else-if="question.promptKind === 'sentence' || question.promptKind === 'passage'">
      <p v-if="question.promptKind === 'passage'" class="small muted">다음 글을 읽고 물음에 답하세요.</p>
      <p class="reading-box" :class="question.promptKind">
        <template v-for="(piece, index) in question.prompt" :key="index">
          <span v-if="piece.label || piece.under || piece.hanja || piece.blank" class="rmark"
            :class="{ under: piece.under, hanja: piece.hanja, blank: piece.blank }"><span v-if="piece.label" class="tag">{{ piece.label }}</span><span
            v-if="piece.blank" class="body" role="img" :aria-label="`빈칸 ${piece.text.length}글자`"><span v-for="n in piece.text.length" :key="n" class="slot" /></span><span
            v-else class="body">{{ piece.text }}</span></span>
          <template v-else>{{ piece.text }}</template>
        </template>
      </p>
    </template>
    <ul v-else-if="question.promptKind === 'blanks'" class="blanks">
      <li v-for="word in question.prompt" :key="word.text">
        <span class="hanja">{{ word.text }}</span>
        <span class="small muted">{{ word.reading }}</span>
      </li>
    </ul>

    <ol class="exam-options" :class="{ grid: singleHanja }">
      <li v-for="(label, index) in question.options" :key="index">
        <button type="button" class="exam-option" :class="[stateOf(index), { hanja: question.optionKind === 'hanja' }]"
          :disabled="review" :aria-pressed="!review ? index === chosen : undefined" @click="emit('choose', index)">
          <span class="circle" aria-hidden="true">{{ '①②③④⑤'[index] }}</span>
          <span class="label">{{ label }}</span>
          <template v-if="review">
            <Check v-if="index === question.answer" :size="20" :stroke-width="3" aria-hidden="true" class="icon" />
            <X v-else-if="index === chosen" :size="20" :stroke-width="3" aria-hidden="true" class="icon" />
            <span v-if="index === question.answer" class="sr-only">정답</span>
            <span v-if="index === chosen && index !== question.answer" class="sr-only">고른 답</span>
          </template>
        </button>
      </li>
    </ol>

    <section v-if="review" class="explain-box">
      <p v-if="chosen === null" class="small muted">답을 고르지 않았어요.</p>
      <p>{{ question.explain.text }}</p>
      <CharNote v-if="question.explain.h" :h="question.explain.h" />
    </section>
  </article>
</template>

<style scoped>
.exam-q { display:flex; flex-direction:column; gap:var(--space-3); }
.head { display:flex; gap:var(--space-1); align-items:baseline; }
.number { font-size:calc(var(--text-body) + 4px); color:var(--accent); }
.ask { font-size:calc(var(--text-body) + 1px); }
.prompt-box {
  align-self:center; min-width:96px; padding:var(--space-3) var(--space-5); text-align:center;
  background:var(--surface); border:2px solid var(--line-strong); border-radius:var(--radius-l); box-shadow:var(--shadow);
}
.prompt-box.hanja { font-size:calc(var(--text-hanja-card) * 1.25); }
.prompt-box.text { font-size:calc(var(--text-body) + 5px); font-weight:700; line-height:1.45; }
.reading-box {
  margin:0; padding:var(--space-3) var(--space-4); background:var(--surface); border:2px solid var(--line-strong); border-radius:var(--radius);
  font-size:calc(var(--text-body) + 2px); line-height:1.9; white-space:pre-line; word-break:keep-all;
}
.reading-box.passage { font-size:var(--text-body); line-height:1.85; max-height:50vh; overflow:auto; }
.rmark { white-space:nowrap; }
.rmark .tag { color:var(--accent); font-weight:700; margin-right:1px; }
.rmark.under .body { text-decoration:underline; text-decoration-thickness:2px; text-underline-offset:5px; font-weight:700; }
.rmark.hanja .body { font-family:var(--font-hanja); font-size:1.15em; }
.rmark.blank .body { display:inline-flex; gap:3px; vertical-align:-.2em; margin:0 2px; text-decoration:none; }
.slot { display:inline-block; width:1.15em; height:1.15em; border:2px solid var(--accent); border-radius:3px; background:var(--accent-soft); }
.blanks { list-style:none; margin:0; padding:0; display:flex; justify-content:center; gap:var(--space-3); flex-wrap:wrap; }
.blanks li {
  display:flex; flex-direction:column; align-items:center; padding:var(--space-2) var(--space-4);
  background:var(--surface); border:2px solid var(--line-strong); border-radius:var(--radius);
}
.blanks .hanja { font-size:calc(var(--text-hanja-card) * .8); }
.exam-options { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:var(--space-2); }
.exam-options.grid { display:grid; grid-template-columns:repeat(5, 1fr); }
.exam-option {
  width:100%; min-height:56px; display:flex; align-items:center; gap:var(--space-3); padding:var(--space-2) var(--space-3);
  border-radius:var(--radius); border:2px solid var(--line); background:var(--surface);
  font-size:var(--text-option); font-weight:600; text-align:left; cursor:pointer;
}
.grid .exam-option { flex-direction:column; gap:0; padding:var(--space-2) 0; min-height:84px; justify-content:center; }
.exam-option.hanja .label { font-family:var(--font-hanja); font-size:calc(var(--text-option) + 8px); }
.grid .exam-option.hanja .label { font-size:var(--text-option-hanja); }
.circle { color:var(--muted); font-weight:500; }
.label { flex:1; }
.grid .label { flex:none; }
.exam-option:disabled { cursor:default; }
/* 풀 때 고른 보기: 색과 굵은 테두리, 번호 강조로 표시(정답 여부는 알려 주지 않는다) */
.exam-option.picked { border-color:var(--accent); background:var(--accent-soft); border-width:3px; }
.exam-option.picked .circle { color:var(--accent); font-weight:800; }
.exam-option.right { border-color:var(--ok); background:var(--ok-soft); color:var(--ok); border-width:3px; }
.exam-option.wrong { border-color:var(--no); background:var(--no-soft); color:var(--no); border-width:3px; border-style:dashed; }
.exam-option.rest { opacity:.6; }
.icon { flex:none; }
.explain-box { display:flex; flex-direction:column; gap:var(--space-2); padding:var(--space-3) var(--space-4); background:var(--surface-2); border-radius:var(--radius); }
</style>
