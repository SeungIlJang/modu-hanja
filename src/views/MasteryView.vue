<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { X } from 'lucide-vue-next'
import CharNote from '../components/CharNote.vue'
import { BY_CHAR, LEVELS, charsOfLevels } from '../data/index.js'
import { readingOf } from '../game/quiz.js'
import { DIRS, NEED, entryOf, isMastered, unmaster } from '../game/mastery.js'
import { progress } from '../stores/progress.js'
import { settings } from '../stores/settings.js'

const router = useRouter()
const level = ref(settings.hanja.levels[0] ?? 9)
const open = ref(null)
const confirming = ref(false)

const levels = computed(() => LEVELS.map(number => {
  const chars = charsOfLevels([number])
  const mastered = chars.filter(item => isMastered(progress, item.h)).length
  return { level: number, total: chars.length, mastered }
}))
const total = computed(() => levels.value.reduce((sum, info) => sum + info.mastered, 0))
const chars = computed(() => charsOfLevels([level.value]))
// 두 방향의 연속 정답 합(0~6). 완전암기가 아닌 한자가 얼마나 가까운지 보여 준다.
const steps = h => DIRS.reduce((sum, dir) => sum + Math.min(NEED, entryOf(progress, h)[dir]), 0)

const openItem = computed(() => open.value && BY_CHAR[open.value])
const openEntry = computed(() => open.value && entryOf(progress, open.value))

function takeOut() {
  unmaster(progress, open.value)
  confirming.value = false
  open.value = null
}

function practice() {
  settings.hanja.levels = [level.value]
  router.push('/hanja')
}
</script>

<template>
  <main class="page">
    <header class="page-head">
      <h1>완전암기</h1>
      <p class="muted"><strong class="total">{{ total }}</strong> / 600자</p>
    </header>

    <ul class="level-list">
      <li v-for="info in levels" :key="info.level">
        <button type="button" class="level-row card" :aria-pressed="level === info.level" @click="level = info.level">
          <span class="level-name">{{ info.level }}급</span>
          <span class="bar" aria-hidden="true"><span :style="{ width: `${info.mastered / info.total * 100}%` }" /></span>
          <span class="small count">{{ info.mastered }}/{{ info.total }}</span>
        </button>
      </li>
    </ul>

    <section class="block">
      <h2>{{ level }}급 한자 <span class="small muted">도장이 찍힌 글자가 완전암기예요</span></h2>
      <ul class="grid">
        <li v-for="item in chars" :key="item.h">
          <button type="button" class="cell" :class="{ done: isMastered(progress, item.h) }"
            :aria-label="`${item.h} ${readingOf(item)}${isMastered(progress, item.h) ? ', 완전암기' : ''}`" @click="open = item.h">
            <span class="hanja">{{ item.h }}</span>
            <span v-if="!isMastered(progress, item.h)" class="dots" aria-hidden="true">
              <i v-for="n in NEED * 2" :key="n" :class="{ on: n <= steps(item.h) }" />
            </span>
          </button>
        </li>
      </ul>
      <button class="btn btn--block" type="button" @click="practice">{{ level }}급 연습하러 가기</button>
    </section>

    <div v-if="openItem" class="sheet-back" @click.self="open = null; confirming = false">
      <section class="sheet" role="dialog" aria-modal="true" :aria-label="`${openItem.h} 자세히`">
        <header class="sheet-head">
          <span class="sheet-tile hanja" :class="{ done: openEntry.mastered }">{{ openItem.h }}</span>
          <div class="sheet-title">
            <p class="reading">{{ readingOf(openItem) }}</p>
            <p class="small muted">
              <template v-if="openEntry.mastered">완전암기</template>
              <template v-else>한자→뜻·음 {{ Math.min(NEED, openEntry.h2m) }}/{{ NEED }} · 뜻·음→한자 {{ Math.min(NEED, openEntry.m2h) }}/{{ NEED }}</template>
              · 맞힘 {{ openEntry.right }} · 틀림 {{ openEntry.wrong }}
            </p>
          </div>
          <button class="icon-btn" type="button" aria-label="닫기" @click="open = null; confirming = false">
            <X :size="26" aria-hidden="true" />
          </button>
        </header>
        <CharNote :h="openItem.h" />
        <template v-if="openEntry.mastered">
          <button v-if="!confirming" class="btn btn--block" type="button" @click="confirming = true">완전암기에서 꺼내기</button>
          <div v-else class="confirm">
            <p>꺼내면 두 방향 모두 처음부터 다시 세요. 꺼낼까요?</p>
            <div class="confirm-actions">
              <button class="btn" type="button" @click="confirming = false">그대로 두기</button>
              <button class="btn btn--primary" type="button" @click="takeOut">꺼내기</button>
            </div>
          </div>
        </template>
      </section>
    </div>
  </main>
</template>

<style scoped>
.total { font-size:calc(var(--text-title) + 2px); color:var(--accent); }
.level-list { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:var(--space-2); }
.level-row { width:100%; display:flex; align-items:center; gap:var(--space-3); min-height:var(--touch); padding:var(--space-2) var(--space-4); cursor:pointer; box-shadow:none; }
.level-row[aria-pressed="true"] { border-color:var(--accent); box-shadow:inset 0 0 0 1px var(--accent); }
.level-name { font-weight:700; min-width:2.6em; text-align:left; }
.level-row .bar { flex:1; }
.count { min-width:4em; text-align:right; font-variant-numeric:tabular-nums; }
.block { display:flex; flex-direction:column; gap:var(--space-3); }
.grid { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(auto-fill, minmax(64px, 1fr)); gap:var(--space-2); }
.cell {
  width:100%; aspect-ratio:1; min-height:var(--touch); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px;
  background:var(--surface); border:1.5px solid var(--line); border-radius:var(--radius-s); cursor:pointer; position:relative;
}
.cell .hanja { font-size:32px; color:var(--muted); }
.cell.done { border:2px solid var(--stamp); }
.cell.done .hanja { color:var(--stamp); }
.cell.done::after {
  content:'完'; position:absolute; right:3px; top:2px; font-family:var(--font-hanja); font-size:11px; color:var(--stamp);
  border:1.5px solid var(--stamp); border-radius:3px; padding:0 1px; line-height:1.2;
}
.dots { display:flex; gap:2px; }
.dots i { width:5px; height:5px; border-radius:50%; background:var(--line); }
.dots i.on { background:var(--accent-fill); }

.sheet-back { position:fixed; inset:0; z-index:30; background:#0008; display:flex; align-items:flex-end; justify-content:center; }
.sheet {
  width:min(100%, var(--content)); max-height:85vh; overflow:auto; background:var(--surface);
  border-radius:var(--radius-l) var(--radius-l) 0 0; padding:var(--space-4) var(--space-4) calc(env(safe-area-inset-bottom) + var(--space-6));
  display:flex; flex-direction:column; gap:var(--space-4);
}
.sheet-head { display:flex; align-items:center; gap:var(--space-3); }
.sheet-title { flex:1; }
.sheet-tile { flex:none; width:80px; height:80px; display:grid; place-items:center; font-size:56px; border:2px solid var(--line-strong); border-radius:var(--radius); }
.sheet-tile.done { border-color:var(--stamp); color:var(--stamp); }
.reading { font-size:calc(var(--text-body) + 4px); font-weight:800; }
.confirm { display:flex; flex-direction:column; gap:var(--space-2); }
.confirm-actions { display:flex; gap:var(--space-2); justify-content:flex-end; }
</style>
