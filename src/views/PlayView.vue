<script setup>
import { computed } from 'vue'
import { Settings, Flame, ChevronRight } from 'lucide-vue-next'
import UnofficialNote from '../components/UnofficialNote.vue'
import UpdateBanner from '../components/UpdateBanner.vue'
import { progress } from '../stores/progress.js'
import { currentStreak } from '../game/storage.js'
import { HANJA } from '../data/index.js'
import { GAME_INFO } from '../data/game-info.js'

const streak = computed(() => currentStreak(progress.days))
const masteredTotal = computed(() => HANJA.filter(item => progress.chars[item.h]?.mastered).length)
</script>

<template>
  <main class="page">
    <header class="page-head">
      <div>
        <p class="small muted">모두의 한자놀이</p>
        <h1>급수놀이</h1>
      </div>
      <RouterLink to="/settings" class="icon-btn" aria-label="설정">
        <Settings :size="26" aria-hidden="true" />
      </RouterLink>
    </header>
    <UpdateBanner />

    <section class="stats" aria-label="지금까지">
      <div class="stat card">
        <Flame :size="22" aria-hidden="true" class="flame" />
        <p><strong>{{ streak }}</strong>일 연속</p>
      </div>
      <div class="stat card">
        <span class="mini-stamp hanja" aria-hidden="true">完</span>
        <p>완전암기 <strong>{{ masteredTotal }}</strong>자</p>
      </div>
    </section>

    <RouterLink to="/hanja" class="game card">
      <span class="tile hanja" aria-hidden="true">字</span>
      <span class="game-text">
        <h2>한자 놀이</h2>
        <span class="muted small">한자를 보고 뜻과 음을, 뜻과 음을 보고 한자를 골라요.</span>
      </span>
      <ChevronRight :size="24" aria-hidden="true" />
    </RouterLink>

    <RouterLink to="/words" class="game card">
      <span class="tile hanja" aria-hidden="true">語</span>
      <span class="game-text">
        <h2>어휘 놀이</h2>
        <span class="muted small">한자어의 읽기와 뜻을 맞혀요.</span>
      </span>
      <ChevronRight :size="24" aria-hidden="true" />
    </RouterLink>

    <section class="games">
      <h2>게임 <span class="muted small">놀면서 한 번 더</span></h2>
      <div class="game-grid">
        <RouterLink v-for="(info, kind) in GAME_INFO" :key="kind" :to="`/games/${kind}`" class="mini card">
          <span class="tile hanja" aria-hidden="true">{{ info.tile }}</span>
          <strong>{{ info.name }}</strong>
          <span class="muted small">{{ info.hint }}</span>
        </RouterLink>
      </div>
    </section>

    <UnofficialNote />
  </main>
</template>

<style scoped>
.stats { display:grid; grid-template-columns:1fr 1fr; gap:var(--space-3); }
.stat { display:flex; align-items:center; gap:var(--space-2); padding:var(--space-3) var(--space-4); }
.stat strong { font-size:calc(var(--text-body) + 4px); }
.flame { color:var(--accent); flex:none; }
.mini-stamp {
  flex:none; width:28px; height:28px; border:2px solid var(--stamp); color:var(--stamp);
  border-radius:6px; display:grid; place-items:center; font-size:17px; transform:rotate(-8deg);
}

.game { display:flex; align-items:center; gap:var(--space-4); text-decoration:none; color:inherit; min-height:104px; }
.game-text { flex:1; display:flex; flex-direction:column; gap:var(--space-1); }
.tile {
  flex:none; width:72px; height:72px; display:grid; place-items:center;
  font-size:var(--text-hanja-card); border-radius:var(--radius);
  background:var(--accent-soft); border:1.5px solid var(--line-strong);
}
.games { display:flex; flex-direction:column; gap:var(--space-3); }
.game-grid { display:grid; grid-template-columns:1fr 1fr; gap:var(--space-3); }
.mini { display:flex; flex-direction:column; align-items:flex-start; gap:var(--space-1); padding:var(--space-3); text-decoration:none; color:inherit; word-break:keep-all; }
.mini .tile { width:52px; height:52px; font-size:32px; margin-bottom:var(--space-1); }
</style>
