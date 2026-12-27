<script setup lang="ts" generic="T extends { id: number }">
defineProps<{ items: T[] }>()
defineEmits<{ resolve: [item: T] }>()
</script>

<template>
  <p>{{ items.length }}</p>
</template>
