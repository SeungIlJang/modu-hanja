<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { RotateCcw, Flame } from 'lucide-vue-next'
import { BY_CHAR } from '../data/index.js'
import { readingOf } from '../game/quiz.js'
import { round, startRound } from '../stores/round.js'

const router = useRouter()
if (!round.config) router.replace('/hanja')

const right = computed(() => round.answers.filter(answer => answer.correct).length)
const wrongChars = computed(() => [...new Set(round.answers.filter(answer => !answer.correct).map(answer => answer.h))].map(h => BY_CHAR[h]))
const masteredChars = computed(() => round.mastered.map(h => BY_CHAR[h]))
const returnedChars = computed(() => round.returned.map(h => BY_CHAR[h]))
const cheer = computed(() => {
  if (!round.answers.length) return '아는 한자를 완전암기로 보냈어요.'
  const rate = round.answers.length ? right.value / round.answers.length : 0
  if (rate === 1) return '모두 맞혔어요!'
  if (rate >= 0.8) return '아주 잘했어요!'
  if (rate >= 0.5) return '좋아요, 한 판 더 해 볼까요?'
  return '틀린 한자는 다음 판에 또 나와요.'
})

function again() {
  if (startRound(round.config)) router.replace('/hanja/game')
  else router.replace('/hanja')
}
</script>

<template>
  <main v-if="round.config" class="page">
    <header class="score card">
      <p class="muted">{{ cheer }}</p>
      <p class="big"><strong>{{ right }}</strong> / {{ round.answers.length }} <span class="small">맞힘</span></p>
      <p class="small muted best"><Flame :size="18" aria-hidden="true" /> 최고 연속 {{ round.bestStreak }}</p>
    </header>

    <section v-if="masteredChars.length" class="block">
      <h2>완전암기로 간 한자 <span class="muted small">{{ masteredChars.length }}자</span></h2>
      <ul class="tiles">
        <li v-for="item in masteredChars" :key="item.h" class="tile stamped">
          <span class="hanja">{{ item.h }}</span><span class="small">{{ readingOf(item) }}</span>
        </li>
      </ul>
    </section>

    <section v-if="wrongChars.length" class="block">
      <h2>틀린 한자 <span class="muted small">{{ wrongChars.length }}자</span></h2>
      <ul class="tiles">
        <li v-for="item in wrongChars" :key="item.h" class="tile">
          <span class="hanja">{{ item.h }}</span><span class="small">{{ readingOf(item) }}</span>
        </li>
      </ul>
    </section>

    <section v-if="returnedChars.length" class="block">
      <h2>다시 연습할 한자로 돌아감 <span class="muted small">{{ returnedChars.length }}자</span></h2>
      <ul class="tiles">
        <li v-for="item in returnedChars" :key="item.h" class="tile">
          <span class="hanja">{{ item.h }}</span><span class="small">{{ readingOf(item) }}</span>
        </li>
      </ul>
    </section>

    <div class="actions">
      <button class="btn btn--primary btn--block" type="button" @click="again">
        <RotateCcw :size="20" aria-hidden="true" /> 한 판 더
      </button>
      <RouterLink to="/hanja" class="btn btn--block">설정 바꾸기</RouterLink>
    </div>
  </main>
</template>

<style scoped>
.score { text-align:center; display:flex; flex-direction:column; gap:var(--space-1); padding:var(--space-6) var(--space-4); }
.big { font-size:calc(var(--text-title) + 4px); }
.big strong { font-size:56px; color:var(--accent); }
.best { display:inline-flex; gap:var(--space-1); align-items:center; justify-content:center; }
.block { display:flex; flex-direction:column; gap:var(--space-3); }
.tiles { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(auto-fill, minmax(96px, 1fr)); gap:var(--space-2); }
.tile {
  display:flex; flex-direction:column; align-items:center; padding:var(--space-2);
  background:var(--surface); border:1.5px solid var(--line); border-radius:var(--radius); text-align:center;
}
.tile .hanja { font-size:var(--text-hanja-card); }
.stamped { border-color:var(--stamp); }
.actions { display:flex; flex-direction:column; gap:var(--space-2); }
.actions a { text-decoration:none; }
</style>
