<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { RotateCcw, Flame } from 'lucide-vue-next'
import { WORD_BY } from '../data/words.js'
import { wordRound as round, startWordRound } from '../stores/wordRound.js'

const router = useRouter()
if (!round.config) router.replace('/words')

const right = computed(() => round.answers.filter(answer => answer.correct).length)
const wrongWords = computed(() => [...new Set(round.answers.filter(answer => !answer.correct).map(answer => answer.w))].map(w => WORD_BY[w]))
const masteredWords = computed(() => round.mastered.map(w => WORD_BY[w]))
const returnedWords = computed(() => round.returned.map(w => WORD_BY[w]))
const cheer = computed(() => {
  if (!round.answers.length) return '아는 낱말을 완전암기로 보냈어요.'
  const rate = round.answers.length ? right.value / round.answers.length : 0
  if (rate === 1) return '모두 맞혔어요!'
  if (rate >= 0.8) return '아주 잘했어요!'
  if (rate >= 0.5) return '좋아요, 한 판 더 해 볼까요?'
  return '틀린 낱말은 다음 판에 먼저 나와요.'
})

function again() {
  if (startWordRound(round.config)) router.replace('/words/game')
  else router.replace('/words')
}
</script>

<template>
  <main v-if="round.config" class="page">
    <header class="score card">
      <p class="muted">{{ cheer }}</p>
      <p class="big"><strong>{{ right }}</strong> / {{ round.answers.length }} <span class="small">맞힘</span></p>
      <p class="small muted best"><Flame :size="18" aria-hidden="true" /> 최고 연속 {{ round.bestStreak }}</p>
    </header>

    <section v-if="masteredWords.length" class="block">
      <h2>완전암기로 간 낱말 <span class="muted small">{{ masteredWords.length }}개</span></h2>
      <ul class="list">
        <li v-for="item in masteredWords" :key="item.w" class="card row stamped">
          <span class="hanja word">{{ item.w }}</span>
          <span><strong>{{ item.r }}</strong><br><span class="small muted">{{ item.m }}</span></span>
        </li>
      </ul>
    </section>

    <section v-if="wrongWords.length" class="block">
      <h2>틀린 낱말 <span class="muted small">{{ wrongWords.length }}개</span></h2>
      <ul class="list">
        <li v-for="item in wrongWords" :key="item.w" class="card row">
          <span class="hanja word">{{ item.w }}</span>
          <span><strong>{{ item.r }}</strong><br><span class="small muted">{{ item.m }}</span></span>
        </li>
      </ul>
    </section>

    <section v-if="returnedWords.length" class="block">
      <h2>다시 연습할 낱말로 돌아감 <span class="muted small">{{ returnedWords.length }}개</span></h2>
      <ul class="list">
        <li v-for="item in returnedWords" :key="item.w" class="card row">
          <span class="hanja word">{{ item.w }}</span>
          <span><strong>{{ item.r }}</strong><br><span class="small muted">{{ item.m }}</span></span>
        </li>
      </ul>
    </section>

    <div class="actions">
      <button class="btn btn--primary btn--block" type="button" @click="again">
        <RotateCcw :size="20" aria-hidden="true" /> 한 판 더
      </button>
      <RouterLink to="/words" class="btn btn--block">설정 바꾸기</RouterLink>
    </div>
  </main>
</template>

<style scoped>
.score { text-align:center; display:flex; flex-direction:column; gap:var(--space-1); padding:var(--space-6) var(--space-4); }
.big { font-size:calc(var(--text-title) + 4px); }
.big strong { font-size:56px; color:var(--accent); }
.best { display:inline-flex; gap:var(--space-1); align-items:center; justify-content:center; }
.block { display:flex; flex-direction:column; gap:var(--space-3); }
.list { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:var(--space-2); }
.row { display:flex; align-items:center; gap:var(--space-4); padding:var(--space-3) var(--space-4); box-shadow:none; }
.stamped { border-color:var(--stamp); }
.word { font-size:calc(var(--text-hanja-card) * .7); flex:none; }
.actions { display:flex; flex-direction:column; gap:var(--space-2); }
</style>
