<script setup lang="ts">
defineProps<{ kind: 'new' } | { kind: 'edit', id: string }>()
defineEmits<{ resolve: [id: string] }>()
</script>

<template>
  <p>{{ kind }}</p>
</template>
