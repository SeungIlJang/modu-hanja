<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BackHeader from '../components/BackHeader.vue'
import { LEVELS } from '../data/index.js'
import { GAME_DATA } from '../data/games.js'
import { GAME_INFO } from '../data/game-info.js'
import { MIN, itemsOf } from '../game/minigames.js'
import { settings } from '../stores/settings.js'
import { startGame } from '../stores/game.js'

const route = useRoute()
const router = useRouter()
const kind = route.params.kind
const info = GAME_INFO[kind]
if (!info) router.replace('/')
const pick = settings.games

const levelInfo = computed(() => LEVELS.map(level => ({ level, total: itemsOf(kind, [level], GAME_DATA).length })))
const available = computed(() => itemsOf(kind, pick.levels, GAME_DATA).length)
const enough = computed(() => available.value >= MIN[kind])

function toggleLevel(level) {
  const set = new Set(pick.levels)
  if (set.has(level)) { if (set.size > 1) set.delete(level) }
  else set.add(level)
  pick.levels = LEVELS.filter(item => set.has(item))
}

function start() {
  if (startGame(kind, pick.levels)) router.push(`/games/${kind}/play`)
}
</script>

<template>
  <main v-if="info" class="page">
    <BackHeader :title="info.name" />

    <section class="card how">
      <span class="tile hanja" aria-hidden="true">{{ info.tile }}</span>
      <p>{{ info.how }}</p>
    </section>

    <section class="block">
      <h2 id="level-title">급수 <span class="muted small">여러 개 고를 수 있어요</span></h2>
      <div class="levels" role="group" aria-labelledby="level-title">
        <button v-for="item in levelInfo" :key="item.level" class="chip level" type="button"
          :aria-pressed="pick.levels.includes(item.level)" @click="toggleLevel(item.level)">
          <span class="level-name">{{ item.level }}급</span>
          <span class="small muted">{{ item.total }}{{ info.unit }}</span>
        </button>
      </div>
    </section>

    <p v-if="!enough" class="notice small">고른 급수에는 이 게임에 쓸 것이 {{ available }}{{ info.unit }}뿐이에요. 다른 급수도 함께 골라 주세요.</p>
    <p v-else class="small muted center">게임에서 맞힌 것은 완전암기 횟수에 넣지 않아요</p>
    <button class="btn btn--primary btn--block start" type="button" :disabled="!enough" @click="start">시작하기</button>
  </main>
</template>

<style scoped>
.how { display:flex; align-items:center; gap:var(--space-4); box-shadow:none; }
.tile {
  flex:none; width:64px; height:64px; display:grid; place-items:center; font-size:40px;
  border-radius:var(--radius); background:var(--accent-soft); border:1.5px solid var(--line-strong);
}
.block { display:flex; flex-direction:column; gap:var(--space-3); }
.levels { display:grid; grid-template-columns:repeat(5, 1fr); gap:var(--space-2); }
.level { display:flex; flex-direction:column; align-items:center; padding:var(--space-2) 0; line-height:1.3; }
.level-name { font-size:calc(var(--text-body) + 1px); }
.start { font-size:calc(var(--text-body) + 2px); min-height:60px; }
.start:disabled { opacity:.45; cursor:default; }
.center { text-align:center; }
</style>
