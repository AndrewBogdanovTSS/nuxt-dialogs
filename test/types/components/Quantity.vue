<script setup lang="ts">
defineProps<{ max?: number }>()
defineEmits<{
  (event: 'resolve', quantity: number): void
  (event: 'dismiss'): void
}>()
</script>

<template>
  <p>{{ max }}</p>
</template>
