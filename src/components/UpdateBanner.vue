<script setup>
// 스토어 앱이 새 화면 버전을 받거나 바꾸는 중일 때만 보인다(웹에서는 보이지 않는다).
import { computed } from 'vue'
import { update } from '../stores/update.js'
import { updateMessage, updateVersions } from '../game/liveUpdate.js'

const message = computed(() => updateMessage(update))
const versions = computed(() => updateVersions(update))
const percent = computed(() => (update.status === 'downloading' && Number.isFinite(update.percent) ? Math.max(0, Math.min(100, update.percent)) : null))
</script>

<template>
  <div v-if="message" class="card update" role="status">
    <p class="title">{{ message }}</p>
    <p v-if="versions" class="small muted versions">{{ versions }}</p>
    <span v-if="update.status !== 'ready'" class="bar" aria-hidden="true"><span :style="{ width: `${percent ?? 35}%` }" /></span>
  </div>
</template>

<style scoped>
.update { display:flex; flex-direction:column; gap:var(--space-1); box-shadow:none; border-color:var(--accent); padding:var(--space-3) var(--space-4); }
.update .bar { margin-top:var(--space-1); }
.update p { margin:0; }
.title { font-weight:700; }
.versions { font-variant-numeric:tabular-nums; overflow-wrap:anywhere; }
</style>
