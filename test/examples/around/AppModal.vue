<script setup lang="ts">
defineProps<{ title?: string }>()
</script>

<template>
  <dialog :aria-label="title">
    <slot />
  </dialog>
</template>
