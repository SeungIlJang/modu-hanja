<script setup>
import { ChevronLeft } from 'lucide-vue-next'
defineProps({ title: { type: String, required: true }, to: { type: String, default: '/' } })
</script>

<template>
  <header class="page-head back-head">
    <RouterLink :to="to" class="icon-btn" aria-label="뒤로">
      <ChevronLeft :size="28" aria-hidden="true" />
    </RouterLink>
    <h1>{{ title }}</h1>
    <span class="spacer" aria-hidden="true"><slot /></span>
  </header>
</template>

<style scoped>
.back-head { justify-content:flex-start; margin-left:calc(-1 * var(--space-3)); }
.back-head h1 { flex:1; }
.spacer { min-width:var(--touch); display:flex; justify-content:flex-end; }
</style>
