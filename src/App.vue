<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import TabBar from './components/TabBar.vue'

const route = useRoute()
const tab = computed(() => route.meta.tab)
</script>

<template>
  <RouterView />
  <TabBar v-if="tab" :active="tab" />
</template>
