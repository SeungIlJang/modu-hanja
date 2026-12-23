<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { X, RotateCcw } from 'lucide-vue-next'
import SlotGame from '../components/games/SlotGame.vue'
import FindGame from '../components/games/FindGame.vue'
import MatchGame from '../components/games/MatchGame.vue'
import LinkGame from '../components/games/LinkGame.vue'
import { GAME_INFO } from '../data/game-info.js'
import { tally } from '../game/minigames.js'
import { recordDay } from '../game/storage.js'
import { progress } from '../stores/progress.js'
import { game, startGame } from '../stores/game.js'
import '../styles/minigames.css'

const route = useRoute()
const router = useRouter()
const kind = route.params.kind
const info = GAME_INFO[kind]
if (game.kind !== kind || !game.questions.length) router.replace(info ? `/games/${kind}` : '/')

const VIEWS = { slot: SlotGame, find: FindGame, match: MatchGame, link: LinkGame }
const index = ref(0)
const results = ref([])            // [{ ok, label }]
const stat = ref({ tries: 0, mistakes: 0 })
const round = ref(0)               // 한 판 더 할 때 화면을 새로 만든다
let startedAt = Date.now()
const seconds = ref(0)

const total = computed(() => game.questions.length)
const question = computed(() => game.questions[index.value])
const finished = computed(() => index.value >= total.value)
const right = computed(() => results.value.filter(item => item.ok).length)
const wrong = computed(() => results.value.filter(item => !item.ok))
const scored = computed(() => kind !== 'match' && kind !== 'opposite')
const time = computed(() => `${Math.floor(seconds.value / 60)}분 ${seconds.value % 60}초`)

function onAnswer(ok, extra = {}) {
  const q = question.value
  results.value.push({ ok, label: q.reveal ? `${q.reveal.big} ${q.reveal.line}` : `${q.key} ${q.title ?? ''}` })
  stat.value.tries += extra.tries ?? 0
  stat.value.mistakes += extra.mistakes ?? 0
  tally(progress, kind, q.key, ok)
  recordDay(progress)
}

function onNext() {
  index.value++
  window.scrollTo({ top: 0 })
  if (finished.value) seconds.value = Math.round((Date.now() - startedAt) / 1000)
}

function again() {
  if (!startGame(kind, game.levels)) return router.replace(`/games/${kind}`)
  index.value = 0
  results.value = []
  stat.value = { tries: 0, mistakes: 0 }
  startedAt = Date.now()
  round.value++
}
</script>

<template>
  <main v-if="info && total" class="page page--full game-page">
    <header class="top">
      <RouterLink :to="`/games/${kind}`" class="icon-btn" aria-label="그만하기"><X :size="28" aria-hidden="true" /></RouterLink>
      <div class="progress" :aria-label="`${total}판 중 ${Math.min(index + 1, total)}번째`">
        <div class="bar"><span :style="{ width: `${Math.min(index, total) / total * 100}%` }" /></div>
        <span class="small count">{{ Math.min(index + 1, total) }} / {{ total }}</span>
      </div>
    </header>

    <component :is="VIEWS[question.type]" v-if="!finished" :key="`${round}-${index}`" :q="question" :last="index + 1 >= total"
      @answer="onAnswer" @next="onNext" />

    <template v-else>
      <header class="score card">
        <p class="muted">{{ info.name }}</p>
        <p v-if="scored" class="big"><strong>{{ right }}</strong> / {{ total }} <span class="small">맞힘</span></p>
        <p v-else-if="kind === 'match'" class="big"><strong>{{ stat.tries }}</strong><span class="small">번 뒤집어 모두 찾았어요</span></p>
        <p v-else class="big"><span class="small">틀린 횟수</span> <strong>{{ stat.mistakes }}</strong><span class="small">번</span></p>
        <p class="small muted">걸린 시간 {{ time }}</p>
      </header>

      <section v-if="scored && wrong.length" class="block">
        <h2>틀린 것 <span class="muted small">{{ wrong.length }}개</span></h2>
        <ul class="wrong-list">
          <li v-for="item in wrong" :key="item.label" class="card">{{ item.label }}</li>
        </ul>
      </section>

      <div class="actions">
        <button class="btn btn--primary btn--block" type="button" @click="again"><RotateCcw :size="20" aria-hidden="true" /> 한 판 더</button>
        <RouterLink to="/" class="btn btn--block">다른 놀이 고르기</RouterLink>
      </div>
    </template>
  </main>
</template>
