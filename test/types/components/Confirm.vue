<script setup lang="ts">
defineProps<{ message: string, danger?: boolean }>()
defineEmits<{ resolve: [answer: boolean], dismiss: [] }>()
</script>

<template>
  <p>{{ message }}</p>
</template>
