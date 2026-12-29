<script setup lang="ts">
defineProps<{
  /** The name of the dialog for a screen reader. */
  title?: string
}>()
</script>

<template>
  <BaseDialogWithWidgets :title class="inset-0 m-auto h-fit max-h-[90dvh] w-140 max-w-[calc(100vw-2rem)] rounded-lg">
    <slot />
  </BaseDialogWithWidgets>
</template>
