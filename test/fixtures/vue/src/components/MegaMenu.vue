<script setup lang="ts">
defineProps<{ items: string[] }>()
</script>

<template>
  <nav>
    <a v-for="item in items" :key="item" :href="item">{{ item }}</a>
  </nav>
</template>
