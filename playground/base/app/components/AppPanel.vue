<script setup lang="ts">
defineProps<{
  /** The name of the dialog for a screen reader. */
  title?: string
}>()
</script>

<template>
  <BaseDialog :title class="inset-y-0 left-auto right-0 m-0 h-dvh max-h-none max-w-90 w-full [--surface-from:100%_0]">
    <slot />
  </BaseDialog>
</template>
