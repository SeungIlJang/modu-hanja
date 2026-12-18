<script setup>
import { Puzzle, Stamp, ClipboardCheck, ChartColumn } from 'lucide-vue-next'

defineProps({ active: { type: String, required: true } })
const TABS = [
  { key: 'play', to: '/', label: '놀이', icon: Puzzle },
  { key: 'mastery', to: '/mastery', label: '완전암기', icon: Stamp },
  { key: 'exam', to: '/exam', label: '실전', icon: ClipboardCheck },
  { key: 'records', to: '/records', label: '기록', icon: ChartColumn }
]
</script>

<template>
  <nav class="tabbar" aria-label="주요 메뉴">
    <RouterLink v-for="item in TABS" :key="item.key" :to="item.to" class="tab"
      :aria-current="active === item.key ? 'page' : undefined">
      <component :is="item.icon" :size="24" :stroke-width="active === item.key ? 2.4 : 1.8" aria-hidden="true" />
      <span>{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.tabbar {
  position:fixed;
  inset:auto 0 0 0;
  z-index:10;
  display:grid;
  grid-template-columns:repeat(4, 1fr);
  height:calc(var(--tabbar) + env(safe-area-inset-bottom));
  padding-bottom:env(safe-area-inset-bottom);
  background:var(--surface);
  border-top:1.5px solid var(--line);
}

.tab {
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  gap:2px;
  min-height:var(--touch);
  color:var(--muted);
  text-decoration:none;
  font-size:13px;
  font-weight:600;
}

/* 지금 탭은 색만이 아니라 굵기와 위쪽 막대로도 알 수 있다. */
.tab[aria-current="page"] { color:var(--accent); font-weight:800; box-shadow:inset 0 3px 0 var(--accent-fill); }
</style>
